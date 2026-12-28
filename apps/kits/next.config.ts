import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.join(__dirname),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "pbs.twimg.com",
      },
      {
        protocol: "https",
        hostname: "abs.twimg.com",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/library",
        destination: "/builder-os",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
