"use client";

import Link from "next/link";
import { hrefFor } from "../lib/routes.js";
import { ArrowUp, Banknote, Flower2, Mail, MapPin, Phone, QrCode, Truck } from "lucide-react";
import { ChatLinks } from "./ChatLinks.jsx";
import { useInstall } from "../lib/useInstall.js";

const columns = [
  [
    "Shop",
    [
      ["shop/Dresses", "Dresses"],
      ["shop/Clothing", "Clothing"],
      ["shop/Shoes", "Shoes"],
      ["shop/Skincare", "Skincare"],
      ["shop/Accessories", "Accessories"],
    ],
  ],
  [
    "Help",
    [
      ["account", "My account"],
      ["bag", "My bag"],
      ["contact", "Help & contact"],
      ["privacy", "Privacy policy"],
      ["delete-data", "Delete my data"],
    ],
  ],
];

export function ShopFooter({ business, khqr, showChat }) {
  const { advice, install } = useInstall();
  const canInstall = advice === "prompt" || advice === "ios" || advice === "android";
  const name = business?.name ?? "Online shop";
  const details = [
    [MapPin, business?.address],
    [Phone, business?.phone, `tel:${business?.phone?.replace(/[^\d+]/g, "")}`],
    [Mail, business?.email, `mailto:${business?.email}`],
  ].filter(([, value]) => value);

  return (
    <>
      <p className="announcement">
        <span>
          <Truck size={15} aria-hidden="true" /> We call to arrange your delivery
        </span>
        <span>
          <Banknote size={15} aria-hidden="true" /> {khqr ? "Pay with KHQR or cash on delivery" : "Cash on delivery"}
        </span>
      </p>
      <footer className="shop-footer">
        <div className="footer-top">
          <section className="footer-about">
            <p className="footer-brand">
              <span>
                <Flower2 size={19} aria-hidden="true" />
              </span>
              {name}
            </p>
            <p>Dresses, clothing, shoes and skincare for women and girls.</p>
            {showChat && <ChatLinks business={business} />}
          </section>
          {columns.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              <ul>
                {links.map(([id, label]) => (
                  <li key={id}>
                    <Link href={hrefFor(`${id}`)}>{label}</Link>
                  </li>
                ))}
                {title === "Help" && canInstall && (
                  <li>
                    {advice === "prompt" ? (
                      <button className="footer-install" type="button" onClick={install}>
                        Install the app
                      </button>
                    ) : (
                      <Link href={hrefFor("contact")}>Install on your phone</Link>
                    )}
                  </li>
                )}
              </ul>
            </nav>
          ))}
          {details.length > 0 && (
            <section className="footer-contact">
              <h2>Contact</h2>
              <ul>
                {details.map(([Icon, value, href]) => (
                  <li key={value}>
                    <Icon size={16} aria-hidden="true" />
                    {href ? <a href={href}>{value}</a> : <span>{value}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {name}
          </span>
          <ul aria-label="Ways to pay">
            <li>
              <Banknote size={15} aria-hidden="true" /> Cash on delivery
            </li>
            {khqr && (
              <li>
                <QrCode size={15} aria-hidden="true" /> KHQR
              </li>
            )}
          </ul>
          <button type="button" onClick={() => window.scrollTo(0, 0)}>
            Back to top <ArrowUp size={15} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </>
  );
}
