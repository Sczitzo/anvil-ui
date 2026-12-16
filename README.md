# anvil-ui

**Free, MIT-licensed UI primitives, page and workflow blocks, accessible SVG charts, a sortable data table, WGSL GPU shaders, and 8-language design tokens—forged in zero-dependency Rust.**

Copy the files you want straight into your app (**Dioxus 0.7**, **standalone React/TSX** via `--lang react`, **Rust SSR**, or plain HTML/CSS), drop the generated theme bridges into `DioxusLabs/dioxus-components` or `longbridge/gpui-kit`, or let your AI coding assistant install assets via the built-in MCP server.

---

## Side-by-Side Comparison

> **Evidence Note:** Details in the **`anvil-ui`** column are verified directly from this repository (`core/registry.json`, `tools/generate_tokens.py`, `crates/`, `adapters/dioxus/`, `adapters/react/`, `examples/dioxus-live-proof/`, `examples/react-starter/`, and `LICENSE`). Details for **`shadcn.io`**, **`DioxusLabs/dioxus-components`**, and **`longbridge/gpui-kit`** summarize published upstream documentation and repository licensing as of December 2026.

| Capability | `anvil-ui` *(this repo)* | [`shadcn.io`](https://www.shadcn.io/) | [`DioxusLabs/dioxus-components`](https://github.com/DioxusLabs/dioxus-components) | [`longbridge/gpui-kit`](https://github.com/longbridge/gpui-kit) ([docs](https://gpui-kit.com/)) |
| --- | --- | --- | --- | --- |
| **License & Cost** | **Free, MIT** ([`LICENSE`](LICENSE)) | **Freemium / Paid plans** (Individual, Team, Organization tiers for Pro blocks, templates & MCP; upstream [`shadcn/ui`](https://github.com/shadcn-ui/ui) core is MIT) | **Free, MIT / Apache-2.0** | **Free, Apache-2.0** (docs CC BY 4.0) |
| **Primary Stack** | Zero-dependency Rust (`std`-only), per-component Dioxus 0.7 (`adapters/dioxus/components/`) & React/TSX (`--lang react`, `adapters/react/components/`) adapters, strictly scoped `--av-*` / `.av-*` CSS | Web frameworks (React, Vue, Svelte, Solid) + Tailwind CSS | Rust + Dioxus (`dioxus-primitives` + styled components) | Native Rust GPU-rendered desktop/WASM on Zed's GPUI (`gpui-base` + `gpui-component`) |
| **Catalog Scope** | 26 modular copy-and-own assets: 8 primitives, 12 blocks (page blocks, `DataTable`, `MultiStepForm`, `DatePicker`, `FileDropzone`, `CollapsibleSidebar`), 2 decorative effect blocks (`FrostSurface`, `SnowVillage`), 1 SVG chart suite, 3 WGSL shaders | Large web catalog (thousands of blocks, components, templates, animations, icons) | Foundational accessible Dioxus primitives and styled UI components | 75+ desktop widgets, virtualized tables, dock layouts, charts, Tree-sitter/LSP editor |
| **GPU Shaders (`wgpu`/WebGPU)** | **Yes** — 3 embedded WGSL shaders validated with `naga` | Web CSS/JS animations (no native `wgpu`/WGSL crate) | No WGSL shader catalog | Uses GPUI GPU renderer internally (not portable WGSL background shaders) |
| **Multi-Language Tokens** | **8 languages** (CSS, Rust, TS, Python, Go, Swift, Kotlin, C#) + WCAG 2.1 contrast gate | Tailwind CSS / CSS variables | CSS / Tailwind variables | Built-in `ActiveTheme` / `ThemeRegistry` (20+ themes) |
| **Upstream Theme Bridges** | Exports `dist/themes/gpui-kit.json` & `dist/themes/dx-components-forge.css` | — | Accepts CSS/HSL theme variables (can consume `dx-components-forge.css`) | Accepts JSON theme schemas (can consume `gpui-kit.json`) |
| **Built-in MCP Server** | **Yes** — local zero-dependency stdio server (`anvil mcp`) | Hosted/companion MCP server (full access gated by paid plans) | CLI install (`dx components`); no standalone MCP server | Cargo crate dependency; no built-in MCP server |

---

## What's Inside (v0.6.0 Catalog — 26 Assets)

### 8 Core Primitives
`button` · `input` · `card` · `badge` · `dialog` · `tabs` · `select` · `toast`

Each primitive ships in its own standalone file (`adapters/react/components/<id>.tsx` and `adapters/dioxus/components/<snake_id>.rs`), including a focus-trapped `Dialog` (focus-on-open, `Tab`/`Shift+Tab` wrapping, Escape/backdrop dismissal, and focus restoration on close in React), keyboard-navigable `Tabs` and `Select`, and live-region `Toast`.

### 12 Copy-and-Own Page, Data & Workflow Blocks
- `marketing-hero` — Announcement pill, display headline, actions, and multi-language code tabs
- `saas-dashboard-shell` — Sidebar navigation, KPI cards, live filterable activity table, and empty state
- `ai-chat-workspace` (`AiChatWorkbench`) — Thread sidebar, collapsible reasoning steps, copyable code output, and prompt bar
- `pricing-grid` — Monthly/Annual toggle, tabular pricing, featured tier, and feature checklists
- `command-palette` (`CommandPalette`) — `Ctrl+K` / `Cmd+K` quick-action modal toggle (`enableShortcut` / `onOpenChange` in React, or app-level shortcut binding) with focus-on-open, live search, arrow-key/`Home`/`End` navigation, Escape dismissal, and empty state
- `auth-flow` — Password / Magic Link tabs, show/hide password toggle, and accessible validation
- `bento-feature-grid` (`BentoGrid`) — Asymmetric grid showcasing live upstream theme bridges and contrast checks
- `data-table` — Keyboard-accessible sortable `DataTable` (`aria-sort`), live search filter, page size selector, pagination controls, and empty state
- `multi-step-form` (`MultiStepForm`) — Guided wizard form with step progress indicator, required-field & email validation, empty-steps guard, and confirmation/reset state
- `date-picker` (`DatePicker`) — WAI-ARIA 1.2 calendar `grid` (`row` / `gridcell`) with `1..=9999` year clamping, `minDate`/`maxDate` skipping, month navigation, cross-month keyboard day movement, and ISO date readout
- `file-dropzone` (`FileDropzone`) — Drag-and-drop (`onDrop` / `ondrop` with drag-depth flicker guard) and `<input type="file">` upload surface with extension/size validation, optional demo presets (`demoPresets` / `show_demo_presets`), and removable file queue
- `collapsible-sidebar` (`CollapsibleSidebar`) — Responsive navigation sidebar with `aria-expanded` collapse toggle, item badges, and active route readout

### 2 Decorative Effect Blocks
- `frost-surface` (`FrostSurface`) — Decorates any element (a prompt box, button, image, or heading) with falling snow, a snow-capped top edge, and frosted corners. Choose a weather (snow, blizzard, gentle flurry), add holiday touches (realistic shimmering northern lights in five colors, dripping icicles in the corners, gold sparkle, a few little candy canes stuck in the snow), and let the snow build up slowly over minutes. Pure CSS animation, theme-adaptive colors, and everything stays still for people who turn on reduced motion
- `snow-village` (`SnowVillage`) — Wraps any card, button, image tile, or heading with a tiny Nordic paper-cut winter village sitting neatly above it. Each day from December 1 to December 25 adds a new landmark (pine grove, snowman, campfire with a winter fox, igloo, ice-fishing pond, lantern path, timber shelter, and solstice star), while the hooded Keeper walks back and forth over a 20-minute daily build clock (saved locally in the browser). Pairs cleanly inside `FrostSurface` snowfall/aurora without overlapping content, and stays still under reduced motion or the `still` option

### 1 Accessible SVG Chart Suite
- `chart-suite` — Theme-tokenized SVG `BarChart`, `LineChart`, and `DonutChart` powered by `--av-*` variables (strictly validated custom colors), `<title>` / `<desc>`, `tabular-nums`, interactive datum readout, and HTML escaping (categorized under `data` in `core/registry.json`)

### 3 Cross-Platform WGSL GPU Shaders (`wgpu` + WebGPU)
- `forge-aurora` — Smooth architectural light sweep using active theme colors
- `anvil-grid-pulse` — Cursor-reactive precision dot/grid field with soft radial falloff
- `obsidian-plasma` — Layered sine-contour liquid plasma surface

### 2 Upstream Rust Theme Bridges + 8 Language Token Files
- `dist/themes/gpui-kit.json` — Drop-in theme file for `longbridge/gpui-kit` (all 6 theme/mode variants across `forge`, `vellum`, and `obsidian`)
- `dist/themes/dx-components-forge.css` — Drop-in HSL CSS variables for `DioxusLabs/dioxus-components`
- **8 Language Token Exports:** CSS, Rust (`anvil-tokens`), TypeScript, Python, Go, Swift, Kotlin, and C#—all checked by a built-in WCAG 2.1 contrast gate (`>= 4.5:1` text, `>= 3.0:1` UI borders/focus/danger)

---

## Quick Start

### 1. Open the Interactive Showroom (Local or GitHub Pages)
Push to `main` (or trigger the workflow manually) to publish the live showroom via [`.github/workflows/pages.yml`](.github/workflows/pages.yml) on GitHub Pages, or run it locally:

```bash
python -m http.server 4173 --bind 127.0.0.1
# Open http://127.0.0.1:4173/showroom/index.html
```

### 2. Regenerate & Verify Themes + 8-Language Tokens (10 Outputs)
```bash
python tools/generate_tokens.py
python tools/generate_tokens.py --check
python -m unittest -v tools/test_generate_tokens.py
```

### 3. Run the Rust Tests & Copy-and-Own CLI
Install standalone per-component Dioxus 0.7 modules (`adapters/dioxus/components/<snake_id>.rs`, automatically generating/updating `<out>/mod.rs` with `pub mod` + `pub use` re-exports), zero-dependency React/TSX modules (`--lang react`, `adapters/react/components/<id>.tsx`, automatically copying scoped `anvil.css`, `tokens.css`, and `tokens.ts`), Rust builders, CSS, or WGSL shaders. Existing destination files are protected by default—pass `--force` to overwrite:

```bash
cargo test --workspace
cargo run -p anvil-cli -- list
cargo run -p anvil-cli -- check
cargo run -p anvil-cli -- add command-palette --lang dioxus --out ./my-app/src/ui
cargo run -p anvil-cli -- add multi-step-form --lang react --out ./my-react-app/src/anvil
cargo run -p anvil-cli -- add chart-suite --lang react --out ./my-react-app/src/anvil --force
cargo run -p anvil-cli -- add forge-aurora --lang wgsl --out ./my-app/shaders
```

### 4. Connect the Built-in MCP Server to Your AI Coding Tool
```bash
cargo build --release -p anvil-cli
# Binary at target/release/anvil (or target\release\anvil.exe on Windows)
```
Point `--workspace-root` to your projects parent directory (for example `/path/to/projects` or `C:\Users\you\scratch`) or an external app repo—`install_asset` has built-in self-install protection and refuses writes inside `anvil-ui` unless `--allow-self-install` is passed. `install_asset` defaults to `overwrite: false`, and `get_theme_tokens` reports `includedThemes` so callers know which presets are included. See [`docs/mcp-setup.md`](docs/mcp-setup.md) for Antigravity (`~/.gemini/config/mcp_config.json`), Claude Desktop, and Cursor setup snippets.

### 5. Run the Compiled Dioxus 0.7 App + `naga` Shader Proof
```bash
cargo test --manifest-path examples/dioxus-live-proof/Cargo.toml
cargo run --manifest-path examples/dioxus-live-proof/Cargo.toml
# Open http://127.0.0.1:4174/
```

### 6. Build & Verify the React Starter (`examples/react-starter`)
`examples/react-starter/` demonstrates real `anvil add ... --lang react` per-component installs with a real Vite + React 19 + strict TypeScript build alongside a zero-network Node 24 parity check (`verify.mjs` enforces byte-for-byte file parity and 100% `.av-*` CSS class parity across React & Dioxus adapters with zero `.sr-*` leakage):

```bash
npm --prefix examples/react-starter ci
npx --prefix examples/react-starter tsc -p examples/react-starter/tsconfig.json --noEmit
npx --prefix examples/react-starter tsc -p examples/react-starter/tsconfig.adapters.json --noEmit
npm --prefix examples/react-starter run build
node examples/react-starter/verify.mjs
```

---

## Project Layout

```text
anvil-ui/
├── .github/workflows/
│   ├── ci.yml                  # GitHub Actions CI (Python tokens + React/TS/Vite + Node 24 parity + Rust + live proof)
│   └── pages.yml               # GitHub Pages deployment for the interactive showroom
├── core/
│   ├── tokens/themes.json      # Master colors, fonts, radii, shadows, spacing, and motion (Forge default)
│   ├── shaders/*.wgsl          # Cross-platform WGSL GPU shaders (wgpu + WebGPU)
│   ├── specs/components.json   # Language-agnostic component/block contracts & ARIA rules
│   ├── styles/anvil.css        # Strictly .av-* scoped component CSS (no .sr-* classes or global resets)
│   └── registry.json           # Machine-readable catalog (26 assets) for CLI & MCP server
├── dist/
│   ├── tokens/                 # Generated tokens (CSS, TS, Python, Go, Swift, Kotlin, C#)
│   └── themes/                 # Upstream theme bridges (gpui-kit.json, dx-components-forge.css)
├── crates/
│   ├── anvil-tokens/           # Generated Rust theme tokens + CSS variable helpers
│   ├── anvil-ui/               # Zero-dependency Rust HTML/SVG/ARIA builders & embedded WGSL shaders
│   └── anvil-cli/              # CLI (list, info, add [--force], check) + stdio MCP server (mcp)
├── adapters/
│   ├── dioxus/                 # 23 per-component Dioxus 0.7 modules (components/*.rs), components/mod.rs & mod.rs
│   └── react/                  # 23 standalone per-component React/TSX modules (components/*.tsx) & index.ts
├── examples/
│   ├── dioxus-live-proof/      # Compiled Dioxus 0.7 Liveview + naga WGSL compiler proof app
│   └── react-starter/          # CLI-installed React 19 + Vite + strict TypeScript starter & verify.mjs check
├── showroom/                   # Interactive showcase (index.html, showroom.css, showroom.js)
├── docs/mcp-setup.md           # Antigravity, Claude Desktop & Cursor MCP setup guide
├── tools/                      # Token/theme generator + WCAG contrast & drift tests
├── DESIGN.md                   # Authoritative 12-step token, contrast, motion & skill contract
├── CONTRIBUTING.md             # Contribution & verification guide
├── CHANGELOG.md                # Release history (v0.1.0 – v0.6.0)
└── LICENSE                     # MIT License
```

---

## Documentation & Links

- [Design Contract](DESIGN.md)
- [Dioxus Adapter Guide](adapters/dioxus/README.md)
- [React Adapter Guide](adapters/react/README.md)
- [React Starter Example](examples/react-starter/README.md)
- [MCP Server Setup Guide](docs/mcp-setup.md)
- [Contributing Guide](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
- [MIT License](LICENSE)
