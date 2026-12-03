import type { NextConfig } from "next";

// Baseline security headers. A full Content-Security-Policy is deferred until the
// app loads third-party scripts or user content (see docs/ROADMAP.md).
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// cacheComponents / partialPrefetching are deliberately left off: the Milestone 1 page
// is fully static with no data fetching, `use cache` or <Link> prefetching, so they
// would add behaviour nothing uses. Revisit when the first data-driven route lands.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Tailwind CSS v4 through its Turbopack loader, as in the bundled Next.js 16 docs
  // (node_modules/next/dist/docs/app/getting-started/css.md). Replaces a PostCSS config.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
