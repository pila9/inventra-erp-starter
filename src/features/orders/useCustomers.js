import { customersApi } from "../../api/index.js";
import { useMountEffect } from "../../hooks/useMountEffect.js";
import { useResource } from "../../hooks/useResource.js";
import { replaceById } from "../../utils/collections.js";

const noCustomers = [];
const byName = (a, b) => a.name.localeCompare(b.name);

/** Saved customers, loaded when the Orders screen opens. */
export function useCustomers() {
  const customers = useResource(customersApi.list, { initial: noCustomers });
  const { setData, load } = customers;
  useMountEffect(() => {
    load();
  });

  /** Creates a customer, or updates it when `id` is given. */
  async function save(id, input) {
    const saved = id ? await customersApi.update(id, input) : await customersApi.create(input);
    setData((current) => (id ? replaceById(current, saved) : [...current, saved]).toSorted(byName));
  }

  async function remove(id) {
    await customersApi.remove(id);
    setData((current) => current.filter((customer) => customer.id !== id));
  }

  return { ...customers, save, remove };
}
