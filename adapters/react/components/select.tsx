import * as React from "react";

export interface SelectOptionData {
  value: string;
  label: string;
}

export interface SelectProps {
  id: string;
  label: string;
  options: SelectOptionData[];
  selectedValue?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}

export function Select({
  id,
  label,
  options,
  selectedValue,
  value,
  defaultValue,
  onChange,
}: SelectProps) {
  const controlledValue = selectedValue !== undefined ? selectedValue : value;
  const [internalValue, setInternalValue] = React.useState(
    defaultValue ?? options[0]?.value ?? ""
  );
  const currentValue =
    controlledValue !== undefined ? controlledValue : internalValue;
  const [open, setOpen] = React.useState(false);
  const [activeIdx, setActiveIdx] = React.useState(() => {
    const found = options.findIndex((o) => o.value === currentValue);
    return found >= 0 ? found : 0;
  });
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const found = options.findIndex((o) => o.value === currentValue);
    setActiveIdx(found >= 0 ? found : 0);
  }, [currentValue]);

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const count = options.length;
  const clampedActive = count === 0 ? 0 : Math.min(activeIdx, count - 1);
  const currentLabel =
    options.find((o) => o.value === currentValue)?.label ?? "Select...";
  const labelId = `${id}-label`;
  const listboxId = `${id}-listbox`;
  const activeDesc =
    open && count > 0 ? `${id}-opt-${clampedActive}` : undefined;

  const commitOption = (nextValue: string, idx: number) => {
    setActiveIdx(idx);
    if (controlledValue === undefined) {
      setInternalValue(nextValue);
    }
    onChange?.(nextValue);
    setOpen(false);
  };

  return (
    <div className="av-field" ref={containerRef}>
      <span id={labelId} className="av-label">
        {label}
      </span>
      <div className="av-select">
        <button
          type="button"
          className="av-select__trigger"
          role="combobox"
          aria-labelledby={labelId}
          aria-expanded={open}
          aria-controls={listboxId}
          aria-activedescendant={activeDesc}
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={(e) => {
            if (count === 0) {
              return;
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              if (!open) {
                setOpen(true);
              } else {
                setActiveIdx((clampedActive + 1) % count);
              }
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              if (!open) {
                setOpen(true);
              } else {
                setActiveIdx((clampedActive + count - 1) % count);
              }
            } else if (e.key === "Home" && open) {
              e.preventDefault();
              setActiveIdx(0);
            } else if (e.key === "End" && open) {
              e.preventDefault();
              setActiveIdx(count - 1);
            } else if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!open) {
                setOpen(true);
              } else {
                const chosen = options[clampedActive];
                if (chosen) {
                  commitOption(chosen.value, clampedActive);
                }
              }
            } else if (e.key === "Escape" || e.key === "Tab") {
              setOpen(false);
            }
          }}
        >
          <span className="av-select__value">{currentLabel}</span>
        </button>
        <ul
          id={listboxId}
          className="av-select__listbox"
          role="listbox"
          aria-labelledby={labelId}
          hidden={!open}
        >
          {options.map((opt, i) => {
            const isSelected = opt.value === currentValue;
            const isActive = open && i === clampedActive;
            return (
              <li
                key={opt.value}
                id={`${id}-opt-${i}`}
                className={`av-select__option${isActive ? " is-active" : ""}`}
                role="option"
                aria-selected={isSelected}
                onClick={() => commitOption(opt.value, i)}
              >
                {opt.label}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
