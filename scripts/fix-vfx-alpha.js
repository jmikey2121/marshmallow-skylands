/* eslint-disable no-console */

// Ensures generated VFX sprites have a transparent background.
// The current FAL generation produces PNGs without alpha, which renders as a square.
//
// Usage:
//   node scripts/fix-vfx-alpha.js
//
// This does a simple background key based on the average corner color.

const fs = require("node:fs");
const path = require("node:path");
const { ensureAlphaForPngFile } = require("./vfx-alpha");

const ASSET_ROOT = path.join(process.cwd(), "public", "generated", "assets");
const DIRS = [
  { name: "vfx", dir: path.join(ASSET_ROOT, "vfx"), fileRe: /^vfx_.*\.png$/i },
  // Note: assets are stored as collectible_XX_*.png (singular prefix)
  { name: "collectibles", dir: path.join(ASSET_ROOT, "collectibles"), fileRe: /^collectible_.*\.png$/i },
  // UI icons are used in HTML <img>; ensure transparent backgrounds.
  { name: "ui", dir: path.join(ASSET_ROOT, "ui"), fileRe: /^ui_.*\.png$/i },
  // Character selection previews (outside assets/) are also PNGs that should be transparent.
  { name: "characters", dir: path.join(process.cwd(), "public", "generated", "characters"), fileRe: /^char_.*\.png$/i },
];

function ensureAlphaForFile(filePath) {
  // More aggressive keying for soft VFX puffs to avoid a faint square background.
  // Use force=true so we can improve previously processed files without making
  // any pixels less transparent.
  if (filePath.includes(`${path.sep}vfx${path.sep}`)) {
    const baseName = path.basename(filePath);
    // These two tend to have a stronger background wash that reads as a square.
    if (baseName === "vfx_14_land_dust.png") {
      return ensureAlphaForPngFile(filePath, { t0: 24, t1: 92, force: true });
    }
    if (baseName === "vfx_16_collect_burst.png") {
      return ensureAlphaForPngFile(filePath, { t0: 20, t1: 86, force: true });
    }

    return ensureAlphaForPngFile(filePath, { t0: 14, t1: 58, force: true });
  }
  if (filePath.includes(`${path.sep}ui${path.sep}`) || filePath.includes(`${path.sep}characters${path.sep}`)) {
    return ensureAlphaForPngFile(filePath, { t0: 12, t1: 80, force: true });
  }
  return ensureAlphaForPngFile(filePath, { t0: 10, t1: 70, force: true });
}

function main() {
  let total = 0;
  let changedTotal = 0;

  for (const entry of DIRS) {
    if (!fs.existsSync(entry.dir)) {
      console.warn(`[skip] missing dir: ${path.relative(process.cwd(), entry.dir)}`);
      continue;
    }

    const files = fs
      .readdirSync(entry.dir)
      .filter((f) => entry.fileRe.test(f))
      .map((f) => path.join(entry.dir, f));

    let changedCount = 0;
    for (const f of files) {
      const res = ensureAlphaForFile(f);
      total++;
      if (res.changed) {
        changedCount++;
        changedTotal++;
        console.log(
          `[alpha] ${path.relative(process.cwd(), f)} bg=(${res.bg.r.toFixed(1)},${res.bg.g.toFixed(1)},${res.bg.b.toFixed(1)})`
        );
      }
    }

    console.log(`[ok] ${entry.name}: updated ${changedCount}/${files.length}`);
  }

  console.log(`[ok] updated ${changedTotal}/${total} sprite assets`);
}

main();
