import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

// This config file loads as an ES module (it uses `import`), and plain
// Node ESM has no `__dirname` global — Next's config loader was
// evidently returning "" for it rather than throwing, which made
// Turbopack's root resolve to nothing and fail on every single source
// path ("needs to be on project filesystem \"\""). fileURLToPath +
// import.meta.url is the standard ESM-safe way to get this file's own
// directory, which is always frontend/ regardless of invocation cwd.
const currentDir = path.dirname(fileURLToPath(import.meta.url));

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
    root: currentDir,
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