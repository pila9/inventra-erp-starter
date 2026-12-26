"use client";

import { hrefFor } from "../lib/routes.js";
import { useState } from "react";
import { Share2 } from "lucide-react";

/** The address that opens this product on the shop, e.g. https://shop.example/shop/p/12. */
export const productLink = (productId) => `${window.location.origin}${hrefFor(`product/${productId}`)}`;

/** Tries the modern way, then the old way that works on plain http and older browsers. */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.append(box);
    box.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      box.remove();
    }
  }
}

/** Shares a link with the phone's share sheet when there is one, otherwise copies it. */
export function ShareButton({ title, productId }) {
  const [note, setNote] = useState("");
  // Shown only when the browser will not let us copy, so the customer can copy it by hand.
  const [manualLink, setManualLink] = useState("");

  async function share() {
    const url = productLink(productId);
    setNote("");
    setManualLink("");
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `Look at ${title}`, url });
      } catch (failure) {
        // Closing the share sheet is not a problem.
        if (failure?.name !== "AbortError") setNote("Could not share. Try again.");
      }
      return;
    }
    if (await copyText(url)) setNote("Link copied");
    else setManualLink(url);
  }

  return (
    <div className="share-row">
      <button className="shop-button secondary" type="button" onClick={share}>
        <Share2 size={16} aria-hidden="true" /> Share
      </button>
      <span role="status" aria-live="polite">
        {note}
      </span>
      {manualLink && (
        <input readOnly aria-label="Link to share" value={manualLink} onFocus={(event) => event.target.select()} />
      )}
    </div>
  );
}
