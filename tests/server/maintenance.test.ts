import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

// A throwaway database, set before the app is imported so development data is never touched.
process.env.DATABASE_URL = `file:${join(mkdtempSync(join(tmpdir(), "inventra-maintenance-test-")), "test.db")}`;
process.env.AUTH_SETUP_SECRET = "test-only-setup-secret-0123456789abcdef";
process.env.TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_CHAT_ID = "";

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
  server = createServer(app).listen(0);
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

after(async () => {
  server.close();
  (await import("../../server/src/lib/prisma.js")).prisma.$disconnect();
});

test("maintenance mode closes the shop to orders until staff turn it off", async () => {
  await call("POST", "/auth/setup", {
    setupSecret: process.env.AUTH_SETUP_SECRET,
    fullName: "Test Admin",
    email: "admin@example.com",
    password: "test-only-password",
  });
  const staff = cookie;
  const settings = (await call("GET", "/settings")).body;
  assert.equal(settings.maintenanceMode, false);
  assert.equal((await call("GET", "/shop")).body.maintenance, null);
  assert.equal((await call("PATCH", "/settings", { ...settings, maintenanceMode: "yes" })).status, 400);
  assert.equal((await call("PATCH", "/settings", { ...settings, maintenanceMode: true })).status, 200);
  assert.match((await call("GET", "/shop")).body.maintenance, /come back soon/);

  cookie = "";
  const refused = await call("POST", "/shop/orders", {});
  assert.equal(refused.status, 503);
  assert.match(refused.body.error, /come back soon/);

  // A settings page that was opened before this feature existed must not reopen the shop.
  cookie = staff;
  const older = { ...settings };
  delete older.maintenanceMode;
  delete older.maintenanceMessage;
  assert.equal((await call("PATCH", "/settings", older)).body.maintenanceMode, true);

  await call("PATCH", "/settings", { ...settings, maintenanceMode: true, maintenanceMessage: "Back at 3 pm." });
  assert.equal((await call("GET", "/shop")).body.maintenance, "Back at 3 pm.");
  await call("PATCH", "/settings", { ...settings, maintenanceMode: false });
  assert.equal((await call("GET", "/shop")).body.maintenance, null);
});
