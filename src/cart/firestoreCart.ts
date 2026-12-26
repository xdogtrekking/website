import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase";
import type { BookingHandover } from "@/lib/bookings";
import {
  CART_CONFIG_ID,
  cartCollectionPath,
  cartConfigWrite,
  cartLineWrite,
  cartUpdatedAt,
  mintNanoId,
  quantityOk,
  readCartConfigHandover,
  readCartLine,
  sameCartLine,
  sameComboCartLine,
  type CartLine,
} from "./cart";

function cartLines(customerId: string) {
  return collection(getFirebaseFirestore(), "customers", customerId, "cart");
}

function lineRef(customerId: string, nanoId: string) {
  return doc(getFirebaseFirestore(), "customers", customerId, "cart", nanoId);
}

function configRef(customerId: string) {
  return doc(getFirebaseFirestore(), "customers", customerId, "cart", CART_CONFIG_ID);
}

export function watchCustomerCart(
  customerId: string,
  onCart: (cart: { lines: CartLine[]; handover: BookingHandover | "" }) => void,
  onError: () => void,
): Unsubscribe {
  return onSnapshot(
    cartLines(customerId),
    (snap) => {
      const lines = snap.docs
        .map((row) => readCartLine(row.id, row.data() as Record<string, unknown>))
        .filter((line): line is CartLine => Boolean(line));
      const config = snap.docs.find((row) => row.id === CART_CONFIG_ID);
      onCart({
        lines,
        handover: readCartConfigHandover(config?.data() as Record<string, unknown> | undefined),
      });
    },
    () => onError(),
  );
}

async function matchingLine(
  customerId: string,
  productId: string,
  size: string,
  collectionId: string | undefined,
): Promise<CartLine | null> {
  const clauses = [where("productId", "==", productId)];
  if (size) clauses.push(where("size", "==", size));
  if (collectionId) clauses.push(where("collectionId", "==", collectionId));
  const snap = await getDocs(query(cartLines(customerId), ...clauses));
  const lines = snap.docs
    .map((row) => readCartLine(row.id, row.data() as Record<string, unknown>))
    .filter((line): line is CartLine => Boolean(line));
  return lines.find((line) => sameCartLine(line, { productId, size, collectionId })) ?? null;
}

async function matchingComboLine(customerId: string, comboId: string): Promise<CartLine | null> {
  const snap = await getDocs(query(cartLines(customerId), where("comboId", "==", comboId)));
  const lines = snap.docs
    .map((row) => readCartLine(row.id, row.data() as Record<string, unknown>))
    .filter((line): line is CartLine => Boolean(line));
  return lines.find((line) => sameComboCartLine(line, comboId)) ?? null;
}

export async function addCustomerCartLine(
  customerId: string,
  draft:
    | { productId: string; quantity: number; size: string; collectionId?: string }
    | { comboId: string; quantity: number },
): Promise<void> {
  if ("comboId" in draft) {
    const existing = await matchingComboLine(customerId, draft.comboId);
    if (existing) {
      const quantity = existing.quantity + draft.quantity;
      if (!quantityOk(quantity)) throw new Error("Quantity is a whole number of at least 1.");
      await updateDoc(lineRef(customerId, existing.id), {
        quantity,
        updatedAt: cartUpdatedAt(),
      });
      return;
    }
    const id = mintNanoId();
    const line: CartLine = {
      id,
      customerId,
      comboId: draft.comboId,
      quantity: draft.quantity,
      updatedAt: cartUpdatedAt(),
    };
    await setDoc(lineRef(customerId, id), cartLineWrite(line));
    return;
  }

  const existing = await matchingLine(customerId, draft.productId, draft.size, draft.collectionId);
  if (existing) {
    const quantity = existing.quantity + draft.quantity;
    if (!quantityOk(quantity)) throw new Error("Quantity is a whole number of at least 1.");
    await updateDoc(lineRef(customerId, existing.id), {
      quantity,
      updatedAt: cartUpdatedAt(),
    });
    return;
  }

  const id = mintNanoId();
  const line: CartLine = {
    id,
    customerId,
    productId: draft.productId,
    quantity: draft.quantity,
    updatedAt: cartUpdatedAt(),
    ...(draft.size ? { size: draft.size } : {}),
    ...(draft.collectionId ? { collectionId: draft.collectionId } : {}),
  };
  await setDoc(lineRef(customerId, id), cartLineWrite(line));
}

export async function setCustomerCartQuantity(customerId: string, lineId: string, quantity: number): Promise<void> {
  if (!quantityOk(quantity)) return;
  await updateDoc(lineRef(customerId, lineId), {
    quantity,
    updatedAt: cartUpdatedAt(),
  });
}

export async function removeCustomerCartLine(customerId: string, lineId: string): Promise<void> {
  await deleteDoc(lineRef(customerId, lineId));
}

/** Deletes cart lines after a successful Request Booking. Leaves cart/config dates in place. */
export async function clearCustomerCartLines(customerId: string): Promise<void> {
  const snap = await getDocs(cartLines(customerId));
  await Promise.all(
    snap.docs
      .filter((row) => row.id !== CART_CONFIG_ID)
      .map((row) => deleteDoc(lineRef(customerId, row.id))),
  );
}

/** Writes rental dates and handover to customers/{customerId}/cart/config. Does not touch cart lines. */
export async function writeCustomerCartConfig(
  customerId: string,
  dates: {
    deliveryDate: string;
    pickupDate: string;
    deliveryTime: string;
    pickupTime: string;
    handover: string;
    days: number | null;
  },
): Promise<void> {
  const payload = cartConfigWrite({
    customerId,
    deliveryDate: dates.deliveryDate,
    pickupDate: dates.pickupDate,
    deliveryTime: dates.deliveryTime,
    pickupTime: dates.pickupTime,
    handover: dates.handover,
    days: dates.days,
    updatedAt: cartUpdatedAt(),
  });
  if (!payload) return;
  await setDoc(configRef(customerId), payload);
}

export { cartCollectionPath };
