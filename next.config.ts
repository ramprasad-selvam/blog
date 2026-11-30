import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  cacheLife: {
    page: {
      stale: 300,      // 5 minutes (client cache)
      revalidate: 900, // 15 minutes (background refresh)
      expire: 86400,   // 1 day (max stale lifetime)
    },
  },
};

export default nextConfig;