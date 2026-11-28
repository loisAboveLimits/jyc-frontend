import type { NextConfig } from "next";

/** Drupal's origin, e.g. http://13.62.245.228 (see lib/drupal.ts). */
const drupalOrigin = new URL(
  process.env.DRUPAL_BASE_URL ?? "http://localhost/jyc/new/backend",
).origin;
const drupalBasePath = new URL(
  process.env.DRUPAL_BASE_URL ?? "http://localhost/jyc/new/backend",
).pathname.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: true,
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // The editors' manual (app/manual/route.ts) reads this file at run time.
  outputFileTracingIncludes: {
    "/manual": ["./content/manual.html"],
  },
  // Drupal files (images, videos, image styles) are served through this site,
  // so the HTTPS pages never request http://<Drupal IP> directly (Mixed Content).
  async rewrites() {
    return [
      { source: "/sites/:path*", destination: `${drupalOrigin}/sites/:path*` },
      ...(drupalBasePath
        ? [{ source: `${drupalBasePath}/sites/:path*`, destination: `${drupalOrigin}${drupalBasePath}/sites/:path*` }]
        : []),
    ];
  },
  partialPrefetching: true,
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
