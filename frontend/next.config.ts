import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:3000/api/:path*",
      },
    ];
  },
  // Allow access via WSL IP for Playwright E2E tests
  allowedDevOrigins: [
    "172.31.118.148",
    "localhost",
    "127.0.0.1",
  ],
};

export default nextConfig;
