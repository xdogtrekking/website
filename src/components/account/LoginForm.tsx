"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { displayPhone, otpError, otpLength, phoneError, sessionNationalPhone } from "@/lib/newCustomerForm";
import { getFirebaseAuth } from "@/lib/firebase";
import { sendPhoneOtp, verifyPhoneOtp } from "@/lib/walkInCustomer";
import { PhoneControl, StableLabel } from "@/components/new-customer/NewCustomerWizard";
import styles from "@/components/new-customer/NewCustomerWizard.module.css";

const otpLabels = ["Send OTP", "Sending…", "Verify", "Checking…"] as const;

export function LoginForm() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<{ phone?: string; otp?: string }>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const stop = onAuthStateChanged(getFirebaseAuth(), (user) => {
      if (sessionNationalPhone(user?.phoneNumber)) {
        router.replace("/profile/");
        return;
      }
      setReady(true);
    });
    return () => stop();
  }, [router]);

  useEffect(() => {
    if (step === "otp") document.getElementById("otp")?.focus();
    if (step === "phone") document.getElementById("phone")?.focus();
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
      router.replace("/profile/");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not verify the code.");
      setPending(false);
    }
  }

  const recaptchaHost = <div id="recaptcha-container" className={styles.recaptcha} aria-hidden />;

  if (!ready) {
    return (
      <div className={styles.panel} aria-busy="true">
        {recaptchaHost}
        <p className={styles.hint} role="status">
          Checking your sign-in…
        </p>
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
          <button type="button" className={styles.quiet} disabled={pending} onClick={() => void requestCode()}>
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
        <StableLabel labels={otpLabels} label={pending ? "Sending…" : "Send OTP"} />
      </button>
    </form>
  );
}
