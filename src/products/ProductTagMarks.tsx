import type { GearTag } from "@/config/catalog";
import styles from "./ProductTagMarks.module.css";

function markForProduct(product: { tagId?: string }, tags: GearTag[]): GearTag | undefined {
  const id = product.tagId;
  if (!id) return undefined;
  return tags.find((item) => item.id === id || item.pageSlug === id);
}

type OfferKind = "buy" | "rent" | "both";

/** One offer chip from product `buy` and `rent`. Combos omit those flags. */
function offerMark(product: { buy?: boolean; rent?: boolean }): OfferKind | null {
  const buy = product.buy === true;
  const rent = product.rent === true;
  if (buy && rent) return "both";
  if (buy) return "buy";
  if (rent) return "rent";
  return null;
}

const OFFER_LABEL: Record<OfferKind, string> = {
  buy: "Buy Only",
  rent: "Rent Only",
  both: "Buy & Rent",
};

/** Stored tag and buy/rent chips on the listing photo. Fill and label come from the tag record. */
export function ProductTagMarks({
  product,
  tags,
}: {
  product: { tagId?: string; buy?: boolean; rent?: boolean };
  tags: GearTag[];
}) {
  const tag = markForProduct(product, tags);
  const offer = offerMark(product);
  if (!tag && !offer) return null;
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
      {offer ? (
        <li className={`${styles.chip} ${styles[offer]}`}>{OFFER_LABEL[offer]}</li>
      ) : null}
    </ul>
  );
}
