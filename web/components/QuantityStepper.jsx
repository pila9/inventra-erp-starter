"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { maxQuantity } from "../lib/useCart.js";

/** − quantity + buttons. Going below one removes the product. */
export function QuantityStepper({ name, quantity, onChange }) {
  return (
    <div className="stepper" role="group" aria-label={`Quantity of ${name}`}>
      <button
        type="button"
        aria-label={quantity > 1 ? `One less ${name}` : `Remove ${name}`}
        onClick={() => onChange(quantity - 1)}
      >
        {quantity > 1 ? <Minus size={16} /> : <Trash2 size={15} />}
      </button>
      <input
        type="number"
        min="1"
        max={maxQuantity}
        aria-label={`${name} quantity`}
        value={quantity}
        onChange={(event) => onChange(Number(event.target.value) || 1)}
      />
      <button
        type="button"
        aria-label={`One more ${name}`}
        disabled={quantity >= maxQuantity}
        onClick={() => onChange(quantity + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
