import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    // Two websites: the admin app (index.html) and the customer shop (shop.html).
    build: { rollupOptions: { input: { admin: "index.html", shop: "shop.html" } } },
    server: {
      port: Number(env.VITE_PORT || 5173),
      strictPort: true,
      proxy: {
        "/api": process.env.API_PROXY_TARGET || `http://localhost:${env.API_PORT || "3001"}`,
      },
    },
  };
});
