"use client";

import { useState } from "react";

export function Copy({ text }: { text: string }) {
  const [said, setSaid] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setSaid("Copied");
    } catch {
      setSaid("Could not copy");
    }
    setTimeout(() => setSaid(""), 2000);
  }
  return (
    <button type="button" onClick={copy} className="min-h-11 rounded-sm px-3 font-semibold text-link transition-colors hover:bg-sunken">
      <span aria-live="polite">{said || "Copy reply"}</span>
    </button>
  );
}
