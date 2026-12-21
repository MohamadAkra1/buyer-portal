import type { NextConfig } from "next";

// Base path is required for GitHub Pages hosting (project site is served
// from /<repo>/). Locally and on hosts serving from the domain root the
// variable is simply unset.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH;

const nextConfig: NextConfig = {
  // The prototype is fully static: no backend, no secrets, no env vars.
  output: "export",
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
