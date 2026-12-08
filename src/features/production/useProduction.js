import { productionApi } from "../../api/index.js";
import { useResource } from "../../hooks/useResource.js";
import { replaceById } from "../../utils/collections.js";

const noOrders = [];

/** @param onStockChanged re-reads inventory after stock moved; may throw */
export function useProduction({ notify, onStockChanged }) {
  const orders = useResource(productionApi.list, { initial: noOrders });
  const { setData } = orders;

  async function create(input) {
    const order = await productionApi.create(input);
    setData((current) => [order, ...current]);
    notify("Production order created");
  }

  async function complete(orderId) {
    let order;
    try {
      order = await productionApi.complete(orderId);
    } catch (error) {
      notify(`Could not complete production: ${error.message}`);
      return;
    }
    setData((current) => replaceById(current, order));
    notify(`Production completed · ${order.quantity} ${order.outputProduct.name} added to stock`);
    try {
      await onStockChanged();
    } catch (error) {
      notify(`Production completed, but inventory could not be refreshed: ${error.message}`);
    }
  }

  async function cancel(orderId) {
    try {
      const order = await productionApi.cancel(orderId);
      setData((current) => replaceById(current, order));
      notify("Production order cancelled; inventory was not changed");
    } catch (error) {
      notify(`Could not cancel production: ${error.message}`);
    }
  }

  return { ...orders, create, complete, cancel };
}
