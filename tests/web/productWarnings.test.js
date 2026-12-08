import assert from "node:assert/strict";
import { test } from "node:test";
import { productWarnings } from "../../src/features/inventory/productWarnings.js";

const bag = {
  name: "Mini Bag",
  category: "Finished Good",
  shopCategory: "Accessories",
  color: "red",
  size: "",
  description: "A small bag.",
};

test("a well filled shop product has no warnings", () => {
  assert.deepEqual(productWarnings(bag, [], true), []);
});

test("warns about a color in the name, a missing photo and a missing description", () => {
  const found = productWarnings({ ...bag, name: "bag-black", color: "black", description: " " }, [], false);
  assert.equal(found.length, 3);
  assert.match(found[0], /"black"/);
});

test("another size may borrow the photo and description, but not from another section", () => {
  const sibling = { ...bag, name: "mini bag", image: {} };
  assert.deepEqual(productWarnings({ ...bag, description: "" }, [sibling], false), []);
  const elsewhere = productWarnings(bag, [{ ...sibling, shopCategory: "Shoes" }], true);
  assert.match(elsewhere[0], /separate products/);
});

test("products that are not sold online are not checked", () => {
  assert.deepEqual(productWarnings({ ...bag, name: "test", shopCategory: "none" }, [], false), []);
});
