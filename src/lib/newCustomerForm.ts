export const idDocumentTypes = [
  { value: "aadhaar", label: "Aadhaar" },
  { value: "pan", label: "PAN" },
  { value: "voter_id", label: "Voter ID" },
  { value: "college_id", label: "College ID" },
] as const;

export type IdDocumentType = (typeof idDocumentTypes)[number]["value"];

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
  products: string;
  startAt: string;
  returnAt: string;
};

export type DetailField =
  | "billingName"
  | "address"
  | "location"
  | "alternatePhone"
  | "email"
  | "products"
  | "startAt"
  | "returnAt";
export type DetailErrors = Partial<Record<DetailField, string>>;

const detailOrder: DetailField[] = [
  "billingName",
  "address",
  "location",
  "alternatePhone",
  "email",
  "products",
  "startAt",
  "returnAt",
];

export type IdUpload = { type: IdDocumentType; file: File };
export type IdFiles = Partial<Record<IdDocumentType, File | null>>;

function acceptedIdFile(file: File): boolean {
  if (file.type.startsWith("image/") || file.type === "application/pdf") return true;
  return /\.(png|jpe?g|webp|gif|pdf|heic|heif)$/i.test(file.name);
}

export function chosenIdDocuments(files: IdFiles): IdUpload[] {
  return idDocumentTypes.flatMap((item) => {
    const file = files[item.value];
    return file ? [{ type: item.value, file }] : [];
  });
}

export function validateDocuments(files: IdFiles): {
  form?: string;
  rows: Partial<Record<IdDocumentType, string>>;
} {
  const chosen = chosenIdDocuments(files);
  const rows: Partial<Record<IdDocumentType, string>> = {};
  if (chosen.length === 0) {
    return { form: "Upload at least one ID document. You can upload all of them.", rows };
  }
  for (const item of chosen) {
    if (!acceptedIdFile(item.file)) rows[item.type] = "Upload a photo or PDF.";
    else if (item.file.size > maxIdBytes) rows[item.type] = "That file is larger than 5 MB.";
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

  if (orderProductLines(values.products).length === 0) {
    errors.products = "Enter at least one product, one per line.";
  }
  const start = localDateTime(values.startAt);
  const end = localDateTime(values.returnAt);
  if (start === null) errors.startAt = "Enter the start date and time.";
  if (end === null) errors.returnAt = "Enter the return date and time.";
  else if (start !== null && end <= start) errors.returnAt = "Return must be after the start.";
  return errors;
}

/** One product per line. A leading dash is dropped. */
export function orderProductLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean);
}

function localDateTime(value: string): number | null {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

function formatWhen(value: string): string {
  const time = localDateTime(value);
  if (time === null) return "";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(time);
}

/** Temporary shop message. Not stored. Headings keep the requested ** markers. */
export function walkInWhatsAppText(input: {
  fullName: string;
  contact: string;
  alternate: string;
  address: string;
  location: LatLng;
  products: string[];
  startAt: string;
  returnAt: string;
}): string {
  return [
    "**Customer Details**",
    `Full Name: ${input.fullName}`,
    `Contact No: ${input.contact}`,
    `Alternate No: ${input.alternate}`,
    `Delivery Address: ${input.address}`,
    `Maps Link: https://www.google.com/maps/search/?api=1&query=${input.location.lat},${input.location.lng}`,
    "",
    "**Order Details**",
    ...input.products.map((item) => `- ${item}`),
    "",
    `**Start Date & time:** ${formatWhen(input.startAt)}`,
    `**Return Date & time:** ${formatWhen(input.returnAt)}`,
    "",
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
