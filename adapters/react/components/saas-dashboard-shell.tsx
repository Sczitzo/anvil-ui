import * as React from "react";
import { Badge, type BadgeVariant } from "./badge";
import { Button } from "./button";
import { InputField } from "./input";
import { Select } from "./select";

export interface PipelineRowData {
  artifact: string;
  target: string;
  status: string;
  variant: BadgeVariant;
  updated: string;
}

export interface SaasDashboardShellProps {
  idPrefix?: string;
  brand: string;
  title: string;
  navItems?: string[];
  kpis: Array<{ label: string; value: string }>;
  rows: PipelineRowData[];
  onAction?: () => void;
}

export function SaasDashboardShell({
  idPrefix = "rx-dash",
  brand,
  title,
  navItems = ["Deployments", "Token Sync", "Workspace Keys"],
  kpis,
  rows,
  onAction,
}: SaasDashboardShellProps) {
  const [activeNav, setActiveNav] = React.useState(0);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const q = query.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    const matchesQ =
      q.length === 0 ||
      r.artifact.toLowerCase().includes(q) ||
      r.target.toLowerCase().includes(q);
    const matchesS =
      statusFilter === "all" ||
      r.status.toLowerCase() === statusFilter.toLowerCase();
    return matchesQ && matchesS;
  });

  return (
    <section className="av-shell">
      <aside className="av-shell__sidebar">
        <div className="av-shell__brand">{brand}</div>
        <nav className="av-shell__nav">
          {navItems.map((navLabel, idx) => (
            <button
              key={navLabel}
              type="button"
              className="av-nav-item"
              aria-current={activeNav === idx ? "page" : undefined}
              onClick={() => setActiveNav(idx)}
            >
              {navLabel}
            </button>
          ))}
        </nav>
      </aside>
      <div className="av-shell__main">
        <div className="av-shell__topbar">
          <h2>{title}</h2>
          <div className="av-row">
            <InputField
              id={`${idPrefix}-search`}
              label="Filter builds"
              type="search"
              placeholder="Filter artifact or target..."
              value={query}
              onValueChange={setQuery}
            />
            <Select
              id={`${idPrefix}-status`}
              label="Status"
              options={[
                { value: "all", label: "All" },
                { value: "passing", label: "Passing" },
                { value: "beta", label: "Beta" },
              ]}
              selectedValue={statusFilter}
              onChange={setStatusFilter}
            />
            <Button variant="primary" onClick={onAction}>
              Trigger Check
            </Button>
          </div>
        </div>
        {kpis.length > 0 ? (
          <div className="av-kpi-strip">
            {kpis.map((kpi) => (
              <div key={kpi.label} className="av-kpi-cell">
                <div className="av-kpi-cell__label">{kpi.label}</div>
                <div className="av-kpi-cell__value av-tabular">{kpi.value}</div>
              </div>
            ))}
          </div>
        ) : null}
        {filtered.length === 0 ? (
          <div className="av-empty-state">No matching artifacts.</div>
        ) : (
          <div className="av-table-wrap">
            <table className="av-table">
              <thead>
                <tr>
                  <th>Artifact</th>
                  <th>Target</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={`${row.artifact}-${row.target}`}>
                    <td>{row.artifact}</td>
                    <td>{row.target}</td>
                    <td>
                      <Badge variant={row.variant}>{row.status}</Badge>
                    </td>
                    <td className="av-tabular">{row.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
