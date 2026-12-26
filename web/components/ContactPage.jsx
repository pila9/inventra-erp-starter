"use client";

import { useState } from "react";
import { useForm } from "../hooks/useForm.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { ChatLinks, chatChannels } from "./ChatLinks.jsx";
import { InstallTip } from "./InstallTip.jsx";
import { shopApi } from "../lib/shopApi.js";

const blank = { name: "", phone: "", telegram: "", email: "", message: "" };

/** "Telegram", "phone" or "email", for the thank-you line. */
function answerWhere({ phone, telegram, email }) {
  const ways = [telegram && "Telegram", phone && "phone", email && "email"].filter(Boolean);
  return ways.length ? ` on ${ways.join(" or ")}` : "";
}

export function ContactPage({ business }) {
  const { form, setForm, bind } = useForm(blank);
  const { saving, error, run } = useSubmit();
  const [sent, setSent] = useState("");

  const submit = (event) =>
    run(event, async () => {
      setSent("");
      await shopApi.message(form);
      setSent(answerWhere(form) || " soon");
      setForm(blank);
    });

  return (
    <section className="shop-panel narrow">
      <h1>Need help?</h1>
      <p className="contact-lead">
        {chatChannels(business).length > 0
          ? "The fastest way is to chat with us. Tap a button and send us a message."
          : "Send us a message. You do not need an email: a phone number or Telegram is enough."}
      </p>
      {chatChannels(business).length > 0 && (
        <>
          <ChatLinks business={business} />
          <p className="contact-divider">or leave your details and we will message you</p>
        </>
      )}
      <form className="shop-form" onSubmit={submit}>
        <label>
          Your name
          <input required maxLength="120" autoComplete="name" {...bind("name")} />
        </label>
        <fieldset className="contact-reach">
          <legend>How can we reach you? Fill in any one.</legend>
          <label>
            Phone number
            <input type="tel" maxLength="30" autoComplete="tel" placeholder="012 345 678" {...bind("phone")} />
          </label>
          <label>
            Telegram name
            <input maxLength="60" placeholder="@yourname" {...bind("telegram")} />
          </label>
          <label>
            Email (if you like)
            <input type="email" maxLength="254" autoComplete="email" {...bind("email")} />
          </label>
        </fieldset>
        <label>
          How can we help?
          <textarea required maxLength="4000" rows="5" {...bind("message")} />
        </label>
        {error && (
          <p className="shop-error" role="alert">
            {error}
          </p>
        )}
        {sent && (
          <p className="shop-success" role="status">
            Thank you! We got your message and will answer{sent}.
          </p>
        )}
        <button className="shop-button" type="submit" disabled={saving}>
          {saving ? "Sending…" : "Send message"}
        </button>
      </form>
      <InstallTip />
    </section>
  );
}
