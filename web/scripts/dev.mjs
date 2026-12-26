// Starts the customer website on your computer. Ports come from the .env file in the main folder:
// VITE_PORT = the address you open (default 5178), API_PORT = the API, ADMIN_PORT = the admin app (default VITE_PORT + 1).
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)), quiet: true });
const port = Number(process.env.VITE_PORT || 5178);
const env = {
  ...process.env,
  API_PORT: process.env.API_PORT || "3001",
  ADMIN_PORT: process.env.ADMIN_PORT || String(port + 1),
};
const next = spawn("npx", ["next", "dev", "--hostname", "0.0.0.0", "--port", String(port)], {
  cwd: fileURLToPath(new URL("..", import.meta.url)),
  env,
  stdio: "inherit",
});
next.on("exit", (code) => process.exit(code ?? 0));
