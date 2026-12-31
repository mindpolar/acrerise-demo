import type { NextConfig } from "next";

/** GitHub Pages serves plain files from a folder named after the repository. */
const pages = process.env.GITHUB_PAGES === "true";
const basePath = pages ? "/acrerise-demo" : "";

const nextConfig: NextConfig = {
  // Neither of these works with a static export yet.
  cacheComponents: !pages,
  partialPrefetching: !pages,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  ...(pages && { output: "export", basePath, trailingSlash: true, images: { unoptimized: true } }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
