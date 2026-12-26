import { CatalogView } from "../../../components/Views.jsx";

export const metadata = { title: "Search", robots: { index: false, follow: true } };

export default async function Page({ searchParams }) {
  const { q } = await searchParams;
  return <CatalogView query={String(q ?? "")} />;
}
