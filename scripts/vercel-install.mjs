// Vercel runs the "web" and "api" services at the same time in one folder.
// Two `npm install` runs there break each other. This lets only ONE install
// run; the other waits for it to finish. Safe if the services have separate
// folders too (each then installs on its own).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const lock = join(root, ".vercel-install.lock");
const done = join(lock, "done");
const failed = join(lock, "failed");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let owner = false;
try {
  mkdirSync(lock);
  owner = true;
} catch {
  owner = false;
}

if (owner) {
  const r = spawnSync("npm", ["install"], { cwd: root, stdio: "inherit" });
  writeFileSync(r.status === 0 ? done : failed, "");
  process.exit(r.status ?? 1);
}

console.log("Another service is installing packages; waiting for it...");
for (let i = 0; i < 600; i++) {
  if (existsSync(done)) process.exit(0);
  if (existsSync(failed)) {
    console.error("The other install failed.");
    process.exit(1);
  }
  await sleep(1000);
}
console.error("Timed out waiting for the install.");
process.exit(1);
