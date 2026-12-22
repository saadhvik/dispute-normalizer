import { quotesFrom, segments, type Kind } from "@/lib/annotate";
import type { ModelAnswer } from "@/lib/types";

const KINDS: Record<Kind, string> = { order: "Order number", defect: "Defect", amount: "Amount", attack: "Set off a rule" };

/** A customer message with the quotes the model pointed at, and any words that set off a rule. */
export function Message({ text, model, rules = [], className = "" }: {
  text: string;
  model: ModelAnswer | null;
  rules?: [string, string][];
  className?: string;
}) {
  const parts = segments(text, quotesFrom(model, rules));
  const used = (Object.keys(KINDS) as Kind[]).filter((k) => parts.some((p) => p.kind === k));
  return (
    <div>
      <blockquote dir="auto" className={`whitespace-pre-wrap break-words ${className}`}>
        {parts.map((p, i) => (p.kind ? <mark key={i} data-kind={p.kind}>{p.text}</mark> : p.text))}
      </blockquote>
      {used.length > 0 && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft">
          {used.map((k) => (
            <span key={k}><mark data-kind={k} className="text-ink">{KINDS[k]}</mark></span>
          ))}
        </p>
      )}
    </div>
  );
}
