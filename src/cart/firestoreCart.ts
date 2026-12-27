import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase";
import type { BookingHandover, BookingOffer } from "@/lib/bookings";
import {
  CART_CONFIG_ID,
  cartCollectionPath,
  cartConfigWrite,
  cartLineWrite,
  cartOfferConfigWrite,
  cartOfferMismatch,
  cartUpdatedAt,
  mintNanoId,
  quantityOk,
  readCartConfigHandover,
  readCartConfigOffer,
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
  onCart: (cart: { lines: CartLine[]; handover: BookingHandover | ""; offer: BookingOffer | "" }) => void,
  onError: () => void,
): Unsubscribe {
  return onSnapshot(
    cartLines(customerId),
    (snap) => {
      const lines = snap.docs
        .map((row) => readCartLine(row.id, row.data() as Record<string, unknown>))
        .filter((line): line is CartLine => Boolean(line));
      const config = snap.docs.find((row) => row.id === CART_CONFIG_ID);
      const configData = config?.data() as Record<string, unknown> | undefined;
      onCart({
        lines,
        handover: readCartConfigHandover(configData),
        offer: readCartConfigOffer(configData),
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

async function readStoredOffer(customerId: string): Promise<BookingOffer | ""> {
  const snap = await getDoc(configRef(customerId));
  return snap.exists() ? readCartConfigOffer(snap.data() as Record<string, unknown>) : "";
}

async function cartHasLines(customerId: string): Promise<boolean> {
  const snap = await getDocs(cartLines(customerId));
  return snap.docs.some((row) => row.id !== CART_CONFIG_ID);
}

/** Refuses a mixed add. An empty cart may replace a stale config offer. */
export async function assertCartOffer(customerId: string, offer: BookingOffer): Promise<void> {
  const stored = await readStoredOffer(customerId);
  if (!(await cartHasLines(customerId))) return;
  const mismatch = cartOfferMismatch(stored, offer);
  if (mismatch) throw new Error(mismatch);
}

/** Writes offer after the line exists. An empty cart replaces config with the new offer only. */
export async function writeCartOffer(customerId: string, offer: BookingOffer, cartWasEmpty: boolean): Promise<void> {
  if (cartWasEmpty) {
    await setDoc(configRef(customerId), cartOfferConfigWrite(customerId, offer, cartUpdatedAt()));
    return;
  }
  const stored = await readStoredOffer(customerId);
  if (stored === offer) return;
  const mismatch = cartOfferMismatch(stored, offer);
  if (mismatch) throw new Error(mismatch);
  const snap = await getDoc(configRef(customerId));
  if (!snap.exists()) {
    await setDoc(configRef(customerId), cartOfferConfigWrite(customerId, offer, cartUpdatedAt()));
    return;
  }
  await setDoc(configRef(customerId), { ...snap.data(), offer, updatedAt: cartUpdatedAt() });
}

export async function addCustomerCartLine(
  customerId: string,
  draft:
    | { productId: string; quantity: number; size: string; collectionId?: string }
    | { comboId: string; quantity: number },
  offer: BookingOffer,
): Promise<void> {
  await assertCartOffer(customerId, offer);
  const cartWasEmpty = !(await cartHasLines(customerId));
  if ("comboId" in draft) {
    const existing = await matchingComboLine(customerId, draft.comboId);
    if (existing) {
      const quantity = existing.quantity + draft.quantity;
      if (!quantityOk(quantity)) throw new Error("Quantity is a whole number of at least 1.");
      await updateDoc(lineRef(customerId, existing.id), {
        quantity,
        updatedAt: cartUpdatedAt(),
      });
      await writeCartOffer(customerId, offer, false);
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
    await writeCartOffer(customerId, offer, cartWasEmpty);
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
    await writeCartOffer(customerId, offer, false);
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
  await writeCartOffer(customerId, offer, cartWasEmpty);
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
  const snap = await getDocs(cartLines(customerId));
  const linesLeft = snap.docs.some((row) => row.id !== CART_CONFIG_ID);
  if (!linesLeft && snap.docs.some((row) => row.id === CART_CONFIG_ID)) {
    await deleteDoc(configRef(customerId));
  }
}

/** Deletes every cart line and cart/config after a requested inquiry. */
export async function clearCustomerCart(customerId: string): Promise<void> {
  const snap = await getDocs(cartLines(customerId));
  await Promise.all(snap.docs.map((row) => deleteDoc(lineRef(customerId, row.id))));
}

/** Writes rental dates and handover to customers/{customerId}/cart/config. Does not touch cart lines. */
export async function writeCustomerCartConfig(
  customerId: string,
  dates: {
    offer: string;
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
    offer: dates.offer,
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
