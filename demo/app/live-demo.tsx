"use client";

import { useEffect, useRef, useState } from "react";
import { GATES, SAMPLES } from "@/lib/explain";
import type { Result } from "@/lib/types";
import { ResultView } from "./result-view";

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
    <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <header className="mb-8 max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Dispute normalizer</h1>
        <p className="mt-2 text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
          Paste a customer message in any language. A model proposes structured fields, then code checks every quote
          against the message, screens for manipulation and decides where the case goes next.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section aria-labelledby="input-heading" className="flex flex-col gap-4">
          <h2 id="input-heading" className="sr-only">Customer message</h2>
          <div>
            <p id="samples-label" className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Try a sample
            </p>
            <div role="group" aria-labelledby="samples-label" className="flex flex-wrap gap-2">
              {SAMPLES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setMessage(s.text)}
                  aria-pressed={message === s.text}
                  className="min-h-9 rounded-full border border-neutral-300 px-3 text-sm transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white dark:border-neutral-700 dark:hover:bg-neutral-800 dark:aria-pressed:border-neutral-100 dark:aria-pressed:bg-neutral-100 dark:aria-pressed:text-neutral-900"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <label htmlFor="message" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Customer message
          </label>
          <textarea
            id="message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={7}
            maxLength={10000}
            className="w-full resize-y rounded-lg border border-neutral-500 bg-white p-3 text-base leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-neutral-500 dark:bg-neutral-900"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={run}
              disabled={busy || !message.trim()}
              className="min-h-11 rounded-lg bg-neutral-900 px-5 font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900"
            >
              {busy ? "Running…" : "Normalize"}
            </button>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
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
            <p role="alert" className="rounded-lg border border-rose-600/30 bg-rose-50 p-4 text-rose-950 dark:bg-rose-950/40 dark:text-rose-100">
              {error}
            </p>
          )}
          {!result && !error && (
            <div className="flex h-full min-h-60 items-center justify-center rounded-lg border border-dashed border-neutral-300 p-6 text-center text-neutral-500 dark:border-neutral-700">
              {busy ? "Waiting for the model…" : "The result appears here."}
            </div>
          )}
          {result && <ResultView result={result} />}
        </section>
      </div>
    </main>
  );
}
