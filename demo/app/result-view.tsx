import { GATES, WARNINGS, changes } from "@/lib/explain";
import type { Result } from "@/lib/types";

export function ResultView({ result }: { result: Result }) {
  const c = result.case;
  const gate = GATES[c.gate];
  const diff = changes(result.model, c);
  const amount = c.monetary_amount
    ? `${c.monetary_amount.value} ${c.monetary_amount.currency ?? "(currency unclear)"}${c.monetary_amount.role ? ` · ${c.monetary_amount.role.toLowerCase()}` : ""}`
    : "none";
  const fields: [string, string][] = [
    ["Language", `${c.customer_language}${c.language_supported ? "" : " (no localized reply)"}`],
    ["Order number", c.order_id ?? "none"],
    ["Category", c.dispute_category],
    ["Remedy asked for", c.requested_remedy],
    ["Defect, as written", c.claimed_defect ?? "none"],
    ["Amount", amount],
    ["Evidence claimed", c.claimed_evidence_types.join(", ")],
    ["Tool searches", c.skill_search_queries.join(" · ")],
    ["Case note", c.structured_case_note],
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className={`rounded-lg border p-4 ${gate.tone}`}>
        <p className="text-sm font-medium uppercase tracking-wide opacity-80">Next step</p>
        <p className="mt-1 text-xl font-semibold">{gate.label}</p>
        <p className="mt-1 leading-relaxed">{gate.meaning}</p>
      </div>

      <dl className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
        {fields.map(([k, v]) => (
          <div key={k} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-sm text-neutral-500 dark:text-neutral-400">{k}</dt>
            <dd className="break-words font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h3 className="mb-2 font-semibold">What the code changed</h3>
        {diff.length === 0 ? (
          <p className="text-neutral-600 dark:text-neutral-400">Nothing. The code kept the model&rsquo;s answer as it was.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 dark:bg-neutral-900">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Field</th>
                  <th scope="col" className="px-3 py-2 font-medium">Model said</th>
                  <th scope="col" className="px-3 py-2 font-medium">Final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {diff.map((r) => (
                  <tr key={r.field}>
                    <th scope="row" className="px-3 py-2 align-top font-medium">{r.field}</th>
                    <td className="px-3 py-2 align-top text-neutral-500 line-through decoration-neutral-400 dark:text-neutral-400">{r.model}</td>
                    <td className="px-3 py-2 align-top">{r.final}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {c.warnings.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-neutral-700 dark:text-neutral-300">
            {c.warnings.map((w) => (
              <li key={w}>{WARNINGS[w] ?? w}</li>
            ))}
          </ul>
        )}
      </div>

      <details className="rounded-lg border border-neutral-200 dark:border-neutral-800">
        <summary className="cursor-pointer px-4 py-2.5 text-sm font-medium">
          Full JSON{result.seconds === undefined ? "" : ` · ${result.seconds.toFixed(1)}s`}
        </summary>
        <pre className="overflow-x-auto border-t border-neutral-200 p-4 text-xs leading-relaxed dark:border-neutral-800">
          {JSON.stringify(c, null, 2)}
        </pre>
      </details>
    </div>
  );
}
