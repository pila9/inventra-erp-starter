import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSalesOrder } from "../../server/src/modules/orders/orders.schema.js";
import { parseProductionOrder } from "../../server/src/modules/production/production.schema.js";
import { parseProduct } from "../../server/src/modules/products/products.schema.js";
import { parseReportDate, summarizeSales } from "../../server/src/modules/reports/reports.service.js";
import { parseUserAccount } from "../../server/src/modules/users/users.schema.js";

test("parseProduct trims text and applies numeric defaults", () => {
  const product = parseProduct({ name: " Chair ", sku: " C1 ", category: "Finished Good", unitPrice: 5 });
  assert.deepEqual(product, {
    name: "Chair",
    sku: "C1",
    category: "Finished Good",
    incoming: 0,
    stock: 0,
    unitPrice: 5,
    lowStockThreshold: 5,
  });
});

test("order line items cannot repeat a product", () => {
  const items = [
    { productId: 1, quantity: 1 },
    { productId: 1, quantity: 2 },
  ];
  assert.equal(parseSalesOrder({ customer: "A", items }), "A product may only appear once per order.");
});

test("a finished product cannot be its own raw material", () => {
  const result = parseProductionOrder({
    outputProductId: 1,
    quantity: 1,
    materials: [{ productId: 1, quantityPerUnit: 1 }],
  });
  assert.equal(result, "The finished product cannot also be a raw material.");
});

test("only administrators may be given User Access", () => {
  const result = parseUserAccount({
    fullName: "S",
    email: "s@example.com",
    role: "STAFF",
    permissions: { USER_ACCESS: true },
  });
  assert.equal(result, "Only administrator accounts can access User Access.");
});

test("parseReportDate rejects impossible dates", () => {
  assert.equal(parseReportDate("2026-02-30"), null);
  assert.equal(parseReportDate("2026-02-28")?.toISOString(), "2026-02-28T00:00:00.000Z");
});

test("summarizeSales totals revenue and fills empty days", () => {
  const item = { productId: 1, productName: "Chair", sku: "C1", quantity: 3, unitPrice: 0.1 };
  const report = summarizeSales(
    [{ id: 7, customer: "A", totalAmount: 0.3, fulfilledAt: new Date("2026-01-02T10:00:00Z"), items: [item] }],
    new Date("2026-01-01T00:00:00Z"),
    new Date("2026-01-03T00:00:00Z"),
  );
  assert.deepEqual(report.summary, { revenue: 0.3, orderCount: 1, unitsSold: 3, averageOrderValue: 0.3 });
  assert.deepEqual(
    report.daily.map((day) => day.revenue),
    [0, 0.3, 0],
  );
  assert.equal(report.orderRows[0].orderNumber, "SO-00007");
});
