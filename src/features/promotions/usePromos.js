import { promosApi } from "../../api/index.js";
import { useResource } from "../../hooks/useResource.js";
import { replaceById } from "../../utils/collections.js";

const noPromos = [];

export function usePromos({ notify, confirm }) {
  const promos = useResource(promosApi.list, { initial: noPromos });
  const { setData } = promos;

  async function create(input) {
    const promo = await promosApi.create(input);
    setData((current) => [promo, ...current]);
    notify(`Promo code ${promo.code} created`);
  }

  async function update(id, input) {
    const promo = await promosApi.update(id, input);
    setData((current) => replaceById(current, promo));
    notify(`Promo code ${promo.code} saved`);
  }

  async function remove(promo) {
    const accepted = await confirm({
      title: `Delete ${promo.code}?`,
      message:
        "Customers can no longer use it. Orders that already used it keep their discount. To stop it for a while, switch it off instead.",
      confirmLabel: "Delete code",
    });
    if (!accepted) return;
    try {
      await promosApi.remove(promo.id);
      setData((current) => current.filter((item) => item.id !== promo.id));
      notify(`Promo code ${promo.code} deleted`);
    } catch (error) {
      notify(error.message);
    }
  }

  return { ...promos, create, update, remove };
}
