import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/page-head";
import { savedOnly } from "@/lib/mode";
import { LiveDemo } from "./live";

export const metadata: Metadata = { title: "Live model" };

/** Only on your own computer. A web host cannot run the local model. */
export default function Page() {
  if (savedOnly) notFound();
  return (
    <>
      <PageHead title="Run the local model">
        Paste any message. The free model on this computer reads it, then the code checks the answer.
      </PageHead>
      <LiveDemo />
    </>
  );
}
