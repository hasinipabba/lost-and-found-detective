import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    config.watchOptions = {
      ...config.watchOptions,
      ignored: /[\\/](?:node_modules|\.git|\.next|data)(?:[\\/]|$)/,
    };
    return config;
  },
};

export default nextConfig;
