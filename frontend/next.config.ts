import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  
  async rewrites() {
    return [
      {
        // Intercepts any frontend endpoint call starting with /api/
        // and safely proxies it to your Django backend server
        source: "/api/:path*",
        destination: "http://127.0.0.1:8000/api/:path*/",
      },
    ];
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
};

export default nextConfig;