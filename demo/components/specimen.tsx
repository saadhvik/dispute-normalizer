"use client";

import { useState } from "react";
import { GATES, language, money, plain } from "@/lib/explain";
import { PANEL } from "@/lib/site";
import type { ModelAnswer, Result } from "@/lib/types";
import { Message } from "./message";
import { GateBadge } from "./result-view";

export type Example = { id: string; label: string; message: string; rules: [string, string][]; result: Result };

/** The product itself, working on four saved cases. */
export function Specimen({ examples }: { examples: Example[] }) {
  const [id, setId] = useState(examples[0].id);
  const e = examples.find((x) => x.id === id) ?? examples[0];
  const c = e.result.case;
  const fields: [string, string][] = [
    ["Order number", c.order_id ?? "None picked"],
    ["Language", language(c.customer_language)],
    ["Problem", plain(c.dispute_category)],
    ["Wants", plain(c.requested_remedy)],
    ["Amount", money(c)],
    ["Evidence claimed", c.claimed_evidence_types.map(plain).join(", ")],
  ];
  return (
    <div className={`${PANEL} grid shadow-[0_1px_2px_rgb(15_27_45/0.06),0_16px_40px_-16px_rgb(15_27_45/0.22)] lg:grid-cols-[17rem_minmax(0,1fr)_21rem]`}>
      <div role="group" aria-label="Choose an example message" className="grid grid-cols-2 gap-px border-b border-line bg-line lg:flex lg:flex-col lg:gap-0 lg:border-b-0 lg:border-r lg:bg-sunken">
        {examples.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === id}
            onClick={() => setId(x.id)}
            className="min-h-11 bg-sunken px-4 py-3 text-left transition-colors -outline-offset-3 hover:bg-surface aria-pressed:bg-surface aria-pressed:shadow-[inset_3px_0_0_var(--accent)] lg:border-b lg:border-line lg:px-5 lg:py-4"
          >
            <span className="block text-[15px] font-medium">{x.label}</span>
            <span dir="auto" className="mt-0.5 line-clamp-1 text-sm text-soft max-lg:hidden">{x.message}</span>
            <span className="mt-2 block max-lg:hidden"><GateBadge gate={x.result.case.gate} /></span>
          </button>
        ))}
      </div>
      <div className="min-w-0 px-5 py-6 sm:px-7 lg:min-h-96">
        <h2 className="text-sm font-medium text-soft">Customer message</h2>
        <Message text={e.message} model={e.result.model as ModelAnswer} rules={e.rules} className="mt-2 text-lg leading-relaxed" />
        <h2 className="mt-8 text-sm font-medium text-soft">Draft reply</h2>
        <p lang={e.result.reply.language} className="mt-2 text-[15px]">{e.result.reply.text}</p>
      </div>
      <div className="min-w-0 border-t border-line lg:border-l lg:border-t-0">
        <div role="status" className={`px-5 py-4 ${GATES[c.gate].tone}`}>
          <p className="text-lg font-semibold">{GATES[c.gate].label}</p>
          <p className="mt-0.5 text-sm text-ink">{GATES[c.gate].meaning}</p>
        </div>
        <dl className="divide-y divide-line border-t border-line text-[15px]">
          {fields.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-3 px-5 py-2.5">
              <dt className="text-soft">{k}</dt>
              <dd className="font-medium wrap-anywhere">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
