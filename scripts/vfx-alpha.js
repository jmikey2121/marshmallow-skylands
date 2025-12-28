/* eslint-disable no-console */

const fs = require("node:fs");
const { PNG } = require("pngjs");

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function colorDist(r, g, b, br, bg, bb) {
  const dr = r - br;
  const dg = g - bg;
  const db = b - bb;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function avgCornerColor(png, sample = 16) {
  const w = png.width;
  const h = png.height;
  const corners = [
    [0, 0],
    [w - sample, 0],
    [0, h - sample],
    [w - sample, h - sample],
  ];

  let tr = 0;
  let tg = 0;
  let tb = 0;
  let n = 0;

  for (const [sx, sy] of corners) {
    const x0 = Math.max(0, sx);
    const y0 = Math.max(0, sy);
    const x1 = Math.min(w, x0 + sample);
    const y1 = Math.min(h, y0 + sample);

    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (w * y + x) << 2;
        const a = png.data[i + 3];
        if (a < 250) continue;
        tr += png.data[i];
        tg += png.data[i + 1];
        tb += png.data[i + 2];
        n++;
      }
    }
  }

  if (!n) return { r: 255, g: 255, b: 255 };
  return { r: tr / n, g: tg / n, b: tb / n };
}

function quantizeChannel(v, q) {
  // q buckets per channel.
  const step = 256 / q;
  return Math.max(0, Math.min(q - 1, Math.floor(v / step)));
}

function estimateBorderBgColor(png, opts = {}) {
  // Robust background estimation:
  // many sprites touch corners, so corner averaging can sample the subject.
  // Instead, pick the most common (quantized) color along the border.
  const border = typeof opts.border === "number" ? opts.border : 10;
  const stride = typeof opts.stride === "number" ? opts.stride : 2;
  const q = typeof opts.quantize === "number" ? opts.quantize : 16;

  const w = png.width;
  const h = png.height;
  const counts = new Map();

  const add = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (w * y + x) << 2;
    const a = png.data[i + 3];
    if (a < 250) return;
    const r = png.data[i];
    const g = png.data[i + 1];
    const b = png.data[i + 2];
    const rq = quantizeChannel(r, q);
    const gq = quantizeChannel(g, q);
    const bq = quantizeChannel(b, q);
    const key = `${rq},${gq},${bq}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  };

  const x0 = 0;
  const x1 = w - 1;
  const y0 = 0;
  const y1 = h - 1;
  const b0 = Math.max(1, Math.min(border, Math.floor(Math.min(w, h) / 4)));

  // Top/bottom strips.
  for (let y = y0; y < Math.min(h, y0 + b0); y += stride) {
    for (let x = 0; x < w; x += stride) add(x, y);
  }
  for (let y = Math.max(0, y1 - b0 + 1); y <= y1; y += stride) {
    for (let x = 0; x < w; x += stride) add(x, y);
  }
  // Left/right strips.
  for (let x = x0; x < Math.min(w, x0 + b0); x += stride) {
    for (let y = 0; y < h; y += stride) add(x, y);
  }
  for (let x = Math.max(0, x1 - b0 + 1); x <= x1; x += stride) {
    for (let y = 0; y < h; y += stride) add(x, y);
  }

  if (!counts.size) return null;
  let bestKey = null;
  let bestCount = -1;
  for (const [k, c] of counts.entries()) {
    if (c > bestCount) {
      bestCount = c;
      bestKey = k;
    }
  }
  if (!bestKey) return null;

  const [rq, gq, bq] = bestKey.split(",").map((s) => Number(s));
  const step = 256 / q;
  return {
    r: rq * step + step * 0.5,
    g: gq * step + step * 0.5,
    b: bq * step + step * 0.5,
  };
}

function ensureAlphaForPngBuffer(buf, opts = {}) {
  const { sample = 18, t0 = 6, t1 = 70, force = false } = opts;
  const png = PNG.sync.read(buf);

  const bg = estimateBorderBgColor(png) ?? avgCornerColor(png, sample);

  let changed = false;

  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      const i = (png.width * y + x) << 2;
      const r = png.data[i];
      const g = png.data[i + 1];
      const b = png.data[i + 2];
      const a = png.data[i + 3];

      // If the source already has alpha, keep it unless we're forcing a re-key.
      // In force mode, never make anything *less* transparent (avoid reintroducing backgrounds).
      if (!force && a !== 255) continue;
      if (force && a === 0) continue;

      const d = colorDist(r, g, b, bg.r, bg.g, bg.b);
      const alpha = clamp01((d - t0) / (t1 - t0));
      const computedA = Math.round(alpha * 255);
      const outA = force && a !== 255 ? Math.min(a, computedA) : computedA;

      if (outA !== a) {
        changed = true;
        png.data[i + 3] = outA;

        // Reduce edge halos.
        if (outA < 12) {
          png.data[i] = 0;
          png.data[i + 1] = 0;
          png.data[i + 2] = 0;
        }
      }
    }
  }

  if (!changed) return { changed: false, bg, buffer: buf };

  const out = PNG.sync.write(png, { colorType: 6 });
  return { changed: true, bg, buffer: out };
}

function ensureAlphaForPngFile(filePath, opts) {
  const input = fs.readFileSync(filePath);
  const res = ensureAlphaForPngBuffer(input, opts);
  if (res.changed) fs.writeFileSync(filePath, res.buffer);
  return res;
}

module.exports = {
  ensureAlphaForPngBuffer,
  ensureAlphaForPngFile,
};
