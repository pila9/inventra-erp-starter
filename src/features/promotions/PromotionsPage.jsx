import { useState } from "react";
import { Pencil, Plus, Power, Tag, Trash2 } from "lucide-react";
import { DataState } from "../../components/Feedback.jsx";
import { CardHeader, PageHeading, StatCard } from "../../components/Page.jsx";
import { formatDate, formatMoney, plural } from "../../utils/format.js";
import { PromoFormModal } from "./PromoFormModal.jsx";
import { describeDiscount, promoState, promoStateLabels } from "./promoText.js";

export function PromotionsPage({ promos: promotions }) {
  const { data: promos, loading, error } = promotions;
  // null = closed, { promo: null } = adding, { promo } = editing
  const [editor, setEditor] = useState(null);
  const live = promos.filter((promo) => promoState(promo) === "LIVE").length;
  const uses = promos.reduce((total, promo) => total + promo.usedCount, 0);

  return (
    <section className="content">
      <PageHeading
        title="Promotions"
        badge="Promo codes"
        description="Make codes that give shop customers money off their bag."
      />
      <div className="production-summary">
        <StatCard icon={Tag} label="Promo codes" value={promos.length} />
        <StatCard icon={Power} tone="completed-icon" label="Live now" value={live} />
        <StatCard icon={Tag} tone="planned-icon" label="Times used" value={uses} />
      </div>
      <section className="production-card">
        <CardHeader
          title="Promo codes"
          description="A customer types the code in their bag, on the website or in the app."
        >
          <button className="primary-button" type="button" onClick={() => setEditor({ promo: null })}>
            <Plus size={16} /> New code
          </button>
        </CardHeader>
        <DataState
          loading={loading}
          loadingLabel="Loading promo codes…"
          error={error}
          errorTitle="Could not load promo codes"
          onRetry={promotions.load}
          isEmpty={promos.length === 0}
          empty={{
            icon: Tag,
            title: "No promo codes yet",
            message: "Make a code like WELCOME10 and share it with your customers.",
          }}
        >
          <div className="production-table-wrap">
            <table className="stack-table production-table">
              <thead>
                <tr>
                  <th>CODE</th>
                  <th>DISCOUNT</th>
                  <th>RULES</th>
                  <th>USED</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {promos.map((promo) => {
                  const state = promoState(promo);
                  return (
                    <tr key={promo.id}>
                      <td>
                        <code>{promo.code}</code>
                        {promo.description && <small className="order-notes">{promo.description}</small>}
                      </td>
                      <td data-label="Discount">
                        <b>{describeDiscount(promo)}</b>
                      </td>
                      <td data-label="Rules">
                        <small className="order-notes">
                          {[
                            promo.minOrderAmount > 0 && `Orders of ${formatMoney(promo.minOrderAmount)} or more`,
                            promo.startsAt && `From ${formatDate(promo.startsAt)}`,
                            promo.endsAt && `Until ${formatDate(promo.endsAt)}`,
                            promo.oncePerCustomer && "Once per customer",
                          ]
                            .filter(Boolean)
                            .join("\n") || "No rules"}
                        </small>
                      </td>
                      <td data-label="Used">
                        {promo.usedCount}
                        {promo.maxUses !== null && ` of ${promo.maxUses}`}
                        <small className="order-notes">{plural(promo.usedCount, "order")}</small>
                      </td>
                      <td data-label="Status">
                        <span className={`order-status ${state === "LIVE" ? "completed" : "cancelled"}`}>
                          {promoStateLabels[state]}
                        </span>
                      </td>
                      <td data-label="Action">
                        <div className="production-actions">
                          <button
                            className="user-action-button"
                            type="button"
                            onClick={() => promotions.update(promo.id, { ...promo, active: !promo.active })}
                          >
                            <Power size={14} /> {promo.active ? "Switch off" : "Switch on"}
                          </button>
                          <button
                            className="user-action-button"
                            type="button"
                            aria-label={`Edit ${promo.code}`}
                            onClick={() => setEditor({ promo })}
                          >
                            <Pencil size={14} /> Edit
                          </button>
                          <button
                            className="user-action-button"
                            type="button"
                            aria-label={`Delete ${promo.code}`}
                            onClick={() => promotions.remove(promo)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DataState>
      </section>
      {editor && (
        <PromoFormModal
          promo={editor.promo}
          onSubmit={(input) => (editor.promo ? promotions.update(editor.promo.id, input) : promotions.create(input))}
          onClose={() => setEditor(null)}
        />
      )}
    </section>
  );
}
