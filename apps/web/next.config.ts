import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
// Vercel's preview toolbar (comments, share links) loads from vercel.live; production
// and local builds allow nothing outside this site.
const vercelPreview = process.env.VERCEL_ENV === "preview";
const toolbar = vercelPreview ? " https://vercel.live" : "";

// The no-nonce policy from the bundled Next.js guide
// (node_modules/next/dist/docs/app/guides/content-security-policy.md). Everything is
// served from this origin: fonts are self-hosted by next/font, the 3D scene generates its
// own lighting, and the browser never calls the API or the AI provider directly.
// 'unsafe-inline' scripts are needed by Next's inline bootstrap without nonces;
// 'unsafe-eval' only in development, for React's debugging tools.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${toolbar}`,
  `style-src 'self' 'unsafe-inline'${toolbar}`,
  `img-src 'self' blob: data:${vercelPreview ? " https://vercel.live https://vercel.com" : ""}`,
  `font-src 'self'${vercelPreview ? " https://vercel.live https://assets.vercel.com" : ""}`,
  `connect-src 'self'${isDev ? " ws:" : ""}${vercelPreview ? " https://vercel.live wss://ws-us3.pusher.com" : ""}`,
  `frame-src ${vercelPreview ? "https://vercel.live" : "'none'"}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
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
