import * as React from "react";
import { Badge } from "./badge";
import { Button } from "./button";

export interface SidebarNavItemData {
  id: string;
  label: string;
  shortIcon?: string;
  badge?: string;
}

export interface CollapsibleSidebarProps {
  id?: string;
  brand?: string;
  items?: SidebarNavItemData[];
  defaultCollapsed?: boolean;
  defaultActiveId?: string;
  onSelect?: (itemId: string) => void;
}

const DEFAULT_SIDEBAR_ITEMS: SidebarNavItemData[] = [
  { id: "overview", label: "Overview", shortIcon: "OV", badge: "Live" },
  { id: "tokens", label: "Design Tokens", shortIcon: "TK", badge: "10" },
  { id: "components", label: "Components", shortIcon: "CP", badge: "24" },
  { id: "shaders", label: "WGSL Shaders", shortIcon: "WG" },
  { id: "settings", label: "Settings", shortIcon: "ST" },
];

export function CollapsibleSidebar({
  id = "rx-sidebar",
  brand = "anvil-ui",
  items = DEFAULT_SIDEBAR_ITEMS,
  defaultCollapsed = false,
  defaultActiveId,
  onSelect,
}: CollapsibleSidebarProps) {
  const [collapsed, setCollapsed] = React.useState(defaultCollapsed);
  const [activeId, setActiveId] = React.useState(
    defaultActiveId ?? items[0]?.id ?? ""
  );

  const navId = `${id}-nav`;
  const activeItem = items.find((it) => it.id === activeId) ?? items[0];

  return (
    <aside
      id={id}
      className={`av-sidebar${collapsed ? " av-sidebar--collapsed" : ""}`}
      aria-label="Workspace navigation"
    >
      <div className="av-sidebar__header">
        {!collapsed ? <span className="av-sidebar__brand">{brand}</span> : null}
        <Button
          variant="ghost"
          size="sm"
          className="av-sidebar__toggle"
          aria-expanded={!collapsed}
          aria-controls={navId}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setCollapsed((prev) => !prev)}
        >
          {collapsed ? "»" : "«"}
        </Button>
      </div>
      <nav id={navId} className="av-sidebar__nav">
        {items.map((item) => {
          const isCurrent = item.id === activeId;
          const shortTag = item.shortIcon ?? item.label.slice(0, 2).toUpperCase();
          return (
            <button
              key={item.id}
              type="button"
              className={`av-sidebar__item${
                isCurrent ? " av-sidebar__item--active" : ""
              }`}
              aria-current={isCurrent ? "page" : undefined}
              title={collapsed ? item.label : undefined}
              onClick={() => {
                setActiveId(item.id);
                onSelect?.(item.id);
              }}
            >
              <span className="av-sidebar__icon" aria-hidden="true">
                {shortTag}
              </span>
              {!collapsed ? (
                <>
                  <span className="av-sidebar__label">{item.label}</span>
                  {item.badge ? (
                    <Badge className="av-sidebar__badge">{item.badge}</Badge>
                  ) : null}
                </>
              ) : null}
            </button>
          );
        })}
      </nav>
      {!collapsed && activeItem ? (
        <div className="av-sidebar__footer" role="status" aria-live="polite">
          <span className="av-hint">Active:</span>
          <strong className="av-sidebar__active-label av-tabular">
            {activeItem.label}
          </strong>
        </div>
      ) : null}
    </aside>
  );
}
