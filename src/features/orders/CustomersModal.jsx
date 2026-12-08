import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";

const blank = { name: "", email: "", phone: "" };

/** Add, edit and remove saved customers. */
export function CustomersModal({ customers, onClose }) {
  const { form, setForm, bind } = useForm(blank);
  const [editingId, setEditingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const { saving, error, setError, run } = useSubmit();

  function reset() {
    setEditingId(null);
    setRemovingId(null);
    setForm(blank);
    setError("");
  }

  const submit = (event) =>
    run(event, async () => {
      await customers.save(editingId, form);
      reset();
    });

  function edit({ id, name, email, phone }) {
    reset();
    setEditingId(id);
    setForm({ name, email, phone });
  }

  /** The first click asks, the second removes. */
  async function remove(id) {
    if (removingId !== id) return setRemovingId(id);
    try {
      await customers.remove(id);
      reset();
    } catch (removeError) {
      setError(removeError.message);
    }
  }

  return (
    <Modal
      titleId="customers-modal-title"
      title="Customers"
      subtitle="Save a customer once, then pick them when creating an order."
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <label>
          Customer name
          <input required maxLength="120" {...bind("name")} />
        </label>
        <label>
          Email (optional)
          <input type="email" maxLength="254" {...bind("email")} />
        </label>
        <label>
          Phone (optional)
          <input type="tel" maxLength="40" {...bind("phone")} />
        </label>
        <FormError message={error || customers.error} />
        <ModalActions
          onCancel={editingId ? reset : onClose}
          saving={saving}
          cancelLabel={editingId ? "Cancel edit" : "Close"}
        >
          {editingId ? "Save changes" : "Add customer"}
        </ModalActions>
        <ul className="customer-list">
          {customers.data.map((customer) => (
            <li key={customer.id}>
              <span>
                <b>{customer.name}</b>
                <small>{[customer.email, customer.phone].filter(Boolean).join(" · ")}</small>
              </span>
              <button
                className="user-action-button"
                type="button"
                aria-label={`Edit ${customer.name}`}
                onClick={() => edit(customer)}
              >
                <Pencil size={14} />
              </button>
              <button
                className="user-action-button"
                type="button"
                aria-label={`Remove ${customer.name}`}
                onClick={() => remove(customer.id)}
              >
                {removingId === customer.id ? "Confirm" : <Trash2 size={14} />}
              </button>
            </li>
          ))}
          {!customers.data.length && <li>No saved customers yet.</li>}
        </ul>
      </form>
    </Modal>
  );
}
