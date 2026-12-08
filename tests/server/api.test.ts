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
