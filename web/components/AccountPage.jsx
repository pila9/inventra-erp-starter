"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, LogOut, Mail, Package, Phone, UserRound } from "lucide-react";
import { useForm } from "../hooks/useForm.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { MyOrders } from "./MyOrders.jsx";
import { ProfileForms } from "./ProfileForms.jsx";
import { shopApi } from "../lib/shopApi.js";

const socialNotices = {
  cancelled: "Sign-in was cancelled.",
  failed: "That sign-in did not work. Please try again.",
  "email-used": "That email already has an account. Sign in with your email and password.",
  "already-linked": "That account is already connected to another customer.",
  connected: "Connected. Next time you can sign in with one tap.",
};

/** What happened when the customer came back from Google or Facebook. */
function SocialNotice() {
  const code = useSearchParams().get("signin");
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

const socialLogos = {
  google: (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.8h3.6c2.1-1.9 3.3-4.8 3.3-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23z"
      />
      <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z" />
    </svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path
        fill="#1877F2"
        d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"
      />
    </svg>
  ),
};

function SocialButtons({ social }) {
  const choices = [
    ["google", "Google"],
    ["facebook", "Facebook"],
  ].filter(([id]) => social?.[id]);
  if (!choices.length) return null;
  return (
    <div className="social-buttons">
      <p className="or-line">or continue with</p>
      <div>
        {choices.map(([id, label]) => (
          <a
            key={id}
            className="social-icon"
            href={`/api/shop/auth/${id}`}
            aria-label={`Continue with ${label}`}
            title={`Continue with ${label}`}
          >
            {socialLogos[id]}
          </a>
        ))}
      </div>
    </div>
  );
}

function SignInForm({ social, onSignedIn }) {
  const [joining, setJoining] = useState(false);
  const [byPhone, setByPhone] = useState(true);
  const { form, bind } = useForm({ name: "", email: "", phone: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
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
    <section className="shop-panel narrow auth">
      <h1>{joining ? "Create your account" : "Sign in"}</h1>
      <p>{joining ? "It takes less than a minute." : "Sign in to add products to your bag and order."}</p>
      <SocialNotice />
      <form className="shop-form" onSubmit={submit}>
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
        {joining && (
          <label>
            Your name
            <input required maxLength="120" autoComplete="name" {...bind("name")} />
          </label>
        )}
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
        <div className="password-field">
          <label htmlFor="account-password">Password</label>
          <div>
            <input
              id="account-password"
              required
              type={showPassword ? "text" : "password"}
              minLength={joining ? 8 : undefined}
              maxLength="128"
              autoComplete={joining ? "new-password" : "current-password"}
              aria-describedby={joining ? "password-hint" : undefined}
              {...bind("password")}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
          {joining && <small id="password-hint">At least 8 characters.</small>}
        </div>
        {error && (
          <p className="shop-error" role="alert">
            {error}
          </p>
        )}
        <button className="shop-button" type="submit" disabled={saving}>
          {saving ? "Please wait…" : joining ? "Create account" : "Sign in"}
        </button>
      </form>
      <SocialButtons social={social} />
      <p className="auth-switch">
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
