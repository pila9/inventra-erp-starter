import { EmptyState } from "../../components/Feedback.jsx";
import { CardHeader } from "../../components/Page.jsx";
import { formatMoney } from "../../utils/format.js";

export function TopProducts({ products }) {
  const maxQuantity = Math.max(1, ...products.map((product) => product.quantity));

  return (
    <section className="production-card top-products-card">
      <CardHeader title="Top-selling products" description="Ranked by units sold." />
      {products.length ? (
        <div className="top-products-list">
          {products.map((product, index) => (
            <div className="top-product" key={`${product.sku}-${index}`}>
              <div className="top-product-title">
                <span className="product-rank">{index + 1}</span>
                <span className="top-product-name">
                  {product.productName}
                  <small>{product.sku}</small>
                </span>
                <b>{product.quantity} sold</b>
              </div>
              <div className="top-product-track">
                <span style={{ width: `${(product.quantity / maxQuantity) * 100}%` }} />
              </div>
              <small className="top-product-revenue">{formatMoney(product.revenue)} revenue</small>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="No product sales yet" message="Products from fulfilled orders will be ranked here." />
      )}
    </section>
  );
}
