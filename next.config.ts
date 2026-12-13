import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    viewTransition: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "fynrxoyzxqgrbjlognsv.supabase.co",
      },
      {
        protocol: "https",
        hostname: "images.openfoodfacts.org",
      },
      {
        protocol: "https",
        hostname: "images.openbeautyfacts.org",
      },
      {
        protocol: "https",
        hostname: "images.openproductsfacts.org",
      },
    ],
  },
};

export default nextConfig;
