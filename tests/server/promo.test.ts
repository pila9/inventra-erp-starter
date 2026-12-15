import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { newOrderMessage } from "../../server/src/lib/telegram.js";

// A throwaway database, set before the app is imported so development data is never touched.
process.env.DATABASE_URL = `file:${join(mkdtempSync(join(tmpdir(), "inventra-promo-test-")), "test.db")}`;
process.env.AUTH_SETUP_SECRET = "test-only-setup-secret-0123456789abcdef";
process.env.PAYWAY_MERCHANT_ID = process.env.PAYWAY_API_KEY = process.env.PAYWAY_BASE_URL = "";
process.env.GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_SECRET = "";
process.env.FACEBOOK_APP_ID = process.env.FACEBOOK_APP_SECRET = "";

let server: Server;
let baseUrl = "";
let cookie = "";
let productId = 0;
let dressId = 0;

async function call(method: string, path: string, body?: unknown) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: { "content-type": "application/json", cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  cookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie;
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

const delivery = { phone: "012 345 678", address: "Street 1", payment: "Cash on delivery" };
const bag = (quantity: number) => [{ productId, quantity }];
/** The shop allows a few orders per visitor, but this test places many from one address. */
const placeOrder = async (promoCode?: string, quantity = 2, extra: object = {}) => {
  const { resetRateLimit } = await import("../../server/src/lib/rateLimit.js");
  for (const address of ["127.0.0.1", "::ffff:127.0.0.1", "::1"]) resetRateLimit(`shop-order:${address}`);
  return call("POST", "/shop/orders", { ...delivery, items: bag(quantity), ...(promoCode && { promoCode }), ...extra });
};

async function database() {
  return (await import("../../server/src/lib/prisma.js")).prisma;
}

async function newPromo(data: Record<string, unknown>) {
  const prisma = await database();
  return prisma.promoCode.create({ data: { type: "PERCENT", value: 10, ...data } as never });
}

async function signUp(email: string) {
  cookie = "";
  assert.equal(
    (await call("POST", "/shop/account/register", { name: "Shopper", email, password: "shopper-password" })).status,
    201,
  );
}

before(async () => {
  execFileSync("npx", ["prisma", "db", "push", "--skip-generate"], { stdio: "ignore" });
  const { app } = await import("../../server/src/app.js");
  server = createServer(app).listen(0);
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

  await call("POST", "/auth/setup", {
    setupSecret: process.env.AUTH_SETUP_SECRET,
    fullName: "Test Admin",
    email: "admin@example.com",
    password: "test-only-password",
  });
  const shopFields = { category: "Finished Good", shopCategory: "Dresses", stock: 50 };
  productId = (await call("POST", "/products", { ...shopFields, name: "Rose dress", sku: "P1", unitPrice: 10 })).body
    .id;
  dressId = (await call("POST", "/products", { ...shopFields, name: "Gift card", sku: "P2", unitPrice: 3 })).body.id;
  // Staff without the promotions permission.
  const staff = { fullName: "Staff", email: "staff@example.com", password: "test-only-password", role: "STAFF" };
  await call("POST", "/users", staff);
});

after(async () => {
  server.close();
  (await database()).$disconnect();
});

test("staff manage promo codes, which are stored in upper case and checked before saving", async () => {
  const adminCookie = cookie;
  const created = await call("POST", "/promos", { code: " spring10 ", type: "PERCENT", value: 10 });
  assert.equal(created.status, 201);
  assert.equal(created.body.code, "SPRING10");
  assert.equal(created.body.usedCount, 0);
  assert.equal(created.body.active, true);
  assert.equal((await call("POST", "/promos", { code: "Spring10", type: "FIXED", value: 2 })).status, 409);

  const bad = (extra: object) => call("POST", "/promos", { code: "BAD", type: "PERCENT", value: 10, ...extra });
  assert.equal((await bad({ code: "no spaces" })).status, 400);
  assert.equal((await bad({ code: "" })).status, 400);
  assert.equal((await bad({ type: "BOGO" })).status, 400);
  assert.equal((await bad({ value: 0 })).status, 400);
  assert.equal((await bad({ value: 101 })).status, 400);
  assert.equal((await bad({ type: "FIXED", value: -1 })).status, 400);
  assert.equal((await bad({ minOrderAmount: -5 })).status, 400);
  assert.equal((await bad({ maxUses: 0 })).status, 400);
  assert.equal((await bad({ maxUses: 1.5 })).status, 400);
  assert.equal((await bad({ startsAt: "2030-02-01", endsAt: "2030-01-01" })).status, 400);
  assert.equal((await bad({ endsAt: "not a date" })).status, 400);

  const edited = await call("PATCH", `/promos/${created.body.id}`, {
    code: "CHANGED",
    type: "FIXED",
    value: 2.5,
    active: false,
    maxUses: 5,
    oncePerCustomer: true,
  });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.code, "SPRING10", "orders refer to the code, so it never changes");
  assert.equal(edited.body.active, false);
  assert.equal(edited.body.value, 2.5);
  assert.equal((await call("PATCH", "/promos/99999", { code: "X", type: "FIXED", value: 1 })).status, 404);
  assert.equal((await call("GET", "/promos")).body.length, 1);

  const log = (await call("GET", "/activity")).body;
  const lines = JSON.stringify(log);
  assert.match(lines, /Added promo code SPRING10/);

  assert.equal((await call("DELETE", `/promos/${created.body.id}`)).status, 204);
  assert.equal((await call("DELETE", `/promos/${created.body.id}`)).status, 404);
  assert.equal((await call("GET", "/promos")).body.length, 0);

  // Staff only see this screen with the promotions permission.
  cookie = "";
  await call("POST", "/auth/login", { email: "staff@example.com", password: "test-only-password" });
  assert.equal((await call("GET", "/promos")).status, 403);
  cookie = adminCookie;
});

test("the shop checks a code against the bag and works out the discount itself", async () => {
  await newPromo({ code: "TEN", type: "PERCENT", value: 10 });
  await newPromo({ code: "FIVEOFF", type: "FIXED", value: 5 });
  await newPromo({ code: "HUGE", type: "FIXED", value: 500 });
  await newPromo({ code: "BIG", type: "FIXED", value: 1, minOrderAmount: 50 });

  cookie = "";
  const check = (code: string, quantity = 2) => call("POST", "/shop/promo/check", { code, items: bag(quantity) });
  assert.equal((await check("TEN")).status, 401, "sign in first");
  await signUp("check@example.com");

  const ten = await check(" ten ");
  assert.equal(ten.status, 200, "any capital letters, spaces ignored");
  assert.deepEqual(ten.body, { code: "TEN", type: "PERCENT", value: 10, subtotal: 20, discount: 2, total: 18 });
  assert.equal((await check("FIVEOFF")).body.total, 15);
  assert.equal((await check("HUGE")).body.total, 0, "a discount never takes the total below zero");
  assert.equal((await check("HUGE")).body.discount, 20);

  const small = await check("BIG");
  assert.equal(small.status, 400);
  assert.match(small.body.error, /Add \$30\.00 more/);
  assert.equal((await check("BIG", 5)).body.discount, 1);

  assert.match((await check("NOPE")).body.error, /not valid/);
  assert.equal((await call("POST", "/shop/promo/check", { code: "TEN", items: [] })).status, 400);
  assert.equal((await call("POST", "/shop/promo/check", { code: "", items: bag(1) })).status, 400);
  assert.equal(
    (await call("POST", "/shop/promo/check", { code: "TEN", items: [{ productId: 999999, quantity: 1 }] })).status,
    404,
  );
  // Checking is free: nothing is counted.
  assert.equal((await (await database()).promoCode.findUniqueOrThrow({ where: { code: "TEN" } })).usedCount, 0);
});

test("a code explains why it cannot be used: not started, expired, switched off, used up", async () => {
  const day = 86_400_000;
  await newPromo({ code: "LATER", startsAt: new Date(Date.now() + 30 * day) });
  await newPromo({ code: "GONE", startsAt: new Date(Date.now() - 30 * day), endsAt: new Date(Date.now() - day) });
  await newPromo({ code: "NOW", startsAt: new Date(Date.now() - day), endsAt: new Date(Date.now() + day) });
  await newPromo({ code: "OFF", active: false });
  await newPromo({ code: "LAST", maxUses: 2, usedCount: 2 });

  cookie = "";
  await signUp("reasons@example.com");
  const why = async (code: string) => (await call("POST", "/shop/promo/check", { code, items: bag(1) })).body;
  assert.match((await why("LATER")).error, /starts on/);
  assert.match((await why("GONE")).error, /expired/);
  assert.match((await why("OFF")).error, /not valid/);
  assert.match((await why("LAST")).error, /used up/);
  assert.equal((await why("NOW")).discount, 1);

  // The order is refused for the same reasons, and the server decides: a discount sent by the browser is ignored.
  for (const code of ["LATER", "GONE", "OFF", "LAST"]) assert.equal((await placeOrder(code)).status, 400, code);
  const sneaky = await placeOrder(undefined, 2, { discountAmount: 15, totalAmount: 1, discountCode: "FREE" });
  assert.equal(sneaky.status, 201);
  assert.equal(sneaky.body.totalAmount, 20);
  assert.equal(sneaky.body.discountAmount, 0);
});

test("an order with a code records the discount, charges the lower total and counts one use", async () => {
  await newPromo({ code: "SAVE20", type: "PERCENT", value: 20, maxUses: 3 });
  cookie = "";
  await signUp("buyer@example.com");

  const placed = await placeOrder("save20", 3);
  assert.equal(placed.status, 201);
  assert.equal(placed.body.discountCode, "SAVE20");
  assert.equal(placed.body.discountAmount, 6);
  assert.equal(placed.body.totalAmount, 24);

  const mine = (await call("GET", "/shop/account/orders")).body[0];
  assert.equal(mine.totalAmount, 24);
  assert.equal(mine.discountCode, "SAVE20");
  assert.equal(mine.discountAmount, 6);
  assert.equal(mine.items[0].unitPrice * mine.items[0].quantity, 30, "lines keep the full price");

  const prisma = await database();
  assert.equal((await prisma.promoCode.findUniqueOrThrow({ where: { code: "SAVE20" } })).usedCount, 1);
  const stored = await prisma.salesOrder.findUniqueOrThrow({ where: { id: placed.body.id } });
  assert.equal(stored.totalAmount, 24);

  const admin = await adminOrders();
  const order = admin.find((item: { id: number }) => item.id === placed.body.id);
  assert.equal(order.discountCode, "SAVE20");
  assert.equal(order.discountAmount, 6);

  // The owner's Telegram alert shows the code and the lower total.
  const alert = newOrderMessage(
    { id: 1, customer: "Buyer", totalAmount: 24, discountCode: "SAVE20", discountAmount: 6, items: [] },
    { phone: "1", address: "a", payment: "KHQR", note: "" },
  );
  assert.match(alert, /Promo code: SAVE20 \(-\$6\.00\)\nTotal: \$24\.00/);
});

async function adminOrders() {
  const shopperCookie = cookie;
  cookie = "";
  await call("POST", "/auth/login", { email: "admin@example.com", password: "test-only-password" });
  const orders = (await call("GET", "/orders")).body;
  cookie = shopperCookie;
  return orders;
}

test("an order that fails does not use up the code", async () => {
  await newPromo({ code: "SAFE", maxUses: 1 });
  cookie = "";
  await signUp("failing@example.com");
  const tooMany = await placeOrder("SAFE", 60);
  assert.equal(tooMany.status, 409);
  const prisma = await database();
  assert.equal((await prisma.promoCode.findUniqueOrThrow({ where: { code: "SAFE" } })).usedCount, 0);
  assert.equal((await placeOrder("SAFE", 1)).status, 201);
});

test("a code limited to one use each is refused the second time, and a cancelled order gives the use back", async () => {
  await newPromo({ code: "ONCE", oncePerCustomer: true });
  cookie = "";
  await signUp("loyal@example.com");
  const first = await placeOrder("ONCE");
  assert.equal(first.status, 201);

  const again = await placeOrder("ONCE");
  assert.equal(again.status, 400);
  assert.match(again.body.error, /already used/);
  const check = await call("POST", "/shop/promo/check", { code: "ONCE", items: bag(1) });
  assert.match(check.body.error, /already used/);

  // Someone else may still use it.
  await signUp("friend@example.com");
  assert.equal((await placeOrder("ONCE")).status, 201);

  const prisma = await database();
  await prisma.salesOrder.update({ where: { id: first.body.id }, data: { status: "CANCELLED" } });
  cookie = "";
  await call("POST", "/shop/account/login", { email: "loyal@example.com", password: "shopper-password" });
  assert.equal((await placeOrder("ONCE")).status, 201);
});

test("orders racing for the last use of a code: only one wins", async () => {
  await newPromo({ code: "RACE", maxUses: 1 });
  const prisma = await database();
  const { createOrder } = await import("../../server/src/modules/orders/orders.service.js");
  const customers = await Promise.all(
    [1, 2, 3, 4, 5].map((number) =>
      prisma.shopCustomer.create({
        data: { name: `Racer ${number}`, email: `racer${number}@example.com`, passwordHash: "x" },
      }),
    ),
  );
  const results = await Promise.allSettled(
    customers.map((customer) =>
      createOrder({
        customer: customer.name,
        email: customer.email,
        notes: null,
        items: [{ productId: dressId, quantity: 1 }],
        shopCustomerId: customer.id,
        promoCode: "RACE",
      }),
    ),
  );
  const winners = results.filter((result) => result.status === "fulfilled");
  // If this ever fails, the reasons say whether orders were refused for the right reason (code used up).
  const reasons = results.map((result) => (result.status === "rejected" ? String(result.reason) : "won"));
  assert.equal(winners.length, 1, reasons.join(" | "));
  assert.equal((await prisma.promoCode.findUniqueOrThrow({ where: { code: "RACE" } })).usedCount, 1);
  assert.equal(await prisma.salesOrder.count({ where: { discountCode: "RACE" } }), 1);
});

test("one customer ordering twice at once cannot use a once-only code twice", async () => {
  await newPromo({ code: "TWICE", oncePerCustomer: true });
  const prisma = await database();
  const { createOrder } = await import("../../server/src/modules/orders/orders.service.js");
  const customer = await prisma.shopCustomer.create({
    data: { name: "Eager", email: "eager@example.com", passwordHash: "x" },
  });
  const order = () =>
    createOrder({
      customer: "Eager",
      email: customer.email,
      notes: null,
      items: [{ productId: dressId, quantity: 1 }],
      shopCustomerId: customer.id,
      promoCode: "TWICE",
    });
  const results = await Promise.allSettled([order(), order(), order()]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
});
