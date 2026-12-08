import assert from "node:assert/strict";
import { test } from "node:test";
import { facebookLink, telegramLink, whatsappLink } from "../../server/src/modules/settings/contactLinks.js";

test("turns usernames, numbers and links into chat links", () => {
  assert.equal(telegramLink("@my_shop"), "https://t.me/my_shop");
  assert.equal(telegramLink("https://t.me/my_shop/"), "https://t.me/my_shop");
  assert.equal(telegramLink("+855 12 345 678"), "https://t.me/+85512345678");
  assert.equal(whatsappLink("+855 12-345-678"), "https://wa.me/85512345678");
  assert.equal(whatsappLink("https://wa.me/85512345678"), "https://wa.me/85512345678");
  assert.equal(facebookLink("fb.com/myshop"), "https://www.facebook.com/myshop");
  assert.equal(
    facebookLink("https://www.facebook.com/profile.php?id=123"),
    "https://www.facebook.com/profile.php?id=123",
  );
  assert.deepEqual([telegramLink(""), whatsappLink(""), facebookLink("")], ["", "", ""]);
});

test("refuses other websites, scripts and numbers without a country code", () => {
  assert.equal(whatsappLink("012 345 678"), null);
  assert.equal(telegramLink("012345678"), null);
  assert.equal(telegramLink("javascript:alert(1)"), null);
  assert.equal(facebookLink("https://evil.example/myshop"), null);
  assert.equal(facebookLink("javascript:alert(1)"), null);
});
