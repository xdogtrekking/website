import type { Product } from "@/config/catalog";

export const CART_STORAGE_KEY = "xdog.cart";
export const MAX_QUANTITY = 20;

export type CartLine = {
  lineId: string;
  productId: string;
  quantity: number;
  size?: string;
  start?: string;
  end?: string;
};

export type AddDraft = {
  productId: string;
  quantity: number;
  size: string;
  start: string;
  end: string;
};

type StoredCart = { v: 1; lines: CartLine[] };

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function quantityOk(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= MAX_QUANTITY;
}

function lineOk(line: CartLine, products: Product[]): boolean {
  const product = products.find((item) => item.id === line.productId);
  if (!product || !product.available) return false;
  if (!line.lineId || !quantityOk(line.quantity)) return false;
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

function sameRental(line: CartLine, draft: AddDraft): boolean {
  return (
    line.productId === draft.productId &&
    (line.size ?? "") === draft.size &&
    line.start === draft.start &&
    line.end === draft.end
  );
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
    return { lines, error: `Quantity stays between 1 and ${MAX_QUANTITY}.` };
  }

  if (product.mode === "buy") {
    const existing = lines.find((line) => line.productId === product.id && line.size === undefined);
    if (existing) {
      const quantity = existing.quantity + draft.quantity;
      if (!quantityOk(quantity)) {
        return { lines, error: `Quantity stays between 1 and ${MAX_QUANTITY}.` };
      }
      return {
        lines: lines.map((line) => (line.lineId === existing.lineId ? { ...line, quantity } : line)),
        error: null,
      };
    }
    return {
      lines: [...lines, { lineId, productId: product.id, quantity: draft.quantity }],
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

  const existing = lines.find((line) => sameRental(line, draft));
  if (existing) {
    const quantity = existing.quantity + draft.quantity;
    if (!quantityOk(quantity)) {
      return { lines, error: `Quantity stays between 1 and ${MAX_QUANTITY}.` };
    }
    return {
      lines: lines.map((line) => (line.lineId === existing.lineId ? { ...line, quantity } : line)),
      error: null,
    };
  }

  return {
    lines: [
      ...lines,
      {
        lineId,
        productId: product.id,
        quantity: draft.quantity,
        ...(draft.size ? { size: draft.size } : {}),
        start: draft.start,
        end: draft.end,
      },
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
