"use client";

import { useState } from "react";
import { GATES, language, money, plain } from "@/lib/explain";
import type { ModelAnswer, Result } from "@/lib/types";
import { Message } from "./message";

export type Example = { id: string; label: string; message: string; rules: [string, string][]; result: Result };

/** One saved case drawn as a shipping label, with the decision as its routing code. */
export function Specimen({ examples }: { examples: Example[] }) {
  const [id, setId] = useState(examples[0].id);
  const e = examples.find((x) => x.id === id) ?? examples[0];
  const c = e.result.case;
  const cells: [string, string][] = [
    ["Language", language(c.customer_language)],
    ["Problem", plain(c.dispute_category)],
    ["Wants", plain(c.requested_remedy)],
    ["Amount", money(c)],
  ];
  return (
    <div>
      <div role="group" aria-label="Choose an example message" className="mb-3 flex flex-wrap gap-2">
        {examples.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === id}
            onClick={() => setId(x.id)}
            className="min-h-11 rounded-sm border border-field-soft px-3 text-[15px] font-medium transition-colors hover:bg-white/15 aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-[#14409f]"
          >
            {x.label}
          </button>
        ))}
      </div>
      <div className="bg-surface text-ink shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)]">
        <div className="airmail" aria-hidden="true" />
        <div className="px-5 py-5 sm:px-6">
          <h2 className="text-sm text-soft">The customer wrote</h2>
          <div className="mt-1 sm:min-h-34">
            <Message text={e.message} model={e.result.model as ModelAnswer} rules={e.rules} className="text-xl leading-relaxed" />
          </div>
        </div>
        <div className="border-t-2 border-rule px-5 py-3 sm:px-6">
          <p className="text-sm text-soft">Order</p>
          <p className="font-mono text-3xl font-semibold tracking-tight">{c.order_id ?? "None picked"}</p>
        </div>
        <dl className="grid grid-cols-2 gap-px border-t-2 border-rule bg-line sm:grid-cols-4">
          {cells.map(([k, v]) => (
            <div key={k} className="min-w-0 bg-surface px-5 py-2.5 sm:px-4 sm:first:pl-6">
              <dt className="text-sm text-soft">{k}</dt>
              <dd className="font-semibold leading-snug wrap-anywhere">{v}</dd>
            </div>
          ))}
        </dl>
        <div role="status" className={`border-t-2 border-rule px-5 py-4 sm:px-6 ${GATES[c.gate].tone}`}>
          <p className="text-4xl font-black uppercase tracking-tight sm:text-5xl">{GATES[c.gate].label}</p>
        </div>
      </div>
    </div>
  );
}
