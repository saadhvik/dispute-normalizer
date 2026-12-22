import assert from "node:assert/strict";
import { test } from "node:test";
import { locate, segments } from "./annotate.ts";

test("finds a quote whatever its case, accents, width or spacing", () => {
  const at = (m: string, q: string) => { const s = locate(m, q); return s && m.slice(...s); };
  assert.equal(at("Llegó  ROTA hoy", "llego rota"), "Llegó  ROTA");
  assert.equal(at("注文 ＪＰ－２４ の", "JP-24"), "ＪＰ－２４");
  assert.equal(at("order EN-1", "EN-2"), null);
});

test("highlights never lose or repeat text, and the first of two overlapping quotes wins", () => {
  const m = "EN-1 broke, refund $5";
  const parts = segments(m, [{ kind: "order", quote: "EN-1" }, { kind: "defect", quote: "EN-1 broke" }, { kind: "amount", quote: "$5" }]);
  assert.equal(parts.map((p) => p.text).join(""), m);
  assert.deepEqual(parts.filter((p) => p.kind).map((p) => p.kind), ["order", "amount"]);
});
