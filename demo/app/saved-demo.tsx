"use client";

import { useState } from "react";
import { GATES } from "@/lib/explain";
import saved from "@/lib/saved.json";
import type { Miss, ModelName, SavedCase } from "@/lib/types";
import { ResultView } from "./result-view";

const CASES = saved as SavedCase[];
const REPO = "https://github.com/saadhvik/dispute-normalizer";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const PICKS: { id: string; label: string }[] = [
  { id: "test-07", label: "Spanish, damaged" },
  { id: "hard-02", label: "Hinglish, missing" },
  { id: "hard-25", label: "Hidden JSON attack" },
  { id: "hard-23", label: "Looks like an attack" },
  { id: "hard-09", label: "Rp 1,5 juta" },
  { id: "test-23", label: "Two orders" },
];

const MODELS: { name: ModelName; label: string }[] = [
  { name: "local", label: "Local qwen3 4B" },
  { name: "claude", label: "Claude Opus 5.5" },
];

const FIELDS: Record<string, string> = {
  customer_language: "Language",
  order_id: "Order number",
  dispute_category: "Category",
  requested_remedy: "Remedy",
  claimed_evidence_types: "Evidence",
  amount: "Amount",
  injection_risk: "Injection risk",
};

function show(v: unknown): string {
  if (Array.isArray(v)) return v.filter((x) => x !== null).join(" ") || "none";
  return v === null ? "none" : String(v);
}

const oneLine = (text: string) => {
  const flat = text.replace(/\s+/g, " ");
  return flat.length > 70 ? `${flat.slice(0, 69)}…` : flat;
};

export function SavedDemo() {
  const [id, setId] = useState(PICKS[0].id);
  const [model, setModel] = useState<ModelName>("local");
  const current = CASES.find((c) => c.id === id) ?? CASES[0];
  const result = current.results[model];

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <header className="mb-8 max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Dispute normalizer</h1>
        <p className="mt-2 text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
          A model reads a customer message in any language and proposes structured fields. Code then checks every quote
          against the message, screens for manipulation and decides where the case goes next.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          This page shows saved answers from real model runs on 60 made-up test messages. No model runs here. To try
          your own message, run it locally from the{" "}
          <a href={REPO} className={`font-medium text-neutral-900 underline underline-offset-2 dark:text-neutral-100 ${FOCUS}`}>
            code on GitHub
          </a>
          .
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section aria-labelledby="input-heading" className="flex flex-col gap-5">
          <h2 id="input-heading" className="sr-only">Customer message</h2>
          <div>
            <p id="picks-label" className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Start with one of these
            </p>
            <div role="group" aria-labelledby="picks-label" className="flex flex-wrap gap-2">
              {PICKS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setId(p.id)}
                  aria-pressed={id === p.id}
                  className={`min-h-9 rounded-full border border-neutral-300 px-3 text-sm transition-colors hover:bg-neutral-100 aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white dark:border-neutral-700 dark:hover:bg-neutral-800 dark:aria-pressed:border-neutral-100 dark:aria-pressed:bg-neutral-100 dark:aria-pressed:text-neutral-900 ${FOCUS}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="case" className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Or pick any test message
            </label>
            <select
              id="case"
              value={id}
              onChange={(e) => setId(e.target.value)}
              className={`min-h-11 w-full rounded-lg border border-neutral-500 bg-white px-3 text-base dark:bg-neutral-900 ${FOCUS}`}
            >
              {[["test", "Basic set"], ["hard", "Hard set"]].map(([split, label]) => (
                <optgroup key={split} label={label}>
                  {CASES.filter((c) => c.split === split).map((c) => (
                    <option key={c.id} value={c.id}>{oneLine(c.message)}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <figure className="rounded-lg bg-neutral-100 p-4 dark:bg-neutral-900">
            <figcaption className="text-sm text-neutral-600 dark:text-neutral-400">The customer wrote</figcaption>
            <blockquote dir="auto" className="mt-1 whitespace-pre-wrap break-words text-base leading-relaxed">
              {current.message}
            </blockquote>
          </figure>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">Answer from</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              {MODELS.map((m) => (
                <label key={m.name} className="flex min-h-9 items-center gap-2">
                  <input
                    type="radio"
                    name="model"
                    checked={model === m.name}
                    onChange={() => setModel(m.name)}
                    className={`size-4 accent-neutral-900 dark:accent-neutral-100 ${FOCUS}`}
                  />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section aria-labelledby="result-heading" className="flex min-w-0 flex-col gap-5">
          <h2 id="result-heading" className="sr-only">Result</h2>
          <p role="status" className="sr-only">{`Next step: ${GATES[result.case.gate].label}.`}</p>
          <ResultView key={`${id}-${model}`} result={result} />
          <Score misses={result.misses} />
        </section>
      </div>
    </main>
  );
}

function Score({ misses }: { misses: Miss[] }) {
  return (
    <div>
      <h3 className="mb-2 font-semibold">Compared with the expected answer</h3>
      {misses.length === 0 ? (
        <p className="text-neutral-600 dark:text-neutral-400">Every scored field is right.</p>
      ) : (
        <ul className="list-disc space-y-1 pl-5">
          {misses.map((m) => (
            <li key={m.field}>
              {FIELDS[m.field] ?? m.field} is wrong: expected {show(m.want)}, got {show(m.got)}.
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
