import { idDocumentTypes, nationalNumber } from "@/lib/newCustomerForm";

const idTypes = new Set<string>(idDocumentTypes.map((item) => item.value));

export type ProfileCompletion = {
  done: number;
  total: number;
  missing: string[];
  complete: boolean;
};

function hasPin(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const point = value as { latitude?: unknown; longitude?: unknown };
  return (
    typeof point.latitude === "number" &&
    typeof point.longitude === "number" &&
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude)
  );
}

function hasId(data: Record<string, unknown>): boolean {
  const raw = Array.isArray(data.idDocuments) ? data.idDocuments : data.idDocument ? [data.idDocument] : [];
  return raw.some((item) => {
    if (!item || typeof item !== "object" || !("type" in item)) return false;
    const type = (item as { type: unknown }).type;
    return typeof type === "string" && idTypes.has(type);
  });
}

const steps: { label: string; met: (data: Record<string, unknown>) => boolean }[] = [
  {
    label: "Photo",
    met: (data) => typeof data.photo === "string" && data.photo.startsWith("https://"),
  },
  { label: "Full name", met: (data) => typeof data.billingName === "string" && data.billingName.trim().length > 0 },
  {
    label: "Delivery address",
    met: (data) => typeof data.address === "string" && data.address.trim().length > 0,
  },
  { label: "Map pin", met: (data) => hasPin(data.location) },
  { label: "ID document", met: (data) => hasId(data) },
  {
    label: "Alternate phone",
    met: (data) => {
      const alternate = nationalNumber(typeof data.alternatePhone === "string" ? data.alternatePhone : "");
      const phone = nationalNumber(typeof data.phone === "string" ? data.phone : "");
      return /^\d{10}$/.test(alternate) && alternate !== phone;
    },
  },
];

/** Required profile details (including photo). Email stays optional and does not count. */
export function profileCompletion(data: Record<string, unknown> | null): ProfileCompletion {
  const record = data ?? {};
  const missing = steps.filter((step) => !step.met(record)).map((step) => step.label);
  const total = steps.length;
  const done = total - missing.length;
  return { done, total, missing, complete: missing.length === 0 };
}

export function profileStatusText(completion: ProfileCompletion): string {
  if (completion.complete) return "Profile complete.";
  return `${completion.done} of ${completion.total} details saved. Still needed: ${completion.missing.join(", ")}.`;
}
