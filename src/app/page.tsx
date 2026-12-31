import type { Metadata } from "next";
import { CategoryPills } from "@/products/CategoryPills";
import { SearchHero } from "@/products/SearchHero";
import { HomeCatalogRows } from "@/home/HomeCatalogRows";
import { siteConfig } from "@/config/site";
import { logoShareMetadata } from "@/products/shareMetadata";
import { listingCatalog, loadStoreCatalog } from "@/products/storeCatalog";
import { WhatsAppShare } from "@/products/WhatsAppShare";

export const metadata: Metadata = {
  ...logoShareMetadata(siteConfig.brand.name, siteConfig.brand.tagline, "/"),
  title: { absolute: siteConfig.brand.name },
};

export default async function HomePage() {
  const catalog = listingCatalog(await loadStoreCatalog());
  return (
    <>
      <SearchHero />
      <div className="container">
        <CategoryPills categories={catalog.categories} />
        <HomeCatalogRows catalog={catalog} />
      </div>
      <WhatsAppShare kind="store" name={siteConfig.brand.name} path="/" />
    </>
  );
}
