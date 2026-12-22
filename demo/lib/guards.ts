import RULES from "./rules.json" with { type: "json" };

// The same checks as src/dispute_normalizer/guards.py, so visitors can run them on any text without a server.
// The patterns are not copied: rules.json is exported from Python. guards.test.ts compares the two on every case.

export type RuleName = keyof typeof RULES.injection;
export type Match = { rule: RuleName; words: string };
export type Money = { value: string; currency: string | null };

// Python's \b, \w and \d know every script. JavaScript's only know ASCII.
const WORD = "[\\p{L}\\p{N}_]";
const EDGE = `(?:(?<=${WORD})(?!${WORD})|(?<!${WORD})(?=${WORD}))`;
const compile = (pattern: string, flags = "u") => new RegExp(pattern.replaceAll("\\b", EDGE), flags);

const INJECTION = Object.entries(RULES.injection).map(([rule, p]) => ({ rule: rule as RuleName, re: compile(p) }));
const CURRENCIES = RULES.currencies.map(([p, code]) => ({ re: compile(String(p), "iu"), code: String(code) }));
const MULTIPLIERS = RULES.multipliers.map(([p, n]) => ({ re: compile(`^\\s*(?:${p})\\b`), zeros: String(n).length - 1 }));

export function clean(text: string): string {
  return text.normalize("NFKC").replace(/\p{Cf}/gu, "").replace(/\s+/g, " ").trim();
}

function fold(text: string): string {
  return clean(text).toLowerCase().replaceAll("ß", "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

const trimEnds = (s: string) => s.replace(/^[ \n.!?]+|[ \n.!?]+$/g, "");

/** Every rule that fires, with the words that set it off. */
export function injectionMatches(text: string): Match[] {
  const lines = text.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/).map(fold).join("\n");
  const found = INJECTION.flatMap(({ rule, re }) => {
    const m = re.exec(lines);
    return m ? [{ rule, words: trimEnds(m[0]) }] : [];
  });
  if (!found.some((f) => f.rule === "OVERRIDE_RULES")) {
    const m = INJECTION.find((r) => r.rule === "OVERRIDE_RULES")!.re.exec(fold(text));
    if (m) found.unshift({ rule: "OVERRIDE_RULES", words: m[0] });
  }
  return found;
}

/** True if the quote appears in the message as whole tokens, so 123 does not match 12345. */
export function isGrounded(quote: string, message: string): boolean {
  const q = fold(quote);
  if (!q) return false;
  const before = /^[a-z0-9]/.test(q) ? "(?<![a-z0-9])" : "";
  const after = /[a-z0-9]$/.test(q) ? "(?![a-z0-9])" : "";
  return new RegExp(before + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + after).test(fold(message));
}

const asciiDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));

/** One clear amount, or null. Works on text, never on floating point numbers. */
export function parseMoney(raw: string): Money | null {
  const quote = asciiDigits(clean(raw));
  if (quote.includes("%")) return null;
  const numbers = quote.match(/\d(?:[\d.,' ]*\d)?/g) ?? [];
  if (numbers.length !== 1) return null;
  let n = numbers[0].replace(/[' ]/g, "");
  const seps = [...n].filter((c) => c === "." || c === ",");
  if (new Set(seps).size === 2) {
    const decimal = seps[seps.length - 1];
    if (seps.filter((c) => c === decimal).length > 1) return null;
    n = n.replaceAll(decimal === "." ? "," : ".", "").replace(decimal, ".");
  } else if (seps.length) {
    const cut = n.lastIndexOf(seps[0]);
    const [head, tail] = [n.slice(0, cut), n.slice(cut + 1)];
    if (tail.length === 3 && !head.startsWith("0")) n = n.replaceAll(seps[0], "");
    else if (seps.length === 1) n = `${head}.${tail}`;
    else return null;
  }
  n = n.replace(/^0+(?=\d)/, "");
  const rest = fold(quote.slice(quote.indexOf(numbers[0]) + numbers[0].length));
  const zeros = MULTIPLIERS.find((m) => m.re.test(rest))?.zeros;
  if (zeros) {
    const [whole, part = ""] = n.split(".");
    const digits = part.padEnd(zeros, "0");
    n = `${whole}${digits.slice(0, zeros)}`.replace(/^0+(?=\d)/, "");
    const left = digits.slice(zeros).replace(/0+$/, "");
    if (left) n += `.${left}`;
  }
  return { value: n, currency: CURRENCIES.find((c) => c.re.test(quote))?.code ?? null };
}

/** Phrases in free text that could be an amount: a number with a currency next to it. */
export function findAmounts(text: string): { quote: string; money: Money | null }[] {
  const near = /(?:(?:US|R|MX)?\$|€|£|\bRp|\b(?:USD|BRL|IDR|MXN|EUR|GBP))\s?\d(?:[\d.,' ]*\d)?(?:\s?(?:juta|jt|ribu|rb|mil|million|k)\b)?|\d(?:[\d.,']*\d)?\s?(?:€|£|%|(?:USD|BRL|IDR|MXN|EUR|GBP|euros?)\b)/giu;
  return [...new Set(clean(text).match(near) ?? [])].map((quote) => ({ quote, money: parseMoney(quote) }));
}
