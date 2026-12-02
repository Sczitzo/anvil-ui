# Changelog

All notable changes to `anvil-ui` are documented in this file.

## [0.4.0] — 2026-12-01 (Wave 5)

### Added
- **Standalone React/TSX Adapters (`adapters/react/`)**: Added zero-dependency copy-and-own modules (`primitives.tsx`, `charts.tsx`, `blocks.tsx`, `index.ts`, `README.md`) importing only `react` with no cross-file relative imports so single-asset `--lang react` installs work out of the box.
- **4 Everyday Workflow Blocks (`multi-step-form`, `date-picker`, `file-dropzone`, `collapsible-sidebar`)**: Implemented `MultiStepForm`, `DatePicker`, `FileDropzone`, and `CollapsibleSidebar` across `crates/anvil-ui/src/blocks.rs`, `adapters/dioxus/blocks.rs`, `adapters/react/blocks.tsx`, `core/styles/anvil.css` (`.av-stepper*`, `.av-datepicker*`, `.av-dropzone*`, `.av-sidebar*`), `showroom/` (`#workflow-blocks`), and `examples/dioxus-live-proof/src/main.rs` (`#workflow-blocks-proof`).
- **CLI & MCP `--lang react` Support**: `anvil add <id> --lang react --out <dir>` and MCP `install_asset` / `get_asset` now install `.tsx` adapters plus `anvil.css`, `tokens.css`, and `tokens.ts`; `anvil check` verifies all 21 React component exports alongside Dioxus and WGSL contracts.
- **React Starter Proof (`examples/react-starter/`)**: Added a CLI-installed React starter project (`package.json`, `index.html`, `src/App.tsx`, `README.md`) and a zero-network Node 24 verification script (`examples/react-starter/verify.mjs`).
- **GitHub Pages Showroom Deployment (`.github/workflows/pages.yml`)**: Stages `_site/` preserving `showroom/`, `dist/tokens/`, `core/styles/`, `core/shaders/`, and `core/registry.json` with a root redirect to `./showroom/`, deploying on push to `main` and `workflow_dispatch`.

### Changed
- **24-Asset Catalog (`v0.4.0`)**: Updated `Cargo.toml`, `core/registry.json`, `core/specs/components.json`, and `crates/anvil-cli` to `0.4.0` with 24 items (8 primitives, 12 page/data/workflow blocks, 1 SVG chart suite, 3 WGSL shaders) and `"react"` file mappings on all 21 non-shader items.
- **Codebase Complexity Cleanup**: Trimmed duplicated helpers across `crates/anvil-cli`, `crates/anvil-ui/src/charts.rs`, `adapters/dioxus/`, `tools/generate_tokens.py`, `examples/dioxus-live-proof/`, and `showroom/showroom.js`, and added `env::current_exe()` repo root lookup in `crates/anvil-cli/src/main.rs`.
- **CI & Documentation**: Added Node 24 (`node --check showroom/showroom.js` and `node examples/react-starter/verify.mjs`) to `.github/workflows/ci.yml`, updated `docs/mcp-setup.md` with Antigravity config paths (`~/.gemini/config/mcp_config.json`) and `--lang react`, and updated `README.md`, `CONTRIBUTING.md`, and `.ai-context/DECISIONS.md`.

## [0.3.0] — 2026-12-01 (Wave 4)

### Added
- **Accessible SVG Chart Suite (`chart-suite`)**: `BarChart`, `LineChart`, and `DonutChart` SSR SVG renderers in `crates/anvil-ui/src/charts.rs` and interactive Dioxus 0.7 components in `adapters/dioxus/charts.rs`, styled with `--av-*` theme tokens, `<svg role="img" aria-label="...">`, `<title>`, `<desc>`, `tabular-nums`, empty-data handling, and `escape_html` XSS protection.
- **Sortable, Searchable, Paginated Data Table (`data-table`)**: `DataTable` SSR renderer in `crates/anvil-ui/src/blocks.rs` and interactive Dioxus 0.7 component in `adapters/dioxus/blocks.rs` with `aria-sort` column headers, live search filter, page size selector, pagination controls, and empty state.
- **Zero-Dependency Rust MCP Stdio Server**: `anvil mcp [--workspace-root <dir>]` in `crates/anvil-cli/src/mcp.rs` implementing JSON-RPC 2.0 over stdin/stdout (`initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`) with `list_assets`, `get_asset`, `get_theme_tokens`, and workspace-confined `install_asset`.
- **Showroom Data Visualization Section**: Added `#data-viz` showcase in `showroom/index.html` and `showroom/showroom.js` plus responsive `.av-chart-*` and `.av-table-*` styles in `core/styles/anvil.css`.
- **CI, Guides & Release Documentation**: Added `.github/workflows/ci.yml`, `CONTRIBUTING.md`, `CHANGELOG.md`, and `docs/mcp-setup.md`; updated `README.md` (plain-English overview + cited comparison table), `.gitignore`, and `.ai-context/DECISIONS.md`.

### Changed
- Updated `core/registry.json`, `core/specs/components.json`, and `crates/anvil-cli` to version `0.3.0` with 20 catalog items (8 primitives, 7 blocks, 2 data-viz/table items, 3 shaders).

## [0.2.0] — 2026-12-01 (Waves 2 & 3)

### Added
- **7 Copy-and-Own Page Blocks**: `marketing-hero`, `saas-dashboard-shell`, `ai-chat-workspace`, `pricing-grid`, `command-palette`, `auth-flow`, and `bento-feature-grid` across `crates/anvil-ui/src/blocks.rs`, `adapters/dioxus/blocks.rs`, `core/styles/anvil.css`, and `showroom/`.
- **3 Cross-Platform WGSL GPU Shaders**: `forge-aurora`, `anvil-grid-pulse`, and `obsidian-plasma` in `core/shaders/*.wgsl` and embedded in `anvil_ui::shaders`, sharing a 64-byte `AnvilUniforms` contract for `wgpu` and WebGPU, installable via `anvil add <id> --lang wgsl`.
- **2 Upstream Rust Theme Bridges**: `dist/themes/gpui-kit.json` (all 6 theme/mode variants for `longbridge/gpui-kit`) and `dist/themes/dx-components-forge.css` (HSL variables for `DioxusLabs/dioxus-components`).
- **Compiled Dioxus 0.7 + `naga` Live Proof (`examples/dioxus-live-proof/`)**: Excluded from the zero-dependency root workspace (`Cargo.toml`); mounts `adapters/dioxus/primitives.rs` and `adapters/dioxus/blocks.rs` directly via `#[path]` on Dioxus 0.7 Liveview + Axum 0.8 and validates all WGSL shaders through `naga` (WebGPU baseline).

## [0.1.0] — 2026-12-01 (Wave 1)

### Added
- **Master Theme Book (`core/tokens/themes.json`)**: 3 curated themes (`forge` default, `vellum`, `obsidian`) in light and dark modes (6 variants) covering colors, typography, radii, shadows, spacing, and motion.
- **8-Language Token Compiler (`tools/generate_tokens.py`)**: Zero-dependency Python compiler generating CSS, Rust (`anvil-tokens`), TypeScript, Python, Go, Swift, Kotlin, and C# outputs with a built-in WCAG 2.1 contrast gate (`>= 4.5:1` text, `>= 3.0:1` UI) and drift tests (`tools/test_generate_tokens.py`).
- **Zero-Dependency Rust Crates**: `anvil-tokens`, `anvil-ui` (8 core primitives: `button`, `input`, `card`, `badge`, `dialog`, `tabs`, `select`, `toast`), and `anvil-cli` (`list`, `info`, `add`, `check`).
- **Framework-Free Styles, Dioxus Primitives & Showroom**: `core/styles/anvil.css`, `core/specs/components.json`, `core/registry.json`, `adapters/dioxus/primitives.rs`, and the interactive `showroom/` preview.
