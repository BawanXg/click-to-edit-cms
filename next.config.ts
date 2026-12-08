import type { NextConfig } from "next";

// "" when served from a domain root, "/click-to-edit-cms" on GitHub Pages.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // Every page is prerendered to plain HTML in out/, so any static host works.
  output: "export",
  basePath,
  // Writes /admin/index.html instead of /admin.html, which static hosts
  // like GitHub Pages resolve for a bare /admin/ URL.
  trailingSlash: true,
  // There is no image optimiser behind a static export.
  images: { unoptimized: true },
  // Pin the project root so Next does not look for a lockfile further up.
  turbopack: { root: __dirname },
};

export default nextConfig;
