import { ChatLinks } from "./ChatLinks.jsx";

/** Shown instead of the shop while the owner has maintenance mode on. */
export function Maintenance({ business, message }) {
  return (
    <main className="shop-maintenance">
      <h1>{business?.name || "Online shop"}</h1>
      <p>{message}</p>
      {business?.phone && <p>Phone: {business.phone}</p>}
      <ChatLinks business={business} />
    </main>
  );
}
