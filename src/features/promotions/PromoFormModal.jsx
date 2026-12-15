import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { localDateString } from "../../utils/date.js";
import { endOfDay, promoTypeLabels, startOfDay } from "./promoText.js";

const blank = {
  code: "",
  description: "",
  type: "PERCENT",
  value: "",
  minOrderAmount: "",
  startsAt: "",
  endsAt: "",
  maxUses: "",
  oncePerCustomer: false,
  active: true,
};

const toForm = (promo) => ({
  code: promo.code,
  description: promo.description,
  type: promo.type,
  value: String(promo.value),
  minOrderAmount: promo.minOrderAmount ? String(promo.minOrderAmount) : "",
  startsAt: promo.startsAt ? localDateString(new Date(promo.startsAt)) : "",
  endsAt: promo.endsAt ? localDateString(new Date(promo.endsAt)) : "",
  maxUses: promo.maxUses === null ? "" : String(promo.maxUses),
  oncePerCustomer: promo.oncePerCustomer,
  active: promo.active,
});

/** Make a new promo code, or change one. The code itself cannot change once it is made. */
export function PromoFormModal({ promo, onSubmit, onClose }) {
  const { form, setField, bind } = useForm(promo ? toForm(promo) : blank);
  const { saving, error, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      await onSubmit({
        code: form.code,
        description: form.description,
        type: form.type,
        value: Number(form.value),
        minOrderAmount: form.minOrderAmount === "" ? 0 : Number(form.minOrderAmount),
        startsAt: startOfDay(form.startsAt),
        endsAt: endOfDay(form.endsAt),
        maxUses: form.maxUses === "" ? null : Number(form.maxUses),
        oncePerCustomer: form.oncePerCustomer,
        active: form.active,
      });
      onClose();
    });

  return (
    <Modal
      titleId="promo-form-title"
      title={promo ? `Edit ${promo.code}` : "New promo code"}
      subtitle="Customers type this code in their bag to get a discount."
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <label>
          Code customers type
          <input
            required
            maxLength="30"
            placeholder="WELCOME10"
            readOnly={Boolean(promo)}
            {...bind("code")}
            onChange={(event) => setField("code", event.target.value.toUpperCase())}
          />
          <small>Letters, numbers, - and _ only. Capital letters do not matter to customers.</small>
        </label>
        <div className="form-grid">
          <label>
            Discount type
            <select {...bind("type")}>
              {Object.entries(promoTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            {form.type === "PERCENT" ? "Percent off (1 to 100)" : "Dollars off (USD)"}
            <input
              required
              type="number"
              min="0.01"
              max={form.type === "PERCENT" ? "100" : "100000"}
              step={form.type === "PERCENT" ? "1" : "0.01"}
              {...bind("value")}
            />
          </label>
        </div>
        <label>
          Smallest order, in USD (optional)
          <input type="number" min="0" step="0.01" placeholder="No minimum" {...bind("minOrderAmount")} />
        </label>
        <div className="form-grid">
          <label>
            First day (optional)
            <input type="date" {...bind("startsAt")} />
          </label>
          <label>
            Last day (optional)
            <input type="date" {...bind("endsAt")} />
          </label>
        </div>
        <label>
          Most times it can be used in total (optional)
          <input type="number" min="1" step="1" placeholder="No limit" {...bind("maxUses")} />
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={form.oncePerCustomer}
            onChange={(event) => setField("oncePerCustomer", event.target.checked)}
          />
          Each customer can use it only once
        </label>
        <label className="check-row">
          <input type="checkbox" checked={form.active} onChange={(event) => setField("active", event.target.checked)} />
          Switched on
        </label>
        <label>
          Note for your team (optional, customers never see it)
          <input maxLength="200" placeholder="Facebook giveaway, March" {...bind("description")} />
        </label>
        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving}>
          {promo ? "Save changes" : "Create code"}
        </ModalActions>
      </form>
    </Modal>
  );
}
