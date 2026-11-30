import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.supabase.co https://tiles.openfreemap.org https://*.detik.net.id https://*.antaranews.com",
      "font-src 'self' data: https://tiles.openfreemap.org",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://tiles.openfreemap.org https://api.rss2json.com",
      "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com",
      "worker-src 'self' blob:",
      "media-src 'self' blob: https://*.supabase.co",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/admin/moderation",
        destination: "/admin/resep/moderasi",
        permanent: true,
      },
      {
        source: "/admin/recipes/create",
        destination: "/admin/resep/baru",
        permanent: true,
      },
      {
        source: "/admin/education",
        destination: "/admin/konten-edukasi",
        permanent: true,
      },
      {
        source: "/admin/culinary-map",
        destination: "/admin/peta-kuliner",
        permanent: true,
      },
      {
        source: "/admin/users",
        destination: "/admin/pengguna",
        permanent: true,
      },
      {
        source: "/admin/gamification",
        destination: "/",
        permanent: true,
      },
      {
        source: "/admin/gamification/:path*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/admin/analytics",
        destination: "/",
        permanent: true,
      },
      {
        source: "/admin/analytics/:path*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/admin/tantangan",
        destination: "/",
        permanent: true,
      },
      {
        source: "/admin/laporan",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
