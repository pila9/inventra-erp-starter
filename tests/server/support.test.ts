import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { supportMessage } from "../../server/src/lib/telegram.js";
import { parseSupportTicket } from "../../server/src/modules/support/support.schema.js";

// A throwaway database, set before the app is imported so development data is never touched.
process.env.DATABASE_URL = `file:${join(mkdtempSync(join(tmpdir(), "inventra-support-test-")), "test.db")}`;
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
  await call("POST", "/auth/setup", {
    setupSecret: process.env.AUTH_SETUP_SECRET,
    fullName: "Test Admin",
    email: "admin@example.com",
    password: "test-only-password",
  });
});

after(async () => {
  server.close();
  (await import("../../server/src/lib/prisma.js")).prisma.$disconnect();
});

const ticket = (extra: object) => ({
  requester: "Dara",
  category: "GENERAL",
  description: "Is the red dress in M?",
  ...extra,
});

test("a support message needs any one way to reach the customer, not always an email", () => {
  const ok = (extra: object) => typeof parseSupportTicket(ticket(extra)) === "object";
  assert.ok(ok({ phone: "012 345 678" }));
  assert.ok(ok({ telegram: "@dara_k" }));
  assert.ok(ok({ email: "dara@example.com" }));
  assert.equal(parseSupportTicket(ticket({})), "Add a phone number, Telegram or email so we can answer you.");
  assert.match(String(parseSupportTicket(ticket({ email: "nope" }))), /email address/);
  assert.match(String(parseSupportTicket(ticket({ phone: "abc" }))), /phone number/);
});

test("the subject is optional: the start of the message is used", () => {
  const parsed = parseSupportTicket(ticket({ phone: "012 345 678", description: "Hello!\nSecond line" }));
  assert.ok(typeof parsed === "object" && parsed.subject === "Hello!");
  const long = parseSupportTicket(ticket({ phone: "012 345 678", description: "x".repeat(300) }));
  assert.ok(typeof long === "object" && long.subject.length === 80);
});

test("a Telegram link is shortened to the username", () => {
  const parsed = parseSupportTicket(ticket({ telegram: "https://t.me/dara_k" }));
  assert.ok(typeof parsed === "object" && parsed.telegram === "dara_k");
});

test("the shop takes a message with only a Telegram name, and staff see how to answer", async () => {
  const sent = await call("POST", "/shop/messages", { name: "Dara", telegram: "@dara_k", message: "Do you deliver?" });
  assert.equal(sent.status, 201);
  assert.equal((await call("POST", "/shop/messages", { name: "Dara", message: "Hi" })).status, 400);
  const tickets = (await call("GET", "/support/tickets")).body;
  assert.equal(tickets.length, 1);
  assert.equal(tickets[0].telegram, "@dara_k");
  assert.equal(tickets[0].email, "");
  assert.equal(tickets[0].subject, "Do you deliver?");
});

test("the Telegram alert says who wrote, how to answer, and links to Support", () => {
  const base = {
    id: 3,
    requester: "Dara",
    email: "",
    phone: "012 345 678",
    telegram: "@dara_k",
    subject: "S",
    description: "Do you deliver?",
  };
  delete process.env.ADMIN_URL;
  delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const text = "💬 New support message\nFrom: Dara\nPhone: 012 345 678\nTelegram: @dara_k\nMessage: Do you deliver?";
  assert.equal(supportMessage(base), text);
  process.env.ADMIN_URL = "https://shop.example/admin";
  assert.equal(supportMessage(base), `${text}\n👉 Open Support: https://shop.example/admin#support`);
  delete process.env.ADMIN_URL;
});
