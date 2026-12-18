/** Profile photo: square crop only, then resize to this edge before upload. */
export const PROFILE_PHOTO_SIZE = 400;

/** JPEG quality after resize — keeps uploads small while staying sharp at 400px. */
export const PROFILE_PHOTO_QUALITY = 0.85;

export const PROFILE_PHOTO_MIME = "image/jpeg";
export const PROFILE_PHOTO_NAME = "profile.jpg";

/**
 * Draw a square source region into a PROFILE_PHOTO_SIZE JPEG File.
 * `sx, sy, side` are in natural image pixels.
 */
export async function cropSquareToProfilePhoto(
  image: HTMLImageElement | ImageBitmap,
  sx: number,
  sy: number,
  side: number,
): Promise<File> {
  const size = PROFILE_PHOTO_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the photo.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (next) => {
        if (next) resolve(next);
        else reject(new Error("Could not save the cropped photo."));
      },
      PROFILE_PHOTO_MIME,
      PROFILE_PHOTO_QUALITY,
    );
  });

  return new File([blob], PROFILE_PHOTO_NAME, { type: PROFILE_PHOTO_MIME, lastModified: Date.now() });
}

/**
 * Load a File into an HTMLImageElement.
 * Caller must revoke `objectUrl` when finished (crop dialog cancel / confirm).
 */
export function loadImageFile(file: File): Promise<{ image: HTMLImageElement; objectUrl: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve({ image, objectUrl });
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not open that image."));
    };
    image.src = objectUrl;
  });
}
