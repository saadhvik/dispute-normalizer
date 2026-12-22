"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { REPO, WRAP } from "@/lib/site";
import { Logo } from "./logo";

const PAGES = [
  ["/queue", "Case queue"],
  ["/lab", "Guard lab"],
  ["/conversations", "Conversations"],
  ["/results", "Results"],
  ["/decisions", "Decisions"],
];

export function Header({ live }: { live: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const pages = live ? [...PAGES, ["/live", "Live model"]] : PAGES;
  return (
    <header
      className="sticky top-0 z-20 border-b border-line bg-surface"
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
    >
      <div className={`${WRAP} flex flex-wrap items-center lg:flex-nowrap lg:gap-6 xl:gap-10`}>
        <Link href="/" onClick={() => setOpen(false)} className="flex min-h-16 shrink-0 items-center gap-2.5 whitespace-nowrap text-[17px] font-semibold tracking-[-0.01em]">
          <Logo />
          Dispute Normalizer
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="main-menu"
          onClick={() => setOpen(!open)}
          className="ml-auto min-h-11 rounded-md border border-line-strong px-4 text-[15px] font-medium lg:hidden"
        >
          {open ? "Close" : "Menu"}
        </button>
        <nav
          id="main-menu"
          aria-label="Main"
          className={`${open ? "flex" : "hidden"} w-full flex-col border-t border-line py-2 lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:border-0 lg:py-0`}
        >
          {pages.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={path === href ? "page" : undefined}
              className="flex min-h-12 items-center whitespace-nowrap text-[15px] text-soft transition-colors -outline-offset-2 hover:text-ink aria-[current=page]:font-medium aria-[current=page]:text-ink lg:min-h-16 lg:border-y-2 lg:border-transparent lg:px-3 lg:aria-[current=page]:border-b-accent"
            >
              {label}
            </Link>
          ))}
          <a href={REPO} className="flex min-h-12 items-center whitespace-nowrap text-[15px] font-medium text-link hover:underline hover:underline-offset-4 lg:ml-auto lg:min-h-16">
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}

const COLUMNS: [string, [string, string][]][] = [
  ["Product", [["/queue", "Case queue"], ["/lab", "Guard lab"], ["/conversations", "Conversations"]]],
  ["Evidence", [["/results", "Results"], ["/decisions", "Decisions"], [`${REPO}/tree/main/eval`, "Test messages"]]],
  ["Developers", [[REPO, "Source code"], [`${REPO}#run`, "Setup guide"], [`${REPO}/blob/main/docs/PRODUCT.md`, "Product brief"]]],
];

export function Footer() {
  return (
    <footer className="on-dark mt-24 bg-navy text-on-navy">
      <div className={`${WRAP} grid gap-x-10 gap-y-10 py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
        <div>
          <p className="flex items-center gap-2.5 text-[17px] font-semibold"><Logo /> Dispute Normalizer</p>
          <p className="mt-4 max-w-[44ch] text-[15px] text-navy-soft">
            A tested prototype. Every customer message on this site is made up, and the model answers are saved from real
            runs. Nothing here decides a refund.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
          {COLUMNS.map(([title, links]) => (
            <div key={title}>
              <h2 className="text-[15px] font-semibold">{title}</h2>
              <ul className="mt-2">
                {links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="flex min-h-11 items-center text-[15px] text-navy-soft transition-colors hover:text-on-navy hover:underline hover:underline-offset-4 lg:min-h-9">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
