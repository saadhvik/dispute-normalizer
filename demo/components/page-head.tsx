import type { ReactNode } from "react";
import { WRAP } from "@/lib/site";

export function PageHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-10 border-b border-line bg-sunken">
      <div className={`${WRAP} py-10 sm:py-14`}>
        <h1 className="text-[2.125rem] font-semibold tracking-[-0.02em] sm:text-[2.75rem]">{title}</h1>
        <p className="mt-4 max-w-[70ch] text-lg text-soft">{children}</p>
      </div>
    </div>
  );
}
