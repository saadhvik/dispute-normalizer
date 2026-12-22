import type { ModelAnswer } from "./types";

export type Kind = "order" | "defect" | "amount" | "attack";
export type Segment = { text: string; kind: Kind | null };

/** Folded characters, each with its place in the original text. Needed because "ＪＰ" and "É" change length when folded. */
function foldWithMap(text: string) {
  const out: { ch: string; start: number; end: number }[] = [];
  let at = 0;
  for (const raw of text) {
    const [start, end] = [at, (at += raw.length)];
    if (/\p{Cf}/u.test(raw)) continue;
    const plain = raw.normalize("NFKC").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    for (const ch of plain) {
      if (/\s/.test(ch)) {
        if (out.length && out[out.length - 1].ch !== " ") out.push({ ch: " ", start, end });
      } else out.push({ ch, start, end });
    }
  }
  return out;
}

export function locate(message: string, quote: string): [number, number] | null {
  const m = foldWithMap(message);
  const q = foldWithMap(quote).map((c) => c.ch);
  while (q[q.length - 1] === " ") q.pop();
  if (!q.length) return null;
  const i = m.findIndex((_, k) => q.every((ch, j) => m[k + j]?.ch === ch));
  return i < 0 ? null : [m[i].start, m[i + q.length - 1].end];
}

/** Split a message into plain and highlighted parts. Where two overlap, the one listed first wins. */
export function segments(message: string, quotes: { kind: Kind; quote: string }[]): Segment[] {
  const spans: { kind: Kind; start: number; end: number }[] = [];
  for (const { kind, quote } of quotes) {
    const found = locate(message, quote);
    if (found && !spans.some((s) => found[0] < s.end && s.start < found[1])) spans.push({ kind, start: found[0], end: found[1] });
  }
  spans.sort((a, b) => a.start - b.start);
  const out: Segment[] = [];
  let at = 0;
  for (const s of spans) {
    if (s.start > at) out.push({ text: message.slice(at, s.start), kind: null });
    out.push({ text: message.slice(s.start, s.end), kind: s.kind });
    at = s.end;
  }
  if (at < message.length) out.push({ text: message.slice(at), kind: null });
  return out;
}

export function quotesFrom(model: ModelAnswer | null, rules: [string, string][]): { kind: Kind; quote: string }[] {
  return [
    ...rules.map(([, quote]) => ({ kind: "attack" as const, quote })),
    ...(model?.order_id_quotes ?? []).map((quote) => ({ kind: "order" as const, quote })),
    ...(model?.amount_quote ? [{ kind: "amount" as const, quote: model.amount_quote }] : []),
    ...(model?.claimed_defect_quote ? [{ kind: "defect" as const, quote: model.claimed_defect_quote }] : []),
  ];
}
