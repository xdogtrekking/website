"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  capitaliseName,
  chosenIdDocuments,
  detailFocusId,
  displayPhone,
  endDateTimeFromStart,
  firstDetailError,
  idDocumentTypes,
  nationalNumber,
  normalizeEmail,
  otpError,
  otpLength,
  parseTotalDays,
  phoneError,
  profilePhotoError,
  sessionNationalPhone,
  validateDetails,
  validateDocuments,
  type EnquiryHandover,
  walkInWhatsAppText,
  walkInWhatsAppUrl,
  type DetailErrors,
  type IdDocumentType,
  type IdFiles,
  type LatLng,
} from "@/lib/newCustomerForm";
import { getFirebaseAuth } from "@/lib/firebase";
import { siteConfig } from "@/config/site";
import {
  createWalkInCustomer,
  CustomerServiceError,
  loadOwnCustomer,
  sendPhoneOtp,
  verifyPhoneOtp,
  type OwnCustomer,
} from "@/lib/walkInCustomer";
import { LocationField } from "./LocationField";
import { ChooseFile } from "@/components/ChooseFile";
import { PhotoCropField } from "@/components/PhotoCropField";
import { Icon } from "@/components/Icon";
import { Shimmer } from "@/components/Shimmer";
import { idDocumentErrorMessage, prepareIdDocument } from "@/lib/idDocumentImage";
import styles from "./NewCustomerWizard.module.css";

type Step = "phone" | "otp" | "details" | "done";

const otpLabels = ["Send code", "Sending…", "Verify", "Checking…"] as const;

/** Phone step chrome. The number shimmers until auth is ready. The button stays, disabled. */
export function PhoneFormHold() {
  return (
    <div className={styles.form} aria-busy="true">
      <div id="recaptcha-container" className={styles.recaptcha} aria-hidden />
      <h2>Mobile number</h2>
      <div className={styles.field}>
        <label>Mobile</label>
        <Shimmer className={styles.fieldHold} />
      </div>
      <button type="button" className={styles.primary} disabled>
        <StableLabel labels={otpLabels} label="Send code" />
      </button>
    </div>
  );
}
const submitLabels = ["Submit", "Saving…"] as const;

type OrderMessageBase = {
  customerId: string;
  fullName: string;
  contactNational: string;
  alternateNational: string;
  address: string;
  location: LatLng | null;
};

type EnquiryFields = {
  orderDetails: string;
  handover: EnquiryHandover | "";
  totalDays: string;
  startDateTime: string;
  endDateTime: string;
};

/** Temporary. Same shop message for a new signup and for a phone that already has a record. */
function orderMessageUrl(fields: OrderMessageBase & EnquiryFields): string {
  return walkInWhatsAppUrl(
    siteConfig.contact.whatsappE164,
    walkInWhatsAppText({
      customerId: fields.customerId,
      fullName: fields.fullName,
      contact: displayPhone(fields.contactNational),
      alternate: displayPhone(fields.alternateNational),
      address: fields.address,
      location: fields.location,
      orderDetails: fields.orderDetails,
      handover: fields.handover as EnquiryHandover,
      totalDays: fields.totalDays,
      startDateTime: fields.startDateTime,
      endDateTime: fields.endDateTime,
    }),
  );
}

function messageBaseFromSaved(national: string, saved: OwnCustomer): OrderMessageBase {
  return {
    customerId: saved.id,
    fullName: saved.billingName,
    contactNational: national,
    alternateNational: saved.alternatePhone,
    address: saved.address,
    location: saved.location,
  };
}

const emptyEnquiry: EnquiryFields = {
  orderDetails: "",
  handover: "",
  totalDays: "",
  startDateTime: "",
  endDateTime: "",
};

export function StableLabel({ label, labels }: { label: string; labels: readonly string[] }) {
  return (
    <span className={styles.primaryLabel}>
      {labels.map((text) => (
        <span key={text} className={styles.primarySizer} aria-hidden>
          {text}
        </span>
      ))}
      <span>{label}</span>
    </span>
  );
}

export function NewCustomerWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [billingName, setBillingName] = useState("");
  const [nameNote, setNameNote] = useState(false);
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState<LatLng | null>(null);
  const [files, setFiles] = useState<IdFiles>({});
  const [openDoc, setOpenDoc] = useState<IdDocumentType | null>(null);
  const [docFormError, setDocFormError] = useState("");
  const [docErrors, setDocErrors] = useState<Partial<Record<IdDocumentType, string>>>({});
  const [uploadedDocs, setUploadedDocs] = useState<string[]>([]);
  const [alternatePhone, setAlternatePhone] = useState("");
  const [email, setEmail] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [messageBase, setMessageBase] = useState<OrderMessageBase | null>(null);
  const [orderDetails, setOrderDetails] = useState("");
  const [handover, setHandover] = useState<EnquiryHandover | "">("");
  const [totalDays, setTotalDays] = useState("");
  const [startDateTime, setStartDateTime] = useState("");
  const [errors, setErrors] = useState<DetailErrors & { phone?: string; otp?: string }>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [existingCustomer, setExistingCustomer] = useState(false);
  const [copyNote, setCopyNote] = useState("");
  const [ready, setReady] = useState(false);
  const stepRef = useRef<Step>("phone");
  const signedOut = useRef(false);

  const endDateTime = endDateTimeFromStart(startDateTime, parseTotalDays(totalDays));
  const whatsappUrl =
    messageBase && handover
      ? orderMessageUrl({
          ...messageBase,
          orderDetails,
          handover,
          totalDays,
          startDateTime,
          endDateTime,
        })
      : "";

  function resetEnquiry() {
    setOrderDetails(emptyEnquiry.orderDetails);
    setHandover(emptyEnquiry.handover);
    setTotalDays(emptyEnquiry.totalDays);
    setStartDateTime(emptyEnquiry.startDateTime);
  }

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview("");
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  useEffect(() => {
    const onSignedOut = (event: Event) => {
      const message = event instanceof CustomEvent && typeof event.detail === "string" ? event.detail : "";
      signedOut.current = true;
      setPending(false);
      setCustomerId("");
      setExistingCustomer(false);
      setMessageBase(null);
      resetEnquiry();
      setFormError(message || "This account cannot be used. Contact the shop.");
      setStep("phone");
    };
    window.addEventListener("xdog-customer-signed-out", onSignedOut);
    return () => window.removeEventListener("xdog-customer-signed-out", onSignedOut);
  }, []);

  useEffect(() => {
    const previous = stepRef.current;
    if (previous !== "otp" && step === "otp") document.getElementById("otp")?.focus();
    if (previous === "otp" && step === "phone") document.getElementById("phone")?.focus();
    stepRef.current = step;
  }, [step]);

  useEffect(() => {
    let ignore = false;
    // First callback runs after IndexedDB persistence is read, so a refresh is not treated as signed out.
    // Later callbacks are sign-in and sign-out. Verify owns the OTP step, so resume only while still on phone.
    const stop = onAuthStateChanged(getFirebaseAuth(), (user) => {
      if (ignore) return;
      const national = sessionNationalPhone(user?.phoneNumber);
      if (signedOut.current || !national || stepRef.current !== "phone") {
        setReady(true);
        return;
      }
      void (async () => {
        try {
          const saved = await loadOwnCustomer();
          if (ignore || signedOut.current || stepRef.current !== "phone") return;
          setPhone(national);
          setErrors({});
          setFormError("");
          setCopyNote("");
          if (saved) {
            setCustomerId(saved.id);
            setExistingCustomer(true);
            setMessageBase(messageBaseFromSaved(national, saved));
            resetEnquiry();
            setStep("done");
          } else {
            setExistingCustomer(false);
            setMessageBase(null);
            resetEnquiry();
            setStep("details");
          }
        } catch (error) {
          if (ignore || signedOut.current || stepRef.current !== "phone") return;
          setPhone(national);
          setExistingCustomer(false);
          setFormError(error instanceof CustomerServiceError ? error.message : "Could not check this number. Refresh and try again.");
          setStep("details");
        } finally {
          if (!ignore) setReady(true);
        }
      })();
    });
    return () => {
      ignore = true;
      stop();
    };
  }, []);

  async function onSignOut() {
    setSigningOut(true);
    signedOut.current = true;
    try {
      await signOut(getFirebaseAuth());
      router.replace("/login/");
    } catch {
      signedOut.current = false;
      setSigningOut(false);
      setFormError("Could not sign out. Try again.");
    }
  }

  async function requestCode() {
    const message = phoneError(phone);
    if (message) {
      setErrors({ phone: message });
      document.getElementById("phone")?.focus();
      return;
    }
    setPending(true);
    setFormError("");
    try {
      await sendPhoneOtp(`+91${phone}`);
      setCode("");
      setErrors({});
      setStep("otp");
    } catch (error) {
      setFormError(error instanceof CustomerServiceError ? error.message : "Could not send the code.");
    } finally {
      setPending(false);
    }
  }

  async function onVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const digits = code.replace(/\D/g, "").slice(0, otpLength);
    const message = otpError(digits);
    if (message) {
      setErrors({ otp: message });
      document.getElementById("otp")?.focus();
      return;
    }
    setPending(true);
    setFormError("");
    try {
      await verifyPhoneOtp(`+91${phone}`, digits);
      const saved = await loadOwnCustomer();
      setErrors({});
      setCopyNote("");
      if (saved) {
        setCustomerId(saved.id);
        setExistingCustomer(true);
        setMessageBase(messageBaseFromSaved(phone, saved));
        resetEnquiry();
        setStep("done");
      } else {
        setExistingCustomer(false);
        setMessageBase(null);
        resetEnquiry();
        setStep("details");
      }
    } catch (error) {
      setFormError(error instanceof CustomerServiceError ? error.message : "Could not verify the code.");
    } finally {
      setPending(false);
    }
  }

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validateDetails({
      billingName,
      address,
      location,
      alternatePhone,
      email,
      primaryPhone: phone,
    });
    const documents = validateDocuments(files);
    setErrors(next);
    setDocErrors(documents.rows);
    setDocFormError(documents.form ?? "");
    const invalid = firstDetailError(next);
    if (invalid) {
      document.getElementById(detailFocusId(invalid))?.focus();
      return;
    }
    const badType = idDocumentTypes.find((item) => documents.rows[item.value])?.value;
    if (documents.form || badType) {
      const focusType = badType ?? "aadhaar";
      setOpenDoc(focusType);
      document.getElementById(`id-${focusType}`)?.focus();
      return;
    }
    if (!location) return;
    const photoMessage = profilePhotoError(photoFile);
    if (photoMessage) {
      setPhotoError(photoMessage);
      document.getElementById("photo")?.focus();
      return;
    }
    if (!photoFile) return;
    const fullName = capitaliseName(billingName.trim());
    const idDocuments = chosenIdDocuments(files);
    const alternate = nationalNumber(alternatePhone);
    setPending(true);
    setFormError("");
    setPhotoError("");
    try {
      const id = await createWalkInCustomer({
        phone: `+91${phone}`,
        billingName: fullName,
        address: address.trim(),
        location,
        idDocuments,
        alternatePhone: `+91${alternate}`,
        email: normalizeEmail(email) || undefined,
        photo: photoFile,
      });
      setUploadedDocs(
        idDocuments.map((item) => idDocumentTypes.find((type) => type.value === item.type)?.label ?? item.type),
      );
      setCustomerId(id);
      setExistingCustomer(false);
      setCopyNote("");
      setMessageBase({
        customerId: id,
        fullName,
        contactNational: phone,
        alternateNational: alternate,
        address: address.trim(),
        location,
      });
      resetEnquiry();
      setStep("done");
    } catch (error) {
      if (error instanceof CustomerServiceError && error.customerId) {
        setCustomerId(error.customerId);
        setExistingCustomer(true);
        setMessageBase({
          customerId: error.customerId,
          fullName,
          contactNational: phone,
          alternateNational: alternate,
          address: address.trim(),
          location,
        });
        resetEnquiry();
        setCopyNote("");
        setFormError("");
        setStep("done");
      } else if (error instanceof CustomerServiceError && error.field === "photo") {
        setPhotoError(error.message);
        document.getElementById("photo")?.focus();
      } else if (error instanceof CustomerServiceError && error.field) {
        const field = error.field;
        setErrors((current) => ({ ...current, [field]: error.message }));
        document.getElementById(field)?.focus();
      } else {
        setFormError(error instanceof CustomerServiceError ? error.message : "Could not save. Try again.");
      }
    } finally {
      setPending(false);
    }
  }

  const recaptchaHost = <div id="recaptcha-container" className={styles.recaptcha} aria-hidden />;

  if (!ready) return <PhoneFormHold />;

  if (step === "done") {
    return (
      <div className={styles.panel}>
        {recaptchaHost}
        <p className={styles.note} role="status">
          {existingCustomer
            ? "This mobile number is already registered."
            : `You're signed up. Keep this ID for your bookings.`}
        </p>
        <dl className={styles.summary}>
          <dt>Customer ID</dt>
          <dd className={styles.idRow}>
            <span>{customerId}</span>
            <button type="button" className={styles.copy} onClick={() => void copyCustomerId(customerId, setCopyNote)}>
              <Icon name="copy" size={20} />
              <span className={styles.sr}>Copy customer ID</span>
            </button>
          </dd>
          {existingCustomer ? null : (
            <>
              <dt>Full Name</dt>
              <dd>{billingName.trim()}</dd>
              <dt>Delivery Address</dt>
              <dd className={styles.address}>{address.trim()}</dd>
              <dt>KYC documents</dt>
              <dd>{uploadedDocs.join(", ")}</dd>
            </>
          )}
        </dl>
        {copyNote ? (
          <p className={styles.hint} role="status">
            {copyNote}
          </p>
        ) : null}
        {existingCustomer ? null : (
          <p className={styles.hint}>This full name is used on every invoice. You can change it from your profile.</p>
        )}
        {messageBase ? (
          <section className={styles.enquiry} aria-labelledby="enquiry-heading">
            <h2 id="enquiry-heading">Send enquiry</h2>
            <p className={styles.hint}>Add the order, then send it to the shop on WhatsApp.</p>
            <div className={styles.field}>
              <label htmlFor="orderDetails">Order details</label>
              <textarea
                id="orderDetails"
                name="orderDetails"
                rows={4}
                value={orderDetails}
                placeholder={"- product 1\n- product 2"}
                onChange={(event) => setOrderDetails(event.target.value)}
              />
              <p id="orderDetails-hint" className={styles.hint}>
                List each product on its own line.
              </p>
            </div>
            <fieldset className={styles.docs}>
              <legend>Handover</legend>
              <label className={styles.handoverChoice}>
                <input
                  type="radio"
                  name="handover"
                  value="home_delivery"
                  checked={handover === "home_delivery"}
                  onChange={() => setHandover("home_delivery")}
                  required
                />
                Home delivery
              </label>
              <label className={styles.handoverChoice}>
                <input
                  type="radio"
                  name="handover"
                  value="store_pickup"
                  checked={handover === "store_pickup"}
                  onChange={() => setHandover("store_pickup")}
                  required
                />
                Store Pickup
              </label>
            </fieldset>
            <div className={styles.field}>
              <label htmlFor="totalDays">Total days</label>
              <input
                id="totalDays"
                name="totalDays"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={totalDays}
                onChange={(event) => setTotalDays(event.target.value.replace(/[^\d]/g, ""))}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="startDateTime">Start date &amp; time</label>
              <input
                id="startDateTime"
                name="startDateTime"
                type="datetime-local"
                value={startDateTime}
                onChange={(event) => setStartDateTime(event.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="endDateTime">End date &amp; time</label>
              <input
                id="endDateTime"
                name="endDateTime"
                type="datetime-local"
                value={endDateTime}
                readOnly
                aria-readonly="true"
                aria-describedby="endDateTime-hint"
              />
              <p id="endDateTime-hint" className={styles.hint}>
                Calculated from start and total days.
              </p>
            </div>
            {whatsappUrl ? (
              <>
                <a className={styles.primary} href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                  Open WhatsApp
                </a>
                <p className={styles.hint}>WhatsApp opens with this order. Press send there to reach the shop.</p>
              </>
            ) : null}
          </section>
        ) : null}
      </div>
    );
  }

  if (step === "otp") {
    return (
      <form className={styles.form} onSubmit={onVerify} noValidate>
        {recaptchaHost}
        <h2>Enter the code</h2>
        <p className={styles.hint}>Sent to {displayPhone(phone)}.</p>
        <div className={styles.field} data-invalid={errors.otp ? "true" : "false"}>
          <label htmlFor="otp">Code</label>
          <input
            id="otp"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            aria-invalid={errors.otp ? true : undefined}
            aria-describedby={errors.otp ? "otp-error" : undefined}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, otpLength))}
          />
          {errors.otp ? (
            <p id="otp-error" className={styles.error}>
              {errors.otp}
            </p>
          ) : null}
        </div>
        {formError ? (
          <p className={styles.error} role="alert">
            {formError}
          </p>
        ) : null}
        <div className={styles.actions}>
          <button type="submit" className={styles.primary} disabled={pending}>
            <StableLabel labels={otpLabels} label={pending ? "Checking…" : "Verify"} />
          </button>
          <button
            type="button"
            className={styles.quiet}
            disabled={pending}
            onClick={() => {
              void requestCode();
            }}
          >
            Resend code
          </button>
          <button
            type="button"
            className={styles.quiet}
            onClick={() => {
              setFormError("");
              setErrors({});
              setCode("");
              setStep("phone");
            }}
          >
            Change phone number
          </button>
        </div>
      </form>
    );
  }

  if (step === "details") {
    return (
      <form className={styles.form} onSubmit={onCreate} noValidate>
        {recaptchaHost}
        <h2>Your details</h2>
        <PhotoCropField
          preview={photoPreview}
          error={photoError}
          pending={pending}
          required
          onCropped={(file) => {
            setPhotoError("");
            setPhotoFile(file);
          }}
        />
        <PhoneControl
          id="verifiedPhone"
          label="Mobile"
          value={phone}
          readOnly
          hint="Verified. This number cannot be changed."
        />
        <div className={styles.field} data-invalid={errors.billingName ? "true" : "false"}>
          <div className={styles.labelRow}>
            <label htmlFor="billingName">Full Name</label>
            <button
              type="button"
              className={styles.eye}
              aria-expanded={nameNote}
              aria-controls="billing-note"
              onClick={() => setNameNote((open) => !open)}
            >
              <Icon name={nameNote ? "hide" : "show"} size={20} />
              <span className={styles.sr}>About full name</span>
            </button>
          </div>
            <input
            id="billingName"
            name="billingName"
            type="text"
            autoComplete="name"
            autoCapitalize="words"
            value={billingName}
            aria-invalid={errors.billingName ? true : undefined}
            aria-describedby={errors.billingName ? "billingName-error" : nameNote ? "billing-note" : undefined}
            onChange={(event) => {
              const input = event.currentTarget;
              const at = input.selectionStart;
              const next = capitaliseName(input.value);
              setBillingName(next);
              const place = at ?? next.length;
              requestAnimationFrame(() => input.setSelectionRange(place, place));
            }}
          />
          <p id="billing-note" className={styles.hint} hidden={!nameNote}>
            This name is used on every invoice. You can change it from your profile.
          </p>
          {errors.billingName ? (
            <p id="billingName-error" className={styles.error}>
              {errors.billingName}
            </p>
          ) : null}
        </div>
        <div className={styles.field} data-invalid={errors.address ? "true" : "false"}>
          <label htmlFor="address">Delivery Address</label>
          <textarea
            id="address"
            name="address"
            autoComplete="street-address"
            rows={3}
            value={address}
            aria-invalid={errors.address ? true : undefined}
            aria-describedby={errors.address ? "address-error" : undefined}
            onChange={(event) => setAddress(event.target.value)}
          />
          {errors.address ? (
            <p id="address-error" className={styles.error}>
              {errors.address}
            </p>
          ) : null}
        </div>
        <LocationField
          value={location}
          invalid={Boolean(errors.location)}
          error={errors.location}
          onChange={(next) => {
            setLocation(next);
            setErrors((current) => ({ ...current, location: undefined }));
          }}
        />
        <fieldset className={styles.docs} data-invalid={docFormError ? "true" : "false"}>
          <legend>KYC documents</legend>
          <p className={styles.hint}>Upload at least one. You can upload all of them.</p>
          <div className={styles.docRow}>
            {idDocumentTypes.map((item) => (
              <DocumentChoice
                key={item.value}
                type={item.value}
                label={item.label}
                file={files[item.value]}
                error={docErrors[item.value]}
                expanded={openDoc === item.value}
                onToggle={() => {
                  if (files[item.value]) return;
                  setOpenDoc((current) => (current === item.value ? null : item.value));
                }}
                onFile={(next) => {
                  setFiles((current) => ({ ...current, [item.value]: next }));
                  setDocErrors((current) => ({ ...current, [item.value]: undefined }));
                  setDocFormError("");
                  if (!next) setOpenDoc((current) => (current === item.value ? null : current));
                }}
              />
            ))}
          </div>
          {docFormError ? <p className={styles.error}>{docFormError}</p> : null}
        </fieldset>
        <PhoneControl
          id="alternatePhone"
          label="Alternate phone"
          hint="Used when the primary number cannot be reached."
          value={alternatePhone}
          error={errors.alternatePhone}
          onChange={setAlternatePhone}
        />
        <div className={styles.field} data-invalid={errors.email ? "true" : "false"}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-error" : "email-hint"}
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((current) => ({ ...current, email: undefined }));
            }}
          />
          <p id="email-hint" className={styles.hint}>
            Optional. Use an email that is not already in use.
          </p>
          {errors.email ? (
            <p id="email-error" className={styles.error}>
              {errors.email}
            </p>
          ) : null}
        </div>
        {formError ? (
          <p className={styles.error} role="alert">
            {formError}
          </p>
        ) : null}
        <div className={styles.actions}>
          <button type="submit" className={styles.primary} disabled={pending || signingOut}>
            <StableLabel labels={submitLabels} label={pending ? "Saving…" : "Submit"} />
          </button>
          <button type="button" className={styles.quiet} disabled={pending || signingOut} onClick={() => void onSignOut()}>
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void requestCode();
      }}
    >
      {recaptchaHost}
      <h2>Mobile number</h2>
      <PhoneControl
        id="phone"
        label="Mobile"
        value={phone}
        error={errors.phone}
        onChange={(next) => {
          setPhone(next);
          setErrors((current) => ({ ...current, phone: undefined }));
        }}
      />
      {formError ? (
        <p className={styles.error} role="alert">
          {formError}
        </p>
      ) : null}
      <button type="submit" className={styles.primary} disabled={pending}>
        <StableLabel labels={otpLabels} label={pending ? "Sending…" : "Send code"} />
      </button>
    </form>
  );
}

export function PhoneControl({
  id,
  label,
  value,
  error,
  hint,
  readOnly = false,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  readOnly?: boolean;
  onChange?: (next: string) => void;
}) {
  const errorId = `${id}-error`;
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={styles.field} data-invalid={error ? "true" : "false"}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.phone} data-locked={readOnly ? "true" : undefined}>
        <span className={styles.prefix} aria-hidden>
          +91
        </span>
        <input
          id={id}
          name={id}
          type="tel"
          inputMode="numeric"
          autoComplete={readOnly ? "off" : id === "phone" ? "tel-national" : "tel"}
          aria-label={`${label}, country code +91`}
          readOnly={readOnly}
          aria-readonly={readOnly || undefined}
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hintId}
          onChange={
            readOnly || !onChange ? undefined : (event) => onChange(nationalNumber(event.target.value))
          }
        />
      </div>
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

async function copyCustomerId(id: string, setNote: (note: string) => void): Promise<void> {
  try {
    await navigator.clipboard.writeText(id);
    setNote("Copied.");
  } catch {
    setNote("Could not copy. Select the ID and copy it.");
  }
}

const documentIcons = {
  aadhaar: "aadhaar",
  dl: "dl",
  voter_id: "voter-id",
  college_id: "college-id",
} as const satisfies Record<IdDocumentType, "aadhaar" | "dl" | "voter-id" | "college-id">;

export function DocumentChoice({
  type,
  label,
  file,
  error,
  expanded,
  onToggle,
  onFile,
}: {
  type: IdDocumentType;
  label: string;
  file: File | null | undefined;
  error?: string;
  expanded: boolean;
  onToggle: () => void;
  onFile: (file: File | null) => void;
}) {
  const request = useRef(0);
  const previewUrl = useObjectUrl(file);
  const [large, setLarge] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [readError, setReadError] = useState("");
  const shownError = readError || error;
  const isPdf = Boolean(file && (file.type === "application/pdf" || /\.pdf$/i.test(file.name)));

  async function pick(next: File | null) {
    if (!next) {
      request.current += 1;
      setPreparing(false);
      setReadError("");
      onFile(null);
      return;
    }
    const ticket = ++request.current;
    setPreparing(true);
    setReadError("");
    try {
      const jpeg = await prepareIdDocument(next, type);
      if (ticket !== request.current) return;
      onFile(jpeg);
    } catch (caught) {
      if (ticket !== request.current) return;
      setReadError(idDocumentErrorMessage(caught));
    } finally {
      if (ticket === request.current) setPreparing(false);
    }
  }
  const heading = (
    <>
      <span className={styles.docIcon} aria-hidden>
        <Icon name={documentIcons[type]} size={22} />
      </span>
      <span className={styles.docLabel}>{label}</span>
    </>
  );

  return (
    <div
      className={styles.docBox}
      data-selected={file ? "true" : "false"}
      data-invalid={shownError ? "true" : "false"}
      aria-busy={preparing || undefined}
    >
      {file ? (
        <div className={styles.docHead}>{heading}</div>
      ) : (
        <button type="button" className={styles.docHead} aria-expanded={expanded} onClick={onToggle}>
          {heading}
        </button>
      )}
      {preparing ? (
        <div className={styles.docBody}>
          <div className={styles.previewWrap}>
            <Shimmer className={styles.previewHold} />
          </div>
          <p className={styles.sr}>Preparing the KYC document.</p>
        </div>
      ) : file ? (
        <div className={styles.docBody}>
          <div className={styles.previewWrap}>
            {previewUrl ? (
              isPdf ? (
                <iframe title={`${label} preview`} src={`${previewUrl}#toolbar=0&navpanes=0&view=Fit`} className={styles.previewFrame} />
              ) : (
                <img src={previewUrl} alt="" className={styles.previewImg} />
              )
            ) : null}
            <button type="button" className={styles.previewOpen} onClick={() => setLarge(true)} aria-label={`Preview ${label}`} />
          </div>
          <p className={styles.docName}>{file.name}</p>
          <div className={styles.docActions}>
            <ChooseFile
              id={`id-${type}`}
              name={`id-${type}`}
              accept="image/*,.pdf"
              label="Replace"
              disabled={preparing}
              invalid={Boolean(shownError)}
              describedBy={shownError ? `id-${type}-error` : undefined}
              className={styles.docChoose}
              onFile={(next) => {
                void pick(next);
              }}
            />
            <button type="button" className={styles.quiet} onClick={() => void pick(null)}>
              Remove
            </button>
          </div>
          {large && previewUrl ? (
            <FilePreviewDialog label={label} url={previewUrl} pdf={isPdf} onClose={() => setLarge(false)} />
          ) : null}
        </div>
      ) : expanded ? (
        <div className={styles.docBody}>
          <ChooseFile
            id={`id-${type}`}
            name={`id-${type}`}
            accept="image/*,.pdf"
            label="Choose file"
            disabled={preparing}
            invalid={Boolean(shownError)}
            describedBy={shownError ? `id-${type}-error` : undefined}
            className={styles.docChoose}
            onFile={(next) => {
              void pick(next);
            }}
          />
        </div>
      ) : null}
      {shownError ? (
        <p id={`id-${type}-error`} className={styles.error}>
          {shownError}
        </p>
      ) : null}
    </div>
  );
}

function useObjectUrl(file: File | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

function FilePreviewDialog({
  label,
  url,
  pdf,
  onClose,
}: {
  label: string;
  url: string;
  pdf: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);
  return (
    <dialog ref={dialogRef} className={styles.lightbox} aria-label={`${label} preview`} onClose={onClose}>
      {pdf ? <iframe title={label} src={url} className={styles.lightboxFrame} /> : <img src={url} alt={label} className={styles.lightboxImg} />}
      <button type="button" className={styles.docAction} onClick={onClose}>
        <Icon name="close" size={18} />
        Close
      </button>
    </dialog>
  );
}
