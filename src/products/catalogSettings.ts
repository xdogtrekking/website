import { fetchFirestoreDocument } from "@/lib/firestoreRest";
import { defaultDaysFrom } from "./dayPrices";

/**
 * Global rental day options. Public rules may deny this read.
 * A denied or missing document returns null so the cart can price from stored day rows.
 */
export async function fetchDefaultDays(): Promise<number[] | null> {
  try {
    const data = await fetchFirestoreDocument("catalogSettings/global");
    if (!data) return null;
    return defaultDaysFrom(data.defaultDays);
  } catch {
    return null;
  }
}
