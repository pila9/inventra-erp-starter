"use client";

import Link from "next/link";
import { hrefFor } from "../lib/routes.js";
import { MessageCircle, Send, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { useSubmit } from "../hooks/useSubmit.js";
import { ChatLinks } from "./ChatLinks.jsx";
import { productLink } from "./ShareButton.jsx";
import { shopApi } from "../lib/shopApi.js";

const quickQuestions = [
  ["Delivery", "How long is delivery?"],
  ["Payment", "How can I pay?"],
  ["Top products", "What are your top products?"],
  ["Promo code", "How do I use a promo code?"],
  ["Refund", "I want a refund"],
];

const noAnswer = "I am not sure about that one. Please leave your details and our team will reply.";

/** The chat as plain text, so the team sees what the customer asked. */
const transcript = (lines) =>
  lines
    .map((line) => `${line.from === "customer" ? "Customer" : "Helper"}: ${line.text}`)
    .join("\n")
    .slice(-3800);

/**
 * A chat bubble on every shop page. Answers come from the shop's own answers and, when set up, an AI. When they
 * cannot help, the customer can leave a name and a phone or Telegram, which becomes a Support ticket.
 */
export function ChatBubble({ business }) {
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [askTeam, setAskTeam] = useState(false);
  const [sent, setSent] = useState(false);
  const [contact, setContact] = useState({ name: "", phone: "", telegram: "" });
  const form = useSubmit();
  const bottom = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    bottom.current?.scrollIntoView?.({ block: "end" });
  }, [lines, askTeam, sent, busy]);

  useEffect(() => {
    if (!open) return undefined;
    input.current?.focus();
    const close = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  async function ask(text) {
    const question = text.trim();
    if (!question || busy) return;
    const before = lines;
    setLines([...before, { from: "customer", text: question }]);
    setDraft("");
    setError("");
    setBusy(true);
    try {
      // The server wants only who said what, not the product buttons.
      const history = before.map(({ from, text: said }) => ({ from, text: said }));
      const result = await shopApi.chat({ message: question, history });
      const { products, offers } = result;
      setLines((now) => [...now, { from: "helper", text: result.reply || noAnswer, products, offers }]);
      if (result.handoff) setAskTeam(true);
    } catch (chatError) {
      setError(chatError.message);
    } finally {
      setBusy(false);
    }
  }

  const sendToTeam = (event) =>
    form.run(event, async () => {
      await shopApi.message({ ...contact, subject: "Website chat", message: transcript(lines) });
      setSent(true);
      setAskTeam(false);
    });

  const setContactField = (field) => (event) => setContact({ ...contact, [field]: event.target.value });

  if (!open) {
    return (
      <button className="chat-bubble-button" type="button" onClick={() => setOpen(true)} aria-label="Chat with us">
        <MessageCircle size={26} aria-hidden="true" />
      </button>
    );
  }

  return (
    <section className="chat-panel" role="dialog" aria-label="Chat with us">
      <header className="chat-panel-head">
        <div>
          <strong>Chat with us</strong>
          <span>Quick answers. A person follows up if needed.</span>
        </div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close chat">
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      {business?.telegram && (
        <a className="chat-telegram" href={business.telegram} target="_blank" rel="noopener noreferrer">
          <Send size={16} aria-hidden="true" /> Chat on Telegram instead
        </a>
      )}
      <div className="chat-messages" role="log" aria-live="polite">
        <p className="chat-line helper">
          Hello! Ask me about delivery, payment, promo codes or your order. Please do not type payment details here.
        </p>
        {!lines.length && (
          <div className="chat-quick">
            {quickQuestions.map(([label, question]) => (
              <button key={label} type="button" onClick={() => ask(question)}>
                {label}
              </button>
            ))}
          </div>
        )}
        {lines.map((line, index) => (
          <Fragment key={index}>
            <p className={`chat-line ${line.from}`}>{line.text}</p>
            {line.products?.length > 0 && (
              <ul className="chat-products" aria-label="Products">
                {line.products.map((product) => (
                  <li key={product.id}>
                    {/* The chat closes so the product can be seen; its lines are still there when reopened. */}
                    <Link href={hrefFor(`product/${product.id}`)} onClick={() => setOpen(false)}>
                      <span>
                        {product.name}
                        <small>{productLink(product.id)}</small>
                      </span>
                      <b>${product.price.toFixed(2)}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {line.offers?.length > 0 && (
              <ul className="chat-products" aria-label="Offers">
                {line.offers.map((offer) => (
                  <li key={offer.title}>
                    <Link href={hrefFor(offer.path)} onClick={() => setOpen(false)}>
                      <span>
                        {offer.title}
                        <small>{`${window.location.origin}${hrefFor(offer.path)}`}</small>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Fragment>
        ))}
        {busy && <p className="chat-line helper chat-typing">Typing…</p>}
        {error && (
          <p className="shop-error" role="alert">
            {error}
          </p>
        )}
        {askTeam && !sent && (
          <form className="chat-handoff" onSubmit={sendToTeam}>
            <p>Leave your details and our team will reply to you.</p>
            <input
              required
              maxLength="120"
              placeholder="Your name"
              autoComplete="name"
              aria-label="Your name"
              value={contact.name}
              onChange={setContactField("name")}
            />
            <input
              type="tel"
              maxLength="30"
              placeholder="Phone number"
              autoComplete="tel"
              aria-label="Phone number"
              value={contact.phone}
              onChange={setContactField("phone")}
            />
            <input
              maxLength="60"
              placeholder="or Telegram @name"
              aria-label="Telegram name"
              value={contact.telegram}
              onChange={setContactField("telegram")}
            />
            {form.error && (
              <p className="shop-error" role="alert">
                {form.error}
              </p>
            )}
            <button className="shop-button" type="submit" disabled={form.saving}>
              {form.saving ? "Sending…" : "Ask the team"}
            </button>
          </form>
        )}
        {sent && (
          <p className="chat-line helper" role="status">
            Thank you! We got your message and will reply soon.
          </p>
        )}
        {(askTeam || sent) && <ChatLinks business={business} />}
        <div ref={bottom} />
      </div>
      <form
        className="chat-input"
        onSubmit={(event) => {
          event.preventDefault();
          ask(draft);
        }}
      >
        <input
          ref={input}
          maxLength="500"
          placeholder="Type your question"
          aria-label="Your question"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" disabled={busy || !draft.trim()} aria-label="Send">
          <Send size={18} aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
