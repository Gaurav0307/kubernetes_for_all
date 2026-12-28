'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Precomputed CRC32 lookup table
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Add filter byte 0 before each scanline
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, min = 0, max = 255) {
  return v < min ? min : v > max ? max : v;
}

function blendPixel(rgba, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
  const idx = (y * size + x) * 4;
  const sa = clamp(a, 0, 1);
  const da = rgba[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  rgba[idx] = Math.round((r * sa + rgba[idx] * da * (1 - sa)) / outA);
  rgba[idx + 1] = Math.round((g * sa + rgba[idx + 1] * da * (1 - sa)) / outA);
  rgba[idx + 2] = Math.round((b * sa + rgba[idx + 2] * da * (1 - sa)) / outA);
  rgba[idx + 3] = Math.round(outA * 255);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function drawRoundedRectSDF(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function drawHeptagonHelm(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const scale = maskable ? 0.62 : 0.78;
  const pad = maskable ? 0 : size * 0.03;
  const halfBox = size / 2 - pad;
  const cornerR = maskable ? 0 : size * 0.22;

  // Background gradient (#0b1533 -> #1d4ed8 -> #0ea5e9)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sdf = maskable ? -10 : drawRoundedRectSDF(x + 0.5, y + 0.5, cx, cy, halfBox, halfBox, cornerR);
      if (sdf > 1) continue;
      const alpha = maskable ? 1 : clamp(1 - sdf, 0, 1);

      const t = (x * 0.45 + y * 0.55) / size;
      const r1 = 15, g1 = 36, b1 = 92;   // deep navy
      const r2 = 50, g2 = 108, b2 = 229; // kubernetes blue #326CE5
      const r3 = 14, g3 = 165, b3 = 233; // sky cyan

      let r, g, b;
      if (t < 0.6) {
        const k = t / 0.6;
        r = r1 + (r2 - r1) * k;
        g = g1 + (g2 - g1) * k;
        b = b1 + (b2 - b1) * k;
      } else {
        const k = (t - 0.6) / 0.4;
        r = r2 + (r3 - r2) * k;
        g = g2 + (g3 - g2) * k;
        b = b2 + (b3 - b2) * k;
      }

      // Subtle radial glow from center
      const d = Math.hypot(x - cx, y - cy) / (size * 0.55);
      const glow = Math.max(0, 1 - d) * 32;
      blendPixel(rgba, size, x, y, clamp(r + glow), clamp(g + glow * 1.1), clamp(b + glow * 1.2), alpha);
    }
  }

  // Kubernetes-inspired 7-spoke helm wheel inside a crisp heptagon ring
  const outerR = size * 0.36 * scale / 0.78;
  const ringR = outerR * 0.78;
  const innerR = outerR * 0.28;
  const strokeW = Math.max(2, size * 0.048 * scale / 0.78);
  const spokeW = Math.max(1.8, size * 0.036 * scale / 0.78);

  const spokes = [];
  for (let i = 0; i < 7; i++) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
    spokes.push({
      angle,
      ox: cx + Math.cos(angle) * outerR,
      oy: cy + Math.sin(angle) * outerR,
      rx: cx + Math.cos(angle) * ringR,
      ry: cy + Math.sin(angle) * ringR,
      ix: cx + Math.cos(angle) * innerR,
      iy: cy + Math.sin(angle) * innerR,
    });
  }

  // Heptagon halo ring
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const distC = Math.hypot(px - cx, py - cy);
      if (distC > outerR + strokeW * 1.5) continue;

      // Subtle heptagon outer line
      let minAlpha = 0;

      // Circle wheel ring
      const ringDist = Math.abs(distC - ringR) - strokeW * 0.55;
      if (ringDist < 1) {
        minAlpha = Math.max(minAlpha, clamp(1 - ringDist, 0, 1));
      }

      // Inner hub circle (hollow)
      const hubDist = Math.abs(distC - innerR) - spokeW * 0.58;
      if (hubDist < 1) {
        minAlpha = Math.max(minAlpha, clamp(1 - hubDist, 0, 1));
      }

      // 7 spokes + rounded outer knobs
      for (const s of spokes) {
        const sd = distToSegment(px, py, s.ix, s.iy, s.ox, s.oy) - spokeW * 0.5;
        if (sd < 1) {
          minAlpha = Math.max(minAlpha, clamp(1 - sd, 0, 1));
        }
        const kd = Math.hypot(px - s.ox, py - s.oy) - spokeW * 0.72;
        if (kd < 1) {
          minAlpha = Math.max(minAlpha, clamp(1 - kd, 0, 1));
        }
      }

      if (minAlpha > 0) {
        blendPixel(rgba, size, x, y, 255, 255, 255, minAlpha * 0.98);
      }

      // Center accent dot (soft cyan)
      const centerDot = distC - innerR * 0.44;
      if (centerDot < 1) {
        blendPixel(rgba, size, x, y, 125, 211, 252, clamp(1 - centerDot, 0, 1) * 0.95);
      }
    }
  }

  return encodePNG(size, size, rgba);
}

const outDir = path.resolve(__dirname, '../public/icons');
fs.mkdirSync(outDir, { recursive: true });

const targets = [
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'maskable-512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon.png', size: 180, maskable: true },
];

for (const t of targets) {
  const buf = drawHeptagonHelm(t.size, t.maskable);
  const fullPath = path.join(outDir, t.name);
  fs.writeFileSync(fullPath, buf);
  console.log(`Generated ${t.name} (${t.size}x${t.size}, ${buf.length} bytes)`);
}
