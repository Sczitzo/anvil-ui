# Dioxus 0.7 Copy-and-Own Adapter

These templates bring `anvil-ui` primitives and blocks directly into a Dioxus 0.7 project using the shared CSS layer (`core/styles/anvil.css`) and theme tokens (`dist/tokens/tokens.css`).

## Install into your Dioxus app

```bash
cargo run -p anvil-cli -- add button --lang dioxus --out ./src/ui
cargo run -p anvil-cli -- add button --lang css --out ./assets
```

Then include `tokens.css` and `anvil.css` in your Dioxus document head and set `data-theme="forge"` and `data-mode="light"` (or `"dark"`) on `<html>`.
