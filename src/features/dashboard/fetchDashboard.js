import { ordersApi, productionApi, productsApi, reportsApi, settingsApi, supportApi } from "../../api/index.js";
import { lastDays } from "../../utils/date.js";

export const dashboardDays = 14;

/** Loads only what the user is allowed to see; the rest comes back empty. */
export async function fetchDashboard({ permissions }) {
  const { from, to } = lastDays(dashboardDays);
  const when = (allowed, request, fallback) => (allowed ? request() : Promise.resolve(fallback));
  const [products, orders, productionOrders, tickets, report, settings] = await Promise.all([
    when(permissions.INVENTORY, productsApi.list, []),
    when(permissions.ORDERS, ordersApi.list, []),
    when(permissions.PRODUCTION, productionApi.list, []),
    when(permissions.SUPPORT, supportApi.list, []),
    when(permissions.REPORTS, () => reportsApi.sales(from, to), null),
    when(permissions.SETTINGS, settingsApi.get, null),
  ]);
  return { products, orders, productionOrders, tickets, report, settings, permissions };
}
