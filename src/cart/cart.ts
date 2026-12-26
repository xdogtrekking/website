import type { Combo, Product } from "@/config/catalog";
import type { BookingHandover } from "@/lib/bookings";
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
};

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
  deliveryDate: string;
  pickupDate: string;
  handover: BookingHandover;
  updatedAt: string;
  days?: number;
};

export function isCartHandover(value: unknown): value is BookingHandover {
  return value === "home_delivery" || value === "store_pickup";
}

/** Cart page days are YYYY-MM-DD. Config stores the same ISO-8601 stamp as booking dates, with the IST clock. */
export function cartDayTimestamp(day: string, time: string): string {
  return cartDateTimeTimestamp(day, time);
}

/** Config stores customerId, the two ISO datetimes, handover, updatedAt, and days when the cart already has them. */
export function cartConfigWrite(input: {
  customerId: string;
  deliveryDate: string;
  pickupDate: string;
  deliveryTime: string;
  pickupTime: string;
  handover: string;
  days: number | null;
  updatedAt: string;
}): CartConfigWrite | null {
  const deliveryDate = cartDayTimestamp(input.deliveryDate, input.deliveryTime);
  const pickupDate = cartDayTimestamp(input.pickupDate, input.pickupTime);
  if (!deliveryDate || !pickupDate || !isCartHandover(input.handover)) return null;
  const payload: CartConfigWrite = {
    customerId: input.customerId,
    deliveryDate,
    pickupDate,
    handover: input.handover,
    updatedAt: input.updatedAt,
  };
  if (input.days != null) payload.days = input.days;
  return payload;
}

/** Reads handover from cart/config. Missing or unknown values stay empty. */
export function readCartConfigHandover(data: Record<string, unknown> | undefined): BookingHandover | "" {
  return data && isCartHandover(data.handover) ? data.handover : "";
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
