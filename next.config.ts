import type { NextConfig } from "next";

// GitHub Pages: o site vive em /Atas (lucasdorta-a11y.github.io/Atas).
// Cloudflare Pages e o dev local servem na raiz — CSS/JS quebram se o
// prefixo /Atas for aplicado (assets 404 → página só com HTML).
const raw = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim();
const basePath = raw === "/" ? "" : raw.replace(/\/$/, "");
const assetPrefix = basePath ? `${basePath}/` : "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  assetPrefix,
  trailingSlash: true,
  images: { unoptimized: true },
  allowedDevOrigins: ["*.e2b.app"],
};

export default nextConfig;
