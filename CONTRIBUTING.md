# Contributing to `anvil-ui`

Thank you for contributing to `anvil-ui`. All contributions are licensed under the [MIT License](LICENSE) and must remain clean-room original work.

## Core Design Principles

1. **Zero-dependency Rust core**: `crates/anvil-tokens`, `crates/anvil-ui`, and `crates/anvil-cli` use the Rust standard library (`std`) only. Do not add external crate dependencies to the root workspace crates.
2. **Single source of truth**: Design tokens live in `core/tokens/themes.json`, component contracts in `core/specs/components.json`, shared styles in `core/styles/anvil.css`, shaders in `core/shaders/*.wgsl`, and catalog metadata in `core/registry.json`.
3. **Copy-and-own ergonomics**: Adapters (`adapters/dioxus/` and `adapters/react/`) must stay self-contained with zero cross-file relative imports inside the React module files so developers can install individual components cleanly with `anvil add` or `install_asset`.
4. **Accessibility & XSS safety**: Always escape user-supplied strings in Rust HTML/SVG builders via `anvil_ui::escape::escape_html`, include proper ARIA roles/labels, and honor `prefers-reduced-motion`.

---

## Workflows by Area

### 1. Design Tokens & Upstream Theme Bridges
- Edit `core/tokens/themes.json` (never hand-edit generated files under `dist/tokens/`, `dist/themes/`, or `crates/anvil-tokens/src/generated.rs`).
- Regenerate all 10 outputs (8 languages + `gpui-kit.json` + `dx-components-forge.css`):
  ```bash
  python tools/generate_tokens.py
  ```
- The generator enforces a WCAG 2.1 contrast gate (`>= 4.5:1` for text pairs, `>= 3.0:1` for UI borders, focus rings, and danger tokens).
- Verify no drift and run Python unit tests:
  ```bash
  python tools/generate_tokens.py --check
  python -m unittest -v tools/test_generate_tokens.py
  ```

### 2. Primitives, Blocks, Charts & Data Table
- **CSS (`core/styles/anvil.css`)**: Style everything with `var(--av-*)` tokens (no hardcoded theme hex values), avoid horizontal overflow on mobile (`390px`), and use `tabular-nums` for metrics, prices, and table cells.
- **Rust SSR builders (`crates/anvil-ui/src/`)**: Add unit tests covering normal rendering, empty states, and HTML/XSS escaping (`escape_html`).
- **Specs & Registry (`core/specs/components.json`, `core/registry.json`)**: Add matching entries for any new component, block, or shader (with `rust`, `dioxus`, `react`, and `css` file mappings for UI assets), and update `expected_dioxus_symbol` and `expected_react_symbol` in `crates/anvil-cli/src/registry.rs`.

### 3. Framework Adapters (`adapters/dioxus/` & `adapters/react/`)
- **Dioxus 0.7 (`adapters/dioxus/`)**: Keep templates compatible with Dioxus 0.7 (`std::rc::Rc`, `#[derive(Props, Clone, PartialEq)]`, etc.) and verify `examples/dioxus-live-proof` compiles and passes tests (`examples/dioxus-live-proof/src/ui.rs` mounts `adapters/dioxus/*.rs` directly via `#[path]`).
- **Standalone React/TSX (`adapters/react/`)**: Keep `primitives.tsx`, `charts.tsx`, and `blocks.tsx` importing only `react` (zero cross-file relative imports or third-party UI libraries; `index.ts` re-exports all components and types). Verify `examples/react-starter/verify.mjs` passes in Node 24.

### 4. WGSL GPU Shaders (`core/shaders/*.wgsl`)
- Every shader must implement the shared 64-byte `AnvilUniforms` layout at `@group(0) @binding(0)` (`var<uniform> u: AnvilUniforms`) along with `@vertex fn vs_main` and `@fragment fn fs_main`.
- Register shaders in `crates/anvil-ui/src/shaders.rs` and `core/registry.json`.
- Shaders are verified both by `anvil check` and by `naga` (WebGPU baseline validation) in `examples/dioxus-live-proof/src/shader_check.rs`.

### 5. Interactive Showroom (`showroom/`)
- When updating `showroom/showroom.js` or `showroom/index.html`, verify JavaScript syntax (`node --check showroom/showroom.js`) and ensure all relative asset paths work under `.github/workflows/pages.yml` (`../dist/tokens/tokens.css`, `../core/styles/anvil.css`, `./showroom.js`).

---

## Verification Checklist

Run all checks locally before opening a pull request (matching [`.github/workflows/ci.yml`](.github/workflows/ci.yml)):

```bash
python tools/generate_tokens.py --check
python -m unittest -v tools/test_generate_tokens.py
node --check showroom/showroom.js
node examples/react-starter/verify.mjs
cargo test --workspace
cargo run -p anvil-cli -- check
cargo test --manifest-path examples/dioxus-live-proof/Cargo.toml
```

See also: [README.md](README.md) · [adapters/react/README.md](adapters/react/README.md) · [docs/mcp-setup.md](docs/mcp-setup.md) · [CHANGELOG.md](CHANGELOG.md)
