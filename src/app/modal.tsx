import { useEffect, useRef, useId, useState, type ReactNode } from "react";
import { X, Radio } from "lucide-react";
export function Modal({
  title,
  children,
  close,
  locked = false,
  sheet = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  locked?: boolean;
  sheet?: boolean;
}) {
  const el = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const node = el.current!,
      previous = document.activeElement as HTMLElement | null;
    node.showModal();
    return () => {
      node.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={el}
      className={sheet ? "sheet" : ""}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) close();
      }}
    >
      <div className="bar">
        <h2 id={id}>{title}</h2>
        <button
          className="icon"
          aria-label="Close"
          disabled={locked}
          onClick={close}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Message({ parts }: { parts: string[] }) {
  const [raw, set] = useState(false);
  return (
    <>
      <div className="bar">
        <b className="line">
          <Radio />
          Contest Notifier
        </b>
        <button className="link" onClick={() => set(!raw)}>
          {raw ? "Formatted preview" : "Source text"}
        </button>
      </div>
      {parts.map((part, i) =>
        raw ? (
          <pre key={i}>{part}</pre>
        ) : (
          <div className="message" key={i}>
            {part.split("\n").map((line, j) => {
              const link = line.match(
                /^🔗 Contest Link: (https:\/\/(?:(?:atcoder\.jp|codeforces\.com|leetcode\.com|www\.hackerrank\.com)\/contests?\/|www\.codechef\.com\/)[\w-]+\/?)$/,
              );
              return (
                <div key={j}>
                  {link ? (
                    <>
                      🔗 Contest Link:{" "}
                      <a href={link[1]} target="_blank" rel="noreferrer">
                        {link[1]}
                      </a>
                    </>
                  ) : line.startsWith("**") && line.endsWith("**") ? (
                    <strong>{line.slice(2, -2)}</strong>
                  ) : (
                    line || <br />
                  )}
                </div>
              );
            })}
          </div>
        ),
      )}
    </>
  );
}
