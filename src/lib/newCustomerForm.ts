import { formatClock12 } from "@/lib/clock";

export const idDocumentTypes = [
  { value: "aadhaar", label: "Aadhaar" },
  { value: "dl", label: "DL" },
  { value: "voter_id", label: "Voter ID" },
  { value: "college_id", label: "College ID" },
] as const;

export type IdDocumentType = (typeof idDocumentTypes)[number]["value"];

/** Aadhaar, DL, voter ID, or college ID. PAN is not a current type. */
export function isListedIdType(type: string): type is IdDocumentType {
  return idDocumentTypes.some((item) => item.value === type);
}

/** A current ID type with a stored file. PAN and an empty file do not count. */
export function listedIdType(item: unknown): IdDocumentType | null {
  if (!item || typeof item !== "object" || !("type" in item) || !("file" in item)) return null;
  const type = (item as { type: unknown }).type;
  const file = (item as { file: unknown }).file;
  if (typeof type !== "string" || !isListedIdType(type)) return null;
  if (typeof file !== "string" || !file.trim()) return null;
  return type;
}

export const maxIdBytes = 5 * 1024 * 1024;
export const otpLength = 6;

export type LatLng = { lat: number; lng: number };

/** Keep a 10-digit national number. Drops a leading 91 or 0 when it was pasted with the country code. */
export function nationalNumber(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length > 10) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length > 10) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function displayPhone(national: string): string {
  if (national.length !== 10) return `+91 ${national}`.trim();
  return `+91 ${national.slice(0, 5)} ${national.slice(5)}`;
}

/** 10 national digits from a Firebase phone user, or empty when it is not a verified +91 number. */
export function sessionNationalPhone(e164: string | null | undefined): string {
  if (!e164?.startsWith("+91")) return "";
  const national = e164.slice(3);
  return /^\d{10}$/.test(national) ? national : "";
}

export function phoneError(national: string): string | null {
  if (!/^\d{10}$/.test(national)) return "Enter the 10-digit mobile number.";
  return null;
}

export function otpError(code: string): string | null {
  if (!new RegExp(`^\\d{${otpLength}}$`).test(code)) return `Enter the ${otpLength}-digit code.`;
  return null;
}

export type DetailValues = {
  billingName: string;
  address: string;
  location: LatLng | null;
  alternatePhone: string;
  email: string;
  primaryPhone: string;
};

export type DetailField = "billingName" | "address" | "location" | "alternatePhone" | "email";
export type DetailErrors = Partial<Record<DetailField, string>>;

const detailOrder: DetailField[] = ["billingName", "address", "location", "alternatePhone", "email"];

export type IdUpload = { type: IdDocumentType; file: File };
export type IdFiles = Partial<Record<IdDocumentType, File | null>>;

function acceptedIdFile(file: File): boolean {
  if (file.type.startsWith("image/") || file.type === "application/pdf") return true;
  return /\.(png|jpe?g|webp|gif|pdf|heic|heif)$/i.test(file.name);
}

/** Required profile photo after square crop. Images only, same 5 MB cap as an ID file. */
export function profilePhotoError(file: File | null | undefined): string | null {
  if (!file) return "Add a profile photo.";
  if (!file.type.startsWith("image/")) return "Upload a photo.";
  if (file.size > maxIdBytes) return "That photo is too large.";
  return null;
}

export function chosenIdDocuments(files: IdFiles): IdUpload[] {
  return idDocumentTypes.flatMap((item) => {
    const file = files[item.value];
    return file ? [{ type: item.value, file }] : [];
  });
}

export type ProfileDraft = {
  billingName: string;
  address: string;
  location: LatLng | null;
  alternatePhone: string;
  email: string;
  photoFile: File | null;
  files: IdFiles;
};

export type SavedProfileDraft = {
  billingName: string;
  address: string;
  location: LatLng | null;
  alternatePhone: string;
  email: string;
};

const blankProfile: SavedProfileDraft = {
  billingName: "",
  address: "",
  location: null,
  alternatePhone: "",
  email: "",
};

function samePin(left: LatLng | null, right: LatLng | null): boolean {
  if (left === right) return true;
  if (!left || !right) return false;
  return left.lat === right.lat && left.lng === right.lng;
}

/** True when the profile form differs from the saved customer, or from a blank form when none is saved. */
export function profileDraftChanged(draft: ProfileDraft, saved: SavedProfileDraft | null): boolean {
  const baseline = saved ?? blankProfile;
  if (draft.billingName !== baseline.billingName) return true;
  if (draft.address !== baseline.address) return true;
  if (!samePin(draft.location, baseline.location)) return true;
  if (draft.alternatePhone !== baseline.alternatePhone) return true;
  if (draft.email !== baseline.email) return true;
  if (draft.photoFile) return true;
  return chosenIdDocuments(draft.files).length > 0;
}

export function validateDocuments(files: IdFiles): {
  form?: string;
  rows: Partial<Record<IdDocumentType, string>>;
} {
  const chosen = chosenIdDocuments(files);
  const rows: Partial<Record<IdDocumentType, string>> = {};
  if (chosen.length === 0) {
    return { form: "Upload at least one KYC document. You can upload all of them.", rows };
  }
  for (const item of chosen) {
    if (!acceptedIdFile(item.file)) rows[item.type] = "Use a photo or a PDF.";
    else if (item.file.size > maxIdBytes) rows[item.type] = "That file is too large.";
  }
  return { rows };
}

/** Extra IDs on an existing profile. Empty is fine. A type already stored is left as it is. */
export function validateAdditionalDocuments(
  files: IdFiles,
  stored: readonly IdDocumentType[],
): {
  form?: string;
  rows: Partial<Record<IdDocumentType, string>>;
} {
  const rows: Partial<Record<IdDocumentType, string>> = {};
  const adding = chosenIdDocuments(files).filter((item) => !stored.includes(item.type));
  for (const item of adding) {
    if (!acceptedIdFile(item.file)) rows[item.type] = "Use a photo or a PDF.";
    else if (item.file.size > maxIdBytes) rows[item.type] = "That file is too large.";
  }
  if (stored.length + adding.length > idDocumentTypes.length) {
    return { form: "Add each KYC document once.", rows };
  }
  return { rows };
}

/** Lowercased and trimmed. Uniqueness is case-insensitive. */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function optionalEmailError(value: string): string | null {
  const email = normalizeEmail(value);
  if (!email) return null;
  if (email.length > 319 || !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)) {
    return "Enter a valid email, or leave it blank.";
  }
  return null;
}

/** First letter of each word upper, the rest lower, so stored names share one alphabetical order. */
export function capitaliseName(value: string): string {
  return value.replace(/(\p{L})(\p{L}*)/gu, (_, first: string, rest: string) => {
    return first.toLocaleUpperCase("en-IN") + rest.toLocaleLowerCase("en-IN");
  });
}

export function validateDetails(values: DetailValues): DetailErrors {
  const errors: DetailErrors = {};
  if (!values.billingName.trim()) errors.billingName = "Enter the full name.";
  if (!values.address.trim()) errors.address = "Enter the delivery address.";
  if (!values.location) errors.location = "Pin the location on the map.";

  const alternate = nationalNumber(values.alternatePhone);
  if (!/^\d{10}$/.test(alternate)) {
    errors.alternatePhone = "Enter the 10-digit alternate number.";
  } else if (alternate === values.primaryPhone) {
    errors.alternatePhone = "Use a different number from the mobile above.";
  }

  const emailError = optionalEmailError(values.email);
  if (emailError) errors.email = emailError;
  return errors;
}

/** Positive whole days for the temporary enquiry form. Empty or invalid → null. */
export function parseTotalDays(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const days = Number(trimmed);
  return days >= 1 ? days : null;
}

/** `datetime-local` value from a Date in the browser's local zone. */
export function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * End = start + totalDays × 24h (same clock time). Empty when start or days are missing.
 * Temporary enquiry helper — not stored.
 */
export function endDateTimeFromStart(startLocal: string, totalDays: number | null): string {
  if (!startLocal || totalDays == null) return "";
  const start = new Date(startLocal);
  if (Number.isNaN(start.getTime())) return "";
  return toDatetimeLocalValue(new Date(start.getTime() + totalDays * 24 * 60 * 60 * 1000));
}

/** Readable local stamp for the WhatsApp enquiry message. */
export function formatEnquiryDateTime(localValue: string): string {
  if (!localValue) return "";
  const date = new Date(localValue);
  if (Number.isNaN(date.getTime())) return localValue;
  const day = date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = formatClock12(date.getHours(), date.getMinutes());
  return time ? `${day}, ${time}` : day;
}

const orderDetailsPlaceholder = ["- product 1", "- product 2", "- ..."].join("\n");

/** UI-only enquiry handover. Not stored. */
export type EnquiryHandover = "home_delivery" | "store_pickup";

export function handoverLabel(value: EnquiryHandover): "Home delivery" | "Store Pickup" {
  return value === "home_delivery" ? "Home delivery" : "Store Pickup";
}

/** Temporary shop message. Not stored. Enquiry fields fill order lines and dates when set. A single * is WhatsApp bold. */
export function walkInWhatsAppText(input: {
  customerId: string;
  fullName: string;
  contact: string;
  alternate: string;
  address: string;
  location: LatLng | null;
  orderDetails?: string;
  handover: EnquiryHandover;
  totalDays?: string;
  startDateTime?: string;
  endDateTime?: string;
}): string {
  const maps = input.location
    ? `https://www.google.com/maps/search/?api=1&query=${input.location.lat},${input.location.lng}`
    : "";
  const orderBlock = input.orderDetails?.trim() || orderDetailsPlaceholder;
  const days = input.totalDays?.trim() ?? "";
  const start = formatEnquiryDateTime(input.startDateTime ?? "");
  const end = formatEnquiryDateTime(input.endDateTime ?? "");
  return [
    "*Customer Details*",
    `Customer ID: ${input.customerId}`,
    `Full Name: ${input.fullName}`,
    `Contact No: ${input.contact}`,
    `Alternate No: ${input.alternate}`,
    `Delivery Address: ${input.address}`,
    `Maps Link: ${maps}`,
    "",
    "*Order Details*",
    orderBlock,
    `*Handover:* ${handoverLabel(input.handover)}`,
    "",
    `*Total Days:* ${days}`,
    `*Start Date & time:* ${start}`,
    `*End Date & time:* ${end}`,
    "",
    "Once submitted, we will prepare invoice and send to you.",
    "thanks!",
  ].join("\n");
}

export function walkInWhatsAppUrl(e164: string, text: string): string {
  return `https://wa.me/${e164}?text=${encodeURIComponent(text)}`;
}

export function firstDetailError(errors: DetailErrors): DetailField | null {
  return detailOrder.find((field) => errors[field]) ?? null;
}

export function detailFocusId(field: DetailField): string {
  if (field === "location") return "place";
  return field;
}
