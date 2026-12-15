import assert from "node:assert/strict";
import { test } from "node:test";
import { orderCsvRows } from "../../src/features/orders/orderCsv.js";
import { describeDiscount, endOfDay, promoState, startOfDay } from "../../src/features/promotions/promoText.js";

const now = new Date("2026-06-15T12:00:00Z");
const promo = { active: true, startsAt: null, endsAt: null, maxUses: null, usedCount: 0 };

test("a promo code says what it takes off", () => {
  assert.equal(describeDiscount({ type: "PERCENT", value: 10 }), "10% off");
  assert.equal(describeDiscount({ type: "FIXED", value: 5 }), "$5.00 off");
});

test("a promo code is live, switched off, not started, expired or used up", () => {
  assert.equal(promoState(promo, now), "LIVE");
  assert.equal(promoState({ ...promo, active: false }, now), "OFF");
  assert.equal(promoState({ ...promo, startsAt: "2026-07-01T00:00:00Z" }, now), "SCHEDULED");
  assert.equal(promoState({ ...promo, endsAt: "2026-06-01T00:00:00Z" }, now), "EXPIRED");
  assert.equal(promoState({ ...promo, maxUses: 3, usedCount: 3 }, now), "USED_UP");
  assert.equal(promoState({ ...promo, maxUses: 3, usedCount: 2 }, now), "LIVE");
});

test("the last day of a code counts in full", () => {
  assert.equal(startOfDay(""), null);
  assert.equal(endOfDay(""), null);
  assert.ok(new Date(endOfDay("2026-06-30")) > new Date(startOfDay("2026-06-30")));
  assert.ok(new Date(endOfDay("2026-06-30")) - new Date(startOfDay("2026-06-30")) > 86_000_000);
});

test("the order export shows the promo code and the discount", () => {
  const items = [{ productName: "Chair", sku: "FG1", quantity: 1, unitPrice: 10 }];
  const [row] = orderCsvRows([
    {
      id: 1,
      createdAt: "2026-01-02T12:00:00Z",
      customer: "Ada",
      status: "OPEN",
      discountCode: "SAVE",
      discountAmount: 2,
      items,
    },
  ]);
  assert.equal(row.discountCode, "SAVE");
  assert.equal(row.discountAmount, "2.00");
});
