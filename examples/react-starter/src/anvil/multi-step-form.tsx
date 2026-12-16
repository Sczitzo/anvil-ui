import * as React from "react";
import { Button } from "./button";
import { InputField } from "./input";

export interface MultiStepFieldData {
  name: string;
  label: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
}

export interface MultiStepConfig {
  id: string;
  title: string;
  description?: string;
  fields: MultiStepFieldData[];
}

export interface MultiStepFormProps {
  idPrefix?: string;
  title?: string;
  steps?: MultiStepConfig[];
  onSubmit?: (values: Record<string, string>) => void;
}

const DEFAULT_MULTI_STEPS: MultiStepConfig[] = [
  {
    id: "workspace",
    title: "Workspace",
    description: "Name your project and pick an owner contact.",
    fields: [
      {
        name: "workspaceName",
        label: "Workspace name",
        placeholder: "Acme Forge",
        required: true,
      },
      {
        name: "ownerEmail",
        label: "Owner email",
        type: "email",
        placeholder: "team@anvil-ui.dev",
        required: true,
      },
    ],
  },
  {
    id: "theme",
    title: "Theme & Region",
    description: "Select a default design theme and deployment region.",
    fields: [
      {
        name: "defaultTheme",
        label: "Default theme",
        placeholder: "forge / vellum / obsidian",
        defaultValue: "forge",
        required: true,
      },
      {
        name: "region",
        label: "Primary region",
        placeholder: "us-west-2",
        defaultValue: "us-west-2",
      },
    ],
  },
  {
    id: "confirm",
    title: "Review & Launch",
    description: "Add an optional release note before provisioning.",
    fields: [
      {
        name: "releaseNote",
        label: "Release note",
        placeholder: "Initial v0.6.0 setup",
      },
    ],
  },
];

function isValidEmail(raw: string): boolean {
  const s = raw.trim();
  if (!s || /\s/.test(s)) {
    return false;
  }
  const parts = s.split("@");
  if (parts.length !== 2) {
    return false;
  }
  const [local, domain] = parts;
  return (
    local.length > 0 &&
    domain.includes(".") &&
    !domain.startsWith(".") &&
    !domain.endsWith(".")
  );
}

function buildInitialValues(steps: MultiStepConfig[]): Record<string, string> {
  const init: Record<string, string> = {};
  for (const step of steps) {
    for (const field of step.fields) {
      init[field.name] = field.defaultValue ?? "";
    }
  }
  return init;
}

export function MultiStepForm({
  idPrefix = "rx-stepper",
  title = "Workspace Onboarding",
  steps = DEFAULT_MULTI_STEPS,
  onSubmit,
}: MultiStepFormProps) {
  const [stepIdx, setStepIdx] = React.useState(0);
  const [values, setValues] = React.useState<Record<string, string>>(() =>
    buildInitialValues(steps)
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitted, setSubmitted] = React.useState(false);

  const hasSteps = steps.length > 0;
  const totalSteps = steps.length;
  const clampedStepIdx = hasSteps ? Math.min(stepIdx, totalSteps - 1) : 0;
  const currentStep = hasSteps ? steps[clampedStepIdx] : undefined;
  const progressPct = !hasSteps
    ? 0
    : submitted
      ? 100
      : Math.round(((clampedStepIdx + 1) / totalSteps) * 100);

  const validateCurrentStep = (): boolean => {
    if (!currentStep) {
      return true;
    }
    const nextErrors: Record<string, string> = {};
    for (const field of currentStep.fields) {
      const val = (values[field.name] ?? "").trim();
      if (field.required && val.length === 0) {
        nextErrors[field.name] = `${field.label} is required.`;
      } else if (
        field.type === "email" &&
        val.length > 0 &&
        !isValidEmail(val)
      ) {
        nextErrors[field.name] = "Enter a valid email address.";
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleReset = () => {
    setStepIdx(0);
    setValues(buildInitialValues(steps));
    setErrors({});
    setSubmitted(false);
  };

  const allFields = steps.flatMap((step) => step.fields);

  return (
    <section className="av-card av-stepper" aria-label={title}>
      <div className="av-stepper__header">
        <div>
          <h3 className="av-card__title">{title}</h3>
          <span className="av-hint av-tabular">
            {!hasSteps
              ? "0 steps configured"
              : submitted
                ? "Completed"
                : `Step ${clampedStepIdx + 1} of ${totalSteps}`}
          </span>
        </div>
        <span className="av-badge av-badge--neutral av-tabular">
          {progressPct}%
        </span>
      </div>

      <div
        className="av-stepper__progress"
        role="progressbar"
        aria-label="Form progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPct}
      >
        <div
          className="av-stepper__progress-fill"
          style={{ transform: `scaleX(${progressPct / 100})` }}
        />
      </div>

      {hasSteps ? (
        <ol className="av-stepper__steps">
          {steps.map((step, idx) => {
            const isActive = !submitted && idx === clampedStepIdx;
            const isDone = submitted || idx < clampedStepIdx;
            const stepCls = [
              "av-stepper__step",
              isActive ? "av-stepper__step--active" : "",
              isDone ? "av-stepper__step--done" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <li
                key={step.id}
                className={stepCls}
                aria-current={isActive ? "step" : undefined}
              >
                <span className="av-stepper__marker av-tabular" aria-hidden="true">
                  {isDone ? "✓" : idx + 1}
                </span>
                <span className="av-stepper__step-title">{step.title}</span>
              </li>
            );
          })}
        </ol>
      ) : null}

      {!hasSteps ? (
        <div className="av-stepper__panel">
          <p className="av-stepper__panel-title">0 steps configured</p>
          <p className="av-hint">No workflow steps have been provided.</p>
        </div>
      ) : submitted ? (
        <div className="av-stepper__panel" role="status" aria-live="polite">
          <div className="av-row av-row--between">
            <p className="av-stepper__panel-title">Setup submitted</p>
            <span className="av-badge av-badge--success">Ready</span>
          </div>
          {allFields.length > 0 ? (
            <div className="av-stack">
              {allFields.map((field) => {
                const rawVal = (values[field.name] ?? "").trim();
                return (
                  <div key={field.name} className="av-row av-row--between">
                    <span className="av-hint">{field.label}</span>
                    <span className="av-tabular">{rawVal || "—"}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="av-hint">All {totalSteps} steps completed.</p>
          )}
          <div className="av-stepper__actions">
            <Button variant="outline" onClick={handleReset}>
              Start over
            </Button>
          </div>
        </div>
      ) : currentStep ? (
        <form
          className="av-stepper__panel"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!validateCurrentStep()) {
              return;
            }
            if (clampedStepIdx + 1 < totalSteps) {
              setStepIdx(clampedStepIdx + 1);
            } else {
              setSubmitted(true);
              onSubmit?.(values);
            }
          }}
        >
          <p className="av-stepper__panel-title">{currentStep.title}</p>
          {currentStep.description ? (
            <p className="av-hint">{currentStep.description}</p>
          ) : null}
          {Object.keys(errors).length > 0 ? (
            <div className="av-stepper__error" role="alert">
              <span className="av-badge av-badge--danger">Error</span>
              <span>Please fix the highlighted field(s) before continuing.</span>
            </div>
          ) : null}
          {currentStep.fields.map((field) => (
            <InputField
              key={field.name}
              id={`${idPrefix}-${currentStep.id}-${field.name}`}
              label={field.required ? `${field.label} *` : field.label}
              type={field.type ?? "text"}
              placeholder={field.placeholder}
              value={values[field.name] ?? ""}
              error={errors[field.name]}
              onValueChange={(next) => {
                setValues((prev) => ({ ...prev, [field.name]: next }));
                if (errors[field.name]) {
                  setErrors((prev) => {
                    const copy = { ...prev };
                    delete copy[field.name];
                    return copy;
                  });
                }
              }}
            />
          ))}
          <div className="av-stepper__actions">
            <Button
              variant="outline"
              disabled={clampedStepIdx === 0}
              onClick={() => {
                setErrors({});
                setStepIdx(Math.max(0, clampedStepIdx - 1));
              }}
            >
              Back
            </Button>
            <Button type="submit" variant="primary">
              {clampedStepIdx + 1 < totalSteps ? "Next" : "Complete"}
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
