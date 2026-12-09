import { useState } from "react";
import { LogOut, Package, UserRound } from "lucide-react";
import { useForm } from "../hooks/useForm.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { MyOrders } from "./MyOrders.jsx";
import { ProfileForms } from "./ProfileForms.jsx";
import { shopApi } from "./shopApi.js";

function SignInForm({ onSignedIn }) {
  const [joining, setJoining] = useState(false);
  const { form, bind } = useForm({ name: "", email: "", password: "" });
  const { saving, error, setError, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      const { customer } = await (joining ? shopApi.register(form) : shopApi.login(form));
      onSignedIn(customer);
    });

  return (
    <section className="shop-panel narrow">
      <h1>{joining ? "Create your account" : "Sign in"}</h1>
      <p>{joining ? "It takes less than a minute." : "Sign in to add products to your bag and order."}</p>
      <form className="shop-form" onSubmit={submit}>
        {joining && (
          <label>
            Your name
            <input required maxLength="120" autoComplete="name" {...bind("name")} />
          </label>
        )}
        <label>
          Email
          <input required type="email" maxLength="254" autoComplete="email" {...bind("email")} />
        </label>
        <label>
          Password
          <input
            required
            type="password"
            minLength={joining ? 8 : undefined}
            maxLength="128"
            autoComplete={joining ? "new-password" : "current-password"}
            {...bind("password")}
          />
          {joining && <small>At least 8 characters.</small>}
        </label>
        {error && (
          <p className="shop-error" role="alert">
            {error}
          </p>
        )}
        <button className="shop-button" type="submit" disabled={saving}>
          {saving ? "Please wait…" : joining ? "Create account" : "Sign in"}
        </button>
      </form>
      <p className="centered">
        {joining ? "Already have an account?" : "New here?"}{" "}
        <button
          className="link-button"
          type="button"
          onClick={() => {
            setJoining(!joining);
            setError("");
          }}
        >
          {joining ? "Sign in" : "Create an account"}
        </button>
      </p>
    </section>
  );
}

const tabs = [
  ["orders", "My orders", Package],
  ["profile", "My profile", UserRound],
];

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join("");

function Dashboard({ customer, khqr, banks, business, onUpdated, onSignOut }) {
  const [tab, setTab] = useState("orders");
  return (
    <div className="account">
      <header className="account-card">
        <span className="avatar" aria-hidden="true">
          {initials(customer.name)}
        </span>
        <div>
          <h1>Hello, {customer.name}</h1>
          <p>{customer.email}</p>
        </div>
        <button className="shop-button secondary" type="button" onClick={onSignOut}>
          <LogOut size={16} aria-hidden="true" /> Sign out
        </button>
      </header>
      <div className="account-tabs">
        {tabs.map(([id, label, Icon]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
            <Icon size={16} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      {tab === "orders" ? (
        <MyOrders khqr={khqr} banks={banks} business={business} />
      ) : (
        <ProfileForms customer={customer} onUpdated={onUpdated} />
      )}
    </div>
  );
}

export function AccountPage({ customer, khqr, banks, business, onSignedIn, onUpdated, onSignOut }) {
  return customer ? (
    <Dashboard
      customer={customer}
      khqr={khqr}
      banks={banks}
      business={business}
      onUpdated={onUpdated}
      onSignOut={onSignOut}
    />
  ) : (
    <SignInForm onSignedIn={onSignedIn} />
  );
}
