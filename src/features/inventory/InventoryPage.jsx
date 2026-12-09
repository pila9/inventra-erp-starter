import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, FileSpreadsheet, Images, Package, Plus, Trash2, X } from "lucide-react";
import { SearchField, SelectFilter } from "../../components/Controls.jsx";
import { EmptyState, ErrorState, Footnote, LoadingState } from "../../components/Feedback.jsx";
import { PageHeading } from "../../components/Page.jsx";
import { downloadCsv } from "../../utils/csv.js";
import { localDateString } from "../../utils/date.js";
import { ImportModal } from "./ImportModal.jsx";
import { PhotoViewer } from "./PhotoViewer.jsx";
import { ProductFormModal } from "./ProductFormModal.jsx";
import { ProductTable } from "./ProductTable.jsx";
import { SlidesModal } from "./SlidesModal.jsx";
import { StockMovementModal } from "./StockMovementModal.jsx";
import { pageSizes } from "./useInventory.js";

const csvColumns = [
  ["Name", "name"],
  ["SKU", "sku"],
  ["Category", "category"],
  ["Stock", "stock"],
  ["Incoming", "incoming"],
  ["Unit price", "unitPrice"],
  ["Low-stock alert at", "lowStockThreshold"],
];

export function InventoryPage({ inventory, defaultThreshold }) {
  const { items, filters, setFilter, filtered, page, setPage, pageCount, pageItems, selectedIds, loading, error } =
    inventory;
  const { pageSize } = inventory;
  // null = no dialog, otherwise { type: "add" | "color" | "edit" | "sale" | "receipt" | "slides", product }
  const [dialog, setDialog] = useState(null);
  const open = (type) => (product) => setDialog({ type, product });
  const close = () => setDialog(null);
  const exportCsv = () => downloadCsv(`inventory-${localDateString(new Date())}.csv`, csvColumns, filtered);
  const range = `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)}`;

  return (
    <section className="content">
      <PageHeading
        title="Inventory"
        badge={`(${items.length} items)`}
        description="Manage products, monitor stock levels, and keep your business moving."
      />

      <div className="toolbar">
        <SearchField
          label="Search inventory"
          placeholder="Search for inventory"
          iconSize={18}
          value={filters.query}
          onChange={(value) => setFilter("query", value)}
        >
          {filters.query && (
            <button type="button" aria-label="Clear search" onClick={inventory.clearQuery}>
              <X size={15} />
            </button>
          )}
        </SearchField>
        <SelectFilter
          label="Filter by category"
          value={filters.category}
          onChange={(value) => setFilter("category", value)}
        >
          <option>All categories</option>
          {inventory.categories.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </SelectFilter>
        <SelectFilter
          label="Filter by stock status"
          className="stock-select"
          value={filters.stock}
          onChange={(value) => setFilter("stock", value)}
        >
          <option>All stock</option>
          <option>Low stock</option>
          <option>Out of stock</option>
        </SelectFilter>
        <button className="secondary-button" type="button" onClick={exportCsv} disabled={!filtered.length}>
          <Download size={15} /> Export CSV
        </button>
        <button className="secondary-button" type="button" onClick={() => setDialog({ type: "import" })}>
          <FileSpreadsheet size={15} /> Import Excel
        </button>
        <button className="secondary-button" type="button" onClick={() => setDialog({ type: "slides" })}>
          <Images size={15} /> Shop slides
        </button>
        <button className="primary-button" type="button" onClick={() => setDialog({ type: "add" })}>
          <Plus size={18} /> Add Product
        </button>
        {selectedIds.length > 0 && (
          <button className="secondary-button bulk-delete" type="button" onClick={inventory.deleteSelected}>
            <Trash2 size={15} /> Delete selected ({selectedIds.length})
          </button>
        )}
      </div>

      <div className="table-card">
        <div className="table-scroll">
          <ProductTable
            products={pageItems}
            selectedIds={selectedIds}
            onToggle={inventory.toggleSelected}
            onSell={open("sale")}
            onReceive={open("receipt")}
            onAddColor={open("color")}
            onEdit={open("edit")}
            onViewPhoto={open("photo")}
            onDelete={inventory.deleteProduct}
          />
          {!loading && !error && pageItems.length === 0 && (
            <EmptyState
              icon={Package}
              title={items.length ? "No matching inventory" : "Your inventory is empty"}
              message={
                items.length ? "Try a different search or filter." : "Add your first product to start tracking stock."
              }
            />
          )}
          {loading && <LoadingState label="Loading inventory…" />}
          {error && (
            <ErrorState
              title="Could not load inventory"
              message={`${error}. Make sure the Node API is running.`}
              retryLabel="Try again"
              onRetry={inventory.load}
            />
          )}
        </div>
        <footer className="table-footer">
          <label className="rows-per-page">
            Rows per page
            <select value={pageSize} onChange={(event) => inventory.setPageSize(Number(event.target.value))}>
              {pageSizes.map((size) => (
                <option key={size}>{size}</option>
              ))}
            </select>
          </label>
          <span className="result-count">
            {filtered.length ? `${range} of ${filtered.length} results` : "0 results"}
          </span>
          <div className="pagination">
            <button
              className="secondary-button"
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft size={15} /> Previous
            </button>
            <button
              className="next-button"
              type="button"
              onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
              disabled={page >= pageCount}
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </footer>
      </div>
      <Footnote>Inventory changes are saved to your database.</Footnote>

      {dialog?.type === "photo" && <PhotoViewer product={dialog.product} onEdit={open("edit")} onClose={close} />}
      {dialog?.type === "import" && <ImportModal onClose={close} onDone={inventory.refresh} />}
      {dialog?.type === "slides" && <SlidesModal onClose={close} />}
      {["add", "color", "edit"].includes(dialog?.type) && (
        <ProductFormModal
          product={dialog.type === "edit" ? dialog.product : undefined}
          copyOf={dialog.type === "color" ? dialog.product : undefined}
          products={items}
          defaultThreshold={defaultThreshold}
          onSubmit={
            dialog.type === "edit"
              ? (input, photo) => inventory.updateProduct(dialog.product.id, input, photo)
              : inventory.addProduct
          }
          onClose={close}
        />
      )}
      {(dialog?.type === "sale" || dialog?.type === "receipt") && (
        <StockMovementModal
          type={dialog.type}
          product={dialog.product}
          onSubmit={dialog.type === "sale" ? inventory.recordSale : inventory.receive}
          onClose={close}
        />
      )}
    </section>
  );
}
