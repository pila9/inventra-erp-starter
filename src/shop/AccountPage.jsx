import { useState } from "react";
import { LogOut, Mail, Package, Phone, UserRound } from "lucide-react";
import { useForm } from "../hooks/useForm.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { MyOrders } from "./MyOrders.jsx";
import { ProfileForms } from "./ProfileForms.jsx";
import { shopApi } from "./shopApi.js";

const socialNotices = {
  cancelled: "Sign-in was cancelled.",
  failed: "That sign-in did not work. Please try again.",
  "email-used": "That email already has an account. Sign in with your email and password.",
  "already-linked": "That account is already connected to another customer.",
  connected: "Connected. Next time you can sign in with one tap.",
};

/** What happened when the customer came back from Google or Facebook. */
function SocialNotice() {
  const code = new URLSearchParams(window.location.search).get("signin");
  if (!socialNotices[code]) return null;
  return code === "connected" ? (
    <p className="shop-success" role="status">
      {socialNotices[code]}
    </p>
  ) : (
    <p className="shop-error" role="alert">
      {socialNotices[code]}
    </p>
  );
}

function SocialButtons({ social }) {
  const choices = [
    ["google", "Google"],
    ["facebook", "Facebook"],
  ].filter(([id]) => social?.[id]);
  if (!choices.length) return null;
  return (
    <div className="social-buttons">
      {choices.map(([id, label]) => (
        <a key={id} className={`shop-button social ${id}`} href={`/api/shop/auth/${id}`}>
          Continue with {label}
        </a>
      ))}
      <p className="or-line">or</p>
    </div>
  );
}

function SignInForm({ social, onSignedIn }) {
  const [joining, setJoining] = useState(false);
  const [byPhone, setByPhone] = useState(true);
  const { form, bind } = useForm({ name: "", email: "", phone: "", password: "" });
  const { saving, error, setError, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      // Only the chosen way is sent, even if both boxes were typed in.
      const { name, password } = form;
      const login = byPhone ? form.phone : form.email;
      const { customer } = await (joining
        ? shopApi.register({ name, password, [byPhone ? "phone" : "email"]: login })
        : shopApi.login({ login, password }));
      onSignedIn(customer);
    });

  return (
    <section className="shop-panel narrow">
      <h1>{joining ? "Create your account" : "Sign in"}</h1>
      <p>{joining ? "It takes less than a minute." : "Sign in to add products to your bag and order."}</p>
      <SocialNotice />
      <SocialButtons social={social} />
      <form className="shop-form" onSubmit={submit}>
        {joining && (
          <label>
            Your name
            <input required maxLength="120" autoComplete="name" {...bind("name")} />
          </label>
        )}
        <div className="account-tabs" role="group" aria-label="Sign in with">
          {[
            [true, "Phone", Phone],
            [false, "Email", Mail],
          ].map(([phoneChoice, label, Icon]) => (
            <button
              key={label}
              type="button"
              aria-pressed={byPhone === phoneChoice}
              onClick={() => {
                setByPhone(phoneChoice);
                setError("");
              }}
            >
              <Icon size={16} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
        {byPhone ? (
          <label key="phone">
            Phone number
            <input required type="tel" maxLength="30" autoComplete="tel" placeholder="012 345 678" {...bind("phone")} />
          </label>
        ) : (
          <label key="email">
            Email
            <input required type="email" maxLength="254" autoComplete="email" {...bind("email")} />
          </label>
        )}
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

function Dashboard({ customer, social, khqr, banks, business, onUpdated, onSignOut }) {
  const [tab, setTab] = useState("orders");
  return (
    <div className="account">
      <header className="account-card">
        <span className="avatar" aria-hidden="true">
          {initials(customer.name)}
        </span>
        <div>
          <h1>Hello, {customer.name}</h1>
          <p>{customer.email || customer.loginPhone || `Signed in with ${customer.social}`}</p>
        </div>
        <button className="shop-button secondary" type="button" onClick={onSignOut}>
          <LogOut size={16} aria-hidden="true" /> Sign out
        </button>
      </header>
      <SocialNotice />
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
        <ProfileForms customer={customer} providers={social} onUpdated={onUpdated} />
      )}
    </div>
  );
}

export function AccountPage({ customer, social, khqr, banks, business, onSignedIn, onUpdated, onSignOut }) {
  return customer ? (
    <Dashboard
      customer={customer}
      social={social}
      khqr={khqr}
      banks={banks}
      business={business}
      onUpdated={onUpdated}
      onSignOut={onSignOut}
    />
  ) : (
    <SignInForm social={social} onSignedIn={onSignedIn} />
  );
}
