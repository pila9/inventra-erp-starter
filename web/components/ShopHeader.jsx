"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Flower2, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { hrefFor } from "../lib/routes.js";

const links = [
  ["home", "Home"],
  ["shop", "Shop all"],
  ["shop/Dresses", "Dresses"],
  ["shop/Clothing", "Clothing"],
  ["shop/Shoes", "Shoes"],
  ["shop/Skincare", "Skincare"],
  ["shop/Accessories", "Accessories"],
];

function SearchBar({ searched }) {
  const router = useRouter();
  function submit(event) {
    event.preventDefault();
    const input = event.currentTarget.elements.q;
    const query = input.value.trim();
    router.push(hrefFor(query ? `search/${query}` : "shop"));
    // Closes the phone keyboard so the results can be seen.
    input.blur();
  }

  return (
    <form className="header-search" role="search" onSubmit={submit}>
      <input
        name="q"
        type="search"
        aria-label="Search products"
        placeholder="Search products…"
        defaultValue={searched}
      />
      <button type="submit" aria-label="Search">
        <Search size={18} aria-hidden="true" />
      </button>
    </form>
  );
}

export function ShopHeader({ business, customer, page, searched, count }) {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [page]);

  return (
    <>
      <header className="shop-header" onKeyDown={(event) => event.key === "Escape" && setMenuOpen(false)}>
        <div className="header-main">
          <button
            className="menu-button"
            type="button"
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls="shop-menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
          <Link className="shop-brand" href={hrefFor("home")}>
            <span>
              <Flower2 size={19} aria-hidden="true" />
            </span>
            {business?.name ?? "Online shop"}
          </Link>
          <SearchBar key={searched} searched={searched} />
          <Link
            className="header-action"
            href={hrefFor("account")}
            aria-current={page === "account" ? "page" : undefined}
          >
            <UserRound size={22} aria-hidden="true" />
            <span>{customer ? customer.name.split(" ")[0] : "Sign in"}</span>
          </Link>
          <Link className="header-action" href={hrefFor("bag")} aria-current={page === "bag" ? "page" : undefined}>
            <ShoppingBag size={22} aria-hidden="true" />
            <span>Bag</span>
            <b key={count} aria-label={`${count} items`}>
              {count}
            </b>
          </Link>
        </div>
        <nav id="shop-menu" className={menuOpen ? "header-nav open" : "header-nav"} aria-label="Shop">
          {links.map(([id, label]) => (
            <Link
              key={id}
              href={hrefFor(id)}
              aria-current={page === id ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
    </>
  );
}
