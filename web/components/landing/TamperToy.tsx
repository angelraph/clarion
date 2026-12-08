"use client";

import { useEffect, useState } from "react";

const ORIGINAL = "alice:7f3c secret · bob:91aa secret · request #1";

async function sha(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Change one character and watch the whole hash move: the reason nobody
 * can quietly swap a stored result for a friendlier one. */
export default function TamperToy() {
  const [text, setText] = useState(ORIGINAL);
  const [base, setBase] = useState("");
  const [now, setNow] = useState("");

  useEffect(() => {
    sha(ORIGINAL).then(setBase);
  }, []);
  useEffect(() => {
    let live = true;
    sha(text).then((h) => live && setNow(h));
    return () => {
      live = false;
    };
  }, [text]);

  const same = now !== "" && now === base;
  const changed = base && now ? [...now].filter((c, i) => c !== base[i]).length : 0;

  return (
    <div className="card overflow-hidden !rounded-2xl">
      <div className="grid md:grid-cols-[1fr_1.1fr]">
        <div className="border-b border-[var(--border)] p-6 md:border-b-0 md:border-r">
          <div className="eyebrow mb-3">Inputs on chain</div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            rows={3}
            className="mono w-full resize-none rounded-lg border border-[var(--border)] bg-black/30 p-3 text-[13px] text-[var(--foreground)] outline-none transition-colors focus:border-[var(--accent-violet)]"
          />
          <div className="mt-3 flex items-center gap-3 text-xs text-[var(--dim)]">
            <span>Change a single character.</span>
            {!same && (
              <button onClick={() => setText(ORIGINAL)} className="underline decoration-dotted underline-offset-4 hover:text-[var(--foreground)]">
                reset
              </button>
            )}
          </div>
        </div>
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div className="eyebrow">Result</div>
            <span className={`mono text-[11px] ${same ? "text-[var(--good)]" : "text-[var(--bad)]"}`}>
              {same ? "✓ matches what's stored" : `✗ ${changed} of 64 characters moved`}
            </span>
          </div>
          <div className="mono mt-3 break-all text-[15px] leading-7">
            {[...(now || "0".repeat(64))].map((c, i) => (
              <span
                key={i}
                className="transition-colors duration-300"
                style={{ color: base && c !== base[i] ? "var(--bad)" : "rgba(236,238,244,0.85)" }}
              >
                {c}
              </span>
            ))}
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[var(--dim)]">
            Clarion stores the inputs, not just the answer. Swap the answer and anyone recomputing it gets a different one, so
            there&apos;s nothing to fake quietly.
          </p>
        </div>
      </div>
    </div>
  );
}
