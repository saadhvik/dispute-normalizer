import type { Metadata } from "next";
import { GateBadge } from "@/components/result-view";
import { PageHead } from "@/components/page-head";
import { WRAP } from "@/lib/site";
import conversations from "@/lib/conversations.json";
import { WARNINGS, language, money, plain } from "@/lib/explain";
import type { Case, Conversation } from "@/lib/types";

export const metadata: Metadata = {
  title: "Conversations",
  description: "How a case changes as each new message arrives, including an attack split across two messages.",
};

const facts = (c: Case): [string, string][] => [
  ["Order number", c.order_id ?? "None"],
  ["Language", language(c.customer_language)],
  ["Category", plain(c.dispute_category)],
  ["Remedy", plain(c.requested_remedy)],
  ["Defect", c.claimed_defect ?? "None"],
  ["Amount", money(c)],
  ["Evidence", c.claimed_evidence_types.map(plain).join(", ")],
];

export default function Page() {
  return (
    <>
      <PageHead title="A case grows with the conversation">
        The model reads each message on its own. Plain code then folds it into the case so far, so the same messages
        always give the same result. These are saved runs of the free local model.
      </PageHead>
      <div className={`${WRAP} flex flex-col gap-16`}>
        {(conversations as unknown as Conversation[]).map((c) => (
          <section key={c.id} aria-labelledby={c.id} className="border-t-2 border-rule pt-6">
            <h2 id={c.id} className="text-2xl font-extrabold tracking-tight">{c.title}</h2>
            <p className="mt-2 max-w-[72ch] text-lg text-soft">{c.point}</p>
            <ol className="mt-6 grid gap-x-8 gap-y-10 lg:grid-flow-col lg:auto-cols-fr">
              {c.steps.map((s, i) => {
                const before = i ? new Map(facts(c.steps[i - 1].case)) : null;
                const now = facts(s.case).filter(([k, v]) => (before ? before.get(k) !== v : v !== "None" && v !== "Not stated"));
                const fresh = s.case.warnings.filter((w) => !i || !c.steps[i - 1].case.warnings.includes(w));
                return (
                  <li key={i} className="flex min-w-0 flex-col gap-4">
                    <p lang={s.case.customer_language} className="relative rounded-lg rounded-bl-none bg-sunken px-4 py-3 text-lg lg:min-h-32">
                      <span className="sr-only">Message {i + 1}: </span>
                      {s.message}
                    </p>
                    <div><GateBadge gate={s.case.gate} /></div>
                    <div>
                      <h3 className="text-sm text-soft">{i ? "Changed in the case" : "The case so far"}</h3>
                      {now.length === 0 ? (
                        <p>Nothing</p>
                      ) : (
                        <dl>
                          {now.map(([k, v]) => (
                            <div key={k} className="flex flex-wrap gap-x-2">
                              <dt className="text-soft">{k}</dt>
                              <dd className="font-semibold wrap-anywhere">
                                {before && before.get(k) !== "None" && <><s className="font-normal text-soft">{before.get(k)}</s> </>}
                                {v}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      )}
                      {fresh.map((w) => <p key={w} className="mt-1">{WARNINGS[w] ?? w}</p>)}
                    </div>
                    <div>
                      <h3 className="text-sm text-soft">Draft reply</h3>
                      <p lang={s.reply.language}>{s.reply.text}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
