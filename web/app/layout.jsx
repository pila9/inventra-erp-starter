import { ShopProvider } from "../components/ShopProvider.jsx";
import { ShopShell } from "../components/ShopShell.jsx";
import { getCatalog, siteOrigin } from "../lib/serverApi.js";
import "./shop.css";

const description = "Dresses, clothing, shoes and skincare for women and girls. Order online.";

export async function generateMetadata() {
  const catalog = await getCatalog();
  const name = catalog?.business?.name || "Online shop";
  return {
    metadataBase: new URL(await siteOrigin()),
    title: { default: `${name} · Online shop`, template: `%s · ${name}` },
    description,
    manifest: "/manifest.webmanifest",
    applicationName: name,
    appleWebApp: { capable: true, title: "Peace LiLy", statusBarStyle: "default" },
    icons: { apple: "/icons/apple-touch-icon.png" },
    other: { "mobile-web-app-capable": "yes" },
    openGraph: { type: "website", siteName: name, title: `${name} · Online shop`, description },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#b0446b" };

export default async function RootLayout({ children }) {
  const catalog = await getCatalog();
  return (
    <html lang="en">
      <body>
        <ShopProvider initialCatalog={catalog}>
          <ShopShell>{children}</ShopShell>
        </ShopProvider>
      </body>
    </html>
  );
}
