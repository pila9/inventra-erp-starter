import test from "node:test";
import assert from "node:assert/strict";
import { notifyOwner, paymentMessage } from "../../server/src/lib/telegram.js";

test("payment alert says which order, who and how much", () => {
  assert.equal(
    paymentMessage("Paid", { id: 7, customer: "Dara", totalAmount: 12.5 }, "ABC123"),
    "Paid\nOrder: SO-00007\nCustomer: Dara\nTotal: $12.50\nReference: ABC123",
  );
});

test("payment alert is sent only when set up, and a Telegram failure does not throw", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("offline");
  });
  t.mock.method(console, "error", () => {});
  delete process.env.TELEGRAM_BOT_TOKEN;
  assert.equal(await notifyOwner("hi"), false);
  assert.equal(fetchMock.mock.callCount(), 0);

  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  process.env.TELEGRAM_CHAT_ID = "1";
  assert.equal(await notifyOwner("hi"), false);
  assert.equal(fetchMock.mock.callCount(), 1);
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
});
