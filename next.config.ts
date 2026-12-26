import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Next.js streams inline hydration scripts, so 'unsafe-inline' is required without a nonce;
// everything else is locked to self. 'unsafe-eval' is only allowed in local dev.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

// Staff console, patient case files and API responses must never be cached by a CDN,
// indexed by search engines, or leak private-link tokens through the Referer header.
const noStoreNoIndex = [
  { key: "Cache-Control", value: "no-store, max-age=0" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];
const casePrivate = [...noStoreNoIndex, { key: "Referrer-Policy", value: "no-referrer" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      { source: "/staff", headers: noStoreNoIndex },
      { source: "/staff/:path*", headers: noStoreNoIndex },
      { source: "/case", headers: casePrivate },
      { source: "/case/:path*", headers: casePrivate },
      { source: "/api/:path*", headers: noStoreNoIndex },
    ];
  },
};

export default nextConfig;
