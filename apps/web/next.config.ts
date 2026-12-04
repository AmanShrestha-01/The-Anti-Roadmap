import type { NextConfig } from "next";

// Baseline security headers. A full Content-Security-Policy is deferred until the
// app loads third-party scripts or user content (see docs/ROADMAP.md).
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// cacheComponents / partialPrefetching are deliberately left off. The landing page and
// /intake are static; /intake/[contextId] is rendered per request and fetches with
// cache: "no-store", so founder data never enters a shared cache. Nothing uses
// `use cache`, so enabling them would add behaviour without a consumer.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Both settings affect `next dev` only. Request logs would show draft and review URLs, whose
  // id is the only key to a context, so those paths are ignored. Server Function logging is
  // off as a precaution: the bundled Next.js docs say it can show a call's arguments,
  // which here include the draft id. We have not checked what it prints for these
  // actions. In this project's runs, `next start` logged neither.
  logging: {
    serverFunctions: false,
    incomingRequests: { ignore: [/\/intake\/[^/?]+/, /\/review\/[^/?]+/] },
  },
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
