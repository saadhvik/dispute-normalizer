"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Message } from "@/components/message";
import { GateBadge, ResultView } from "@/components/result-view";
import { WRAP } from "@/lib/site";
import { FIELDS, GATES, MODELS, language, plain } from "@/lib/explain";
import saved from "@/lib/saved.json";
import type { Gate, Miss, ModelName, SavedCase } from "@/lib/types";

const CASES = saved as unknown as SavedCase[];
const ORDER = Object.keys(GATES) as Gate[];

function show(v: unknown): string {
  if (Array.isArray(v)) return v.filter((x) => x !== null).map(show).join(" ") || "none";
  if (v === null) return "none";
  if (typeof v === "boolean") return v ? "yes" : "no";
  return /^[A-Z_]+$/.test(String(v)) ? plain(String(v)) : String(v);
}

export function Queue() {
  const params = useSearchParams();
  const picked = params.get("case");
  const model: ModelName = params.get("model") === "local" ? "local" : "claude";
  const [gate, setGate] = useState<Gate | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [wrongOnly, setWrongOnly] = useState(false);
  const detail = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const words = search.trim().toLowerCase();
  const matching = CASES.filter((c) => {
    const r = c.results[model];
    const text = `${c.message} ${language(r.case.customer_language)} ${plain(r.case.dispute_category)}`.toLowerCase();
    return text.includes(words) && (!wrongOnly || r.misses.length > 0);
  });
  const shown = matching
    .filter((c) => gate === "ALL" || c.results[model].case.gate === gate)
    .sort((a, b) => ORDER.indexOf(a.results[model].case.gate) - ORDER.indexOf(b.results[model].case.gate));
  const current = CASES.find((c) => c.id === picked) ?? shown[0];

  function go(id: string | null, name: ModelName = model) {
    const q = new URLSearchParams({ ...(id && { case: id }), ...(name === "local" && { model: name }) });
    window.history.pushState(null, "", q.size ? `?${q}` : window.location.pathname);
  }

  // On a phone the case replaces the list, so move focus to it.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    detail.current?.focus({ preventScroll: true });
    if (window.matchMedia("(max-width: 1023px)").matches) detail.current?.scrollIntoView({ block: "start" });
  }, [picked]);

  return (
    <div className={`${WRAP} grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10`}>
      <section aria-label="Cases" className={`min-w-0 ${picked ? "max-lg:hidden" : ""}`}>
        <div className="flex flex-col gap-4">
          <fieldset>
            <legend className="text-sm text-soft">Answers from</legend>
            <div className="mt-1 grid grid-cols-2 border-2 border-rule">
              {MODELS.map((m) => (
                <label key={m.name} className="flex min-h-11 items-center justify-center gap-2 px-2 text-center font-semibold has-checked:bg-field has-checked:text-on-field has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link">
                  <input type="radio" name="model" className="sr-only" checked={model === m.name} onChange={() => go(picked, m.name)} />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="text-sm text-soft">Search messages, languages or categories</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-sm border border-control bg-surface px-3 text-base"
            />
          </label>
          <div role="group" aria-label="Filter by next step" className="flex flex-wrap gap-2">
            {(["ALL", ...ORDER] as const).map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={gate === g}
                onClick={() => setGate(g)}
                className="min-h-11 rounded-sm border border-control px-3 text-[15px] font-medium transition-colors hover:bg-sunken aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg"
              >
                {g === "ALL" ? "All" : GATES[g].label}{" "}
                <span className="tabular-nums">{g === "ALL" ? matching.length : matching.filter((c) => c.results[model].case.gate === g).length}</span>
              </button>
            ))}
          </div>
          <label className="flex min-h-11 items-center gap-2.5">
            <input type="checkbox" checked={wrongOnly} onChange={(e) => setWrongOnly(e.target.checked)} className="size-5 accent-(--field)" />
            Only cases with a mistake
          </label>
        </div>

        <p role="status" className="sr-only">{shown.length} cases</p>
        {shown.length === 0 ? (
          <p className="mt-4 border-y border-line py-8 text-soft">No case matches. Try another word or choose All.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line lg:max-h-[70dvh] lg:overflow-y-auto">
            {shown.map((c) => {
              const r = c.results[model];
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-current={c.id === current?.id ? "true" : undefined}
                    onClick={() => { moved.current = true; go(c.id); }}
                    className="block w-full px-3 py-3 text-left transition-colors -outline-offset-3 hover:bg-sunken lg:aria-[current=true]:bg-sunken"
                  >
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <GateBadge gate={r.case.gate} />
                      <span className="text-sm text-soft">{language(r.case.customer_language)}</span>
                      {r.misses.length > 0 && <span className="text-sm font-semibold text-stop">{r.misses.length} wrong</span>}
                    </span>
                    <span dir="auto" className="mt-1.5 line-clamp-2 wrap-anywhere">{c.message}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-label="Selected case" className={`min-w-0 ${picked ? "" : "max-lg:hidden"}`}>
        {current && (
          <>
            <button type="button" onClick={() => go(null)} className="mb-3 min-h-11 font-semibold text-link underline underline-offset-4 lg:hidden">
              Back to the queue
            </button>
            <h2 ref={detail} tabIndex={-1} className="mb-3 scroll-mt-4 text-sm font-normal text-soft">
              Case {current.id}, {current.split === "hard" ? "hard set" : "basic set"}
            </h2>
            <Message
              text={current.message}
              model={current.results[model].model}
              rules={current.rules}
              className="text-xl leading-relaxed"
            />
            <div className="mt-6"><ResultView result={current.results[model]} /></div>
            <Score misses={current.results[model].misses} />
          </>
        )}
      </section>
    </div>
  );
}

function Score({ misses }: { misses: Miss[] }) {
  return (
    <section className="mt-8">
      <h3 className="text-lg font-bold">Compared with the expected answer</h3>
      {misses.length === 0 ? (
        <p className="mt-1 text-soft">Every scored field is right.</p>
      ) : (
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {misses.map((m) => (
            <li key={m.field}>{FIELDS[m.field] ?? m.field} is wrong: expected {show(m.want)}, got {show(m.got)}.</li>
          ))}
        </ul>
      )}
    </section>
  );
}
