import assert from "node:assert/strict";
import test from "node:test";
import { contactOptions, mainContact } from "../../src/features/support/contactLinks.js";

test("a Telegram name becomes a Telegram link, a phone becomes a call link", () => {
  const options = contactOptions({ telegram: "@dara_k", phone: "012 345 678", email: "d@example.com" });
  assert.deepEqual(
    options.map((option) => [option.key, option.href]),
    [
      ["telegram", "https://t.me/dara_k"],
      ["phone", "tel:012345678"],
      ["email", "mailto:d@example.com"],
    ],
  );
});

test("a number with a country code keeps its plus, a made-up name gets no link", () => {
  assert.equal(contactOptions({ phone: "+855 12 345 678" })[0].href, "tel:+85512345678");
  assert.equal(contactOptions({ telegram: "my name" })[0].href, "");
});

test("the table shows the first way to reach the customer", () => {
  assert.equal(mainContact({ telegram: "dara_k", phone: "012" }), "@dara_k");
  assert.equal(mainContact({ email: "d@example.com" }), "d@example.com");
  assert.equal(mainContact({}), "No contact given");
});
