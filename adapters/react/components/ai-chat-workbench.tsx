import * as React from "react";
import { Badge } from "./badge";
import { Button } from "./button";
import { InputField } from "./input";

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
  const copyTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const markCopied = () => {
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopied(false);
    }, 1500);
  };

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        void navigator.clipboard
          .writeText(codeSnippet)
          .then(markCopied)
          .catch(() => {
            setCopied(false);
          });
      } catch {
        setCopied(false);
      }
    }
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
          <Badge>{badgeLabel}</Badge>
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
                <Button variant="ghost" size="sm" onClick={handleCopy}>
                  {copied ? "Copied" : "Copy"}
                </Button>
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
          <InputField
            id={`${idPrefix}-prompt`}
            label="Ask Anvil Agent"
            placeholder="Ask about tokens or components..."
            value={draft}
            onValueChange={setDraft}
          />
          <Button type="submit" variant="primary">
            Send
          </Button>
        </form>
      </div>
    </section>
  );
}
