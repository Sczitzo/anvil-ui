//! Zero-dependency MCP (Model Context Protocol) JSON-RPC 2.0 stdio server.

use crate::registry::{parse_json, Json, Registry};
use crate::{collect_item_and_deps, copy_item_files};
use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::io::{self, BufRead, BufReader, BufWriter, Write};
use std::path::{Component, Path, PathBuf, Prefix};

const MCP_PROTOCOL_VERSION: &str = "2024-11-05";
const SUPPORTED_PROTOCOL_VERSIONS: [&str; 2] = ["2024-11-05", "2025-03-26"];

pub struct McpServer {
    pub repo_root: PathBuf,
    pub workspace_root: PathBuf,
    pub allow_self_install: bool,
    pub registry: Registry,
}

impl McpServer {
    pub fn new(
        repo_root: PathBuf,
        workspace_root: PathBuf,
        allow_self_install: bool,
    ) -> Result<Self, String> {
        let reg_path = repo_root.join("core").join("registry.json");
        let registry = Registry::load(&reg_path)?;
        Ok(Self {
            repo_root,
            workspace_root,
            allow_self_install,
            registry,
        })
    }

    pub fn serve_stdio(&self) -> Result<(), String> {
        let stdin = io::stdin();
        let stdout = io::stdout();
        let reader = BufReader::new(stdin.lock());
        let writer = BufWriter::new(stdout.lock());
        self.serve_io(reader, writer)
    }

    pub fn serve_io<R: BufRead, W: Write>(&self, mut reader: R, mut writer: W) -> Result<(), String> {
        let mut line = String::new();
        loop {
            line.clear();
            let bytes = reader
                .read_line(&mut line)
                .map_err(|e| format!("Failed reading stdin: {e}"))?;
            if bytes == 0 {
                break;
            }
            let trimmed = line.trim();
            if trimmed.is_empty() {
                continue;
            }
            if let Some(response) = self.handle_line(trimmed) {
                writeln!(writer, "{response}")
                    .map_err(|e| format!("Failed writing stdout: {e}"))?;
                writer
                    .flush()
                    .map_err(|e| format!("Failed flushing stdout: {e}"))?;
            }
        }
        Ok(())
    }

    pub fn handle_line(&self, line: &str) -> Option<String> {
        let doc = match parse_json(line) {
            Ok(v) => v,
            Err(err) => {
                return Some(json_rpc_error(
                    Json::Null,
                    -32700,
                    &format!("Parse error: {err}"),
                ));
            }
        };

        let obj = match doc.as_object() {
            Some(o) => o,
            None => {
                return Some(json_rpc_error(
                    Json::Null,
                    -32600,
                    "Invalid Request: expected JSON object",
                ));
            }
        };

        let id = obj.get("id").cloned();

        match obj.get("jsonrpc").and_then(Json::as_str) {
            Some("2.0") => {}
            _ => {
                return Some(json_rpc_error(
                    id.unwrap_or(Json::Null),
                    -32600,
                    "Invalid Request: missing or invalid 'jsonrpc' version",
                ));
            }
        }

        let method = match obj.get("method").and_then(Json::as_str) {
            Some(m) => m,
            None => {
                return Some(json_rpc_error(
                    id.unwrap_or(Json::Null),
                    -32600,
                    "Invalid Request: missing 'method'",
                ));
            }
        };

        // Notifications omit `id` and must never receive a response.
        if id.is_none() || method == "notifications/initialized" {
            return None;
        }
        let req_id = id.unwrap_or(Json::Null);

        let response = match method {
            "initialize" => json_rpc_result(req_id, self.handle_initialize(obj.get("params"))),
            "ping" => json_rpc_result(req_id, Json::Object(BTreeMap::new())),
            "tools/list" => json_rpc_result(req_id, self.handle_tools_list()),
            "tools/call" => self.handle_tools_call(req_id, obj.get("params")),
            _ => json_rpc_error(req_id, -32601, &format!("Method not found: {method}")),
        };
        Some(response)
    }

    fn handle_initialize(&self, params: Option<&Json>) -> Json {
        let requested = params
            .and_then(|p| p.get("protocolVersion"))
            .and_then(Json::as_str);
        let negotiated = requested
            .filter(|v| SUPPORTED_PROTOCOL_VERSIONS.contains(v))
            .unwrap_or(MCP_PROTOCOL_VERSION);

        json_obj([
            ("protocolVersion", Json::Str(negotiated.to_string())),
            (
                "capabilities",
                json_obj([("tools", json_obj([("listChanged", Json::Bool(false))]))]),
            ),
            (
                "serverInfo",
                json_obj([
                    ("name", Json::Str("anvil-mcp".to_string())),
                    ("version", Json::Str(self.registry.version.clone())),
                ]),
            ),
        ])
    }

    fn handle_tools_list(&self) -> Json {
        let tools = vec![
            tool_def(
                "list_assets",
                "List available anvil-ui components, blocks, and shaders, optionally filtered by category.",
                schema_object(
                    vec![(
                        "category",
                        "string",
                        "Optional category filter (e.g. core, marketing, saas, ai, data, forms, navigation, effects).",
                    )],
                    &[],
                ),
            ),
            tool_def(
                "get_asset",
                "Get metadata and source files for an anvil-ui asset by ID, optionally filtered by language adapter.",
                schema_object(
                    vec![
                        ("id", "string", "Asset ID from list_assets."),
                        (
                            "lang",
                            "string",
                            "Optional adapter language (rust, dioxus, react, css, wgsl).",
                        ),
                    ],
                    &["id"],
                ),
            ),
            tool_def(
                "get_theme_tokens",
                "Get anvil-ui design tokens for a theme in JSON or generated target language format.",
                schema_object(
                    vec![
                        ("theme", "string", "Theme name (forge, vellum, obsidian)."),
                        (
                            "format",
                            "string",
                            "Optional output format (json, css, rust, typescript, python, go, swift, kotlin, csharp, gpuiKit, dioxusTheme). Defaults to json.",
                        ),
                    ],
                    &["theme"],
                ),
            ),
            tool_def(
                "install_asset",
                "Copy-and-own an anvil-ui asset and its dependencies into a directory confined inside --workspace-root.",
                schema_object(
                    vec![
                        ("id", "string", "Asset ID to install."),
                        (
                            "lang",
                            "string",
                            "Target adapter language (rust, dioxus, react, css, wgsl).",
                        ),
                        (
                            "out_dir",
                            "string",
                            "Output directory confined inside the workspace root.",
                        ),
                        (
                            "overwrite",
                            "boolean",
                            "Whether to overwrite existing files in out_dir (defaults to false).",
                        ),
                    ],
                    &["id", "lang", "out_dir"],
                ),
            ),
        ];

        json_obj([("tools", Json::Array(tools))])
    }

    fn handle_tools_call(&self, req_id: Json, params: Option<&Json>) -> String {
        let Some(params_obj) = params.and_then(Json::as_object) else {
            return json_rpc_error(req_id, -32602, "Invalid params: expected object");
        };

        let Some(name) = params_obj.get("name").and_then(Json::as_str) else {
            return json_rpc_error(req_id, -32602, "Invalid params: missing tool 'name'");
        };

        let empty_map = BTreeMap::new();
        let args = match params_obj.get("arguments") {
            None | Some(Json::Null) => &empty_map,
            Some(Json::Object(map)) => map,
            Some(_) => {
                return json_rpc_error(
                    req_id,
                    -32602,
                    "Invalid params: 'arguments' must be an object",
                );
            }
        };

        let result = match name {
            "list_assets" => self.tool_list_assets(args),
            "get_asset" => self.tool_get_asset(args),
            "get_theme_tokens" => self.tool_get_theme_tokens(args),
            "install_asset" => self.tool_install_asset(args),
            _ => {
                return json_rpc_error(req_id, -32602, &format!("Unknown tool '{name}'"));
            }
        };

        match result {
            Ok(text) => json_rpc_result(req_id, tool_content_result(&text, false)),
            Err(err_msg) => json_rpc_result(req_id, tool_content_result(&err_msg, true)),
        }
    }

    fn tool_list_assets(&self, args: &BTreeMap<String, Json>) -> Result<String, String> {
        let category_filter = opt_str(args, "category")?;

        let mut items_json = Vec::new();
        for item in &self.registry.items {
            if let Some(cat) = category_filter {
                if item.category != cat {
                    continue;
                }
            }
            let langs: Vec<Json> = item.files.keys().cloned().map(Json::Str).collect();
            let deps: Vec<Json> = item.dependencies.iter().cloned().map(Json::Str).collect();

            items_json.push(json_obj([
                ("id", Json::Str(item.id.clone())),
                ("kind", Json::Str(item.kind.clone())),
                ("category", Json::Str(item.category.clone())),
                ("description", Json::Str(item.description.clone())),
                ("dependencies", Json::Array(deps)),
                ("langs", Json::Array(langs)),
            ]));
        }

        let themes: Vec<Json> = self.registry.themes.iter().cloned().map(Json::Str).collect();
        let payload = json_obj([
            ("name", Json::Str(self.registry.name.clone())),
            ("version", Json::Str(self.registry.version.clone())),
            ("themes", Json::Array(themes)),
            ("count", Json::Number(items_json.len().to_string())),
            ("items", Json::Array(items_json)),
        ]);
        Ok(payload.to_json_string())
    }

    fn tool_get_asset(&self, args: &BTreeMap<String, Json>) -> Result<String, String> {
        let id = req_str(args, "id")?;
        let lang_filter = opt_str(args, "lang")?;

        let item = self
            .registry
            .find_item(id)
            .ok_or_else(|| format!("Unknown asset '{id}'"))?;

        let mut files_out = BTreeMap::new();
        if let Some(lang) = lang_filter {
            let paths = item.files.get(lang).ok_or_else(|| {
                let available: Vec<&str> = item.files.keys().map(String::as_str).collect();
                format!(
                    "Language '{lang}' not available for '{id}'. Available: {}",
                    available.join(", ")
                )
            })?;
            files_out.insert(lang.to_string(), self.read_adapter_files(paths)?);
        } else {
            for (lang, paths) in &item.files {
                files_out.insert(lang.clone(), self.read_adapter_files(paths)?);
            }
        }

        let deps: Vec<Json> = item.dependencies.iter().cloned().map(Json::Str).collect();
        let langs: Vec<Json> = item.files.keys().cloned().map(Json::Str).collect();

        let payload = json_obj([
            ("id", Json::Str(item.id.clone())),
            ("kind", Json::Str(item.kind.clone())),
            ("category", Json::Str(item.category.clone())),
            ("description", Json::Str(item.description.clone())),
            ("dependencies", Json::Array(deps)),
            ("availableLangs", Json::Array(langs)),
            ("files", Json::Object(files_out)),
        ]);
        Ok(payload.to_json_string())
    }

    fn read_adapter_files(&self, paths: &[String]) -> Result<Json, String> {
        let mut map = BTreeMap::new();
        for rel in paths {
            let full = self.repo_root.join(rel);
            let content = fs::read_to_string(&full)
                .map_err(|e| format!("Failed to read asset file '{rel}': {e}"))?;
            map.insert(rel.clone(), Json::Str(content));
        }
        Ok(Json::Object(map))
    }

    fn tool_get_theme_tokens(&self, args: &BTreeMap<String, Json>) -> Result<String, String> {
        let theme = req_str(args, "theme")?;

        if !self.registry.themes.iter().any(|t| t == theme) {
            return Err(format!(
                "Unknown theme '{theme}'. Available: {}",
                self.registry.themes.join(", ")
            ));
        }

        let raw_format = opt_str(args, "format")?.unwrap_or("json");

        let canonical_format = match raw_format {
            "json" => "json",
            "css" => "css",
            "rust" | "rs" => "rust",
            "typescript" | "ts" => "typescript",
            "python" | "py" => "python",
            "go" => "go",
            "swift" => "swift",
            "kotlin" | "kt" => "kotlin",
            "csharp" | "cs" => "csharp",
            "gpuiKit" | "gpui" => "gpuiKit",
            "dioxusTheme" | "dioxus" => "dioxusTheme",
            other => {
                return Err(format!(
                    "Unsupported token format '{other}'. Supported: json, css, rust, typescript, python, go, swift, kotlin, csharp, gpuiKit, dioxusTheme"
                ));
            }
        };

        if canonical_format == "json" {
            let themes_path = self.repo_root.join("core").join("tokens").join("themes.json");
            let raw = fs::read_to_string(&themes_path)
                .map_err(|e| format!("Failed to read themes.json: {e}"))?;
            let doc = parse_json(&raw)?;
            let theme_obj = doc
                .get("themes")
                .and_then(|t| t.get(theme))
                .cloned()
                .ok_or_else(|| format!("Theme '{theme}' not found in themes.json"))?;

            let mut payload = BTreeMap::from([
                ("theme".to_string(), Json::Str(theme.to_string())),
                ("format".to_string(), Json::Str("json".to_string())),
                (
                    "includedThemes".to_string(),
                    Json::Array(vec![Json::Str(theme.to_string())]),
                ),
                ("tokens".to_string(), theme_obj),
            ]);
            for key in ["version", "spacing", "motion"] {
                if let Some(val) = doc.get(key) {
                    payload.insert(key.to_string(), val.clone());
                }
            }
            return Ok(Json::Object(payload).to_json_string());
        }

        let rel_path = self
            .registry
            .token_outputs
            .get(canonical_format)
            .ok_or_else(|| format!("No token output configured for '{canonical_format}'"))?;

        if canonical_format == "dioxusTheme" && theme != "forge" {
            return Err(format!(
                "Format 'dioxusTheme' ({rel_path}) only includes the 'forge' theme; requested theme '{theme}' is not included. Use format 'json' or a multi-theme format such as 'css'."
            ));
        }

        let included_themes: Vec<Json> = if canonical_format == "dioxusTheme" {
            vec![Json::Str("forge".to_string())]
        } else {
            self.registry
                .themes
                .iter()
                .cloned()
                .map(Json::Str)
                .collect()
        };

        let full_path = self.repo_root.join(rel_path);
        let content = fs::read_to_string(&full_path)
            .map_err(|e| format!("Failed to read token output '{rel_path}': {e}"))?;

        let payload = json_obj([
            ("theme", Json::Str(theme.to_string())),
            ("format", Json::Str(canonical_format.to_string())),
            ("includedThemes", Json::Array(included_themes)),
            ("path", Json::Str(rel_path.clone())),
            ("content", Json::Str(content)),
        ]);
        Ok(payload.to_json_string())
    }

    fn tool_install_asset(&self, args: &BTreeMap<String, Json>) -> Result<String, String> {
        let id = req_str(args, "id")?;
        let lang = req_str(args, "lang")?;
        let out_dir = req_str(args, "out_dir")?;
        let overwrite = opt_bool(args, "overwrite")?.unwrap_or(false);

        // Validate asset and language before touching the filesystem.
        let mut visited = BTreeSet::new();
        let mut item_ids = Vec::new();
        collect_item_and_deps(&self.registry, id, &mut visited, &mut item_ids)?;
        for item_id in &item_ids {
            let item = self
                .registry
                .find_item(item_id)
                .ok_or_else(|| format!("Unknown dependency '{item_id}'."))?;
            if !item.files.contains_key(lang) {
                let supported: Vec<&str> = item.files.keys().map(String::as_str).collect();
                return Err(format!(
                    "Language '{lang}' not available for '{item_id}'. Available: {}",
                    supported.join(", ")
                ));
            }
        }

        // Strictly confine output directory inside workspace_root before writing anything.
        let confined_out = confine_out_dir(&self.workspace_root, out_dir)?;
        let ws_canon = fs::canonicalize(&self.workspace_root)
            .map_err(|e| format!("Failed to canonicalize workspace root: {e}"))?;

        // Refuse writes inside the anvil-ui repository root unless explicitly enabled.
        let repo_canon = if self.allow_self_install {
            None
        } else {
            let canon = fs::canonicalize(&self.repo_root)
                .map_err(|e| format!("Failed to canonicalize repository root: {e}"))?;
            if confined_out.starts_with(&canon) {
                return Err(format!(
                    "Refusing to install assets inside repository root '{}'; pass --allow-self-install to permit self-installation",
                    self.repo_root.display()
                ));
            }
            Some(canon)
        };

        // Reject overwriting any existing destination file that is a symlink.
        ensure_no_destination_symlinks(&self.registry, &item_ids, lang, &confined_out)?;

        let copied = copy_item_files(
            &self.registry,
            &self.repo_root,
            id,
            lang,
            &confined_out,
            overwrite,
        )?;

        // Re-verify confined_out after directory creation.
        let final_canon = fs::canonicalize(&confined_out)
            .map_err(|e| format!("Failed to verify installed output directory: {e}"))?;
        if !final_canon.starts_with(&ws_canon) {
            return Err(format!(
                "Output directory '{}' escaped workspace root",
                confined_out.display()
            ));
        }
        if let Some(ref repo_c) = repo_canon {
            if final_canon.starts_with(repo_c) {
                return Err(format!(
                    "Output directory '{}' resolved inside repository root",
                    confined_out.display()
                ));
            }
        }

        let files_json: Vec<Json> = copied
            .iter()
            .map(|p| {
                let rel = p.strip_prefix(&ws_canon).unwrap_or(p);
                Json::Str(rel.to_string_lossy().replace('\\', "/"))
            })
            .collect();

        let rel_out = final_canon.strip_prefix(&ws_canon).unwrap_or(&final_canon);
        let payload = json_obj([
            ("id", Json::Str(id.to_string())),
            ("lang", Json::Str(lang.to_string())),
            (
                "out_dir",
                Json::Str(rel_out.to_string_lossy().replace('\\', "/")),
            ),
            ("copiedCount", Json::Number(files_json.len().to_string())),
            ("files", Json::Array(files_json)),
        ]);
        Ok(payload.to_json_string())
    }
}

fn ensure_no_destination_symlinks(
    reg: &Registry,
    item_ids: &[String],
    lang: &str,
    confined_out: &Path,
) -> Result<(), String> {
    let mut candidate_names = Vec::new();
    for item_id in item_ids {
        if let Some(item) = reg.find_item(item_id) {
            if let Some(rels) = item.files.get(lang) {
                for rel in rels {
                    if let Some(name) = Path::new(rel).file_name() {
                        candidate_names.push(name.to_os_string());
                    }
                }
            }
        }
    }
    if lang == "dioxus" {
        candidate_names.push("mod.rs".into());
    }
    if lang == "dioxus" || lang == "react" {
        candidate_names.push("anvil.css".into());
    }
    if lang == "dioxus" || lang == "css" || lang == "react" {
        candidate_names.push("tokens.css".into());
    }
    if lang == "react" {
        candidate_names.push("tokens.ts".into());
    }
    for name in candidate_names {
        let dst = confined_out.join(&name);
        if let Ok(meta) = fs::symlink_metadata(&dst) {
            if meta.file_type().is_symlink() {
                return Err(format!(
                    "Refusing to overwrite symlink destination '{}'",
                    dst.display()
                ));
            }
        }
    }
    Ok(())
}

/// Resolves and verifies that `out_dir` is strictly confined within `workspace_root`.
/// Rejects UNC/verbatim/device paths, drive-relative paths, `..` path components,
/// partial root paths, absolute paths escaping `workspace_root`, and escaping symlinks
/// before performing any filesystem metadata or canonicalization probes.
pub fn confine_out_dir(workspace_root: &Path, out_dir: &str) -> Result<PathBuf, String> {
    let trimmed = out_dir.trim();
    if trimmed.is_empty() {
        return Err("Rejected out_dir: path must not be empty".to_string());
    }
    if trimmed.contains('\0') {
        return Err("Rejected out_dir: NUL bytes are not permitted".to_string());
    }

    // Lexical UNC, verbatim, and device-namespace rejection prior to any fs probe (prevents SMB probes).
    if trimmed.starts_with("\\\\")
        || trimmed.starts_with("//")
        || trimmed.starts_with("\\?")
        || trimmed.starts_with("/?")
    {
        return Err(format!(
            "Rejected out_dir '{out_dir}': UNC and verbatim paths are not permitted"
        ));
    }

    // Lexical drive-relative path rejection (e.g. `C:foo` or `C:`) across all platforms.
    let bytes = trimmed.as_bytes();
    if bytes.len() >= 2 && bytes[0].is_ascii_alphabetic() && bytes[1] == b':' {
        if bytes.len() == 2 || !matches!(bytes[2], b'\\' | b'/') {
            return Err(format!(
                "Rejected out_dir '{out_dir}': drive-relative paths are not permitted"
            ));
        }
    }

    if trimmed.split(['/', '\\']).any(|seg| seg == "..") {
        return Err(format!(
            "Rejected out_dir '{out_dir}': '..' path components are not permitted"
        ));
    }

    let raw_path = Path::new(trimmed);
    let mut has_prefix = false;
    for comp in raw_path.components() {
        match comp {
            Component::ParentDir => {
                return Err(format!(
                    "Rejected out_dir '{out_dir}': '..' path components are not permitted"
                ));
            }
            Component::Prefix(prefix) => {
                has_prefix = true;
                if !matches!(prefix.kind(), Prefix::Disk(_)) {
                    return Err(format!(
                        "Rejected out_dir '{out_dir}': UNC and verbatim prefixes are not permitted"
                    ));
                }
            }
            _ => {}
        }
    }

    if (raw_path.has_root() || has_prefix) && !raw_path.is_absolute() {
        return Err(format!(
            "Rejected out_dir '{out_dir}': drive-relative or root-relative paths are not permitted"
        ));
    }

    let ws_canon = fs::canonicalize(workspace_root).map_err(|e| {
        format!(
            "Workspace root '{}' does not exist or cannot be resolved: {e}",
            workspace_root.display()
        )
    })?;
    if !ws_canon.is_dir() {
        return Err(format!(
            "Workspace root '{}' is not a directory",
            workspace_root.display()
        ));
    }

    let candidate = if raw_path.is_absolute() {
        raw_path.to_path_buf()
    } else {
        ws_canon.join(raw_path)
    };

    let mut suffix = Vec::new();
    let mut probe = candidate.as_path();
    let resolved_base = loop {
        match fs::symlink_metadata(probe) {
            Ok(meta) => {
                if meta.file_type().is_symlink() {
                    let target = fs::canonicalize(probe).map_err(|e| {
                        format!(
                            "Rejected out_dir '{out_dir}': cannot resolve symlink '{}': {e}",
                            probe.display()
                        )
                    })?;
                    if !target.starts_with(&ws_canon) {
                        return Err(format!(
                            "Rejected out_dir '{out_dir}': symlink '{}' escapes workspace root",
                            probe.display()
                        ));
                    }
                    break target;
                }
                let canon = fs::canonicalize(probe).map_err(|e| {
                    format!(
                        "Rejected out_dir '{out_dir}': cannot resolve '{}': {e}",
                        probe.display()
                    )
                })?;
                if !meta.is_dir() {
                    return Err(format!(
                        "Rejected out_dir '{out_dir}': '{}' exists and is not a directory",
                        probe.display()
                    ));
                }
                break canon;
            }
            Err(err) if err.kind() == io::ErrorKind::NotFound => {
                let name = probe.file_name().ok_or_else(|| {
                    format!("Rejected out_dir '{out_dir}': path escapes workspace root")
                })?;
                suffix.push(name.to_os_string());
                probe = probe.parent().ok_or_else(|| {
                    format!("Rejected out_dir '{out_dir}': path escapes workspace root")
                })?;
            }
            Err(err) => {
                return Err(format!(
                    "Rejected out_dir '{out_dir}': failed to inspect '{}': {err}",
                    probe.display()
                ));
            }
        }
    };

    let mut resolved = resolved_base;
    for seg in suffix.into_iter().rev() {
        resolved.push(seg);
    }

    if !resolved.starts_with(&ws_canon) {
        return Err(format!(
            "Rejected out_dir '{out_dir}': path escapes workspace root '{}'",
            workspace_root.display()
        ));
    }

    Ok(resolved)
}

fn req_str<'a>(args: &'a BTreeMap<String, Json>, key: &str) -> Result<&'a str, String> {
    args.get(key)
        .and_then(Json::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| format!("Missing required string parameter '{key}'"))
}

fn opt_str<'a>(args: &'a BTreeMap<String, Json>, key: &str) -> Result<Option<&'a str>, String> {
    match args.get(key) {
        None | Some(Json::Null) => Ok(None),
        Some(Json::Str(s)) => {
            let trimmed = s.trim();
            Ok((!trimmed.is_empty()).then_some(trimmed))
        }
        Some(_) => Err(format!("'{key}' must be a string")),
    }
}

fn opt_bool(args: &BTreeMap<String, Json>, key: &str) -> Result<Option<bool>, String> {
    match args.get(key) {
        None | Some(Json::Null) => Ok(None),
        Some(Json::Bool(b)) => Ok(Some(*b)),
        Some(_) => Err(format!("'{key}' must be a boolean")),
    }
}

fn json_obj<const N: usize>(entries: [(&str, Json); N]) -> Json {
    Json::Object(BTreeMap::from(entries.map(|(k, v)| (k.to_string(), v))))
}

fn json_rpc_result(id: Json, result: Json) -> String {
    json_obj([
        ("jsonrpc", Json::Str("2.0".to_string())),
        ("id", id),
        ("result", result),
    ])
    .to_json_string()
}

fn json_rpc_error(id: Json, code: i32, message: &str) -> String {
    json_obj([
        ("jsonrpc", Json::Str("2.0".to_string())),
        ("id", id),
        (
            "error",
            json_obj([
                ("code", Json::Number(code.to_string())),
                ("message", Json::Str(message.to_string())),
            ]),
        ),
    ])
    .to_json_string()
}

fn tool_content_result(text: &str, is_error: bool) -> Json {
    json_obj([
        (
            "content",
            Json::Array(vec![json_obj([
                ("type", Json::Str("text".to_string())),
                ("text", Json::Str(text.to_string())),
            ])]),
        ),
        ("isError", Json::Bool(is_error)),
    ])
}

fn tool_def(name: &str, description: &str, input_schema: Json) -> Json {
    json_obj([
        ("name", Json::Str(name.to_string())),
        ("description", Json::Str(description.to_string())),
        ("inputSchema", input_schema),
    ])
}

fn schema_object(props: Vec<(&str, &str, &str)>, required: &[&str]) -> Json {
    let mut prop_map = BTreeMap::new();
    for (name, ty, desc) in props {
        prop_map.insert(
            name.to_string(),
            json_obj([
                ("type", Json::Str(ty.to_string())),
                ("description", Json::Str(desc.to_string())),
            ]),
        );
    }

    let mut obj = BTreeMap::from([
        ("type".to_string(), Json::Str("object".to_string())),
        ("properties".to_string(), Json::Object(prop_map)),
    ]);
    if !required.is_empty() {
        obj.insert(
            "required".to_string(),
            Json::Array(required.iter().map(|s| Json::Str((*s).to_string())).collect()),
        );
    }
    Json::Object(obj)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn repo_root() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("..")
            .join("..")
    }

    fn make_temp_dir(prefix: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("{prefix}_{nanos}"));
        fs::create_dir_all(&dir).expect("create temp dir");
        dir
    }

    fn make_fixture_repo(prefix: &str) -> PathBuf {
        let real = repo_root();
        let root = make_temp_dir(prefix);
        fs::create_dir_all(root.join("core/styles")).unwrap();
        fs::create_dir_all(root.join("core/shaders")).unwrap();
        fs::create_dir_all(root.join("core/tokens")).unwrap();
        fs::create_dir_all(root.join("dist/tokens")).unwrap();
        fs::create_dir_all(root.join("dist/themes")).unwrap();
        fs::create_dir_all(root.join("adapters/dioxus/components")).unwrap();
        fs::create_dir_all(root.join("adapters/react/components")).unwrap();

        for rel in [
            "core/styles/anvil.css",
            "core/tokens/themes.json",
            "core/shaders/forge-aurora.wgsl",
            "dist/tokens/tokens.css",
            "dist/tokens/tokens.ts",
            "dist/themes/gpui-kit.json",
            "dist/themes/dx-components-forge.css",
        ] {
            fs::copy(real.join(rel), root.join(rel)).unwrap();
        }

        fs::write(
            root.join("adapters/dioxus/components/badge.rs"),
            "pub fn Badge() {}\n",
        )
        .unwrap();
        fs::write(
            root.join("adapters/dioxus/components/button.rs"),
            "pub fn Button() {}\n",
        )
        .unwrap();
        fs::write(
            root.join("adapters/dioxus/components/card.rs"),
            "pub fn Card() {}\n",
        )
        .unwrap();
        fs::write(
            root.join("adapters/dioxus/components/dialog.rs"),
            "pub fn Dialog() {}\n",
        )
        .unwrap();
        fs::write(
            root.join("adapters/dioxus/components/input.rs"),
            "pub fn InputField() {}\n",
        )
        .unwrap();
        fs::write(
            root.join("adapters/dioxus/components/command_palette.rs"),
            "pub fn CommandPalette() {}\n",
        )
        .unwrap();

        fs::write(
            root.join("adapters/react/components/button.tsx"),
            "export function Button() { return null; }\n",
        )
        .unwrap();
        fs::write(
            root.join("adapters/react/components/input.tsx"),
            "export function InputField() { return null; }\n",
        )
        .unwrap();
        fs::write(
            root.join("adapters/react/components/data-table.tsx"),
            "export function DataTable() { return null; }\n",
        )
        .unwrap();

        let registry_json = r#"{
  "name": "anvil-ui",
  "version": "0.5.0",
  "themes": ["forge", "vellum", "obsidian"],
  "tokenOutputs": {
    "css": "dist/tokens/tokens.css",
    "typescript": "dist/tokens/tokens.ts",
    "gpuiKit": "dist/themes/gpui-kit.json",
    "dioxusTheme": "dist/themes/dx-components-forge.css"
  },
  "items": [
    {
      "id": "badge",
      "kind": "primitive",
      "category": "core",
      "description": "Badge",
      "dependencies": [],
      "files": { "dioxus": ["adapters/dioxus/components/badge.rs"] }
    },
    {
      "id": "button",
      "kind": "primitive",
      "category": "core",
      "description": "Button",
      "dependencies": [],
      "files": {
        "dioxus": ["adapters/dioxus/components/button.rs"],
        "react": ["adapters/react/components/button.tsx"]
      }
    },
    {
      "id": "card",
      "kind": "primitive",
      "category": "core",
      "description": "Card",
      "dependencies": [],
      "files": { "dioxus": ["adapters/dioxus/components/card.rs"] }
    },
    {
      "id": "dialog",
      "kind": "primitive",
      "category": "core",
      "description": "Dialog",
      "dependencies": [],
      "files": { "dioxus": ["adapters/dioxus/components/dialog.rs"] }
    },
    {
      "id": "input",
      "kind": "primitive",
      "category": "core",
      "description": "Input",
      "dependencies": [],
      "files": {
        "dioxus": ["adapters/dioxus/components/input.rs"],
        "react": ["adapters/react/components/input.tsx"]
      }
    },
    {
      "id": "command-palette",
      "kind": "block",
      "category": "saas",
      "description": "Command Palette",
      "dependencies": ["badge", "dialog", "input"],
      "files": { "dioxus": ["adapters/dioxus/components/command_palette.rs"] }
    },
    {
      "id": "data-table",
      "kind": "block",
      "category": "data",
      "description": "Data Table",
      "dependencies": ["button", "input"],
      "files": { "react": ["adapters/react/components/data-table.tsx"] }
    },
    {
      "id": "forge-aurora",
      "kind": "shader",
      "category": "effects",
      "description": "Aurora Shader",
      "dependencies": [],
      "files": { "wgsl": ["core/shaders/forge-aurora.wgsl"] }
    }
  ]
}"#;
        fs::write(root.join("core/registry.json"), registry_json).unwrap();
        root
    }

    fn extract_tool_text(resp: &Json) -> &str {
        resp.get("result")
            .and_then(|r| r.get("content"))
            .and_then(Json::as_array)
            .and_then(|a| a.first())
            .and_then(|c| c.get("text"))
            .and_then(Json::as_str)
            .expect("tool content text")
    }

    #[test]
    fn mcp_initialize_negotiates_protocol_version_ping_and_tools_list() {
        let ws = make_temp_dir("anvil_mcp_init");
        let server = McpServer::new(repo_root(), ws.clone(), false).expect("server init");

        let input = concat!(
            r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26"}}"#,
            "\n",
            r#"{"jsonrpc":"2.0","id":101,"method":"initialize","params":{"protocolVersion":"2099-01-01"}}"#,
            "\n",
            r#"{"jsonrpc":"2.0","method":"notifications/initialized"}"#,
            "\n",
            r#"{"jsonrpc":"2.0","id":2,"method":"ping"}"#,
            "\n",
            r#"{"jsonrpc":"2.0","id":"list-1","method":"tools/list"}"#,
            "\n"
        );

        let mut out_buf = Vec::new();
        server
            .serve_io(Cursor::new(input.as_bytes()), &mut out_buf)
            .expect("serve_io");

        let out_str = String::from_utf8(out_buf).expect("utf8 output");
        let lines: Vec<&str> = out_str.lines().collect();
        // notifications/initialized must emit no response -> exactly 4 lines
        assert_eq!(lines.len(), 4, "unexpected output lines: {lines:?}");

        let init_2025 = parse_json(lines[0]).expect("parse init 2025");
        assert_eq!(
            init_2025
                .get("result")
                .and_then(|r| r.get("protocolVersion"))
                .and_then(Json::as_str),
            Some("2025-03-26")
        );
        assert_eq!(
            init_2025
                .get("result")
                .and_then(|r| r.get("serverInfo"))
                .and_then(|s| s.get("version"))
                .and_then(Json::as_str),
            Some("0.5.0")
        );

        let init_fallback = parse_json(lines[1]).expect("parse init fallback");
        assert_eq!(
            init_fallback
                .get("result")
                .and_then(|r| r.get("protocolVersion"))
                .and_then(Json::as_str),
            Some("2024-11-05")
        );

        let ping_resp = parse_json(lines[2]).expect("parse ping");
        assert!(ping_resp.get("result").is_some());
        assert!(ping_resp.get("error").is_none());

        let list_resp = parse_json(lines[3]).expect("parse tools/list");
        assert_eq!(
            list_resp.get("id").and_then(Json::as_str),
            Some("list-1")
        );
        let tools = list_resp
            .get("result")
            .and_then(|r| r.get("tools"))
            .and_then(Json::as_array)
            .expect("tools array");
        let names: Vec<&str> = tools
            .iter()
            .filter_map(|t| t.get("name").and_then(Json::as_str))
            .collect();
        assert_eq!(
            names,
            vec![
                "list_assets",
                "get_asset",
                "get_theme_tokens",
                "install_asset"
            ]
        );
        assert!(tools[3]
            .get("inputSchema")
            .and_then(|s| s.get("properties"))
            .and_then(|p| p.get("overwrite"))
            .is_some());

        let _ = fs::remove_dir_all(&ws);
    }

    #[test]
    fn mcp_list_assets_get_asset_and_get_theme_tokens_included_themes() {
        let ws = make_temp_dir("anvil_mcp_read_ws");
        let real_server = McpServer::new(repo_root(), ws.clone(), false).expect("real server init");

        // 1. list_assets against live 26-item registry
        let list_all_req =
            r#"{"jsonrpc":"2.0","id":10,"method":"tools/call","params":{"name":"list_assets","arguments":{}}}"#;
        let list_all_resp = parse_json(&real_server.handle_line(list_all_req).unwrap()).unwrap();
        let list_all_payload = parse_json(extract_tool_text(&list_all_resp)).unwrap();
        assert_eq!(
            list_all_payload.get("count"),
            Some(&Json::Number("26".to_string()))
        );

        let list_effects_req = r#"{"jsonrpc":"2.0","id":101,"method":"tools/call","params":{"name":"list_assets","arguments":{"category":"effects"}}}"#;
        let list_effects_resp =
            parse_json(&real_server.handle_line(list_effects_req).unwrap()).unwrap();
        let list_effects_payload = parse_json(extract_tool_text(&list_effects_resp)).unwrap();
        assert_eq!(
            list_effects_payload.get("count"),
            Some(&Json::Number("5".to_string()))
        );
        let get_village_req = r#"{"jsonrpc":"2.0","id":102,"method":"tools/call","params":{"name":"get_asset","arguments":{"id":"snow-village","lang":"react"}}}"#;
        let get_village_resp =
            parse_json(&real_server.handle_line(get_village_req).unwrap()).unwrap();
        let get_village_payload = parse_json(extract_tool_text(&get_village_resp)).unwrap();
        let village_react_src = get_village_payload
            .get("files")
            .and_then(|f| f.get("react"))
            .and_then(|d| d.get("adapters/react/components/snow-village.tsx"))
            .and_then(Json::as_str)
            .unwrap();
        assert!(village_react_src.contains("export function SnowVillage"));

        let list_data_req = r#"{"jsonrpc":"2.0","id":11,"method":"tools/call","params":{"name":"list_assets","arguments":{"category":"data"}}}"#;
        let list_data_resp = parse_json(&real_server.handle_line(list_data_req).unwrap()).unwrap();
        let list_data_payload = parse_json(extract_tool_text(&list_data_resp)).unwrap();
        assert_eq!(
            list_data_payload.get("count"),
            Some(&Json::Number("2".to_string()))
        );

        // 2. get_asset against v0.5.0 per-component fixture
        let fixture = make_fixture_repo("anvil_mcp_read_fixture");
        let fx_server = McpServer::new(fixture.clone(), ws.clone(), false).expect("fx server");

        let get_req = r#"{"jsonrpc":"2.0","id":12,"method":"tools/call","params":{"name":"get_asset","arguments":{"id":"button","lang":"dioxus"}}}"#;
        let get_resp = parse_json(&fx_server.handle_line(get_req).unwrap()).unwrap();
        let get_payload = parse_json(extract_tool_text(&get_resp)).unwrap();
        let dioxus_src = get_payload
            .get("files")
            .and_then(|f| f.get("dioxus"))
            .and_then(|d| d.get("adapters/dioxus/components/button.rs"))
            .and_then(Json::as_str)
            .unwrap();
        assert!(dioxus_src.contains("pub fn Button"));

        let get_react_req = r#"{"jsonrpc":"2.0","id":120,"method":"tools/call","params":{"name":"get_asset","arguments":{"id":"button","lang":"react"}}}"#;
        let get_react_resp = parse_json(&fx_server.handle_line(get_react_req).unwrap()).unwrap();
        let get_react_payload = parse_json(extract_tool_text(&get_react_resp)).unwrap();
        let react_src = get_react_payload
            .get("files")
            .and_then(|f| f.get("react"))
            .and_then(|d| d.get("adapters/react/components/button.tsx"))
            .and_then(Json::as_str)
            .unwrap();
        assert!(react_src.contains("export function Button"));

        // 3. get_theme_tokens (json, multi-theme outputs, dioxusTheme)
        let tok_json_req = r#"{"jsonrpc":"2.0","id":13,"method":"tools/call","params":{"name":"get_theme_tokens","arguments":{"theme":"obsidian"}}}"#;
        let tok_json_resp = parse_json(&real_server.handle_line(tok_json_req).unwrap()).unwrap();
        let tok_payload = parse_json(extract_tool_text(&tok_json_resp)).unwrap();
        assert_eq!(
            tok_payload.get("theme").and_then(Json::as_str),
            Some("obsidian")
        );
        assert_eq!(
            tok_payload.get("includedThemes").and_then(Json::as_array),
            Some(&vec![Json::Str("obsidian".to_string())][..])
        );
        assert!(tok_payload
            .get("tokens")
            .and_then(|t| t.get("modes"))
            .and_then(|m| m.get("dark"))
            .is_some());

        for fmt in ["css", "ts", "gpuiKit"] {
            let req = format!(
                r#"{{"jsonrpc":"2.0","id":14,"method":"tools/call","params":{{"name":"get_theme_tokens","arguments":{{"theme":"forge","format":"{fmt}"}}}}}}"#
            );
            let resp = parse_json(&real_server.handle_line(&req).unwrap()).unwrap();
            let payload = parse_json(extract_tool_text(&resp)).unwrap();
            let included: Vec<&str> = payload
                .get("includedThemes")
                .and_then(Json::as_array)
                .expect("includedThemes")
                .iter()
                .filter_map(Json::as_str)
                .collect();
            assert_eq!(included, vec!["forge", "vellum", "obsidian"]);
        }

        let dx_forge_req = r#"{"jsonrpc":"2.0","id":15,"method":"tools/call","params":{"name":"get_theme_tokens","arguments":{"theme":"forge","format":"dioxusTheme"}}}"#;
        let dx_forge_resp = parse_json(&real_server.handle_line(dx_forge_req).unwrap()).unwrap();
        assert_eq!(
            dx_forge_resp.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(false))
        );
        let dx_forge_payload = parse_json(extract_tool_text(&dx_forge_resp)).unwrap();
        assert_eq!(
            dx_forge_payload
                .get("includedThemes")
                .and_then(Json::as_array),
            Some(&vec![Json::Str("forge".to_string())][..])
        );

        let dx_obs_req = r#"{"jsonrpc":"2.0","id":16,"method":"tools/call","params":{"name":"get_theme_tokens","arguments":{"theme":"obsidian","format":"dioxusTheme"}}}"#;
        let dx_obs_resp = parse_json(&real_server.handle_line(dx_obs_req).unwrap()).unwrap();
        assert_eq!(
            dx_obs_resp.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(true))
        );

        let _ = fs::remove_dir_all(&fixture);
        let _ = fs::remove_dir_all(&ws);
    }

    #[test]
    fn mcp_install_asset_mod_rs_and_overwrite_semantics() {
        let fixture = make_fixture_repo("anvil_mcp_install_fixture");
        let ws = make_temp_dir("anvil_mcp_install_ok");
        let server = McpServer::new(fixture.clone(), ws.clone(), false).expect("server init");

        // Install dioxus command-palette (generates mod.rs)
        let req = r#"{"jsonrpc":"2.0","id":20,"method":"tools/call","params":{"name":"install_asset","arguments":{"id":"command-palette","lang":"dioxus","out_dir":"src/ui"}}}"#;
        let resp = parse_json(&server.handle_line(req).unwrap()).unwrap();
        assert_eq!(
            resp.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(false))
        );

        let ui_dir = ws.join("src").join("ui");
        assert!(ui_dir.join("command_palette.rs").is_file());
        assert!(ui_dir.join("dialog.rs").is_file());
        assert!(ui_dir.join("badge.rs").is_file());
        assert!(ui_dir.join("input.rs").is_file());
        assert!(ui_dir.join("anvil.css").is_file());
        assert!(ui_dir.join("tokens.css").is_file());

        let mod_rs = fs::read_to_string(ui_dir.join("mod.rs")).expect("mod.rs generated");
        assert!(mod_rs.contains("pub mod badge;"));
        assert!(mod_rs.contains("pub mod command_palette;"));
        assert!(mod_rs.contains("pub mod dialog;"));
        assert!(mod_rs.contains("pub mod input;"));
        assert!(mod_rs.contains("pub use command_palette::*;"));

        // Re-install into same dir with overwrite=false (default) -> refused
        let dup_req = r#"{"jsonrpc":"2.0","id":21,"method":"tools/call","params":{"name":"install_asset","arguments":{"id":"card","lang":"dioxus","out_dir":"src/ui"}}}"#;
        let dup_resp = parse_json(&server.handle_line(dup_req).unwrap()).unwrap();
        assert_eq!(
            dup_resp.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(true))
        );
        assert!(extract_tool_text(&dup_resp).contains("--force"));
        assert!(!ui_dir.join("card.rs").exists());

        // Re-install with overwrite=true -> succeeds and preserves existing mod.rs entries
        let force_req = r#"{"jsonrpc":"2.0","id":22,"method":"tools/call","params":{"name":"install_asset","arguments":{"id":"card","lang":"dioxus","out_dir":"src/ui","overwrite":true}}}"#;
        let force_resp = parse_json(&server.handle_line(force_req).unwrap()).unwrap();
        assert_eq!(
            force_resp.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(false))
        );
        let updated_mod = fs::read_to_string(ui_dir.join("mod.rs")).expect("updated mod.rs");
        assert!(updated_mod.contains("pub mod card;"));
        assert!(updated_mod.contains("pub mod command_palette;"));
        assert!(updated_mod.contains("pub use card::*;"));

        // React install
        let react_req = r#"{"jsonrpc":"2.0","id":23,"method":"tools/call","params":{"name":"install_asset","arguments":{"id":"data-table","lang":"react","out_dir":"src/react-ui"}}}"#;
        let react_resp = parse_json(&server.handle_line(react_req).unwrap()).unwrap();
        assert_eq!(
            react_resp.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(false))
        );
        let react_dir = ws.join("src").join("react-ui");
        assert!(react_dir.join("data-table.tsx").is_file());
        assert!(react_dir.join("button.tsx").is_file());
        assert!(react_dir.join("input.tsx").is_file());
        assert!(react_dir.join("anvil.css").is_file());
        assert!(react_dir.join("tokens.css").is_file());
        assert!(react_dir.join("tokens.ts").is_file());

        // Absolute path *inside* workspace_root is also allowed.
        let inner_abs = ws.join("vendor").join("shaders");
        let abs_str = inner_abs.to_string_lossy().replace('\\', "\\\\");
        let abs_req = format!(
            r#"{{"jsonrpc":"2.0","id":24,"method":"tools/call","params":{{"name":"install_asset","arguments":{{"id":"forge-aurora","lang":"wgsl","out_dir":"{abs_str}"}}}}}}"#
        );
        let abs_resp = parse_json(&server.handle_line(&abs_req).unwrap()).unwrap();
        assert_eq!(
            abs_resp.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(false))
        );
        assert!(inner_abs.join("forge-aurora.wgsl").is_file());

        let _ = fs::remove_dir_all(&ws);
        let _ = fs::remove_dir_all(&fixture);
    }

    #[test]
    fn mcp_install_asset_rejects_unc_drive_relative_traversal_and_self_install() {
        let parent_dir = make_temp_dir("anvil_mcp_escape_parent");
        let ws = parent_dir.join("workspace");
        let outside = parent_dir.join("outside");
        fs::create_dir_all(&ws).unwrap();
        fs::create_dir_all(&outside).unwrap();

        let server = McpServer::new(repo_root(), ws.clone(), false).expect("server init");

        // 1. Lexical UNC / verbatim / drive-relative rejections (zero SMB probe)
        for bad_path in [
            r"\\host\share\out",
            "//host/share/out",
            r"\\?\C:\temp\out",
            "C:relative",
            "../outside",
            "a/../b",
        ] {
            assert!(
                confine_out_dir(&ws, bad_path).is_err(),
                "expected confine_out_dir to reject '{bad_path}'"
            );
            let escaped_json = bad_path.replace('\\', "\\\\");
            let req = format!(
                r#"{{"jsonrpc":"2.0","id":30,"method":"tools/call","params":{{"name":"install_asset","arguments":{{"id":"forge-aurora","lang":"wgsl","out_dir":"{escaped_json}"}}}}}}"#
            );
            let resp = parse_json(&server.handle_line(&req).unwrap()).unwrap();
            assert_eq!(
                resp.get("result").and_then(|r| r.get("isError")),
                Some(&Json::Bool(true)),
                "expected install_asset error for '{bad_path}'"
            );
        }
        assert!(!outside.join("forge-aurora.wgsl").exists());
        assert!(!ws.join("b").exists());

        // 2. Escaping absolute path
        let outside_escaped = outside.join("sub");
        let abs_str = outside_escaped.to_string_lossy().replace('\\', "\\\\");
        let req_abs = format!(
            r#"{{"jsonrpc":"2.0","id":32,"method":"tools/call","params":{{"name":"install_asset","arguments":{{"id":"forge-aurora","lang":"wgsl","out_dir":"{abs_str}"}}}}}}"#
        );
        let resp_abs = parse_json(&server.handle_line(&req_abs).unwrap()).unwrap();
        assert_eq!(
            resp_abs.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(true))
        );
        assert!(!outside_escaped.exists());

        // 3. Symlink inside workspace pointing outside (when OS allows creating symlinks)
        let link_path = ws.join("escape_link");
        #[cfg(unix)]
        let symlink_created = std::os::unix::fs::symlink(&outside, &link_path).is_ok();
        #[cfg(windows)]
        let symlink_created = std::os::windows::fs::symlink_dir(&outside, &link_path).is_ok();

        if symlink_created {
            let req_link = r#"{"jsonrpc":"2.0","id":33,"method":"tools/call","params":{"name":"install_asset","arguments":{"id":"forge-aurora","lang":"wgsl","out_dir":"escape_link/sub"}}}"#;
            let resp_link = parse_json(&server.handle_line(req_link).unwrap()).unwrap();
            assert_eq!(
                resp_link.get("result").and_then(|r| r.get("isError")),
                Some(&Json::Bool(true))
            );
            assert!(!outside.join("sub").exists());
        }

        // 4. Self-install block inside repo_root unless allow_self_install is enabled
        let fixture = make_fixture_repo("anvil_mcp_self_install_guard");
        let self_blocked = McpServer::new(fixture.clone(), fixture.clone(), false).unwrap();
        let self_req = r#"{"jsonrpc":"2.0","id":34,"method":"tools/call","params":{"name":"install_asset","arguments":{"id":"button","lang":"dioxus","out_dir":"tmp_self_out"}}}"#;
        let self_resp = parse_json(&self_blocked.handle_line(self_req).unwrap()).unwrap();
        assert_eq!(
            self_resp.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(true))
        );
        assert!(extract_tool_text(&self_resp).contains("--allow-self-install"));
        assert!(!fixture.join("tmp_self_out").exists());

        let self_allowed = McpServer::new(fixture.clone(), fixture.clone(), true).unwrap();
        let allowed_resp = parse_json(&self_allowed.handle_line(self_req).unwrap()).unwrap();
        assert_eq!(
            allowed_resp.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(false))
        );
        assert!(fixture.join("tmp_self_out").join("button.rs").is_file());

        let _ = fs::remove_dir_all(&fixture);
        let _ = fs::remove_dir_all(&parent_dir);
    }

    #[test]
    fn mcp_error_handling_and_escaping_roundtrip() {
        let ws = make_temp_dir("anvil_mcp_errors");
        let server = McpServer::new(repo_root(), ws.clone(), false).expect("server init");

        // Malformed JSON -> -32700
        let parse_err = parse_json(&server.handle_line("{bad json").unwrap()).unwrap();
        assert_eq!(
            parse_err.get("error").and_then(|e| e.get("code")),
            Some(&Json::Number("-32700".to_string()))
        );

        // Unknown method -> -32601
        let meth_err = parse_json(
            &server
                .handle_line(r#"{"jsonrpc":"2.0","id":40,"method":"nope"}"#)
                .unwrap(),
        )
        .unwrap();
        assert_eq!(
            meth_err.get("error").and_then(|e| e.get("code")),
            Some(&Json::Number("-32601".to_string()))
        );

        // Unknown asset -> isError: true
        let unknown_asset = parse_json(
            &server
                .handle_line(r#"{"jsonrpc":"2.0","id":41,"method":"tools/call","params":{"name":"get_asset","arguments":{"id":"does-not-exist"}}}"#)
                .unwrap(),
        )
        .unwrap();
        assert_eq!(
            unknown_asset.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(true))
        );

        // Unknown theme -> isError: true
        let unknown_theme = parse_json(
            &server
                .handle_line(r#"{"jsonrpc":"2.0","id":42,"method":"tools/call","params":{"name":"get_theme_tokens","arguments":{"theme":"neon"}}}"#)
                .unwrap(),
        )
        .unwrap();
        assert_eq!(
            unknown_theme.get("result").and_then(|r| r.get("isError")),
            Some(&Json::Bool(true))
        );

        // Empty and root-relative out_dir rejected
        for bad_out in ["", "   ", "/outside/abs"] {
            let req = format!(
                r#"{{"jsonrpc":"2.0","id":43,"method":"tools/call","params":{{"name":"install_asset","arguments":{{"id":"button","lang":"dioxus","out_dir":"{bad_out}"}}}}}}"#
            );
            let resp = parse_json(&server.handle_line(&req).unwrap()).unwrap();
            assert_eq!(
                resp.get("result").and_then(|r| r.get("isError")),
                Some(&Json::Bool(true)),
                "expected rejection for '{bad_out}'"
            );
        }

        // JSON string escaping roundtrip
        let mut obj = BTreeMap::new();
        obj.insert(
            "msg".to_string(),
            Json::Str("line1\nline2\t\"quoted\"\\slash".to_string()),
        );
        let serialized = Json::Object(obj).to_json_string();
        let reparsed = parse_json(&serialized).unwrap();
        assert_eq!(
            reparsed.get("msg").and_then(Json::as_str),
            Some("line1\nline2\t\"quoted\"\\slash")
        );

        let _ = fs::remove_dir_all(&ws);
    }
}
