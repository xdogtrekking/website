"use client";

import { useRef, type ChangeEvent } from "react";
import { Icon } from "@/components/Icon";
import styles from "./ChooseFile.module.css";

/** Custom choose-file control. The native file input stays hidden. */
export function ChooseFile({
  id,
  name,
  accept,
  label,
  disabled,
  required,
  invalid,
  describedBy,
  className,
  onFile,
}: {
  id: string;
  name?: string;
  accept: string;
  label: string;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  onFile: (file: File | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    onFile(event.target.files?.[0] ?? null);
    event.currentTarget.value = "";
  }

  return (
    <>
      <input
        ref={inputRef}
        id={id}
        className={styles.native}
        name={name}
        type="file"
        accept={accept}
        tabIndex={-1}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        onChange={onChange}
      />
      <button
        type="button"
        className={className ? `${styles.choose} ${className}` : styles.choose}
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        <Icon name="upload" size={18} />
        {label}
      </button>
    </>
  );
}
