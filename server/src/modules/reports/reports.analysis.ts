import { roundMoney } from "../../lib/money.js";

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** Stock that would run out within this many days is flagged. */
export const reorderWithinDays = 14;

type Order = {
  customer: string;
  totalAmount: number;
  fulfilledAt: Date | null;
  items: { productId: number; quantity: number; unitPrice: number }[];
};
type Product = { id: number; name: string; sku: string; category: string; stock: number };

const sum = <T>(list: T[], value: (item: T) => number) => list.reduce((total, item) => total + value(item), 0);
const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

function groupBy<T>(list: T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of list) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return groups;
}

function totals(orders: Order[]) {
  const revenue = roundMoney(sum(orders, (order) => order.totalAmount));
  return {
    revenue,
    orderCount: orders.length,
    unitsSold: sum(orders, (order) => sum(order.items, (item) => item.quantity)),
    averageOrderValue: orders.length ? roundMoney(revenue / orders.length) : 0,
  };
}

/** This period against the one before it. `change` is null when there is nothing to compare with. */
function compare(current: Order[], previous: Order[]) {
  const now = totals(current);
  const before = totals(previous);
  return (Object.keys(now) as (keyof typeof now)[]).map((metric) => ({
    metric,
    current: now[metric],
    previous: before[metric],
    change: before[metric] ? percent(now[metric] - before[metric], before[metric]) : null,
  }));
}

function byCustomer(orders: Order[]) {
  const total = sum(orders, (order) => order.totalAmount);
  // Names are typed per order, so ignore capitals and stray spaces when grouping.
  return [...groupBy(orders, (order) => order.customer.trim().toLowerCase()).values()]
    .map((group) => {
      const revenue = sum(group, (order) => order.totalAmount);
      return {
        customer: group[0].customer,
        orders: group.length,
        revenue: roundMoney(revenue),
        share: percent(revenue, total),
      };
    })
    .sort((left, right) => right.revenue - left.revenue);
}

function byCategory(orders: Order[], products: Product[]) {
  const categoryOf = new Map(products.map((product) => [product.id, product.category]));
  const lines = orders.flatMap((order) => order.items);
  const total = sum(lines, (line) => line.quantity * line.unitPrice);
  return [...groupBy(lines, (line) => categoryOf.get(line.productId) ?? "Other")]
    .map(([category, group]) => {
      const revenue = sum(group, (line) => line.quantity * line.unitPrice);
      return {
        category,
        units: sum(group, (line) => line.quantity),
        revenue: roundMoney(revenue),
        share: percent(revenue, total),
      };
    })
    .sort((left, right) => right.revenue - left.revenue);
}

function byWeekday(orders: Order[]) {
  const groups = groupBy(orders, (order) => weekdays[order.fulfilledAt!.getUTCDay()]);
  // Monday first.
  return [...weekdays.slice(1), weekdays[0]].map((weekday) => {
    const group = groups.get(weekday) ?? [];
    return { weekday, orders: group.length, revenue: roundMoney(sum(group, (order) => order.totalAmount)) };
  });
}

/** How long each finished good will last at the rate it sold during the period. */
function stockForecast(orders: Order[], products: Product[], periodDays: number) {
  const lines = orders.flatMap((order) => order.items);
  return products
    .filter((product) => product.category === "Finished Good")
    .map(({ id, name, sku, stock }) => {
      const sold = sum(
        lines.filter((line) => line.productId === id),
        (line) => line.quantity,
      );
      const daysLeft = sold ? Math.floor(stock / (sold / periodDays)) : null;
      let status = "Healthy";
      if (stock === 0) status = "Out of stock";
      else if (daysLeft === null) status = "No sales";
      else if (daysLeft <= reorderWithinDays) status = "Reorder soon";
      return { productName: name, sku, stock, sold, daysLeft, status };
    })
    .sort((left, right) => (left.daysLeft ?? Infinity) - (right.daysLeft ?? Infinity) || left.stock - right.stock);
}

export function analyzeSales(current: Order[], previous: Order[], products: Product[], periodDays: number) {
  return {
    comparison: compare(current, previous),
    customers: byCustomer(current),
    categories: byCategory(current, products),
    weekdays: byWeekday(current),
    stock: stockForecast(current, products, periodDays),
  };
}
