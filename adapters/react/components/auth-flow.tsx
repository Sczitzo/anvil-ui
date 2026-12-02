import * as React from "react";
import { Button } from "./button";
import { Card } from "./card";
import { InputField } from "./input";
import { Tabs } from "./tabs";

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
      <InputField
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
          <Button variant="outline" onClick={() => setShowPw((s) => !s)}>
            {showPw ? "Hide password" : "Show password"}
          </Button>
        </div>
        {pwError ? (
          <span id={`${idPrefix}-pw-msg`} className="av-error-text">
            {pwError}
          </span>
        ) : null}
      </div>
      <Button type="submit" variant="primary">
        Sign in
      </Button>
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
      <InputField
        id={`${idPrefix}-magic-email`}
        label="Work email"
        type="email"
        placeholder="builder@anvil-ui.dev"
        value={magicEmail}
        error={magicError}
        onValueChange={setMagicEmail}
      />
      <Button type="submit" variant="outline">
        Send Magic Link
      </Button>
    </form>
  );

  return (
    <Card
      title="Sign in to workspace"
      description="Password and Magic Link sign-in with accessible field validation."
      className="av-auth-wrap"
    >
      <Tabs
        groupLabel="Sign in method"
        items={[
          { id: `${idPrefix}-pw`, label: "Password", content: pwForm },
          { id: `${idPrefix}-magic`, label: "Magic Link", content: magicForm },
        ]}
        activeIndex={tabIdx}
        onChange={setTabIdx}
      />
    </Card>
  );
}
