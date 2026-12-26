import type { Metadata } from "next";
import { PageHead } from "@/components/page-head";
import { H2, H3, LINK, REPO, WRAP } from "@/lib/site";

export const metadata: Metadata = {
  title: "Decisions",
  description: "What was built, what was left out on purpose, what is not proven, and what comes next.",
};

const DECISIONS = [
  ["The model quotes. Code decides.", "The model must return exact words from the message. If a quote is not there, it is dropped. An invented order number cannot reach a case.", "Some correct readings are lost when the model rewords them."],
  ["Two checks must agree on an attack", "A flag from the keyword rules always stays. The local model’s own flag is dropped only when a sentence-by-sentence check and a small trained detector both find an ordinary customer. An attack the model missed is flagged only when both see it.", "On 61 real complaints, 4 honest customers are still sent to a person. Before, it was 16."],
  ["Known false alarm, kept", "Letting “the seller told me to ignore the policy” through would give attackers the same sentence to hide behind.", "A needless review, which is cheaper than a wrong refund."],
  ["Two orders, no guess", "When a message names two orders, none is picked and the customer is asked.", "One more message for the customer."],
  ["Replies are fixed templates", "They cannot promise a refund, and they never tell an attacker what was noticed.", "They sound plain, and native speakers have not checked the translations."],
  ["No live model on this site", "It would cost money on every visit and invite abuse. The checks need no model, so those run for real.", "You need to install it to try your own message end to end."],
];
const NEXT = [
  ["Real, anonymised messages", "The scores on the Results page come from messages written by the author. A first test on real complaints is in the README."],
  ["Native speakers review the replies", "Six languages, four templates."],
  ["More attacks, written by someone else", "In the last test, 6 of 49 still got past the local model with every check on. Those were written with Claude, so an outsider’s would be a fairer test."],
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
      <PageHead title="Product decisions">
        Support teams get order disputes in many languages. A model can read them, but it can also invent an order
        number or be talked into a refund. These choices come from that.
      </PageHead>
      <section aria-label="Decisions" className={WRAP}>
        <ul className="border-t border-line-strong">
          {DECISIONS.map(([title, why, cost]) => (
            <li key={title} className="grid gap-x-10 gap-y-2 border-b border-line py-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,4fr)]">
              <h2 className={H3}>{title}</h2>
              <p>{why}</p>
              <p className="text-soft"><strong className="font-medium text-ink">Cost:</strong> {cost}</p>
            </li>
          ))}
        </ul>
      </section>
      <div className={`${WRAP} mt-20 grid gap-x-14 gap-y-12 md:grid-cols-2`}>
        <section>
          <h2 className={H2}>Next, in this order</h2>
          <ol className="mt-5 list-decimal space-y-4 pl-6 text-lg marker:text-soft">
            {NEXT.map(([what, why]) => <li key={what} className="pl-1"><strong className="font-semibold">{what}</strong><span className="block text-soft">{why}</span></li>)}
          </ol>
        </section>
        <section>
          <h2 className={H2}>Left out on purpose</h2>
          <ul className="mt-5 space-y-4 text-lg">
            {NOT_BUILT.map(([what, why]) => <li key={what}><strong className="font-semibold">{what}</strong><span className="block text-soft">{why}</span></li>)}
          </ul>
          <a href={`${REPO}/blob/main/docs/PRODUCT.md`} className={`${LINK} mt-5`}>
            Read the full product brief
          </a>
        </section>
      </div>
    </>
  );
}
