import assert from "node:assert/strict";
import { test } from "node:test";
import { analyzeSales } from "../../server/src/modules/reports/reports.analysis.js";

const order = (customer: string, quantity: number, day: string) => ({
  customer,
  totalAmount: quantity * 10,
  fulfilledAt: new Date(`${day}T12:00:00Z`),
  items: [{ productId: 1, quantity, unitPrice: 10 }],
});
const product = (id: number, stock: number) => ({
  id,
  name: `P${id}`,
  sku: `S${id}`,
  category: "Finished Good",
  stock,
});

test("sales analysis compares periods, groups customers and forecasts stock", () => {
  // 2026-01-05 is a Monday.
  const current = [order("Ada", 6, "2026-01-05"), order(" ada ", 3, "2026-01-06"), order("Bo", 1, "2026-01-06")];
  const previous = [order("Ada", 5, "2025-12-30")];
  const result = analyzeSales(current, previous, [product(1, 5), product(2, 8), product(3, 0)], 10);

  assert.deepEqual(result.comparison[0], { metric: "revenue", current: 100, previous: 50, change: 100 });
  assert.deepEqual(result.customers[0], { customer: "Ada", orders: 2, revenue: 90, share: 90 });
  assert.deepEqual(result.categories, [{ category: "Finished Good", units: 10, revenue: 100, share: 100 }]);
  assert.deepEqual(result.weekdays[0], { weekday: "Monday", orders: 1, revenue: 60 });
  assert.deepEqual(
    result.stock.map((row) => [row.sku, row.daysLeft, row.status]),
    [
      ["S1", 5, "Reorder soon"],
      ["S3", null, "Out of stock"],
      ["S2", null, "No sales"],
    ],
  );
});

test("sales analysis handles a period with no sales", () => {
  const result = analyzeSales([], [], [], 30);
  assert.equal(result.comparison[0].change, null);
  assert.deepEqual(result.customers, []);
});
