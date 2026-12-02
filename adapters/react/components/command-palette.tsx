import * as React from "react";
import { Badge } from "./badge";
import { InputField } from "./input";

export interface CommandItemData {
  id: string;
  label: string;
  group: string;
  shortcut: string;
}

export interface CommandPaletteProps {
  id: string;
  open: boolean;
  items: CommandItemData[];
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
  onRun: (commandId: string) => void;
  enableShortcut?: boolean;
}

export function CommandPalette({
  id,
  open,
  items,
  onClose,
  onOpenChange,
  onRun,
  enableShortcut = true,
}: CommandPaletteProps) {
  const [query, setQuery] = React.useState("");
  const [activeIdx, setActiveIdx] = React.useState(0);
  const dialogRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const closeAndReset = React.useCallback(() => {
    setQuery("");
    setActiveIdx(0);
    onOpenChange?.(false);
    onClose?.();
  }, [onClose, onOpenChange]);

  React.useEffect(() => {
    if (!enableShortcut) {
      return;
    }
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) {
          closeAndReset();
        } else {
          onOpenChange?.(true);
        }
      }
    };
    document.addEventListener("keydown", handleGlobalKey);
    return () => document.removeEventListener("keydown", handleGlobalKey);
  }, [enableShortcut, open, closeAndReset, onOpenChange]);

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const previousFocus = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();

    return () => {
      if (
        previousFocus &&
        previousFocus !== inputRef.current &&
        previousFocus !== dialogRef.current &&
        previousFocus.isConnected !== false
      ) {
        previousFocus.focus?.();
      }
    };
  }, [open]);

  if (!open) {
    return null;
  }

  const q = query.toLowerCase();
  const filtered = items.filter(
    (it) =>
      q.length === 0 ||
      it.label.toLowerCase().includes(q) ||
      it.group.toLowerCase().includes(q)
  );
  const count = filtered.length;
  const active = count === 0 ? 0 : Math.min(activeIdx, count - 1);
  const activeDesc = count > 0 ? `${id}-opt-${active}` : undefined;

  const handleBackdropKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      closeAndReset();
      return;
    }
    if (e.key === "Tab" && dialogRef.current) {
      const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) {
        e.preventDefault();
        dialogRef.current.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const activeEl = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (
          activeEl === first ||
          activeEl === dialogRef.current ||
          !dialogRef.current.contains(activeEl)
        ) {
          e.preventDefault();
          last.focus();
        }
      } else if (
        activeEl === last ||
        !dialogRef.current.contains(activeEl)
      ) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="av-dialog-backdrop"
      onClick={closeAndReset}
      onKeyDown={handleBackdropKeyDown}
    >
      <div
        id={id}
        ref={dialogRef}
        className="av-dialog av-cmdk"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <InputField
          inputRef={inputRef}
          id={`${id}-query`}
          label="Search commands"
          labelHidden
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={true}
          aria-controls={`${id}-list`}
          aria-activedescendant={activeDesc}
          placeholder="Type a command or theme..."
          value={query}
          onValueChange={(next) => {
            setQuery(next);
            setActiveIdx(0);
          }}
          onKeyDown={(e) => {
            if (count === 0) {
              return;
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIdx((active + 1) % count);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIdx((active + count - 1) % count);
            } else if (e.key === "Home") {
              e.preventDefault();
              setActiveIdx(0);
            } else if (e.key === "End") {
              e.preventDefault();
              setActiveIdx(count - 1);
            } else if (e.key === "Enter") {
              e.preventDefault();
              const chosen = filtered[active];
              if (chosen) {
                onRun(chosen.id);
                closeAndReset();
              }
            }
          }}
        />
        {filtered.length === 0 ? (
          <div className="av-empty-state">No matching commands.</div>
        ) : (
          <ul
            id={`${id}-list`}
            className="av-cmdk__list"
            role="listbox"
            aria-label="Available commands"
          >
            {filtered.map((item, i) => {
              const isSelected = i === active;
              return (
                <li
                  key={item.id}
                  id={`${id}-opt-${i}`}
                  className={`av-cmdk__item${isSelected ? " is-active" : ""}`}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onRun(item.id);
                    closeAndReset();
                  }}
                >
                  <span>
                    {item.label} <span className="av-hint">({item.group})</span>
                  </span>
                  <Badge>{item.shortcut}</Badge>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
