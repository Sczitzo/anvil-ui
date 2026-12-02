//! `anvil` CLI — list, inspect, copy-and-own, and verify `anvil-ui` assets.

mod mcp;
mod registry;

use registry::{find_repo_root, Registry};
use std::collections::BTreeSet;
use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process;

fn print_usage() {
    eprintln!(
        "\
anvil-cli 0.4.0 — Open-source UI catalog & copy-and-own installer

USAGE:
  anvil list
  anvil info <id>
  anvil add <id> --lang <rust|dioxus|react|css|wgsl> --out <dir>
  anvil check
  anvil mcp [--workspace-root <dir>]"
    );
}

pub(crate) fn collect_item_and_deps(
    reg: &Registry,
    id: &str,
    visited: &mut BTreeSet<String>,
    ordered: &mut Vec<String>,
) -> Result<(), String> {
    if !visited.insert(id.to_string()) {
        return Ok(());
    }
    let item = reg
        .find_item(id)
        .ok_or_else(|| format!("Unknown component or block '{id}'. Run `anvil list`."))?;
    for dep in &item.dependencies {
        collect_item_and_deps(reg, dep, visited, ordered)?;
    }
    ordered.push(id.to_string());
    Ok(())
}

pub(crate) fn copy_item_files(
    reg: &Registry,
    repo_root: &Path,
    id: &str,
    lang: &str,
    out_dir: &Path,
) -> Result<Vec<PathBuf>, String> {
    let mut visited = BTreeSet::new();
    let mut item_ids = Vec::new();
    collect_item_and_deps(reg, id, &mut visited, &mut item_ids)?;

    fs::create_dir_all(out_dir)
        .map_err(|e| format!("Failed to create output directory {}: {e}", out_dir.display()))?;

    let mut copied = Vec::new();
    let mut seen_paths = BTreeSet::new();

    for item_id in &item_ids {
        let item = reg
            .find_item(item_id)
            .ok_or_else(|| format!("Unknown dependency '{item_id}'."))?;
        let rel_paths = item.files.get(lang).ok_or_else(|| {
            let supported: Vec<&str> = item.files.keys().map(String::as_str).collect();
            format!(
                "Language '{lang}' not available for '{item_id}'. Available: {}",
                supported.join(", ")
            )
        })?;
        for rel in rel_paths {
            if !seen_paths.insert(rel.clone()) {
                continue;
            }
            let src = repo_root.join(rel);
            let file_name = Path::new(rel)
                .file_name()
                .ok_or_else(|| format!("Invalid path in registry: {rel}"))?;
            let dst = out_dir.join(file_name);
            fs::copy(&src, &dst)
                .map_err(|e| format!("Failed to copy {} -> {}: {e}", src.display(), dst.display()))?;
            copied.push(dst);
        }
    }

    // Dioxus and React templates depend on `anvil.css` and `tokens.css` (React also uses `tokens.ts`);
    // CSS installs also include `tokens.css`.
    if lang == "dioxus" || lang == "react" {
        copy_support_file(
            repo_root,
            "core/styles/anvil.css",
            out_dir,
            "anvil.css",
            &mut copied,
        )?;
    }
    if lang == "dioxus" || lang == "css" || lang == "react" {
        if let Some(css_tokens) = reg.token_outputs.get("css") {
            copy_support_file(repo_root, css_tokens, out_dir, "tokens.css", &mut copied)?;
        }
    }
    if lang == "react" {
        if let Some(ts_tokens) = reg.token_outputs.get("typescript") {
            copy_support_file(repo_root, ts_tokens, out_dir, "tokens.ts", &mut copied)?;
        }
    }

    Ok(copied)
}

fn copy_support_file(
    repo_root: &Path,
    rel: &str,
    out_dir: &Path,
    out_name: &str,
    copied: &mut Vec<PathBuf>,
) -> Result<(), String> {
    let src = repo_root.join(rel);
    let dst = out_dir.join(out_name);
    fs::copy(&src, &dst).map_err(|e| format!("Failed to copy {}: {e}", src.display()))?;
    copied.push(dst);
    Ok(())
}

fn next_flag_value<'a>(args: &'a [String], idx: usize, flag: &str) -> Result<&'a str, String> {
    let val = args
        .get(idx + 1)
        .ok_or_else(|| format!("Flag '{flag}' requires a value."))?;
    if val.starts_with("--") {
        return Err(format!("Flag '{flag}' requires a value, got '{val}'."));
    }
    Ok(val.as_str())
}

fn run_cli(args: &[String], repo_root: &Path) -> Result<String, String> {
    let reg_path = repo_root.join("core").join("registry.json");
    let reg = Registry::load(&reg_path)?;

    let cmd = args.first().map(String::as_str).unwrap_or("help");
    match cmd {
        "list" => {
            let mut out = format!(
                "{} v{} — Themes: {}\n\nItems ({}):\n",
                reg.name,
                reg.version,
                reg.themes.join(", "),
                reg.items.len()
            );
            for item in &reg.items {
                out.push_str(&format!(
                    "  - {:<22} [{:<9} / {:<9}] {}\n",
                    item.id, item.kind, item.category, item.description
                ));
            }
            Ok(out)
        }
        "info" => {
            let id = args.get(1).ok_or("Missing <id>. Usage: anvil info <id>")?;
            let item = reg
                .find_item(id)
                .ok_or_else(|| format!("Unknown item '{id}'."))?;
            let langs: Vec<&str> = item.files.keys().map(String::as_str).collect();
            let deps = if item.dependencies.is_empty() {
                "none".to_string()
            } else {
                item.dependencies.join(", ")
            };
            Ok(format!(
                "{} ({}, {})\nDescription: {}\nDependencies: {}\nAdapters: {}\n",
                item.id,
                item.kind,
                item.category,
                item.description,
                deps,
                langs.join(", ")
            ))
        }
        "add" => {
            let id = args
                .get(1)
                .ok_or("Missing <id>. Usage: anvil add <id> --lang <lang> --out <dir>")?;
            let mut lang: Option<&str> = None;
            let mut out_dir: Option<&str> = None;
            let mut i = 2;
            while i < args.len() {
                match args[i].as_str() {
                    "--lang" => {
                        lang = Some(next_flag_value(args, i, "--lang")?);
                        i += 2;
                    }
                    "--out" => {
                        out_dir = Some(next_flag_value(args, i, "--out")?);
                        i += 2;
                    }
                    other => return Err(format!("Unknown flag '{other}'")),
                }
            }
            let lang = lang.unwrap_or("dioxus");
            let out_dir = Path::new(out_dir.unwrap_or("./anvil_ui_out"));
            let copied = copy_item_files(&reg, repo_root, id, lang, out_dir)?;
            let mut msg = format!("Copied {} file(s) for '{id}' ({lang}):\n", copied.len());
            for p in copied {
                msg.push_str(&format!("  -> {}\n", p.display()));
            }
            Ok(msg)
        }
        "check" => match reg.check_files(repo_root) {
            Ok(count) => Ok(format!(
                "OK: verified {count} registry paths across {} items and {} token targets.",
                reg.items.len(),
                reg.token_outputs.len()
            )),
            Err(missing) => Err(missing.join("\n")),
        },
        "mcp" => {
            let mut workspace_root: Option<PathBuf> = None;
            let mut i = 1;
            while i < args.len() {
                match args[i].as_str() {
                    "--workspace-root" => {
                        let val = next_flag_value(args, i, "--workspace-root")?;
                        workspace_root = Some(PathBuf::from(val));
                        i += 2;
                    }
                    other => return Err(format!("Unknown flag '{other}'")),
                }
            }
            let ws = workspace_root.unwrap_or_else(|| PathBuf::from("."));
            let server = mcp::McpServer::new(repo_root.to_path_buf(), ws)?;
            eprintln!(
                "anvil-mcp {} listening on stdio (workspace root: {})",
                server.registry.version,
                server.workspace_root.display()
            );
            server.serve_stdio()?;
            Ok(String::new())
        }
        _ => {
            print_usage();
            Err("Invalid or missing command.".to_string())
        }
    }
}

fn main() {
    let args: Vec<String> = env::args().skip(1).collect();
    if args.is_empty() || matches!(args[0].as_str(), "-h" | "--help" | "help") {
        print_usage();
        return;
    }

    let cwd = env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    let repo_root = find_repo_root(&cwd)
        .or_else(|| {
            env::current_exe()
                .ok()
                .and_then(|exe| exe.parent().and_then(find_repo_root))
        })
        .unwrap_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../.."));

    match run_cli(&args, &repo_root) {
        Ok(output) => print!("{output}"),
        Err(err) => {
            eprintln!("Error: {err}");
            process::exit(1);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn repo_root() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("..")
            .join("..")
    }

    #[test]
    fn cli_list_info_and_check_pass_on_repo() {
        let root = repo_root();
        let list_out = run_cli(&["list".into()], &root).expect("list");
        assert!(list_out.contains("Items (24):"));
        assert!(list_out.contains("command-palette"));
        assert!(list_out.contains("forge-aurora"));
        assert!(list_out.contains("chart-suite"));
        assert!(list_out.contains("data-table"));
        assert!(list_out.contains("multi-step-form"));
        assert!(list_out.contains("date-picker"));
        assert!(list_out.contains("file-dropzone"));
        assert!(list_out.contains("collapsible-sidebar"));

        let info_out = run_cli(&["info".into(), "button".into()], &root).expect("info");
        assert!(info_out.contains("dioxus"));
        assert!(info_out.contains("react"));

        let check_out = run_cli(&["check".into()], &root).expect("check");
        assert!(check_out.starts_with("OK:"));
    }

    #[test]
    fn cli_check_fails_on_broken_registry_and_missing_symbol() {
        let broken_json = r#"{
          "name": "anvil-ui",
          "version": "0.2.0",
          "themes": ["forge"],
          "tokenOutputs": { "css": "dist/tokens/does-not-exist.css" },
          "items": [
            {
              "id": "toast",
              "kind": "primitive",
              "category": "core",
              "description": "Toast",
              "dependencies": [],
              "files": { "dioxus": ["adapters/dioxus/blocks.rs"], "react": ["adapters/react/blocks.tsx"] }
            }
          ]
        }"#;
        let reg = Registry::from_json_str(broken_json).expect("valid json");
        let errs = reg.check_files(&repo_root()).unwrap_err();
        assert!(errs.iter().any(|e| e.contains("does-not-exist.css")));
        assert!(errs.iter().any(|e| e.contains("pub fn Toast")));
        assert!(errs.iter().any(|e| e.contains("export function Toast")));
    }

    #[test]
    fn cli_add_resolves_dependencies_stylesheets_and_wgsl() {
        let root = repo_root();
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let tmp_out = env::temp_dir().join(format!("anvil_cli_test_{nanos}"));

        let args = vec![
            "add".into(),
            "command-palette".into(),
            "--lang".into(),
            "dioxus".into(),
            "--out".into(),
            tmp_out.to_string_lossy().to_string(),
        ];
        let out = run_cli(&args, &root).expect("add command-palette");
        assert!(out.contains("Copied 4 file(s)"));

        let copied_blocks =
            fs::read_to_string(tmp_out.join("blocks.rs")).expect("read blocks.rs");
        let copied_primitives =
            fs::read_to_string(tmp_out.join("primitives.rs")).expect("read primitives.rs");
        let copied_anvil_css =
            fs::read_to_string(tmp_out.join("anvil.css")).expect("read anvil.css");
        let copied_tokens_css =
            fs::read_to_string(tmp_out.join("tokens.css")).expect("read tokens.css");
        assert!(copied_blocks.contains("pub fn CommandPalette"));
        assert!(copied_primitives.contains("pub fn Dialog"));
        assert!(copied_anvil_css.contains(".av-cmdk"));
        assert!(copied_tokens_css.contains("--av-primary"));

        let wgsl_args = vec![
            "add".into(),
            "forge-aurora".into(),
            "--lang".into(),
            "wgsl".into(),
            "--out".into(),
            tmp_out.to_string_lossy().to_string(),
        ];
        let wgsl_out = run_cli(&wgsl_args, &root).expect("add forge-aurora");
        assert!(wgsl_out.contains("Copied 1 file(s)"));
        let copied_wgsl =
            fs::read_to_string(tmp_out.join("forge-aurora.wgsl")).expect("read wgsl");
        assert!(copied_wgsl.contains("struct AnvilUniforms"));

        let _ = fs::remove_dir_all(&tmp_out);
    }

    #[test]
    fn cli_add_react_copies_tsx_stylesheets_and_tokens() {
        let root = repo_root();
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let tmp_out = env::temp_dir().join(format!("anvil_cli_react_test_{nanos}"));

        let args = vec![
            "add".into(),
            "data-table".into(),
            "--lang".into(),
            "react".into(),
            "--out".into(),
            tmp_out.to_string_lossy().to_string(),
        ];
        let out = run_cli(&args, &root).expect("add data-table --lang react");
        assert!(out.contains("Copied 5 file(s)"));

        let copied_blocks =
            fs::read_to_string(tmp_out.join("blocks.tsx")).expect("read blocks.tsx");
        let copied_primitives =
            fs::read_to_string(tmp_out.join("primitives.tsx")).expect("read primitives.tsx");
        let copied_anvil_css =
            fs::read_to_string(tmp_out.join("anvil.css")).expect("read anvil.css");
        let copied_tokens_css =
            fs::read_to_string(tmp_out.join("tokens.css")).expect("read tokens.css");
        let copied_tokens_ts =
            fs::read_to_string(tmp_out.join("tokens.ts")).expect("read tokens.ts");
        assert!(copied_blocks.contains("export function DataTable"));
        assert!(copied_primitives.contains("export function Button"));
        assert!(copied_anvil_css.contains(".av-table"));
        assert!(copied_tokens_css.contains("--av-primary"));
        assert!(!copied_tokens_ts.is_empty());

        let _ = fs::remove_dir_all(&tmp_out);
    }

    #[test]
    fn cli_rejects_missing_flag_values() {
        let root = repo_root();
        let err = run_cli(&["add".into(), "button".into(), "--lang".into()], &root).unwrap_err();
        assert!(err.contains("requires a value"));

        let mcp_err = run_cli(&["mcp".into(), "--workspace-root".into()], &root).unwrap_err();
        assert!(mcp_err.contains("requires a value"));
    }
}
