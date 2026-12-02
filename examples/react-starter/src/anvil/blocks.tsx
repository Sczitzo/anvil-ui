import * as React from "react";

/* ============================================================================
 * Internal standalone UI helpers (no cross-file imports so blocks.tsx works
 * cleanly when installed standalone via `anvil add <id> --lang react`).
 * ========================================================================== */

type InlineBadgeVariant = "neutral" | "primary" | "success" | "warning" | "danger";
type InlineButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
type InlineButtonSize = "sm" | "md" | "lg";

function InlineBadge({
  variant = "neutral",
  children,
}: {
  variant?: InlineBadgeVariant;
  children: React.ReactNode;
}) {
  return <span className={`av-badge av-badge--${variant}`}>{children}</span>;
}

function InlineButton({
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  className = "",
  onClick,
  ariaExpanded,
  ariaControls,
  ariaLabel,
  children,
}: {
  variant?: InlineButtonVariant;
  size?: InlineButtonSize;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  ariaExpanded?: boolean;
  ariaControls?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}) {
  const classes = ["av-btn", `av-btn--${variant}`, `av-btn--${size}`, className]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      onClick={onClick}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}

function InlineInputField({
  id,
  label,
  type = "text",
  placeholder = "",
  value,
  error,
  hint,
  labelHidden = false,
  onValueChange,
}: {
  id: string;
  label: string;
  type?: string;
  placeholder?: string;
  value: string;
  error?: string;
  hint?: string;
  labelHidden?: boolean;
  onValueChange: (value: string) => void;
}) {
  const isInvalid = Boolean(error);
  const msgId = `${id}-msg`;
  const hasMsg = Boolean(error || hint);
  return (
    <div className="av-field">
      <label
        className={labelHidden ? "av-label av-sr-only" : "av-label"}
        htmlFor={id}
      >
        {label}
      </label>
      <input
        id={id}
        className="av-input"
        type={type}
        placeholder={placeholder}
        value={value}
        aria-invalid={isInvalid}
        aria-describedby={hasMsg ? msgId : undefined}
        onChange={(e) => onValueChange(e.target.value)}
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

export interface BlockTabItem {
  id: string;
  label: string;
  content: React.ReactNode;
}

function InlineTabs({
  groupLabel,
  items,
  activeIndex,
  onChange,
}: {
  groupLabel: string;
  items: BlockTabItem[];
  activeIndex: number;
  onChange: (index: number) => void;
}) {
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const count = items.length;
  const active = count === 0 ? 0 : Math.min(Math.max(activeIndex, 0), count - 1);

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
              onClick={() => onChange(i)}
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
                  onChange(target);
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

interface InlineSelectOption {
  value: string;
  label: string;
}

function InlineSelect({
  id,
  label,
  options,
  selectedValue,
  onChange,
}: {
  id: string;
  label: string;
  options: InlineSelectOption[];
  selectedValue: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [activeIdx, setActiveIdx] = React.useState(() => {
    const found = options.findIndex((o) => o.value === selectedValue);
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
    options.find((o) => o.value === selectedValue)?.label ?? "Select...";
  const labelId = `${id}-label`;
  const listboxId = `${id}-listbox`;
  const activeDesc = open && count > 0 ? `${id}-opt-${clampedActive}` : undefined;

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
                  onChange(chosen.value);
                  setOpen(false);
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
            const isSelected = opt.value === selectedValue;
            const isActive = open && i === clampedActive;
            return (
              <li
                key={opt.value}
                id={`${id}-opt-${i}`}
                className={`av-select__option${isActive ? " is-active" : ""}`}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setActiveIdx(i);
                  onChange(opt.value);
                  setOpen(false);
                }}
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

/* ============================================================================
 * 1. MarketingHero
 * ========================================================================== */

export interface MarketingHeroProps {
  badge: string;
  headline: string;
  lead: string;
  primaryCta: string;
  secondaryCta: string;
  snippets: BlockTabItem[];
  onPrimary?: () => void;
  onSecondary?: () => void;
  cardTitle?: string;
}

export function MarketingHero({
  badge,
  headline,
  lead,
  primaryCta,
  secondaryCta,
  snippets,
  onPrimary,
  onSecondary,
  cardTitle = "Install or Copy via CLI",
}: MarketingHeroProps) {
  const [tabIdx, setTabIdx] = React.useState(0);

  return (
    <section className="av-hero">
      <div className="av-hero__copy">
        <InlineBadge>{badge}</InlineBadge>
        <h1 className="av-hero__title">{headline}</h1>
        <p className="av-hero__lead">{lead}</p>
        <div className="av-hero__actions">
          <InlineButton variant="primary" size="lg" onClick={onPrimary}>
            {primaryCta}
          </InlineButton>
          <InlineButton variant="outline" size="lg" onClick={onSecondary}>
            {secondaryCta}
          </InlineButton>
        </div>
      </div>
      <article className="av-card av-card--elevated">
        <div className="av-card__header">
          <h3 className="av-card__title">{cardTitle}</h3>
        </div>
        <div className="av-card__body">
          <InlineTabs
            groupLabel="Install snippets"
            items={snippets}
            activeIndex={tabIdx}
            onChange={setTabIdx}
          />
        </div>
      </article>
    </section>
  );
}

/* ============================================================================
 * 2. PricingGrid
 * ========================================================================== */

export interface PricingTierData {
  name: string;
  monthlyPrice: string;
  annualPrice: string;
  summary: string;
  features: string[];
  cta: string;
  featured?: boolean;
}

export interface PricingGridProps {
  tiers: PricingTierData[];
  onSelect: (tierName: string) => void;
}

export function PricingGrid({ tiers, onSelect }: PricingGridProps) {
  const [annual, setAnnual] = React.useState(false);
  const periodLabel = annual ? "/month (billed yearly)" : "/month";

  return (
    <section className="av-pricing">
      <div className="av-pricing-toggle">
        <div className="sr-segmented" role="group" aria-label="Billing period">
          <button
            type="button"
            aria-pressed={!annual}
            onClick={() => setAnnual(false)}
          >
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={annual}
            onClick={() => setAnnual(true)}
          >
            Annual (Save 20%)
          </button>
        </div>
      </div>
      <div className="av-pricing-grid">
        {tiers.map((tier) => {
          const price = annual ? tier.annualPrice : tier.monthlyPrice;
          const cardClass = tier.featured
            ? "av-card av-pricing-card av-pricing-card--featured"
            : "av-card av-pricing-card";
          return (
            <article key={tier.name} className={cardClass}>
              <div className="av-card__header">
                <div className="sr-row" style={{ justifyContent: "space-between" }}>
                  <h3 className="av-card__title">{tier.name}</h3>
                  {tier.featured ? (
                    <InlineBadge variant="primary">Recommended</InlineBadge>
                  ) : null}
                </div>
                <p className="av-card__description">{tier.summary}</p>
              </div>
              <div className="av-card__body">
                <div className="av-pricing-price av-tabular">
                  <span>{price}</span>
                  <span className="av-hint">{periodLabel}</span>
                </div>
                <ul className="av-pricing-list">
                  {tier.features.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
              </div>
              <div className="av-card__footer">
                <InlineButton
                  variant={tier.featured ? "primary" : "outline"}
                  onClick={() => onSelect(tier.name)}
                >
                  {tier.cta}
                </InlineButton>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ============================================================================
 * 3. AuthFlow
 * ========================================================================== */

export interface AuthFlowProps {
  idPrefix?: string;
  onSubmit: (email: string) => void;
}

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

export function AuthFlow({ idPrefix = "rx-auth", onSubmit }: AuthFlowProps) {
  const [tabIdx, setTabIdx] = React.useState(0);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPw, setShowPw] = React.useState(false);
  const [emailError, setEmailError] = React.useState<string | undefined>();
  const [pwError, setPwError] = React.useState<string | undefined>();
  const [magicEmail, setMagicEmail] = React.useState("");
  const [magicError, setMagicError] = React.useState<string | undefined>();

  const pwForm = (
    <form
      className="av-auth-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const em = email.trim();
        const badEmail = !isValidEmail(em);
        const badPw = password.length < 8;
        setEmailError(badEmail ? "Enter a valid work email address." : undefined);
        setPwError(badPw ? "Password must be at least 8 characters." : undefined);
        if (!badEmail && !badPw) {
          onSubmit(em);
        }
      }}
    >
      <InlineInputField
        id={`${idPrefix}-email`}
        label="Work email"
        type="email"
        placeholder="builder@anvil-ui.dev"
        value={email}
        error={emailError}
        onValueChange={setEmail}
      />
      <div className="av-field">
        <label className="av-label" htmlFor={`${idPrefix}-password`}>
          Password
        </label>
        <div className="av-password-row">
          <input
            id={`${idPrefix}-password`}
            className="av-input"
            type={showPw ? "text" : "password"}
            placeholder="Minimum 8 characters"
            value={password}
            aria-invalid={Boolean(pwError)}
            aria-describedby={pwError ? `${idPrefix}-pw-msg` : undefined}
            onChange={(e) => setPassword(e.target.value)}
          />
          <InlineButton variant="outline" onClick={() => setShowPw((s) => !s)}>
            {showPw ? "Hide password" : "Show password"}
          </InlineButton>
        </div>
        {pwError ? (
          <span id={`${idPrefix}-pw-msg`} className="av-error-text">
            {pwError}
          </span>
        ) : null}
      </div>
      <InlineButton type="submit" variant="primary">
        Sign in
      </InlineButton>
    </form>
  );

  const magicForm = (
    <form
      className="av-auth-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const em = magicEmail.trim();
        if (!isValidEmail(em)) {
          setMagicError("Enter a valid email address for the magic link.");
        } else {
          setMagicError(undefined);
          onSubmit(em);
        }
      }}
    >
      <InlineInputField
        id={`${idPrefix}-magic-email`}
        label="Work email"
        type="email"
        placeholder="builder@anvil-ui.dev"
        value={magicEmail}
        error={magicError}
        onValueChange={setMagicEmail}
      />
      <InlineButton type="submit" variant="outline">
        Send Magic Link
      </InlineButton>
    </form>
  );

  return (
    <article className="av-card">
      <div className="av-card__header">
        <h3 className="av-card__title">Sign in to workspace</h3>
        <p className="av-card__description">
          Password and Magic Link sign-in with accessible field validation.
        </p>
      </div>
      <div className="av-card__body">
        <InlineTabs
          groupLabel="Sign in method"
          items={[
            { id: `${idPrefix}-pw`, label: "Password", content: pwForm },
            { id: `${idPrefix}-magic`, label: "Magic Link", content: magicForm },
          ]}
          activeIndex={tabIdx}
          onChange={setTabIdx}
        />
      </div>
    </article>
  );
}

/* ============================================================================
 * 4. SaasDashboardShell
 * ========================================================================== */

export interface PipelineRowData {
  artifact: string;
  target: string;
  status: string;
  variant: InlineBadgeVariant;
  updated: string;
}

export interface SaasDashboardShellProps {
  idPrefix?: string;
  brand: string;
  title: string;
  navItems?: string[];
  kpis: Array<{ label: string; value: string }>;
  rows: PipelineRowData[];
  onAction?: () => void;
}

export function SaasDashboardShell({
  idPrefix = "rx-dash",
  brand,
  title,
  navItems = ["Deployments", "Token Sync", "Workspace Keys"],
  kpis,
  rows,
  onAction,
}: SaasDashboardShellProps) {
  const [activeNav, setActiveNav] = React.useState(0);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const q = query.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    const matchesQ =
      q.length === 0 ||
      r.artifact.toLowerCase().includes(q) ||
      r.target.toLowerCase().includes(q);
    const matchesS =
      statusFilter === "all" ||
      r.status.toLowerCase() === statusFilter.toLowerCase();
    return matchesQ && matchesS;
  });

  return (
    <section className="av-shell">
      <aside className="av-shell__sidebar">
        <div className="av-shell__brand">{brand}</div>
        <nav className="av-shell__nav">
          {navItems.map((navLabel, idx) => (
            <button
              key={navLabel}
              type="button"
              className="av-nav-item"
              aria-current={activeNav === idx ? "page" : undefined}
              onClick={() => setActiveNav(idx)}
            >
              {navLabel}
            </button>
          ))}
        </nav>
      </aside>
      <div className="av-shell__main">
        <div className="av-shell__topbar">
          <h2>{title}</h2>
          <div className="sr-row">
            <InlineInputField
              id={`${idPrefix}-search`}
              label="Filter builds"
              type="search"
              placeholder="Filter artifact or target..."
              value={query}
              onValueChange={setQuery}
            />
            <InlineSelect
              id={`${idPrefix}-status`}
              label="Status"
              options={[
                { value: "all", label: "All" },
                { value: "passing", label: "Passing" },
                { value: "beta", label: "Beta" },
              ]}
              selectedValue={statusFilter}
              onChange={setStatusFilter}
            />
            <InlineButton variant="primary" onClick={onAction}>
              Trigger Check
            </InlineButton>
          </div>
        </div>
        {kpis.length > 0 ? (
          <div className="av-kpi-strip">
            {kpis.map((kpi) => (
              <div key={kpi.label} className="av-kpi-cell">
                <div className="av-kpi-cell__label">{kpi.label}</div>
                <div className="av-kpi-cell__value av-tabular">{kpi.value}</div>
              </div>
            ))}
          </div>
        ) : null}
        {filtered.length === 0 ? (
          <div className="av-empty-state">No matching artifacts.</div>
        ) : (
          <div className="av-table-wrap">
            <table className="av-table">
              <thead>
                <tr>
                  <th>Artifact</th>
                  <th>Target</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={`${row.artifact}-${row.target}`}>
                    <td>{row.artifact}</td>
                    <td>{row.target}</td>
                    <td>
                      <InlineBadge variant={row.variant}>{row.status}</InlineBadge>
                    </td>
                    <td className="av-tabular">{row.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * 5. AiChatWorkbench
 * ========================================================================== */

export interface AiChatWorkbenchProps {
  idPrefix?: string;
  assistantName: string;
  threads: string[];
  userPrompt: string;
  reasoningSummary: string;
  codeSnippet: string;
  badgeLabel?: string;
  onSend: (prompt: string) => void;
}

export function AiChatWorkbench({
  idPrefix = "rx-ai",
  assistantName,
  threads,
  userPrompt,
  reasoningSummary,
  codeSnippet,
  badgeLabel = "React Adapter",
  onSend,
}: AiChatWorkbenchProps) {
  const [activeThread, setActiveThread] = React.useState(0);
  const [draft, setDraft] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(codeSnippet);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="av-ai-chat">
      <aside className="av-ai-chat__threads">
        {threads.map((thread, i) => (
          <button
            key={thread}
            type="button"
            className="av-nav-item"
            aria-current={activeThread === i ? "page" : undefined}
            onClick={() => setActiveThread(i)}
          >
            {thread}
          </button>
        ))}
      </aside>
      <div className="av-ai-chat__main">
        <div className="av-ai-chat__header">
          <strong>{assistantName}</strong>
          <InlineBadge>{badgeLabel}</InlineBadge>
        </div>
        <div className="av-ai-chat__messages">
          <div className="av-msg av-msg--user">{userPrompt}</div>
          <div className="av-msg av-msg--assistant">
            <details className="av-reasoning">
              <summary className="av-reasoning__summary">Reasoning steps</summary>
              <div className="av-reasoning__body">{reasoningSummary}</div>
            </details>
            <div className="av-code-block">
              <div className="av-code-block__bar">
                <span>tsx</span>
                <InlineButton variant="ghost" size="sm" onClick={handleCopy}>
                  {copied ? "Copied" : "Copy"}
                </InlineButton>
              </div>
              <pre>
                <code>{codeSnippet}</code>
              </pre>
            </div>
          </div>
        </div>
        <form
          className="av-ai-chat__composer"
          onSubmit={(e) => {
            e.preventDefault();
            const val = draft.trim();
            if (val.length > 0) {
              onSend(val);
              setDraft("");
            }
          }}
        >
          <InlineInputField
            id={`${idPrefix}-prompt`}
            label="Ask Anvil Agent"
            placeholder="Ask about tokens or components..."
            value={draft}
            onValueChange={setDraft}
          />
          <InlineButton type="submit" variant="primary">
            Send
          </InlineButton>
        </form>
      </div>
    </section>
  );
}

/* ============================================================================
 * 6. CommandPalette
 * ========================================================================== */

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
  onClose: () => void;
  onRun: (commandId: string) => void;
}

export function CommandPalette({
  id,
  open,
  items,
  onClose,
  onRun,
}: CommandPaletteProps) {
  const [query, setQuery] = React.useState("");
  const [activeIdx, setActiveIdx] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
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

  const closeAndReset = () => {
    setQuery("");
    setActiveIdx(0);
    onClose();
  };

  return (
    <div
      className="av-dialog-backdrop"
      onClick={closeAndReset}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          closeAndReset();
        }
      }}
    >
      <div
        id={id}
        className="av-dialog av-cmdk"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="av-field">
          <label className="av-sr-only" htmlFor={`${id}-query`}>
            Search commands
          </label>
          <input
            ref={inputRef}
            id={`${id}-query`}
            className="av-input"
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={activeDesc}
            placeholder="Type a command or theme..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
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
        </div>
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
                  <InlineBadge>{item.shortcut}</InlineBadge>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. BentoGrid
 * ========================================================================== */

export interface BentoTileData {
  title: string;
  badge: string;
  summary: string;
  wide?: boolean;
}

export interface BentoGridProps {
  tiles: BentoTileData[];
}

export function BentoGrid({ tiles }: BentoGridProps) {
  return (
    <section className="av-bento">
      {tiles.map((tile) => (
        <article
          key={tile.title}
          className={`av-card av-bento__tile${
            tile.wide ? " av-bento__tile--wide" : ""
          }`}
        >
          <div className="av-card__header">
            <div className="sr-row" style={{ justifyContent: "space-between" }}>
              <h3 className="av-card__title">{tile.title}</h3>
              <InlineBadge>{tile.badge}</InlineBadge>
            </div>
          </div>
          <div className="av-card__body">
            <p>{tile.summary}</p>
          </div>
        </article>
      ))}
    </section>
  );
}

/* ============================================================================
 * 8. DataTable
 * ========================================================================== */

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
          <InlineInputField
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
          <span className="av-hint av-tabular">{totalMatches} results</span>
          <div className="av-table-pagesize">
            <InlineSelect
              id={`${idPrefix}-page-size`}
              label="Rows per page"
              options={[
                { value: "5", label: "5 / page" },
                { value: "10", label: "10 / page" },
              ]}
              selectedValue={String(pageSize)}
              onChange={(v) => {
                setPageSize(v === "10" ? 10 : 5);
                setPage(0);
              }}
            />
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
          <InlineButton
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
          </InlineButton>
          <InlineButton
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
          </InlineButton>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 9. MultiStepForm (v0.4.0 — .av-stepper*)
 * ========================================================================== */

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
        placeholder: "Initial v0.4.0 setup",
      },
    ],
  },
];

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

  const totalSteps = Math.max(steps.length, 1);
  const currentStep = steps[Math.min(stepIdx, totalSteps - 1)];
  const progressPct = submitted
    ? 100
    : Math.round(((stepIdx + 1) / totalSteps) * 100);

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

  return (
    <section className="av-card av-stepper" aria-label={title}>
      <div className="av-card__header">
        <div className="sr-row" style={{ justifyContent: "space-between" }}>
          <h3 className="av-card__title">{title}</h3>
          <span className="av-hint av-tabular">
            {submitted
              ? "Completed"
              : `Step ${stepIdx + 1} of ${totalSteps}`}
          </span>
        </div>
        <div
          className="av-stepper__progress"
          role="progressbar"
          aria-label="Form progress"
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-valuenow={submitted ? totalSteps : stepIdx + 1}
        >
          <div
            className="av-stepper__progress-bar"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <ol className="av-stepper__steps">
          {steps.map((step, idx) => {
            const isActive = !submitted && idx === stepIdx;
            const isComplete = submitted || idx < stepIdx;
            return (
              <li
                key={step.id}
                className={`av-stepper__step${isActive ? " is-active" : ""}${
                  isComplete ? " is-complete" : ""
                }`}
                aria-current={isActive ? "step" : undefined}
              >
                <span className="av-stepper__index av-tabular">{idx + 1}</span>
                <span>{step.title}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="av-card__body">
        {submitted ? (
          <div className="av-stepper__panel" role="status" aria-live="polite">
            <div className="sr-row" style={{ justifyContent: "space-between" }}>
              <strong>Setup submitted</strong>
              <InlineBadge variant="success">Ready</InlineBadge>
            </div>
            <p className="av-hint">
              Configured {values.workspaceName || "workspace"} with theme{" "}
              {values.defaultTheme || "forge"}.
            </p>
            <div className="av-stepper__actions">
              <InlineButton variant="outline" onClick={handleReset}>
                Start over
              </InlineButton>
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
              if (stepIdx + 1 < totalSteps) {
                setStepIdx((prev) => prev + 1);
              } else {
                setSubmitted(true);
                onSubmit?.(values);
              }
            }}
          >
            {currentStep.description ? (
              <p className="av-hint">{currentStep.description}</p>
            ) : null}
            {Object.keys(errors).length > 0 ? (
              <div className="av-stepper__error" role="alert">
                Please fix the highlighted field(s) before continuing.
              </div>
            ) : null}
            {currentStep.fields.map((field) => (
              <InlineInputField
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
              <InlineButton
                variant="outline"
                disabled={stepIdx === 0}
                onClick={() => {
                  setErrors({});
                  setStepIdx((prev) => Math.max(0, prev - 1));
                }}
              >
                Back
              </InlineButton>
              <InlineButton type="submit" variant="primary">
                {stepIdx + 1 < totalSteps ? "Next" : "Complete"}
              </InlineButton>
            </div>
          </form>
        ) : null}
      </div>
    </section>
  );
}

/* ============================================================================
 * 10. DatePicker (v0.4.0 — .av-datepicker*)
 * ========================================================================== */

export interface DatePickerProps {
  id?: string;
  label?: string;
  value?: string;
  defaultValue?: string;
  minDate?: string;
  maxDate?: string;
  onChange?: (isoDate: string) => void;
}

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function parseIsoDate(iso: string | undefined): { year: number; month: number; day: number } | null {
  if (!iso) {
    return null;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) {
    return null;
  }
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const d = new Date(Date.UTC(year, month, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function toIsoDate(year: number, monthZeroBased: number, day: number): string {
  const m = String(monthZeroBased + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function DatePicker({
  id = "rx-datepicker",
  label = "Target release date",
  value,
  defaultValue = "2026-12-15",
  minDate,
  maxDate,
  onChange,
}: DatePickerProps) {
  const [internalDate, setInternalDate] = React.useState(defaultValue);
  const selectedIso = value !== undefined ? value : internalDate;
  const parsed = parseIsoDate(selectedIso) ?? { year: 2026, month: 11, day: 15 };

  const [viewYear, setViewYear] = React.useState(parsed.year);
  const [viewMonth, setViewMonth] = React.useState(parsed.month);
  const dayRefs = React.useRef<Record<number, HTMLButtonElement | null>>({});

  const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(next.getUTCFullYear());
    setViewMonth(next.getUTCMonth());
  };

  const selectDay = (day: number) => {
    const iso = toIsoDate(viewYear, viewMonth, day);
    if (value === undefined) {
      setInternalDate(iso);
    }
    onChange?.(iso);
  };

  const isDisabledDay = (iso: string): boolean => {
    if (minDate && iso < minDate) {
      return true;
    }
    if (maxDate && iso > maxDate) {
      return true;
    }
    return false;
  };

  const focusDay = (targetDay: number) => {
    if (targetDay >= 1 && targetDay <= daysInMonth) {
      dayRefs.current[targetDay]?.focus();
    }
  };

  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <section id={id} className="av-card av-datepicker" aria-label={label}>
      <div className="av-datepicker__header">
        <div>
          <h3 className="av-card__title">{label}</h3>
          <div
            className="av-datepicker__readout av-hint av-tabular"
            role="status"
            aria-live="polite"
          >
            Selected: {selectedIso}
          </div>
        </div>
        <div className="av-datepicker__nav">
          <InlineButton
            variant="outline"
            size="sm"
            ariaLabel="Previous month"
            onClick={() => shiftMonth(-1)}
          >
            Prev
          </InlineButton>
          <span className="av-datepicker__month av-tabular" aria-live="polite">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </span>
          <InlineButton
            variant="outline"
            size="sm"
            ariaLabel="Next month"
            onClick={() => shiftMonth(1)}
          >
            Next
          </InlineButton>
        </div>
      </div>

      <div className="av-datepicker__grid" role="grid" aria-label={`${MONTH_NAMES[viewMonth]} ${viewYear}`}>
        {WEEKDAY_LABELS.map((wd) => (
          <div
            key={wd}
            className="av-datepicker__weekday"
            role="columnheader"
            aria-label={wd}
          >
            {wd}
          </div>
        ))}
        {cells.map((day, idx) => {
          if (day === null) {
            return <span key={`pad-${idx}`} className="av-datepicker__pad" aria-hidden="true" />;
          }
          const iso = toIsoDate(viewYear, viewMonth, day);
          const isSelected = iso === selectedIso;
          const disabled = isDisabledDay(iso);
          return (
            <button
              key={iso}
              ref={(el) => {
                dayRefs.current[day] = el;
              }}
              type="button"
              className={`av-datepicker__day av-tabular${
                isSelected ? " is-selected" : ""
              }`}
              aria-label={iso}
              aria-selected={isSelected}
              disabled={disabled}
              onClick={() => selectDay(day)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  focusDay(day + 1);
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  focusDay(day - 1);
                } else if (e.key === "ArrowDown") {
                  e.preventDefault();
                  focusDay(day + 7);
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  focusDay(day - 7);
                } else if (e.key === "Home") {
                  e.preventDefault();
                  focusDay(1);
                } else if (e.key === "End") {
                  e.preventDefault();
                  focusDay(daysInMonth);
                }
              }}
            >
              {day}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ============================================================================
 * 11. FileDropzone (v0.4.0 — .av-dropzone*)
 * ========================================================================== */

export interface QueuedFileItem {
  id: string;
  name: string;
  sizeBytes: number;
}

export interface FileDropzoneProps {
  id?: string;
  label?: string;
  acceptedExtensions?: string[];
  maxBytes?: number;
  initialFiles?: QueuedFileItem[];
  onFilesChange?: (files: QueuedFileItem[]) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileDropzone({
  id = "rx-dropzone",
  label = "Upload theme or asset bundle",
  acceptedExtensions = [".json", ".css", ".wgsl", ".tsx"],
  maxBytes = 512 * 1024,
  initialFiles = [
    { id: "sample-1", name: "themes.json", sizeBytes: 4280 },
  ],
  onFilesChange,
}: FileDropzoneProps) {
  const [files, setFiles] = React.useState<QueuedFileItem[]>(initialFiles);
  const [dragActive, setDragActive] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const normalizedExts = acceptedExtensions.map((ext) =>
    ext.startsWith(".") ? ext.toLowerCase() : `.${ext.toLowerCase()}`
  );

  const addCandidates = (incoming: Array<{ name: string; sizeBytes: number }>) => {
    const rejected: string[] = [];
    const accepted: QueuedFileItem[] = [];

    for (const candidate of incoming) {
      const lower = candidate.name.toLowerCase();
      const validExt =
        normalizedExts.length === 0 ||
        normalizedExts.some((ext) => lower.endsWith(ext));

      if (!validExt) {
        rejected.push(
          `${candidate.name} (unsupported type; expected ${normalizedExts.join(", ")})`
        );
        continue;
      }
      if (candidate.sizeBytes > maxBytes) {
        rejected.push(
          `${candidate.name} (${formatBytes(candidate.sizeBytes)} exceeds ${formatBytes(maxBytes)})`
        );
        continue;
      }
      accepted.push({
        id: `${candidate.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: candidate.name,
        sizeBytes: candidate.sizeBytes,
      });
    }

    setError(rejected.length > 0 ? rejected.join("; ") : null);

    if (accepted.length > 0) {
      setFiles((prev) => {
        const next = [...prev, ...accepted];
        onFilesChange?.(next);
        return next;
      });
    }
  };

  const removeFile = (fileId: string) => {
    setFiles((prev) => {
      const next = prev.filter((f) => f.id !== fileId);
      onFilesChange?.(next);
      return next;
    });
  };

  return (
    <section id={id} className="av-card av-dropzone" aria-label={label}>
      <div className="av-card__header">
        <div className="sr-row" style={{ justifyContent: "space-between" }}>
          <h3 className="av-card__title">{label}</h3>
          <span className="av-hint av-tabular">
            Max {formatBytes(maxBytes)}
          </span>
        </div>
        <p className="av-card__description">
          Accepted formats: {normalizedExts.join(", ")}
        </p>
      </div>
      <div className="av-card__body">
        <div
          className={`av-dropzone__area${dragActive ? " is-dragover" : ""}`}
          onDragEnter={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragActive(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const dropped = Array.from(e.dataTransfer.files).map((f) => ({
              name: f.name,
              sizeBytes: f.size,
            }));
            if (dropped.length > 0) {
              addCandidates(dropped);
            }
          }}
        >
          <input
            ref={inputRef}
            id={`${id}-input`}
            type="file"
            className="av-sr-only"
            multiple
            accept={normalizedExts.join(",")}
            onChange={(e) => {
              const chosen = Array.from(e.target.files ?? []).map((f) => ({
                name: f.name,
                sizeBytes: f.size,
              }));
              if (chosen.length > 0) {
                addCandidates(chosen);
              }
              e.target.value = "";
            }}
          />
          <p className="av-hint">
            Drag and drop files here, browse from disk, or test with sample presets.
          </p>
          <div className="av-dropzone__presets sr-row">
            <InlineButton
              variant="primary"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              Browse files
            </InlineButton>
            <InlineButton
              variant="outline"
              size="sm"
              onClick={() =>
                addCandidates([{ name: "forge-aurora.wgsl", sizeBytes: 1840 }])
              }
            >
              Add sample .wgsl
            </InlineButton>
            <InlineButton
              variant="outline"
              size="sm"
              onClick={() =>
                addCandidates([{ name: "oversized.exe", sizeBytes: maxBytes + 1024 }])
              }
            >
              Test invalid file
            </InlineButton>
          </div>
        </div>

        {error ? (
          <div className="av-dropzone__error av-error-text" role="alert">
            {error}
          </div>
        ) : null}

        {files.length === 0 ? (
          <div className="av-empty-state">No files queued.</div>
        ) : (
          <ul className="av-dropzone__list" aria-label="Queued files">
            {files.map((file) => (
              <li key={file.id} className="av-dropzone__item">
                <div className="av-dropzone__meta">
                  <span>{file.name}</span>
                  <span className="av-hint av-tabular">
                    {formatBytes(file.sizeBytes)}
                  </span>
                </div>
                <div className="sr-row">
                  <InlineBadge variant="success">Ready</InlineBadge>
                  <InlineButton
                    variant="ghost"
                    size="sm"
                    ariaLabel={`Remove ${file.name}`}
                    onClick={() => removeFile(file.id)}
                  >
                    Remove
                  </InlineButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * 12. CollapsibleSidebar (v0.4.0 — .av-sidebar*)
 * ========================================================================== */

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
        <InlineButton
          variant="outline"
          size="sm"
          className="av-sidebar__toggle"
          ariaExpanded={!collapsed}
          ariaControls={navId}
          ariaLabel={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setCollapsed((prev) => !prev)}
        >
          {collapsed ? "Expand" : "Collapse"}
        </InlineButton>
      </div>
      <nav id={navId} className="av-sidebar__nav">
        {items.map((item) => {
          const isCurrent = item.id === activeId;
          const shortTag = item.shortIcon ?? item.label.slice(0, 2).toUpperCase();
          return (
            <button
              key={item.id}
              type="button"
              className={`av-sidebar__item${isCurrent ? " is-active" : ""}`}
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
                  {item.badge ? <InlineBadge>{item.badge}</InlineBadge> : null}
                </>
              ) : null}
            </button>
          );
        })}
      </nav>
      {!collapsed && activeItem ? (
        <div className="av-sidebar__footer av-hint" role="status" aria-live="polite">
          Active route: {activeItem.label}
        </div>
      ) : null}
    </aside>
  );
}
