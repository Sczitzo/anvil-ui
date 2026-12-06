//! Minimal zero-dependency JSON parser and registry loader for `core/registry.json`.

use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Json {
    Null,
    Bool(bool),
    Number(String),
    Str(String),
    Array(Vec<Json>),
    Object(BTreeMap<String, Json>),
}

impl Json {
    pub fn as_str(&self) -> Option<&str> {
        match self {
            Json::Str(s) => Some(s.as_str()),
            _ => None,
        }
    }

    pub fn as_array(&self) -> Option<&[Json]> {
        match self {
            Json::Array(a) => Some(a.as_slice()),
            _ => None,
        }
    }

    pub fn as_object(&self) -> Option<&BTreeMap<String, Json>> {
        match self {
            Json::Object(o) => Some(o),
            _ => None,
        }
    }

    pub fn get(&self, key: &str) -> Option<&Json> {
        self.as_object()?.get(key)
    }

    pub fn to_json_string(&self) -> String {
        let mut out = String::new();
        self.write_json(&mut out);
        out
    }

    fn write_json(&self, out: &mut String) {
        match self {
            Json::Null => out.push_str("null"),
            Json::Bool(b) => out.push_str(if *b { "true" } else { "false" }),
            Json::Number(n) => out.push_str(n),
            Json::Str(s) => write_json_str(s, out),
            Json::Array(items) => {
                out.push('[');
                for (idx, item) in items.iter().enumerate() {
                    if idx > 0 {
                        out.push(',');
                    }
                    item.write_json(out);
                }
                out.push(']');
            }
            Json::Object(map) => {
                out.push('{');
                for (idx, (k, v)) in map.iter().enumerate() {
                    if idx > 0 {
                        out.push(',');
                    }
                    write_json_str(k, out);
                    out.push(':');
                    v.write_json(out);
                }
                out.push('}');
            }
        }
    }
}

pub fn write_json_str(s: &str, out: &mut String) {
    out.push('"');
    for ch in s.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\u{0008}' => out.push_str("\\b"),
            '\u{000C}' => out.push_str("\\f"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => {
                out.push_str(&format!("\\u{:04x}", c as u32));
            }
            c => out.push(c),
        }
    }
    out.push('"');
}

struct Parser<'a> {
    bytes: &'a [u8],
    pos: usize,
}

impl<'a> Parser<'a> {
    fn new(input: &'a str) -> Self {
        Self {
            bytes: input.as_bytes(),
            pos: 0,
        }
    }

    fn skip_ws(&mut self) {
        while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_whitespace() {
            self.pos += 1;
        }
    }

    fn peek(&mut self) -> Option<u8> {
        self.skip_ws();
        self.bytes.get(self.pos).copied()
    }

    fn expect(&mut self, ch: u8) -> Result<(), String> {
        self.skip_ws();
        match self.bytes.get(self.pos).copied() {
            Some(b) if b == ch => {
                self.pos += 1;
                Ok(())
            }
            other => Err(format!(
                "Expected '{}' at byte {}, got {:?}",
                ch as char,
                self.pos,
                other.map(|c| c as char)
            )),
        }
    }

    fn parse_value(&mut self) -> Result<Json, String> {
        match self.peek() {
            Some(b'{') => self.parse_object(),
            Some(b'[') => self.parse_array(),
            Some(b'"') => self.parse_string().map(Json::Str),
            Some(b't') => self.parse_literal("true", Json::Bool(true)),
            Some(b'f') => self.parse_literal("false", Json::Bool(false)),
            Some(b'n') => self.parse_literal("null", Json::Null),
            Some(b'-' | b'0'..=b'9') => self.parse_number(),
            other => Err(format!("Unexpected token at byte {}: {:?}", self.pos, other)),
        }
    }

    fn parse_literal(&mut self, lit: &str, val: Json) -> Result<Json, String> {
        let end = self.pos + lit.len();
        if self.bytes.get(self.pos..end) == Some(lit.as_bytes()) {
            self.pos = end;
            Ok(val)
        } else {
            Err(format!("Invalid literal at byte {}", self.pos))
        }
    }

    fn parse_number(&mut self) -> Result<Json, String> {
        let start = self.pos;
        if self.bytes.get(self.pos) == Some(&b'-') {
            self.pos += 1;
        }
        match self.bytes.get(self.pos).copied() {
            Some(b'0') => {
                self.pos += 1;
                if matches!(self.bytes.get(self.pos), Some(b'0'..=b'9')) {
                    return Err(format!("Invalid leading zero in number at byte {start}"));
                }
            }
            Some(b'1'..=b'9') => {
                self.pos += 1;
                while matches!(self.bytes.get(self.pos), Some(b'0'..=b'9')) {
                    self.pos += 1;
                }
            }
            _ => return Err(format!("Invalid JSON number at byte {start}")),
        }

        if self.bytes.get(self.pos) == Some(&b'.') {
            self.pos += 1;
            if !matches!(self.bytes.get(self.pos), Some(b'0'..=b'9')) {
                return Err(format!(
                    "Expected digit after decimal point at byte {}",
                    self.pos
                ));
            }
            while matches!(self.bytes.get(self.pos), Some(b'0'..=b'9')) {
                self.pos += 1;
            }
        }

        if matches!(self.bytes.get(self.pos), Some(b'e' | b'E')) {
            self.pos += 1;
            if matches!(self.bytes.get(self.pos), Some(b'+' | b'-')) {
                self.pos += 1;
            }
            if !matches!(self.bytes.get(self.pos), Some(b'0'..=b'9')) {
                return Err(format!("Expected digit in exponent at byte {}", self.pos));
            }
            while matches!(self.bytes.get(self.pos), Some(b'0'..=b'9')) {
                self.pos += 1;
            }
        }

        if matches!(
            self.bytes.get(self.pos),
            Some(b'0'..=b'9' | b'.' | b'e' | b'E' | b'+' | b'-')
        ) {
            return Err(format!(
                "Unexpected numeric character '{}' at byte {}",
                self.bytes[self.pos] as char, self.pos
            ));
        }

        let s = std::str::from_utf8(&self.bytes[start..self.pos]).map_err(|e| e.to_string())?;
        Ok(Json::Number(s.to_string()))
    }

    fn parse_hex4(&mut self) -> Result<u16, String> {
        let slice = self
            .bytes
            .get(self.pos..self.pos + 4)
            .ok_or_else(|| "Truncated \\uXXXX escape".to_string())?;
        let hex_str = std::str::from_utf8(slice).map_err(|e| e.to_string())?;
        self.pos += 4;
        u16::from_str_radix(hex_str, 16).map_err(|e| format!("Invalid hex escape: {e}"))
    }

    fn parse_string(&mut self) -> Result<String, String> {
        self.expect(b'"')?;
        let mut out = String::new();
        while self.pos < self.bytes.len() {
            let b = self.bytes[self.pos];
            self.pos += 1;
            if b == b'"' {
                return Ok(out);
            }
            if b == b'\\' {
                let esc = *self
                    .bytes
                    .get(self.pos)
                    .ok_or_else(|| "Unterminated escape".to_string())?;
                self.pos += 1;
                match esc {
                    b'"' => out.push('"'),
                    b'\\' => out.push('\\'),
                    b'/' => out.push('/'),
                    b'b' => out.push('\u{0008}'),
                    b'f' => out.push('\u{000C}'),
                    b'n' => out.push('\n'),
                    b'r' => out.push('\r'),
                    b't' => out.push('\t'),
                    b'u' => {
                        let code = self.parse_hex4()?;
                        let ch = if (0xD800..=0xDBFF).contains(&code) {
                            if self.bytes.get(self.pos..self.pos + 2) != Some(b"\\u") {
                                return Err(format!(
                                    "Unpaired high UTF-16 surrogate \\u{code:04x}"
                                ));
                            }
                            self.pos += 2;
                            let low = self.parse_hex4()?;
                            if !(0xDC00..=0xDFFF).contains(&low) {
                                return Err(format!(
                                    "Invalid low UTF-16 surrogate \\u{low:04x} after \\u{code:04x}"
                                ));
                            }
                            let combined = 0x10000
                                + (((code as u32 - 0xD800) << 10) | (low as u32 - 0xDC00));
                            char::from_u32(combined).ok_or_else(|| {
                                format!("Invalid combined unicode scalar {combined:#x}")
                            })?
                        } else if (0xDC00..=0xDFFF).contains(&code) {
                            return Err(format!("Unpaired low UTF-16 surrogate \\u{code:04x}"));
                        } else {
                            char::from_u32(code as u32)
                                .ok_or_else(|| format!("Invalid unicode scalar {code:#x}"))?
                        };
                        out.push(ch);
                    }
                    _ => return Err(format!("Unsupported escape \\{}", esc as char)),
                }
            } else if b < 0x20 {
                return Err(format!("Unescaped control character {b:#x} in string"));
            } else {
                let slice = std::str::from_utf8(&self.bytes[self.pos - 1..])
                    .map_err(|e| e.to_string())?;
                let ch = slice.chars().next().ok_or("EOF")?;
                out.push(ch);
                self.pos += ch.len_utf8() - 1;
            }
        }
        Err("Unterminated string".to_string())
    }

    fn parse_array(&mut self) -> Result<Json, String> {
        self.expect(b'[')?;
        let mut items = Vec::new();
        if self.peek() == Some(b']') {
            self.pos += 1;
            return Ok(Json::Array(items));
        }
        loop {
            items.push(self.parse_value()?);
            match self.peek() {
                Some(b',') => self.pos += 1,
                Some(b']') => {
                    self.pos += 1;
                    return Ok(Json::Array(items));
                }
                _ => return Err(format!("Expected ',' or ']' at byte {}", self.pos)),
            }
        }
    }

    fn parse_object(&mut self) -> Result<Json, String> {
        self.expect(b'{')?;
        let mut map = BTreeMap::new();
        if self.peek() == Some(b'}') {
            self.pos += 1;
            return Ok(Json::Object(map));
        }
        loop {
            let key = self.parse_string()?;
            self.expect(b':')?;
            let val = self.parse_value()?;
            map.insert(key, val);
            match self.peek() {
                Some(b',') => self.pos += 1,
                Some(b'}') => {
                    self.pos += 1;
                    return Ok(Json::Object(map));
                }
                _ => return Err(format!("Expected ',' or '}}' at byte {}", self.pos)),
            }
        }
    }
}

pub fn parse_json(input: &str) -> Result<Json, String> {
    let mut p = Parser::new(input);
    let val = p.parse_value()?;
    p.skip_ws();
    if p.pos != p.bytes.len() {
        return Err(format!("Trailing characters at byte {}", p.pos));
    }
    Ok(val)
}

#[derive(Debug, Clone)]
pub struct RegistryItem {
    pub id: String,
    pub kind: String,
    pub category: String,
    pub description: String,
    pub dependencies: Vec<String>,
    pub files: BTreeMap<String, Vec<String>>,
}

#[derive(Debug, Clone)]
pub struct Registry {
    pub name: String,
    pub version: String,
    pub themes: Vec<String>,
    pub token_outputs: BTreeMap<String, String>,
    pub items: Vec<RegistryItem>,
}

fn expected_dioxus_symbol(id: &str) -> &'static str {
    match id {
        "button" => "pub fn Button",
        "input" => "pub fn InputField",
        "card" => "pub fn Card",
        "badge" => "pub fn Badge",
        "dialog" => "pub fn Dialog",
        "tabs" => "pub fn Tabs",
        "select" => "pub fn Select",
        "toast" => "pub fn Toast",
        "marketing-hero" => "pub fn MarketingHero",
        "saas-dashboard-shell" => "pub fn SaasDashboardShell",
        "ai-chat-workspace" => "pub fn AiChatWorkbench",
        "pricing-grid" => "pub fn PricingGrid",
        "command-palette" => "pub fn CommandPalette",
        "auth-flow" => "pub fn AuthFlow",
        "bento-feature-grid" => "pub fn BentoGrid",
        "chart-suite" => "pub fn BarChart",
        "data-table" => "pub fn DataTable",
        "multi-step-form" => "pub fn MultiStepForm",
        "date-picker" => "pub fn DatePicker",
        "file-dropzone" => "pub fn FileDropzone",
        "collapsible-sidebar" => "pub fn CollapsibleSidebar",
        "frost-surface" => "pub fn FrostSurface",
        "snow-village" => "pub fn SnowVillage",
        _ => "",
    }
}

fn expected_react_symbol(id: &str) -> &'static str {
    match id {
        "button" => "export function Button",
        "input" => "export function InputField",
        "card" => "export function Card",
        "badge" => "export function Badge",
        "dialog" => "export function Dialog",
        "tabs" => "export function Tabs",
        "select" => "export function Select",
        "toast" => "export function Toast",
        "marketing-hero" => "export function MarketingHero",
        "saas-dashboard-shell" => "export function SaasDashboardShell",
        "ai-chat-workspace" => "export function AiChatWorkbench",
        "pricing-grid" => "export function PricingGrid",
        "command-palette" => "export function CommandPalette",
        "auth-flow" => "export function AuthFlow",
        "bento-feature-grid" => "export function BentoGrid",
        "chart-suite" => "export function BarChart",
        "data-table" => "export function DataTable",
        "multi-step-form" => "export function MultiStepForm",
        "date-picker" => "export function DatePicker",
        "file-dropzone" => "export function FileDropzone",
        "collapsible-sidebar" => "export function CollapsibleSidebar",
        "frost-surface" => "export function FrostSurface",
        "snow-village" => "export function SnowVillage",
        _ => "",
    }
}

impl Registry {
    pub fn load(path: &Path) -> Result<Self, String> {
        let raw = fs::read_to_string(path)
            .map_err(|e| format!("Failed to read {}: {e}", path.display()))?;
        Self::from_json_str(&raw)
    }

    pub fn from_json_str(raw: &str) -> Result<Self, String> {
        let doc = parse_json(raw)?;
        let name = doc
            .get("name")
            .and_then(Json::as_str)
            .ok_or("Missing registry 'name'")?
            .to_string();
        let version = doc
            .get("version")
            .and_then(Json::as_str)
            .ok_or("Missing registry 'version'")?
            .to_string();

        let themes = doc
            .get("themes")
            .and_then(Json::as_array)
            .ok_or("Missing registry 'themes'")?
            .iter()
            .filter_map(Json::as_str)
            .map(str::to_string)
            .collect();

        let mut token_outputs = BTreeMap::new();
        if let Some(obj) = doc.get("tokenOutputs").and_then(Json::as_object) {
            for (k, v) in obj {
                if let Some(s) = v.as_str() {
                    token_outputs.insert(k.clone(), s.to_string());
                }
            }
        }

        let raw_items = doc
            .get("items")
            .and_then(Json::as_array)
            .ok_or("Missing registry 'items'")?;
        let mut items = Vec::with_capacity(raw_items.len());
        for entry in raw_items {
            let id = entry
                .get("id")
                .and_then(Json::as_str)
                .ok_or("Item missing 'id'")?
                .to_string();
            let kind = entry
                .get("kind")
                .and_then(Json::as_str)
                .ok_or("Item missing 'kind'")?
                .to_string();
            let category = entry
                .get("category")
                .and_then(Json::as_str)
                .ok_or("Item missing 'category'")?
                .to_string();
            let description = entry
                .get("description")
                .and_then(Json::as_str)
                .ok_or("Item missing 'description'")?
                .to_string();
            let dependencies = entry
                .get("dependencies")
                .and_then(Json::as_array)
                .map(|arr| {
                    arr.iter()
                        .filter_map(Json::as_str)
                        .map(str::to_string)
                        .collect()
                })
                .unwrap_or_default();

            let mut files = BTreeMap::new();
            if let Some(files_obj) = entry.get("files").and_then(Json::as_object) {
                for (lang, list_val) in files_obj {
                    let paths = list_val
                        .as_array()
                        .ok_or("Item files entry must be array")?
                        .iter()
                        .filter_map(Json::as_str)
                        .map(str::to_string)
                        .collect();
                    files.insert(lang.clone(), paths);
                }
            }

            items.push(RegistryItem {
                id,
                kind,
                category,
                description,
                dependencies,
                files,
            });
        }

        Ok(Self {
            name,
            version,
            themes,
            token_outputs,
            items,
        })
    }

    pub fn find_item(&self, id: &str) -> Option<&RegistryItem> {
        self.items.iter().find(|item| item.id == id)
    }

    /// Verifies that every referenced token output, adapter file, and Dioxus/React symbol exists.
    pub fn check_files(&self, repo_root: &Path) -> Result<usize, Vec<String>> {
        let mut missing = Vec::new();
        let mut checked = 0usize;

        for path_str in self.token_outputs.values() {
            checked += 1;
            let full = repo_root.join(path_str);
            if !full.is_file() {
                missing.push(format!("Missing token output: {path_str}"));
            }
        }

        for item in &self.items {
            for dep in &item.dependencies {
                if self.find_item(dep).is_none() {
                    missing.push(format!("Unknown dependency '{dep}' in '{}'", item.id));
                }
            }
            for (lang, paths) in &item.files {
                let mut combined_src = String::new();
                for path_str in paths {
                    checked += 1;
                    let full = repo_root.join(path_str);
                    if !full.is_file() {
                        missing.push(format!("Missing file for '{}': {path_str}", item.id));
                    } else if lang == "dioxus" || lang == "react" {
                        if let Ok(src) = fs::read_to_string(&full) {
                            combined_src.push_str(&src);
                        }
                    } else if lang == "wgsl" {
                        if let Ok(src) = fs::read_to_string(&full) {
                            if let Err(err) = anvil_ui::shaders::validate_wgsl_contract(&src) {
                                missing.push(format!(
                                    "WGSL shader '{}' in {path_str}: {err}",
                                    item.id
                                ));
                            }
                        }
                    }
                }
                let expected = match lang.as_str() {
                    "dioxus" => Some(("Dioxus", expected_dioxus_symbol(&item.id))),
                    "react" => Some(("React", expected_react_symbol(&item.id))),
                    _ => None,
                };
                if let Some((label, sym)) = expected {
                    if !sym.is_empty() && !combined_src.contains(sym) {
                        missing.push(format!(
                            "{label} symbol '{sym}' missing for registry item '{}'",
                            item.id
                        ));
                    }
                }
            }
        }

        if missing.is_empty() {
            Ok(checked)
        } else {
            Err(missing)
        }
    }
}

pub fn find_repo_root(start: &Path) -> Option<PathBuf> {
    let mut cur = Some(start);
    while let Some(dir) = cur {
        if dir.join("core").join("registry.json").is_file() {
            return Some(dir.to_path_buf());
        }
        cur = dir.parent();
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn json_decodes_utf16_surrogate_pairs_and_rejects_unpaired() {
        let parsed = parse_json(r#"{"emoji":"\uD83D\uDE00","text":"hi\u0021"}"#).expect("valid");
        assert_eq!(parsed.get("emoji").and_then(Json::as_str), Some("😀"));
        assert_eq!(parsed.get("text").and_then(Json::as_str), Some("hi!"));

        assert!(parse_json(r#""\uD83D""#).is_err());
        assert!(parse_json(r#""\uD83D\u0041""#).is_err());
        assert!(parse_json(r#""\uDE00""#).is_err());
    }

    #[test]
    fn json_enforces_strict_rfc8259_numbers() {
        for valid in ["0", "-0", "42", "-3.14", "1e10", "2.5E-3", "6.02e+23"] {
            assert_eq!(
                parse_json(valid),
                Ok(Json::Number(valid.to_string())),
                "expected valid number {valid}"
            );
        }

        for invalid in [
            "---+++", "-", "-.", "01", "-01", "1.", "1e", "1e+", "1e-", "+1", ".5", "1.2.3",
            "1-2",
        ] {
            assert!(
                parse_json(invalid).is_err(),
                "expected rejection for invalid JSON number '{invalid}'"
            );
        }
    }
}
