import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, plan } from "./timeline.ts";

test("nothing is routed until every quote has been checked", () => {
  for (const quotes of [0, 1, 3, 5]) {
    const p = plan(quotes, 4);
    for (const f of p.flights) assert.ok(f >= p.read && f + 620 <= p.gate);
    for (const m of p.marks) assert.ok(m < p.read);
    assert.ok(p.gate < p.reply && p.reply < p.end);
  }
});

test("every tile gets its own place, inside the width", () => {
  const items = Array.from({ length: 60 }, (_, i) => ({ id: String(i), group: i % 5 ? "a" : "b" }));
  for (const [width, columns] of [[1176, 3], [335, 1], [335, 2]]) {
    const { places, height } = arrange(items, ["a", "b"], width, columns, 34, 32);
    const all = Object.values(places);
    assert.equal(new Set(all.map((p) => `${p.x},${p.y}`)).size, 60);
    assert.ok(all.every((p) => p.x + 28 <= width && p.y + 28 <= height));
  }
});
