# Changelog

All notable changes to `anvil-ui` are documented in this file.

## [Unreleased]

## [0.6.0] — 2026-12-16 (Wave 7 — Winter Effect Blocks, 12-Step State Tokens & Showroom Hardening)

### Added
- **Authoritative Design Contract (`DESIGN.md`)**: Added root `DESIGN.md` codifying the 12-step surface/state token hierarchy, WCAG 2.1 AA contrast rules, compositor-first motion rules, zero-build Showroom isolation, cross-language golden parity, and skill routing precedence.
- **Additive 12-Step Interactive State Tokens & Expanded WCAG 2.1 AA Gate**: Added 8 backwards-compatible color tokens (`surfaceHover`, `surfacePressed`, `surfaceSelected`, `borderInteractive`, `primaryHover`, `dangerHover`, `disabledSurface`, `disabledText`) and `space16` (`4rem`) across all 6 theme/mode palettes (`forge`, `vellum`, `obsidian`), all 8 generated language targets (`CSS`, `Rust`, `TypeScript`, `Python`, `Go`, `Swift`, `Kotlin`, `C#`), and both upstream bridges (`dist/themes/gpui-kit.json`, `dist/themes/dx-components-forge.css`). Preserved existing positional field indices (`0..39`) and expanded `tools/generate_tokens.py` WCAG 2.1 AA checks to enforce `>= 4.5:1` on text, danger text, and hover CTAs and `>= 3.0:1` on interactive borders, focus rings, and disabled text.
- **GitHub Pages SEO, Open Graph & Favicon Metadata**: Added `showroom/favicon.svg`, `showroom/og-card.png` (1200×630), canonical URL, Open Graph/Twitter tags, and `noindex` redirect metadata in `showroom/index.html` and `.github/workflows/pages.yml`.
- **`snow-village` effect block (`SnowVillage`)**: Build 2 decorative winter wrapper rendering a Nordic paper-cut village diorama along the top edge of any wrapped card, button, image tile, or heading across the 25 days of December (`Dec 1`–`Dec 25`), with a `20 min` (`1200s`) pure-CSS daily build clock and `localStorage` persistence (`anvil:snow-village:v1:<storageKey>`). Ships with identical deterministic state/class/style contracts across Rust SSR (`crates/anvil-ui/src/village.rs`), Dioxus 0.7 (`adapters/dioxus/components/snow_village.rs`), React (`adapters/react/components/snow-village.tsx`), and scoped `.av-village*` CSS in `core/styles/anvil.css` (including `:has()` composition inside `FrostSurface` that suppresses duplicate snow caps without modifying Build 1 defaults). Includes the interactive Showroom Time Machine (`#village-block`) with a 27-stop season slider (`Nov 30` -> `Dec 1..25` -> `Jan 15`), `0%–100%` day scrubber, `20 sec preview`, `still`/pause toggle, and `FrostSurface` pairing toggle. Catalog is now 26 assets (23 per-component React and Dioxus modules).
- **`frost-surface` effect block (`FrostSurface`)**: Original clean-room winter wrapper with seeded CSS snowfall, a snow-capped top edge, and rime-frosted corners around any content. Ships as Rust SSR (`crates/anvil-ui/src/frost.rs`), Dioxus 0.7 (`adapters/dioxus/components/frost_surface.rs`), React (`adapters/react/components/frost-surface.tsx`), and scoped `.av-frost*` CSS. One deterministic flake generator (golden-value tested) keeps all adapters and the showroom in sync; decorative layers are `aria-hidden`, snow color derives from `--av-text` (with a `--av-text-muted` fallback for browsers without `color-mix`), and flakes rest in place under `prefers-reduced-motion` or the `still` prop (a pause option, wired to pause buttons in the showroom and React starter). Catalog is now 25 assets.
- **`frost-surface` decorations**: `FrostSurface` now decorates any element. New options (same names in Rust SSR, Dioxus, React): `weather` (`snow`, `blizzard`: fast multi-directional gales, eddies, and squalls; `flurry`: large soft flakes waving slowly side-to-side; `clear`), combinable `decor` (`aurora`: sinuous two-tone curtains with balanced lower/upper colour split, organic fractal-noise rays that shimmer and drift, a taller sky, and five palettes via `auroraColor`: `green`, `crimson`, `violet`, `ice`, `storm`; `icicles`: two patches of thin glassy spikes at the bottom corners, longest at the corner, with a sliding glint and occasional water drips; `candy-cane`: small striped canes stuck in the snow with shadows (5 on wide elements, fewer on small ones via container queries); `sparkle`: gold twinkling stars), `surface` (`card` or `bare`), and `grow` / `elapsed` so the snow line and icicles build up slowly from a thin dusting (resumable). All snowfall layers use 3-layer parallax depth with decoupled vertical fall and sideways wave animations. Seeded generators for icicles and candy canes (`frost_icicles` / `frost_canes`, golden-value tested) keep them identical across adapters (`frost_icicles(per_corner, seed)` / `frostIcicles(perCorner, seed)` returns two corner patches). `still` now pauses build-up in place; reduced motion stops every animation and shows build-up complete. The showroom section is now an interactive gallery (prompt card, button, image tile, heading). Default output with no new options is unchanged.

### Changed & Hardened
- **Accessibility Hardening**: Switched interactive SVG charts (`showroom/`, React, Dioxus) from `role="img"` to `role="group"`, preserved collapsed `CollapsibleSidebar` labels and badges in the accessibility tree via SR-only clipping, paired `:not(:disabled)` with `:not([aria-disabled="true"])` across interactive `:hover`/`:active` rules in `core/styles/anvil.css`, and added `aria-live="polite"` on `InputField` `.av-error-text` in React and Dioxus.
- **Compositor-First Motion & Off-Screen Gating**: Switched `MultiStepForm` progress bar animation from layout `width` to compositor `transform: scaleX(...)` across Rust SSR, React, Dioxus, and Showroom; gated Showroom shader canvases and `FrostSurface`/`SnowVillage` with `IntersectionObserver`, `visibilitychange`, cached theme colors, and deferred off-screen `ResizeObserver` redraws; synced shader Play/Pause controls with `prefers-reduced-motion`.
- **Rust `FrostSurface.flakes`**: Now `Option<u32>` (`None` = weather default); the `.flakes(n)` builder is unchanged.

## [0.5.0] — 2026-12-01 (Wave 6 — Red-Team Hardening & Per-Component Split)

### Added
- **One-File-Per-Component Modular Adapters**:
  - Split `adapters/react/` into 21 standalone files under `adapters/react/components/<id>.tsx` (including `ai-chat-workbench.tsx` and `bento-grid.tsx`) plus unified re-exports in `adapters/react/index.ts`, removing the `primitives.tsx`/`charts.tsx`/`blocks.tsx` monoliths and duplicate inline primitive boilerplate.
  - Split `adapters/dioxus/` into 21 standalone files under `adapters/dioxus/components/<snake_id>.rs` plus `adapters/dioxus/components/mod.rs` and `adapters/dioxus/mod.rs` (preserving `primitives`, `charts`, and `blocks` submodules).
- **Automatic `mod.rs` Generation & Overwrite Guard in CLI/MCP**:
  - `anvil add <id> --lang dioxus` (and MCP `install_asset`) now automatically creates or updates `<out>/mod.rs` with sorted `pub mod <stem>;` and `pub use <stem>::*;` exports while preserving existing modules.
  - Added `--force` flag to `anvil add` and `overwrite: bool` (default `false`) to MCP `install_asset`, refusing partial overwrites unless explicitly enabled.
- **Dedicated Showroom Stylesheet (`showroom/showroom.css`)**: Extracted all `.sr-*` layout classes and unscoped `html`/`body`/typography resets out of `core/styles/anvil.css` into `showroom/showroom.css`, keeping `anvil.css` strictly scoped to `.av-*` and `[class^="av-"]` / `[class*=" av-"]`.
- **Real React 19 + Vite + Strict TypeScript Build & CI**: Added `vite.config.ts`, `tsconfig.adapters.json`, `package-lock.json`, and real `npm ci` + `tsc --noEmit` + `tsc -p tsconfig.adapters.json --noEmit` + `npm run build` steps in `.github/workflows/ci.yml`, plus upgraded `examples/react-starter/verify.mjs` to enforce byte-for-byte parity and 100% `.av-*` CSS class parity across React and Dioxus adapters with zero `.sr-*` leakage.

### Security & Hardening
- **MCP & CLI Hardening (`crates/anvil-cli`)**:
  - Added `--allow-self-install` opt-in guard on `anvil mcp`; by default `install_asset` refuses writes inside the `anvil-ui` repository root (`--workspace-root` should point to a projects parent directory or external app repo).
  - Hardened `confine_out_dir` to lexically reject UNC/verbatim/device paths (`\\`, `//`, `\\?\`), drive-relative paths (`C:foo`), NUL bytes, and `..` segments before any filesystem probe, plus destination symlink checks.
  - Added UTF-16 surrogate pair decoding and strict RFC 8259 numeric grammar validation in `crates/anvil-cli/src/registry.rs`.
  - Negotiated MCP `protocolVersion` (`"2024-11-05"` / `"2025-03-26"`) and added `includedThemes` metadata (plus explicit non-`forge` error on `dioxusTheme`) in `get_theme_tokens`.
- **Rust SSR, Dioxus, React & Showroom Fixes**:
  - `charts.rs` & `chart-suite`: Strictly validated custom SVG colors against `var(--av-[a-z0-9-]+)`, hex, and ASCII color names (neutralizing CSS injection), unified non-negative clamping with `-0` suppression, and initialized `DonutChart` unselected showing `centerLabel`.
  - `DatePicker` & `blocks.rs`: Clamped calendar years to `1..=9999`, adopted WAI-ARIA 1.2 `role="grid"` (`role="row"` -> `role="gridcell"` -> `<button>`), added `minDate`/`maxDate` (`min_date`/`max_date`) skipping with cross-month keyboard navigation, and added an explicit empty-steps state on `MultiStepForm`.
  - `Dialog`, `CommandPalette` & `FileDropzone`: Added `Dialog` focus-on-open, `Tab`/`Shift+Tab` focus wrapping, and focus restoration on close; wired global `Ctrl+K` / `Cmd+K` toggle (`enableShortcut`/`onOpenChange`) on React `CommandPalette`; wired real drag-and-drop (`ondrop`/`onDrop` with `drag_depth` flicker guard) and `<input type="file">` ingestion on `FileDropzone` with clean `false`/`[]` defaults.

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
