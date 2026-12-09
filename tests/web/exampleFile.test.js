import assert from "node:assert/strict";
import { test } from "node:test";
import writeExcelFile from "write-excel-file/universal";
import { readSheet } from "read-excel-file/universal";
import { exampleSheets } from "../../src/features/inventory/exampleFile.js";
import { tableToProducts } from "../../src/features/inventory/importProducts.js";

test("the example Excel file can be uploaded straight back in", async () => {
  const blob = await writeExcelFile(exampleSheets()).toBlob();
  const result = tableToProducts(await readSheet(blob));
  assert.equal(result.hasRequiredColumns, true);
  assert.equal(result.rows.length, 3);
  assert.deepEqual(result.unknownHeadings, []);
  assert.equal(result.rows[0].name, "Floral summer dress");
  assert.equal(result.rows[0].unitPrice, 24.5);
  assert.equal(result.rows[1].size, "38");
});
