import type { NextConfig } from "next";

/**
 * Identifies this build. Baked into both the server and the page when the
 * app is compiled, so an open page can ask the server whether it is still
 * running the build the page came from, and offer a reload when it is not.
 */
const BUILD_ID = process.env.BARBACK_BUILD_ID?.trim() || new Date().toISOString();

const nextConfig: NextConfig = {
  env: {
    BARBACK_BUILD_ID: BUILD_ID,
  },
  // Emits a minimal self-contained server bundle for the Docker image.
  output: "standalone",
  outputFileTracingIncludes: {
    // The generated client and the native SQLite binding are loaded at
    // runtime, so tracing needs to be told about them explicitly.
    "/**": [
      "./src/generated/prisma/**/*",
      "./node_modules/better-sqlite3/build/Release/*.node",
      // The barcode decoder, streamed by /api/scanner/wasm so that scanning
      // never reaches out to a CDN. Tracing cannot see it: the route resolves
      // the path at request time.
      "./node_modules/zxing-wasm/dist/reader/zxing_reader.wasm",
    ],
  },
  // Not setting `devIndicators: false` on purpose. It hides the floating
  // dev-tools badge, but on Next 16.4.5 it also puts the dev server into a
  // full-page-reload loop. The badge only ever renders under `next dev` —
  // it is absent from a production build and from the Docker image — so
  // living with it costs nothing that matters.

  poweredByHeader: false,

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Only Barback may frame Barback, so another site cannot lay it
          // under something else and borrow your clicks. This matters most in
          // proxy and none mode, where there is no cookie to hold back.
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // Uploads are served with the type they claimed; never guess another.
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // The camera is for the barcode scanner.
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "www.thecocktaildb.com" },
      { protocol: "https", hostname: "thecocktaildb.com" },
      { protocol: "https", hostname: "cocktail.glass", pathname: "/images/**" },
    ],
  },
  experimental: {
    // Server Actions receive multipart uploads for recipe photos. Kept above
    // the limit enforced in src/lib/uploads.ts: past this number the request
    // is refused by the framework before any of Barback's code runs, so the
    // person gets an error page instead of a sentence telling them what to
    // do. The browser shrinks pictures before sending, so neither limit
    // should be reachable in normal use.
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
