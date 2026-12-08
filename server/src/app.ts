import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { requireAuthentication, requireModulePermission } from "./middleware/auth.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { customersRouter } from "./modules/customers/customers.routes.js";
import { ordersRouter } from "./modules/orders/orders.routes.js";
import { productionRouter } from "./modules/production/production.routes.js";
import { productsRouter } from "./modules/products/products.routes.js";
import { reportsRouter } from "./modules/reports/reports.routes.js";
import { settingsRouter } from "./modules/settings/settings.routes.js";
import { supportRouter } from "./modules/support/support.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";

export const app = express();

// Vercel's proxy supplies the visitor's address. Without this, all visitors share one sign-in rate limit.
if (config.isServerless) app.set("trust proxy", 1);

app.use(cors());
app.use(express.json({ limit: config.jsonBodyLimit }));

// Public routes.
app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});
app.use("/api/auth", authRouter);

// Everything below needs a session and the module permission (see middleware/auth.ts).
app.use("/api", requireAuthentication, requireModulePermission);
app.use("/api/settings", settingsRouter);
app.use("/api/users", usersRouter);
app.use("/api/support", supportRouter);
app.use("/api/products", productsRouter);
app.use("/api/orders/customers", customersRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/reports", reportsRouter);
app.use("/api/production", productionRouter);

app.use(errorHandler);
