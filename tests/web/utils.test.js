import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "../../src/utils/csv.js";
import { initials, matchesQuery, plural, salesOrderNumber } from "../../src/utils/format.js";

test("toCsv quotes cells and escapes embedded quotes", () => {
  assert.equal(toCsv([["Name", "name"]], [{ name: 'A "B", C' }]), '"Name"\r\n"A ""B"", C"');
});

test("formatting helpers", () => {
  assert.equal(salesOrderNumber(42), "SO-00042");
  assert.equal(initials("  ada king lovelace "), "AK");
  assert.equal(plural(1, "item"), "1 item");
  assert.equal(plural(2, "item"), "2 items");
  assert.equal(matchesQuery("ADA", "Ada", "x@y.z"), true);
});

test("toCsv defuses spreadsheet formulas but leaves numbers alone", () => {
  assert.equal(toCsv([["V", "v"]], [{ v: "=1+1" }, { v: -5 }]), '"V"\r\n"\'=1+1"\r\n"-5"');
});
