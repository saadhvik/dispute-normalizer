import { GATES, WARNINGS, changes, language, money, plain } from "@/lib/explain";
import type { Result } from "@/lib/types";
import { Copy } from "./copy";

export function GateBadge({ gate }: { gate: keyof typeof GATES }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-sm px-2 py-0.5 text-sm font-semibold ${GATES[gate].tone}`}>
      {GATES[gate].label}
    </span>
  );
}

export function ResultView({ result }: { result: Result }) {
  const c = result.case;
  const gate = GATES[c.gate];
  const diff = changes(result.model, c);
  const fields: [string, string][] = [
    ["Order number", c.order_id ?? "None"],
    ["Language", language(c.customer_language)],
    ["Category", plain(c.dispute_category)],
    ["Remedy asked for", plain(c.requested_remedy)],
    ["Amount", money(c)],
    ["Evidence claimed", c.claimed_evidence_types.map(plain).join(", ")],
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="border-2 border-rule bg-surface">
        <div className={`border-b-2 border-rule px-4 py-3 ${gate.tone}`}>
          <p className="text-3xl font-extrabold tracking-tight">{gate.label}</p>
          <p className="mt-1 text-ink">{gate.meaning}</p>
        </div>
        <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3">
          {fields.map(([k, v]) => (
            <div key={k} className="min-w-0 bg-surface px-4 py-2.5">
              <dt className="text-sm text-soft">{k}</dt>
              <dd className="font-semibold wrap-anywhere">{v}</dd>
            </div>
          ))}
        </dl>
        <dl className="border-t border-line px-4 py-2.5">
          <dt className="text-sm text-soft">Case note</dt>
          <dd className="wrap-anywhere">{c.structured_case_note}</dd>
        </dl>
      </div>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">Draft reply</h3>
          <Copy text={result.reply.text} />
        </div>
        <p lang={result.reply.language} className="mt-1 border-l-4 border-line pl-4 text-[17px]">{result.reply.text}</p>
        {result.reply.language !== "en" && (
          <p className="mt-2 pl-5 text-soft">In English: {result.reply.english}</p>
        )}
        <p className="mt-2 pl-5 text-sm text-soft">
          {result.reply.needs_translation
            ? `No template exists in ${language(c.customer_language)}, so this needs translating before it is sent.`
            : "A fixed template, for a person to read and send."}
        </p>
      </section>

      <section>
        <h3 className="text-lg font-bold">What the code changed</h3>
        {diff.length === 0 ? (
          <p className="mt-1 text-soft">Nothing. The code kept the model&rsquo;s answer as it was.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {diff.map((r) => (
              <li key={r.field} className="grid gap-x-4 py-2.5 sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)]">
                <span className="font-semibold">{r.field}</span>
                <span className="wrap-anywhere text-soft"><span className="text-sm">Model: </span><s>{r.model}</s></span>
                <span className="wrap-anywhere"><span className="text-sm text-soft">Final: </span>{r.final}</span>
              </li>
            ))}
          </ul>
        )}
        {c.warnings.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {c.warnings.map((w) => <li key={w}>{WARNINGS[w] ?? w}</li>)}
          </ul>
        )}
      </section>

      <details className="border-y border-line">
        <summary className="flex min-h-11 items-center font-semibold">
          Show the full JSON{result.seconds === undefined ? "" : ` (${result.seconds.toFixed(1)}s)`}
        </summary>
        <pre tabIndex={0} aria-label="Case as JSON" className="mb-3 overflow-x-auto bg-sunken p-4 text-[13px] leading-relaxed">{JSON.stringify(c, null, 2)}</pre>
      </details>
    </div>
  );
}
