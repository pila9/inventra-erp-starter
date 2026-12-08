import { useState } from "react";
import { Check, ClipboardList, Factory, Plus } from "lucide-react";
import { DataState, Footnote } from "../../components/Feedback.jsx";
import { CardHeader, PageHeading, StatCard } from "../../components/Page.jsx";
import { ProductionOrderModal } from "./ProductionOrderModal.jsx";
import { ProductionTable } from "./ProductionTable.jsx";

export function ProductionPage({ products, production }) {
  const { data: orders, loading, error } = production;
  const [creating, setCreating] = useState(false);
  const finishedGoods = products.filter((product) => product.category === "Finished Good");
  const rawMaterials = products.filter((product) => product.category === "Raw Material");
  const canCreate = finishedGoods.length > 0 && rawMaterials.length > 0;
  const countWithStatus = (status) => orders.filter((order) => order.status === status).length;

  return (
    <section className="content">
      <PageHeading
        className="production-heading"
        title="Production"
        badge="Work orders"
        description="Plan manufacturing orders, check raw-material availability, and update finished stock."
      />

      <div className="production-summary">
        <StatCard icon={ClipboardList} label="Total work orders" value={orders.length} />
        <StatCard icon={Factory} tone="planned-icon" label="Planned" value={countWithStatus("PLANNED")} />
        <StatCard icon={Check} tone="completed-icon" label="Completed" value={countWithStatus("COMPLETED")} />
      </div>

      <div className="production-card">
        <CardHeader title="Production orders" description="Each order includes a bill of materials and stock movement.">
          <button className="primary-button" type="button" onClick={() => setCreating(true)} disabled={!canCreate}>
            <Plus size={17} /> New production order
          </button>
        </CardHeader>
        {!canCreate && (
          <div className="production-hint">
            Add at least one Finished Good and one Raw Material in Inventory before creating a production order.
          </div>
        )}
        <DataState
          loading={loading}
          loadingLabel="Loading production orders…"
          error={error}
          errorTitle="Could not load production orders"
          isEmpty={orders.length === 0}
          empty={{
            icon: Factory,
            title: "No production orders yet",
            message: "Create an order with a product and the raw materials needed to make it.",
          }}
        >
          <ProductionTable orders={orders} onComplete={production.complete} onCancel={production.cancel} />
        </DataState>
      </div>
      <Footnote>
        Completing an order consumes its listed materials and adds the produced quantity to finished stock.
      </Footnote>

      {creating && (
        <ProductionOrderModal
          finishedGoods={finishedGoods}
          rawMaterials={rawMaterials}
          onSubmit={production.create}
          onClose={() => setCreating(false)}
        />
      )}
    </section>
  );
}
