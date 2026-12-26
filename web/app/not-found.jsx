import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <p className="empty-state">
      We could not find that page. <Link href="/shop">Go to the shop</Link>.
    </p>
  );
}
