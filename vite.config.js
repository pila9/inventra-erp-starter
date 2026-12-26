import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// The admin app only. The customer website is the Next.js app in web/.
// It lives at /admin (see `base`). The build is written into web/public/admin so the Next.js site serves it
// (index.html at /admin, files at /admin/assets): one site, one address.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    base: "/admin/",
    plugins: [react()],
    build: { outDir: "web/public/admin", emptyOutDir: true },
    server: {
      // In development the shop (Next.js, VITE_PORT) forwards /admin to this port. Opening this port directly also works.
      port: Number(env.ADMIN_PORT || Number(env.VITE_PORT || 5178) + 1),
      strictPort: true,
      hmr: { clientPort: Number(env.ADMIN_PORT || Number(env.VITE_PORT || 5178) + 1) },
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
