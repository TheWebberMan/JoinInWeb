import type { NextConfig } from "next";

// JoinInNESTJS kører på PORT fra sin .env (3000). Frontenden kører på 3001 (se package.json).
// Alle kald til /api/* proxies videre til backenden, så vi undgår CORS-problemer.
const BACKEND_URL = "http://host.docker.internal:3000";
//const BACKEND_URL = "http://nestjs-backend:3000"; for hetzner

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;
