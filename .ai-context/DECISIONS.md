# Architectural Decisions — anvil-ui

## 2026-12-01 — Wave 1 Core Foundation
- **License & Ownership**: Open-source MIT license. 100% original clean-room design tokens, CSS, Rust crates, and templates. No scraping or cloning of commercial libraries.
- **Universal Core Architecture**: Single source of truth in `core/tokens/themes.json`, `core/specs/components.json`, `core/styles/anvil.css`, and `core/registry.json`. Language adapters consume generated tokens and shared contracts rather than reinventing palettes or behavior.
- **Multi-Language Token Codegen**: `tools/generate_tokens.py` (Python 3 stdlib only) compiles `themes.json` into 8 targets (`CSS`, `Rust`, `TypeScript`, `Python`, `Go`, `Swift`, `Kotlin`, `C#`) with shared typography, radii, shadows, motion, spacing, and color tokens plus a built-in WCAG 2.1 contrast gate (>= 4.5:1 text, >= 3.0:1 UI borders/focus/danger).
- **3 Curated Themes (Light + Dark)**: `forge` (crisp monochrome), `vellum` (warm editorial craft), and `obsidian` (deep technical studio), swappable live in `showroom/index.html`.
- **Hybrid + AI-Ready Distribution**:
  - Installable zero-dependency Rust crates (`anvil-tokens`, `anvil-ui`).
  - Copy-and-own component/block templates (`adapters/dioxus/`, `core/styles/anvil.css`, Rust builders) installable via `anvil-cli`.
  - Machine-readable `core/registry.json` for AI coding agents.
- **Zero-Dependency Rust Core**: `anvil-tokens`, `anvil-ui`, and `anvil-cli` use Rust `std` only so builds and tests complete offline in seconds with minimal supply-chain risk.

## 2026-12-01 — Wave 2 Pivot (Option 1: Blocks, Upstream Theme Bridges & Shaders)
- **Default Theme Locked**: `forge` (`light` default, `dark` supported) confirmed as the primary `anvil-ui` preset.
- **Strategic Pivot (Option 1)**: Rather than competing with established primitive libraries (`DioxusLabs/dioxus-components`, `longbridge/gpui-kit`) on low-level widgets, `anvil-ui` focuses on the underserved `shadcn.io`-style asset layer:
  1. **7 Complete Copy-and-Own Blocks**: `marketing-hero`, `saas-dashboard-shell`, `ai-chat-workspace`, `pricing-grid`, `command-palette`, `auth-flow`, `bento-feature-grid`.
  2. **Upstream Theme Bridges**: `dist/themes/gpui-kit.json` (dot-notation schema for `longbridge/gpui-kit`) and `dist/themes/dx-components-forge.css` (HSL CSS variables for `DioxusLabs/dioxus-components` / `rust-ui`).
  3. **3 Cross-Platform WGSL GPU Shaders**: `forge-aurora`, `anvil-grid-pulse`, and `obsidian-plasma` under `core/shaders/*.wgsl` + embedded Rust catalog (`anvil_ui::shaders`) sharing one `AnvilUniforms` contract for both native Rust `wgpu` and browser WebGPU.

## 2026-12-01 — Wave 3 Real Compiled Rust Proof (`examples/dioxus-live-proof`)
- **Workspace Isolation**: Added `exclude = ["examples/dioxus-live-proof"]` to root `Cargo.toml` so `anvil-tokens`, `anvil-ui`, and `anvil-cli` remain zero-dependency and fast offline while `examples/dioxus-live-proof` compiles against `dioxus 0.7.10`, `dioxus-liveview 0.7.10`, `axum 0.8.9`, `tokio 1`, and `naga 24.0.0`.
- **Direct Adapter Compilation**: `examples/dioxus-live-proof/src/ui.rs` mounts `adapters/dioxus/primitives.rs` and `adapters/dioxus/blocks.rs` directly via `#[path]` to guarantee copy-and-own templates compile cleanly against real Dioxus 0.7.
- **Real GPU Shader Validation**: `shader_check.rs` compiles and validates all 3 `.wgsl` files through `naga::front::wgsl::parse_str` and `naga::valid::Validator` (WebGPU baseline capabilities), verifying `@vertex fn vs_main`, `@fragment fn fs_main`, and the 64-byte `@group(0) @binding(0)` uniform buffer layout.

## 2026-12-01 — Wave 4 (v0.3.0): Data Visualization, Zero-Dependency MCP Server & Release Readiness
- **Accessible SVG Chart Suite (`chart-suite`) & Interactive `DataTable` (`data-table`)**: Expanded `crates/anvil-ui` (`charts.rs`, `blocks.rs`) and `adapters/dioxus` (`charts.rs`, `blocks.rs`) with Bar/Line/Donut SVG charts and a sortable, searchable, paginated data table while preserving strict `std`-only zero-dependency builds in the root workspace and `escape_html` XSS protection.
- **20-Asset Registry (`v0.3.0`)**: Added `chart-suite` and `data-table` to `core/specs/components.json` and `core/registry.json`, bringing the catalog to 20 items (8 primitives, 7 blocks, 2 data-viz/table items, 3 WGSL shaders) validated by `anvil check`.
- **Zero-Dependency Rust MCP Stdio Server (`crates/anvil-cli/src/mcp.rs`)**: Exposed `anvil mcp [--workspace-root <dir>]` implementing JSON-RPC 2.0 over stdin/stdout (`initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`) with `list_assets`, `get_asset`, `get_theme_tokens`, and workspace-confined `install_asset` (rejecting `..` traversal, escaping absolute paths, and escaping symlinks).
- **CI & Documentation**: Added GitHub Actions workflow (`.github/workflows/ci.yml`), `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/mcp-setup.md`, updated `README.md` with plain-English positioning and a cited side-by-side comparison table, and updated `.gitignore`.

## 2026-12-01 — Wave 5 (v0.4.0): Standalone React Adapters, Workflow Blocks, Showroom Pages & Complexity Cleanup
- **Standalone React/TSX Adapters (`adapters/react/`)**: Added `primitives.tsx`, `charts.tsx`, `blocks.tsx`, `index.ts`, and `README.md` importing only `react` with zero cross-file relative imports or third-party UI libraries so single-component `anvil add <id> --lang react` installs work cleanly alongside `anvil.css`, `tokens.css`, and `tokens.ts`.
- **4 Everyday Workflow Blocks (`24`-Asset Catalog)**: Added `multi-step-form` (`MultiStepForm`), `date-picker` (`DatePicker`), `file-dropzone` (`FileDropzone`), and `collapsible-sidebar` (`CollapsibleSidebar`) across `crates/anvil-ui/src/blocks.rs`, `adapters/dioxus/blocks.rs`, `adapters/react/blocks.tsx`, `core/styles/anvil.css`, `showroom/` (`#workflow-blocks`), `examples/dioxus-live-proof/` (`#workflow-blocks-proof`), `core/specs/components.json`, and `core/registry.json` (`v0.4.0`, 24 items: 8 primitives, 12 blocks, 1 SVG chart suite, 3 WGSL shaders).
- **CLI & MCP `--lang react` + React Starter (`examples/react-starter/`)**: Updated `crates/anvil-cli` (`registry.rs`, `main.rs`, `mcp.rs`) to validate all 21 React symbols (`expected_react_symbol`), install React files + CSS/TS tokens, resolve the repo root via `env::current_exe()` ancestor walk, and prove CLI installs via `examples/react-starter/verify.mjs` on Node 24.
- **GitHub Pages Deployment & CI Expansion**: Added `.github/workflows/pages.yml` staging `_site/` with `showroom/`, `dist/tokens/`, `core/styles/`, `core/shaders/`, `core/registry.json`, and a root `./showroom/` redirect; expanded `.github/workflows/ci.yml` with Node 24 (`node --check showroom/showroom.js` and `node examples/react-starter/verify.mjs`).
- **Codebase Complexity Cleanup**: Simplified duplicated helpers across `crates/anvil-cli`, `crates/anvil-ui/src/charts.rs`, `adapters/dioxus/`, `tools/generate_tokens.py`, `examples/dioxus-live-proof/`, and `showroom/showroom.js` without changing external behavior or security checks.
