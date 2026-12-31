import type { Combo, Product } from "@/config/catalog";
import type { BookingHandover, BookingOffer } from "@/lib/bookings";
import { cartDateTimeTimestamp } from "./officeHours";

export type CartLine = {
  id: string;
  customerId: string;
  productId?: string;
  comboId?: string;
  quantity: number;
  size?: string;
  collectionId?: string;
  updatedAt: string;
};

export type AddProductDraft = {
  productId: string;
  quantity: number;
  size: string;
  collectionId?: string;
  /** Chosen cart offer. Required when the product allows both buy and rent. */
  offer?: BookingOffer;
};

/** Offers the catalogue allows for this product. */
export function productOffers(product: Product): BookingOffer[] {
  const offers: BookingOffer[] = [];
  if (product.buy) offers.push("buy");
  if (product.rent) offers.push("rent");
  if (offers.length === 0 && (product.mode === "buy" || product.mode === "rent")) offers.push(product.mode);
  return offers;
}

export function productAllowsOffer(product: Product, offer: BookingOffer): boolean {
  return productOffers(product).includes(offer);
}

export type AddComboDraft = {
  comboId: string;
  quantity: number;
};

export type AddDraft = AddProductDraft | AddComboDraft;

export function isComboAdd(draft: AddDraft): draft is AddComboDraft {
  return "comboId" in draft;
}

/** Reserved cart document for rental dates. Not a cart line. */
export const CART_CONFIG_ID = "config";

/** Decided cart path: customers/{customerId}/cart/{nanoId}. */
export function cartCollectionPath(customerId: string): string {
  return `customers/${customerId}/cart`;
}

export function cartLinePath(customerId: string, nanoId: string): string {
  return `${cartCollectionPath(customerId)}/${nanoId}`;
}

export function cartConfigPath(customerId: string): string {
  return `${cartCollectionPath(customerId)}/${CART_CONFIG_ID}`;
}

export function isCartConfigId(id: string): boolean {
  return id === CART_CONFIG_ID;
}

export type CartConfigWrite = {
  customerId: string;
  offer: BookingOffer;
  updatedAt: string;
  deliveryDate?: string;
  pickupDate?: string;
  handover?: BookingHandover;
  days?: number;
};

export function isCartOffer(value: unknown): value is BookingOffer {
  return value === "buy" || value === "rent";
}

/** First add sets this mode. A later add must use the same offer. */
export function cartOfferMismatch(stored: BookingOffer | "", next: BookingOffer): string | null {
  if (!stored || stored === next) return null;
  return stored === "rent"
    ? "This cart is already rent. Buy cannot be added until you empty the cart or finish that inquiry."
    : "This cart is already buy. Rent cannot be added until you empty the cart or finish that inquiry.";
}

/**
 * Mode chosen for this add. A combo is rent.
 * A product uses the customer choice when both offers are allowed, otherwise the one allowed offer.
 */
export function addOffer(draft: AddDraft, products: Product[], combos: Combo[]): BookingOffer | null {
  if (isComboAdd(draft)) return combos.some((combo) => combo.id === draft.comboId) ? "rent" : null;
  const product = products.find((item) => item.id === draft.productId);
  if (!product) return null;
  const allowed = productOffers(product);
  if (allowed.length === 0) return null;
  if (draft.offer) return productAllowsOffer(product, draft.offer) ? draft.offer : null;
  return allowed.length === 1 ? allowed[0] : null;
}

export function isCartHandover(value: unknown): value is BookingHandover {
  return value === "home_delivery" || value === "store_pickup";
}

/** Cart page days are YYYY-MM-DD. Config stores the same ISO-8601 stamp as booking dates, with the IST clock. */
export function cartDayTimestamp(day: string, time: string): string {
  return cartDateTimeTimestamp(day, time);
}

/** Offer-only config written on first add. Dates stay off until the cart page sets the window. */
export function cartOfferConfigWrite(customerId: string, offer: BookingOffer, updatedAt: string): CartConfigWrite {
  return { customerId, offer, updatedAt };
}

/**
 * Config stores offer, and the date window when the cart page has set it.
 * Buy omits pickupDate and days. Rent stores pickupDate with the delivery window.
 */
export function cartConfigWrite(input: {
  customerId: string;
  offer: string;
  deliveryDate: string;
  pickupDate: string;
  deliveryTime: string;
  pickupTime: string;
  handover: string;
  days: number | null;
  updatedAt: string;
}): CartConfigWrite | null {
  if (!isCartOffer(input.offer) || !isCartHandover(input.handover)) return null;
  const deliveryDate = cartDayTimestamp(input.deliveryDate, input.deliveryTime);
  if (!deliveryDate) return null;
  const payload: CartConfigWrite = {
    customerId: input.customerId,
    offer: input.offer,
    deliveryDate,
    handover: input.handover,
    updatedAt: input.updatedAt,
  };
  if (input.offer === "buy") return payload;
  const pickupDate = cartDayTimestamp(input.pickupDate, input.pickupTime);
  if (!pickupDate) return null;
  payload.pickupDate = pickupDate;
  if (input.days != null) payload.days = input.days;
  return payload;
}

/** Reads handover from cart/config. Missing or unknown values stay empty. */
export function readCartConfigHandover(data: Record<string, unknown> | undefined): BookingHandover | "" {
  return data && isCartHandover(data.handover) ? data.handover : "";
}

/** Reads whole-cart offer from cart/config. Missing or unknown values stay empty. */
export function readCartConfigOffer(data: Record<string, unknown> | undefined): BookingOffer | "" {
  return data && isCartOffer(data.offer) ? data.offer : "";
}

const NANO_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** Letters and digits only, matching the cart document id rule. */
export function mintNanoId(length = 8): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => NANO_ALPHABET[byte % NANO_ALPHABET.length]).join("");
}

export function cartUpdatedAt(): string {
  return new Date().toISOString();
}

/** Whole number of at least 1. No cart maximum; inventory and product caps decide later. */
export function quantityOk(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1;
}

export function productSizes(product: Product): string[] {
  return product.sizes?.filter((value) => value.trim().length > 0) ?? [];
}

export function itemCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/** Same product, size, and collection increase quantity on the existing line. */
export function sameCartLine(
  line: CartLine,
  draft: { productId: string; size: string; collectionId?: string },
): boolean {
  return (
    Boolean(line.productId) &&
    (line.productId ?? "") === draft.productId &&
    (line.size ?? "") === draft.size &&
    (line.collectionId ?? "") === (draft.collectionId ?? "")
  );
}

/** Same combo increases quantity on the existing combo line. */
export function sameComboCartLine(line: CartLine, comboId: string): boolean {
  return Boolean(line.comboId) && line.comboId === comboId;
}

export function attributedCollectionId(collectionId: string | undefined): string | undefined {
  const id = collectionId?.trim() ?? "";
  return id || undefined;
}

export function readCartLine(id: string, data: Record<string, unknown>): CartLine | null {
  if (isCartConfigId(id)) return null;
  if (typeof data.id !== "string" || data.id !== id) return null;
  if (typeof data.customerId !== "string" || !data.customerId) return null;
  if (typeof data.quantity !== "number" || !quantityOk(data.quantity)) return null;
  if (typeof data.updatedAt !== "string" || !data.updatedAt) return null;
  const productId = typeof data.productId === "string" && data.productId ? data.productId : undefined;
  const comboId = typeof data.comboId === "string" && data.comboId ? data.comboId : undefined;
  if (Boolean(productId) === Boolean(comboId)) return null;
  const size = typeof data.size === "string" && data.size ? data.size : undefined;
  const collectionId = typeof data.collectionId === "string" && data.collectionId ? data.collectionId : undefined;
  return {
    id,
    customerId: data.customerId,
    ...(productId ? { productId } : { comboId }),
    quantity: data.quantity,
    ...(size ? { size } : {}),
    ...(collectionId ? { collectionId } : {}),
    updatedAt: data.updatedAt,
  };
}

export function cartLineWrite(line: CartLine): Record<string, string | number> {
  const payload: Record<string, string | number> = {
    id: line.id,
    customerId: line.customerId,
    quantity: line.quantity,
    updatedAt: line.updatedAt,
  };
  if (line.productId) payload.productId = line.productId;
  if (line.comboId) payload.comboId = line.comboId;
  if (line.size) payload.size = line.size;
  if (line.collectionId) payload.collectionId = line.collectionId;
  return payload;
}

export function validateAdd(
  draft: AddProductDraft,
  products: Product[],
):
  | { product: Product; size: string; collectionId?: string; error: null }
  | { product?: undefined; size?: undefined; collectionId?: undefined; error: string } {
  const product = products.find((item) => item.id === draft.productId);
  if (!product || !product.available) {
    return { error: "That product is not in the catalogue." };
  }
  if (!quantityOk(draft.quantity)) {
    return { error: "Quantity is a whole number of at least 1." };
  }
  const sizes = productSizes(product);
  if (sizes.length > 0) {
    if (!draft.size) return { error: "Choose a size." };
    if (!sizes.includes(draft.size)) return { error: "Choose a size from the list." };
  } else if (draft.size) {
    return { error: "That product has no size." };
  }
  return {
    product,
    size: sizes.length > 0 ? draft.size : "",
    collectionId: attributedCollectionId(draft.collectionId),
    error: null,
  };
}

export function validateComboAdd(
  draft: AddComboDraft,
  combos: Combo[],
): { combo: Combo; error: null } | { combo?: undefined; error: string } {
  const combo = combos.find((item) => item.id === draft.comboId);
  if (!combo) return { error: "That combo is not in the catalogue." };
  if (!quantityOk(draft.quantity)) {
    return { error: "Quantity is a whole number of at least 1." };
  }
  return { combo, error: null };
}
