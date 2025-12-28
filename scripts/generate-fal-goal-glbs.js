/* eslint-disable no-console */

// Generates themed 3D goal models (checkpoint flag + finish platform) using fal.ai.
// Pipeline:
//   (1) Text -> image (Flux Schnell)
//   (2) Image -> 3D (TripoSR) -> GLB
//
// Usage:
//   npm run gen:goals3d
//   FORCE=1 npm run gen:goals3d
//   VARIANTS=2 VARIANT=2 npm run gen:goals3d
//
// Env:
//   FORCE=1        overwrite existing outputs
//   VARIANTS=1..4  number of concept images to generate per model
//   VARIANT=1..4   which concept variant to convert to GLB (default: VARIANTS)
//
// Requires one of:
//   FAL_KEY | FALAI_API_KEY | FAL_AI_API_KEY | FAL_API_KEY

require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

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

const VARIANTS = Number.isFinite(Number(process.env.VARIANTS))
  ? Math.max(1, Math.min(4, Number(process.env.VARIANTS)))
  : 1;

const VARIANT = Number.isFinite(Number(process.env.VARIANT))
  ? Math.max(1, Math.min(4, Number(process.env.VARIANT)))
  : Math.min(4, VARIANTS);

const OUT_DIR = path.join(process.cwd(), "public", "generated", "models", "goals");
const CONCEPT_DIR = path.join(OUT_DIR, "concepts");
fs.mkdirSync(CONCEPT_DIR, { recursive: true });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function assertUrl(url) {
  if (!url || typeof url !== "string" || !/^https?:\/\//.test(url)) {
    throw new Error(`Unexpected url: ${String(url).slice(0, 120)}`);
  }
}

function withBackoff({ retries = 4, baseMs = 900, maxMs = 12_000 } = {}) {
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
        console.warn(`[retry] attempt ${attempt + 1}/${retries} after ${delay}ms: ${err?.message ?? err}`);
        await sleep(delay);
      }
    }
    throw lastErr;
  };
}

async function downloadToFile(url, outFile) {
  assertUrl(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download (${res.status}) ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outFile, buf);
}

const ITEMS = [
  {
    id: "checkpoint_flag",
    conceptPrompt:
      "A planted checkpoint flag: a real fabric flag on a pole planted firmly into a puffy marshmallow base (not floating), candy sprinkles around the base, pastel candyland theme, toy-like 3D render, centered, isolated object on pure white background, soft studio lighting, high detail, no text, no watermark",
  },
  {
    id: "finish_platform",
    conceptPrompt:
      "A very grand finish platform: a big white candy castle with a wide marshmallow courtyard/home-yard base (walkable platform), frosting details and sprinkles, toy-like 3D render, centered, isolated object on pure white background, soft studio lighting, high detail, clean silhouette, no characters, no text, no watermark",
  },
];

async function main() {
  const { fal } = await import("@fal-ai/client");
  fal.config({ credentials: FAL_KEY });

  const imgEndpoint = "fal-ai/flux/schnell";
  const meshEndpoint = "fal-ai/triposr";

  console.log(`Generating goal concepts with ${imgEndpoint}`);
  console.log(`Converting to GLB with ${meshEndpoint}`);
  console.log(`OUT: ${path.relative(process.cwd(), OUT_DIR)}`);
  console.log(`FORCE=${FORCE ? "1" : "0"}`);
  console.log(`VARIANTS=${VARIANTS}`);
  console.log(`VARIANT=${VARIANT}`);

  const runWithBackoff = withBackoff({ retries: 4, baseMs: 900, maxMs: 14_000 });

  const manifest = {
    generatedAt: new Date().toISOString(),
    imgEndpoint,
    meshEndpoint,
    variants: VARIANTS,
    selectedVariant: VARIANT,
    items: [],
  };

  for (let i = 0; i < ITEMS.length; i++) {
    const item = ITEMS[i];

    const glbOut = path.join(OUT_DIR, `${item.id}.glb`);
    const conceptBase = path.join(CONCEPT_DIR, item.id);

    if (!FORCE && fs.existsSync(glbOut)) {
      console.log(`[skip] ${path.relative(process.cwd(), glbOut)}`);
      manifest.items.push({ id: item.id, glb: `generated/models/goals/${item.id}.glb`, skipped: true });
      continue;
    }

    console.log(`[gen] ${i + 1}/${ITEMS.length} ${item.id}`);

    // 1) Generate concept PNG(s)
    const seedBase = 2025122800 + i * 100;

    const conceptResult = await runWithBackoff(async () => {
      return await fal.subscribe(imgEndpoint, {
        input: {
          prompt: item.conceptPrompt,
          image_size: "square_hd",
          num_images: VARIANTS,
          output_format: "png",
          seed: seedBase,
        },
        logs: true,
      });
    });

    const conceptUrls = Array.isArray(conceptResult?.data?.images)
      ? conceptResult.data.images.map((x) => x?.url).filter(Boolean)
      : [];

    if (!conceptUrls.length) {
      throw new Error(`Missing images[] in Flux result for ${item.id}`);
    }

    const conceptFiles = [];
    for (let v = 0; v < Math.min(VARIANTS, conceptUrls.length); v++) {
      const outPng = `${conceptBase}${VARIANTS > 1 ? `_v${v + 1}` : ""}.png`;
      await downloadToFile(conceptUrls[v], outPng);
      conceptFiles.push(outPng);
    }

    const selectedPng = VARIANTS > 1 ? `${conceptBase}_v${VARIANT}.png` : `${conceptBase}.png`;
    if (!fs.existsSync(selectedPng)) {
      // Fallback to first generated concept.
      console.warn(`[warn] selected variant not found, falling back to v1 for ${item.id}`);
    }
    const pngToUse = fs.existsSync(selectedPng) ? selectedPng : conceptFiles[0];

    // 2) Convert selected PNG -> GLB
    const imageBuffer = fs.readFileSync(pngToUse);
    const imageFile = new File([imageBuffer], path.basename(pngToUse), { type: "image/png" });

    const glbUrl = await runWithBackoff(async () => {
      const imageUrl = await fal.storage.upload(imageFile);
      const result = await fal.subscribe(meshEndpoint, {
        input: {
          image_url: imageUrl,
          output_format: "glb",
          do_remove_background: true,
        },
        logs: true,
      });

      const url = result?.data?.model_mesh?.url;
      if (!url) throw new Error(`Missing model_mesh.url in TripoSR result for ${item.id}`);
      return url;
    });

    await downloadToFile(glbUrl, glbOut);

    console.log(`[ok]  ${path.relative(process.cwd(), glbOut)}`);

    manifest.items.push({
      id: item.id,
      glb: `generated/models/goals/${item.id}.glb`,
      conceptPng: `generated/models/goals/concepts/${path.basename(pngToUse)}`,
    });

    // Be polite to the queue.
    if (i < ITEMS.length - 1) await sleep(800);
  }

  const manifestPath = path.join(OUT_DIR, "manifest.json");
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`[ok]  ${path.relative(process.cwd(), manifestPath)}`);
  console.log("Done.");
}

main().catch((err) => {
  console.error(err?.stack ?? err);
  process.exit(1);
});
