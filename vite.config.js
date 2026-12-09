import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Same web addresses as the live site: /admin is the admin app, everything else is the shop.
function siteAddresses() {
  return {
    name: "site-addresses",
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        const path = (request.url || "").split("?")[0];
        const query = (request.url || "").slice(path.length);
        if (path === "/admin" || path.startsWith("/admin/")) request.url = "/index.html" + query;
        else if (path === "/" || path.startsWith("/shop/")) request.url = "/shop.html" + query;
        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), siteAddresses()],
    // Two websites: the admin app (index.html) and the customer shop (shop.html).
    build: { rollupOptions: { input: { admin: "index.html", shop: "shop.html" } } },
    server: {
      port: Number(env.VITE_PORT || 5173),
      strictPort: true,
      proxy: {
        // The Host header is kept, so Google and Facebook send customers back to this address.
        "/api": {
          target: process.env.API_PROXY_TARGET || `http://localhost:${env.API_PORT || "3001"}`,
          changeOrigin: false,
        },
      },
    },
  };
});
