import type { Metadata } from "next";
import { PathRedirect } from "@/products/PathRedirect";
import { comboHref, withMissingSlug } from "@/products/paths";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  return withMissingSlug(catalog.combos.map((item) => ({ slug: item.pageSlug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: "Combo", alternates: { canonical: comboHref(slug) } };
}

export default async function LegacyComboPage({ params }: Props) {
  const { slug } = await params;
  return (
    <div className={`container ${styles.page}`}>
      <PathRedirect href={comboHref(slug)} />
    </div>
  );
}
