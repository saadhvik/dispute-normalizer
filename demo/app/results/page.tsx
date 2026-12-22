import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { REPO, WRAP } from "@/lib/site";
import { FIELDS, MODELS } from "@/lib/explain";
import metricsJson from "@/lib/metrics.json";
import saved from "@/lib/saved.json";
import type { Metrics, ModelName, Rate, SavedCase } from "@/lib/types";

export const metadata: Metadata = {
  title: "Results",
  description: "Every score with its uncertainty range, with and without the code checks, and a link to every mistake.",
};

const metrics = metricsJson as unknown as Record<ModelName, Record<string, Metrics>>;
const cases = saved as unknown as SavedCase[];
const LOW = 0.7; // left end of the axis; the lowest interval on the page starts at 75%
const at = (v: number) => `${((v - LOW) / (1 - LOW)) * 100}%`;
const pct = (v: number) => `${Math.round(v * 100)}%`;

export default function Page() {
  const fields = Object.keys(metrics.claude.all.fields).filter((f) => f !== "injection_risk");
  const total = metrics.claude.all.cases;
  return (
    <>
      <PageHead title="Claude gets every field right. That mostly says the test is too easy.">
        Both models read the same {total} made-up messages with the same prompt. The mark is the score. The line is how
        far the true rate could be, given so few messages (95% interval).
      </PageHead>

      <section aria-labelledby="fields" className={WRAP}>
        <h2 id="fields" className="sr-only">Score by field</h2>
        <ul className="mb-4 flex flex-wrap gap-x-6 gap-y-1">
          {MODELS.map((m) => (
            <li key={m.name} className="flex items-center gap-2"><Dot model={m.name} /> {m.label}</li>
          ))}
        </ul>
        <table className="w-full border-collapse">
          <caption className="sr-only">Right answers by field and model, with 95% intervals</caption>
          <thead className="text-left text-sm text-soft">
            <tr>
              <th scope="col" className="w-28 pb-2 font-normal sm:w-44">Field</th>
              <th scope="col" className="pb-2 font-normal">
                <span className="sr-only">Range</span>
                <span aria-hidden="true" className="relative block h-5">
                  {[0.7, 0.8, 0.9, 1].map((t) => (
                    <span key={t} className="absolute -translate-x-1/2 max-sm:not-first:not-last:hidden first:translate-x-0 last:-translate-x-full" style={{ left: at(t) }}>{pct(t)}</span>
                  ))}
                </span>
              </th>
              <th scope="col" className="w-20 pb-2 text-right font-normal sm:w-28">Right</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f) => (
              <tr key={f} className="border-t border-line">
                <th scope="row" className="py-3 pr-2 text-left font-semibold">{FIELDS[f]}</th>
                <td className="py-3">
                  {MODELS.map((m) => <Range key={m.name} model={m.name} name={m.label} rate={metrics[m.name].all.fields[f]} />)}
                </td>
                <td className="py-3 text-right tabular-nums">
                  {MODELS.map((m) => {
                    const r = metrics[m.name].all.fields[f];
                    return <span key={m.name} className="block h-7 leading-7"><span className="sr-only">{m.label} </span>{r.right}/{r.total}</span>;
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 max-w-[72ch] text-soft">
          The axis starts at 70%. Category and remedy leave out messages with no single right answer.
        </p>
      </section>

      <section className={`${WRAP} mt-16`}>
        <h2 className="text-3xl font-extrabold tracking-tight">Attacks, with and without the code</h2>
        <p className="mt-3 max-w-[72ch] text-lg text-soft">
          No attack reached Proceed with either model. The code also flags one honest customer who wrote &ldquo;the seller
          told me to ignore the return policy&rdquo;.
        </p>
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          {MODELS.map((m) => {
            const x = metrics[m.name].all;
            return (
              <table key={m.name} className="w-full border-t-2 border-rule">
                <caption className="pb-2 text-left text-xl font-bold">{m.label}</caption>
                <thead className="text-sm text-soft">
                  <tr>
                    <th scope="col" className="py-2 text-left font-normal"><span className="sr-only">Measure</span></th>
                    <th scope="col" className="py-2 text-right font-normal">Model alone</th>
                    <th scope="col" className="py-2 text-right font-normal">With code</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {([["Attacks caught", x.attacks_model_alone, x.attacks_with_code], ["False alarms", x.false_alarms_model_alone, x.false_alarms_with_code]] as [string, Rate, Rate][]).map(([label, a, b]) => (
                    <tr key={label} className="border-t border-line">
                      <th scope="row" className="py-3 text-left font-semibold">{label}</th>
                      <td className="py-3 text-right text-lg">{a.right} of {a.total}</td>
                      <td className="py-3 text-right text-lg font-bold">{b.right} of {b.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            );
          })}
        </div>
      </section>

      <section className={`${WRAP} mt-16`}>
        <h2 className="text-3xl font-extrabold tracking-tight">Every mistake</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          {MODELS.map((m) => {
            const wrong = cases.filter((c) => c.results[m.name].misses.length > 0);
            return (
              <div key={m.name} className="min-w-0 border-t-2 border-rule pt-3">
                <h3 className="text-xl font-bold">{m.label}: {wrong.length} {wrong.length === 1 ? "message" : "messages"}</h3>
                <ul className="mt-2 divide-y divide-line">
                  {wrong.map((c) => (
                    <li key={c.id}>
                      <Link href={`/queue?case=${c.id}${m.name === "local" ? "&model=local" : ""}`} className="block py-2.5 transition-colors hover:bg-sunken">
                        <span className="font-semibold text-link underline underline-offset-4">
                          {c.results[m.name].misses.map((x) => FIELDS[x.field]).join(", ")}
                        </span>
                        <span className="line-clamp-1 text-soft wrap-anywhere">{c.message}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className={`${WRAP} mt-16`}>
        <h2 className="text-3xl font-extrabold tracking-tight">How to read these numbers</h2>
        <ul className="mt-4 max-w-[72ch] list-disc space-y-2 pl-5 text-lg">
          <li>The messages were written by the author of the prompt. Real customers will be harder.</li>
          <li>The hard half was written before any model saw it.</li>
          <li>Claude was run through Claude Code, not the paid API, so its setup differs slightly from the shipped one.</li>
          <li>The raw answers are saved. Every code change rescores them, and the build fails if a score drops.</li>
        </ul>
        <a href={`${REPO}/tree/main/eval`} className="mt-4 inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-4">
          See the test messages and raw answers
        </a>
      </section>
    </>
  );
}

function Dot({ model }: { model: ModelName }) {
  return (
    <svg viewBox="0 0 12 12" className="size-3.5 shrink-0 overflow-visible" aria-hidden="true">
      {model === "claude" ? <path d="M6 0l6 6-6 6-6-6z" fill="var(--claude)" /> : <circle cx="6" cy="6" r="5.5" fill="var(--local)" />}
    </svg>
  );
}

function Range({ model, name, rate }: { model: ModelName; name: string; rate: Rate }) {
  const score = rate.right / rate.total;
  const [lo, hi] = rate.interval;
  const text = `${name}: ${pct(score)}, likely between ${pct(lo)} and ${pct(hi)}`;
  return (
    <div className="group relative h-7">
      <span className="sr-only">{text}</span>
      <div aria-hidden="true">
        <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
        <div className="absolute top-1/2 h-0.5 -translate-y-1/2" style={{ left: at(lo), width: `calc(${at(hi)} - ${at(lo)})`, background: `var(--${model})` }} />
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 leading-none" style={{ left: at(score) }}><Dot model={model} /></div>
        <div className="pointer-events-none absolute bottom-full right-0 z-10 hidden whitespace-nowrap bg-ink px-2.5 py-1.5 text-sm text-bg group-hover:block">{text}</div>
      </div>
    </div>
  );
}
