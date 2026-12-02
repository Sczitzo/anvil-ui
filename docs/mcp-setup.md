# MCP Server Setup (`anvil mcp`)

`anvil-ui` ships with a built-in, zero-dependency **Model Context Protocol (MCP)** server over standard input/output (`stdio`). Any MCP-compatible AI coding tool—such as Claude Desktop, Cursor, or Antigravity—can browse the `anvil-ui` catalog, read generated theme tokens, and install copy-and-own files (Dioxus 0.7, standalone React/TSX, Rust SSR, CSS, or WGSL shaders) directly into your project.

---

## How It Works

- Runs locally over JSON-RPC 2.0 (`stdio`): protocol messages go to `stdout` and diagnostics go to `stderr`.
- Uses the `anvil-ui` catalog (`core/registry.json` and `dist/`) as its read-only asset source.
- Confines all file writes from `install_asset` strictly inside `--workspace-root` (default `.`), rejecting `..` path traversal, escaping absolute paths, and symlinks that resolve outside the workspace root.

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
/path/to/anvil-ui/target/release/anvil mcp --workspace-root /path/to/your-project
```

Or without prebuilding:

```bash
cargo run --manifest-path /path/to/anvil-ui/Cargo.toml -p anvil-cli -- mcp --workspace-root /path/to/your-project
```

---

## Client Configuration Snippets

Replace `/path/to/anvil-ui` and `/path/to/your-project` with absolute paths on your machine. On Windows JSON files, use forward slashes (`C:/...`) or escaped backslashes (`C:\\...`).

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
        "/path/to/your-project"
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
        "C:\\path\\to\\your-project"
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
        "/path/to/your-project"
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

> **Using `cargo run` instead of a release binary?** Set `"command": "cargo"` and `"args": ["run", "--quiet", "--manifest-path", "/path/to/anvil-ui/Cargo.toml", "-p", "anvil-cli", "--", "mcp", "--workspace-root", "/path/to/your-project"]`.

---

## Available MCP Tools

### 1. `list_assets`
Lists all 24 items in the `anvil-ui` catalog (8 primitives, 12 page/data/workflow blocks, 1 SVG chart suite, and 3 WGSL shaders).
- **Arguments**:
  - `category` *(optional string)* — Filter results by category (`core`, `marketing`, `saas`, `ai`, `data`, `forms`, `navigation`, `effects`).

### 2. `get_asset`
Reads the metadata and source file contents for a single catalog item.
- **Arguments**:
  - `id` *(required string)* — Catalog item ID (e.g. `multi-step-form`, `date-picker`, `chart-suite`, `data-table`, `forge-aurora`).
  - `lang` *(optional string)* — Target adapter/format (`rust`, `dioxus`, `react`, `css`, `wgsl`) to filter returned files.

### 3. `get_theme_tokens`
Returns theme tokens from `core/tokens/themes.json` or generated output files.
- **Arguments**:
  - `theme` *(required string)* — Theme preset name (`forge`, `vellum`, or `obsidian`).
  - `format` *(optional string)* — Output format (`json`, `css`, `rust`, `typescript`, `python`, `go`, `swift`, `kotlin`, `csharp`, `gpuiKit`, `dioxusTheme`; defaults to `json`).

### 4. `install_asset`
Copies an asset's source files (plus transitive dependencies) into a directory inside `--workspace-root`:
- `dioxus` installs also copy `anvil.css` and `tokens.css`.
- `react` installs copy standalone `.tsx` module(s) plus `anvil.css`, `tokens.css`, and `tokens.ts`.
- `css` installs also copy `tokens.css`.
- **Arguments**:
  - `id` *(required string)* — Catalog item ID to install.
  - `lang` *(required string)* — Target language/format (`rust`, `dioxus`, `react`, `css`, or `wgsl`).
  - `out_dir` *(required string)* — Relative destination directory inside `--workspace-root` (e.g. `src/anvil`, `src/ui`, or `assets/shaders`).
- **Workspace confinement**: Paths containing `..`, absolute paths outside `--workspace-root`, or symlinks pointing outside `--workspace-root` are rejected before any file is written.
