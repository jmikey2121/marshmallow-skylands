/* eslint-disable no-console */

// Batch-generates marshmallow/candy themed 2D game assets using fal.ai.
//
// Models:
// - Bulk: fal-ai/flux/schnell (cheap + fast)
// - Hero props: fal-ai/flux-pro/kontext/text-to-image
//
// Usage:
//   npm run gen:assets
//   CATEGORY=platforms LIMIT=5 npm run gen:assets
//   CATEGORY=collectibles,hazards VARIANTS=2 FORCE=1 npm run gen:assets
//
// Env:
//   FORCE=1           overwrite existing files
//   LIMIT=10          generate only first N filtered items
//   CATEGORY=a,b      only these categories
//   MODEL=schnell     only this model (schnell|kontext)
//   VARIANTS=1..4     number of images per asset
//   DRY_RUN=1         print what would be generated, do not call API
//
// Requires one of:
//   FAL_KEY | FALAI_API_KEY | FAL_AI_API_KEY | FAL_API_KEY

require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

const { buildAssetPlan } = require("./asset-plan");
const { ensureAlphaForPngFile } = require("./vfx-alpha");

const FAL_KEY =
  process.env.FAL_KEY ||
  process.env.FALAI_API_KEY ||
  process.env.FAL_AI_API_KEY ||
  process.env.FAL_API_KEY;

if (!FAL_KEY) {
  console.error(
    "Missing Fal credentials. Set one of: FAL_KEY, FALAI_API_KEY, FAL_AI_API_KEY, FAL_API_KEY in .env"
  );
  process.exit(1);
}

const FORCE = process.env.FORCE === "1" || process.env.FORCE === "true";
const DRY_RUN = process.env.DRY_RUN === "1" || process.env.DRY_RUN === "true";
const LIMIT = Number.isFinite(Number(process.env.LIMIT)) ? Number(process.env.LIMIT) : null;
const VARIANTS = Number.isFinite(Number(process.env.VARIANTS))
  ? Math.max(1, Math.min(4, Number(process.env.VARIANTS)))
  : 1;

const CATEGORY = (process.env.CATEGORY || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const MODEL = (process.env.MODEL || "").trim();

const OUT_ROOT = path.join(process.cwd(), "public", "generated", "assets");
fs.mkdirSync(OUT_ROOT, { recursive: true });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function assertUrl(url) {
  if (!url || typeof url !== "string" || !/^https?:\/\//.test(url)) {
    throw new Error(`Unexpected image url: ${String(url).slice(0, 120)}`);
  }
}

async function downloadToFile(url, outFile) {
  assertUrl(url);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download image (${res.status})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outFile, buf);
}

function withBackoff({ retries = 4, baseMs = 600, maxMs = 10_000 } = {}) {
  return async (fn) => {
    let lastErr;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await fn(attempt);
      } catch (err) {
        lastErr = err;
        const isLast = attempt === retries;
        if (isLast) break;
        const delay = Math.min(maxMs, baseMs * 2 ** attempt);
        console.warn(
          `[retry] attempt ${attempt + 1}/${retries} after ${delay}ms: ${err?.message ?? err}`
        );
        await sleep(delay);
      }
    }
    throw lastErr;
  };
}

function isKontextAspectRatio(size) {
  return typeof size === "string" && /^\d+:\d+$/.test(size);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function pickEndpoint(model) {
  if (model === "kontext") return "fal-ai/flux-pro/kontext/text-to-image";
  return "fal-ai/flux/schnell";
}

async function main() {
  const plan = buildAssetPlan();

  let items = plan;

  if (CATEGORY.length) {
    const set = new Set(CATEGORY);
    items = items.filter((x) => set.has(x.category));
  }

  if (MODEL) {
    const m = MODEL.toLowerCase();
    if (m !== "schnell" && m !== "kontext") {
      throw new Error(`Invalid MODEL=${MODEL}. Use schnell|kontext.`);
    }
    items = items.filter((x) => x.model === m);
  }

  const maxCount = LIMIT ? Math.max(0, Math.min(items.length, LIMIT)) : items.length;
  items = items.slice(0, maxCount);

  console.log(`Asset plan items: ${plan.length}`);
  console.log(`Filtered items:   ${items.length}`);
  if (CATEGORY.length) console.log(`CATEGORY=${CATEGORY.join(",")}`);
  if (MODEL) console.log(`MODEL=${MODEL}`);
  if (LIMIT) console.log(`LIMIT=${LIMIT}`);
  console.log(`VARIANTS=${VARIANTS}`);
  console.log(`FORCE=${FORCE ? "1" : "0"}`);
  console.log(`DRY_RUN=${DRY_RUN ? "1" : "0"}`);
  console.log(`OUT=${path.relative(process.cwd(), OUT_ROOT)}`);

  if (!items.length) {
    console.log("Nothing to do.");
    return;
  }

  const { fal } = await import("@fal-ai/client");
  fal.config({ credentials: FAL_KEY });

  const runWithBackoff = withBackoff({ retries: 4, baseMs: 700, maxMs: 12_000 });

  const manifestPath = path.join(OUT_ROOT, "manifest.json");

  // IMPORTANT: Keep the full manifest stable.
  // Partial runs (CATEGORY/LIMIT) should update only a subset, not wipe other assets.
  /** @type {any} */
  const existing = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
    : null;

  /** @type {Map<string, any>} */
  const byId = new Map();
  const existingItems = Array.isArray(existing?.items) ? existing.items : [];
  for (const it of existingItems) {
    const id = String(it?.id || "").trim();
    if (!id) continue;
    byId.set(id, it);
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    variants: VARIANTS,
    filters: {
      category: CATEGORY.length ? CATEGORY : null,
      model: MODEL || null,
      limit: LIMIT || null,
    },
    items: existingItems,
  };

  function writeManifest() {
    manifest.items = Array.from(byId.values()).sort((a, b) => String(a.id).localeCompare(String(b.id)));
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  }

  // Write an initial manifest header immediately so long runs always leave breadcrumbs.
  writeManifest();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    const outDir = path.join(OUT_ROOT, item.category);
    ensureDir(outDir);

    const endpointId = pickEndpoint(item.model);
    const outBase = path.join(outDir, item.id);

    console.log(`[gen] ${i + 1}/${items.length} ${item.category}/${item.id} (${item.model})`);

    if (DRY_RUN) {
      byId.set(item.id, {
        id: item.id,
        category: item.category,
        model: item.model,
        endpointId,
        outputs: Array.from({ length: VARIANTS }, (_, v) => ({
          png: `generated/assets/${item.category}/${item.id}${VARIANTS > 1 ? `_v${v + 1}` : ""}.png`,
          skipped: false,
          dryRun: true,
        })),
      });
      writeManifest();
      continue;
    }

    const desiredFiles = Array.from({ length: VARIANTS }, (_, v) => `${outBase}${VARIANTS > 1 ? `_v${v + 1}` : ""}.png`);

    const allExist = desiredFiles.every((f) => fs.existsSync(f));
    if (!FORCE && allExist) {
      console.log(`[skip] ${item.id} (all variants exist)`);
      byId.set(item.id, {
        id: item.id,
        category: item.category,
        model: item.model,
        endpointId,
        skipped: true,
        outputs: desiredFiles.map((f, v) => ({
          png: `generated/assets/${item.category}/${path.basename(f)}`,
          variant: v + 1,
        })),
      });
      writeManifest();
      continue;
    }

    const seedBase = 2025122800 + i * 10;

    const result = await runWithBackoff(async () => {
      if (item.model === "kontext") {
        const aspect = isKontextAspectRatio(item.size) ? item.size : "1:1";
        return await fal.subscribe(endpointId, {
          input: {
            prompt: item.prompt,
            aspect_ratio: aspect,
            output_format: "png",
            num_images: VARIANTS,
            guidance_scale: 4.0,
            enhance_prompt: false,
            seed: seedBase,
          },
          logs: true,
        });
      }

      // schnell
      /** @type {any} */
      const imageSize = item.size && !isKontextAspectRatio(item.size) ? item.size : "square_hd";
      return await fal.subscribe(endpointId, {
        input: {
          prompt: item.prompt,
          image_size: imageSize,
          output_format: "png",
          num_images: VARIANTS,
          num_inference_steps: 4,
          guidance_scale: 3.5,
          seed: seedBase,
        },
        logs: true,
      });
    });

    const images = Array.isArray(result?.data?.images) ? result.data.images : [];
    if (!images.length) throw new Error(`No images returned for ${item.id}`);

    const outRecords = [];

    for (let v = 0; v < Math.min(VARIANTS, images.length); v++) {
      const imageUrl = images[v]?.url;
      const outFile = desiredFiles[v];

      if (!FORCE && fs.existsSync(outFile)) {
        console.log(`[skip] ${path.relative(process.cwd(), outFile)}`);
        outRecords.push({
          png: `generated/assets/${item.category}/${path.basename(outFile)}`,
          variant: v + 1,
          skipped: true,
        });
        continue;
      }

      await downloadToFile(imageUrl, outFile);

      // Sprite-like categories are used as billboards/icons and should be transparent.
      // FAL often returns PNGs without alpha; post-process to remove background.
      if (item.category === "vfx" || item.category === "collectibles") {
        try {
          if (item.category === "vfx") {
            ensureAlphaForPngFile(outFile, { t0: 14, t1: 58 });
          } else {
            ensureAlphaForPngFile(outFile, { t0: 10, t1: 70 });
          }
        } catch (err) {
          console.warn(`[warn] failed to add alpha for ${item.id}: ${err?.message ?? err}`);
        }
      }
      console.log(`[ok]  ${path.relative(process.cwd(), outFile)}`);

      outRecords.push({
        png: `generated/assets/${item.category}/${path.basename(outFile)}`,
        variant: v + 1,
      });
    }

    byId.set(item.id, {
      id: item.id,
      category: item.category,
      model: item.model,
      endpointId,
      prompt: item.prompt,
      seed: result?.data?.seed ?? seedBase,
      outputs: outRecords,
    });

    writeManifest();

    // Slight delay for politeness.
    if (i < items.length - 1) await sleep(item.model === "kontext" ? 350 : 200);
  }

  console.log(`[ok]  ${path.relative(process.cwd(), manifestPath)}`);

  console.log("Done.");
}

main().catch((err) => {
  console.error(err?.stack ?? err);
  process.exit(1);
});
