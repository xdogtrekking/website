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
import { absoluteUrl, siteConfig } from "@/config/site";
import { listingCatalog, loadStoreCatalog } from "@/products/storeCatalog";
import "./globals.css";

/** Matches next.config.ts basePath when the Pages build sets GITHUB_PAGES. */
const iconBase = process.env.GITHUB_PAGES === "true" ? "/website" : "";
/** Busts browsers that still hold the old teal-square favicon. */
const iconRev = "circle1";

export const metadata: Metadata = {
  metadataBase: new URL(absoluteUrl("/")),
  title: {
    default: siteConfig.brand.name,
    template: `%s · ${siteConfig.brand.name}`,
  },
  description: siteConfig.brand.tagline,
  // White canvas — do not use Glacier Teal here; Chrome paints that behind a transparent tab icon.
  themeColor: "#ffffff",
  openGraph: {
    siteName: siteConfig.brand.name,
    type: "website",
    images: [
      {
        url: `${iconBase}/brand/xdog-og.jpg`,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: siteConfig.brand.name,
      },
    ],
  },
  icons: {
    icon: [
      { url: `${iconBase}/favicon.svg?v=${iconRev}`, type: "image/svg+xml" },
      { url: `${iconBase}/favicon.ico?v=${iconRev}`, sizes: "48x48" },
    ],
    apple: [{ url: `${iconBase}/apple-touch-icon.png?v=${iconRev}`, sizes: "180x180", type: "image/png" }],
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
