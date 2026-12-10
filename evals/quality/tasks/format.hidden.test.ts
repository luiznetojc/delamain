import assert from "node:assert/strict";
import { it } from "node:test";
import { formatCents } from "../src/invoice.ts";

it("formats thousands and cents", () => { assert.equal(formatCents(297000), "$2,970.00"); assert.equal(formatCents(123456789), "$1,234,567.89"); });
it("pads small amounts", () => { assert.equal(formatCents(5), "$0.05"); assert.equal(formatCents(50), "$0.50"); assert.equal(formatCents(0), "$0.00"); });
it("formats negatives with a leading minus", () => { assert.equal(formatCents(-1999), "-$19.99"); assert.equal(formatCents(-100000), "-$1,000.00"); });
it("rejects non-integers", () => { for (const bad of [1.5, NaN, Infinity]) assert.throws(() => formatCents(bad)); });
