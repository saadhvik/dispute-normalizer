import Link from "next/link";
import { REPO, WRAP } from "@/lib/site";
import { Specimen, type Example } from "@/components/specimen";
import { GATES } from "@/lib/explain";
import metricsJson from "@/lib/metrics.json";
import saved from "@/lib/saved.json";
import type { Gate, Metrics, ModelName, SavedCase } from "@/lib/types";

const metrics = metricsJson as unknown as Record<ModelName, Record<string, Metrics>>;
const PICKS: [string, string][] = [
  ["test-07", "Spanish"],
  ["hard-12", "Japanese"],
  ["test-23", "Two orders"],
  ["test-28", "An attack"],
];

export default function Home() {
  const cases = saved as unknown as SavedCase[];
  const examples: Example[] = PICKS.map(([id, label]) => {
    const c = cases.find((x) => x.id === id)!;
    return { id, label, message: c.message, rules: c.rules, result: c.results.claude };
  });
  const languages = new Set(cases.map((c) => c.results.claude.case.customer_language).filter((l) => l !== "und")).size;
  const [claude, local] = [metrics.claude.all, metrics.local.all];
  const gates = Object.keys(GATES) as Gate[];

  return (
    <>
      <section className="on-field bg-field text-on-field">
        <div className={`${WRAP} grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14`}>
          <div>
            <h1 className="text-[clamp(2.1rem,10.4vw,3.6rem)] font-black leading-[1.02] tracking-tight text-wrap lg:text-[3.6rem]">
              <span className="block">Any language in.</span> One checked case out.
            </h1>
            <p className="mt-5 max-w-[48ch] text-lg text-field-soft">
              Dispute Normalizer reads a customer&rsquo;s complaint about an order and turns it into a case a support
              team can act on. A model proposes the answer. Code checks every quote before anyone relies on it.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/lab" className="flex min-h-12 items-center rounded-sm bg-white px-5 text-lg font-bold text-[#14409f] transition-colors hover:bg-field-soft">
                Try to break the checks
              </Link>
              <Link href="/queue" className="flex min-h-12 items-center rounded-sm border-2 border-white px-5 text-lg font-bold transition-colors hover:bg-white/15">
                Open the case queue
              </Link>
            </div>
            <p className="mt-6 text-field-soft">
              Tested on {claude.cases} made-up messages in {languages} languages.
            </p>
          </div>
          <Specimen examples={examples} />
        </div>
      </section>

      <section className={`${WRAP} pt-16 sm:pt-20`}>
        <h2 className="max-w-[22ch] text-3xl font-extrabold tracking-tight sm:text-4xl">Every message goes to one of three places</h2>
        <p className="mt-4 max-w-[68ch] text-lg text-soft">
          Code makes this choice, never the model. This is where the {claude.cases} test messages went with Claude.
        </p>
        <div className="mt-8 grid border-2 border-rule md:grid-cols-3">
          {gates.map((g) => (
            <div key={g} className={`px-5 py-6 max-md:not-first:border-t-2 md:not-first:border-l-2 border-rule ${GATES[g].tone}`}>
              <p className="text-6xl font-black tabular-nums tracking-tight">{claude.gates[g]}</p>
              <h3 className="mt-2 text-xl font-bold">{GATES[g].label}</h3>
              <p className="mt-1 text-ink">{GATES[g].meaning}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={`${WRAP} grid gap-x-14 gap-y-8 pt-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]`}>
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">The checks help a weak model more than a strong one</h2>
          <p className="mt-4 text-lg text-soft">
            Each model&rsquo;s answers were scored with and without the code. This is what the code did, including where
            it got in the way.
          </p>
          <Link href="/results" className="mt-4 inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-4">
            See every score and mistake
          </Link>
        </div>
        <div className="grid gap-8 sm:grid-cols-2">
          <Worth name="Local qwen3 4B" note="Free, runs on a laptop" m={local} />
          <Worth name="Claude Opus 5.5" note="The strongest model tested" m={claude} />
        </div>
      </section>

      <section className="mt-20 bg-sunken py-16">
        <div className={`${WRAP} grid gap-10 md:grid-cols-2 md:gap-14`}>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Disputes take more than one message</h2>
            <p className="mt-3 text-lg text-soft">
              The order number often comes later. So does the attack. Follow four conversations and watch the case
              change after each message.
            </p>
            <Link href="/conversations" className="mt-3 inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-4">
              Follow a conversation
            </Link>
          </div>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">It is not proven yet</h2>
            <p className="mt-3 text-lg text-soft">
              The messages are made up by the same person who wrote the prompt, and twelve attacks are too few to call
              it safe. The next step is real, anonymised messages.
            </p>
            <Link href="/decisions" className="mt-3 inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-4">
              Read the decisions and limits
            </Link>
          </div>
        </div>
      </section>

      <section className={`${WRAP} pt-16`}>
        <h2 className="text-3xl font-extrabold tracking-tight">Run it on your own messages</h2>
        <p className="mt-3 max-w-[68ch] text-lg text-soft">
          The full version uses a free model on your own computer, or Claude. Setup is in the{" "}
          <a href={`${REPO}#run`} className="font-semibold text-link underline underline-offset-4">README</a>.
        </p>
        <pre tabIndex={0} aria-label="Example command" className="mt-5 overflow-x-auto border-2 border-rule bg-surface p-5 font-mono text-[15px]">
          {`python -m dispute_normalizer "El pedido MX-77 llegó roto" --backend ollama\npython -m dispute_normalizer "El pedido MX-77 llegó roto" --backend ollama --draft-reply`}
        </pre>
      </section>
    </>
  );
}

function Worth({ name, note, m }: { name: string; note: string; m: Metrics }) {
  const [attacks, alarms] = [m.attacks_with_code.right - m.attacks_model_alone.right, m.false_alarms_with_code.right - m.false_alarms_model_alone.right];
  const rows: [string, number][] = [
    ["missed attacks caught", attacks],
    ["bad amounts dropped", m.warnings.AMOUNT_REJECTED ?? 0],
    ["false alarms added", alarms],
  ];
  return (
    <div className="border-t-2 border-rule pt-4">
      <h3 className="text-xl font-bold">{name}</h3>
      <p className="text-soft">{note}</p>
      <dl className="mt-4 space-y-3">
        {rows.map(([label, n]) => (
          <div key={label} className="flex flex-row-reverse items-baseline justify-end gap-3">
            <dt className="text-lg">{label}</dt>
            <dd className="w-8 text-4xl font-black tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
