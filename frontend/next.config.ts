import type { NextConfig } from "next";

const internalApiUrl = process.env.INTERNAL_API_URL?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Use standalone output for Docker/VPS; let Vercel use its native build output.
  output: process.env.VERCEL ? undefined : "standalone",
  images: {
    unoptimized: true,
  },
  async rewrites() {
    if (!internalApiUrl) {
      return [];
    }
    return [
      {
        source: "/api/v1/:path*",
        destination: `${internalApiUrl}/api/v1/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${internalApiUrl}/uploads/:path*`,
      },
      {
        source: "/health",
        destination: `${internalApiUrl}/health`,
      },
    ];
  },
};

export default nextConfig;
