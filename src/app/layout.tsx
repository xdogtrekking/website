import type { Metadata } from "next";
import { CartProvider } from "@/components/CartProvider";
import { CustomerSession } from "@/components/CustomerSession";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { siteConfig, withBasePath } from "@/config/site";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: siteConfig.brand.name,
    template: `%s · ${siteConfig.brand.name}`,
  },
  description: siteConfig.brand.tagline,
  icons: {
    icon: [
      { url: withBasePath(siteConfig.icons.favicon), sizes: "any" },
      { url: withBasePath(siteConfig.icons.pwa192), sizes: "192x192", type: "image/png" },
      { url: withBasePath(siteConfig.icons.pwa512), sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: withBasePath(siteConfig.icons.apple), sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <CustomerSession>
          <CartProvider>
            <Header />
            <main>{children}</main>
            <Footer />
          </CartProvider>
        </CustomerSession>
      </body>
    </html>
  );
}
