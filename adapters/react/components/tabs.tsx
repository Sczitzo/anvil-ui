import * as React from "react";

export interface TabItemData {
  id: string;
  label: string;
  content: React.ReactNode;
}

export interface TabsProps {
  groupLabel: string;
  items: TabItemData[];
  activeIndex?: number;
  defaultIndex?: number;
  onChange?: (index: number) => void;
}

export function Tabs({
  groupLabel,
  items,
  activeIndex,
  defaultIndex = 0,
  onChange,
}: TabsProps) {
  const [internalIndex, setInternalIndex] = React.useState(defaultIndex);
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const count = items.length;
  const rawIndex = activeIndex !== undefined ? activeIndex : internalIndex;
  const active = count === 0 ? 0 : Math.min(Math.max(rawIndex, 0), count - 1);

  const selectIndex = (next: number) => {
    if (activeIndex === undefined) {
      setInternalIndex(next);
    }
    onChange?.(next);
  };

  return (
    <div className="av-tabs">
      <div className="av-tablist" role="tablist" aria-label={groupLabel}>
        {items.map((item, i) => {
          const selected = i === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              className="av-tab"
              role="tab"
              id={`${item.id}-tab`}
              aria-selected={selected}
              aria-controls={`${item.id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectIndex(i)}
              onKeyDown={(e) => {
                if (count === 0) {
                  return;
                }
                let target: number | null = null;
                if (e.key === "ArrowRight") {
                  target = (i + 1) % count;
                } else if (e.key === "ArrowLeft") {
                  target = (i + count - 1) % count;
                } else if (e.key === "Home") {
                  target = 0;
                } else if (e.key === "End") {
                  target = count - 1;
                }
                if (target !== null) {
                  e.preventDefault();
                  selectIndex(target);
                  tabRefs.current[target]?.focus();
                }
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item, i) => (
        <div
          key={item.id}
          className="av-tabpanel"
          role="tabpanel"
          id={`${item.id}-panel`}
          aria-labelledby={`${item.id}-tab`}
          hidden={i !== active}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
