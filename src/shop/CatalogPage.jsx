import { useState } from "react";
import { PackageSearch, Search } from "lucide-react";
import { shopSections } from "../constants/labels.js";
import { matchesQuery, plural } from "../utils/format.js";
import { ProductCard } from "./ProductCard.jsx";

const sorts = {
  new: ["Newest", (a, b) => b.newest - a.newest],
  low: ["Price: low to high", (a, b) => a.price - b.price],
  high: ["Price: high to low", (a, b) => b.price - a.price],
};

export function CatalogPage({ items, section }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("new");
  const shown = items
    .filter((item) => !section || item.category === section)
    .filter((item) => matchesQuery(query, item.name, item.description))
    .toSorted(sorts[sort][1]);

  return (
    <>
      <h1>{section || "All products"}</h1>
      <nav className="chips" aria-label="Categories">
        {["", ...shopSections].map((name) => (
          <a key={name} href={name ? `#shop/${name}` : "#shop"} aria-current={section === name ? "page" : undefined}>
            {name || "All"}
          </a>
        ))}
      </nav>
      <div className="catalog-toolbar">
        <small>{plural(shown.length, "item")}</small>
        <label className="shop-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search products"
            placeholder="Search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select aria-label="Sort products" value={sort} onChange={(event) => setSort(event.target.value)}>
          {Object.entries(sorts).map(([value, [label]]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {shown.length ? (
        <ul className="product-grid">
          {shown.map((item) => (
            <ProductCard key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <div className="empty-state">
          <PackageSearch size={34} aria-hidden="true" />
          <p>{query ? `Nothing matches “${query}”.` : "Nothing here yet. Please check back soon."}</p>
        </div>
      )}
    </>
  );
}
