"use client";

import Link from "next/link";
import { hrefFor } from "../lib/routes.js";
import { Banknote, Phone, Truck } from "lucide-react";
import { shopSections } from "../lib/labels.js";
import { ProductArt } from "./ProductArt.jsx";
import { ProductCard } from "./ProductCard.jsx";
import { PromoSlider } from "./PromoSlider.jsx";

const promises = [
  [Truck, "Delivery to you", "We call to arrange a time."],
  [Banknote, "Easy payment", "Cash on delivery or bank transfer."],
  [Phone, "Real support", "Ask us about size or skin type."],
];

export function HomePage({ items, slides, khqr }) {
  const sections = shopSections.filter((section) => items.some((item) => item.category === section));
  const newest = items.toSorted((a, b) => b.newest - a.newest).slice(0, 8);

  return (
    <>
      {slides.length > 0 ? (
        <PromoSlider slides={slides} />
      ) : (
        <section className="hero">
          <p className="eyebrow">For women and girls</p>
          <h1>Dresses, shoes and skincare you will love</h1>
          <p>Pretty outfits and gentle care, delivered to your door.</p>
          <Link className="shop-button" href={hrefFor("shop")}>
            Shop now
          </Link>
        </section>
      )}

      {sections.length > 0 && (
        <section>
          <h2>Shop by category</h2>
          <ul className="category-tiles">
            {sections.map((section) => (
              <li key={section}>
                <Link href={hrefFor(`shop/${section}`)}>
                  <ProductArt
                    imageUrl={items.find((item) => item.category === section && item.imageUrl)?.imageUrl}
                    category={section}
                    name={section}
                  />
                  <span>{section}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>New arrivals</h2>
        {newest.length ? (
          <ul className="product-grid">
            {newest.map((item) => (
              <ProductCard key={item.id} item={item} />
            ))}
          </ul>
        ) : (
          <p className="empty-state">Our collection is coming soon.</p>
        )}
      </section>

      <ul className="promises">
        {promises.map(([Icon, title, text]) => (
          <li key={title}>
            <Icon size={24} aria-hidden="true" />
            <b>{title}</b>
            <small>{khqr && Icon === Banknote ? "KHQR, cash on delivery or bank transfer." : text}</small>
          </li>
        ))}
      </ul>
    </>
  );
}
