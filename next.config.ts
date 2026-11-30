import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  cacheLife: {
    page: {
      stale: 300,
      revalidate: 900,
      expire: 86400,
    },
  },
};

export default nextConfig;