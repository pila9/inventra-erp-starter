import { formatMoney } from "../utils/format.js";
import { ProductArt } from "./ProductArt.jsx";

export function ProductCard({ item }) {
  return (
    <li>
      <a className="product-card" href={`#product/${item.id}`}>
        <ProductArt imageUrl={item.imageUrl} category={item.category} name={item.name} />
        {!item.available && <span className="sold-out">Sold out</span>}
        <small>{item.category}</small>
        <h3>{item.name}</h3>
        <b>
          {item.hasPriceRange && "From "}
          {formatMoney(item.price)}
        </b>
        {item.colors.length > 1 && <small>{item.colors.length} colors</small>}
        {item.sizes.length > 0 && <small>{item.sizes.join(" · ")}</small>}
      </a>
    </li>
  );
}
