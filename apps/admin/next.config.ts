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
    ];
  },
};

export default nextConfig;
