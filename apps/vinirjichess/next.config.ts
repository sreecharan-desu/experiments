import type { NextConfig } from "next";

/** Allow Socket.IO to the live game server (local + NEXT_PUBLIC_WS_URL). */
function wsConnectSources() {
  const raw = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";
  const sources = new Set([
    "http://localhost:3001",
    "ws://localhost:3001",
    "http://127.0.0.1:3001",
    "ws://127.0.0.1:3001",
    "https://ws.vinirjichess.org",
    "wss://ws.vinirjichess.org",
  ]);
  try {
    const u = new URL(raw);
    sources.add(u.origin);
    if (u.protocol === "https:") sources.add(`wss://${u.host}`);
    if (u.protocol === "http:") sources.add(`ws://${u.host}`);
  } catch {
    // keep defaults
  }
  return [...sources].join(" ");
}

const contentSecurityPolicy = [
  "default-src 'self'",
  // unsafe-eval needed for Stockfish WASM
  "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://apis.google.com",
  // unsafe-inline needed for Tailwind
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  // Firebase Auth + live game WebSocket server
  `connect-src 'self' ${wsConnectSources()} https://*.firebaseapp.com https://*.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://accounts.google.com https://updates.push.services.mozilla.com https://*.push.services.mozilla.com https://web.push.apple.com`,
  "media-src 'self'",
  "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  {
    key: "X-XSS-Protection",
    value: "1; mode=block",
  },
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy,
  },
];

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  output: "standalone",

  // Ensure public assets are properly served
  assetPrefix: undefined,

  // Optimize for production
  compress: true,

  async redirects() {
    const hosts = [
      "vinirjichess.vercel.app",
    ];
    return hosts.flatMap((host) => [
      {
        source: "/",
        has: [{ type: "host" as const, value: host }],
        destination: "https://www.vinirjichess.org/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: "https://www.vinirjichess.org/:path*",
        permanent: true,
      },
    ]);
  },

  // Configure images (if needed in future)
  images: {
    domains: [],
  },

  // Headers for security and WASM support
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
      {
        source: "/stockfish.wasm",
        headers: [
          {
            key: "Content-Type",
            value: "application/wasm",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Do not set Cross-Origin-Opener-Policy here — same-origin breaks Firebase Google sign-in.
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },

};

export default nextConfig;
