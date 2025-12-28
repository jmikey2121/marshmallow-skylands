/* eslint-disable no-console */

// Generates character concept PNGs using fal.ai.
//
// Default: 10 front-facing character concepts suitable as input for image->3D tools.
//
// Usage:
//   npm run gen:chars
//   FORCE=1 npm run gen:chars
//
// Requires:
//   FAL_KEY in .env (or exported in env)
//
// Output:
//   public/generated/characters/char_01.png ... char_10.png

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
const LIMIT = Number.isFinite(Number(process.env.LIMIT)) ? Number(process.env.LIMIT) : null;
const VARIANTS = Number.isFinite(Number(process.env.VARIANTS)) ? Math.max(1, Math.min(4, Number(process.env.VARIANTS))) : 1;

const OUT_DIR = path.join(process.cwd(), "public", "generated", "characters");
fs.mkdirSync(OUT_DIR, { recursive: true });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function pad2(n) {
  return String(n).padStart(2, "0");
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

const STYLE_LOCK = [
  "fantasy cloud platformer game asset",
  "soft pastel colors",
  "rounded shapes",
  "clean silhouette",
  "no outlines",
  "whimsical",
  "mobile-friendly 3D platform game",
  "centered",
  "single character",
  "full body",
  "front view",
  "neutral standing pose",
  "balanced posture",
  "slight knee bend",
  "arms slightly out (T-pose inspired, but relaxed)",
  "isolated subject",
  "plain empty background",
  "transparent background (alpha)",
  "soft studio lighting",
  "feet visible",
  "full body fully in frame",
  "leave a small empty margin under the feet",
  "character only",
  "NO BASE",
  "NO GROUND",
  "NO PLATFORM",
  "NO PEDESTAL",
  "NO STAND",
  "NO SHADOW ON GROUND",
  "NO FLOOR GLOW",
  "no ground contact art",
  "no text",
  "no logos",
  "no UI",
].join(", ");

const HARD_NEGATIVE =
  "IMPORTANT: The character must NOT be standing on anything. The feet must NOT touch any surface. Do NOT include a pedestal, base, platform, cloud, dirt, floor, ground plane, horizon line, shadow disc, ground shadow, or any support object. Background must be empty/transparent.";

// 10 character concepts. Keep them simple and conversion-friendly.
const characters = [
  {
    slug: "unicorn_marshmallow",
    prompt: "cute marshmallow unicorn character, small horn, fluffy mane, tiny hooves",
  },
  {
    slug: "reindeer_cloud",
    prompt: "cute cloud reindeer character, small antlers, button nose, fluffy chest",
  },
  {
    slug: "golden_marshmallow",
    prompt: "cute golden marshmallow knight character, simple candy-armor shapes, friendly face",
  },
  {
    slug: "jelly_blob",
    prompt: "cute jelly blob creature character, translucent candy body, simple facial features",
  },
  {
    slug: "cotton_candy_dragon",
    prompt: "cute tiny cotton-candy dragon character, rounded wings, short tail, friendly smile",
  },
  {
    slug: "sprinkle_bunny",
    prompt: "cute sprinkle bunny character, rounded ears, marshmallow fur texture, pastel sprinkles",
  },
  {
    slug: "star_sprite",
    prompt: "cute star sprite character, simple geometry, glowing star head, small limbs",
  },
  {
    slug: "gumdrop_golem",
    prompt: "cute gumdrop golem character, chunky rounded limbs, gumdrop body segments",
  },
  {
    slug: "muffin_owl",
    prompt: "cute muffin owl character, cupcake body, tiny wings, big eyes, minimal details",
  },
  {
    slug: "peppermint_fox",
    prompt: "cute peppermint fox character, curled tail, candy-cane accent stripes, rounded snout",
  },
];

async function main() {
  // Dynamic import so this script works in CommonJS projects.
  const { fal } = await import("@fal-ai/client");

  fal.config({ credentials: FAL_KEY });

  const endpointId = "fal-ai/flux-pro/kontext/text-to-image";

  console.log(`Generating character PNGs into ${path.relative(process.cwd(), OUT_DIR)}`);
  console.log(`Model: ${endpointId}`);
  console.log(`FORCE=${FORCE ? "1" : "0"}`);
  console.log(`VARIANTS=${VARIANTS}`);

  const maxCount = LIMIT ? Math.max(0, Math.min(characters.length, LIMIT)) : characters.length;
  if (LIMIT) console.log(`LIMIT=${LIMIT}`);

  for (let i = 0; i < maxCount; i++) {
    const idx = i + 1;
    const { slug, prompt } = characters[i];

    const outFileBase = path.join(OUT_DIR, `char_${pad2(idx)}_${slug}`);

    const finalPrompt = `${STYLE_LOCK}, ${prompt}. ${HARD_NEGATIVE}`;

    console.log(`[gen] ${pad2(idx)}/10 ${slug}`);

    const seed = 20250000 + idx;

    const result = await fal.subscribe(endpointId, {
      input: {
        prompt: finalPrompt,
        // Portrait helps ensure full body fits without tempting the model
        // to add a "base" to fill the bottom of a square frame.
        aspect_ratio: "3:4",
        output_format: "png",
        num_images: VARIANTS,
        guidance_scale: 4.5,
        enhance_prompt: false,
        seed,
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === "IN_PROGRESS" && Array.isArray(update.logs)) {
          // Keep it quiet by default; uncomment if you want verbose logs.
          // update.logs.map((l) => l.message).forEach(console.log);
        }
      },
    });

    const images = Array.isArray(result?.data?.images) ? result.data.images : [];
    if (!images.length) throw new Error(`No images returned for ${slug}`);

    for (let v = 0; v < images.length; v++) {
      const imageUrl = images[v]?.url;
      const outFile = `${outFileBase}${VARIANTS > 1 ? `_v${v + 1}` : ""}.png`;

      if (!FORCE && fs.existsSync(outFile)) {
        console.log(`[skip] ${path.relative(process.cwd(), outFile)}`);
        continue;
      }

      await downloadToFile(imageUrl, outFile);
      console.log(`[ok]  ${path.relative(process.cwd(), outFile)}`);
    }

    // Small delay to be polite with rate limits.
    if (i < maxCount - 1) await sleep(250);
  }

  console.log("Done.");
  console.log("Next step (3D): pick your best front-view PNG and run TripoSR on fal-ai/triposr or in your preferred pipeline.");
}

main().catch((err) => {
  console.error(err?.stack ?? err);
  process.exit(1);
});
