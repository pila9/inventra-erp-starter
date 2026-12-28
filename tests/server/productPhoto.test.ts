import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDraft } from "../../server/src/modules/products/products.ai.js";

test("the AI's reply becomes a product draft, even inside a code block", () => {
  const reply =
    '```json\n{"name":"Rose dress","shopCategory":"Dresses","color":"Pink","description":"Soft.","price":25}\n```';
  assert.deepEqual(parseDraft(reply), {
    name: "Rose dress",
    shopCategory: "Dresses",
    color: "Pink",
    description: "Soft.",
    price: 25,
  });
});

test("anything a product cannot hold is dropped", () => {
  const draft = parseDraft(
    JSON.stringify({ name: "x".repeat(200), shopCategory: "Cars", color: 4, price: "25", sku: "A", stock: 999 }),
  );
  assert.deepEqual(draft, { name: "x".repeat(120), shopCategory: "", color: "", description: "", price: null });
  assert.equal(parseDraft("Sorry, I cannot see it."), null);
  assert.equal(parseDraft('{"name":""}'), null);
});
