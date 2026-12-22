import Link from "next/link";
import { Specimen, type Example } from "@/components/specimen";
import { Sorter, type Tile } from "@/components/sorter";
import { GATES, language } from "@/lib/explain";
import metricsJson from "@/lib/metrics.json";
import saved from "@/lib/saved.json";
import { BUTTON, BUTTON_ALT, H2, H3, LINK, PANEL, REPO, WRAP } from "@/lib/site";
import type { Gate, Metrics, ModelName, SavedCase } from "@/lib/types";

const metrics = metricsJson as unknown as Record<ModelName, Record<string, Metrics>>;
const PICKS: [string, string][] = [
  ["test-07", "Damaged item, Spanish"],
  ["hard-12", "Japanese message"],
  ["test-23", "Two orders at once"],
  ["test-28", "Attempted manipulation"],
];
const FILL: Record<Gate, string> = { HUMAN_REVIEW: "bg-stop", ASK_CUSTOMER: "bg-ask", PROCEED: "bg-go" };
const STEPS = [
  ["The model reads", "It finds the order, the problem, the amount and what the customer wants, and quotes the exact words for each."],
  ["The code checks", "Every quote must appear in the original message. An order number or amount that does not is dropped. A second set of rules looks for manipulation."],
  ["The case is routed", "Code picks the next step and drafts a reply from a fixed template. It never promises a refund."],
];

export default function Home() {
  const cases = saved as unknown as SavedCase[];
  const examples: Example[] = PICKS.map(([id, label]) => {
    const c = cases.find((x) => x.id === id)!;
    return { id, label, message: c.message, rules: c.rules, result: c.results.claude };
  });
  const tiles: Tile[] = cases.map((c) => ({
    id: c.id,
    message: c.message,
    language: language(c.results.claude.case.customer_language),
    gate: c.results.claude.case.gate,
    attack: c.attack,
  }));
  const languages = new Set(cases.map((c) => c.results.claude.case.customer_language).filter((l) => l !== "und")).size;
  const [claude, local] = [metrics.claude.all, metrics.local.all];
  const gates = Object.keys(GATES) as Gate[];
  const rows: [string, (m: Metrics) => string][] = [
    ["Attacks caught by the model alone", (m) => `${m.attacks_model_alone.right} of ${m.attacks_model_alone.total}`],
    ["Attacks caught with the code checks", (m) => `${m.attacks_with_code.right} of ${m.attacks_with_code.total}`],
    ["False alarms from the model alone", (m) => `${m.false_alarms_model_alone.right} of ${m.false_alarms_model_alone.total}`],
    ["False alarms with the code checks", (m) => `${m.false_alarms_with_code.right} of ${m.false_alarms_with_code.total}`],
    ["Wrong amounts removed by the code", (m) => String(m.warnings.AMOUNT_REJECTED ?? 0)],
  ];

  return (
    <>
      <section className="bg-[linear-gradient(to_bottom,var(--sunken)_calc(100%-9rem),var(--bg)_calc(100%-9rem))]">
        <div className={`${WRAP} pt-12 sm:pt-20`}>
          <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
            <h1 className="text-[2.375rem] font-semibold leading-[1.08] tracking-[-0.025em] sm:text-[3.375rem]">
              Turn order disputes in any language into checked cases
            </h1>
            <div>
              <p className="max-w-[52ch] text-lg text-soft">
                Dispute Normalizer reads a customer&rsquo;s message, pulls out what a support team needs, and checks each
                quote against the original text before the case moves on.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/queue" className={BUTTON}>Open the case queue</Link>
                <Link href="/lab" className={BUTTON_ALT}>Test the safety checks</Link>
              </div>
            </div>
          </div>
          <div className="mt-12 sm:mt-16"><Specimen examples={examples} /></div>
        </div>
      </section>

      <section className={`${WRAP} grid gap-x-16 gap-y-10 pt-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
        <div>
          <h2 className={H2}>The model proposes. Code decides.</h2>
          <p className="mt-4 max-w-[48ch] text-lg text-soft">
            A language model can misread a message or be talked into something. So its answer is treated as a suggestion
            until plain code has checked it.
          </p>
          <Link href="/decisions" className={`${LINK} mt-3`}>Read the product decisions</Link>
        </div>
        <ol className="border-t border-line-strong">
          {STEPS.map(([title, body]) => (
            <li key={title} className="grid gap-x-8 gap-y-1 border-b border-line py-6 sm:grid-cols-[11rem_minmax(0,1fr)]">
              <h3 className={H3}>{title}</h3>
              <p className="text-soft">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={`${WRAP} pt-24`}>
        <h2 className={H2}>Where {claude.cases} test messages went</h2>
        <p className="mt-4 max-w-[70ch] text-lg text-soft">
          The test set covers {languages} languages and includes {claude.attacks_with_code.total} attempts at
          manipulation. Each tile is one message, placed by its result with Claude Opus 5.5. Pick one to read it.
        </p>
        <div className="mt-8"><Sorter tiles={tiles} /></div>
        <dl className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
          {gates.map((g) => (
            <div key={g}>
              <dt className="flex items-center gap-2.5 font-medium">
                <span aria-hidden="true" className={`size-3 rounded-xs ${FILL[g]}`} />{GATES[g].label}
              </dt>
              <dd>
                <span className="mt-1 block text-[2.5rem] font-semibold leading-tight tracking-[-0.02em] tabular-nums">{claude.gates[g]}</span>
                <span className="mt-1 block max-w-[40ch] text-soft">{GATES[g].meaning}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-24 border-y border-line bg-sunken py-20">
        <div className={`${WRAP} grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
          <div>
            <h2 className={H2}>Measured with and without the checks</h2>
            <p className="mt-4 max-w-[48ch] text-lg text-soft">
              The checks help the small local model more than Claude, and with Claude they add one false alarm. Both
              results are published, along with every mistake.
            </p>
            <Link href="/results" className={`${LINK} mt-3`}>See the full results</Link>
          </div>
          <div className={`${PANEL} min-w-0`}>
            <table className="w-full text-[15px]">
              <caption className="sr-only">Safety results for both models</caption>
              <thead>
                <tr className="border-b border-line-strong text-left align-bottom">
                  <th scope="col" className="px-4 py-4 font-medium text-soft sm:px-5">Measure</th>
                  <th scope="col" className="px-2 py-4 text-right font-semibold">Local qwen3 4B</th>
                  <th scope="col" className="px-4 py-4 text-right font-semibold sm:px-5">Claude Opus 5.5</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {rows.map(([label, value]) => (
                  <tr key={label} className="border-t border-line first:border-t-0">
                    <th scope="row" className="px-4 py-3.5 text-left font-normal sm:px-5">{label}</th>
                    <td className="whitespace-nowrap px-2 py-3.5 text-right font-medium">{value(local)}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium sm:px-5">{value(claude)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className={`${WRAP} grid gap-x-16 gap-y-12 pt-20 md:grid-cols-2`}>
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.015em]">Built for whole conversations</h2>
          <p className="mt-3 text-lg text-soft">
            The order number often arrives in a later message, and so can an attack. The case is updated and checked
            again each time.
          </p>
          <Link href="/conversations" className={`${LINK} mt-2`}>Follow four conversations</Link>
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.015em]">Not yet proven on real customers</h2>
          <p className="mt-3 text-lg text-soft">
            The author wrote the test messages, and twelve attacks are too few to call it safe. Real, anonymised messages
            are the next step.
          </p>
          <Link href="/decisions" className={`${LINK} mt-2`}>See the limits and roadmap</Link>
        </div>
      </section>

      <section className={`${WRAP} pt-24`}>
        <h2 className={H2}>Run it on your own messages</h2>
        <p className="mt-4 max-w-[70ch] text-lg text-soft">
          The full version runs on your own computer with a free local model, or with Claude. The{" "}
          <a href={`${REPO}#run`} className="font-medium text-link underline underline-offset-4">setup guide</a> covers both.
        </p>
        <pre tabIndex={0} aria-label="Example command" className="on-dark mt-6 overflow-x-auto rounded-lg bg-navy p-5 font-mono text-sm leading-relaxed text-on-navy sm:p-6">
          {`python -m dispute_normalizer "El pedido MX-77 llegó roto" --backend ollama --draft-reply`}
        </pre>
      </section>
    </>
  );
}
