import * as React from "react";
import { Button } from "./button";
import { InputField } from "./input";

export type TableSortDirection = "none" | "ascending" | "descending";

export interface DataTableColumnData {
  key: string;
  label: string;
  sortable?: boolean;
  numeric?: boolean;
}

export interface DataTableRowData {
  id: string;
  cells: string[];
}

export interface DataTableProps {
  idPrefix?: string;
  caption: string;
  columns: DataTableColumnData[];
  rows: DataTableRowData[];
  initialPageSize?: 5 | 10;
}

function compareTableCells(a: string, b: string, numeric: boolean): number {
  if (numeric) {
    const parseNum = (s: string): number | null => {
      const cleaned = s.replace(/[^0-9.+-]/g, "");
      if (!cleaned) {
        return null;
      }
      const n = Number(cleaned);
      return Number.isFinite(n) ? n : null;
    };
    const na = parseNum(a);
    const nb = parseNum(b);
    if (na !== null && nb !== null) {
      return na - nb;
    }
  }
  return a.toLowerCase().localeCompare(b.toLowerCase());
}

function sortIndicator(dir: TableSortDirection): string {
  if (dir === "ascending") {
    return "↑";
  }
  if (dir === "descending") {
    return "↓";
  }
  return "↕";
}

export function DataTable({
  idPrefix = "rx-table",
  caption,
  columns,
  rows,
  initialPageSize = 5,
}: DataTableProps) {
  const [query, setQuery] = React.useState("");
  const [sortCol, setSortCol] = React.useState<string | null>(null);
  const [sortDir, setSortDir] = React.useState<TableSortDirection>("none");
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState<number>(
    initialPageSize === 10 ? 10 : 5
  );

  const q = query.trim().toLowerCase();
  const filtered = rows.filter(
    (row) =>
      q.length === 0 ||
      row.cells.some((cell) => cell.toLowerCase().includes(q))
  );

  const sorted = [...filtered];
  if (sortDir !== "none" && sortCol !== null) {
    const colIdx = columns.findIndex(
      (c) => (c.sortable ?? true) && c.key === sortCol
    );
    if (colIdx >= 0) {
      const col = columns[colIdx];
      sorted.sort((ra, rb) => {
        const ord = compareTableCells(
          ra.cells[colIdx] ?? "",
          rb.cells[colIdx] ?? "",
          Boolean(col.numeric)
        );
        return sortDir === "descending" ? -ord : ord;
      });
    }
  }

  const totalMatches = sorted.length;
  const totalPages = totalMatches === 0 ? 1 : Math.ceil(totalMatches / pageSize);
  const currentPage = Math.min(page, totalPages - 1);
  const start = currentPage * pageSize;
  const visible = sorted.slice(start, start + pageSize);
  const colspan = Math.max(columns.length, 1);

  return (
    <section id={idPrefix} className="av-table-card">
      <div className="av-table-toolbar">
        <div className="av-table-search">
          <InputField
            id={`${idPrefix}-search`}
            label={`Search ${caption}`}
            type="search"
            placeholder="Search rows..."
            value={query}
            onValueChange={(v) => {
              setQuery(v);
              setPage(0);
            }}
          />
        </div>
        <div className="av-table-controls">
          <span className="av-hint av-tabular av-table-meta">
            {totalMatches} results
          </span>
          <div className="av-field av-table-pagesize">
            <label className="av-label" htmlFor={`${idPrefix}-page-size`}>
              Rows per page
            </label>
            <select
              id={`${idPrefix}-page-size`}
              className="av-select__trigger"
              value={String(pageSize)}
              onChange={(e) => {
                setPageSize(e.target.value === "10" ? 10 : 5);
                setPage(0);
              }}
            >
              <option value="5">5 / page</option>
              <option value="10">10 / page</option>
            </select>
          </div>
        </div>
      </div>
      <div className="av-table-wrap">
        <table className="av-table">
          <caption className="av-sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((col) => {
                const isSortable = col.sortable ?? true;
                const dir: TableSortDirection =
                  sortCol === col.key ? sortDir : "none";
                const thCls = col.numeric ? "av-table__th--numeric" : undefined;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={thCls}
                    aria-sort={dir}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        className="av-table__sort"
                        onClick={() => {
                          let nextDir: TableSortDirection = "ascending";
                          if (sortCol === col.key) {
                            if (sortDir === "none") {
                              nextDir = "ascending";
                            } else if (sortDir === "ascending") {
                              nextDir = "descending";
                            } else {
                              nextDir = "none";
                            }
                          }
                          setSortCol(nextDir === "none" ? null : col.key);
                          setSortDir(nextDir);
                          setPage(0);
                        }}
                      >
                        <span>{col.label}</span>
                        <span
                          className="av-table__sort-icon"
                          aria-hidden="true"
                        >
                          {sortIndicator(dir)}
                        </span>
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr className="av-table__empty-row">
                <td colSpan={colspan} className="av-empty-state">
                  No matching rows.
                </td>
              </tr>
            ) : (
              visible.map((row) => (
                <tr key={row.id}>
                  {columns.map((col, idx) => (
                    <td
                      key={`${row.id}-${col.key}`}
                      className={
                        col.numeric ? "av-tabular av-table__td--numeric" : undefined
                      }
                    >
                      {row.cells[idx] ?? ""}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="av-table-pagination">
        <span className="av-hint av-tabular">
          Page {currentPage + 1} of {totalPages}
        </span>
        <div className="av-table-pagination__actions">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === 0}
            onClick={() => {
              if (currentPage > 0) {
                setPage(currentPage - 1);
              }
            }}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage + 1 >= totalPages}
            onClick={() => {
              if (currentPage + 1 < totalPages) {
                setPage(currentPage + 1);
              }
            }}
          >
            Next
          </Button>
        </div>
      </div>
    </section>
  );
}
