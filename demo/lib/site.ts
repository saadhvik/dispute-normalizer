// Plain values live here, not in a "use client" file: a server page would get a reference to them instead of the text.
export const REPO = "https://github.com/saadhvik/dispute-normalizer";
export const WRAP = "mx-auto w-full max-w-[1240px] px-5 sm:px-8";

// Shared styles, so every page uses the same buttons, panels and headings.
export const BUTTON = "inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-5 font-medium text-on-accent transition hover:bg-accent-strong active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";
export const BUTTON_ALT = "inline-flex min-h-11 items-center justify-center rounded-md border border-control bg-surface px-5 font-medium text-ink transition active:scale-[0.98] hover:bg-sunken";
export const CHIP = "min-h-11 rounded-md border border-line-strong bg-surface px-3.5 text-[15px] text-ink transition-colors hover:bg-sunken aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:font-medium aria-pressed:text-link";
export const PANEL = "overflow-hidden rounded-lg border border-line-strong bg-surface";
export const FIELD = "rounded-md border border-control bg-surface text-base";
export const H2 = "text-[1.75rem] font-semibold leading-tight tracking-[-0.015em] sm:text-[2.125rem]";
export const H3 = "text-lg font-semibold";
export const LINK = "inline-flex min-h-11 items-center font-medium text-link underline decoration-1 underline-offset-4 hover:decoration-2";
