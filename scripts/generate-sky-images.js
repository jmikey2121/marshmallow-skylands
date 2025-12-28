/* eslint-disable no-console */

// Generates cute pastel candy sky PNGs for levels l1..l10 using OpenAI's image model.
//
// Usage:
//   npm run gen:sky
//   FORCE=1 npm run gen:sky
//
// Requires:
//   OPENAI_API_KEY in .env (or exported in env)
//
// Output:
//   public/generated/sky/sky_l1.png ... sky_l10.png

require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

const API_KEY = process.env.OPENAI_API_KEY;
if (!API_KEY) {
  console.error("Missing OPENAI_API_KEY (set it in .env)");
  process.exit(1);
}

const FORCE = process.env.FORCE === "1" || process.env.FORCE === "true";

const OUT_DIR = path.join(process.cwd(), "public", "generated", "sky");
fs.mkdirSync(OUT_DIR, { recursive: true });

const levels = [
  { id: "l1", title: "Sugar Steps" },
  { id: "l2", title: "Candy Drift" },
  { id: "l3", title: "Gelatin Gauntlet" },
  { id: "l4", title: "Sprinkle Sprints" },
  { id: "l5", title: "Cocoa Crossing" },
  { id: "l6", title: "Rotary Rings" },
  { id: "l7", title: "Marshmallow Mirage" },
  { id: "l8", title: "Candy Canyon" },
  { id: "l9", title: "Skyline Switchbacks" },
  { id: "l10", title: "Final Fondant" },
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function generateOne(levelId, title) {
  const m = /^l(\d+)$/.exec(levelId);
  const n = m ? Number(m[1]) : NaN;
  if (!Number.isFinite(n)) throw new Error(`Unexpected level id: ${levelId}`);

  const outFile = path.join(OUT_DIR, `sky_l${n}.png`);
  if (!FORCE && fs.existsSync(outFile)) {
    console.log(`[skip] ${levelId} -> ${path.relative(process.cwd(), outFile)}`);
    return;
  }

  const prompt = [
    "Cute pastel candy sky background for a cozy 3D platformer.",
    `Level theme: ${title}.`,
    "Soft gradients, fluffy clouds, gentle sparkles, marshmallow/cotton-candy vibe.",
    "No text, no logos, no characters, no UI, no borders.",
    "Wide background art suitable as a skybox/scene background.",
    "High quality, clean shapes, dreamy lighting.",
  ].join(" ");

  console.log(`[gen] ${levelId} (${title})`);

  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-image-1",
      prompt,
      size: "1536x1024",
      n: 1,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`OpenAI error ${res.status}: ${text.slice(0, 2000)}`);
  }

  const json = await res.json();
  const first = json?.data?.[0];
  const b64 = first?.b64_json ?? first?.b64 ?? first?.base64;
  if (b64 && typeof b64 === "string") {
    fs.writeFileSync(outFile, Buffer.from(b64, "base64"));
  } else if (first?.url && typeof first.url === "string") {
    const imgRes = await fetch(first.url);
    if (!imgRes.ok) {
      throw new Error(`Failed to fetch image URL (${imgRes.status}) for ${levelId}`);
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    fs.writeFileSync(outFile, buf);
  } else {
    throw new Error(`Unexpected response format for ${levelId}`);
  }

  console.log(`[ok]  ${path.relative(process.cwd(), outFile)}`);
}

async function main() {
  console.log(`Generating sky PNGs into ${path.relative(process.cwd(), OUT_DIR)}`);
  console.log(`FORCE=${FORCE ? "1" : "0"}`);

  for (let i = 0; i < levels.length; i++) {
    const { id, title } = levels[i];
    try {
      await generateOne(id, title);
    } catch (err) {
      console.error(`[fail] ${id}:`, err?.message ?? err);
      process.exitCode = 1;
      break;
    }

    // Small delay to be polite with rate limits.
    if (i < levels.length - 1) await sleep(350);
  }

  if (!process.exitCode) {
    console.log("Done. To enable in dev:");
    console.log("  NEXT_PUBLIC_SKY_ART=ai npm run dev");
  }
}

main();
