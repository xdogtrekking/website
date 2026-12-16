"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  chosenIdDocuments,
  detailFocusId,
  displayPhone,
  firstDetailError,
  idDocumentTypes,
  nationalNumber,
  normalizeEmail,
  otpError,
  otpLength,
  phoneError,
  validateDetails,
  validateDocuments,
  type DetailErrors,
  type IdDocumentType,
  type IdFiles,
  type LatLng,
} from "@/lib/newCustomerForm";
import {
  createWalkInCustomer,
  CustomerServiceError,
  existingCustomerId,
  sendPhoneOtp,
  verifyPhoneOtp,
} from "@/lib/walkInCustomer";
import { LocationField } from "./LocationField";
import styles from "./NewCustomerWizard.module.css";

type Step = "phone" | "otp" | "details" | "done";

export function NewCustomerWizard() {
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
  const [errors, setErrors] = useState<DetailErrors & { phone?: string; otp?: string }>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [existingCustomer, setExistingCustomer] = useState(false);
  const [copyNote, setCopyNote] = useState("");
  const stepRef = useRef<Step>("phone");

  useEffect(() => {
    const onSignedOut = (event: Event) => {
      const message = event instanceof CustomEvent && typeof event.detail === "string" ? event.detail : "";
      setPending(false);
      setCustomerId("");
      setExistingCustomer(false);
      setFormError(message || "This account is blacklisted.");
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
      setFormError(error instanceof Error ? error.message : "Could not send the code.");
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
      const id = await existingCustomerId(`+91${phone}`);
      setErrors({});
      setCopyNote("");
      if (id) {
        setCustomerId(id);
        setExistingCustomer(true);
        setStep("done");
      } else {
        setExistingCustomer(false);
        setStep("details");
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not verify the code.");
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
    const idDocuments = chosenIdDocuments(files);
    setPending(true);
    setFormError("");
    try {
      const alternate = nationalNumber(alternatePhone);
      const id = await createWalkInCustomer({
        phone: `+91${phone}`,
        billingName: billingName.trim(),
        address: address.trim(),
        location,
        idDocuments,
        alternatePhone: `+91${alternate}`,
        email: normalizeEmail(email) || undefined,
      });
      setUploadedDocs(
        idDocuments.map((item) => idDocumentTypes.find((type) => type.value === item.type)?.label ?? item.type),
      );
      setCustomerId(id);
      setExistingCustomer(false);
      setCopyNote("");
      setStep("done");
    } catch (error) {
      if (error instanceof CustomerServiceError && error.customerId) {
        setCustomerId(error.customerId);
        setExistingCustomer(true);
        setCopyNote("");
        setFormError("");
        setStep("done");
      } else if (error instanceof CustomerServiceError && error.field) {
        const field = error.field;
        setErrors((current) => ({ ...current, [field]: error.message }));
        document.getElementById(field)?.focus();
      } else {
        setFormError(error instanceof Error ? error.message : "Could not save the customer.");
      }
    } finally {
      setPending(false);
    }
  }

  const recaptchaHost = <div id="recaptcha-container" className={styles.recaptcha} aria-hidden />;

  if (step === "done") {
    return (
      <div className={styles.panel}>
        {recaptchaHost}
        <p className={styles.note} role="status">
          {existingCustomer
            ? "This mobile number is already a customer."
            : `Customer created for ${displayPhone(phone)}. Staff use this ID for counter bookings.`}
        </p>
        <dl className={styles.summary}>
          <dt>Customer ID</dt>
          <dd className={styles.idRow}>
            <span>{customerId}</span>
            <button type="button" className={styles.copy} onClick={() => void copyCustomerId(customerId, setCopyNote)}>
              <CopyIcon />
              <span className={styles.sr}>Copy customer ID</span>
            </button>
          </dd>
          {existingCustomer ? null : (
            <>
              <dt>Full Name</dt>
              <dd>{billingName.trim()}</dd>
              <dt>Delivery Address</dt>
              <dd className={styles.address}>{address.trim()}</dd>
              <dt>Documents</dt>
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
          <p className={styles.hint}>This full name is locked and is used on every invoice.</p>
        )}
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
            {pending ? "Checking…" : "Verify"}
          </button>
          <button
            type="button"
            className={styles.quiet}
            disabled={pending}
            onClick={() => {
              void requestCode();
            }}
          >
            Resend OTP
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
        <p className={styles.hint}>Verified mobile {displayPhone(phone)}.</p>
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
              <EyeIcon />
              <span className={styles.sr}>About full name</span>
            </button>
          </div>
          <input
            id="billingName"
            name="billingName"
            type="text"
            autoComplete="name"
            value={billingName}
            aria-invalid={errors.billingName ? true : undefined}
            aria-describedby={errors.billingName ? "billingName-error" : nameNote ? "billing-note" : undefined}
            onChange={(event) => setBillingName(event.target.value)}
          />
          <p id="billing-note" className={styles.hint} hidden={!nameNote}>
            This name is locked forever. It is used on every invoice.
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
          <legend>ID documents</legend>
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
            Optional. It must not already belong to a customer.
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
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? "Saving…" : "Submit"}
        </button>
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
        {pending ? "Sending…" : "Send OTP"}
      </button>
    </form>
  );
}

function PhoneControl({
  id,
  label,
  value,
  error,
  hint,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  onChange: (next: string) => void;
}) {
  const errorId = `${id}-error`;
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={styles.field} data-invalid={error ? "true" : "false"}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.phone}>
        <span className={styles.prefix} aria-hidden>
          +91
        </span>
        <input
          id={id}
          name={id}
          type="tel"
          inputMode="numeric"
          autoComplete={id === "phone" ? "tel-national" : "tel"}
          aria-label={`${label}, country code +91`}
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hintId}
          onChange={(event) => onChange(nationalNumber(event.target.value))}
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

function DocumentChoice({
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
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = useObjectUrl(file);
  const [large, setLarge] = useState(false);
  const isPdf = Boolean(file && (file.type === "application/pdf" || /\.pdf$/i.test(file.name)));
  const heading = (
    <>
      <span className={styles.docIcon} aria-hidden>
        <DocIcon type={type} />
      </span>
      <span className={styles.docLabel}>{label}</span>
    </>
  );

  return (
    <div
      className={styles.docBox}
      data-selected={file ? "true" : "false"}
      data-invalid={error ? "true" : "false"}
    >
      {file ? (
        <div className={styles.docHead}>{heading}</div>
      ) : (
        <button type="button" className={styles.docHead} aria-expanded={expanded} onClick={onToggle}>
          {heading}
        </button>
      )}
      <input
        ref={inputRef}
        key={file ? `${type}-set` : `${type}-empty`}
        id={`id-${type}`}
        className={styles.docFile}
        name={`id-${type}`}
        type="file"
        tabIndex={-1}
        accept="image/*,.pdf"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `id-${type}-error` : undefined}
        onChange={(event) => onFile(event.target.files?.[0] ?? null)}
      />
      {file ? (
        <div className={styles.docBody}>
          <div className={styles.previewWrap}>
            {previewUrl ? (
              <button type="button" className={styles.previewOpen} onClick={() => setLarge(true)} aria-label={`Preview ${label}`}>
                {isPdf ? <span className={styles.previewPdf}>PDF</span> : <img src={previewUrl} alt="" className={styles.previewImg} />}
              </button>
            ) : null}
            <button type="button" className={styles.replace} onClick={() => inputRef.current?.click()}>
              Replace
            </button>
          </div>
          <p className={styles.docName}>{file.name}</p>
          <button type="button" className={styles.quiet} onClick={() => onFile(null)}>
            Remove
          </button>
          {large && previewUrl ? (
            <FilePreviewDialog label={label} url={previewUrl} pdf={isPdf} onClose={() => setLarge(false)} />
          ) : null}
        </div>
      ) : expanded ? (
        <div className={styles.docBody}>
          <button type="button" className={styles.docAction} onClick={() => inputRef.current?.click()}>
            Upload
          </button>
        </div>
      ) : null}
      {error ? (
        <p id={`id-${type}-error`} className={styles.error}>
          {error}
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
        Close
      </button>
    </dialog>
  );
}

function DocIcon({ type }: { type: IdDocumentType }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg width="22" height="22" viewBox="0 0 28 28" aria-hidden>
      {type === "aadhaar" ? (
        <>
          <rect x="5" y="7" width="18" height="14" rx="2" {...common} />
          <circle cx="11" cy="14" r="2" {...common} />
          <path d="M16 12h4M16 16h4" {...common} />
        </>
      ) : null}
      {type === "pan" ? (
        <>
          <path d="M8 6h8l5 5v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z" {...common} />
          <path d="M16 6v5h5M10 16h8M10 19h5" {...common} />
        </>
      ) : null}
      {type === "voter_id" ? (
        <>
          <rect x="6" y="7" width="16" height="14" rx="2" {...common} />
          <path d="M11 14.5l2 2 4.5-4.5" {...common} />
        </>
      ) : null}
      {type === "college_id" ? (
        <>
          <path d="M4 12l10-5 10 5-10 5z" {...common} />
          <path d="M8 14.5V19c2.2 1.6 9.8 1.6 12 0v-4.5" {...common} />
        </>
      ) : null}
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
      <rect x="7" y="7" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5 13H4.5A1.5 1.5 0 0 1 3 11.5v-7A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5V5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
      <path
        d="M2.5 10S5.5 5.5 10 5.5 17.5 10 17.5 10 14.5 14.5 10 14.5 2.5 10 2.5 10z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="10" cy="10" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
