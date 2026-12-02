import * as React from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  loading = false,
  className = "",
  children,
  ...rest
}: ButtonProps) {
  const classes = ["av-btn", `av-btn--${variant}`, `av-btn--${size}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading}
      {...rest}
    >
      {loading ? <span className="av-spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export type BadgeVariant = "neutral" | "primary" | "success" | "warning" | "danger";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  variant = "neutral",
  className = "",
  children,
  ...rest
}: BadgeProps) {
  const classes = ["av-badge", `av-badge--${variant}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes} {...rest}>
      {children}
    </span>
  );
}

export interface InputFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  labelHidden?: boolean;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onValueChange?: (value: string) => void;
}

export function InputField({
  id,
  label,
  type = "text",
  placeholder = "",
  value,
  hint,
  error,
  disabled = false,
  labelHidden = false,
  className = "",
  onChange,
  onValueChange,
  ...rest
}: InputFieldProps) {
  const isInvalid = Boolean(error);
  const msgId = `${id}-msg`;
  const hasMsg = Boolean(error || hint);
  const inputClasses = ["av-input", className].filter(Boolean).join(" ");
  const labelClasses = labelHidden ? "av-label av-sr-only" : "av-label";

  return (
    <div className="av-field">
      <label className={labelClasses} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className={inputClasses}
        type={type}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        aria-invalid={isInvalid}
        aria-describedby={hasMsg ? msgId : undefined}
        onChange={(e) => {
          onChange?.(e);
          onValueChange?.(e.target.value);
        }}
        {...rest}
      />
      {error ? (
        <span id={msgId} className="av-error-text">
          {error}
        </span>
      ) : hint ? (
        <span id={msgId} className="av-hint">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

export interface CardProps {
  title: string;
  description?: string;
  elevated?: boolean;
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function Card({
  title,
  description,
  elevated = false,
  footer,
  className = "",
  children,
}: CardProps) {
  const classes = ["av-card", elevated ? "av-card--elevated" : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <article className={classes}>
      <div className="av-card__header">
        <h3 className="av-card__title">{title}</h3>
        {description ? <p className="av-card__description">{description}</p> : null}
      </div>
      <div className="av-card__body">{children}</div>
      {footer ? <div className="av-card__footer">{footer}</div> : null}
    </article>
  );
}

export interface DialogProps {
  id: string;
  title: string;
  description: string;
  open: boolean;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Dialog({
  id,
  title,
  description,
  open,
  onClose,
  footer,
  children,
}: DialogProps) {
  const dialogRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const previousFocus = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    return () => {
      previousFocus?.focus?.();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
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
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="av-dialog-backdrop"
      onClick={onClose}
      onKeyDown={handleKeyDown}
    >
      <div
        id={id}
        ref={dialogRef}
        className="av-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-desc`}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="av-dialog__header">
          <div>
            <h2 id={`${id}-title`} className="av-dialog__title">
              {title}
            </h2>
            <p id={`${id}-desc`} className="av-dialog__description">
              {description}
            </p>
          </div>
          <button
            type="button"
            className="av-btn av-btn--ghost av-btn--sm"
            aria-label="Close dialog"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        {children}
        {footer ? <div className="av-dialog__footer">{footer}</div> : null}
      </div>
    </div>
  );
}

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

export interface SelectOptionData {
  value: string;
  label: string;
}

export interface SelectProps {
  id: string;
  label: string;
  options: SelectOptionData[];
  selectedValue?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}

export function Select({
  id,
  label,
  options,
  selectedValue,
  defaultValue,
  onChange,
}: SelectProps) {
  const [internalValue, setInternalValue] = React.useState(
    defaultValue ?? options[0]?.value ?? ""
  );
  const currentValue = selectedValue !== undefined ? selectedValue : internalValue;
  const [open, setOpen] = React.useState(false);
  const [activeIdx, setActiveIdx] = React.useState(() => {
    const found = options.findIndex((o) => o.value === currentValue);
    return found >= 0 ? found : 0;
  });
  const containerRef = React.useRef<HTMLDivElement | null>(null);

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

  const commitOption = (value: string, idx: number) => {
    setActiveIdx(idx);
    if (selectedValue === undefined) {
      setInternalValue(value);
    }
    onChange?.(value);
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

export type ToastVariant = "info" | "success" | "warning" | "danger";

export interface ToastProps {
  title: string;
  message: string;
  variant?: ToastVariant;
  onDismiss: () => void;
}

export function Toast({
  title,
  message,
  variant = "info",
  onDismiss,
}: ToastProps) {
  return (
    <div
      className={`av-toast av-toast--${variant}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          onDismiss();
        }
      }}
    >
      <span className="av-toast__dot" aria-hidden="true" />
      <div className="av-toast__body">
        <div className="av-toast__title">{title}</div>
        <div className="av-toast__message">{message}</div>
      </div>
      <button
        type="button"
        className="av-btn av-btn--ghost av-btn--sm"
        aria-label="Dismiss notification"
        onClick={onDismiss}
      >
        Close
      </button>
    </div>
  );
}
