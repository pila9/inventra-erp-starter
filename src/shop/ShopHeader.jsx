import { useEffect, useState } from "react";
import { Banknote, Flower2, Menu, Search, ShoppingBag, Truck, UserRound, X } from "lucide-react";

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
  function submit(event) {
    event.preventDefault();
    const input = event.currentTarget.elements.q;
    const query = input.value.trim();
    window.location.hash = query ? `search/${encodeURIComponent(query)}` : "shop";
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

export function ShopHeader({ business, khqr, customer, page, searched, count }) {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [page]);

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
          <a className="shop-brand" href="#home">
            <span>
              <Flower2 size={19} aria-hidden="true" />
            </span>
            {business?.name ?? "Online shop"}
          </a>
          <SearchBar key={searched} searched={searched} />
          <a className="header-action" href="#account" aria-current={page === "account" ? "page" : undefined}>
            <UserRound size={22} aria-hidden="true" />
            <span>{customer ? customer.name.split(" ")[0] : "Sign in"}</span>
          </a>
          <a className="header-action" href="#bag" aria-current={page === "bag" ? "page" : undefined}>
            <ShoppingBag size={22} aria-hidden="true" />
            <span>Bag</span>
            <b aria-label={`${count} items`}>{count}</b>
          </a>
        </div>
        <nav id="shop-menu" className={menuOpen ? "header-nav open" : "header-nav"} aria-label="Shop">
          {links.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={page === id ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </a>
          ))}
        </nav>
      </header>
    </>
  );
}
