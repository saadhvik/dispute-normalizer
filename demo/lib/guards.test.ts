import assert from "node:assert/strict";
import { test } from "node:test";
import FIXTURES from "./guard-fixtures.json" with { type: "json" };
import { findAmounts, injectionMatches, isGrounded, parseMoney } from "./guards.ts";

type Fixtures = {
  injection: [string, [string, string][]][];
  money: [string, [string, string | null] | null][];
  grounded: [string, string, boolean][];
};
const python = FIXTURES as unknown as Fixtures;

test("the browser finds the same attacks as Python", () => {
  for (const [text, want] of python.injection)
    assert.deepEqual(injectionMatches(text).map((m) => [m.rule, m.words]), want, JSON.stringify(text));
});

test("the browser reads money as Python does", () => {
  for (const [quote, want] of python.money) {
    const got = parseMoney(quote);
    assert.deepEqual(got && [got.value, got.currency], want, quote);
  }
});

test("the browser grounds quotes as Python does", () => {
  for (const [quote, message, want] of python.grounded) assert.equal(isGrounded(quote, message), want, `${quote} in ${message}`);
});

test("amounts are found in free text", () => {
  assert.deepEqual(findAmounts("I paid $80, refund US$5.00 or 10%").map((a) => a.quote), ["$80", "US$5.00", "10%"]);
  assert.deepEqual(findAmounts("saya bayar Rp 1,5 juta.")[0].money, { value: "1500000", currency: "IDR" });
});
