import { ordersApi } from "../../api/index.js";
import { useResource } from "../../hooks/useResource.js";
import { replaceById } from "../../utils/collections.js";
import { salesOrderNumber } from "../../utils/format.js";

const noOrders = [];

/**
 * @param onStockChanged re-reads inventory after stock moved; may throw
 * @param onFulfillFailed reloads inventory, which may be what made fulfillment fail
 */
export function useSalesOrders({ notify, confirm, onStockChanged, onFulfillFailed }) {
  const orders = useResource(ordersApi.list, { initial: noOrders });
  const { setData, load } = orders;

  async function create(input) {
    const order = await ordersApi.create(input);
    setData((current) => [order, ...current]);
    notify(`Order ${salesOrderNumber(order.id)} created`);
  }

  /** Runs a status change that has no side effects on stock. */
  async function changeStatus(request, orderId, outcome, failure) {
    try {
      const order = await request(orderId);
      setData((current) => replaceById(current, order));
      notify(`Order ${salesOrderNumber(order.id)} ${outcome}`);
    } catch (error) {
      notify(`${failure}: ${error.message}`, "error");
    }
  }

  const process = (orderId) => changeStatus(ordersApi.process, orderId, "is processing", "Could not process order");
  async function cancel(orderId) {
    const accepted = await confirm({
      title: `Cancel order ${salesOrderNumber(orderId)}?`,
      message: "A cancelled order cannot be reopened.",
      confirmLabel: "Cancel order",
    });
    if (accepted) await changeStatus(ordersApi.cancel, orderId, "cancelled", "Could not cancel order");
  }

  async function fulfill(orderId) {
    let order;
    try {
      order = await ordersApi.fulfill(orderId);
    } catch (error) {
      notify(`Could not fulfill order: ${error.message}`, "error");
      await Promise.all([onFulfillFailed(), load()]);
      return;
    }
    setData((current) => replaceById(current, order));
    notify(`Order ${salesOrderNumber(order.id)} fulfilled`);
    try {
      await onStockChanged();
    } catch (error) {
      notify(`Order fulfilled, but inventory could not be refreshed: ${error.message}`, "error");
    }
  }

  const setPaid = (order) =>
    order.paidAt
      ? changeStatus(ordersApi.unpay, order.id, "marked as not paid", "Could not change payment")
      : changeStatus(ordersApi.pay, order.id, "marked as paid", "Could not change payment");

  async function checkPayway(id) {
    try {
      const order = await ordersApi.paywayCheck(id);
      setData((current) => replaceById(current, order));
      const answer = order.paidAt ? "ABA PayWay confirms the payment" : "no completed payment found at ABA PayWay";
      notify(`Order ${salesOrderNumber(order.id)}: ${answer}`);
    } catch (error) {
      notify(`Could not check with ABA PayWay: ${error.message}`, "error");
    }
  }

  /** Used by the payment dialogs, which show errors themselves. */
  async function save(request, outcome) {
    const order = await request;
    setData((current) => replaceById(current, order));
    notify(`Order ${salesOrderNumber(order.id)}: ${outcome}`);
  }

  const setPaymentIssue = (id, message) =>
    save(ordersApi.paymentIssue(id, message), message ? "customer can see the problem" : "payment problem cleared");
  async function refund(id, input) {
    await save(ordersApi.refund(id, input), "refund recorded");
    if (!input.restock) return;
    try {
      await onStockChanged();
    } catch (error) {
      notify(`Refund recorded, but inventory could not be refreshed: ${error.message}`, "error");
    }
  }
  const declineRefund = (id, message) => save(ordersApi.declineRefund(id, message), "customer can see your answer");
  const removeRefund = (id) => save(ordersApi.removeRefund(id), "refund record removed");

  return {
    ...orders,
    create,
    process,
    fulfill,
    cancel,
    setPaid,
    setPaymentIssue,
    refund,
    declineRefund,
    removeRefund,
    checkPayway,
  };
}
