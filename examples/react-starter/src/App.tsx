import * as React from "react";
import { getTokens, type ColorMode, type ThemePreset } from "./anvil/tokens";
import { Badge } from "./anvil/badge";
import { Button } from "./anvil/button";
import { InputField } from "./anvil/input";
import { Select } from "./anvil/select";
import { BarChart, DonutChart, LineChart, type ChartDatum } from "./anvil/chart-suite";
import {
  DataTable,
  type DataTableColumnData,
  type DataTableRowData,
} from "./anvil/data-table";
import { MultiStepForm } from "./anvil/multi-step-form";
import { DatePicker } from "./anvil/date-picker";
import { FileDropzone, type DropzonePreset } from "./anvil/file-dropzone";
import { CollapsibleSidebar } from "./anvil/collapsible-sidebar";
import { FrostSurface } from "./anvil/frost-surface";
import { SnowVillage } from "./anvil/snow-village";

const ADOPTION_DATA: ChartDatum[] = [
  { label: "Primitives", value: 42 },
  { label: "Blocks", value: 28 },
  { label: "Charts", value: 16 },
  { label: "Shaders", value: 14 },
];

const LATENCY_DATA: ChartDatum[] = [
  { label: "Mon", value: 18 },
  { label: "Tue", value: 15 },
  { label: "Wed", value: 21 },
  { label: "Thu", value: 12 },
  { label: "Fri", value: 11 },
];

const TARGET_DATA: ChartDatum[] = [
  { label: "Rust Core", value: 44 },
  { label: "Dioxus 0.7", value: 31 },
  { label: "React / TSX", value: 25 },
];

const TABLE_COLUMNS: DataTableColumnData[] = [
  { key: "asset", label: "Asset", sortable: true },
  { key: "category", label: "Category", sortable: true },
  { key: "target", label: "Target", sortable: true },
  { key: "sizeKb", label: "Size (KB)", sortable: true, numeric: true },
];

const TABLE_ROWS: DataTableRowData[] = [
  { id: "button", cells: ["button", "primitive", "React + Dioxus", "0.9"] },
  { id: "data-table", cells: ["data-table", "block", "React + Dioxus", "7.7"] },
  { id: "multi-step-form", cells: ["multi-step-form", "block", "React + Dioxus", "9.6"] },
  { id: "date-picker", cells: ["date-picker", "block", "React + Dioxus", "10.6"] },
  { id: "file-dropzone", cells: ["file-dropzone", "block", "React + Dioxus", "7.4"] },
  { id: "collapsible-sidebar", cells: ["collapsible-sidebar", "block", "React + Dioxus", "3.5"] },
  { id: "chart-suite", cells: ["chart-suite", "chart", "React + Dioxus", "19.0"] },
];

const DROPZONE_DEMO_PRESETS: DropzonePreset[] = [
  { label: "+ themes.json", name: "themes.json", sizeBytes: 43008 },
  { label: "Test bad .zip", name: "invalid-archive.zip", sizeBytes: 120000 },
  { label: "Test >512 KB", name: "oversized-pack.json", sizeBytes: 750000 },
];

export default function App() {
  const [theme, setTheme] = React.useState<ThemePreset>("forge");
  const [mode, setMode] = React.useState<ColorMode>("light");
  const [projectName, setProjectName] = React.useState("anvil-portal");
  const [snowPaused, setSnowPaused] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState(
    "CLI-installed React components active."
  );

  const activeTokens = getTokens(theme, mode);

  React.useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-mode", mode);
  }, [theme, mode]);

  return (
    <div
      data-theme={theme}
      data-mode={mode}
      style={{
        minHeight: "100vh",
        backgroundColor: "var(--av-bg)",
        color: "var(--av-text)",
        fontFamily: "var(--av-font-sans)",
      }}
    >
      <header className="starter-header">
        <div className="starter-header__inner">
          <div className="av-row">
            <strong>anvil-ui React Starter</strong>
            <Badge variant="primary">v0.5.0</Badge>
          </div>
          <div className="starter-controls">
            <Select
              id="starter-theme"
              label="Theme"
              options={[
                { value: "forge", label: "Forge" },
                { value: "vellum", label: "Vellum" },
                { value: "obsidian", label: "Obsidian" },
              ]}
              selectedValue={theme}
              onChange={(value) => setTheme(value as ThemePreset)}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMode((prev) => (prev === "light" ? "dark" : "light"))}
            >
              {mode === "light" ? "Dark Mode" : "Light Mode"}
            </Button>
          </div>
        </div>
      </header>

      <main className="starter-main">
        <section className="starter-section">
          <div className="starter-section__head">
            <h1>{activeTokens.label} ({mode})</h1>
            <p>{statusMessage}</p>
          </div>
          <div className="av-row" style={{ alignItems: "flex-end" }}>
            <div style={{ minWidth: "16rem", flex: "1 1 16rem" }}>
              <InputField
                id="starter-project-name"
                label="Project slug"
                value={projectName}
                hint={`Primary token: ${activeTokens.primary}`}
                onValueChange={setProjectName}
              />
            </div>
            <Button
              variant="primary"
              onClick={() => setStatusMessage(`Saved configuration for "${projectName}".`)}
            >
              Save Slug
            </Button>
          </div>
        </section>

        <section className="starter-section">
          <div className="starter-section__head">
            <h2>Workflow Blocks</h2>
            <p>Installed directly via target\release\anvil.exe add ... --lang react.</p>
          </div>
          <div className="av-workflow-grid">
            <MultiStepForm
              idPrefix="starter-stepper"
              onSubmit={(vals) =>
                setStatusMessage(`Onboarded "${vals.workspaceName || projectName}".`)
              }
            />
            <DatePicker
              id="starter-datepicker"
              onChange={(iso) => setStatusMessage(`Selected release date: ${iso}`)}
            />
            <FileDropzone
              id="starter-dropzone"
              demoPresets={DROPZONE_DEMO_PRESETS}
              onFilesChange={(files) =>
                setStatusMessage(`Staged ${files.length} file(s) in dropzone.`)
              }
            />
            <div className="av-sidebar-shell">
              <CollapsibleSidebar
                id="starter-sidebar"
                onSelect={(itemId) => setStatusMessage(`Navigated to "${itemId}".`)}
              />
              <div className="av-sidebar-shell__content">
                <h3 className="av-card__title">Workspace Shell</h3>
                <p className="av-hint">
                  Theme tokens and component styles load from <code>src/anvil/tokens.css</code>{" "}
                  and <code>src/anvil/anvil.css</code>.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="starter-section">
          <div className="starter-section__head">
            <h2>Effects</h2>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={snowPaused}
              onClick={() => setSnowPaused((paused) => !paused)}
            >
              {snowPaused ? "Resume snow" : "Pause snow"}
            </Button>
          </div>
          <FrostSurface flakes={28} seed={1} still={snowPaused} decor={["aurora", "icicles"]} grow={1200}>
            <InputField id="starter-frost-prompt" label="Prompt" placeholder="Ask anything" />
          </FrostSurface>
          <FrostSurface weather="flurry" surface="bare" decor={["candy-cane", "sparkle"]} still={snowPaused}>
            <Button variant="primary">Holiday sale</Button>
          </FrostSurface>
          <SnowVillage date="2026-12-16" progress={0.65} still={snowPaused}>
            <InputField
              id="starter-village-prompt"
              label="Snow Village (Standalone)"
              placeholder="Ice fishing pond builds along the top edge"
            />
          </SnowVillage>
          <FrostSurface weather="snow" surface="bare" decor={["aurora"]} still={snowPaused}>
            <SnowVillage date="2026-12-25" progress={0.9} still={snowPaused}>
              <div className="av-row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                <span>Solstice Finale + FrostSurface Aurora</span>
                <Button variant="primary" size="sm">Celebrate</Button>
              </div>
            </SnowVillage>
          </FrostSurface>
        </section>

        <section className="starter-section">
          <div className="starter-section__head">
            <h2>Charts &amp; Data Table</h2>
          </div>
          <div className="av-chart-grid">
            <BarChart
              title="Catalog Adoption"
              description="Copy-and-own React installs by category."
              data={ADOPTION_DATA}
              unit="%"
            />
            <LineChart
              title="Check Latency"
              description="CLI validation speed across builds."
              data={LATENCY_DATA}
              unit="ms"
            />
            <DonutChart
              title="Runtime Targets"
              description="Active output adapters."
              data={TARGET_DATA}
              centerLabel="100%"
              unit="%"
            />
          </div>
          <DataTable
            idPrefix="starter-table"
            caption="CLI-installed React assets"
            columns={TABLE_COLUMNS}
            rows={TABLE_ROWS}
            initialPageSize={5}
          />
        </section>
      </main>
    </div>
  );
}
