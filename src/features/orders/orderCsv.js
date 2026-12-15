import { orderStatusLabels } from "../../constants/labels.js";
import { formatDate, salesOrderNumber } from "../../utils/format.js";
import { paymentLabels, paymentState } from "./paymentState.js";

export const orderCsvColumns = [
  ["Order", "order"],
  ["Date", "date"],
  ["Customer", "customer"],
  ["Email", "email"],
  ["Status", "status"],
  ["Payment", "payment"],
  ["Product", "productName"],
  ["SKU", "sku"],
  ["Quantity", "quantity"],
  ["Unit price", "unitPrice"],
  ["Line total", "lineTotal"],
  ["Promo code", "discountCode"],
  ["Order discount", "discountAmount"],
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
      payment: paymentLabels[paymentState(order)],
      lineTotal: (item.quantity * item.unitPrice).toFixed(2),
      // Repeated on each line of the order, like the customer. Sum the order total, not this.
      discountCode: order.discountCode,
      discountAmount: order.discountAmount ? order.discountAmount.toFixed(2) : "",
    })),
  );
