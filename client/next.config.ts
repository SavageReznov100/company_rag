import type { NextConfig } from "next";

// The browser calls /api/* on the frontend's own origin and Next.js forwards
// it to the backend server-side. This keeps the httpOnly auth cookie
// first-party, which Safari (and any browser blocking third-party cookies)
// requires when frontend and backend live on different sites.
// Rewrites are compiled at build time, so this must be set during the build.
const API_PROXY_TARGET = (
  process.env.API_PROXY_TARGET ?? "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Default is 30s; chat (LLM) and document embedding can take longer.
    proxyTimeout: 300_000,
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_PROXY_TARGET}/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
