import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,

  // A package-lock.json now also exists at the repo root (C:\vows-venues),
  // one level above this frontend/ app. Turbopack's automatic root
  // inference picks whichever lockfile it finds first walking up the
  // tree, and this repo has two — without pinning it explicitly it can
  // pick the repo root instead of frontend/, which breaks every relative
  // source path Turbopack tries to resolve (HMR subscription errors,
  // "needs to be on project filesystem" panics).
  turbopack: {
    root: __dirname,
  },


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