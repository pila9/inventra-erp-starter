import assert from "node:assert/strict";
import { test } from "node:test";
import { config } from "../../server/src/config.js";
import { assertNotDemoAccount } from "../../server/src/modules/users/users.demo.js";

test("demo accounts are locked unless demo logins are switched off", () => {
  process.env.VITE_SHOW_DEMO_LOGINS = "true";
  assert.throws(() => assertNotDemoAccount("admin@inventra.local"), /shared demo account/);
  assert.doesNotThrow(() => assertNotDemoAccount("someone@example.com"));

  process.env.VITE_SHOW_DEMO_LOGINS = "false";
  assert.doesNotThrow(() => assertNotDemoAccount("admin@inventra.local"));
});

test("every sign-in screen demo account is protected", async () => {
  delete process.env.VITE_SHOW_DEMO_LOGINS;
  const { readFile } = await import("node:fs/promises");
  const source = await readFile("src/config/demoLogins.js", "utf8");
  const shown = [...source.matchAll(/email: "([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(shown.sort(), [...config.demoAccountEmails].sort());
});
