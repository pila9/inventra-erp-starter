import assert from "node:assert/strict";
import { test } from "node:test";
import { orderCsvRows } from "../../src/features/orders/orderCsv.js";

test("order export has one row per order line", () => {
  const items = [
    { productName: "Chair", sku: "FG1", quantity: 3, unitPrice: 10.5 },
    { productName: "Desk", sku: "FG2", quantity: 1, unitPrice: 99 },
  ];
  const rows = orderCsvRows([{ id: 7, createdAt: "2026-01-02T12:00:00Z", customer: "Ada", status: "OPEN", items }]);
  assert.deepEqual(
    rows.map((row) => [row.order, row.sku, row.lineTotal]),
    [
      ["SO-00007", "FG1", "31.50"],
      ["SO-00007", "FG2", "99.00"],
    ],
  );
});
