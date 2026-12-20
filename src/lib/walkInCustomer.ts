import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  GeoPoint,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  arrayUnion,
  where,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import {
  idDocumentTypes,
  listedIdType,
  nationalNumber,
  normalizeEmail,
  optionalEmailError,
  profilePhotoError,
  type IdDocumentType,
  type LatLng,
} from "@/lib/newCustomerForm";
import { idDocumentErrorMessage, prepareIdDocument } from "@/lib/idDocumentImage";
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
 * alphabet. Ids already issued stay valid. Each ID file is stored as
 * `customers/{id}/id-document/{type}/{type}.jpg`: one JPEG, 1028 px wide.
 * A PDF keeps its first two pages, stacked. One file per type, up to all four.
 */

export class CustomerServiceError extends Error {
  readonly field?: "email" | "alternatePhone" | "photo";
  readonly customerId?: string;

  constructor(message: string, field?: "email" | "alternatePhone" | "photo", customerId?: string) {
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
  /** Required. Square-cropped JPEG from the profile photo cropper. */
  photo: File;
};

const RECAPTCHA_ELEMENT_ID = "recaptcha-container";

/**
 * Same ISO-8601 UTC string already stored on catalogue and cart `updatedAt`,
 * for example `2026-12-19T10:31:07.391Z`.
 */
function customerTimestamp(): string {
  return new Date().toISOString();
}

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
      return new CustomerServiceError("Could not confirm this device. Refresh the page and try again.");
    case "auth/quota-exceeded":
      return new CustomerServiceError("We could not send a code right now. Try again later.");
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

const emailTakenMessage = "That email is already in use. Try another, or leave it blank.";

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
        throw new CustomerServiceError("This mobile number is already registered.");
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
  profile = false,
): Promise<{ customerId: string; existing: boolean }> {
  const call = httpsCallable(getFirebaseFunctions(), "reserveCustomerId");
  let data: { customerId?: unknown; existing?: unknown };
  try {
    const result = await call({
      phone,
      email: email || null,
      ...(profile ? { profile: true } : {}),
    });
    data = (result.data ?? {}) as { customerId?: unknown; existing?: unknown };
  } catch (error) {
    const code = errorCode(error);
    if (code.includes("unauthenticated")) {
      throw new CustomerServiceError("Enter the code we sent, then continue.");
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
    throw new CustomerServiceError("Could not save. Try again.");
  }
  if (typeof data.customerId !== "string" || !/^[A-Za-z0-9]+$/.test(data.customerId)) {
    throw new CustomerServiceError("Could not save. Try again.");
  }
  await user.getIdToken(true);
  if (profile) {
    const token = await user.getIdTokenResult();
    const claimed = typeof token.claims.email === "string" ? token.claims.email : "";
    if (claimed !== email) {
      throw new CustomerServiceError("Could not save the email. Try again.", "email");
    }
  }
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
    throw new CustomerServiceError("Enter the code we sent, then continue.");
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

function photoObjectPath(url: string, customerId: string): string | null {
  try {
    const parsed = new URL(url);
    const marker = "/o/";
    const at = parsed.pathname.indexOf(marker);
    if (at < 0) return null;
    const path = decodeURIComponent(parsed.pathname.slice(at + marker.length));
    if (!path.startsWith(`customers/${customerId}/photo/`)) return null;
    return path;
  } catch {
    return null;
  }
}

function idDocumentPath(customerId: string, type: IdDocumentType): string {
  return `customers/${customerId}/id-document/${type}/${type}.jpg`;
}

async function removeStoredObject(path: string): Promise<void> {
  try {
    await deleteObject(ref(getFirebaseStorage(), path));
  } catch {
    /* The Firestore write did not keep this file. */
  }
}

async function putProfilePhoto(customerId: string, file: File): Promise<{ url: string; path: string }> {
  const message = profilePhotoError(file);
  if (message) throw new CustomerServiceError(message, "photo");
  const path = `customers/${customerId}/photo/${Date.now()}`;
  const objectRef = ref(getFirebaseStorage(), path);
  await uploadBytes(objectRef, file, { contentType: file.type });
  try {
    return { url: await getDownloadURL(objectRef), path };
  } catch (error) {
    await removeStoredObject(path);
    throw error;
  }
}

async function removeProfilePhoto(url: string, customerId: string): Promise<void> {
  const path = photoObjectPath(url, customerId);
  if (!path) return;
  try {
    await deleteObject(ref(getFirebaseStorage(), path));
  } catch {
    /* The profile field is already updated. */
  }
}

export async function createWalkInCustomer(customer: WalkInCustomer): Promise<string> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new CustomerServiceError("Enter the code we sent, then continue.");
  }
  if (user.phoneNumber !== customer.phone) {
    throw new CustomerServiceError("The verified number does not match this form. Start again.");
  }
  if (customer.idDocuments.length < 1) {
    throw new CustomerServiceError("Upload at least one KYC document. You can upload all of them.");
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
  const photoMessage = profilePhotoError(customer.photo);
  if (photoMessage) throw new CustomerServiceError(photoMessage, "photo");
  let id = "";
  let emailClaimed = false;
  const uploaded: string[] = [];
  let saved = false;

  try {
    const already = await existingCustomerId(customer.phone);
    if (already) {
      throw new CustomerServiceError("This mobile number is already registered.", undefined, already);
    }

    const seen = new Set<IdDocumentType>();
    const preparedDocuments: { type: IdDocumentType; file: File }[] = [];
    for (const item of customer.idDocuments) {
      if (seen.has(item.type) || preparedDocuments.length >= 4) {
        throw new CustomerServiceError("Add each KYC document once.");
      }
      seen.add(item.type);
      try {
        preparedDocuments.push({ type: item.type, file: await prepareIdDocument(item.file, item.type) });
      } catch (error) {
        throw new CustomerServiceError(idDocumentErrorMessage(error));
      }
    }

    const reserved = await reserveCustomerId(user, customer.phone, email);
    if (reserved.existing) {
      throw new CustomerServiceError("This mobile number is already registered.", undefined, reserved.customerId);
    }
    id = reserved.customerId;
    if (email) {
      await reserveEmail(db, user.uid, email, id);
      emailClaimed = true;
    }

    const idDocuments: { type: IdDocumentType; file: string }[] = [];
    for (const item of preparedDocuments) {
      const path = idDocumentPath(id, item.type);
      const objectRef = ref(storage, path);
      await uploadBytes(objectRef, item.file, { contentType: "image/jpeg" });
      uploaded.push(path);
      idDocuments.push({ type: item.type, file: await getDownloadURL(objectRef) });
    }

    const photo = await putProfilePhoto(id, customer.photo);
    uploaded.push(photo.path);
    const photoUrl = photo.url;

    const createdAt = customerTimestamp();
    const payload: Record<string, unknown> = {
      id,
      authUid: user.uid,
      phone: customer.phone,
      billingName: customer.billingName,
      address: customer.address,
      location: new GeoPoint(customer.location.lat, customer.location.lng),
      idDocuments,
      photo: photoUrl,
      role: "user",
      enabled: true,
      createdAt,
      updatedAt: createdAt,
    };
    payload.alternatePhone = customer.alternatePhone;
    if (email) payload.email = email;

    await setDoc(doc(db, "customers", id), payload);
    saved = true;
    return id;
  } catch (error) {
    if (!saved) await Promise.all(uploaded.map((path) => removeStoredObject(path)));
    if (emailClaimed) await releaseEmail(db, email, id);
    if (error instanceof CustomerServiceError) throw error;
    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code: unknown }).code)
        : "";
    if (code.includes("permission-denied")) {
      throw new CustomerServiceError(
        "Could not save. Try again.",
      );
    }
    if (code.includes("network") || code === "storage/retry-limit-exceeded") {
      throw new CustomerServiceError("Network error. Check your connection and try again.");
    }
    throw new CustomerServiceError("Could not save. Try again.");
  }
}

export type OwnCustomer = {
  id: string;
  billingName: string;
  address: string;
  location: LatLng | null;
  alternatePhone: string;
  email: string;
  photo: string;
  idTypes: IdDocumentType[];
};

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asLatLng(value: unknown): LatLng | null {
  if (!value || typeof value !== "object") return null;
  const point = value as { latitude?: unknown; longitude?: unknown };
  if (typeof point.latitude !== "number" || typeof point.longitude !== "number") return null;
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) return null;
  return { lat: point.latitude, lng: point.longitude };
}

function storedIdTypes(data: Record<string, unknown>): IdDocumentType[] {
  const raw = Array.isArray(data.idDocuments) ? data.idDocuments : data.idDocument ? [data.idDocument] : [];
  const types: IdDocumentType[] = [];
  for (const item of raw) {
    const type = listedIdType(item);
    if (!type || types.includes(type)) continue;
    types.push(type);
  }
  return types;
}

/** The signed-in phone's customer, or null when this number has no record yet. */
export async function loadOwnCustomer(): Promise<OwnCustomer | null> {
  const user = getFirebaseAuth().currentUser;
  if (!user) {
    throw new CustomerServiceError("Enter the code we sent, then continue.");
  }
  try {
    const snap = await getDocs(
      query(collection(getFirebaseFirestore(), "customers"), where("authUid", "==", user.uid), limit(1)),
    );
    const first = snap.docs[0];
    if (!first) return null;
    const data = first.data();
    return {
      id: customerIdFromSnapshot(data.id, first.id),
      billingName: asString(data.billingName),
      address: asString(data.address),
      location: asLatLng(data.location),
      alternatePhone: nationalNumber(asString(data.alternatePhone)),
      email: asString(data.email),
      photo: asString(data.photo),
      idTypes: storedIdTypes(data),
    };
  } catch (error) {
    if (error instanceof CustomerServiceError) throw error;
    if (errorCode(error).includes("permission-denied")) {
      throw new CustomerServiceError("Could not open your profile. Sign in again.");
    }
    throw new CustomerServiceError("Could not open your profile. Try again.");
  }
}

export type ProfileUpdate = {
  billingName: string;
  address: string;
  location: LatLng;
  alternatePhone: string;
  email?: string;
  /** A file replaces the photo. Omit to leave it. Photo cannot be removed. */
  photo?: File;
  /** ID types not already stored. Omit to leave the files on the profile. */
  idDocuments?: { type: IdDocumentType; file: File }[];
};

/**
 * Update the signed-in customer's own profile. Phone, id, role, and enabled
 * stay as they are. An ID already stored stays. A new type is appended in the
 * same write as the other profile fields. Files uploaded for that write are
 * removed if the write does not succeed.
 */
export async function updateOwnCustomer(update: ProfileUpdate): Promise<void> {
  const user = getFirebaseAuth().currentUser;
  if (!user?.phoneNumber) {
    throw new CustomerServiceError("Enter the code we sent, then continue.");
  }
  if (!/^\+91\d{10}$/.test(update.alternatePhone)) {
    throw new CustomerServiceError("Enter the 10-digit alternate number.", "alternatePhone");
  }
  if (update.alternatePhone === user.phoneNumber) {
    throw new CustomerServiceError("Use a different number from the mobile above.", "alternatePhone");
  }
  const email = update.email ? normalizeEmail(update.email) : "";
  if (email && optionalEmailError(email)) {
    throw new CustomerServiceError("Enter a valid email, or leave it blank.", "email");
  }
  if (update.photo) {
    const photoMessage = profilePhotoError(update.photo);
    if (photoMessage) throw new CustomerServiceError(photoMessage, "photo");
  }

  const db = getFirebaseFirestore();
  const current = await loadOwnCustomer();
  if (!current) {
    throw new CustomerServiceError("Save your details once before updating them.");
  }
  if (!current.photo && !update.photo) {
    throw new CustomerServiceError("Add a profile photo.", "photo");
  }
  const adding = (update.idDocuments ?? []).filter((item) => !current.idTypes.includes(item.type));
  const seen = new Set<IdDocumentType>();
  for (const item of adding) {
    if (seen.has(item.type) || current.idTypes.length + seen.size >= idDocumentTypes.length) {
      throw new CustomerServiceError("Add each KYC document once.");
    }
    seen.add(item.type);
  }
  const previous = current.email;
  const emailChanged = email !== previous;
  let claimed = false;
  const uploaded: string[] = [];
  let saved = false;
  let appended: { type: IdDocumentType; file: string }[] = [];
  try {
    if (emailChanged) {
      await reserveCustomerId(user, user.phoneNumber, email, true);
      if (email) {
        await reserveEmail(db, user.uid, email, current.id);
        claimed = true;
      }
    }
    const patch: Record<string, unknown> = {
      billingName: update.billingName.trim(),
      address: update.address.trim(),
      location: new GeoPoint(update.location.lat, update.location.lng),
      alternatePhone: update.alternatePhone,
      updatedAt: customerTimestamp(),
    };
    if (emailChanged) patch.email = email ? email : deleteField();
    let nextPhoto = current.photo;
    if (update.photo) {
      const photo = await putProfilePhoto(current.id, update.photo);
      uploaded.push(photo.path);
      nextPhoto = photo.url;
      patch.photo = nextPhoto;
    }
    if (adding.length) {
      const storage = getFirebaseStorage();
      for (const item of adding) {
        let prepared: File;
        try {
          prepared = await prepareIdDocument(item.file, item.type);
        } catch (error) {
          throw new CustomerServiceError(idDocumentErrorMessage(error));
        }
        const path = idDocumentPath(current.id, item.type);
        const objectRef = ref(storage, path);
        await uploadBytes(objectRef, prepared, { contentType: "image/jpeg" });
        uploaded.push(path);
        appended.push({ type: item.type, file: await getDownloadURL(objectRef) });
      }
    }
    if (appended.length) patch.idDocuments = arrayUnion(...appended);
    await updateDoc(doc(db, "customers", current.id), patch);
    saved = true;
    if (update.photo && current.photo && current.photo !== nextPhoto) {
      await removeProfilePhoto(current.photo, current.id);
    }
    if (emailChanged && previous) {
      try {
        await deleteDoc(doc(db, "emails", previous));
      } catch {
        /* The profile is saved. This address stays locked to this phone. */
      }
    }
  } catch (error) {
    if (!saved) await Promise.all(uploaded.map((path) => removeStoredObject(path)));
    if (claimed) {
      try {
        await deleteDoc(doc(db, "emails", email));
      } catch {
        /* The next save can replace this lock. */
      }
    }
    if (error instanceof CustomerServiceError) throw error;
    const code = errorCode(error);
    if (code.includes("permission-denied")) {
      throw new CustomerServiceError(
        appended.length ? "Could not save the KYC document. Try again." : "Could not save your profile. Try again.",
      );
    }
    if (code.includes("network")) {
      throw new CustomerServiceError("Network error. Check your connection and try again.");
    }
    throw new CustomerServiceError("Your profile could not be saved. Try again.");
  }
}
