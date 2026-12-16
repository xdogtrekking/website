/** Draft of the server customer record. ID-seen is staff-only and is not stored here. */

export const customerStorageKey = "xdog.customer.v1";
export const customerChangeEvent = "xdog-customer-change";

export type NewCustomerDraft = {
  name: string;
  phone: string;
  email: string;
  savedAt: string;
};

export type NewCustomerInput = {
  name: string;
  phone: string;
  email: string;
};

export type NewCustomerErrors = Partial<Record<keyof NewCustomerInput, string>>;

const fieldOrder: (keyof NewCustomerInput)[] = ["phone", "name", "email"];

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function formatPhone(phone: string): string {
  return phone.replace(/(\d{5})(\d{5})/, "$1 $2");
}

export function validateNewCustomer(input: NewCustomerInput): NewCustomerErrors {
  const errors: NewCustomerErrors = {};
  const phone = normalizePhone(input.phone);
  const name = input.name.trim();
  const email = input.email.trim();

  if (!/^[6-9]\d{9}$/.test(phone)) {
    errors.phone = "Enter a 10-digit mobile number.";
  }
  if (name.length < 2) {
    errors.name = "Enter your name.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter an email address.";
  }
  return errors;
}

export function firstErrorField(errors: NewCustomerErrors): keyof NewCustomerInput | null {
  return fieldOrder.find((field) => errors[field]) ?? null;
}

export function readNewCustomer(raw: string | null): NewCustomerDraft | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<NewCustomerDraft>;
    if (!data || typeof data.name !== "string" || typeof data.phone !== "string" || typeof data.email !== "string") {
      return null;
    }
    if (typeof data.savedAt !== "string") return null;
    const input: NewCustomerInput = { name: data.name, phone: data.phone, email: data.email };
    const errors = validateNewCustomer(input);
    if (Object.keys(errors).length > 0) return null;
    return {
      name: data.name.trim(),
      phone: normalizePhone(data.phone),
      email: data.email.trim(),
      savedAt: data.savedAt,
    };
  } catch {
    return null;
  }
}

export function saveNewCustomer(input: NewCustomerInput): NewCustomerDraft {
  const draft: NewCustomerDraft = {
    name: input.name.trim(),
    phone: normalizePhone(input.phone),
    email: input.email.trim(),
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem(customerStorageKey, JSON.stringify(draft));
  window.dispatchEvent(new Event(customerChangeEvent));
  return draft;
}
