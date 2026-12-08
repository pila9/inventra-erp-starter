import { useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Package, Plus, Trash2, X } from "lucide-react";
import { SearchField, SelectFilter } from "../../components/Controls.jsx";
import { EmptyState, ErrorState, Footnote, LoadingState } from "../../components/Feedback.jsx";
import { PageHeading } from "../../components/Page.jsx";
import { AddProductModal } from "./AddProductModal.jsx";
import { ProductTable } from "./ProductTable.jsx";
import { RecordSaleModal } from "./RecordSaleModal.jsx";
import { pageSize } from "./useInventory.js";

export function InventoryPage({ inventory, defaultThreshold }) {
  const { items, filters, setFilter, filtered, page, setPage, pageCount, pageItems, selectedIds, loading, error } =
    inventory;
  const [adding, setAdding] = useState(false);
  const [selling, setSelling] = useState(null);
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
        <div className="filter-control">
          <ClipboardList size={16} />
          <span>Filter</span>
        </div>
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
        <button className="primary-button" type="button" onClick={() => setAdding(true)}>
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
            onSell={setSelling}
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
          <span className="rows-per-page">
            Show {pageSize} rows <ChevronDown size={15} />
          </span>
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

      {adding && (
        <AddProductModal
          defaultThreshold={defaultThreshold}
          onSubmit={inventory.addProduct}
          onClose={() => setAdding(false)}
        />
      )}
      {selling && (
        <RecordSaleModal product={selling} onSubmit={inventory.recordSale} onClose={() => setSelling(null)} />
      )}
    </section>
  );
}
