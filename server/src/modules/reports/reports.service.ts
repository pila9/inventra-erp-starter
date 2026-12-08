import { roundMoney } from "../../lib/money.js";
import { prisma } from "../../lib/prisma.js";
import { analyzeSales } from "./reports.analysis.js";

export const dayMs = 86_400_000;

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** Parses a real calendar date in YYYY-MM-DD form (UTC), otherwise null. */
export function parseReportDate(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return isoDay(date) === value ? date : null;
}

type FulfilledOrder = {
  id: number;
  customer: string;
  totalAmount: number;
  fulfilledAt: Date | null;
  items: { productId: number; productName: string; sku: string; quantity: number; unitPrice: number }[];
};

/** Pure aggregation of fulfilled orders over an inclusive date range. */
export function summarizeSales(orders: FulfilledOrder[], fromDate: Date, toDate: Date) {
  const dailyTotals = new Map<string, { revenue: number; orders: number }>();
  const productTotals = new Map<string, { productName: string; sku: string; quantity: number; revenue: number }>();
  const orderRows = [];
  let revenue = 0;
  let unitsSold = 0;

  for (const order of orders) {
    revenue += order.totalAmount;
    const date = isoDay(order.fulfilledAt!);
    const day = dailyTotals.get(date) ?? { revenue: 0, orders: 0 };
    day.revenue += order.totalAmount;
    day.orders += 1;
    dailyTotals.set(date, day);

    for (const { productId, productName, sku, quantity, unitPrice } of order.items) {
      unitsSold += quantity;
      const key = `${productId}:${sku}`;
      const product = productTotals.get(key) ?? { productName, sku, quantity: 0, revenue: 0 };
      product.quantity += quantity;
      product.revenue += quantity * unitPrice;
      productTotals.set(key, product);
      orderRows.push({
        orderNumber: `SO-${String(order.id).padStart(5, "0")}`,
        fulfilledAt: date,
        customer: order.customer,
        productName,
        sku,
        quantity,
        unitPrice,
        lineTotal: roundMoney(quantity * unitPrice),
      });
    }
  }

  const daily = [];
  for (let time = fromDate.getTime(); time <= toDate.getTime(); time += dayMs) {
    const date = isoDay(new Date(time));
    const totals = dailyTotals.get(date) ?? { revenue: 0, orders: 0 };
    daily.push({ date, revenue: roundMoney(totals.revenue), orders: totals.orders });
  }

  const topProducts = [...productTotals.values()]
    .sort((left, right) => right.quantity - left.quantity || right.revenue - left.revenue)
    .slice(0, 10)
    .map((product) => ({ ...product, revenue: roundMoney(product.revenue) }));

  const roundedRevenue = roundMoney(revenue);
  return {
    summary: {
      revenue: roundedRevenue,
      orderCount: orders.length,
      unitsSold,
      averageOrderValue: orders.length ? roundMoney(roundedRevenue / orders.length) : 0,
    },
    daily,
    topProducts,
    orderRows,
  };
}

export async function salesReport(fromDate: Date, toDate: Date) {
  const end = new Date(toDate.getTime() + dayMs);
  const periodLength = end.getTime() - fromDate.getTime();
  const previousFrom = new Date(fromDate.getTime() - periodLength);
  const fulfilledBetween = (gte: Date, lt: Date) =>
    prisma.salesOrder.findMany({
      where: { status: "FULFILLED", fulfilledAt: { gte, lt } },
      include: { items: true },
      orderBy: { fulfilledAt: "asc" },
    });
  const [orders, previous, products] = await Promise.all([
    fulfilledBetween(fromDate, end),
    fulfilledBetween(previousFrom, fromDate),
    prisma.product.findMany({ select: { id: true, name: true, sku: true, category: true, stock: true } }),
  ]);
  return {
    ...summarizeSales(orders, fromDate, toDate),
    analysis: analyzeSales(orders, previous, products, periodLength / dayMs),
  };
}
