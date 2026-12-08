import { useEffect, useMemo, useState } from "react";
import { productsApi } from "../../api/index.js";
import { useResource } from "../../hooks/useResource.js";
import { replaceById } from "../../utils/collections.js";
import { stockStatus } from "../../utils/stock.js";

export const pageSizes = [10, 25, 50];
const noProducts = [];

/**
 * Product data, list filters and product actions. Lives in `Workspace` so filters and
 * selection survive switching screens, and so other modules can read and refresh products.
 */
export function useInventory({ notify, confirm }) {
  const products = useResource(productsApi.list, { initial: noProducts });
  const { data: items, setData: setItems, load } = products;
  const [filters, setFilters] = useState({ query: "", category: "All categories", stock: "All stock" });
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [pageSize, setPageSizeValue] = useState(pageSizes[0]);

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

  function setPageSize(size) {
    setPageSizeValue(size);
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

  /** Uploads a chosen photo. The product is already saved, so a failure is reported, not thrown. */
  async function withPhoto(product, photo) {
    if (!photo) return product;
    try {
      return await productsApi.setImage(product.id, photo);
    } catch (error) {
      notify(`${product.name} saved, but not its photo: ${error.message}`, "error");
      return product;
    }
  }

  async function addProduct(input, photo) {
    const product = await withPhoto(await productsApi.create(input), photo);
    setItems((current) => [product, ...current]);
    setPage(1);
    notify("Product added to inventory");
  }

  async function recordSale(product, quantity) {
    const updated = await productsApi.recordSale(product.id, quantity);
    setItems((current) => replaceById(current, updated));
    notify(`Sold ${quantity} × ${product.name}`);
  }

  async function receive(product, quantity) {
    const updated = await productsApi.receive(product.id, quantity);
    setItems((current) => replaceById(current, updated));
    notify(`Received ${quantity} × ${product.name}`);
  }

  async function updateProduct(id, input, photo) {
    const updated = await withPhoto(await productsApi.update(id, input), photo);
    setItems((current) => replaceById(current, updated));
    notify(`${updated.name} saved`);
  }

  async function deleteProduct(product) {
    const accepted = await confirm({
      title: "Delete product?",
      message: `${product.name} will be removed from inventory. This cannot be undone.`,
      confirmLabel: "Delete product",
    });
    if (!accepted) return;
    try {
      await productsApi.remove(product.id);
      setItems((current) => current.filter((item) => item.id !== product.id));
      toggleSelected([product.id], false);
      notify("Product deleted");
    } catch (error) {
      notify(`Could not delete product: ${error.message}`, "error");
    }
  }

  async function deleteSelected() {
    const accepted = await confirm({
      title: `Delete ${selectedIds.length} selected products?`,
      message: "This cannot be undone.",
      confirmLabel: "Delete products",
    });
    if (!accepted) return;
    const results = await Promise.allSettled(selectedIds.map((id) => productsApi.remove(id)));
    const deleted = selectedIds.filter((_, index) => results[index].status === "fulfilled");
    const failed = results.length - deleted.length;
    setItems((current) => current.filter((product) => !deleted.includes(product.id)));
    setSelectedIds([]);
    if (failed) {
      notify(`${deleted.length} deleted; ${failed} are used by orders and could not be deleted.`, "error");
      await load();
    } else {
      notify(`${deleted.length} products deleted`);
    }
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
    pageSize,
    setPageSize,
    selectedIds,
    toggleSelected,
    refresh,
    addProduct,
    recordSale,
    receive,
    updateProduct,
    deleteProduct,
    deleteSelected,
  };
}
