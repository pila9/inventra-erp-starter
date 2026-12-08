import { useEffect, useMemo, useState } from "react";
import { productsApi } from "../../api/index.js";
import { useResource } from "../../hooks/useResource.js";
import { replaceById } from "../../utils/collections.js";
import { stockStatus } from "../../utils/stock.js";

export const pageSize = 10;
const noProducts = [];

/**
 * Product data, list filters and product actions. Lives in `Workspace` so filters and
 * selection survive switching screens, and so other modules can read and refresh products.
 */
export function useInventory(notify) {
  const products = useResource(productsApi.list, { initial: noProducts });
  const { data: items, setData: setItems, load } = products;
  const [filters, setFilters] = useState({ query: "", category: "All categories", stock: "All stock" });
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);

  const categories = useMemo(() => [...new Set(items.map((product) => product.category))].sort(), [items]);
  const filtered = useMemo(
    () =>
      items.filter((product) => {
        const matchesText = `${product.name} ${product.sku}`.toLowerCase().includes(filters.query.toLowerCase());
        const matchesCategory = filters.category === "All categories" || product.category === filters.category;
        const status = stockStatus(product).className;
        const matchesStock =
          filters.stock === "All stock" ||
          (filters.stock === "Low stock" && status === "low") ||
          (filters.stock === "Out of stock" && status === "out");
        return matchesText && matchesCategory && matchesStock;
      }),
    [items, filters],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  function setFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  }

  /** Clearing the search keeps the current page. */
  const clearQuery = () => setFilters((current) => ({ ...current, query: "" }));

  function toggleSelected(ids, selected) {
    setSelectedIds((current) =>
      selected ? [...new Set([...current, ...ids])] : current.filter((id) => !ids.includes(id)),
    );
  }

  /** Re-reads products without showing the loading state. Throws on failure. */
  async function refresh() {
    setItems(await productsApi.list());
  }

  async function addProduct(input) {
    const product = await productsApi.create(input);
    setItems((current) => [product, ...current]);
    setPage(1);
    notify("Product added to inventory");
  }

  async function recordSale(productId, quantity) {
    const updated = await productsApi.recordSale(productId, quantity);
    setItems((current) => replaceById(current, updated));
    notify("Sale recorded");
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete ${product.name} from inventory?`)) return;
    try {
      await productsApi.remove(product.id);
      setItems((current) => current.filter((item) => item.id !== product.id));
      toggleSelected([product.id], false);
      notify("Product deleted");
    } catch (error) {
      notify(`Could not delete product: ${error.message}`);
    }
  }

  async function deleteSelected() {
    if (!window.confirm(`Delete ${selectedIds.length} selected products?`)) return;
    const results = await Promise.allSettled(selectedIds.map((id) => productsApi.remove(id)));
    const deleted = selectedIds.filter((_, index) => results[index].status === "fulfilled");
    const failed = results.length - deleted.length;
    setItems((current) => current.filter((product) => !deleted.includes(product.id)));
    setSelectedIds([]);
    notify(
      failed
        ? `${deleted.length} deleted; ${failed} could not be deleted. Refreshing inventory.`
        : `${deleted.length} products deleted`,
    );
    if (failed) await load();
  }

  return {
    ...products,
    items,
    categories,
    filters,
    setFilter,
    clearQuery,
    filtered,
    page,
    setPage,
    pageCount,
    pageItems,
    selectedIds,
    toggleSelected,
    refresh,
    addProduct,
    recordSale,
    deleteProduct,
    deleteSelected,
  };
}
