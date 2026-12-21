import type { Metadata } from "next";
import { PathRedirect } from "@/products/PathRedirect";
import { collectionHref } from "@/collections/collections";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  const params = catalog.collections.map((item) => ({ slug: item.pageSlug }));
  return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: "Collection", alternates: { canonical: collectionHref(slug) } };
}

export default async function LegacyCollectionPage({ params }: Props) {
  const { slug } = await params;
  return (
    <div className={`container ${styles.page}`}>
      <PathRedirect href={collectionHref(slug)} />
    </div>
  );
}
