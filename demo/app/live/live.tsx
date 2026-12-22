"use client";

import { useEffect, useRef, useState } from "react";
import { BUTTON, CHIP, FIELD, WRAP } from "@/lib/site";
import { GATES, SAMPLES } from "@/lib/explain";
import type { Result } from "@/lib/types";
import { ResultView } from "@/components/result-view";

export function LiveDemo() {
  const [message, setMessage] = useState(SAMPLES[0].text);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  async function run() {
    setBusy(true);
    setError(null);
    setResult(null);
    setElapsed(0);
    const start = Date.now();
    timer.current = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 500);
    try {
      const res = await fetch("/api/normalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const body = await res.json();
      if (!res.ok) setError(body.error ?? `Request failed (${res.status}).`);
      else setResult(body);
    } catch {
      setError("Could not reach the demo server.");
    } finally {
      if (timer.current) clearInterval(timer.current);
      setBusy(false);
    }
  }

  return (
      <div className={`${WRAP} grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
        <section aria-labelledby="input-heading" className="flex flex-col gap-4">
          <h2 id="input-heading" className="sr-only">Customer message</h2>
          <div>
            <p id="samples-label" className="mb-2 text-sm font-medium text-ink">
              Try a sample
            </p>
            <div role="group" aria-labelledby="samples-label" className="flex flex-wrap gap-2">
              {SAMPLES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setMessage(s.text)}
                  aria-pressed={message === s.text}
                  className={CHIP}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <label htmlFor="message" className="text-sm font-medium text-ink">
            Customer message
          </label>
          <textarea
            id="message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={7}
            maxLength={10000}
            className={`${FIELD} w-full resize-y p-4 leading-relaxed`}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={run}
              disabled={busy || !message.trim()}
              className={BUTTON}
            >
              {busy ? "Running…" : "Normalize"}
            </button>
            <p className="text-sm text-soft">
              {busy ? `Local model working, ${elapsed}s (usually 15–40s, longer the first time)` : "Local qwen3:4b via Ollama · free"}
            </p>
          </div>
        </section>

        <section aria-labelledby="result-heading" aria-busy={busy} className="min-w-0">
          <h2 id="result-heading" className="sr-only">Result</h2>
          {/* Announces start and finish only. The visible timer changes every second and would be read out each time. */}
          <p role="status" className="sr-only">
            {busy ? "Running the model." : result ? `Done. Next step: ${GATES[result.case.gate].label}.` : ""}
          </p>
          {error && (
            <p role="alert" className="rounded-md bg-stop-bg p-4 text-ink">
              {error}
            </p>
          )}
          {!result && !error && (
            <div className="flex h-full min-h-60 items-center justify-center rounded-lg border border-line-strong bg-sunken p-6 text-center text-soft">
              {busy ? "Waiting for the model…" : "The result appears here."}
            </div>
          )}
          {result && <ResultView result={result} />}
        </section>
      </div>
  );
}
