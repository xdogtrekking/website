import type { Product } from "@/config/catalog";

export type CartLine = {
  lineId: string;
  productId: string;
  quantity: number;
  size?: string;
  collectionId?: string;
  start?: string;
  end?: string;
};

export type AddDraft = {
  productId: string;
  quantity: number;
  size: string;
  collectionId?: string;
  start: string;
  end: string;
};

/**
 * Decided cart path: customers/{customerId}/cart.
 * The line document id is still open, and rules do not allow this path yet.
 * Do not write cart lines onto the customer document.
 */
export function cartCollectionPath(customerId: string): string {
  return `customers/${customerId}/cart`;
}

/** Browser key for one signed-in customer while the line document id stays open. */
export function cartStorageKey(customerKey: string): string {
  return `xdog.cart.customer.${customerKey}`;
}

type StoredCart = { v: 1; lines: CartLine[] };

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** Whole number of at least 1. No cart maximum; inventory and product caps decide later. */
function quantityOk(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1;
}

function lineOk(line: CartLine, products: Product[]): boolean {
  const product = products.find((item) => item.id === line.productId);
  if (!product || !product.available) return false;
  if (!line.lineId || !quantityOk(line.quantity)) return false;
  if (line.collectionId !== undefined && !line.collectionId.trim()) return false;
  if (product.mode === "buy") {
    return line.size === undefined && line.start === undefined && line.end === undefined;
  }
  const sizes = product.sizes?.filter((value) => value.trim().length > 0) ?? [];
  if (sizes.length > 0) {
    if (!line.size || !sizes.includes(line.size)) return false;
  } else if (line.size !== undefined) {
    return false;
  }
  if (!line.start || !line.end || !isIsoDate(line.start) || !isIsoDate(line.end)) return false;
  return line.end >= line.start;
}

export function readCart(raw: string | null, products: Product[]): CartLine[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as StoredCart;
    if (parsed?.v !== 1 || !Array.isArray(parsed.lines)) return [];
    return parsed.lines.filter((line) => lineOk(line, products));
  } catch {
    return [];
  }
}

export function serializeCart(lines: CartLine[]): string {
  const stored: StoredCart = { v: 1, lines };
  return JSON.stringify(stored);
}

export function itemCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/** Same product, size, and collection increase quantity on the existing line. */
function sameCartLine(line: CartLine, draft: AddDraft): boolean {
  return (
    line.productId === draft.productId &&
    (line.size ?? "") === draft.size &&
    (line.collectionId ?? "") === (draft.collectionId ?? "")
  );
}

function withCollection(line: CartLine, collectionId: string | undefined): CartLine {
  const id = collectionId?.trim() ?? "";
  return id ? { ...line, collectionId: id } : line;
}

export function addLine(
  lines: CartLine[],
  draft: AddDraft,
  products: Product[],
  lineId: string,
): { lines: CartLine[]; error: string | null } {
  const product = products.find((item) => item.id === draft.productId);
  if (!product || !product.available) {
    return { lines, error: "That product is not in the catalogue." };
  }
  if (!quantityOk(draft.quantity)) {
    return { lines, error: "Quantity is a whole number of at least 1." };
  }

  if (product.mode === "buy") {
    const existing = lines.find((line) => sameCartLine(line, { ...draft, size: "" }));
    if (existing) {
      const quantity = existing.quantity + draft.quantity;
      if (!quantityOk(quantity)) {
        return { lines, error: "Quantity is a whole number of at least 1." };
      }
      return {
        lines: lines.map((line) => (line.lineId === existing.lineId ? { ...line, quantity } : line)),
        error: null,
      };
    }
    return {
      lines: [
        ...lines,
        withCollection({ lineId, productId: product.id, quantity: draft.quantity }, draft.collectionId),
      ],
      error: null,
    };
  }

  const sizes = product.sizes?.filter((value) => value.trim().length > 0) ?? [];
  if (sizes.length > 0) {
    if (!draft.size) return { lines, error: "Choose a size." };
    if (!sizes.includes(draft.size)) return { lines, error: "Choose a size from the list." };
  } else if (draft.size) {
    return { lines, error: "That product has no size." };
  }
  if (!draft.start || !draft.end) return { lines, error: "Choose a start date and an end date." };
  if (!isIsoDate(draft.start) || !isIsoDate(draft.end) || draft.end < draft.start) {
    return { lines, error: "The end date is on or after the start date." };
  }

  const existing = lines.find((line) => sameCartLine(line, draft));
  if (existing) {
    const quantity = existing.quantity + draft.quantity;
    if (!quantityOk(quantity)) {
      return { lines, error: "Quantity is a whole number of at least 1." };
    }
    return {
      lines: lines.map((line) => (line.lineId === existing.lineId ? { ...line, quantity } : line)),
      error: null,
    };
  }

  return {
    lines: [
      ...lines,
      withCollection(
        {
          lineId,
          productId: product.id,
          quantity: draft.quantity,
          ...(draft.size ? { size: draft.size } : {}),
          start: draft.start,
          end: draft.end,
        },
        draft.collectionId,
      ),
    ],
    error: null,
  };
}

export function setLineQuantity(lines: CartLine[], lineId: string, quantity: number): CartLine[] {
  if (!quantityOk(quantity)) return lines;
  return lines.map((line) => (line.lineId === lineId ? { ...line, quantity } : line));
}

export function removeLine(lines: CartLine[], lineId: string): CartLine[] {
  return lines.filter((line) => line.lineId !== lineId);
}
