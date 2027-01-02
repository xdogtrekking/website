import type { NextConfig } from "next";

/** Project Pages site: https://xdogtrekking.github.io/website/ */
const repoName = "website";
const useBasePath = process.env.GITHUB_PAGES === "true";
const basePath = useBasePath ? `/${repoName}` : "";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_SITE_ORIGIN: useBasePath
      ? "https://xdogtrekking.github.io"
      : (process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "http://localhost:3000"),
  },
  output: "export",
  trailingSlash: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  images: {
    unoptimized: true,
  },
  ...(useBasePath
    ? {
        basePath,
        assetPrefix: `${basePath}/`,
      }
    : {}),
};

export default nextConfig;
