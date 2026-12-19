/**
 * White tent mark on a Glacier Teal square, from the tent glyph.
 * Writes favicon.ico (16, 32, 48), apple-touch-icon.png (180),
 * and the PWA icons (192, 512). Sharp is Next's optional dependency.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const teal = "#0E6F73";

function tentSvg(size) {
  const pad = size * 0.22;
  const scale = (size - pad * 2) / 28;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${teal}"/>
  <g transform="translate(${pad} ${pad}) scale(${scale})" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M14 6L4.5 22.5h19L14 6Z"/>
    <path d="M12 3.5L14 6l2-2.5M10.5 22.5L14 14.5l3.5 8"/>
  </g>
</svg>`;
}

const outputs = [
  { file: "public/apple-touch-icon.png", size: 180 },
  { file: "public/icons/icon-192.png", size: 192 },
  { file: "public/icons/icon-512.png", size: 512 },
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

async function png(size) {
  return sharp(Buffer.from(tentSvg(size))).png().toBuffer();
}

const faviconImages = [];
for (const size of faviconSizes) {
  faviconImages.push({ size, buffer: await png(size) });
}
const ico = icoFromPngs(faviconImages);
writeFileSync(join(root, "public/favicon.ico"), ico);

for (const output of outputs) {
  const file = join(root, output.file);
  mkdirSync(dirname(file), { recursive: true });
  const buffer = await png(output.size);
  writeFileSync(file, buffer);
  const meta = await sharp(buffer).metadata();
  if (meta.width !== output.size || meta.height !== output.size) {
    throw new Error(`${output.file} is ${meta.width}x${meta.height}`);
  }
}

const icoMeta = [];
let cursor = 6;
for (let index = 0; index < faviconSizes.length; index += 1) {
  const width = ico.readUInt8(cursor) || 256;
  const height = ico.readUInt8(cursor + 1) || 256;
  const bytes = ico.readUInt32LE(cursor + 8);
  icoMeta.push({ width, height, bytes });
  cursor += 16;
}
console.log(JSON.stringify({ favicon: icoMeta, png: outputs.map((item) => item.file) }, null, 2));
