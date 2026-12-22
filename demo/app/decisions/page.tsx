import type { Metadata } from "next";
import { PageHead } from "@/components/page-head";
import { REPO, WRAP } from "@/lib/site";

export const metadata: Metadata = {
  title: "Decisions",
  description: "What was built, what was left out on purpose, what is not proven, and what comes next.",
};

const DECISIONS = [
  ["The model quotes. Code decides.", "The model must return exact words from the message. If a quote is not there, it is dropped. An invented order number cannot reach a case.", "Some correct readings are lost when the model rewords them."],
  ["Code can raise the attack flag, never lower it", "A model under attack cannot be trusted to judge the attack, so talking it out of the flag does nothing.", "One honest customer in 48 is sent to a person."],
  ["Known false alarm, kept", "Letting “the seller told me to ignore the policy” through would give attackers the same sentence to hide behind.", "A needless review, which is cheaper than a wrong refund."],
  ["Two orders, no guess", "When a message names two orders, none is picked and the customer is asked.", "One more message for the customer."],
  ["Replies are fixed templates", "They cannot promise a refund, and they never tell an attacker what was noticed.", "They sound plain, and native speakers have not checked the translations."],
  ["No live model on this site", "It would cost money on every visit and invite abuse. The checks need no model, so those run for real.", "You need to install it to try your own message end to end."],
];
const NEXT = [
  ["Real, anonymised messages", "Every number here comes from messages written by the author. Nothing else matters as much."],
  ["Native speakers review the replies", "Six languages, four templates."],
  ["More attacks, written by someone else", "Twelve is not enough to claim safety."],
  ["A timed trial with support agents", "Nobody knows yet whether this saves time."],
];
const NOT_BUILT = [
  ["Automatic refunds", "Anything that moves money needs its own checks."],
  ["A savings calculator", "There is no measured saving to put in it."],
  ["Reading photos", "The case records that a customer says they have photos. It does not look at them."],
];

export default function Page() {
  return (
    <>
      <PageHead title="What was decided, and what it cost">
        Support teams get order disputes in many languages. A model can read them, but it can also invent an order
        number or be talked into a refund. These choices come from that.
      </PageHead>
      <section aria-label="Decisions" className={WRAP}>
        <ul className="border-t-2 border-rule">
          {DECISIONS.map(([title, why, cost]) => (
            <li key={title} className="grid gap-x-10 gap-y-2 border-b border-line py-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,4fr)]">
              <h2 className="text-xl font-bold">{title}</h2>
              <p>{why}</p>
              <p className="text-soft"><strong className="text-ink">Cost:</strong> {cost}</p>
            </li>
          ))}
        </ul>
      </section>
      <div className={`${WRAP} mt-16 grid gap-x-14 gap-y-12 md:grid-cols-2`}>
        <section>
          <h2 className="text-3xl font-extrabold tracking-tight">Next, in this order</h2>
          <ol className="mt-5 list-decimal space-y-4 pl-6 text-lg marker:font-bold">
            {NEXT.map(([what, why]) => <li key={what} className="pl-1"><strong>{what}</strong><span className="block text-soft">{why}</span></li>)}
          </ol>
        </section>
        <section>
          <h2 className="text-3xl font-extrabold tracking-tight">Left out on purpose</h2>
          <ul className="mt-5 space-y-4 text-lg">
            {NOT_BUILT.map(([what, why]) => <li key={what}><strong>{what}</strong><span className="block text-soft">{why}</span></li>)}
          </ul>
          <a href={`${REPO}/blob/main/docs/PRODUCT.md`} className="mt-5 inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-4">
            Read the full product brief
          </a>
        </section>
      </div>
    </>
  );
}
