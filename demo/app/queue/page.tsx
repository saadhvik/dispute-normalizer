import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/page-head";
import { WRAP } from "@/lib/site";
import { Queue } from "./queue";

export const metadata: Metadata = {
  title: "Case queue",
  description: "All 60 test messages as a support queue, with both models' saved answers and every mistake marked.",
};

export default function Page() {
  return (
    <>
      <PageHead title="Case queue">
        All 60 test messages, with the ones that need a person first. The answers are saved from real model runs, and
        each case shows where the model was wrong.
      </PageHead>
      <Suspense fallback={<p className={`${WRAP} min-h-dvh text-soft`}>Loading the queue…</p>}>
        <Queue />
      </Suspense>
    </>
  );
}
