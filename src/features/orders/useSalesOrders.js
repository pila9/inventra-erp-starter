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

  return { ...orders, create, process, fulfill, cancel, setPaid };
}
