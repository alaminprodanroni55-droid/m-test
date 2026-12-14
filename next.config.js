// next.config.js
// Next.js configuration for the MAISON e-commerce platform. Enables React strict mode,
// removes the X-Powered-By header for security, configures image optimization with
// AVIF and WebP formats, sets long-term caching for static assets, and defines
// remote patterns for external images, and applies site-wide security headers.

// ─── Security headers ────────────────────────────────────────────────────────
// Applied to every route. These are all non-breaking: they do not change how any
// page, section or feature behaves, they only tell the browser to be stricter.
const securityHeaders = [
  // Stops browsers from MIME-sniffing a response into a different content type.
  { key: "X-Content-Type-Options", value: "nosniff" },

  // Blocks other websites from embedding this store in an iframe (clickjacking).
  // SAMEORIGIN keeps any same-site embedding (e.g. admin previews) working.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },

  // Sends the full URL for same-site requests, only the origin for cross-site HTTPS.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },

  // Forces HTTPS for one year once the site has been visited over HTTPS.
  // Browsers ignore this on plain http://localhost, so local development is unaffected.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },

  // Speeds up navigation by letting the browser resolve linked domains early.
  { key: "X-DNS-Prefetch-Control", value: "on" },

  // Browser feature access. Camera / XR stay allowed for the Web-AR viewer and
  // geolocation for the "nearby store stock" map; everything unused is switched off.
  {
    key: "Permissions-Policy",
    value:
      "camera=(self), microphone=(), geolocation=(self), xr-spatial-tracking=(self), payment=(self), usb=(), bluetooth=(), magnetometer=(), serial=()",
  },

  // Content-Security-Policy enforced on every route. 'unsafe-eval' is only
  // kept in development because the Next.js dev server and React refresh
  // runtime require it; production builds never evaluate strings.
  // 'unsafe-inline' remains in script-src because the Next.js App Router
  // emits nonce-less inline bootstrap/payload scripts.
  {
    key:
      process.env.NODE_ENV === "production"
        ? "Content-Security-Policy"
        : "Content-Security-Policy-Report-Only",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${
        process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"
      } https://unpkg.com https://ajax.googleapis.com https://www.googletagmanager.com https://connect.facebook.net https://js.stripe.com`,
      "style-src 'self' 'unsafe-inline' https://unpkg.com",
      "img-src 'self' data: blob: https:",
      "media-src 'self' blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.stripe.com https://open.er-api.com https://raw.githubusercontent.com https://unpkg.com https://*.google-analytics.com https://www.googletagmanager.com https://www.facebook.com https://connect.facebook.net",
      "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://js.stripe.com https://checkout.stripe.com",
      "worker-src 'self' blob:",
      "manifest-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://checkout.stripe.com",
    ].join("; "),
  },
];

/** @type {import('next').NextConfig} */
// Single source of truth for the app version: package.json. Inlined into the
// client bundle at build time so UI surfaces (admin support modal, PWA info)
// always display the real version without a hardcoded copy drifting behind.
const { version: appVersion } = require("./package.json");

const nextConfig = {
  reactStrictMode: true,

  env: {
    NEXT_PUBLIC_APP_VERSION: process.env.npm_package_version || appVersion,
  },

  experimental: {
    // lucide-react is imported by name from ~100 files; module-scoped
    // optimization lets the bundler split it per-icon instead of pulling the
    // full barrel into every referencing chunk.
    optimizePackageImports: ["lucide-react"],
  },

  // Removes the X-Powered-By header to reduce server fingerprinting and overhead.
  poweredByHeader: false,

  compiler: {
    // Removes console.log statements in production except for errors and warnings.
    removeConsole:
      process.env.NODE_ENV === "production"
        ? { exclude: ["error", "warn"] }
        : false,
  },

  images: {
    // Enables AVIF and WebP formats for lighter image delivery (up to 40% smaller).
    formats: ["image/avif", "image/webp"],
    // Caps generated variants at 1920px and caps the small steps at 384px,
    // so card thumbnails (176–400px slots) never pull oversized sources and
    // AVIF encoding throughput stays fast on first-load traffic.
    deviceSizes: [640, 768, 1024, 1280, 1536, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Sets browser cache for images to 1 year (immutable).
    minimumCacheTTL: 31536000,

    // Allows loading images from trusted external domains.
    // Mirrored in lib/remote-image.ts (canUseNextImage) — keep both in sync;
    // __tests__/unit/remoteImage.test.ts fails if they drift apart.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "assets.mixkit.co",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "api.qrserver.com",
      },
    ],
  },

  // Adds long-term caching headers for static assets (fonts, images, etc.) to improve performance.
  async headers() {
    return [
      {
        // Security headers for every route (pages, API routes and assets).
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/(.*)\\.(ico|png|jpg|jpeg|svg|webp|avif|woff|woff2|ttf)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

// Wraps the config with @next/bundle-analyzer. Reports are produced at
// .next/analyze/{client,nodejs}.html only when ANALYZE=true is set, so normal
// builds stay unaffected.
const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
});

module.exports = withBundleAnalyzer(nextConfig);
