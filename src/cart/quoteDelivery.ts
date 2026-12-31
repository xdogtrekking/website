import { httpsCallable } from "firebase/functions";
import { getFirebaseFunctions } from "@/lib/firebase";

/** Docs `quote-delivery/quote.js` RATE_RS_PER_KM. Website sends this; it does not invent a rate. */
export const RATE_RS_PER_KM = 15;

/** Docs store pin (`!3d` / `!4d` from the contracted Maps short URL). */
export const STORE_ORIGIN = { lat: 12.8978844, lng: 77.6348662 } as const;

export type QuoteCoords = { lat: number; lng: number };

export type DeliveryQuote = {
  km: number;
  rate: number;
  delivery: number;
  pickup: number;
};

function money(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

export function legsFromKmRate(km: number, rate: number, offer: "buy" | "rent"): DeliveryQuote {
  const delivery = km * rate;
  return { km, rate, delivery, pickup: offer === "buy" ? 0 : delivery };
}

function quoteFromCallable(data: unknown, offer: "buy" | "rent"): DeliveryQuote | null {
  if (!data || typeof data !== "object") return null;
  const row = data as Record<string, unknown>;
  const km = money(row.km);
  const rate = money(row.rate) ?? RATE_RS_PER_KM;
  if (km == null) return null;
  return legsFromKmRate(km, rate, offer);
}

/** Maps driving quote from callable `quoteDelivery`. The website does not call Maps. */
export async function fetchDeliveryQuote(input: {
  dest: QuoteCoords;
  offer: "buy" | "rent";
}): Promise<DeliveryQuote> {
  const call = httpsCallable(getFirebaseFunctions(), "quoteDelivery");
  const result = await call({
    rate: RATE_RS_PER_KM,
    source: { lat: STORE_ORIGIN.lat, lng: STORE_ORIGIN.lng },
    dest: { lat: input.dest.lat, lng: input.dest.lng },
    handover: "home_delivery",
    offer: input.offer,
  });
  const quote = quoteFromCallable(result.data, input.offer);
  if (!quote) throw new Error("Delivery distance could not be quoted.");
  return quote;
}
