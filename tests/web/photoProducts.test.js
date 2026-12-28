import assert from "node:assert/strict";
import { test } from "node:test";
import { fillBlanks, parseSizes } from "../../src/features/inventory/photoProducts.js";

test("the sizes box understands one number or several sizes with stock", () => {
  assert.deepEqual(parseSizes(""), [{ size: "", stock: 0 }]);
  assert.deepEqual(parseSizes("10"), [{ size: "", stock: 10 }]);
  assert.deepEqual(parseSizes("S 3, M: 5, L x 2"), [
    { size: "S", stock: 3 },
    { size: "M", stock: 5 },
    { size: "L", stock: 2 },
  ]);
  assert.deepEqual(parseSizes("36 2, 50 ml, XXL 1"), [
    { size: "36", stock: 2 },
    { size: "50 ml", stock: 0 },
    { size: "XXL", stock: 1 },
  ]);
});

test("the sizes box refuses what it cannot understand", () => {
  assert.equal(parseSizes("S 3, s 4"), null, "the same size twice");
  assert.equal(parseSizes("M -2"), null, "stock below zero");
  assert.equal(parseSizes("a very long size name indeed 1"), null);
});

test("the AI fills only the boxes left empty", () => {
  const fields = { name: "", shopCategory: "", color: "Red", description: "", price: "12" };
  const draft = { name: "Dress", shopCategory: "Dresses", color: "Pink", description: "Soft.", price: 20 };
  assert.deepEqual(fillBlanks(fields, draft), {
    ...fields,
    name: "Dress",
    shopCategory: "Dresses",
    description: "Soft.",
  });
});
