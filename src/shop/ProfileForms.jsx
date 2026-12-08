import { useState } from "react";
import { useForm } from "../hooks/useForm.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { shopApi } from "./shopApi.js";

function Message({ error, success }) {
  if (error) {
    return (
      <p className="shop-error" role="alert">
        {error}
      </p>
    );
  }
  return success ? (
    <p className="shop-success" role="status">
      {success}
    </p>
  ) : null;
}

function DetailsForm({ customer, onUpdated }) {
  const { form, bind } = useForm({ name: customer.name, phone: customer.phone, address: customer.address });
  const { saving, error, run } = useSubmit();
  const [saved, setSaved] = useState(false);

  const submit = (event) =>
    run(event, async () => {
      setSaved(false);
      const { customer: next } = await shopApi.updateProfile(form);
      onUpdated(next);
      setSaved(true);
    });

  return (
    <form className="shop-panel shop-form" onSubmit={submit}>
      <div>
        <h2>My details</h2>
        <small>We fill these in for you at checkout.</small>
      </div>
      <label>
        Your name
        <input required maxLength="120" autoComplete="name" {...bind("name")} />
      </label>
      <label>
        Email
        <input type="email" value={customer.email} disabled />
        <small>Your email is your sign-in name and cannot be changed.</small>
      </label>
      <label>
        Phone number
        <input type="tel" maxLength="30" autoComplete="tel" placeholder="012 345 678" {...bind("phone")} />
      </label>
      <label>
        Delivery address
        <textarea rows="3" maxLength="300" autoComplete="street-address" {...bind("address")} />
      </label>
      <Message error={error} success={saved && "Your details are saved."} />
      <button className="shop-button" type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save details"}
      </button>
    </form>
  );
}

const noPasswords = { currentPassword: "", newPassword: "" };

function PasswordForm() {
  const { form, setForm, bind } = useForm(noPasswords);
  const { saving, error, run } = useSubmit();
  const [saved, setSaved] = useState(false);
  const [visible, setVisible] = useState(false);
  const type = visible ? "text" : "password";

  const submit = (event) =>
    run(event, async () => {
      setSaved(false);
      await shopApi.changePassword(form);
      setForm(noPasswords);
      setSaved(true);
    });

  return (
    <form className="shop-panel shop-form" onSubmit={submit}>
      <div>
        <h2>Password</h2>
        <small>Changing it signs out your other devices.</small>
      </div>
      <label>
        Current password
        <input required type={type} maxLength="128" autoComplete="current-password" {...bind("currentPassword")} />
      </label>
      <label>
        New password
        <input
          required
          type={type}
          minLength="8"
          maxLength="128"
          autoComplete="new-password"
          {...bind("newPassword")}
        />
        <small>At least 8 characters.</small>
      </label>
      <label className="check-row">
        <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
        Show passwords
      </label>
      <Message error={error} success={saved && "Your password is changed."} />
      <button className="shop-button secondary" type="submit" disabled={saving}>
        {saving ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}

export function ProfileForms({ customer, onUpdated }) {
  return (
    <div className="profile-grid">
      <DetailsForm customer={customer} onUpdated={onUpdated} />
      <PasswordForm />
    </div>
  );
}
