import { orderStatusLabels } from "../../constants/labels.js";
import { formatDate, salesOrderNumber } from "../../utils/format.js";

export const orderCsvColumns = [
  ["Order", "order"],
  ["Date", "date"],
  ["Customer", "customer"],
  ["Email", "email"],
  ["Status", "status"],
  ["Product", "productName"],
  ["SKU", "sku"],
  ["Quantity", "quantity"],
  ["Unit price", "unitPrice"],
  ["Line total", "lineTotal"],
];

/** One row per order line, so quantities can be summed in a spreadsheet. */
export const orderCsvRows = (orders) =>
  orders.flatMap((order) =>
    order.items.map((item) => ({
      ...item,
      order: salesOrderNumber(order.id),
      date: formatDate(order.createdAt),
      customer: order.customer,
      email: order.email,
      status: orderStatusLabels[order.status],
      lineTotal: (item.quantity * item.unitPrice).toFixed(2),
    })),
  );
