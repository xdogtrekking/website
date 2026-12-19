import type { Metadata } from "next";
import { CartProvider } from "@/components/CartProvider";
import { CatalogProvider } from "@/components/CatalogProvider";
import { CustomerSession } from "@/components/CustomerSession";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { absoluteUrl, siteConfig, withBasePath } from "@/config/site";
import { loadStoreCatalog } from "@/lib/storeCatalog";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(absoluteUrl("/")),
  title: {
    default: siteConfig.brand.name,
    template: `%s · ${siteConfig.brand.name}`,
  },
  description: siteConfig.brand.tagline,
  openGraph: {
    siteName: siteConfig.brand.name,
    type: "website",
  },
  icons: {
    icon: [
      { url: withBasePath(siteConfig.icons.favicon), sizes: "any" },
      { url: withBasePath(siteConfig.icons.pwa192), sizes: "192x192", type: "image/png" },
      { url: withBasePath(siteConfig.icons.pwa512), sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: withBasePath(siteConfig.icons.apple), sizes: "180x180", type: "image/png" }],
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const catalog = await loadStoreCatalog();
  return (
    <html lang="en">
      <body>
        <CustomerSession>
          <CatalogProvider products={catalog.products}>
            <CartProvider>
              <Header />
              <main>{children}</main>
              <Footer />
            </CartProvider>
          </CatalogProvider>
        </CustomerSession>
      </body>
    </html>
  );
}
