# anvil-ui React Adapter

Zero-dependency, copy-and-own React components styled with `dist/tokens/tokens.css` and `core/styles/anvil.css`.

## Architecture

Each component lives in its own module under `adapters/react/components/<id>.tsx` and uses **only** React (`import * as React from "react"`) plus any sibling primitive dependencies declared for that item in `core/registry.json`. There are zero third-party UI dependencies and zero `.sr-*` layout classes—all styling uses scoped `.av-*` classes from `core/styles/anvil.css`.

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

- **Primitives (`adapters/react/components/`)**:
  - `button.tsx`: `Button` (`ButtonVariant`, `ButtonSize`, `ButtonProps`)
  - `badge.tsx`: `Badge` (`BadgeVariant`, `BadgeProps`)
  - `input.tsx`: `InputField` (`InputFieldProps`)
  - `card.tsx`: `Card` (`CardProps`)
  - `dialog.tsx`: `Dialog` (`DialogProps`)
  - `tabs.tsx`: `Tabs` (`TabItemData`, `TabsProps`)
  - `select.tsx`: `Select` (`SelectOptionData`, `SelectProps`)
  - `toast.tsx`: `Toast` (`ToastVariant`, `ToastProps`)
- **Charts (`adapters/react/components/chart-suite.tsx`)**:
  - `BarChart`, `LineChart`, `DonutChart` (`ChartDatum`, `BarChartProps`, `LineChartProps`, `DonutChartProps`)
- **Blocks (`adapters/react/components/`)**:
  - `marketing-hero.tsx`: `MarketingHero`
  - `pricing-grid.tsx`: `PricingGrid`
  - `auth-flow.tsx`: `AuthFlow`
  - `saas-dashboard-shell.tsx`: `SaasDashboardShell`
  - `ai-chat-workbench.tsx`: `AiChatWorkbench`
  - `command-palette.tsx`: `CommandPalette`
  - `bento-grid.tsx`: `BentoGrid`
  - `data-table.tsx`: `DataTable`
  - `multi-step-form.tsx`: `MultiStepForm`
  - `date-picker.tsx`: `DatePicker`
  - `file-dropzone.tsx`: `FileDropzone`
  - `collapsible-sidebar.tsx`: `CollapsibleSidebar`
- **Effects (`adapters/react/components/`)**:
  - `frost-surface.tsx`: `FrostSurface` (`FrostSurfaceProps`)
  - `snow-village.tsx`: `SnowVillage` (`SnowVillageProps`, `villageSeasonState`, `villageRootClass`, `villageRootStyle`, `parseIsoDate`, `VILLAGE_MILESTONES`)
