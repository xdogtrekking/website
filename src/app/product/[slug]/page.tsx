import Link from "next/link";
import { notFound } from "next/navigation";
import { GearPhoto } from "@/components/GearPhoto";
import { categories, productBySlug, products } from "@/config/catalog";
import styles from "../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return products.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return { title: productBySlug(slug)?.name ?? "Product" };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = productBySlug(slug);
  if (!product) notFound();
  const category = categories.find((item) => item.id === product.categoryId);

  return (
    <div className={`container ${styles.page}`}>
      <div className={`${styles.stack} ${styles.product}`}>
        <div className={styles.frame}>
          <GearPhoto kind={product.categoryId} label={product.name} />
        </div>
        <div>
          <p className={styles.lead} style={{ marginBottom: "0.25rem" }}>{category?.name}</p>
          <h1 className={styles.title}>{product.name}</h1>
          <p className={styles.lead}>{product.priceBand}. Sizes and free counts come from Firestore before checkout reserves stock.</p>
          <Link href="/search/" className={styles.primary}>
            Check dates
          </Link>
        </div>
      </div>
    </div>
  );
}
