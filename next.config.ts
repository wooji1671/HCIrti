import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pixel art: serve the PNGs as-is (no resampling, no optimizer cache that
  // can keep stale versions of replaced assets).
  images: { unoptimized: true },
  cacheComponents: true,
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
