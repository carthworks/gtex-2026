import type { NextConfig } from "next";

const basePath = "/gitex";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  basePath,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  outputFileTracingIncludes: {
    "/**": ["./data/exhibitors.json"],
  },
};

export default nextConfig;
