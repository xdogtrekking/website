import type { MetadataRoute } from "next";
import { siteConfig, withBasePath } from "@/config/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.brand.name,
    short_name: siteConfig.brand.shortName,
    description: siteConfig.brand.tagline,
    start_url: withBasePath("/"),
    display: "standalone",
    background_color: siteConfig.brand.ink,
    theme_color: siteConfig.brand.teal,
    icons: [
      { src: withBasePath(siteConfig.icons.faviconSvg), sizes: "any", type: "image/svg+xml" },
      { src: withBasePath(siteConfig.icons.favicon), sizes: "48x48", type: "image/x-icon" },
      { src: withBasePath(siteConfig.icons.pwa192), sizes: "192x192", type: "image/png" },
      { src: withBasePath(siteConfig.icons.pwa512), sizes: "512x512", type: "image/png" },
      { src: withBasePath(siteConfig.icons.apple), sizes: "180x180", type: "image/png" },
    ],
  };
}
