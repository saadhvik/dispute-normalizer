import type { ReactNode } from "react";
import { WRAP } from "@/lib/site";

export function PageHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={`${WRAP} pb-8 pt-10 sm:pt-14`}>
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-4 max-w-[68ch] text-lg text-soft">{children}</p>
    </div>
  );
}
