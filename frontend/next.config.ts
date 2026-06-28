import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        // Intercepts any frontend endpoint call starting with /api/
        // and safely proxies it to your Django backend server
        source: "/api/:path*",
        destination: "http://127.0.0.1:8000/api/:path*/",
      },
    ];
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
},

export default nextConfig;
  /* config options here */
  reactCompiler: true,
};

export default nextConfig;
