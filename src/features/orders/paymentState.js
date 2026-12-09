/** The one thing staff most need to know about an order's money. */
export function paymentState(order) {
  if (order.refundedAt) return "REFUNDED";
  if (order.paidAt) return "PAID";
  if (order.paymentIssue) return "PROBLEM";
  return order.paymentRef ? "CHECK" : "UNPAID";
}

export const paymentLabels = {
  UNPAID: "Not paid",
  PAID: "Paid",
  PROBLEM: "Payment problem",
  CHECK: "Check payment",
  REFUNDED: "Refunded",
};

/** A customer is waiting for an answer. */
export const awaitsRefundAnswer = (order) => Boolean(order.refundRequest && !order.refundReply && !order.refundedAt);
