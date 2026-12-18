import { maxIdBytes, type IdDocumentType } from "@/lib/newCustomerForm";

/** Stored ID image width. Height follows the source. */
export const ID_IMAGE_WIDTH = 1028;

/** JPEG quality for an ID scan. Enough to read a name and ID number at this width. */
export const ID_JPEG_QUALITY = 0.7;

const maxPdfPages = 2;
const pageGap = 8;
const jpegBackground = "#ffffff";

const prepared = new WeakSet<File>();

export class IdDocumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IdDocumentError";
  }
}

const unreadable = "That file could not be read. Upload a photo or PDF.";
const locked = "That PDF is password-protected. Upload a photo or an unlocked PDF.";

export function idDocumentErrorMessage(error: unknown): string {
  return error instanceof IdDocumentError ? error.message : unreadable;
}

function isPdf(file: File): boolean {
  return file.type === "application/pdf" || /\.pdf$/i.test(file.name);
}

function pdfjsPublicBase(): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${base}/pdfjs`;
}

function canvasToJpeg(canvas: HTMLCanvasElement, name: string): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new IdDocumentError(unreadable));
          return;
        }
        if (blob.size > maxIdBytes) {
          reject(new IdDocumentError("That file is larger than 5 MB."));
          return;
        }
        const file = new File([blob], name, { type: "image/jpeg", lastModified: Date.now() });
        prepared.add(file);
        resolve(file);
      },
      "image/jpeg",
      ID_JPEG_QUALITY,
    );
  });
}

async function imageToJpeg(file: File, type: IdDocumentType): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new IdDocumentError(unreadable);
  }
  try {
    const width = Math.max(1, Math.min(ID_IMAGE_WIDTH, bitmap.width));
    const height = Math.max(1, Math.round((bitmap.height * width) / bitmap.width));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new IdDocumentError(unreadable);
    ctx.fillStyle = jpegBackground;
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);
    return canvasToJpeg(canvas, `${type}.jpg`);
  } finally {
    bitmap.close();
  }
}

async function pdfToJpeg(file: File, type: IdDocumentType): Promise<File> {
  const pdfjs = await import("pdfjs-dist");
  const base = pdfjsPublicBase();
  pdfjs.GlobalWorkerOptions.workerSrc = `${base}/pdf.worker.min.js`;
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: `${base}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${base}/standard_fonts/`,
    useWasm: false,
    verbosity: pdfjs.VerbosityLevel.ERRORS,
  });
  try {
    const pdf = await task.promise;
    const count = Math.min(pdf.numPages, maxPdfPages);
    if (count < 1) throw new IdDocumentError(unreadable);
    const pages: HTMLCanvasElement[] = [];
    for (let number = 1; number <= count; number += 1) {
      pages.push(await renderPdfPage(pdf, number));
    }
    const gap = pages.length > 1 ? pageGap : 0;
    const width = Math.max(...pages.map((page) => page.width));
    const height = pages.reduce((sum, page) => sum + page.height, 0) + gap * (pages.length - 1);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new IdDocumentError(unreadable);
    ctx.fillStyle = jpegBackground;
    ctx.fillRect(0, 0, width, height);
    let y = 0;
    for (const page of pages) {
      ctx.drawImage(page, Math.round((width - page.width) / 2), y);
      y += page.height + gap;
    }
    return await canvasToJpeg(canvas, `${type}.jpg`);
  } catch (error) {
    if (error instanceof IdDocumentError) throw error;
    if (error instanceof pdfjs.PasswordException) throw new IdDocumentError(locked);
    throw new IdDocumentError(unreadable);
  } finally {
    await task.destroy().catch(() => undefined);
  }
}

async function renderPdfPage(pdf: import("pdfjs-dist").PDFDocumentProxy, number: number): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(number);
  try {
    const unscaled = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: ID_IMAGE_WIDTH / unscaled.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new IdDocumentError(unreadable);
    ctx.fillStyle = jpegBackground;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, viewport }).promise;
    return canvas;
  } finally {
    page.cleanup();
  }
}

/** One JPEG per ID type. Photos keep their shape. A PDF keeps its first two pages, stacked. */
export async function prepareIdDocument(file: File, type: IdDocumentType): Promise<File> {
  if (prepared.has(file)) return file;
  if (typeof document === "undefined") throw new IdDocumentError(unreadable);
  return isPdf(file) ? pdfToJpeg(file, type) : imageToJpeg(file, type);
}
