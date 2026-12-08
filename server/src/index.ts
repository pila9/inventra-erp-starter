import "dotenv/config";
import { app } from "./app.js";
import { config } from "./config.js";
import { prisma } from "./lib/prisma.js";

export default app;

// On Vercel the app is imported by api/index.ts and must not open its own port.
if (!config.isServerless) {
  const server = app.listen(config.port, "0.0.0.0", () => {
    console.log(`Inventra API listening on http://localhost:${config.port}`);
  });

  const shutdown = async () => {
    server.close();
    await prisma.$disconnect();
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
