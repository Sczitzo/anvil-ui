import * as React from "react";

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
  const variantClass = variant === "info" ? "" : ` av-toast--${variant}`;

  return (
    <div
      className={`av-toast${variantClass}`}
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
