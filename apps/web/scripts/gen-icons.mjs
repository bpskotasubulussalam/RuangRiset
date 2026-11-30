// Rasterizes public/icons/icon.svg into matching PNG assets (192 & 512).
// The vector artwork is kept in this file as source-of-truth geometry so the
// generated PWA icons remain visually aligned with the browser favicon.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/icons');

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function roundedRectSDF(px, py, x, y, w, h, r) {
  const cx = x + w / 2, cy = y + h / 2;
  const qx = Math.abs(px - cx) - (w / 2 - r);
  const qy = Math.abs(py - cy) - (h / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function circleDist(px, py, cx, cy, r) {
  return Math.hypot(px - cx, py - cy) - r;
}

function sample(x, y) {
  const t = (x + y) / 1024;
  let c = [Math.round(247 - 14 * t), Math.round(250 - 10 * t), Math.round(253 - 6 * t), 255];
  const inset = roundedRectSDF(x, y, 44, 44, 424, 424, 104);
  if (inset <= 0) c = [255, 255, 255, 255];
  if (Math.abs(inset) <= 2.5) c = [220, 230, 240, 255];

  if (segDist(x, y, 116, 378, 397, 378) <= 6.5) c = [185, 201, 217, 255];

  const bars = [
    { x: 142, y: 278, w: 58, h: 100, c: [27, 74, 122, 255] },
    { x: 227, y: 220, w: 58, h: 158, c: [225, 132, 47, 255] },
    { x: 312, y: 156, w: 58, h: 222, c: [26, 164, 119, 255] },
  ];
  for (const b of bars) if (roundedRectSDF(x, y, b.x, b.y, b.w, b.h, 18) <= 0) c = b.c;

  if (segDist(x, y, 150, 244, 239, 190) <= 7.5 || segDist(x, y, 239, 190, 353, 120) <= 7.5) c = [24, 66, 111, 255];
  if (segDist(x, y, 365, 120, 393, 120) <= 4.5 || segDist(x, y, 393, 120, 393, 148) <= 4.5) c = [26, 164, 119, 255];

  const dots = [
    { x: 150, y: 244, r: 13, c: [27, 74, 122, 255] },
    { x: 239, y: 190, r: 13, c: [225, 132, 47, 255] },
    { x: 353, y: 120, r: 16, c: [26, 164, 119, 255] },
  ];
  for (const dot of dots) {
    const d = circleDist(x, y, dot.x, dot.y, dot.r + 3.5);
    if (d <= 0) c = [255, 255, 255, 255];
    if (circleDist(x, y, dot.x, dot.y, dot.r) <= 0) c = dot.c;
  }
  return c;
}

function render(size) {
  const ss = 3;
  const big = size * ss;
  const acc = new Float64Array(size * size * 4);
  for (let y = 0; y < big; y++) {
    for (let x = 0; x < big; x++) {
      const c = sample((x + 0.5) / ss * (512 / size), (y + 0.5) / ss * (512 / size));
      const o = (Math.floor(y / ss) * size + Math.floor(x / ss)) * 4;
      for (let k = 0; k < 4; k++) acc[o + k] += c[k] / (ss * ss);
    }
  }
  const rgba = Buffer.alloc(size * size * 4);
  for (let i = 0; i < acc.length; i++) rgba[i] = Math.round(acc[i]);
  return encodePng(size, size, rgba);
}

for (const size of [192, 512]) {
  const file = path.join(outDir, `icon-${size}.png`);
  writeFileSync(file, render(size));
  process.stdout.write(`wrote ${file}\n`);
}
