/**
 * Tab/app icons: colour XD mark only, circular, transparent (no square fill).
 * Share image stays the colour mark on white for crawlers.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(join(root, "public/brand/logo.svg"), "utf8");
const white = { r: 255, g: 255, b: 255, alpha: 1 };

async function circleMark(size) {
  const mark = await sharp(Buffer.from(source)).resize(size, size).ensureAlpha().png().toBuffer();
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`,
    ),
  )
    .png()
    .toBuffer();
  return sharp(mark)
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}

async function shareMark(size, padRatio) {
  const pad = Math.round(size * padRatio);
  const inner = Math.max(1, size - pad * 2);
  const mark = await sharp(Buffer.from(source)).resize(inner, inner).png().toBuffer();
  return sharp({
    create: { width: size, height: size, channels: 4, background: white },
  })
    .composite([{ input: mark, left: pad, top: pad }])
    .png()
    .toBuffer();
}

const outputs = [
  { file: "public/apple-touch-icon.png", size: 180, kind: "circle" },
  { file: "public/icons/icon-192.png", size: 192, kind: "circle" },
  { file: "public/icons/icon-512.png", size: 512, kind: "circle" },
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

copyFileSync(join(root, "public/brand/logo.svg"), join(root, "public/favicon.svg"));

const faviconImages = [];
for (const size of faviconSizes) {
  faviconImages.push({ size, buffer: await circleMark(size) });
}
writeFileSync(join(root, "public/favicon.ico"), icoFromPngs(faviconImages));

for (const output of outputs) {
  const file = join(root, output.file);
  mkdirSync(dirname(file), { recursive: true });
  const buffer = output.kind === "share" ? await shareMark(output.size, 0.08) : await circleMark(output.size);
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
      svg: "public/favicon.svg",
      png: outputs.map((item) => item.file),
    },
    null,
    2,
  ),
);
