# MCP Server Setup (`anvil mcp`)

`anvil-ui` ships with a built-in, zero-dependency **Model Context Protocol (MCP)** server over standard input/output (`stdio`). Any MCP-compatible AI coding tool—such as Claude Desktop, Cursor, or Antigravity—can browse the `anvil-ui` catalog, read generated theme tokens, and install copy-and-own files (Dioxus 0.7, standalone React/TSX, Rust SSR, CSS, or WGSL shaders) directly into your project.

---

## How It Works

- Runs locally over JSON-RPC 2.0 (`stdio`): protocol messages go to `stdout` and diagnostics go to `stderr`. Negotiates `protocolVersion` `"2024-11-05"` or `"2025-03-26"` (defaulting to `"2024-11-05"`).
- Uses the `anvil-ui` catalog (`core/registry.json` and `dist/`) as its read-only asset source.
- Confines all file writes from `install_asset` strictly inside `--workspace-root` (default `.`), lexically rejecting UNC/verbatim/device paths (`\\`, `//`, `\\?\`), drive-relative paths (`C:foo`), NUL bytes, `..` path traversal, escaping absolute paths, and symlinks that resolve outside the workspace root (or destination symlink files).
- **Built-in self-install protection**: `install_asset` refuses to write inside the `anvil-ui` repository root unless `--allow-self-install` is explicitly passed. Set `--workspace-root` to your projects parent directory (e.g. `C:\Users\you\scratch` or `/path/to/projects`) or to a separate app repo outside `anvil-ui` rather than inside `anvil-ui` itself.

---

## Prerequisites

Build the `anvil` release binary once:

```bash
cargo build --release -p anvil-cli
```

- **macOS / Linux:** `target/release/anvil`
- **Windows:** `target\release\anvil.exe`

> **Tip:** `anvil` walks up from its executable path (`env::current_exe()`) and falls back to its compiled repository path to locate `core/registry.json` and `dist/`, so the release binary works even when launched from outside the `anvil-ui` repository.

---

## Command Usage

```bash
/path/to/anvil-ui/target/release/anvil mcp --workspace-root /path/to/projects
```

Or without prebuilding:

```bash
cargo run --manifest-path /path/to/anvil-ui/Cargo.toml -p anvil-cli -- mcp --workspace-root /path/to/projects
```

Pass `--allow-self-install` only if you intentionally want `install_asset` to write into a folder inside the `anvil-ui` repository itself (such as `examples/`).

---

## Client Configuration Snippets

Replace `/path/to/anvil-ui` with your clone path and set `--workspace-root` to your projects parent directory (for example `/home/you/projects` or `C:\\Users\\you\\.gemini\\antigravity\\scratch`) or a target app repository outside `anvil-ui`. On Windows JSON files, use forward slashes (`C:/...`) or escaped backslashes (`C:\\...`).

### Antigravity

Edit Antigravity's MCP config file at:
- **macOS / Linux:** `~/.gemini/config/mcp_config.json`
- **Windows:** `%USERPROFILE%\.gemini\config\mcp_config.json`

**macOS / Linux:**

```json
{
  "mcpServers": {
    "anvil-ui": {
      "command": "/path/to/anvil-ui/target/release/anvil",
      "args": [
        "mcp",
        "--workspace-root",
        "/path/to/projects"
      ]
    }
  }
}
```

**Windows:**

```json
{
  "mcpServers": {
    "anvil-ui": {
      "command": "C:\\path\\to\\anvil-ui\\target\\release\\anvil.exe",
      "args": [
        "mcp",
        "--workspace-root",
        "C:\\Users\\you\\scratch"
      ]
    }
  }
}
```

### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "anvil-ui": {
      "command": "/path/to/anvil-ui/target/release/anvil",
      "args": [
        "mcp",
        "--workspace-root",
        "/path/to/projects"
      ]
    }
  }
}
```

### Cursor

Add to `.cursor/mcp.json` in your project (or global Cursor MCP config):

```json
{
  "mcpServers": {
    "anvil-ui": {
      "command": "/path/to/anvil-ui/target/release/anvil",
      "args": [
        "mcp",
        "--workspace-root",
        "${workspaceFolder}"
      ]
    }
  }
}
```

> **Using `cargo run` instead of a release binary?** Set `"command": "cargo"` and `"args": ["run", "--quiet", "--manifest-path", "/path/to/anvil-ui/Cargo.toml", "-p", "anvil-cli", "--", "mcp", "--workspace-root", "/path/to/projects"]`.

---

## Available MCP Tools

### 1. `list_assets`
Lists all 26 items in the `anvil-ui` catalog (8 primitives, 12 page/data/workflow blocks, 2 decorative effect blocks, 1 SVG chart suite, and 3 WGSL shaders).
- **Arguments**:
  - `category` *(optional string)* — Filter results by category (`core`, `marketing`, `saas`, `ai`, `data`, `forms`, `navigation`, `effects`).

### 2. `get_asset`
Reads the metadata and source file contents for a single catalog item.
- **Arguments**:
  - `id` *(required string)* — Catalog item ID (e.g. `snow-village`, `frost-surface`, `multi-step-form`, `date-picker`, `chart-suite`, `data-table`, `forge-aurora`).
  - `lang` *(optional string)* — Target adapter/format (`rust`, `dioxus`, `react`, `css`, `wgsl`) to filter returned files.

### 3. `get_theme_tokens`
Returns theme tokens from `core/tokens/themes.json` or generated output files, along with `includedThemes` metadata indicating which theme(s) are contained in the returned payload:
- `json`: returns only the requested `theme` (`includedThemes: ["<theme>"]`).
- Multi-theme outputs (`css`, `rust`, `typescript`, `python`, `go`, `swift`, `kotlin`, `csharp`, `gpuiKit`): return all 3 presets (`includedThemes: ["forge", "vellum", "obsidian"]`).
- `dioxusTheme`: contains only `forge` (`includedThemes: ["forge"]`); requesting `vellum` or `obsidian` with `format: "dioxusTheme"` returns an explicit error.
- **Arguments**:
  - `theme` *(required string)* — Theme preset name (`forge`, `vellum`, or `obsidian`).
  - `format` *(optional string)* — Output format (`json`, `css`, `rust`, `typescript`, `python`, `go`, `swift`, `kotlin`, `csharp`, `gpuiKit`, `dioxusTheme`; defaults to `json`).

### 4. `install_asset`
Copies an asset's per-component source files (plus transitive dependencies) into a directory inside `--workspace-root`:
- `dioxus` installs copy `adapters/dioxus/components/<snake_id>.rs` modules, `anvil.css`, and `tokens.css`, and automatically generate or update `mod.rs` (`pub mod ...;` + `pub use ...::*;`).
- `react` installs copy standalone `adapters/react/components/<id>.tsx` module(s) plus `anvil.css`, `tokens.css`, and `tokens.ts`.
- `css` installs also copy `tokens.css`.
- **Arguments**:
  - `id` *(required string)* — Catalog item ID to install.
  - `lang` *(required string)* — Target language/format (`rust`, `dioxus`, `react`, `css`, or `wgsl`).
  - `out_dir` *(required string)* — Relative destination directory inside `--workspace-root` (e.g. `my-app/src/anvil`, `my-app/src/ui`, or `my-app/assets/shaders`).
  - `overwrite` *(optional boolean, default `false`)* — Set `true` to replace existing destination files (matching CLI `--force`); by default, `install_asset` fails without partial writes if any target file already exists.
- **Safety guarantees**: Refuses writes inside the `anvil-ui` repository root unless `--allow-self-install` is set, and rejects `..`, UNC/verbatim/drive-relative paths, NUL bytes, escaping absolute paths, and symlinks before writing any file.
