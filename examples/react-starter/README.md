# anvil-ui React Starter

Minimal Vite + React 19 + TypeScript starter demonstrating live CLI installs into `src/anvil/` using `anvil add <id> --lang react --out examples/react-starter/src/anvil`.

## How `src/anvil/` Was Populated

From the repository root, after building `anvil-cli` in release mode (`cargo build --release -p anvil-cli`):

```bash
target/release/anvil add button --lang react --out examples/react-starter/src/anvil --force
target/release/anvil add badge --lang react --out examples/react-starter/src/anvil --force
target/release/anvil add input --lang react --out examples/react-starter/src/anvil --force
target/release/anvil add select --lang react --out examples/react-starter/src/anvil --force
target/release/anvil add chart-suite --lang react --out examples/react-starter/src/anvil --force
target/release/anvil add data-table --lang react --out examples/react-starter/src/anvil --force
target/release/anvil add multi-step-form --lang react --out examples/react-starter/src/anvil --force
target/release/anvil add date-picker --lang react --out examples/react-starter/src/anvil --force
target/release/anvil add file-dropzone --lang react --out examples/react-starter/src/anvil --force
target/release/anvil add collapsible-sidebar --lang react --out examples/react-starter/src/anvil --force
```

This copied modular per-component React adapters (`button.tsx`, `badge.tsx`, `input.tsx`, `select.tsx`, `card.tsx`, `chart-suite.tsx`, `data-table.tsx`, `multi-step-form.tsx`, `date-picker.tsx`, `file-dropzone.tsx`, `collapsible-sidebar.tsx`) alongside `tokens.css`, `tokens.ts`, and `anvil.css`.

## Type-Checking, Build & Parity Verification

```bash
cd examples/react-starter
npm install
npx tsc -p tsconfig.json --noEmit
npx tsc -p tsconfig.adapters.json --noEmit
npm run build
node verify.mjs
```
