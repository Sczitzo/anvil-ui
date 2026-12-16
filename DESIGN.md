# DESIGN.md — anvil-ui

> Authoritative design & token contract for `anvil-ui` (`core/tokens/themes.json`, `core/styles/anvil.css`, `showroom/`, and Rust/Dioxus/React copy-and-own adapters). Every rule here overrides default skill habits.

## 1. Governing Contract & Skill Precedence

- **Project:** `anvil-ui` — Free, MIT-licensed copy-and-own UI primitives, page/workflow blocks, accessible SVG charts, WGSL GPU shaders, and 8-language design tokens for Rust (`std` SSR, Dioxus 0.7, `gpui-kit`) and standalone React/Web.
- **Active Stack:** `Zero-Build Vanilla HTML/CSS/JS` (`showroom/` + strictly scoped `core/styles/anvil.css`) + multi-language token codegen (`tools/generate_tokens.py` -> CSS, Rust `anvil-tokens`, TS/React, Python, Go, Swift, Kotlin, C#).
- **Surface Mode:** `Operate` (reusable application blocks, dashboards, workflows) inside an `Experience` live interactive showroom (`showroom/index.html`).
- **Primary Build Skill:** `impeccable` (web showroom & `.av-*` component surfaces; respect zero-dependency Rust/React adapter locks in `.ai-context/DECISIONS.md`).
- **Targeted QA Passes (run after build):**
  - Web & Showroom (`showroom/`, `core/styles/anvil.css`, `adapters/react/`): `fixing-accessibility`, `fixing-motion-performance`, `fixing-metadata` (`showroom/index.html` GitHub Pages).
  - Rust & Dioxus (`crates/`, `adapters/dioxus/`, `examples/dioxus-live-proof/`): `python tools/generate_tokens.py --check`, `cargo test --workspace`, `cargo run -p anvil-cli -- check`, `cargo test --manifest-path examples/dioxus-live-proof/Cargo.toml`, and `node examples/react-starter/verify.mjs`.
- **Precedence Order:**
  1. **This `DESIGN.md` + `.ai-context/DECISIONS.md` locks** (zero external Rust deps in root workspace, `--av-*` / `.av-*` strict CSS scoping, zero third-party UI deps in React adapters) always win.
  2. **`impeccable`** governs visual hierarchy, density, and component polish.
  3. **Targeted QA Passes** fix accessibility, motion, metadata, and parity defects surgically without changing architecture.

---

## 2. 12-Step Semantic Color & State Tokens (WCAG 2.1 AA Locked — `Forge` Default)

All 3 curated presets (`forge` default, `vellum`, `obsidian` in `core/tokens/themes.json`) must define explicit state tokens across Light and Dark modes—never improvise `opacity` blends on hover or disabled controls.

| Step | Token (`--av-*` / JSON key) | Role | Forge Light | Forge Dark | Contrast / Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `--av-bg` (`bg`) | Page / app canvas | `#FFFFFF` | `#09090B` | Base ground |
| 2 | `--av-surface` (`surface`) | Card, dialog, sidebar panel | `#F8F8FA` | `#121216` | Clearly distinct from Step 1 |
| 3 | `--av-surface-muted` (`surfaceMuted`) | Muted track, table head, code bar | `#F1F1F4` | `#1C1C22` | Subtle container tint |
| 4 | `--av-surface-hover` (`surfaceHover`) | Control / row hover fill | `#E4E4E7` | `#26262E` | Visible inside Steps 1–3 |
| 5 | `--av-surface-pressed` (`surfacePressed`) | Active / pressed control fill | `#D4D4D8` | `#30303A` | Tactile press feedback |
| 5b | `--av-surface-selected` (`surfaceSelected`) | Selected row, pill, or option | `#E4E4E7` | `#272732` | Paired with `--av-text` + border |
| 6 | `--av-border` (`border`) | Non-interactive card/table hairlines | `#E4E4E7` | `#27272A` | Decorative dividers only |
| 7 | `--av-border-interactive` (`borderInteractive`) | Resting input, select, segmented & outline borders | `#71717A` | `#71717A` | `>= 3.0:1` vs. Steps 1–3 |
| 8 | `--av-border-strong` (`borderStrong`) | Hover/active interactive borders & scrollbars | `#52525B` | `#A1A1AA` | `>= 3.0:1` vs. Steps 1–5b & secondary |
| 9 | `--av-primary` (`primary`) | Primary CTA fill, active indicator | `#18181B` | `#FAFAFA` | 1 primary accent per view |
| 10 | `--av-primary-hover` (`primaryHover`) | Primary CTA hover / active fill | `#27272A` | `#E4E4E7` | Solid token (no `opacity: 0.9`) |
| 10b | `--av-primary-text` (`primaryText`) | Ink on `--av-primary` & `--av-primary-hover` | `#FAFAFA` | `#09090B` | `>= 4.5:1` on Steps 9 & 10 |
| 11 | `--av-text-muted` (`textMuted`) | Secondary copy, hints, axis labels | `#52525B` | `#A1A1AA` | `>= 4.5:1` on Steps 1–3 & 5b |
| 12 | `--av-text` (`text`) | Headings and primary body copy | `#09090B` | `#FAFAFA` | `>= 7.0:1` target (`>= 4.5:1` min) |
| — | `--av-disabled-surface` / `--av-disabled-text` | Disabled control fill & ink | `#F1F1F4` / `#686873` | `#1C1C22` / `#8E8E98` | Explicit fill + border, `>= 3.0:1`, never opacity alone |
| — | `--av-focus-ring` (`focusRing`) | `:focus-visible` 2px outline | `#18181B` | `#FAFAFA` | `>= 3.0:1`, 2px offset, instant |
| — | `--av-success` / `--av-success-text` | Positive badge/status pair | `#15803D` / `#FFFFFF` | `#4ADE80` / `#052E16` | `>= 4.5:1` pair |
| — | `--av-warning` / `--av-warning-text` | Caution badge/status pair | `#92400E` / `#FFFFFF` | `#FBBF24` / `#1C1204` | `>= 4.5:1` pair |
| — | `--av-danger` / `--av-danger-hover` / `--av-danger-text` | Destructive CTA, hover, error border & ink | `#B91C1C` / `#991B1B` / `#FFFFFF` | `#F87171` / `#FCA5A5` / `#180808` | `>= 4.5:1` pair & error text on Steps 1–3 |

*(Note: `Vellum` and `Obsidian` presets follow the exact same 12-step schema and contrast gates in `tools/generate_tokens.py`, including intentional tinted-canvas / white-card polarity in Light mode and `obsidian.dark` `surfaceSelected: #1A3354` so `textMuted` passes `>= 4.5:1`.)*

---

## 3. Typography, Spacing, Shape & Motion

- **Fonts (system-safe fallbacks, zero third-party font hotlinking):**
  - `Forge`: `Inter, "Segoe UI", system-ui, -apple-system, sans-serif` (display & sans)
  - `Vellum`: `Newsreader, Georgia, serif` (display) · `"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif` (sans)
  - `Obsidian`: `"Space Grotesk", "Segoe UI", system-ui, sans-serif` (display) · `"IBM Plex Sans", "Segoe UI", system-ui, sans-serif` (sans)
  - `Mono (all presets)`: `"JetBrains Mono", "Cascadia Code", ui-monospace, monospace`
- **Type rules:**
  - Apply `.av-tabular` (`font-variant-numeric: tabular-nums`) to all prices, KPIs, badges with counts, table numbers, chart axes/readouts, timers, and date readouts.
  - Default label/badge casing: **sentence-case untracked** (uppercase tracked `0.04em` reserved strictly for `.av-table th` column headers).
- **Spacing & Shape:**
  - `4px` (`0.25rem`) grid (`--av-space-1` `4px` through `--av-space-16` `64px`).
  - Theme-adaptive radii (`--av-radius-sm`, `--av-radius-md`, `--av-radius-lg`, `--av-radius-pill`).
- **Motion Tiers:**
  - `--av-motion-fast`: `120ms cubic-bezier(0.2, 0, 0, 1)` (hover, press, toggle feedback).
  - `--av-motion-base`: `180ms cubic-bezier(0.2, 0, 0, 1)` (disclosures, tab/progress transforms).
  - `--av-motion-slow`: `280ms cubic-bezier(0.16, 1, 0.3, 1)` (dialogs, command palette).
  - **Reduced motion & off-screen rule:** Respect `prefers-reduced-motion: reduce` across CSS and JS canvas/timer loops, and pause continuous effects (`av-shader-canvas`, `FrostSurface`, `SnowVillage`) whenever off-screen or hidden.

---

## 4. Platform-Honest Rendering & Scoping Rules

- **Strict CSS Isolation:** `core/styles/anvil.css` targets only `.av-*` selectors and `--av-*` variables—never add global `html`, `body`, `*`, or `.sr-*` rules to `anvil.css`. Showroom-only layout lives in `showroom/showroom.css`.
- **Compositor-First Motion:** Animate `transform` and `opacity` only (e.g. `scaleX` for progress bars); never animate `width`/`height` on layout containers, never run `getBoundingClientRect()` or `getComputedStyle()` inside per-frame `requestAnimationFrame` callbacks, and apply `will-change` only while an element is actively animating in view.
- **Cross-Language Golden Parity:** Any component changed in `core/styles/anvil.css` or `showroom/` that mirrors an asset in `crates/anvil-ui/`, `adapters/dioxus/components/`, or `adapters/react/components/` must maintain 100% `.av-*` class and ARIA parity verified by `examples/react-starter/verify.mjs` and `examples/dioxus-live-proof`.

---

## 5. Ship Checklist

- [ ] `python tools/generate_tokens.py --check` passes `>= 4.5:1` text and `>= 3.0:1` interactive border/focus/disabled contrast across all 6 palettes.
- [ ] Full keyboard & screen-reader path verified (`Tab`, roving arrows, `Escape`, `aria-valuetext` on sliders, `role="group"` on interactive SVG charts, preserved visual-clip labels in collapsed sidebars).
- [ ] Off-screen canvases/effects consume `0` rAF frames and `prefers-reduced-motion: reduce` halts motion live.
- [ ] `showroom/index.html` ships complete `<title>`, `description`, `canonical`, Open Graph, Twitter card, `theme-color`, and SVG favicon metadata.
- [ ] Zero raw hex colors outside `tokens.css` (and documented illustration palettes in `FrostSurface`/`SnowVillage`) and zero `.sr-*` leakage into `anvil.css`.
