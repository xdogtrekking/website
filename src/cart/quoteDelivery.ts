import { httpsCallable } from "firebase/functions";
import { getFirebaseFunctions } from "@/lib/firebase";

export type DeliveryQuote = {
  km: number;
  delivery: number;
  pickup: number;
};

function money(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function quoteFromCallable(data: unknown): DeliveryQuote | null {
  if (!data || typeof data !== "object") return null;
  const row = data as Record<string, unknown>;
  const km = money(row.km);
  const delivery = money(row.delivery);
  const pickup = money(row.pickup);
  if (km == null || delivery == null || pickup == null) return null;
  return { km, delivery, pickup };
}

/** Maps driving quote from callable `quoteDelivery`. The website does not call Maps. */
export async function fetchDeliveryQuote(): Promise<DeliveryQuote> {
  const call = httpsCallable(getFirebaseFunctions(), "quoteDelivery");
  const result = await call({});
  const quote = quoteFromCallable(result.data);
  if (!quote) throw new Error("Delivery distance could not be quoted.");
  return quote;
}

