import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  // the staff portal moved from /owner to /kitchen; keep old links and bookmarks working
  async redirects() {
    return [
      { source: "/owner", destination: "/kitchen", permanent: true },
      { source: "/owner/:path*", destination: "/kitchen/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
