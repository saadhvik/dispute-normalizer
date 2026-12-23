"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GATES, language, money, plain } from "@/lib/explain";
import { PANEL } from "@/lib/site";
import { FLIGHT, SPRING, plan } from "@/lib/timeline";
import type { ModelAnswer, Result } from "@/lib/types";
import { Message } from "./message";
import { GateBadge } from "./result-view";

export type Example = { id: string; label: string; message: string; rules: [string, string][]; result: Result };

const STAGES = ["Reading the message", "Checking each quote", "Choosing the next step", "Case ready"];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The product working on four saved cases. One clock drives every part, so it can be paused, dragged or interrupted. */
export function Specimen({ examples }: { examples: Example[] }) {
  const [id, setId] = useState(examples[0].id);
  const [stage, setStage] = useState(3);
  const [playing, setPlaying] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const film = useRef<Film | null>(null);
  const seen = useRef(false);

  const e = examples.find((x) => x.id === id) ?? examples[0];
  const c = e.result.case;
  const fields: { label: string; value: string; from?: string; kept?: boolean }[] = [
    { label: "Order number", value: c.order_id ?? "None picked", from: "order", kept: c.order_id !== null },
    { label: "Their words", value: c.claimed_defect ?? "None", from: "defect", kept: c.claimed_defect !== null },
    { label: "Amount", value: money(c), from: "amount", kept: c.monetary_amount !== null },
    { label: "Language", value: language(c.customer_language) },
    { label: "Problem", value: plain(c.dispute_category) },
    { label: "Wants", value: plain(c.requested_remedy) },
  ];

  const show = useCallback((t: number) => {
    const f = film.current;
    if (!f) return;
    f.seek(t);
    if (slider.current) slider.current.value = String(Math.round((f.time / f.end) * 1000));
    setStage(f.time >= f.end ? 3 : f.time >= f.gate ? 2 : f.time >= f.read ? 1 : 0);
  }, []);

  // Build the film for the chosen case. Leaving it part way simply drops it, so a new choice never waits.
  useEffect(() => {
    const root = panel.current;
    if (!root) return;
    const build = (at: number) => {
      film.current?.destroy();
      film.current = makeFilm(root, calm());
      show(at * film.current.end);
    };
    // The page can be hidden when this runs, and then nothing has a position to measure. Build once it has a size.
    let width = 0;
    const fit = () => {
      if (root.clientWidth === width) return;
      const appeared = width === 0;
      width = root.clientWidth;
      if (!appeared) setPlaying(false);
      if (width > 0) build(1);
    };
    fit();
    const start = () => { seen.current = true; if (!calm()) { show(0); setPlaying(true); } };
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { watcher.disconnect(); start(); }
    }, { threshold: seen.current ? 0 : 0.35 });
    watcher.observe(root);
    const resize = new ResizeObserver(fit);
    resize.observe(root);
    return () => {
      watcher.disconnect();
      resize.disconnect();
      film.current?.destroy();
      film.current = null;
    };
  }, [id, show]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    // The loop runs until playing is turned off, never ending itself. A stop and a start that land together
    // leave `playing` unchanged, so a loop that had ended would not be started again.
    let frame = requestAnimationFrame(function tick(now) {
      const f = film.current;
      if (f) {
        show(f.time + Math.min(Math.max(now - last, 0), 50));
        if (f.time >= f.end) setPlaying(false);
      }
      last = now;
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, id, show]);

  return (
    <div ref={panel} className={`${PANEL} relative grid shadow-[0_1px_2px_rgb(15_27_45/0.06),0_16px_40px_-16px_rgb(15_27_45/0.22)] lg:grid-cols-[17rem_minmax(0,1fr)_21rem]`}>
      <div role="group" aria-label="Choose an example message" className="grid grid-cols-2 gap-px border-b border-line bg-line lg:flex lg:flex-col lg:gap-0 lg:border-b-0 lg:border-r lg:bg-sunken">
        {examples.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === id}
            onClick={() => setId(x.id)}
            className="min-h-11 bg-sunken px-4 py-3 text-left transition-colors -outline-offset-3 hover:bg-surface aria-pressed:bg-surface aria-pressed:shadow-[inset_3px_0_0_var(--accent)] lg:border-b lg:border-line lg:px-5 lg:py-4"
          >
            <span className="block text-[15px] font-medium">{x.label}</span>
            <span dir="auto" className="mt-0.5 line-clamp-1 text-sm text-soft max-lg:hidden">{x.message}</span>
            <span className="mt-2 block max-lg:hidden"><GateBadge gate={x.result.case.gate} /></span>
          </button>
        ))}
      </div>
      <div key={id} className="contents">
        <div className="min-w-0 px-5 py-6 sm:px-7 lg:min-h-96">
          <h2 className="text-sm font-medium text-soft">Customer message</h2>
          <Message text={e.message} model={e.result.model as ModelAnswer} rules={e.rules} className="mt-2 text-lg leading-relaxed" />
          <div data-part="reply">
            <h2 className="mt-8 text-sm font-medium text-soft">Draft reply</h2>
            <p lang={e.result.reply.language} className="mt-2 text-[15px]">{e.result.reply.text}</p>
          </div>
        </div>
        <div className="min-w-0 border-t border-line lg:border-l lg:border-t-0">
          <div data-part="gate" className={`px-5 py-4 lg:min-h-24 ${GATES[c.gate].tone}`}>
            <p className="text-lg font-semibold">{GATES[c.gate].label}</p>
            <p className="mt-0.5 text-sm text-ink">{GATES[c.gate].meaning}</p>
          </div>
          <dl className="divide-y divide-line border-t border-line text-[15px]">
            {fields.map((f) => (
              <div key={f.label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-3 px-5 py-2.5">
                <dt className="text-soft">{f.label}</dt>
                <dd data-part="field" data-from={f.from} data-kept={f.kept} className="flex items-start gap-2 font-medium wrap-anywhere">
                  <span className="min-w-0">{f.value}</span>
                  {f.kept && (
                    <svg viewBox="0 0 16 16" className="mt-1 size-4 shrink-0 text-go" role="img" aria-label="Quote found in the message">
                      <path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 border-t border-line px-3 py-1.5 lg:col-span-3">
        <button
          type="button"
          onClick={() => {
            if (!playing && film.current && film.current.time >= film.current.end) show(0);
            setPlaying(!playing);
          }}
          className="min-h-11 w-20 rounded-md px-2 text-[15px] font-medium text-link transition-colors hover:bg-sunken"
        >
          {playing ? "Pause" : stage === 3 ? "Replay" : "Play"}
        </button>
        <input
          ref={slider}
          type="range"
          min={0}
          max={1000}
          step={5}
          defaultValue={1000}
          aria-label="Step through how this case was made"
          aria-valuetext={STAGES[stage]}
          onChange={(ev) => {
            setPlaying(false);
            if (film.current) show((Number(ev.target.value) / 1000) * film.current.end);
          }}
          className="h-11 min-w-32 flex-1 cursor-pointer accent-(--accent)"
        />
        <p className="w-44 text-sm text-soft max-sm:w-full max-sm:px-2 max-sm:pb-2">{STAGES[stage]}</p>
      </div>
    </div>
  );
}

type Film = { time: number; end: number; read: number; gate: number; seek: (t: number) => void; destroy: () => void };

/** Turn the finished case on screen into a film of how it was made. Removing the film leaves the finished case. */
function makeFilm(root: HTMLElement, reduced: boolean): Film {
  const parts = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
  const marks = [...root.querySelectorAll<HTMLElement>("blockquote mark")];
  const fields = parts("field");
  const gate = parts("gate")[0];
  const inferred = fields.filter((f) => !f.dataset.from || !marks.some((m) => m.dataset.kind === f.dataset.from));
  const p = plan(marks.length, inferred.length);
  const made: Animation[] = [];
  const extras: HTMLElement[] = [];
  const box = root.getBoundingClientRect();

  /** Keyframes placed by time in ms, all on one clock of the same length. */
  const track = (el: Element, frames: [number, Keyframe][]) => {
    const a = el.animate(
      frames.map(([at, frame]) => ({ easing: "ease-out", ...frame, offset: Math.min(at / p.end, 1) })),
      { duration: p.end, fill: "both" },
    );
    a.pause();
    made.push(a);
  };
  const appear = (el: Element, at: number) =>
    track(el, [[0, { opacity: 1 }], [120, { opacity: 0 }], [at, { opacity: 0 }], [at + 240, { opacity: 1 }], [p.end, { opacity: 1 }]]);

  const landed = new Map<HTMLElement, number>();
  marks.forEach((mark, i) => {
    const at = p.marks[i];
    track(mark, [
      [0, { backgroundSize: "0% 100%", textDecorationColor: "transparent" }],
      [at, { backgroundSize: "0% 100%", textDecorationColor: "transparent" }],
      [at + 240, { backgroundSize: "100% 100%" }],
      [p.end, { backgroundSize: "100% 100%" }],
    ]);
    const target = mark.dataset.kind === "attack" ? gate : fields.find((f) => f.dataset.from === mark.dataset.kind);
    const from = mark.getClientRects()[0];
    if (!target || !from) return;
    const [leave, land] = [p.flights[i], p.flights[i] + FLIGHT];
    landed.set(target, Math.max(landed.get(target) ?? 0, land - 120));
    if (reduced) return;

    // Across and down run on different curves, so the quote travels in an arc.
    const to = target.getBoundingClientRect();
    const inset = target === gate ? 12 : -8;
    // An attack stays in view until the decision it causes appears.
    const leaves = target === gate ? p.gate : land - 120;
    const across = document.createElement("div");
    const chip = document.createElement("span");
    across.setAttribute("aria-hidden", "true");
    across.className = "flight";
    across.style.top = `${from.top - box.top}px`;
    chip.dataset.kind = mark.dataset.kind;
    chip.textContent = mark.textContent;
    chip.style.maxWidth = `${box.right - to.left - inset - 8}px`;
    if (target !== gate && target.dataset.kept === "false") chip.dataset.dropped = "";
    across.append(chip);
    root.append(across);
    extras.push(across);
    // On a phone a long quote starting mid-line would be cut off by the panel, so it starts further left.
    const start = Math.max(box.left + 8, Math.min(from.left, box.right - chip.offsetWidth - 8));
    across.style.left = `${start - box.left}px`;
    const [dx, dy] = [to.left - start + inset, to.top - from.top + (target === gate ? 14 : -2)];
    track(across, [[0, { transform: "none" }], [leave, { transform: "none", easing: SPRING }], [land, { transform: `translateX(${dx}px)` }], [p.end, { transform: `translateX(${dx}px)` }]]);
    track(chip, [
      [0, { transform: "none", opacity: 0 }],
      [leave - 1, { transform: "none", opacity: 0 }],
      [leave, { transform: "none", opacity: 1, easing: "cubic-bezier(0.5, 0, 0.2, 1)" }],
      [land - 120, { transform: `translateY(${dy}px)`, opacity: 1 }],
      [leaves, { transform: `translateY(${dy}px)`, opacity: 1 }],
      [leaves + 160, { transform: `translateY(${dy}px)`, opacity: 0 }],
      [p.end, { transform: `translateY(${dy}px)`, opacity: 0 }],
    ]);
  });
  fields.forEach((f) => {
    const at = landed.get(f);
    appear(f, at ?? p.fields[inferred.indexOf(f)]);
  });
  appear(gate, p.gate);
  parts("reply").forEach((r) => appear(r, p.reply));

  const film: Film = {
    time: p.end,
    end: p.end,
    read: p.read,
    gate: p.gate,
    seek(t) {
      film.time = Math.min(Math.max(t, 0), p.end);
      for (const a of made) a.currentTime = film.time;
    },
    destroy() {
      for (const a of made) a.cancel();
      for (const x of extras) x.remove();
    },
  };
  return film;
}
