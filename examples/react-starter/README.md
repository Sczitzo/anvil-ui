# anvil-ui React Starter

Minimal Vite + React 19 + TypeScript starter demonstrating live CLI installs into `src/anvil/` using `anvil add <id> --lang react --out examples/react-starter/src/anvil`.

## How `src/anvil/` Was Populated

From the repository root, after building `anvil-cli` in release mode (`cargo build --release -p anvil-cli`):

```bash
target/release/anvil add data-table --lang react --out examples/react-starter/src/anvil
target/release/anvil add multi-step-form --lang react --out examples/react-starter/src/anvil
target/release/anvil add date-picker --lang react --out examples/react-starter/src/anvil
target/release/anvil add file-dropzone --lang react --out examples/react-starter/src/anvil
target/release/anvil add collapsible-sidebar --lang react --out examples/react-starter/src/anvil
target/release/anvil add chart-suite --lang react --out examples/react-starter/src/anvil
```

This copied standalone zero-dependency React adapters (`primitives.tsx`, `blocks.tsx`, `charts.tsx`) alongside `tokens.css`, `tokens.ts`, and `anvil.css`.

## Zero-Network Verification (Node 24)

```bash
node examples/react-starter/verify.mjs
```

## Running the Vite Dev Server (Optional, requires npm install)

```bash
cd examples/react-starter
npm install
npm run dev
```
