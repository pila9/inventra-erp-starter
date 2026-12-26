"use client";

import { Droplet, Footprints, Gem, Shirt, Sparkles } from "lucide-react";

const icons = { Dresses: Sparkles, Clothing: Shirt, Shoes: Footprints, Skincare: Droplet, Accessories: Gem };

/** The product photo, or a soft placeholder until one is uploaded. */
export function ProductArt({ imageUrl, category, name, className = "" }) {
  if (imageUrl) return <img className={`product-art ${className}`} src={imageUrl} alt={name} loading="lazy" />;
  const Icon = icons[category] ?? Sparkles;
  return (
    <span className={`product-art ${category.toLowerCase()} ${className}`} role="img" aria-label={name}>
      <Icon strokeWidth={1.2} aria-hidden="true" />
    </span>
  );
}
