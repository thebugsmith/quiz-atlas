import type { NextConfig } from "next";

// Netlify builds the app itself through its OpenNext adapter, which reads the normal
// `next build` output; `standalone` only exists for the OCI host that runs the app under
// systemd. Netlify exports NETLIFY=true for every build.
const onNetlify = process.env.NETLIFY === "true";

const nextConfig: NextConfig = {
  /* config options here */
  // A self-contained server bundle, so the OCI container only needs node.
  ...(onNetlify ? {} : { output: "standalone" as const }),
  cacheComponents: true,
  partialPrefetching: true,
  // The dev server is opened from more than one host name (localhost, 127.0.0.1,
  // and the LAN address on a phone). Next 16 blocks cross-origin /_next/* dev
  // resources unless the origin is listed, which breaks hydration.
  allowedDevOrigins: ["localhost", "127.0.0.1", "192.168.1.199"],
  // The floating dev badge overlaps the phone bottom navigation; the terminal
  // already reports compile errors.
  devIndicators: false,
  // Tailwind is wired through postcss.config.mjs so every build pipeline applies it. A
  // `turbopack.rules` loader here only exists in Turbopack builds, and the host that builds
  // for production does not use Turbopack.
  //
  // Security headers live here rather than in `netlify.toml`: Netlify's `[[headers]]` table
  // only decorates files it serves itself, and every page here is a function response.
  // `frame-ancestors` stops another site framing the quiz (clickjacking a guest into
  // answering); no `script-src` yet, because Next ships an inline theme script and a wrong
  // directive blanks the page — that needs a nonce wired through the app first.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
