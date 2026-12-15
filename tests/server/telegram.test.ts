import test from "node:test";
import assert from "node:assert/strict";
import { newOrderMessage, notifyOwner, paymentMessage } from "../../server/src/lib/telegram.js";

test("new order alert lists the items and delivery details", () => {
  const order = { id: 8, customer: "Dara", totalAmount: 30, items: [{ productName: "Dress (Red, M)", quantity: 2 }] };
  const delivery = { phone: "012 345 678", address: "Phnom Penh", payment: "Cash on delivery", note: "" };
  const text =
    "🛒 New order\nOrder: SO-00008\n• 2 × Dress (Red, M)\nTotal: $30.00\nPays by: Cash on delivery\n" +
    "Customer: Dara\nPhone: 012 345 678\nAddress: Phnom Penh";
  delete process.env.ADMIN_URL;
  delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  assert.equal(newOrderMessage(order, delivery), text);
  process.env.VERCEL_PROJECT_PRODUCTION_URL = "shop.example";
  assert.equal(
    newOrderMessage(order, delivery),
    `${text}\n👉 Open this order: https://shop.example/admin?order=SO-00008#orders`,
  );
  delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
});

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
