import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/taste", destination: "/", permanent: true },
      { source: "/lesson/:slug", destination: "/", permanent: true },
      { source: "/about", destination: "/#about", permanent: false },
      { source: "/courses", destination: "/#courses", permanent: false },
      { source: "/method", destination: "/#method", permanent: false },
      { source: "/instructor", destination: "/#instructor", permanent: false },
      { source: "/faq", destination: "/#faq", permanent: false },
      { source: "/wtf", destination: "/#about", permanent: false },
    ];
  },
};

export default nextConfig;
