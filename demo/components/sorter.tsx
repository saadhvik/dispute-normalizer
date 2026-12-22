"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CHIP, LINK, PANEL } from "@/lib/site";
import { GATES } from "@/lib/explain";
import { arrange } from "@/lib/timeline";
import type { Gate } from "@/lib/types";
import { GateBadge } from "./result-view";

export type Tile = { id: string; message: string; language: string; gate: Gate; attack: boolean };
type View = "all" | "gate" | "language";

const VIEWS: [View, string][] = [["all", "As one list"], ["gate", "By next step"], ["language", "By language"]];
const FILL: Record<Gate, string> = { HUMAN_REVIEW: "bg-stop", ASK_CUSTOMER: "bg-ask", PROCEED: "bg-go" };
const [STEP, LABEL] = [34, 34];

/** Every test message as a tile. Changing the view moves the same tiles, so you can follow one. */
export function Sorter({ tiles }: { tiles: Tile[] }) {
  const [view, setView] = useState<View>("all");
  const [width, setWidth] = useState(1176);
  const [picked, setPicked] = useState(tiles.find((t) => t.attack)?.id ?? tiles[0].id);
  const [hovered, setHovered] = useState<string | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const size = new ResizeObserver(() => { if (el.clientWidth > 0) setWidth(el.clientWidth); });
    size.observe(el);
    // Sort once, when it is first in view, unless the visitor already chose a view.
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      if (!touched.current) setView("gate");
    }, { threshold: 0.6 });
    watcher.observe(el);
    return () => { size.disconnect(); watcher.disconnect(); };
  }, []);

  const wide = width >= 900;
  const count = (l: string) => tiles.filter((t) => t.language === l).length;
  const languages = [...new Set(tiles.map((t) => t.language))].sort((a, b) => count(b) - count(a) || a.localeCompare(b));
  const layout = (v: View) => {
    const groups = v === "all" ? ["all"] : v === "gate" ? Object.keys(GATES) : languages;
    const columns = v === "all" ? 1 : v === "gate" ? (wide ? 3 : 1) : wide ? 5 : 2;
    const items = tiles.map((t) => ({ id: t.id, group: v === "all" ? "all" : v === "gate" ? t.gate : t.language }));
    return { groups, items, ...arrange(items, groups, width, columns, STEP, LABEL) };
  };
  const now = layout(view);
  // The first two views share a height, so the opening sort moves nothing below it.
  const height = view === "language" ? now.height : Math.max(layout("all").height, layout("gate").height);
  const name = (g: string) => (view === "all" ? "All messages" : view === "gate" ? GATES[g as Gate].label : g);
  // Hovering only previews, so crossing other tiles on the way to the link does not change where it goes.
  const current = tiles.find((t) => t.id === (hovered ?? picked))!;

  // One tab stop for all tiles. Arrow keys go to the nearest tile in that direction.
  function move(e: KeyboardEvent) {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way) return;
    e.preventDefault();
    const at = now.places[picked];
    let best: [string, number] | null = null;
    for (const [id, p] of Object.entries(now.places)) {
      const [dx, dy] = [p.x - at.x, p.y - at.y];
      const [ahead, aside] = way[0] ? [dx * way[0], Math.abs(dy)] : [dy * way[1], Math.abs(dx)];
      if (ahead < 1) continue;
      const cost = ahead + aside * 3;
      if (!best || cost < best[1]) best = [id, cost];
    }
    if (!best) return;
    setHovered(null);
    setPicked(best[0]);
    area.current?.querySelector<HTMLElement>(`[data-id="${best[0]}"]`)?.focus();
  }

  return (
    <div>
      <div role="group" aria-label="Group the messages" className="flex flex-wrap gap-2">
        {VIEWS.map(([v, label]) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => { touched.current = true; setView(v); }} className={CHIP}>
            {label}
          </button>
        ))}
      </div>
      <div className={`${PANEL} mt-4 grid items-center gap-x-8 gap-y-2 px-5 py-4 md:grid-cols-[minmax(0,1fr)_auto]`}>
        <div className="min-w-0">
          <p className="flex flex-wrap content-start items-center gap-x-3 gap-y-1 text-sm max-sm:min-h-13 text-soft">
            <GateBadge gate={current.gate} /> {current.language}{current.attack && ", written as an attack"}
          </p>
          <p dir="auto" className="mt-2 line-clamp-2 min-h-13 wrap-anywhere">{current.message}</p>
        </div>
        <Link href={`/queue?case=${current.id}`} className={LINK}>Open this case</Link>
      </div>
      <div ref={area} role="group" aria-label="Test messages. Use the arrow keys to move between them." onKeyDown={move} onPointerLeave={() => setHovered(null)} className="relative mt-8" style={{ height }}>
        {now.groups.map((g) => (
          <p key={`${view}-${g}`} className="sorter-label absolute left-0 top-0 whitespace-nowrap text-[15px] font-medium" style={{ transform: `translate(${now.labels[g].x}px, ${now.labels[g].y}px)` }}>
            {name(g)} <span className="tabular-nums text-soft">{now.items.filter((i) => i.group === g).length}</span>
          </p>
        ))}
        {tiles.map((t, i) => (
          <button
            key={t.id}
            type="button"
            data-id={t.id}
            tabIndex={t.id === picked ? 0 : -1}
            aria-pressed={t.id === picked}
            aria-label={`${GATES[t.gate].label}, ${t.language}: ${t.message.slice(0, 80)}`}
            onClick={() => setPicked(t.id)}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovered(t.id); }}
            className={`sorter-tile absolute left-0 top-0 size-7 rounded ${FILL[t.gate]}`}
            style={{ transform: `translate(${now.places[t.id].x}px, ${now.places[t.id].y}px)`, transitionDelay: `${i * 5}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
