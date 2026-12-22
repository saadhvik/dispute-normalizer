"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { REPO, WRAP } from "@/lib/site";


const PAGES = [
  ["/queue", "Case queue"],
  ["/lab", "Guard lab"],
  ["/conversations", "Conversations"],
  ["/results", "Results"],
  ["/decisions", "Decisions"],
];

export function Header({ live }: { live: boolean }) {
  const path = usePathname();
  const pages = live ? [...PAGES, ["/live", "Live model"]] : PAGES;
  return (
    <header className="border-b border-line bg-surface">
      <div className={`${WRAP} flex flex-wrap items-center gap-x-8 lg:flex-nowrap`}>
        <Link href="/" className="flex min-h-14 items-center gap-2.5 text-lg font-extrabold tracking-tight">
          <Logo />
          Dispute Normalizer
        </Link>
        <nav aria-label="Main" className="-mx-2.5 flex flex-wrap pb-1 lg:mx-0 lg:ml-auto lg:pb-0">
          {pages.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className="flex min-h-11 shrink-0 items-center border-b-3 border-transparent px-2.5 text-[15px] font-medium text-soft transition-colors -outline-offset-2 hover:text-ink aria-[current=page]:border-link aria-[current=page]:text-ink lg:min-h-14"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
      <path d="M2 4h20v16H2z" fill="var(--field)" />
      <path d="m6.5 12 3.8 3.8L17.5 8.5" fill="none" stroke="#fff" strokeWidth="2.6" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="on-field mt-20 bg-field text-on-field">
      <div className="airmail" aria-hidden="true" />
      <div className={`${WRAP} flex flex-wrap justify-between gap-x-12 gap-y-6 py-10`}>
        <p className="max-w-[56ch] text-field-soft">
          A tested prototype. Every message on this site is made up, and every model answer is a saved run. Nothing here
          decides a refund.
        </p>
        <ul className="flex flex-wrap gap-x-6">
          <li>
            <a className="flex min-h-11 items-center underline underline-offset-4" href={REPO}>Code on GitHub</a>
          </li>
          <li>
            <a className="flex min-h-11 items-center underline underline-offset-4" href={`${REPO}/blob/main/docs/PRODUCT.md`}>
              Product brief
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
