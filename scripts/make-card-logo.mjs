// Makes assets/img/freelink-wordmark.png: just the blue "FreeLink" wordmark (with the graduate
// icon) cropped from assets/img/freelink-logo.png, trimmed and scaled to a small height for the
// board cards. Plain Node (zlib), no dependencies. Re-run if the logo changes:
//   node scripts/make-card-logo.mjs [height=48]
import { readFileSync, writeFileSync } from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'assets/img/freelink-logo.png');
const OUT = path.join(ROOT, 'assets/img/freelink-wordmark.png');
const TARGET_H = Number(process.argv[2]) || 48;   // 2x for a ~24px display height

// ---- decode (8-bit RGBA, non-interlaced only: what freelink-logo.png is)
const buf = readFileSync(SRC);
let pos = 8, width, height, idat = [];
while (pos < buf.length) {
  const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
  if (type === 'IHDR') {
    width = data.readUInt32BE(0); height = data.readUInt32BE(4);
    if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) throw new Error('expected 8-bit RGBA, non-interlaced PNG');
  } else if (type === 'IDAT') idat.push(data);
  else if (type === 'IEND') break;
  pos += 12 + len;
}
const raw = zlib.inflateSync(Buffer.concat(idat));
const bpp = 4, stride = width * bpp, px = Buffer.alloc(height * stride);
for (let y = 0; y < height; y++) {
  const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
  for (let x = 0; x < stride; x++) {
    const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = y && x >= bpp ? px[(y - 1) * stride + x - bpp] : 0;
    let v = line[x];
    if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
    else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
    px[y * stride + x] = v & 255;
  }
}

// ---- find the blue wordmark: opaque pixels that are clearly blue (skips the black "Tuition")
const isBlue = (i) => px[i + 3] > 40 && px[i + 2] > 150 && px[i + 2] - px[i] > 80;
let x0 = width, y0 = height, x1 = -1, y1 = -1;
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  if (isBlue(y * stride + x * bpp)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
}
const pad = 4; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(width - 1, x1 + pad); y1 = Math.min(height - 1, y1 + pad);
const cw = x1 - x0 + 1, ch = y1 - y0 + 1;

// ---- scale down with an area (box) filter, premultiplied alpha; keep only the blue pixels
const scale = TARGET_H / ch, ow = Math.round(cw * scale), oh = TARGET_H, out = Buffer.alloc(ow * oh * 4);
for (let oy = 0; oy < oh; oy++) for (let ox = 0; ox < ow; ox++) {
  const sx0 = x0 + ox / scale, sx1 = x0 + (ox + 1) / scale, sy0 = y0 + oy / scale, sy1 = y0 + (oy + 1) / scale;
  let r = 0, g = 0, b = 0, a = 0, area = 0;
  for (let y = Math.floor(sy0); y < Math.ceil(sy1); y++) for (let x = Math.floor(sx0); x < Math.ceil(sx1); x++) {
    const w = (Math.min(x + 1, sx1) - Math.max(x, sx0)) * (Math.min(y + 1, sy1) - Math.max(y, sy0));
    if (w <= 0) continue;
    const i = y * stride + x * bpp, al = isBlue(i) ? px[i + 3] / 255 : 0;
    r += px[i] * al * w; g += px[i + 1] * al * w; b += px[i + 2] * al * w; a += al * w; area += w;
  }
  const o = (oy * ow + ox) * 4;
  if (a > 0) { out[o] = Math.round(r / a); out[o + 1] = Math.round(g / a); out[o + 2] = Math.round(b / a); }
  out[o + 3] = Math.round((a / area) * 255);
}

// ---- encode PNG
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(ow, 0); ihdr.writeUInt32BE(oh, 4); ihdr[8] = 8; ihdr[9] = 6;
const rows = Buffer.alloc(oh * (ow * 4 + 1));
for (let y = 0; y < oh; y++) { rows[y * (ow * 4 + 1)] = 0; out.copy(rows, y * (ow * 4 + 1) + 1, y * ow * 4, (y + 1) * ow * 4); }
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
writeFileSync(OUT, png);
console.log(`crop ${cw}x${ch} at ${x0},${y0} -> ${ow}x${oh}, ${png.length} bytes -> ${path.relative(ROOT, OUT)}`);
