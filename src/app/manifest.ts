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
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: withBasePath(siteConfig.icons.pwa192), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: withBasePath(siteConfig.icons.pwa512), sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
