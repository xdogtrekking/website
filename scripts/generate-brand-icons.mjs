/**
 * App icons: white XD mark on a Glacier Teal square.
 * Share image: colour mark on white.
 * Writes favicon.ico (16, 32, 48), apple-touch-icon.png (180),
 * PWA icons (192, 512), and public/brand/xdog-logo.png (512).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const teal = "#0E6F73";
const source = readFileSync(join(root, "public/brand/logo.svg"), "utf8");

function whiteMark() {
  return source.replace(/fill="#[0-9A-Fa-f]+"/g, 'fill="#FFFFFF"');
}

async function composite(size, svg, background, padRatio) {
  const pad = Math.round(size * padRatio);
  const inner = Math.max(1, size - pad * 2);
  const mark = await sharp(Buffer.from(svg)).resize(inner, inner).png().toBuffer();
  return sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([{ input: mark, left: pad, top: pad }])
    .png()
    .toBuffer();
}

async function appIcon(size) {
  return composite(size, whiteMark(), teal, 0.12);
}

async function shareIcon(size) {
  return composite(size, source, { r: 255, g: 255, b: 255, alpha: 1 }, 0.08);
}

const outputs = [
  { file: "public/apple-touch-icon.png", size: 180, kind: "app" },
  { file: "public/icons/icon-192.png", size: 192, kind: "app" },
  { file: "public/icons/icon-512.png", size: 512, kind: "app" },
  { file: "public/brand/xdog-logo.png", size: 512, kind: "share" },
];

const faviconSizes = [16, 32, 48];

function icoFromPngs(images) {
  const count = images.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  let offset = 6 + 16 * count;
  const entries = [];
  for (const image of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(image.size >= 256 ? 0 : image.size, 0);
    entry.writeUInt8(image.size >= 256 ? 0 : image.size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(image.buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += image.buffer.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.buffer)]);
}

const faviconImages = [];
for (const size of faviconSizes) {
  faviconImages.push({ size, buffer: await appIcon(size) });
}
writeFileSync(join(root, "public/favicon.ico"), icoFromPngs(faviconImages));

for (const output of outputs) {
  const file = join(root, output.file);
  mkdirSync(dirname(file), { recursive: true });
  const buffer = output.kind === "share" ? await shareIcon(output.size) : await appIcon(output.size);
  writeFileSync(file, buffer);
  const meta = await sharp(buffer).metadata();
  if (meta.width !== output.size || meta.height !== output.size) {
    throw new Error(`${output.file} is ${meta.width}x${meta.height}`);
  }
}

console.log(
  JSON.stringify(
    {
      favicon: faviconSizes,
      png: outputs.map((item) => item.file),
    },
    null,
    2,
  ),
);
