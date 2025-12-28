/* eslint-disable no-console */

// Converts the generated character concept PNGs into 3D GLBs using fal.ai TripoSR.
//
// Usage:
//   npm run gen:chars3d
//   FORCE=1 npm run gen:chars3d
//
// Requires:
//   One of these in .env (or exported):
//     FAL_KEY | FALAI_API_KEY | FAL_AI_API_KEY | FAL_API_KEY
//
// Inputs:
//   public/generated/characters/char_*.png
//
// Outputs:
//   public/generated/models/characters/char_*.glb
//   public/generated/models/characters/manifest.json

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
const VARIANT = Number.isFinite(Number(process.env.VARIANT))
  ? Math.max(1, Math.min(4, Number(process.env.VARIANT)))
  : 4;

const IN_DIR = path.join(process.cwd(), "public", "generated", "characters");
const OUT_DIR = path.join(process.cwd(), "public", "generated", "models", "characters");
fs.mkdirSync(OUT_DIR, { recursive: true });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function listCharacterPngs() {
  if (!fs.existsSync(IN_DIR)) return [];
  const all = fs.readdirSync(IN_DIR).filter((f) => /^char_\d{2}_.+\.png$/i.test(f));

  // Group variants by base id (strip _vN suffix if present).
  const byBase = new Map();
  for (const file of all) {
    const base = file.replace(/_v\d+\.png$/i, ".png");
    const list = byBase.get(base) ?? [];
    list.push(file);
    byBase.set(base, list);
  }

  const selected = [];
  for (const [baseFile, variants] of byBase.entries()) {
    const desired = baseFile.replace(/\.png$/i, `_v${VARIANT}.png`);
    if (variants.includes(desired)) {
      selected.push(desired);
      continue;
    }
    // Fallback: prefer the non-variant base file if it exists.
    if (variants.includes(baseFile)) {
      selected.push(baseFile);
      continue;
    }
    // Otherwise pick highest-numbered variant available.
    const best = variants
      .slice()
      .sort((a, b) => {
        const va = /_v(\d+)\.png$/i.exec(a);
        const vb = /_v(\d+)\.png$/i.exec(b);
        const na = va ? Number(va[1]) : 0;
        const nb = vb ? Number(vb[1]) : 0;
        return nb - na;
      })[0];
    selected.push(best);
  }

  return selected.sort((a, b) => a.localeCompare(b));
}

function withBackoff({ retries = 4, baseMs = 750, maxMs = 10_000 } = {}) {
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
  if (!url || typeof url !== "string" || !/^https?:\/\//.test(url)) {
    throw new Error(`Unexpected download url: ${String(url).slice(0, 120)}`);
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download (${res.status}) ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outFile, buf);
}

async function main() {
  const { fal } = await import("@fal-ai/client");
  fal.config({ credentials: FAL_KEY });

  const endpointId = "fal-ai/triposr";
  const files = listCharacterPngs();

  if (!files.length) {
    console.error(`No character PNGs found in ${path.relative(process.cwd(), IN_DIR)}`);
    process.exit(1);
  }

  console.log(`Converting ${files.length} PNGs -> GLB using ${endpointId}`);
  console.log(`IN:  ${path.relative(process.cwd(), IN_DIR)}`);
  console.log(`OUT: ${path.relative(process.cwd(), OUT_DIR)}`);
  console.log(`FORCE=${FORCE ? "1" : "0"}`);
  console.log(`VARIANT=${VARIANT}`);

  const manifest = {
    generatedAt: new Date().toISOString(),
    endpointId,
    items: [],
  };

  const runWithBackoff = withBackoff({ retries: 4, baseMs: 900, maxMs: 12_000 });

  for (let i = 0; i < files.length; i++) {
    const fileName = files[i];
    const inPath = path.join(IN_DIR, fileName);

    const baseId = fileName.replace(/\.png$/i, "").replace(/_v\d+$/i, "");
    const outFile = path.join(OUT_DIR, `${baseId}.glb`);

    if (!FORCE && fs.existsSync(outFile)) {
      console.log(`[skip] ${path.relative(process.cwd(), outFile)}`);
      manifest.items.push({
        id: baseId,
        sourcePng: `generated/characters/${fileName}`,
        glb: `generated/models/characters/${baseId}.glb`,
        skipped: true,
      });
      continue;
    }

    console.log(`[gen] ${i + 1}/${files.length} ${fileName}`);

    const imageBuffer = fs.readFileSync(inPath);
    const imageFile = new File([imageBuffer], fileName, { type: "image/png" });

    const glbUrl = await runWithBackoff(async () => {
      const imageUrl = await fal.storage.upload(imageFile);
      const result = await fal.subscribe(endpointId, {
        input: {
          image_url: imageUrl,
          output_format: "glb",
          do_remove_background: true,
        },
        logs: true,
      });

      const url = result?.data?.model_mesh?.url;
      if (!url) {
        throw new Error(`Missing model_mesh.url in result for ${fileName}`);
      }
      return url;
    });

    await downloadToFile(glbUrl, outFile);

    console.log(`[ok]  ${path.relative(process.cwd(), outFile)}`);

    manifest.items.push({
      id: baseId,
      sourcePng: `generated/characters/${fileName}`,
      glb: `generated/models/characters/${baseId}.glb`,
    });

    // Be polite with the queue; TripoSR is heavier.
    if (i < files.length - 1) await sleep(750);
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
