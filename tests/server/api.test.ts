import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

// A throwaway database, set before the app is imported so development data is never touched.
process.env.DATABASE_URL = `file:${join(mkdtempSync(join(tmpdir(), "inventra-test-")), "test.db")}`;
process.env.AUTH_SETUP_SECRET = "test-only-setup-secret-0123456789abcdef";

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
