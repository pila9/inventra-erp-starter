import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCsv, tableToProducts } from "../../src/features/inventory/importProducts.js";

test("a CSV with quotes and loose headings becomes product rows", () => {
  const csv =
    '\uFEFFProduct Name,Code,CATEGORY,Qty,Price,Shop Section\r\n"Dress, long",D1,Dresses,3,"$1,250.50",dresses\r\n,,,,,\r\n';
  const result = tableToProducts(parseCsv(csv));
  assert.equal(result.hasRequiredColumns, true);
  assert.deepEqual(result.rows, [
    { name: "Dress, long", sku: "D1", category: "Dresses", stock: 3, unitPrice: 1250.5, shopCategory: "Dresses" },
  ]);
  assert.deepEqual(result.sheetRows, [2]);
});

test("a file without a price column is reported", () => {
  const result = tableToProducts([
    ["Name", "SKU", "Category"],
    ["A", "1", "x"],
  ]);
  assert.equal(result.hasRequiredColumns, false);
});
