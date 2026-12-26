import assert from "node:assert/strict";
import test from "node:test";
import { hrefFor, idFromPath, pathFromHash } from "../../web/lib/routes.js";

test("old hash links lead to the new addresses", () => {
  assert.equal(pathFromHash("#shop/Dresses"), "/shop/Dresses");
  assert.equal(pathFromHash("#shop"), "/shop/all");
  assert.equal(pathFromHash("#product/12"), "/shop/p/12");
  assert.equal(pathFromHash("#account"), "/shop/account");
  assert.equal(pathFromHash("#bag"), "/shop/bag");
  assert.equal(pathFromHash("#home"), "/shop");
  assert.equal(pathFromHash("#delete-data"), "/shop/delete-data");
  assert.equal(pathFromHash("#search/red%20dress"), "/shop/search?q=red%20dress");
  assert.equal(pathFromHash("#shop/Hand%20bags"), "/shop/Hand%20bags");
  assert.equal(pathFromHash(""), null);
  assert.equal(pathFromHash("#"), null);
});

test("an address maps back to the page name used by the menu", () => {
  for (const id of ["home", "shop", "shop/Dresses", "product/12", "account", "bag", "contact", "privacy"]) {
    assert.equal(idFromPath(hrefFor(id)), id);
  }
  assert.equal(idFromPath("/shop/search", "q=red+dress"), "search/red dress");
});

test("a search with a slash or odd letters stays one search", () => {
  assert.equal(hrefFor("search/a/b & c"), "/shop/search?q=a%2Fb%20%26%20c");
});
