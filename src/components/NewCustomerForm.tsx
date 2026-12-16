"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import {
  customerChangeEvent,
  customerStorageKey,
  firstErrorField,
  formatPhone,
  readNewCustomer,
  saveNewCustomer,
  validateNewCustomer,
  type NewCustomerDraft,
  type NewCustomerErrors,
} from "@/lib/newCustomer";
import styles from "./NewCustomerForm.module.css";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(customerChangeEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(customerChangeEvent, onStoreChange);
  };
}

function SavedDetails({ draft, onEdit }: { draft: NewCustomerDraft; onEdit: () => void }) {
  const saved = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(draft.savedAt));

  return (
    <div className={styles.saved}>
      <p className={styles.note} role="status">
        Saved on this device at {saved} IST. Phone sign-in will attach this to your account before you pay. Staff check your ID when you collect the gear.
      </p>
      <dl className={styles.summary}>
        <dt>Mobile</dt>
        <dd>{formatPhone(draft.phone)}</dd>
        <dt>Name</dt>
        <dd>{draft.name}</dd>
        <dt>Email</dt>
        <dd>{draft.email}</dd>
      </dl>
      <button type="button" className={styles.secondary} onClick={onEdit}>
        Edit details
      </button>
    </div>
  );
}

function DetailsForm({
  defaults,
  onSaved,
}: {
  defaults: NewCustomerDraft | null;
  onSaved: () => void;
}) {
  const [errors, setErrors] = useState<NewCustomerErrors>({});

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = {
      phone: String(data.get("phone") ?? ""),
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
    };
    const nextErrors = validateNewCustomer(input);
    setErrors(nextErrors);
    const invalid = firstErrorField(nextErrors);
    if (invalid) {
      document.getElementById(invalid)?.focus();
      return;
    }
    saveNewCustomer(input);
    onSaved();
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.field} data-invalid={errors.phone ? "true" : "false"}>
        <label htmlFor="phone">Mobile</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="10-digit mobile"
          defaultValue={defaults ? formatPhone(defaults.phone) : undefined}
          aria-invalid={errors.phone ? true : undefined}
          aria-describedby={errors.phone ? "phone-error" : "phone-hint"}
        />
        <p id="phone-hint" className={styles.hint}>
          A verification code goes to this number before payment, once phone sign-in is connected.
        </p>
        {errors.phone ? (
          <p id="phone-error" className={styles.error}>
            {errors.phone}
          </p>
        ) : null}
      </div>
      <div className={styles.field} data-invalid={errors.name ? "true" : "false"}>
        <label htmlFor="name">Name</label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          defaultValue={defaults?.name}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "name-error" : undefined}
        />
        {errors.name ? (
          <p id="name-error" className={styles.error}>
            {errors.name}
          </p>
        ) : null}
      </div>
      <div className={styles.field} data-invalid={errors.email ? "true" : "false"}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={defaults?.email}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
        />
        {errors.email ? (
          <p id="email-error" className={styles.error}>
            {errors.email}
          </p>
        ) : null}
      </div>
      <p className={styles.hint}>Staff mark your ID as seen at pickup. Do not type the ID number here.</p>
      <button type="submit" className={styles.submit}>
        Save details
      </button>
    </form>
  );
}

export function NewCustomerForm() {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(customerStorageKey), () => null);
  const draft = readNewCustomer(raw);
  const [editing, setEditing] = useState(false);

  if (draft && !editing) {
    return <SavedDetails draft={draft} onEdit={() => setEditing(true)} />;
  }

  return <DetailsForm key={draft?.savedAt ?? "new"} defaults={draft} onSaved={() => setEditing(false)} />;
}
