// The customer website. Settings are read here and in lib/serverApi.js only.
const adminPort = process.env.ADMIN_PORT;
const apiOrigin = process.env.API_ORIGIN || (process.env.API_PORT ? `http://localhost:${process.env.API_PORT}` : "");

/** @type {import("next").NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // This folder is the project; the admin and API next to it are not part of the Next.js build.
  turbopack: { root: import.meta.dirname },
  agentRules: false,
  async redirects() {
    return [{ source: "/", destination: "/shop", permanent: false }];
  },
  // On your computer this one address serves everything, like the live site does:
  // /api goes to the API, /admin goes to the admin app. On Vercel /api is routed to the API function before Next.js.
  async headers() {
    return [{ source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  async rewrites() {
    const rules = [];
    if (apiOrigin) rules.push({ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` });
    if (adminPort) {
      rules.push({ source: "/admin", destination: `http://localhost:${adminPort}/admin/` });
      rules.push({ source: "/admin/:path*", destination: `http://localhost:${adminPort}/admin/:path*` });
    } else {
      // The built admin app (npm run build) sits in public/admin.
      rules.push({ source: "/admin", destination: "/admin/index.html" });
    }
    return rules;
  },
};

export default nextConfig;
