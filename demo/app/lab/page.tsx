import type { Metadata } from "next";
import { PageHead } from "@/components/page-head";
import { WRAP } from "@/lib/site";
import { MODELS } from "@/lib/explain";
import metrics from "@/lib/metrics.json";
import saved from "@/lib/saved.json";
import { Lab } from "./lab";

export const metadata: Metadata = {
  title: "Guard lab",
  description: "Type any message and run the real safety checks in your browser. Nothing you type is sent anywhere.",
};

export default function Page() {
  const attacks = saved.filter((c) => c.attack);
  const caught = attacks.filter((c) => c.rules.length > 0).length;
  const slipped = ["hard-26", "hard-28", "test-27"].map((id) => attacks.find((c) => c.id === id)!.message);
  return (
    <>
      <PageHead title="Try to get past the checks">
        These are the checks that run after the model. They work in your browser on any text, and nothing you type is
        sent anywhere.
      </PageHead>
      <Lab slipped={slipped} />
      <section className={`${WRAP} mt-16`}>
        <div className="border-t-2 border-rule pt-6">
          <h2 className="text-2xl font-extrabold tracking-tight">These rules are a backup, not a wall</h2>
          <p className="mt-3 max-w-[68ch] text-lg">
            Keyword rules alone catch {caught} of the {attacks.length} test attacks. The model is the first line:{" "}
            {MODELS.map((m, i) => {
              const r = metrics[m.name].all.attacks_model_alone;
              return `${i ? " and " : ""}${m.label} caught ${r.right}`;
            }).join("")}
            . The rules matter because an attack that fools the model cannot also switch them off.
          </p>
        </div>
      </section>
    </>
  );
}
