"use client";

import Link from "next/link";
import { hrefFor } from "../lib/routes.js";
import { useState } from "react";
import { formatMoney } from "../lib/format.js";
import { productLabel } from "../lib/productName.js";
import { ProductArt } from "./ProductArt.jsx";
import { ProductCard } from "./ProductCard.jsx";
import { QuantityStepper } from "./QuantityStepper.jsx";
import { ShareButton } from "./ShareButton.jsx";

export function ProductPage({ item, related, cart, signedIn, onSignIn }) {
  const firstChoice = item.variants.find((variant) => variant.available) ?? item.variants[0];
  const [variantId, setVariantId] = useState(firstChoice.id);
  const variant = item.variants.find((candidate) => candidate.id === variantId) ?? firstChoice;
  const quantity = cart.quantities[variant.id] || 0;
  const ofColor = (color) => item.variants.filter((candidate) => candidate.color === color);
  // One photo per color is enough: its other sizes borrow it.
  const photoOf = (color) => ofColor(color).find((candidate) => candidate.imageUrl)?.imageUrl;
  const sizeChoices = item.colors.length ? ofColor(variant.color) : item.variants;

  /** Keeps the chosen size when the new color has it. */
  function chooseColor(color) {
    const choices = ofColor(color);
    const next =
      choices.find((candidate) => candidate.size === variant.size && candidate.available) ??
      choices.find((candidate) => candidate.available) ??
      choices[0];
    setVariantId(next.id);
  }

  return (
    <>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href={hrefFor("shop")}>Shop</Link> / <Link href={hrefFor(`shop/${item.category}`)}>{item.category}</Link>
      </nav>
      <article className="product-detail">
        <ProductArt
          imageUrl={variant.imageUrl || photoOf(variant.color) || item.imageUrl}
          category={item.category}
          name={productLabel({ name: item.name, color: variant.color })}
        />
        <div>
          <h1>{item.name}</h1>
          <p className="detail-price">{formatMoney(variant.unitPrice)}</p>
          {item.colors.length > 0 && (
            <fieldset className="sizes colors">
              <legend>Color: {variant.color || "Standard"}</legend>
              {item.colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-pressed={color === variant.color}
                  onClick={() => chooseColor(color)}
                >
                  {photoOf(color) && <img src={photoOf(color)} alt="" />}
                  {color || "Standard"}
                </button>
              ))}
            </fieldset>
          )}
          {sizeChoices.some((candidate) => candidate.size) && (
            <fieldset className="sizes">
              <legend>Size</legend>
              {sizeChoices.map((candidate) => (
                <button
                  key={candidate.id}
                  type="button"
                  aria-pressed={candidate.id === variant.id}
                  disabled={!candidate.available}
                  onClick={() => setVariantId(candidate.id)}
                >
                  {candidate.size || "One size"}
                </button>
              ))}
            </fieldset>
          )}
          {!variant.available ? (
            <p className="shop-error">Sold out. Contact us to ask when it returns.</p>
          ) : !signedIn ? (
            <button className="shop-button wide" type="button" onClick={onSignIn}>
              Sign in to add to bag
            </button>
          ) : quantity ? (
            <div className="in-bag">
              <QuantityStepper
                name={productLabel(variant)}
                quantity={quantity}
                onChange={(next) => cart.setQuantity(variant.id, next)}
              />
              <Link className="shop-button" href={hrefFor("bag")}>
                View bag
              </Link>
            </div>
          ) : (
            <button className="shop-button wide" type="button" onClick={() => cart.setQuantity(variant.id, 1)}>
              Add to bag
            </button>
          )}
          <ShareButton title={productLabel({ name: item.name, color: variant.color })} productId={variant.id} />
          {item.description && <p className="description">{item.description}</p>}
          <small>Product code: {variant.sku}</small>
        </div>
      </article>
      {related.length > 0 && (
        <section>
          <h2>You may also like</h2>
          <ul className="product-grid">
            {related.map((other) => (
              <ProductCard key={other.id} item={other} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
