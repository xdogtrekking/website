import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from "firebase/auth";
import { collection, doc, GeoPoint, getDocs, query, setDoc, where } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { customAlphabet } from "nanoid";
import type { IdDocumentType, LatLng } from "@/lib/newCustomerForm";
import {
  getFirebaseAuth,
  getFirebaseFirestore,
  getFirebaseStorage,
} from "@/lib/firebase";

/**
 * Walk-in signup via Firebase Auth phone OTP + one Firestore create on submit.
 *
 * Document id is letters and digits, also stored as `id`. `authUid` is the
 * phone-login uid. Rules allow any length of that alphabet, so raising
 * `customerIdLength` later does not require a rules change. Ids already
 * issued stay valid. ID files stay at `customers/{auth.uid}/id-document/{type}/…`,
 * one file per type, from one document up to all four.
 */

/** Current issued length. Not enforced by Firestore rules. */
const customerIdLength = 8;

/** Same alphabet as the Firestore rule `[A-Za-z0-9]+`. */
const newCustomerId = customAlphabet(
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
  customerIdLength,
);

export class CustomerServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CustomerServiceError";
  }
}

export type WalkInCustomer = {
  phone: string;
  billingName: string;
  address: string;
  location: LatLng;
  idDocuments: { type: IdDocumentType; file: File }[];
  alternatePhone?: string;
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

  const db = getFirebaseFirestore();
  const id = newCustomerId();
  const storage = getFirebaseStorage();

  try {
    const existing = await getDocs(
      query(collection(db, "customers"), where("authUid", "==", user.uid)),
    );
    if (!existing.empty) {
      throw new CustomerServiceError("A customer record already exists for this number.");
    }

    const seen = new Set<IdDocumentType>();
    const idDocuments: { type: IdDocumentType; file: string }[] = [];
    for (const item of customer.idDocuments) {
      if (seen.has(item.type) || idDocuments.length >= 4) {
        throw new CustomerServiceError("Upload each ID type once, up to all four.");
      }
      seen.add(item.type);
      const safeName = item.file.name.replace(/[^\w.\-]+/g, "_") || "id-document";
      const objectRef = ref(storage, `customers/${user.uid}/id-document/${item.type}/${safeName}`);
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
    };
    if (customer.alternatePhone) payload.alternatePhone = customer.alternatePhone;
    if (customer.email) payload.email = customer.email;

    await setDoc(doc(db, "customers", id), payload);
    return id;
  } catch (error) {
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
