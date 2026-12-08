import { useState } from "react";
import { useForm } from "../hooks/useForm.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { ChatLinks, chatChannels } from "./ChatLinks.jsx";
import { shopApi } from "./shopApi.js";

const blank = { name: "", email: "", subject: "", message: "" };

export function ContactPage({ business }) {
  const { form, setForm, bind } = useForm(blank);
  const { saving, error, run } = useSubmit();
  const [sent, setSent] = useState(false);

  const submit = (event) =>
    run(event, async () => {
      setSent(false);
      await shopApi.message(form);
      setForm(blank);
      setSent(true);
    });

  return (
    <section className="shop-panel narrow">
      <h1>Contact {business?.name ?? "us"}</h1>
      {chatChannels(business).length > 0 && (
        <>
          <p>Chat with us for a quick reply:</p>
          <ChatLinks business={business} />
          <p className="contact-divider">or send a message</p>
        </>
      )}
      <form className="shop-form" onSubmit={submit}>
        <label>
          Your name
          <input required maxLength="120" autoComplete="name" {...bind("name")} />
        </label>
        <label>
          Email
          <input required type="email" maxLength="254" autoComplete="email" {...bind("email")} />
        </label>
        <label>
          Subject
          <input required maxLength="160" {...bind("subject")} />
        </label>
        <label>
          Message
          <textarea required maxLength="4000" rows="5" {...bind("message")} />
        </label>
        {error && (
          <p className="shop-error" role="alert">
            {error}
          </p>
        )}
        {sent && (
          <p className="shop-success" role="status">
            Message sent. We will reply by email.
          </p>
        )}
        <button className="shop-button" type="submit" disabled={saving}>
          {saving ? "Sending…" : "Send message"}
        </button>
      </form>
    </section>
  );
}
