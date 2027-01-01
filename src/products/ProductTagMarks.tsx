import type { GearTag } from "@/config/catalog";
import styles from "./ProductTagMarks.module.css";

function markForProduct(product: { tagId?: string }, tags: GearTag[]): GearTag | undefined {
  const id = product.tagId;
  if (!id) return undefined;
  return tags.find((item) => item.id === id || item.pageSlug === id);
}

/** Offer chips from product `buy` and `rent`. Combos omit those flags. */
function offerMarks(product: { buy?: boolean; rent?: boolean }): ("rent" | "buy")[] {
  const marks: ("rent" | "buy")[] = [];
  if (product.rent === true) marks.push("rent");
  if (product.buy === true) marks.push("buy");
  return marks;
}

const OFFER_LABEL = { rent: "Rent", buy: "Buy" } as const;

/** Stored tag and buy/rent chips on the listing photo. Fill and label come from the tag record. */
export function ProductTagMarks({
  product,
  tags,
}: {
  product: { tagId?: string; buy?: boolean; rent?: boolean };
  tags: GearTag[];
}) {
  const tag = markForProduct(product, tags);
  const offers = offerMarks(product);
  if (!tag && offers.length === 0) return null;
  return (
    <ul className={styles.marks}>
      {tag ? (
        <li
          className={styles.chip}
          style={
            tag.backgroundColor || tag.textColor
              ? { background: tag.backgroundColor || undefined, color: tag.textColor || undefined }
              : undefined
          }
        >
          {tag.name}
        </li>
      ) : null}
      {offers.map((offer) => (
        <li key={offer} className={`${styles.chip} ${styles[offer]}`}>
          {OFFER_LABEL[offer]}
        </li>
      ))}
    </ul>
  );
}
