import { notFound } from "next/navigation";
import { CatalogView } from "../../../components/Views.jsx";
import { getCatalog } from "../../../lib/serverApi.js";

const sectionOf = async (params) => decodeURIComponent((await params).category);

export async function generateMetadata({ params }) {
  const section = await sectionOf(params);
  return {
    title: section,
    description: `${section} for women and girls. Order online.`,
    alternates: { canonical: `/shop/${encodeURIComponent(section)}` },
  };
}

export default async function Page({ params }) {
  const section = await sectionOf(params);
  const catalog = await getCatalog();
  // A section name nobody sells in is a wrong address, not an empty shelf.
  if (catalog && !catalog.products.some((product) => product.shopCategory === section)) notFound();
  return <CatalogView section={section} />;
}
