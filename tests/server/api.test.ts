import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { imageType, isPublicAddress } from "../../server/src/lib/publicImage.js";

// A throwaway database, set before the app is imported so development data is never touched.
process.env.DATABASE_URL = `file:${join(mkdtempSync(join(tmpdir(), "inventra-test-")), "test.db")}`;
process.env.AUTH_SETUP_SECRET = "test-only-setup-secret-0123456789abcdef";
// Prisma also reads .env, so blank any real PayWay keys: tests must never call ABA.
process.env.PAYWAY_MERCHANT_ID = process.env.PAYWAY_API_KEY = process.env.PAYWAY_BASE_URL = "";
// Likewise Google and Facebook.
process.env.GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_SECRET = "";
process.env.FACEBOOK_APP_ID = process.env.FACEBOOK_APP_SECRET = "";

let server: Server;
let baseUrl = "";
let cookie = "";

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

before(async () => {
  execFileSync("npx", ["prisma", "db", "push", "--skip-generate"], { stdio: "ignore" });
  const { app } = await import("../../server/src/app.js");
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

after(async () => {
  server.close();
  const { prisma } = await import("../../server/src/lib/prisma.js");
  await prisma.$disconnect();
});

test("module routes need a session", async () => {
  assert.equal((await call("GET", "/products")).status, 401);
});

test("first-run setup creates an administrator exactly once", async () => {
  const input = {
    setupSecret: process.env.AUTH_SETUP_SECRET,
    fullName: "Test Admin",
    email: "admin@example.com",
    password: "test-only-password",
  };
  assert.equal((await call("POST", "/auth/setup", input)).status, 201);
  assert.equal((await call("POST", "/auth/setup", input)).status, 409);
});

test("a short order is not fulfilled and moves no stock", async () => {
  const base = { category: "Finished Good", unitPrice: 2 };
  const first = await call("POST", "/products", { ...base, name: "A", sku: "A1", stock: 5 });
  const second = await call("POST", "/products", { ...base, name: "B", sku: "B1", stock: 5 });
  const order = await call("POST", "/orders", {
    customer: "C",
    items: [
      { productId: first.body.id, quantity: 5 },
      { productId: second.body.id, quantity: 5 },
    ],
  });
  await call("POST", `/products/${second.body.id}/sales`, { quantity: 1 });

  const result = await call("POST", `/orders/${order.body.id}/fulfill`);

  assert.equal(result.status, 409);
  const products = (await call("GET", "/products")).body as { sku: string; stock: number }[];
  assert.equal(products.find((product) => product.sku === "A1")?.stock, 5);
  assert.equal((await call("GET", "/orders")).body[0].status, "OPEN");
});

test("staff are refused modules they have no permission for", async () => {
  const account = { fullName: "Staff", email: "staff@example.com", password: "test-only-password", role: "STAFF" };
  assert.equal((await call("POST", "/users", account)).status, 201);
  await call("POST", "/auth/login", account);

  assert.equal((await call("GET", "/orders")).status, 200);
  assert.equal((await call("GET", "/users")).status, 403);
  assert.equal((await call("GET", "/settings")).status, 403);
});

test("receiving stock adds to stock and reduces incoming", async () => {
  await call("POST", "/auth/login", { email: "admin@example.com", password: "test-only-password" });
  const base = { name: "R", sku: "R1", category: "Raw Material", unitPrice: 1, stock: 2, incoming: 5 };
  const product = await call("POST", "/products", base);

  const received = await call("POST", `/products/${product.body.id}/receipts`, { quantity: 8 });

  assert.equal(received.body.stock, 10);
  assert.equal(received.body.incoming, 0);
  assert.equal((await call("POST", `/products/${product.body.id}/receipts`, { quantity: 0 })).status, 400);
  assert.equal((await call("POST", "/products/999999/receipts", { quantity: 1 })).status, 404);

  // Editing details without sending quantities must not overwrite them.
  const edit = { name: "Renamed", sku: "R1", category: "Raw Material", unitPrice: 3 };
  const edited = await call("PATCH", `/products/${product.body.id}`, edit);
  assert.equal(edited.body.name, "Renamed");
  assert.equal(edited.body.stock, 10);
});

test("a spreadsheet upload adds new products, updates known SKUs and lists bad rows", async () => {
  await call("POST", "/auth/login", { email: "admin@example.com", password: "test-only-password" });
  await call("POST", "/products", { name: "Old", sku: "IMP-1", category: "Dresses", unitPrice: 5, stock: 7 });

  const rows = [
    { name: "Dress", sku: "IMP-1", category: "Dresses", unitPrice: 9 },
    { name: "Shoe", sku: "IMP-2", category: "Shoes", unitPrice: 12, stock: 4, shopCategory: "Shoes" },
    { name: "No price", sku: "IMP-3", category: "Shoes" },
    { name: "Again", sku: "imp-2", category: "Shoes", unitPrice: 1 },
  ];
  const result = await call("POST", "/products/import", { rows });

  assert.equal(result.status, 200);
  assert.equal(result.body.created, 1);
  assert.equal(result.body.updated, 1);
  assert.deepEqual(
    result.body.errors.map((error: { row: number }) => error.row),
    [3, 4],
  );
  const list = (await call("GET", "/products")).body as {
    sku: string;
    name: string;
    stock: number;
    unitPrice: number;
  }[];
  const updated = list.find((product) => product.sku === "IMP-1");
  assert.equal(updated?.name, "Dress");
  assert.equal(updated?.unitPrice, 9);
  assert.equal(updated?.stock, 7, "a blank stock cell keeps the stock already counted");
  assert.equal(list.find((product) => product.sku === "IMP-2")?.stock, 4);
  assert.equal((await call("POST", "/products/import", { rows: [] })).status, 400);
});

test("photo links only download pictures from public websites", async () => {
  await call("POST", "/auth/login", { email: "admin@example.com", password: "test-only-password" });
  for (const url of [
    "http://127.0.0.1/a.jpg",
    "http://localhost/a.jpg",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/a.jpg",
    "http://10.0.0.5/a.jpg",
    "file:///etc/passwd",
    "ftp://example.com/a.jpg",
    "http://example.com:8080/a.jpg",
    "not a link",
  ]) {
    assert.equal((await call("POST", "/products/photo-from-link", { url })).status, 400, url);
  }
  assert.equal((await call("POST", "/products/photo-from-link", {})).status, 400);
  assert.equal(isPublicAddress("::ffff:127.0.0.1"), false);
  assert.equal(isPublicAddress("93.184.216.34"), true);
  assert.equal(imageType(Buffer.from("<html>")), null);
  assert.equal(imageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "jpeg");
});

test("the activity log records who signed in and what they changed, for administrators only", async () => {
  await call("POST", "/auth/login", { email: "admin@example.com", password: "wrong-password-here" });
  await call("POST", "/auth/login", { email: "admin@example.com", password: "test-only-password" });
  const added = await call("POST", "/products", { name: "Logged", sku: "LOG-1", category: "Dresses", unitPrice: 4 });
  await call("PATCH", `/products/${added.body.id}`, {
    name: "Logged 2",
    sku: "LOG-1",
    category: "Dresses",
    unitPrice: 5,
  });
  await call("POST", "/products", { name: "", sku: "BAD", category: "x", unitPrice: 1 });
  await call("DELETE", `/products/${added.body.id}`);

  const log = await call("GET", "/activity");
  assert.equal(log.status, 200);
  const lines = (log.body.items as { action: string; summary: string; userEmail: string }[]).map(
    (item) => `${item.action}: ${item.summary}`,
  );
  assert.ok(lines.includes("SIGN_IN_FAILED: Wrong password or account not active"));
  assert.ok(lines.includes("SIGN_IN: Signed in"));
  assert.ok(lines.includes("ADD: Added product Logged (LOG-1)"));
  assert.ok(lines.includes("EDIT: Edited product Logged 2"));
  assert.ok(
    lines.some((line) => line.startsWith("DELETE: Deleted product Logged 2 (LOG-1)")),
    lines.join("\n"),
  );
  assert.ok(!lines.some((line) => line.includes("BAD")), "a refused request is not logged");
  assert.ok(!JSON.stringify(log.body).includes("test-only-password"), "passwords are never stored");

  const filtered = await call("GET", "/activity?action=SIGN_IN_FAILED");
  assert.ok(filtered.body.items.every((item: { action: string }) => item.action === "SIGN_IN_FAILED"));

  const staff = { fullName: "Log Staff", email: "logstaff@example.com", password: "test-only-password", role: "STAFF" };
  await call("POST", "/users", staff);
  await call("POST", "/auth/login", staff);
  assert.equal((await call("GET", "/activity")).status, 403);
});

test("users can change their own password, which signs out other sessions", async () => {
  const credentials = { email: "admin@example.com", password: "test-only-password" };
  await call("POST", "/auth/login", credentials);
  const otherDevice = cookie;
  await call("POST", "/auth/login", credentials);
  const thisDevice = cookie;
  const newPassword = "test-only-password-2";

  const wrong = { currentPassword: "not-the-password", newPassword };
  assert.equal((await call("POST", "/auth/password", wrong)).status, 400);
  const change = { currentPassword: credentials.password, newPassword };
  assert.equal((await call("POST", "/auth/password", change)).status, 204);

  assert.equal((await call("GET", "/auth/me")).status, 200);
  cookie = otherDevice;
  assert.equal((await call("GET", "/auth/me")).status, 401);
  cookie = thisDevice;
  assert.equal((await call("POST", "/auth/login", { ...credentials, password: newPassword })).status, 200);
});

test("customers can be saved, edited and removed", async () => {
  assert.equal((await call("POST", "/orders/customers", { name: " " })).status, 400);
  assert.equal((await call("POST", "/orders/customers", { name: "Ada", email: "nope" })).status, 400);

  const created = await call("POST", "/orders/customers", { name: " Ada ", email: "ada@example.com" });
  assert.equal(created.status, 201);
  assert.equal(created.body.name, "Ada");
  const path = `/orders/customers/${created.body.id}`;
  assert.equal((await call("PATCH", path, { name: "Ada L", phone: "012" })).body.phone, "012");
  assert.equal((await call("GET", "/orders/customers")).body.length, 1);
  assert.equal((await call("DELETE", path)).status, 204);
  assert.equal((await call("DELETE", path)).status, 404);
});

test("the shop hides stock, needs an account to order and shows orders only to their owner", async () => {
  const adminCookie = cookie;
  const chair = {
    name: "Rose dress",
    sku: "SHOP1",
    category: "Finished Good",
    unitPrice: 12.5,
    stock: 3,
    shopCategory: "Dresses",
    color: " Rose ",
    size: "S",
  };
  const product = await call("POST", "/products", chair);
  const path = `/products/${product.body.id}/image`;
  assert.equal((await call("PUT", path, { data: "data:text/html;base64,aGk=" })).status, 400);
  const photo = `data:image/png;base64,${"A".repeat(60_000)}`;
  assert.ok((await call("PUT", path, { data: photo })).body.image, "photos larger than the usual body limit");

  cookie = "";
  const catalog = await call("GET", "/shop");
  assert.equal(catalog.status, 200);
  const listed = catalog.body.products.find((item: { sku: string }) => item.sku === "SHOP1");
  const { imageUrl, ...details } = listed;
  assert.match(imageUrl, /^\/api\/shop\/images\/\d+\?v=\d+$/);
  assert.deepEqual(details, {
    id: product.body.id,
    name: "Rose dress",
    sku: "SHOP1",
    unitPrice: 12.5,
    shopCategory: "Dresses",
    size: "S",
    color: "Rose",
    description: "",
    available: true,
  });
  const image = await fetch(baseUrl.replace("/api", "") + imageUrl);
  assert.equal(image.headers.get("content-type"), "image/png");

  const delivery = { phone: "012 345 678", address: "Street 1", payment: "Cash on delivery" };
  const order = { ...delivery, customer: "Visitor", items: [{ productId: product.body.id, quantity: 2 }] };
  assert.equal((await call("POST", "/shop/orders", order)).status, 401, "ordering needs a customer account");

  const shopper = { name: "Visitor", email: "V@example.com", password: "shopper-password" };
  assert.equal((await call("POST", "/shop/account/register", { ...shopper, password: "short" })).status, 400);
  assert.equal((await call("POST", "/shop/account/register", shopper)).status, 201);
  assert.equal((await call("POST", "/shop/account/register", shopper)).status, 409);
  assert.equal((await call("GET", "/orders")).status, 401, "a customer is not staff");

  const tooMany = { ...order, items: [{ productId: product.body.id, quantity: 50 }] };
  const refused = await call("POST", "/shop/orders", tooMany);
  assert.equal(refused.status, 409);
  assert.doesNotMatch(refused.body.error, /\d/);

  const placed = await call("POST", "/shop/orders", { ...order, customer: "Someone else", email: "x@example.com" });
  assert.equal(placed.status, 201);
  assert.equal(placed.body.totalAmount, 25);
  const mine = await call("GET", "/shop/account/orders");
  assert.deepEqual(
    mine.body.map((item: { orderNumber: string }) => item.orderNumber),
    [placed.body.orderNumber],
  );
  assert.equal((await call("GET", "/shop/account")).body.customer.phone, "012 345 678");
  assert.equal(mine.body[0].items[0].productName, "Rose dress (Rose, S)");
  const [bought] = mine.body[0].items;
  assert.equal(bought.unitPrice * bought.quantity, 25);
  assert.equal(bought.category, "Dresses");

  // Another customer sees none of it.
  await call("POST", "/shop/account/register", { ...shopper, email: "other@example.com" });
  assert.deepEqual((await call("GET", "/shop/account/orders")).body, []);
  await call("POST", "/shop/account/logout");
  assert.equal((await call("GET", "/shop/account/orders")).status, 401);
  assert.equal((await call("POST", "/shop/account/login", { ...shopper, password: "wrong-password" })).status, 400);
  assert.equal((await call("POST", "/shop/account/login", shopper)).status, 200);
  assert.equal((await call("GET", "/shop/account/orders")).body.length, 1);

  const profile = { name: "New Name", phone: "012 999 888", address: "Street 2" };
  assert.equal((await call("PATCH", "/shop/account", { ...profile, phone: "abc" })).status, 400);
  const updated = await call("PATCH", "/shop/account", { ...profile, email: "stolen@example.com" });
  assert.deepEqual(updated.body.customer, { ...profile, email: "v@example.com" }, "the email cannot be changed");

  const change = { currentPassword: shopper.password, newPassword: "a-new-password" };
  assert.equal((await call("POST", "/shop/account/password", { ...change, currentPassword: "nope" })).status, 400);
  assert.equal((await call("POST", "/shop/account/password", change)).status, 204);
  assert.equal((await call("GET", "/shop/account/orders")).status, 200, "this device stays signed in");
  assert.equal((await call("POST", "/shop/account/login", shopper)).status, 400, "the old password stops working");

  // A phone number works instead of an email, however it is written.
  const byPhone = { name: "Caller", phone: "012 345 678", password: "shopper-password" };
  assert.equal((await call("POST", "/shop/account/register", { ...byPhone, phone: "12" })).status, 400);
  const joined = await call("POST", "/shop/account/register", byPhone);
  assert.equal(joined.status, 201);
  assert.equal(joined.body.customer.loginPhone, "+85512345678");
  assert.equal(joined.body.customer.email, "");
  assert.equal((await call("POST", "/shop/orders", order)).status, 201, "ordering needs no email");
  const again = { ...byPhone, phone: "+855 12-345-678" };
  assert.equal((await call("POST", "/shop/account/register", again)).status, 409, "one account per number");
  const signIn = { login: "+855 012 345 678", password: byPhone.password };
  assert.equal((await call("POST", "/shop/account/login", signIn)).status, 200);
  assert.equal((await call("POST", "/shop/account/login", { ...signIn, password: "wrong-password" })).status, 400);

  const message = { name: "Visitor", email: "v@example.com", subject: "Hello", message: "A question" };
  assert.equal((await call("POST", "/shop/messages", message)).status, 201);
  assert.equal((await call("GET", "/orders")).status, 401, "the shop gives no access to staff data");
  cookie = adminCookie;
});

test("promotion slides show in the shop only while switched on", async () => {
  await call("POST", "/auth/login", { email: "admin@example.com", password: "test-only-password" });
  const slide = { label: "Discount", title: "20% off dresses", section: "Dresses", active: true };
  assert.equal((await call("POST", "/products/slides", slide)).status, 400, "a picture is required");
  const created = await call("POST", "/products/slides", { ...slide, image: "data:image/png;base64,iVBORw0KGgo=" });
  assert.equal(created.status, 201);
  const { id } = created.body[0];
  const picture = () => fetch(`${baseUrl}/shop/slides/${id}`);

  assert.equal((await call("GET", "/shop")).body.slides[0].title, "20% off dresses");
  assert.equal((await picture()).headers.get("content-type"), "image/png");

  // An edit without a picture keeps the old one.
  assert.equal((await call("PATCH", `/products/slides/${id}`, { ...slide, active: false })).status, 200);
  assert.deepEqual((await call("GET", "/shop")).body.slides, []);
  assert.equal((await picture()).status, 404);

  assert.deepEqual((await call("DELETE", `/products/slides/${id}`)).body, []);
});

test("customers can pay by KHQR only while a code is set up and safe to offer", async () => {
  const { config } = await import("../../server/src/config.js");
  await call("POST", "/auth/login", { email: "admin@example.com", password: "test-only-password" });
  const adminCookie = cookie;
  const manager = { fullName: "Boss", email: "boss@example.com", password: "test-only-password", role: "MANAGER" };
  assert.equal((await call("POST", "/users", manager)).status, 201);
  await call("POST", "/auth/login", manager);
  const swap = { name: "Other", image: "data:image/png;base64,iVBORw0KGgo=" };
  assert.equal((await call("GET", "/settings/khqr")).body.canChange, false);
  assert.equal((await call("PUT", "/settings/khqr", swap)).status, 403, "only an admin sets the code");
  assert.equal((await call("DELETE", "/settings/khqr")).status, 403);
  cookie = adminCookie;
  const dress = { name: "Q", sku: "KHQR1", category: "Finished Good", unitPrice: 5, stock: 9, shopCategory: "Dresses" };
  const product = await call("POST", "/products", dress);
  const code = { name: "My Shop", image: "data:image/png;base64,iVBORw0KGgo=" };
  const order = {
    phone: "012 345 678",
    address: "Street 1",
    payment: "KHQR",
    items: [{ productId: product.body.id, quantity: 1 }],
  };

  cookie = "";
  assert.equal((await call("PUT", "/settings/khqr", code)).status, 401, "only staff can set the code");
  const shopper = { name: "Payer", email: "payer@example.com", password: "shopper-password" };
  await call("POST", "/shop/account/register", shopper);
  const shopperCookie = cookie;
  assert.equal((await call("POST", "/shop/orders", order)).status, 400, "no code uploaded yet");

  cookie = adminCookie;
  assert.equal((await call("PUT", "/settings/khqr", code)).status, 200);
  assert.equal((await call("GET", "/shop")).body.khqr.name, "My Shop");

  cookie = shopperCookie;
  assert.equal((await call("POST", "/shop/orders", order)).status, 201);
  const [placed] = (await call("GET", "/shop/account/orders")).body;
  assert.deepEqual([placed.payMethod, placed.paid], ["KHQR", false]);
  assert.equal((await call("POST", `/orders/${placed.id}/pay`)).status, 401, "customers cannot mark orders paid");

  cookie = adminCookie;
  assert.ok((await call("POST", `/orders/${placed.id}/pay`)).body.paidAt);
  cookie = shopperCookie;
  assert.equal((await call("GET", "/shop/account/orders")).body[0].paid, true);
  cookie = adminCookie;
  assert.equal((await call("POST", `/orders/${placed.id}/unpay`)).body.paidAt, null);
  const issue = { message: "We have not received your payment." };
  assert.equal((await call("POST", `/orders/${placed.id}/payment-issue`, issue)).status, 200);
  assert.equal((await call("POST", `/orders/${placed.id}/refund`, { amount: 1, note: "x" })).status, 409, "not paid");
  cookie = shopperCookie;
  assert.equal((await call("GET", "/shop/account/orders")).body[0].paymentIssue, issue.message);
  assert.equal((await call("POST", `/orders/${placed.id}/refund`, { amount: 1, note: "x" })).status, 401);

  cookie = adminCookie;
  assert.equal((await call("POST", `/orders/${placed.id}/pay`)).body.paymentIssue, "", "paying solves it");
  assert.equal((await call("POST", `/orders/${placed.id}/payment-issue`, issue)).status, 409, "already paid");
  const total = placed.totalAmount;
  const tooMuch = { amount: total + 1, note: "Out of stock" };
  assert.equal((await call("POST", `/orders/${placed.id}/refund`, tooMuch)).status, 400);
  assert.equal((await call("POST", `/orders/${placed.id}/refund`, { amount: total, note: " " })).status, 400);
  assert.equal(
    (await call("POST", `/orders/${placed.id}/refund`, { amount: total, note: "Out of stock" })).status,
    200,
  );
  assert.equal((await call("POST", `/orders/${placed.id}/unpay`)).status, 409, "refund recorded");
  assert.equal((await call("POST", `/orders/${placed.id}/fulfill`)).status, 409, "refunded in full");
  cookie = shopperCookie;
  assert.equal((await call("GET", "/shop/account/orders")).body[0].refund.amount, total);

  const request = `/shop/account/orders/${placed.id}/refund-request`;
  assert.equal((await call("POST", request, { message: "Too late" })).status, 409, "already refunded");

  cookie = adminCookie;
  assert.equal((await call("DELETE", `/orders/${placed.id}/refund`)).body.refundedAt, null);
  cookie = shopperCookie;
  assert.equal((await call("POST", request, { message: " " })).status, 400);
  await call("POST", "/shop/account/register", { ...shopper, email: "stranger@example.com" });
  assert.equal((await call("POST", request, { message: "Mine" })).status, 404, "someone else's order");
  cookie = shopperCookie;
  assert.equal((await call("POST", request, { message: "Wrong size" })).status, 204);
  cookie = adminCookie;
  const declined = await call("POST", `/orders/${placed.id}/refund-decline`, { message: "Already sent" });
  assert.deepEqual([declined.body.refundRequest, declined.body.refundReply], ["Wrong size", "Already sent"]);
  const cancelled = await call("POST", `/orders/${placed.id}/refund`, { amount: 1, note: "Ok", cancelOrder: true });
  assert.deepEqual([cancelled.body.status, cancelled.body.refundReply], ["CANCELLED", ""]);
  assert.equal(
    (await call("POST", `/orders/${placed.id}/refund`, { amount: 1, note: "Ok", restock: true })).status,
    409,
    "nothing left the warehouse",
  );
  await call("DELETE", `/orders/${placed.id}/refund`);

  const stockNow = async () =>
    (await call("GET", "/products")).body.find((item: { id: number }) => item.id === product.body.id).stock;
  const sold = await call("POST", "/orders", { customer: "Walk in", items: order.items });
  const before = await stockNow();
  await call("POST", `/orders/${sold.body.id}/fulfill`);
  await call("POST", `/orders/${sold.body.id}/pay`);
  assert.equal(await stockNow(), before - 1);
  const returned = { amount: 1, note: "Returned", restock: true };
  assert.equal((await call("POST", `/orders/${sold.body.id}/refund`, returned)).status, 200);
  assert.equal(await stockNow(), before);
  assert.equal((await call("POST", `/orders/${sold.body.id}/refund`, returned)).status, 409, "only once");
  assert.equal(await stockNow(), before);
  await call("POST", `/orders/${placed.id}/unpay`);
  await call("POST", `/orders/${placed.id}/cancel`);
  assert.equal((await call("POST", `/orders/${placed.id}/pay`)).status, 409);
  cookie = shopperCookie;

  cookie = adminCookie;
  const aba = { bank: "ABA", accountName: "My Shop", accountNumber: "000 111 222" };
  const half = { bank: "Wing", accountName: "My Shop", accountNumber: "" };
  assert.equal((await call("PUT", "/settings/banks", { accounts: [half] })).status, 400);
  assert.equal((await call("PUT", "/settings/banks", { accounts: [aba] })).status, 200);
  cookie = shopperCookie;
  assert.equal((await call("PUT", "/settings/banks", { accounts: [] })).status, 401, "customers cannot change it");
  assert.equal((await call("GET", "/shop")).body.banks[0].accountNumber, aba.accountNumber);
  assert.equal((await call("POST", "/shop/orders", { ...order, payment: "Wing" })).status, 400, "not set up");
  assert.equal((await call("POST", "/shop/orders", { ...order, payment: "ABA" })).status, 201);
  const mine = async () => (await call("GET", "/shop/account/orders")).body;
  const transfer = (await mine()).find((item: { payMethod: string }) => item.payMethod === "ABA");
  const sent = `/shop/account/orders/${transfer.id}/payment-sent`;
  assert.equal((await call("POST", sent, { paymentRef: "1" })).status, 400);
  cookie = adminCookie;
  await call("POST", `/orders/${transfer.id}/payment-issue`, { message: "Not arrived" });
  cookie = shopperCookie;
  assert.equal((await call("POST", sent, { paymentRef: "TRX-12345" })).status, 204);
  const waiting = (await mine()).find((item: { id: number }) => item.id === transfer.id);
  assert.deepEqual([waiting.paymentRef, waiting.paymentIssue, waiting.paid], ["TRX-12345", "", false]);
  cookie = adminCookie;
  await call("POST", `/orders/${transfer.id}/pay`);
  cookie = shopperCookie;
  assert.equal((await call("POST", sent, { paymentRef: "TRX-99999" })).status, 409, "already confirmed");

  // ABA PayWay, played by a local stand-in that checks the signatures the way the guide describes.
  const testKey = "test-only-payway-key";
  let approved = 0;
  let qrRequests = 0;
  const gateway = createServer((request, response) => {
    let raw = "";
    request.on("data", (chunk) => (raw += chunk));
    request.on("end", () => {
      const body = JSON.parse(raw);
      const qr = request.url?.endsWith("generate-qr");
      const signed = qr
        ? [
            "req_time",
            "merchant_id",
            "tran_id",
            "amount",
            "payment_option",
            "currency",
            "lifetime",
            "qr_image_template",
          ]
        : ["req_time", "merchant_id", "tran_id"];
      const expected = createHmac("sha512", testKey)
        .update(signed.map((field) => body[field]).join(""))
        .digest("base64");
      if (body.hash !== expected) return response.end(JSON.stringify({ status: { code: "1" } }));
      if (qr) qrRequests += 1;
      response.end(
        JSON.stringify(
          qr
            ? { qrImage: "data:image/png;base64,AAAA", abapay_deeplink: "abamobilebank://test", status: { code: "0" } }
            : {
                data: {
                  payment_status: approved ? "APPROVED" : "PENDING",
                  total_amount: approved,
                  payment_currency: "USD",
                  apv: "123456",
                },
              },
        ),
      );
    });
  });
  await new Promise<void>((resolve) => gateway.listen(0, resolve));
  gateway.unref();
  cookie = shopperCookie;
  assert.equal((await call("POST", "/shop/orders", { ...order, payment: "ABA PayWay" })).status, 400, "no keys yet");
  process.env.PAYWAY_MERCHANT_ID = "test-merchant";
  process.env.PAYWAY_API_KEY = testKey;
  process.env.PAYWAY_BASE_URL = `http://127.0.0.1:${(gateway.address() as AddressInfo).port}`;
  const online = (await call("POST", "/shop/orders", { ...order, payment: "ABA PayWay" })).body;
  const payway = `/shop/account/orders/${online.id}/payway`;
  assert.equal((await call("POST", payway)).body.deeplink, "abamobilebank://test");
  await call("POST", payway);
  assert.equal(qrRequests, 1, "an unexpired code is reused");
  assert.equal((await call("POST", `${payway}/check`)).body.paid, false);
  approved = online.totalAmount - 1;
  assert.equal((await call("POST", `${payway}/check`)).body.paid, false, "too little money");
  const short = (await mine()).find((item: { id: number }) => item.id === online.id);
  assert.match(short.paymentIssue, /different/);
  approved = online.totalAmount;
  cookie = adminCookie;
  const confirmed = await call("POST", `/orders/${online.id}/payway-check`);
  assert.ok(confirmed.body.paidAt);
  assert.deepEqual([confirmed.body.paymentRef, confirmed.body.paymentIssue], ["PayWay 123456", ""]);
  delete process.env.PAYWAY_MERCHANT_ID;
  delete process.env.PAYWAY_API_KEY;
  delete process.env.PAYWAY_BASE_URL;
  gateway.close();

  // A deployed demo site still shows the code, marked as a demo so nobody pays to it.
  assert.equal((await call("GET", "/shop")).body.khqr.demo, false);
  config.isServerless = true;
  assert.equal((await call("GET", "/shop")).body.khqr.demo, true);
  config.isServerless = false;
});

test("shoppers can continue with Google or Facebook once it is set up", async () => {
  const open = (path: string, cookies = "") =>
    fetch(baseUrl + path, { redirect: "manual", headers: { cookie: cookies } });
  assert.equal((await open("/shop/auth/google")).status, 404, "off until the keys are set");

  process.env.GOOGLE_CLIENT_ID = process.env.FACEBOOK_APP_ID = "test-client";
  process.env.GOOGLE_CLIENT_SECRET = process.env.FACEBOOK_APP_SECRET = "test-secret";
  assert.deepEqual((await call("GET", "/shop")).body.social, { google: true, facebook: true });

  // Stand in for Google and Facebook, so the test never leaves this computer.
  let person = { sub: "g-1", name: "Gina", email: "gina@example.com", email_verified: true, aud: "test-client" };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.startsWith("https://oauth2.googleapis.com/")) {
      const claims = Buffer.from(JSON.stringify(person)).toString("base64url");
      return Response.json({ id_token: `x.${claims}.x` });
    }
    if (url.startsWith("https://graph.facebook.com/oauth/")) return Response.json({ access_token: "t" });
    if (url.startsWith("https://graph.facebook.com/me")) return Response.json({ id: "f-1", name: "Fay" });
    return realFetch(input, init);
  };

  async function signInWith(provider: string) {
    const start = await open(`/shop/auth/${provider}`);
    const state = new URL(start.headers.get("location")!).searchParams.get("state")!;
    const cookies = start.headers.get("set-cookie")!.split(";")[0];
    const done = await open(`/shop/auth/${provider}/callback?code=abc&state=${state}`, cookies);
    cookie = done.headers.get("set-cookie")?.split(";")[0] ?? "";
    return done.headers.get("location");
  }

  try {
    const forged = await open("/shop/auth/google/callback?code=abc&state=guess");
    assert.equal(forged.headers.get("location"), "/shop?signin=failed#account");

    assert.equal(await signInWith("google"), "/shop#account");
    const first = (await call("GET", "/shop/account")).body.customer;
    assert.deepEqual([first.name, first.email, first.social], ["Gina", "gina@example.com", "Google"]);
    assert.equal(await signInWith("google"), "/shop#account", "the same account again");
    const password = { login: "gina@example.com", password: "" };
    assert.equal((await call("POST", "/shop/account/login", password)).status, 400, "no password to guess");

    assert.equal(await signInWith("facebook"), "/shop#account");
    assert.equal((await call("GET", "/shop/account")).body.customer.social, "Facebook");

    // A signed-in customer can add Google, and only for themselves.
    const connect = async (as: string, proof?: string) => {
      const start = await open("/shop/auth/google?connect=1", as);
      const [state, who, real] = /=(.+)$/.exec(start.headers.get("set-cookie")!.split(";")[0])![1].split(".");
      const sent = `inventra_shop_state=${state}.${who}.${proof ?? real}`;
      const done = await open(`/shop/auth/google/callback?code=abc&state=${state}`, sent);
      return done.headers.get("location");
    };
    cookie = "";
    assert.equal(
      (await call("POST", "/shop/account/login", { login: "v@example.com", password: "a-new-password" })).status,
      200,
    );
    const owner = cookie;
    person = { ...person, sub: "g-3", email: "elsewhere@example.com" };
    assert.equal(await connect(owner, "not-the-proof"), "/shop?signin=failed#account", "a forged owner is refused");
    assert.equal(await connect(owner), "/shop?signin=connected#account");
    cookie = owner;
    assert.deepEqual((await call("GET", "/shop/account")).body.customer.connected, ["Google"]);
    assert.equal(await signInWith("google"), "/shop#account", "one tap now opens that account");
    assert.equal((await call("GET", "/shop/account")).body.customer.email, "v@example.com");

    await call("POST", "/shop/account/register", {
      name: "Other",
      email: "other2@example.com",
      password: "shopper-password",
    });
    assert.equal(await connect(cookie), "/shop?signin=already-linked#account", "one Google account, one customer");

    // Someone else's password account is never taken over by email.
    person = { ...person, sub: "g-2", email: "v@example.com" };
    assert.equal(await signInWith("google"), "/shop?signin=email-used#account");
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("the phone app signs in with a bearer token instead of a cookie", async () => {
  const send = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    fetch(baseUrl + path, {
      method,
      headers: { "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  // Earlier tests used up this address's sign-up attempts.
  const { resetRateLimit } = await import("../../server/src/lib/rateLimit.js");
  for (const ip of ["127.0.0.1", "::1", "::ffff:127.0.0.1"]) resetRateLimit(`shop-register:${ip}`);
  const person = { name: "App Shopper", email: "app@example.com", phone: "012 111 222", password: "app-password-1" };

  const website = await send("POST", "/shop/account/register", {}, person);
  assert.equal(website.status, 201);
  assert.equal((await website.json()).token, undefined, "the website is never given the token in the body");

  const login = await send("POST", "/shop/account/login", { "x-shop-client": "app" }, person);
  const { token } = await login.json();
  assert.match(token, /^[A-Za-z0-9_-]{20,}$/);

  const bearer = { authorization: `Bearer ${token}` };
  assert.equal((await send("GET", "/shop/account/orders", bearer)).status, 200);
  assert.equal(
    (await send("GET", "/shop/account/orders", { authorization: "Bearer not-a-real-token-value-here" })).status,
    401,
  );
  assert.equal((await send("GET", "/shop/account/orders", {})).status, 401);

  assert.equal((await send("POST", "/shop/account/logout", bearer)).status, 204);
  assert.equal((await send("GET", "/shop/account/orders", bearer)).status, 401, "signing out ends the token");
});

test("Google and Facebook sign-in for the phone app hands over a one-time code, never the token", async () => {
  const { createHash } = await import("node:crypto");
  const { issueAppHandoff } = await import("../../server/src/modules/shop/shop.session.js");
  const { prisma } = await import("../../server/src/lib/prisma.js");
  const send = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    fetch(baseUrl + path, {
      method,
      headers: { "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const exchange = (code: string, verifier: string) => send("POST", "/shop/auth/app-exchange", {}, { code, verifier });

  const customer = await prisma.shopCustomer.create({
    data: { name: "Social Shopper", email: "social-app@example.com", googleId: "test-google-id", passwordHash: "" },
  });
  const verifier = "a-long-random-secret-that-only-the-app-knows";
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const code = await issueAppHandoff(customer.id, challenge);

  // Someone who caught only the code, or has the wrong secret, gets nothing.
  assert.equal((await exchange(code, "some-other-secret-value-of-enough-length")).status, 400);
  assert.equal((await exchange("not-a-real-code-but-long-enough", verifier)).status, 400);

  const good = await exchange(code, verifier);
  assert.equal(good.status, 200);
  const { token } = await good.json();
  const me = await send("GET", "/shop/account", { authorization: `Bearer ${token}` });
  assert.equal((await me.json()).customer.name, "Social Shopper");

  assert.equal((await exchange(code, verifier)).status, 400, "a code works only once");
  // The stored code row is not itself a usable sign-in token.
  assert.equal((await send("GET", "/shop/account/orders", { authorization: `Bearer ${code}` })).status, 401);

  // The start address refuses a malformed challenge before it reaches Google or Facebook.
  assert.equal((await send("GET", "/shop/auth/google?app=short", {})).status, 400);
  const started = await fetch(`${baseUrl}/shop/auth/google?app=${challenge}`, { redirect: "manual" });
  assert.equal(started.status, 302);
  assert.match(started.headers.get("set-cookie") ?? "", /inventra_shop_state=[\w-]+\.app\.[\w-]{43};/);
});
