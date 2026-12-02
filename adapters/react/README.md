# anvil-ui React Adapter

Zero-dependency, copy-and-own React components styled with `dist/tokens/tokens.css` and `core/styles/anvil.css`.

## Architecture

Each adapter module (`primitives.tsx`, `charts.tsx`, `blocks.tsx`) imports **only** `react` (`import * as React from "react"`) with zero cross-file relative imports or third-party UI dependencies. You can install individual components cleanly into your own codebase without pulling unused files.

## Install via CLI

```bash
anvil add button --lang react --out src/components/anvil
anvil add chart-suite --lang react --out src/components/anvil
anvil add data-table --lang react --out src/components/anvil
```

## CSS & Theme Setup

Import the generated token stylesheet and shared component stylesheet once at your app entry point (e.g., `main.tsx` or `app/layout.tsx`):

```tsx
import "./components/anvil/tokens.css";
import "./components/anvil/anvil.css";
```

Switch themes and color modes by setting `data-theme` (`"forge"`, `"vellum"`, or `"obsidian"`) and `data-mode` (`"light"` or `"dark"`) on `<html>`:

```tsx
<html data-theme="forge" data-mode="light">
```

## Exported Components

- **Primitives (`primitives.tsx`)**: `Button`, `Badge`, `InputField`, `Card`, `Dialog`, `Tabs`, `Select`, `Toast`
- **Charts (`charts.tsx`)**: `BarChart`, `LineChart`, `DonutChart` (plus `ChartDatum` type)
- **Blocks (`blocks.tsx`)**: `MarketingHero`, `PricingGrid`, `AuthFlow`, `SaasDashboardShell`, `AiChatWorkbench`, `CommandPalette`, `BentoGrid`, `DataTable`, `MultiStepForm`, `DatePicker`, `FileDropzone`, `CollapsibleSidebar`
