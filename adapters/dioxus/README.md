# Dioxus 0.7 Copy-and-Own Adapter

These modular templates bring `anvil-ui` primitives, charts, and blocks directly into a Dioxus 0.7 project using the shared CSS layer (`core/styles/anvil.css`) and theme tokens (`dist/tokens/tokens.css`).

## Layout

- `adapters/dioxus/components/` — 23 standalone per-component modules (`button.rs`, `chart_suite.rs`, `date_picker.rs`, `file_dropzone.rs`, `frost_surface.rs`, `snow_village.rs`, etc.) plus `components/mod.rs`
- `adapters/dioxus/mod.rs` — unified re-exports (`components::*` plus `primitives`, `charts`, and `blocks` submodules)

## Install into your Dioxus app

```bash
cargo run -p anvil-cli -- add button --lang dioxus --out ./src/ui
cargo run -p anvil-cli -- add date-picker --lang dioxus --out ./src/ui
```

`anvil add --lang dioxus` copies only the requested component and its dependencies from `core/registry.json`, copies `anvil.css` and `tokens.css`, and generates or updates `./src/ui/mod.rs` automatically.

Include `tokens.css` and `anvil.css` in your Dioxus document head and set `data-theme="forge"` and `data-mode="light"` (or `"dark"`) on `<html>`.
