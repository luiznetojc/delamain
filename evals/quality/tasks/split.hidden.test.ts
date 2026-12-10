import assert from "node:assert/strict";
import { it } from "node:test";
import { splitCents } from "../src/invoice.ts";

it("matches the documented examples", () => { assert.deepEqual(splitCents(1000, 3), [334, 333, 333]); assert.deepEqual(splitCents(10, 4), [3, 3, 2, 2]); });
it("always sums exactly, differs by at most 1, larger first", () => {
  for (const [t, p] of [[1, 1], [7, 7], [5, 9], [99999, 13], [0, 3]] as const) {
    const r = splitCents(t, p);
    assert.equal(r.length, p);
    assert.equal(r.reduce((a, b) => a + b, 0), t);
    assert.ok(Math.max(...r) - Math.min(...r) <= 1);
    assert.deepEqual([...r].sort((a, b) => b - a), r);
  }
});
it("rejects invalid input", () => {
  for (const [t, p] of [[-1, 2], [1.5, 2], [10, 0], [10, -1], [10, 1.5]]) assert.throws(() => splitCents(t, p));
});
