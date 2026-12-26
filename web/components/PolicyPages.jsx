"use client";

import Link from "next/link";
import { hrefFor } from "../lib/routes.js";
// Plain-English privacy policy and data-deletion pages. Meta (Facebook) and Google ask for both web addresses
// before an app can be opened to the public: /shop#privacy and /shop#delete-data.

function contactLine(business) {
  const parts = [business?.email, business?.phone].filter(Boolean);
  return parts.length ? parts.join(" or ") : "the contact details on our Contact page";
}

export function PrivacyPage({ business }) {
  const name = business?.name ?? "this shop";
  return (
    <section className="shop-panel narrow policy">
      <h1>Privacy policy</h1>
      <p>
        This explains what {name} keeps about you when you use our online shop, and what we do with it. We keep it short
        and simple.
      </p>

      <h2>What we keep</h2>
      <ul>
        <li>Your name, and your email address or phone number (whichever you use to sign in).</li>
        <li>Your delivery phone number and address, if you give them at checkout.</li>
        <li>Your orders and payments: what you bought, the total and the date.</li>
        <li>
          If you sign in with Google or Facebook: your name, your email address (if they share it) and a private ID from
          them. We do not get your password and we never post anything for you.
        </li>
        <li>Your password, if you made one. It is stored scrambled, so nobody can read it.</li>
      </ul>

      <h2>Why we keep it</h2>
      <ul>
        <li>To sign you in and show your orders.</li>
        <li>To prepare, deliver and refund your orders and to contact you about them.</li>
        <li>To keep our shop records, as the law requires.</li>
      </ul>
      <p>We do not sell your information and we do not use it for advertising.</p>

      <h2>Who sees it</h2>
      <p>
        Our staff can see your orders and contact details so they can serve you. We share only what is needed with the
        delivery company and the payment service you choose (for example ABA PayWay or your bank). Order and payment
        alerts (your name, phone number, address, items and total) reach our staff through Telegram. Our shop runs on
        trusted hosting services (Vercel and Neon) that store the data for us.
      </p>

      <h2>Cookies</h2>
      <p>
        We use one small cookie to keep you signed in, and one short-lived cookie while you sign in with Google or
        Facebook. We do not use advertising or tracking cookies.
      </p>

      <h2>Your choices</h2>
      <p>
        You can change your name, phone and address in <Link href={hrefFor("account")}>My account</Link>. You can ask us
        to delete everything we keep about you: see <Link href={hrefFor("delete-data")}>how to delete your data</Link>.
      </p>

      <h2>Contact</h2>
      <p>Questions? Reach us at {contactLine(business)}.</p>
      <p className="policy-date">Last updated: December 2026.</p>
    </section>
  );
}

export function DeleteDataPage({ business }) {
  const name = business?.name ?? "this shop";
  const email = business?.email;
  const subject = encodeURIComponent("Delete my data");
  const body = encodeURIComponent("Please delete my account and data. The email or phone I sign in with is: ");
  return (
    <section className="shop-panel narrow policy">
      <h1>Delete your data</h1>
      <p>You can ask {name} to delete your account and the information we keep about you at any time.</p>

      <h2>How to ask</h2>
      <ol>
        <li>
          Send us a message saying <strong>“Delete my data”</strong>.{" "}
          {email ? (
            <>
              Email <a href={`mailto:${email}?subject=${subject}&body=${body}`}>{email}</a>, or use
            </>
          ) : (
            "Use"
          )}{" "}
          the <Link href={hrefFor("contact")}>Contact page</Link>.
        </li>
        <li>Tell us the email address or phone number you sign in with, or say you used Google or Facebook.</li>
        <li>
          We check that the request is from you, then delete your data within 30 days and tell you when it is done.
        </li>
      </ol>

      <h2>What happens</h2>
      <ul>
        <li>Your account, name, sign-in details, phone and address are deleted.</li>
        <li>
          Past orders and payments may be kept without your personal details, because we must keep shop and tax records.
        </li>
        <li>
          If you used Facebook or Google, you can also remove this shop from your Facebook or Google account settings.
        </li>
      </ul>
      <p>
        More about what we keep is in our <Link href={hrefFor("privacy")}>privacy policy</Link>.
      </p>
    </section>
  );
}
