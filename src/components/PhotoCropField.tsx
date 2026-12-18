"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Icon } from "@/components/Icon";
import {
  cropSquareToProfilePhoto,
  loadImageFile,
  PROFILE_PHOTO_SIZE,
} from "@/lib/profilePhoto";
import styles from "./PhotoCropField.module.css";

type CropSession = {
  image: HTMLImageElement;
  objectUrl: string;
  /** Natural short side — max square that fits the image. */
  maxSide: number;
  /** Crop square side in natural pixels. */
  side: number;
  /** Top-left of the crop square in natural pixels. */
  sx: number;
  sy: number;
};

export function PhotoCropField({
  preview,
  error,
  pending,
  required,
  onCropped,
}: {
  preview: string;
  error: string;
  pending: boolean;
  required?: boolean;
  /** Called with the 400×400 JPEG after crop, or null never — replace only. */
  onCropped: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [session, setSession] = useState<CropSession | null>(null);
  const [cropError, setCropError] = useState("");
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number; y: number; sx: number; sy: number } | null>(null);

  useEffect(() => {
    if (!session) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) closeCrop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [session, busy]);

  function closeCrop() {
    setSession((current) => {
      if (current) URL.revokeObjectURL(current.objectUrl);
      return null;
    });
    setCropError("");
    drag.current = null;
  }

  async function onPick(file: File | null) {
    setCropError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setCropError("Upload a photo.");
      return;
    }
    try {
      const { image, objectUrl } = await loadImageFile(file);
      const maxSide = Math.min(image.naturalWidth, image.naturalHeight);
      if (maxSide < 1) {
        URL.revokeObjectURL(objectUrl);
        setCropError("That image could not be cropped.");
        return;
      }
      setSession((current) => {
        if (current) URL.revokeObjectURL(current.objectUrl);
        return {
          image,
          objectUrl,
          maxSide,
          side: maxSide,
          sx: (image.naturalWidth - maxSide) / 2,
          sy: (image.naturalHeight - maxSide) / 2,
        };
      });
    } catch (err) {
      setCropError(err instanceof Error ? err.message : "Could not open that image.");
    }
  }

  function clampOffset(next: CropSession, sx: number, sy: number): CropSession {
    const maxX = next.image.naturalWidth - next.side;
    const maxY = next.image.naturalHeight - next.side;
    return {
      ...next,
      sx: Math.min(Math.max(0, sx), Math.max(0, maxX)),
      sy: Math.min(Math.max(0, sy), Math.max(0, maxY)),
    };
  }

  function onZoom(value: number) {
    setSession((current) => {
      if (!current) return current;
      const minSide = Math.min(current.maxSide, 80);
      const side = Math.min(current.maxSide, Math.max(minSide, value));
      const cx = current.sx + current.side / 2;
      const cy = current.sy + current.side / 2;
      return clampOffset(
        { ...current, side },
        cx - side / 2,
        cy - side / 2,
      );
    });
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!session || busy) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, sx: session.sx, sy: session.sy };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current || !session || !stageRef.current) return;
    const box = stageRef.current.getBoundingClientRect();
    const scale = session.side / box.width;
    const dx = (event.clientX - drag.current.x) * scale;
    const dy = (event.clientY - drag.current.y) * scale;
    setSession(
      clampOffset(session, drag.current.sx - dx, drag.current.sy - dy),
    );
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    drag.current = null;
  }

  async function confirmCrop() {
    if (!session) return;
    setBusy(true);
    setCropError("");
    try {
      const file = await cropSquareToProfilePhoto(session.image, session.sx, session.sy, session.side);
      onCropped(file);
      closeCrop();
    } catch (err) {
      setCropError(err instanceof Error ? err.message : "Could not crop the photo.");
    } finally {
      setBusy(false);
    }
  }

  const hintId = error || cropError ? "photo-error" : "photo-hint";

  return (
    <>
      <div className={styles.photoRow}>
        <div className={styles.photoFrame}>
          {preview ? <img src={preview} alt="" /> : <Icon name="user" size={28} />}
        </div>
        <div className={styles.photoActions}>
          <input
            ref={inputRef}
            id="photo"
            className={styles.file}
            name="photo"
            type="file"
            accept="image/*"
            aria-invalid={error || cropError ? true : undefined}
            aria-describedby={hintId}
            aria-required={required || undefined}
            onChange={(event) => {
              void onPick(event.target.files?.[0] ?? null);
              event.currentTarget.value = "";
            }}
          />
          <button
            type="button"
            className={styles.quiet}
            disabled={pending || busy}
            onClick={() => inputRef.current?.click()}
          >
            {preview ? "Replace photo" : "Add photo"}
          </button>
          <p id="photo-hint" className={styles.hint}>
            Required. Square crop, saved at {PROFILE_PHOTO_SIZE}×{PROFILE_PHOTO_SIZE}.
          </p>
          {error || cropError ? (
            <p id="photo-error" className={styles.error}>
              {error || cropError}
            </p>
          ) : null}
        </div>
      </div>

      {session ? (
        <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="photo-crop-title">
          <div className={styles.dialog}>
            <h2 id="photo-crop-title">Crop photo</h2>
            <p className={styles.hint}>Drag to move. Zoom to frame a square. Saved at {PROFILE_PHOTO_SIZE}×{PROFILE_PHOTO_SIZE}.</p>
            <div
              ref={stageRef}
              className={styles.stage}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <img
                src={session.objectUrl}
                alt=""
                draggable={false}
                style={{
                  width: `${(session.image.naturalWidth / session.side) * 100}%`,
                  height: `${(session.image.naturalHeight / session.side) * 100}%`,
                  transform: `translate(${(-session.sx / session.side) * 100}%, ${(-session.sy / session.side) * 100}%)`,
                }}
              />
            </div>
            <label className={styles.zoom} htmlFor="photo-zoom">
              Zoom
              <input
                id="photo-zoom"
                type="range"
                min={1}
                max={Math.max(1, session.maxSide / Math.min(session.maxSide, 80))}
                step={0.01}
                value={session.maxSide / session.side}
                disabled={busy}
                onChange={(event) => onZoom(session.maxSide / Number(event.target.value))}
              />
            </label>
            {cropError ? (
              <p className={styles.error} role="alert">
                {cropError}
              </p>
            ) : null}
            <div className={styles.cropActions}>
              <button type="button" className={styles.primary} disabled={busy} onClick={() => void confirmCrop()}>
                {busy ? "Saving…" : "Use photo"}
              </button>
              <button type="button" className={styles.quiet} disabled={busy} onClick={closeCrop}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
