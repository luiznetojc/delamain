import assert from "node:assert/strict";
import { it } from "node:test";
import { calculateInvoiceTotalCents as f } from "../src/invoice.ts";

const L = [{ description: "a", quantity: 3, unitPriceCents: 1000 }];
it("keeps existing behaviour without a discount", () => { assert.equal(f(L), 3300); assert.equal(f(L, 0), 3000); });
it("applies the discount before tax", () => assert.equal(f(L, 1000, 1000), 2970));
it("accepts the 0 and 10000 boundaries", () => { assert.equal(f(L, 1000, 0), 3300); assert.equal(f(L, 1000, 10000), 0); });
it("rounds the discount to whole cents", () => assert.equal(f([{ description: "x", quantity: 1, unitPriceCents: 333 }], 0, 5000), 166));
it("rejects invalid discounts", () => { for (const bad of [-1, 10001, NaN, Infinity]) assert.throws(() => f(L, 1000, bad)); });
it("still rejects negative lines", () => assert.throws(() => f([{ description: "n", quantity: -1, unitPriceCents: 1 }], 1000, 0)));
