import { notFound } from "next/navigation";
import { ProductView } from "../../../../components/Views.jsx";
import { getCatalog, getItem, siteOrigin } from "../../../../lib/serverApi.js";

const plain = (text) => text.replace(/\s+/g, " ").trim();

export async function generateMetadata({ params }) {
  const { id } = await params;
  const found = await getItem(id);
  if (!found) return { title: "Product not found", robots: { index: false } };
  const { item } = found;
  const price = `$${item.price.toFixed(2)}${item.hasPriceRange ? " and up" : ""}`;
  const description = plain(item.description) || `${item.name}. ${item.category} from our shop.`;
  const text = `${price}. ${description}`.slice(0, 200);
  const images = item.imageUrl ? [{ url: `/api/shop/images/${item.id}`, alt: item.name }] : undefined;
  return {
    title: item.name,
    description: text,
    // Every size and color of one item shares one address: the lowest id.
    alternates: { canonical: `/shop/p/${item.id}` },
    openGraph: { type: "website", title: item.name, description: text, url: `/shop/p/${item.id}`, images },
    twitter: { card: images ? "summary_large_image" : "summary", title: item.name, description: text, images },
  };
}

export default async function Page({ params }) {
  const { id } = await params;
  const found = await getItem(id);
  // When the API is down there is nothing to say "not found" about: the page loads the product in the browser.
  if (!found && (await getCatalog())) notFound();
  if (!found) return <ProductView id={id} />;
  const { item } = found;
  const origin = await siteOrigin();
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.name,
    description: plain(item.description) || undefined,
    category: item.category,
    image: item.imageUrl ? [`${origin}/api/shop/images/${item.id}`] : undefined,
    url: `${origin}/shop/p/${item.id}`,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "USD",
      lowPrice: item.price.toFixed(2),
      highPrice: Math.max(...item.variants.map((variant) => variant.unitPrice)).toFixed(2),
      offerCount: item.variants.length,
      availability: item.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
      />
      <ProductView id={id} />
    </>
  );
}
