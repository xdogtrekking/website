import type { Metadata } from "next";
import { CartProvider } from "@/cart/CartProvider";
import { RentalDatesProvider, RENTAL_DATES_SCRIPT } from "@/cart/RentalDatesProvider";
import { CatalogProvider } from "@/products/CatalogProvider";
import { CatalogSearchProvider } from "@/search/CatalogSearchProvider";
import { CustomerSession } from "@/components/CustomerSession";
import { ACCOUNT_HINT_SCRIPT } from "@/components/account/accountHint";
import { ProductGridViewProvider } from "@/products/ProductGridViewProvider";
import { PRODUCT_GRID_VIEW_SCRIPT } from "@/products/productGridView";
import { Footer } from "@/nav/Footer";
import { Header } from "@/nav/Header";
import { MobileNavDates } from "@/nav/MobileNavDates";
import { absoluteUrl, siteConfig, withBasePath } from "@/config/site";
import { listingCatalog, loadStoreCatalog } from "@/products/storeCatalog";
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
  const catalog = listingCatalog(await loadStoreCatalog());
  return (
    <html lang="en">
      <body>
        <script dangerouslySetInnerHTML={{ __html: ACCOUNT_HINT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: PRODUCT_GRID_VIEW_SCRIPT }} />
        <CustomerSession>
          <CatalogSearchProvider>
            <CatalogProvider
              products={catalog.products}
              categories={catalog.categories}
              combos={catalog.combos}
              collections={catalog.collections}
              tags={catalog.tags}
            >
              <RentalDatesProvider>
                <ProductGridViewProvider>
                  <CartProvider>
                    <Header />
                    <MobileNavDates />
                    <main>{children}</main>
                    <Footer />
                    <script dangerouslySetInnerHTML={{ __html: RENTAL_DATES_SCRIPT }} />
                  </CartProvider>
                </ProductGridViewProvider>
              </RentalDatesProvider>
            </CatalogProvider>
          </CatalogSearchProvider>
        </CustomerSession>
      </body>
    </html>
  );
}
