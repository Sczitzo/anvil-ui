import * as React from "react";

export interface InputFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  labelHidden?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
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
  inputRef,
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
        ref={inputRef}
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
        <span id={msgId} className="av-error-text" aria-live="polite">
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
