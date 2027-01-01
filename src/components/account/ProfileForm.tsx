"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  capitaliseName,
  chosenIdDocuments,
  detailFocusId,
  firstDetailError,
  idDocumentTypes,
  nationalNumber,
  normalizeEmail,
  profileDraftChanged,
  profilePhotoError,
  sessionNationalPhone,
  validateAdditionalDocuments,
  validateDetails,
  validateDocuments,
  type DetailErrors,
  type IdDocumentType,
  type IdFiles,
  type LatLng,
} from "@/lib/newCustomerForm";
import { getFirebaseAuth } from "@/lib/firebase";
import {
  createWalkInCustomer,
  CustomerServiceError,
  loadOwnCustomer,
  updateOwnCustomer,
  type OwnCustomer,
} from "@/lib/walkInCustomer";
import { LocationField } from "@/components/new-customer/LocationField";
import { DocumentChoice, PhoneControl, StableLabel } from "@/components/new-customer/NewCustomerWizard";
import { PhotoCropField } from "@/components/PhotoCropField";
import { Icon } from "@/components/Icon";
import { Shimmer } from "@/components/Shimmer";
import account from "@/components/account/AccountTabs.module.css";
import styles from "@/components/new-customer/NewCustomerWizard.module.css";

const submitLabels = ["Save", "Saving…"] as const;

const billingNote =
  "Full Name and Delivery Address will be used as Billing Name and Billing Address in order invoices.";

function ProfileFormHold() {
  return (
    <div className={`${styles.form} ${account.profileCard}`} aria-busy="true">
      <h2>Your details</h2>
      <div className={styles.photoRow}>
        <Shimmer className={styles.photoHold} />
        <div className={styles.field}>
          <label>Photo</label>
          <Shimmer className={styles.fieldHold} />
        </div>
      </div>
      <div className={styles.field}>
        <label>Mobile</label>
        <Shimmer className={styles.fieldHold} />
      </div>
      <div className={styles.field}>
        <label>Full Name</label>
        <Shimmer className={styles.fieldHold} />
      </div>
      <div className={styles.field}>
        <label>Delivery Address</label>
        <Shimmer className={styles.addressHold} />
      </div>
      <p className={styles.hint}>{billingNote}</p>
      <div className={styles.field}>
        <label>Map location</label>
        <Shimmer className={styles.fieldHold} />
        <div className={styles.frame}>
          <Shimmer className={styles.mapHold} />
        </div>
      </div>
      <fieldset className={styles.docs}>
        <legend>KYC documents</legend>
        <div className={styles.docRow}>
          {idDocumentTypes.map((item) => (
            <div key={item.value} className={styles.docBox}>
              <div className={styles.docHead}>
                <span className={styles.docIcon} aria-hidden>
                  <Icon name={documentIcons[item.value]} size={22} />
                </span>
                <span className={styles.docLabel}>{item.label}</span>
              </div>
            </div>
          ))}
        </div>
      </fieldset>
      <div className={styles.field}>
        <label>Alternate phone</label>
        <Shimmer className={styles.fieldHold} />
      </div>
      <div className={styles.field}>
        <label>Email</label>
        <Shimmer className={styles.fieldHold} />
      </div>
    </div>
  );
}

const documentIcons = {
  aadhaar: "aadhaar",
  dl: "dl",
  voter_id: "voter-id",
  college_id: "college-id",
} as const satisfies Record<IdDocumentType, "aadhaar" | "dl" | "voter-id" | "college-id">;

function ProfileStoredIds({
  stored,
  files,
  errors,
  formError,
  openDoc,
  onToggle,
  onFile,
}: {
  stored: readonly IdDocumentType[];
  files: IdFiles;
  errors: Partial<Record<IdDocumentType, string>>;
  formError: string;
  openDoc: IdDocumentType | null;
  onToggle: (type: IdDocumentType) => void;
  onFile: (type: IdDocumentType, file: File | null) => void;
}) {
  const missing = idDocumentTypes.filter((item) => !stored.includes(item.value));
  return (
    <fieldset className={styles.docs} data-invalid={formError ? "true" : "false"}>
      <legend>KYC documents</legend>
      <p className={styles.hint}>
        {stored.length
          ? missing.length
            ? "Already on file. You can add another."
            : "Already on file."
          : "Upload at least one. You can upload all of them."}
      </p>
      {stored.length ? (
        <div className={styles.docRow}>
          {idDocumentTypes
            .filter((item) => stored.includes(item.value))
            .map((item) => (
              <div key={item.value} className={styles.docBox} data-selected="true">
                <div className={styles.docHead}>
                  <span className={styles.docIcon} aria-hidden>
                    <Icon name={documentIcons[item.value]} size={22} />
                  </span>
                  <span className={styles.docLabel}>{item.label}</span>
                </div>
              </div>
            ))}
        </div>
      ) : null}
      {missing.length ? (
        <div className={styles.docRow}>
          {missing.map((item) => (
            <DocumentChoice
              key={item.value}
              type={item.value}
              label={item.label}
              file={files[item.value]}
              error={errors[item.value]}
              expanded={openDoc === item.value}
              onToggle={() => onToggle(item.value)}
              onFile={(next) => onFile(item.value, next)}
            />
          ))}
        </div>
      ) : null}
      {formError ? <p className={styles.error}>{formError}</p> : null}
    </fieldset>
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

export function ProfileForm() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [phone, setPhone] = useState("");
  const [record, setRecord] = useState<OwnCustomer | null>(null);
  const [billingName, setBillingName] = useState("");
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState<LatLng | null>(null);
  const [files, setFiles] = useState<IdFiles>({});
  const [openDoc, setOpenDoc] = useState<IdDocumentType | null>(null);
  const [docFormError, setDocFormError] = useState("");
  const [docErrors, setDocErrors] = useState<Partial<Record<IdDocumentType, string>>>({});
  const [alternatePhone, setAlternatePhone] = useState("");
  const [email, setEmail] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [errors, setErrors] = useState<DetailErrors>({});
  const [formError, setFormError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [copyNote, setCopyNote] = useState("");
  const [pending, setPending] = useState(false);
  const loaded = useRef(false);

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
    let ignore = false;
    const stop = onAuthStateChanged(getFirebaseAuth(), (user) => {
      const national = sessionNationalPhone(user?.phoneNumber);
      if (!national) {
        loaded.current = false;
        router.replace("/login/");
        return;
      }
      if (loaded.current) return;
      loaded.current = true;
      setPhone(national);
      void (async () => {
        try {
          const saved = await loadOwnCustomer();
          if (ignore) return;
          if (saved) {
            setRecord(saved);
            setBillingName(saved.billingName);
            setAddress(saved.address);
            setLocation(saved.location);
            setAlternatePhone(saved.alternatePhone);
            setEmail(saved.email);
          }
          setLoadError("");
        } catch (error) {
          if (ignore) return;
          setLoadError(error instanceof CustomerServiceError ? error.message : "Could not open your profile.");
        } finally {
          if (!ignore) setReady(true);
        }
      })();
    });
    return () => {
      ignore = true;
      stop();
    };
  }, [router]);

  async function onSignOut() {
    await signOut(getFirebaseAuth());
    router.replace("/login/");
  }

  const changed = profileDraftChanged(
    { billingName, address, location, alternatePhone, email, photoFile, files },
    record
      ? {
          billingName: record.billingName,
          address: record.address,
          location: record.location,
          alternatePhone: record.alternatePhone,
          email: record.email,
        }
      : null,
  );

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changed || pending) return;
    const next = validateDetails({
      billingName,
      address,
      location,
      alternatePhone,
      email,
      primaryPhone: phone,
    });
    const documents =
      record && record.idTypes.length > 0
        ? validateAdditionalDocuments(files, record.idTypes)
        : validateDocuments(files);
    setErrors(next);
    setDocErrors(documents.rows);
    setDocFormError(documents.form ?? "");
    setNotice("");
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
    if (!record || !record.photo) {
      const photoMessage = profilePhotoError(photoFile);
      if (photoMessage) {
        setPhotoError(photoMessage);
        document.getElementById("photo")?.focus();
        return;
      }
    } else if (photoFile) {
      const photoMessage = profilePhotoError(photoFile);
      if (photoMessage) {
        setPhotoError(photoMessage);
        document.getElementById("photo")?.focus();
        return;
      }
    }
    if (!record && !photoFile) return;
    const fullName = capitaliseName(billingName.trim());
    const alternate = nationalNumber(alternatePhone);
    const emailValue = normalizeEmail(email) || undefined;
    setPending(true);
    setFormError("");
    try {
      if (!record) {
        await createWalkInCustomer({
          phone: `+91${phone}`,
          billingName: fullName,
          address: address.trim(),
          location,
          idDocuments: chosenIdDocuments(files),
          alternatePhone: `+91${alternate}`,
          email: emailValue,
          photo: photoFile!,
        });
        const saved = await loadOwnCustomer();
        if (saved) setRecord(saved);
      } else {
        await updateOwnCustomer({
          billingName: fullName,
          address: address.trim(),
          location,
          alternatePhone: `+91${alternate}`,
          email: emailValue,
          photo: photoFile ?? undefined,
          idDocuments: chosenIdDocuments(files).filter((item) => !record.idTypes.includes(item.type)),
        });
        const saved = await loadOwnCustomer();
        if (saved) setRecord(saved);
        setFiles({});
        setOpenDoc(null);
      }
      setPhotoFile(null);
      setNotice("Saved.");
    } catch (error) {
      if (error instanceof CustomerServiceError && error.customerId && !record) {
        const saved = await loadOwnCustomer().catch(() => null);
        if (saved) {
          setRecord(saved);
          setBillingName(saved.billingName);
          setAddress(saved.address);
          setLocation(saved.location);
          setAlternatePhone(saved.alternatePhone);
          setEmail(saved.email);
          setFormError(error.message);
          return;
        }
      }
      if (error instanceof CustomerServiceError && error.field === "photo") {
        setPhotoError(error.message);
        document.getElementById("photo")?.focus();
      } else if (error instanceof CustomerServiceError && error.field) {
        const field = error.field;
        setErrors((current) => ({ ...current, [field]: error.message }));
        document.getElementById(field)?.focus();
      } else {
        setFormError(error instanceof CustomerServiceError ? error.message : "Could not save your profile.");
      }
    } finally {
      setPending(false);
    }
  }

  if (!ready) return <ProfileFormHold />;

  if (loadError) {
    return (
      <div className={`${styles.panel} ${account.profileCard}`}>
        <p className={styles.error} role="alert">
          {loadError}
        </p>
        <button type="button" className={styles.quiet} onClick={() => void onSignOut()}>
          Sign out
        </button>
      </div>
    );
  }

  return (
    <form className={`${styles.form} ${account.profileCard}`} onSubmit={onSave} noValidate>
      <h2>Your details</h2>
      <PhotoCropField
        preview={photoFile ? photoPreview : record?.photo ?? ""}
        error={photoError}
        pending={pending}
        required
        onCropped={(file) => {
          setPhotoError("");
          setPhotoFile(file);
        }}
      />
      {record ? (
        <dl className={styles.summary}>
          <dt>Customer ID</dt>
          <dd className={styles.idRow}>
            <span>{record.id}</span>
            <button type="button" className={styles.copy} onClick={() => void copyCustomerId(record.id, setCopyNote)}>
              <Icon name="copy" size={20} />
              <span className={styles.sr}>Copy customer ID</span>
            </button>
          </dd>
        </dl>
      ) : null}
      {copyNote ? (
        <p className={styles.hint} role="status">
          {copyNote}
        </p>
      ) : null}
      <PhoneControl
        id="verifiedPhone"
        label="Mobile"
        value={phone}
        readOnly
        hint="Verified. This number cannot be changed."
      />
      <div className={styles.field} data-invalid={errors.billingName ? "true" : "false"}>
        <label htmlFor="billingName">Full Name</label>
        <input
          id="billingName"
          name="billingName"
          type="text"
          autoComplete="name"
          autoCapitalize="words"
          value={billingName}
          aria-invalid={errors.billingName ? true : undefined}
          aria-describedby={errors.billingName ? "billing-note billingName-error" : "billing-note"}
          onChange={(event) => {
            const input = event.currentTarget;
            const at = input.selectionStart;
            const next = capitaliseName(input.value);
            setBillingName(next);
            const place = at ?? next.length;
            requestAnimationFrame(() => input.setSelectionRange(place, place));
          }}
        />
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
          aria-describedby={errors.address ? "billing-note address-error" : "billing-note"}
          onChange={(event) => setAddress(event.target.value)}
        />
        {errors.address ? (
          <p id="address-error" className={styles.error}>
            {errors.address}
          </p>
        ) : null}
      </div>
      <p id="billing-note" className={styles.hint}>
        {billingNote}
      </p>
      <LocationField
        value={location}
        invalid={Boolean(errors.location)}
        error={errors.location}
        onChange={(next) => {
          setLocation(next);
          setErrors((current) => ({ ...current, location: undefined }));
        }}
      />
      {record ? (
        <ProfileStoredIds
          stored={record.idTypes}
          files={files}
          errors={docErrors}
          formError={docFormError}
          openDoc={openDoc}
          onToggle={(type) => {
            if (files[type]) return;
            setOpenDoc((current) => (current === type ? null : type));
          }}
          onFile={(type, next) => {
            setFiles((current) => ({ ...current, [type]: next }));
            setDocErrors((current) => ({ ...current, [type]: undefined }));
            setDocFormError("");
            if (!next) setOpenDoc((current) => (current === type ? null : current));
          }}
        />
      ) : (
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
      )}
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
      {notice ? (
        <p className={styles.note} role="status">
          {notice}
        </p>
      ) : null}
      {formError ? (
        <p className={styles.error} role="alert">
          {formError}
        </p>
      ) : null}
      {changed || pending ? (
        <div className={styles.actions}>
          <button type="submit" className={styles.primary} disabled={pending}>
            <StableLabel labels={submitLabels} label={pending ? "Saving…" : "Save"} />
          </button>
        </div>
      ) : null}
    </form>
  );
}
