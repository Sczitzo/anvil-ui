import * as React from "react";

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
      if (
        previousFocus &&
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
