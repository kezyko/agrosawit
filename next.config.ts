import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // HP di jaringan yang sama membuka halaman batch dari QR label
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "localhost", "127.0.0.1"],
  cacheComponents: true,
  experimental: {
    // foto bukti mutasi/transfer dari HP bisa 3-5 MB
    serverActions: { bodySizeLimit: "6mb" },
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
