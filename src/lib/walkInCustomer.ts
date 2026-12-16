import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
  type User,
} from "firebase/auth";
import { collection, deleteDoc, doc, GeoPoint, getDoc, getDocs, query, setDoc, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { normalizeEmail, optionalEmailError, type IdDocumentType, type LatLng } from "@/lib/newCustomerForm";
import {
  getFirebaseAuth,
  getFirebaseFirestore,
  getFirebaseFunctions,
  getFirebaseStorage,
} from "@/lib/firebase";

/**
 * Walk-in signup via Firebase Auth phone OTP + one Firestore create on submit.
 *
 * Document id is letters and digits, also stored as `id`. `authUid` is the
 * phone-login uid. reserveCustomerId issues the id (8 letters or digits) and
 * puts customerId, phone, and the optional email on the auth token before the
 * upload. Rules allow any length of that
 * alphabet. Ids already issued stay valid. ID files stay at
 * `customers/{id}/id-document/{type}/…`, using that same customer id. One file
 * per type, from one document up to all four.
 */

export class CustomerServiceError extends Error {
  readonly field?: "email" | "alternatePhone";
  readonly customerId?: string;

  constructor(message: string, field?: "email" | "alternatePhone", customerId?: string) {
    super(message);
    this.name = "CustomerServiceError";
    this.field = field;
    this.customerId = customerId;
  }
}

export type WalkInCustomer = {
  phone: string;
  billingName: string;
  address: string;
  location: LatLng;
  idDocuments: { type: IdDocumentType; file: File }[];
  alternatePhone: string;
  email?: string;
};

const RECAPTCHA_ELEMENT_ID = "recaptcha-container";

let confirmation: ConfirmationResult | null = null;
let recaptcha: RecaptchaVerifier | null = null;

function mapAuthError(error: unknown, fallback: string): CustomerServiceError {
  const code =
    error && typeof error === "object" && "code" in error && typeof (error as { code: unknown }).code === "string"
      ? (error as { code: string }).code
      : "";

  switch (code) {
    case "auth/invalid-verification-code":
    case "auth/code-expired":
      return new CustomerServiceError("That code is invalid or has expired. Request a new one.");
    case "auth/too-many-requests":
      return new CustomerServiceError("Too many attempts. Wait a bit, then try again.");
    case "auth/network-request-failed":
      return new CustomerServiceError("Network error. Check your connection and try again.");
    case "auth/invalid-phone-number":
      return new CustomerServiceError("That mobile number is not valid.");
    case "auth/missing-phone-number":
      return new CustomerServiceError("Enter the 10-digit mobile number.");
    case "auth/captcha-check-failed":
      return new CustomerServiceError("Security check failed. Refresh the page and try again.");
    case "auth/quota-exceeded":
      return new CustomerServiceError("SMS quota exceeded. Try again later.");
    default:
      return new CustomerServiceError(fallback);
  }
}

function ensureRecaptchaContainer(): HTMLElement {
  let el = document.getElementById(RECAPTCHA_ELEMENT_ID);
  if (!el) {
    el = document.createElement("div");
    el.id = RECAPTCHA_ELEMENT_ID;
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
  }
  return el;
}

async function resetRecaptcha(): Promise<void> {
  if (recaptcha) {
    try {
      recaptcha.clear();
    } catch {
      /* already cleared */
    }
    recaptcha = null;
  }
  const el = ensureRecaptchaContainer();
  el.replaceChildren();
}

async function getInvisibleRecaptcha(): Promise<RecaptchaVerifier> {
  await resetRecaptcha();
  ensureRecaptchaContainer();
  const auth = getFirebaseAuth();
  recaptcha = new RecaptchaVerifier(auth, RECAPTCHA_ELEMENT_ID, { size: "invisible" });
  return recaptcha;
}

export async function sendPhoneOtp(phone: string): Promise<void> {
  try {
    const auth = getFirebaseAuth();
    const verifier = await getInvisibleRecaptcha();
    confirmation = await signInWithPhoneNumber(auth, phone, verifier);
  } catch (error) {
    confirmation = null;
    await resetRecaptcha();
    throw mapAuthError(error, "Could not send the code. Try again.");
  }
}

export async function verifyPhoneOtp(_phone: string, code: string): Promise<void> {
  void _phone;
  if (!confirmation) {
    throw new CustomerServiceError("Request a new code, then enter it.");
  }
  try {
    await confirmation.confirm(code);
    confirmation = null;
    await resetRecaptcha();
  } catch (error) {
    throw mapAuthError(error, "Could not verify the code.");
  }
}

const emailTakenMessage =
  "That email already belongs to a customer. Use a different one, or leave it blank.";

function errorCode(error: unknown): string {
  return error && typeof error === "object" && "code" in error
    ? String((error as { code: unknown }).code)
    : "";
}

/**
 * Lock the email to this phone before the customer document is written.
 * A missing claim can be read. Someone else's claim cannot, which means it is taken.
 * An earlier failed signup may have left this phone's own claim; that one is replaced.
 */
async function reserveEmail(
  db: ReturnType<typeof getFirebaseFirestore>,
  uid: string,
  email: string,
  customerId: string,
): Promise<void> {
  const claimRef = doc(db, "emails", email);
  let snap;
  try {
    snap = await getDoc(claimRef);
  } catch (error) {
    if (errorCode(error).includes("permission-denied")) {
      throw new CustomerServiceError(emailTakenMessage, "email");
    }
    throw error;
  }
  if (snap.exists()) {
    if (snap.data().authUid !== uid) {
      throw new CustomerServiceError(emailTakenMessage, "email");
    }
    try {
      await deleteDoc(claimRef);
    } catch (error) {
      if (errorCode(error).includes("permission-denied")) {
        throw new CustomerServiceError("A customer record already exists for this number.");
      }
      throw error;
    }
  }
  try {
    await setDoc(claimRef, { email, authUid: uid, customerId });
  } catch (error) {
    if (errorCode(error).includes("permission-denied") || errorCode(error).includes("already-exists")) {
      throw new CustomerServiceError(emailTakenMessage, "email");
    }
    throw error;
  }
}

/**
 * Ask reserveCustomerId to mint this phone's customer id and put customerId,
 * phone, and the optional email on the auth token. Storage accepts
 * customers/{customerId}/… only after that. A failed signup leaves the claim
 * so the next try reuses the same unused id.
 */
async function reserveCustomerId(
  user: User,
  phone: string,
  email: string,
): Promise<{ customerId: string; existing: boolean }> {
  const call = httpsCallable(getFirebaseFunctions(), "reserveCustomerId");
  let data: { customerId?: unknown; existing?: unknown };
  try {
    const result = await call({ phone, email: email || null });
    data = (result.data ?? {}) as { customerId?: unknown; existing?: unknown };
  } catch (error) {
    const code = errorCode(error);
    if (code.includes("unauthenticated")) {
      throw new CustomerServiceError("Sign in with the OTP before submitting details.");
    }
    if (code.includes("already-exists")) {
      throw new CustomerServiceError(emailTakenMessage, "email");
    }
    if (code.includes("invalid-argument")) {
      throw new CustomerServiceError("Enter a valid email, or leave it blank.", "email");
    }
    if (code.includes("permission-denied")) {
      throw new CustomerServiceError("The verified number does not match this form. Start again.");
    }
    if (code.includes("unavailable") || code.includes("deadline") || code.includes("network")) {
      throw new CustomerServiceError("Network error. Check your connection and try again.");
    }
    throw new CustomerServiceError("Could not save the customer. Try again.");
  }
  if (typeof data.customerId !== "string" || !/^[A-Za-z0-9]+$/.test(data.customerId)) {
    throw new CustomerServiceError("Could not save the customer. Try again.");
  }
  await user.getIdToken(true);
  return { customerId: data.customerId, existing: data.existing === true };
}

/** Drop a claim from a signup that never saved the customer. */
async function releaseEmail(
  db: ReturnType<typeof getFirebaseFirestore>,
  email: string,
  customerId: string,
): Promise<void> {
  try {
    const saved = await getDoc(doc(db, "customers", customerId));
    if (saved.exists()) return;
  } catch (error) {
    if (!errorCode(error).includes("permission-denied")) return;
  }
  try {
    await deleteDoc(doc(db, "emails", email));
  } catch {
    /* The signup already failed. A leftover claim only blocks this phone. */
  }
}

function customerIdFromSnapshot(id: unknown, fallback: string): string {
  return typeof id === "string" && id ? id : fallback;
}

/** Customer id for this signed-in phone, or null when the number has no record yet. */
export async function existingCustomerId(phone: string): Promise<string | null> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new CustomerServiceError("Sign in with the OTP before submitting details.");
  }
  if (user.phoneNumber !== phone) {
    throw new CustomerServiceError("The verified number does not match this form. Start again.");
  }
  const existing = await getDocs(
    query(collection(getFirebaseFirestore(), "customers"), where("authUid", "==", user.uid)),
  );
  const first = existing.docs[0];
  if (!first) return null;
  return customerIdFromSnapshot(first.data().id, first.id);
}

export async function createWalkInCustomer(customer: WalkInCustomer): Promise<string> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new CustomerServiceError("Sign in with the OTP before submitting details.");
  }
  if (user.phoneNumber !== customer.phone) {
    throw new CustomerServiceError("The verified number does not match this form. Start again.");
  }
  if (customer.idDocuments.length < 1) {
    throw new CustomerServiceError("Upload at least one ID document. You can upload all of them.");
  }
  if (!/^\+91\d{10}$/.test(customer.alternatePhone)) {
    throw new CustomerServiceError("Enter the 10-digit alternate number.", "alternatePhone");
  }
  if (customer.alternatePhone === customer.phone) {
    throw new CustomerServiceError("Use a different number from the mobile above.", "alternatePhone");
  }

  const db = getFirebaseFirestore();
  const storage = getFirebaseStorage();
  const email = customer.email ? normalizeEmail(customer.email) : "";
  if (email && optionalEmailError(email)) {
    throw new CustomerServiceError("Enter a valid email, or leave it blank.", "email");
  }
  let id = "";
  let emailClaimed = false;

  try {
    const already = await existingCustomerId(customer.phone);
    if (already) {
      throw new CustomerServiceError("This mobile number is already a customer.", undefined, already);
    }
    const reserved = await reserveCustomerId(user, customer.phone, email);
    if (reserved.existing) {
      throw new CustomerServiceError("This mobile number is already a customer.", undefined, reserved.customerId);
    }
    id = reserved.customerId;
    if (email) {
      await reserveEmail(db, user.uid, email, id);
      emailClaimed = true;
    }

    const seen = new Set<IdDocumentType>();
    const idDocuments: { type: IdDocumentType; file: string }[] = [];
    for (const item of customer.idDocuments) {
      if (seen.has(item.type) || idDocuments.length >= 4) {
        throw new CustomerServiceError("Upload each ID type once, up to all four.");
      }
      seen.add(item.type);
      const safeName = item.file.name.replace(/[^\w.\-]+/g, "_") || "id-document";
      const objectRef = ref(storage, `customers/${id}/id-document/${item.type}/${safeName}`);
      await uploadBytes(objectRef, item.file, {
        contentType: item.file.type || undefined,
      });
      idDocuments.push({ type: item.type, file: await getDownloadURL(objectRef) });
    }

    const payload: Record<string, unknown> = {
      id,
      authUid: user.uid,
      phone: customer.phone,
      billingName: customer.billingName,
      address: customer.address,
      location: new GeoPoint(customer.location.lat, customer.location.lng),
      idDocuments,
      role: "user",
      enabled: true,
    };
    payload.alternatePhone = customer.alternatePhone;
    if (email) payload.email = email;

    await setDoc(doc(db, "customers", id), payload);
    return id;
  } catch (error) {
    if (emailClaimed) await releaseEmail(db, email, id);
    if (error instanceof CustomerServiceError) throw error;
    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code: unknown }).code)
        : "";
    if (code.includes("permission-denied")) {
      throw new CustomerServiceError(
        "Could not save the customer. Access was denied by the shop database.",
      );
    }
    if (code.includes("network") || code === "storage/retry-limit-exceeded") {
      throw new CustomerServiceError("Network error. Check your connection and try again.");
    }
    throw new CustomerServiceError("The customer record could not be saved. Try again.");
  }
}
