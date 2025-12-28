/* eslint-disable no-console */

// Centralized prompt plan for marshmallow/candy themed 2D assets.
// This is intentionally code (not JSON) so we can generate a large, consistent
// list via small template arrays.

function pad2(n) {
  return String(n).padStart(2, "0");
}

function makeId(prefix, i, slug) {
  return `${prefix}_${pad2(i)}_${slug}`;
}

const STYLE_LOCK_SPRITE = [
  "fantasy marshmallow cloud platformer game asset",
  "soft pastel colors",
  "rounded shapes",
  "clean silhouette",
  "no outlines",
  "whimsical",
  "mobile-friendly game art",
  "centered",
  "isolated subject",
  "plain empty background",
  "transparent background (alpha)",
  "soft studio lighting",
  "no text",
  "no logos",
  "no watermark",
  "no border",
].join(", ");

const STYLE_LOCK_ICON = [
  "game UI icon",
  "soft pastel colors",
  "rounded shapes",
  "clean silhouette",
  "simple",
  "high contrast",
  "centered",
  "isolated",
  "plain empty background",
  "transparent background (alpha)",
  "no text",
  "no logo",
  "no watermark",
  "no border",
].join(", ");

const HARD_NEGATIVE = [
  "no environment background",
  "no scene",
  "no ground plane",
  "no floor",
  "no horizon line",
  "no shadow disc",
  "no drop shadow",
  "no contact shadow",
  "no UI frame",
  "no text",
].join(", ");

/**
 * @typedef {Object} AssetPlanItem
 * @property {string} id
 * @property {string} category
 * @property {"schnell"|"kontext"} model
 * @property {string} prompt
 * @property {"square_hd"|"square"|"portrait_4_3"|"portrait_16_9"|"landscape_4_3"|"landscape_16_9"|"21:9"|"16:9"|"4:3"|"3:2"|"1:1"|"2:3"|"3:4"|"9:16"|"9:21"} [size]
 */

/** @returns {AssetPlanItem[]} */
function buildAssetPlan() {
  /** @type {AssetPlanItem[]} */
  const items = [];

  // PLATFORM / TILE assets (bulk). Favor FLUX schnell.
  // These are sprite-like “platform chunks” you can later turn into textures/meshes.
  const platformFamilies = [
    { family: "marshmallow", material: "puffy marshmallow", accents: "powdered sugar dust" },
    { family: "toasted", material: "lightly toasted marshmallow", accents: "caramelized edges" },
    { family: "wafer", material: "vanilla wafer cookie", accents: "wafer grid texture" },
    { family: "chocolate", material: "milk chocolate", accents: "chocolate drizzle" },
    { family: "peppermint", material: "peppermint candy", accents: "red white swirl" },
    { family: "gumdrop", material: "gumdrop candy", accents: "sugar crystals" },
  ];

  const platformShapes = [
    { slug: "tile", desc: "square platform tile chunk with beveled edges" },
    { slug: "slab", desc: "rectangular platform slab chunk with beveled edges" },
    { slug: "step", desc: "small step block chunk" },
    { slug: "ledge", desc: "thin ledge platform chunk" },
    { slug: "pillar", desc: "short pillar platform chunk" },
    { slug: "bridge", desc: "small bridge segment platform chunk" },
    { slug: "corner", desc: "corner platform chunk" },
    { slug: "rounded", desc: "rounded platform chunk" },
    { slug: "floating", desc: "floating platform chunk" },
    { slug: "cracked", desc: "slightly cracked platform chunk" },
  ];

  let pIndex = 0;
  for (const family of platformFamilies) {
    for (const shape of platformShapes) {
      pIndex += 1;
      items.push({
        id: makeId("platform", pIndex, `${family.family}_${shape.slug}`),
        category: "platforms",
        model: "schnell",
        size: "square_hd",
        prompt: [
          STYLE_LOCK_SPRITE,
          `${shape.desc}, made of ${family.material}, ${family.accents}`,
          "cozy 3D platformer style",
          "clean readable shape",
          HARD_NEGATIVE,
        ].join(", "),
      });
    }
  }

  // Total platforms: 6*10 = 60

  // COLLECTIBLES (bulk).
  const collectibleList = [
    { slug: "sugar_star", desc: "cute sugar star collectible, glossy" },
    { slug: "gumdrop", desc: "gumdrop candy collectible" },
    { slug: "marshmallow_coin", desc: "marshmallow coin collectible, embossed" },
    { slug: "sprinkle_orb", desc: "sprinkle orb collectible, translucent" },
    { slug: "candy_heart", desc: "candy heart collectible" },
    { slug: "jelly_cube", desc: "jelly cube collectible, translucent" },
    { slug: "lollipop", desc: "tiny lollipop collectible" },
    { slug: "mint_chip", desc: "mint chocolate chip collectible" },
    { slug: "cookie_token", desc: "cookie token collectible" },
    { slug: "caramel_drop", desc: "caramel drop collectible, glossy" },
    { slug: "choco_truffle", desc: "tiny chocolate truffle collectible" },
    { slug: "marshmallow_gem", desc: "marshmallow gem collectible" },
    { slug: "cotton_candy_puff", desc: "cotton candy puff collectible" },
    { slug: "rainbow_sprinkle", desc: "single rainbow sprinkle collectible" },
    { slug: "wafer_square", desc: "wafer square collectible" },
    { slug: "frosting_swirl", desc: "frosting swirl collectible" },
    { slug: "cloud_pearl", desc: "cloud pearl collectible" },
    { slug: "sugar_cube", desc: "sugar cube collectible" },
    { slug: "candy_corn", desc: "pastel candy corn collectible" },
    { slug: "star_cookie", desc: "star shaped cookie collectible" },
    { slug: "marshmallow_bow", desc: "marshmallow bow collectible" },
    { slug: "sprinkle_cluster", desc: "sprinkle cluster collectible" },
    { slug: "tiny_cupcake", desc: "tiny cupcake collectible" },
    { slug: "butter_cookie", desc: "butter cookie collectible" },
    { slug: "gummy_ring", desc: "gummy ring collectible" },
  ];

  for (let i = 0; i < collectibleList.length; i++) {
    const c = collectibleList[i];
    items.push({
      id: makeId("collectible", i + 1, c.slug),
      category: "collectibles",
      model: "schnell",
      size: "square_hd",
      prompt: [STYLE_LOCK_SPRITE, c.desc, "single item", HARD_NEGATIVE].join(", "),
    });
  }

  // HAZARDS (bulk).
  const hazardList = [
    { slug: "licorice_spikes", desc: "licorice spike hazard cluster, rounded but dangerous" },
    { slug: "candy_cane_spikes", desc: "candy cane spike hazard" },
    { slug: "hot_cocoa_puddle", desc: "hot cocoa puddle hazard, glossy, cartoon" },
    { slug: "sticky_caramel", desc: "sticky caramel hazard puddle" },
    { slug: "sour_slime", desc: "sour slime hazard puddle" },
    { slug: "choco_drip", desc: "chocolate drip hazard, hanging blob" },
    { slug: "peppermint_saw", desc: "peppermint candy sawblade hazard, rounded" },
    { slug: "jelly_thorns", desc: "jelly thorn hazard" },
    { slug: "spike_ball", desc: "spiky gumdrop ball hazard" },
    { slug: "crystal_spikes", desc: "candy crystal spike hazard" },
    { slug: "cookie_crumble", desc: "crumbly cookie crumble hazard pile" },
    { slug: "fizzy_bomb", desc: "fizzy candy bomb hazard" },
    { slug: "sprinkle_mine", desc: "sprinkle mine hazard" },
    { slug: "goo_bubble", desc: "sticky goo bubble hazard" },
    { slug: "molten_fudge", desc: "molten fudge hazard blob" },
    { slug: "ice_mint_shard", desc: "sharp mint ice shard hazard" },
    { slug: "sugar_glass", desc: "sugar glass shard hazard" },
    { slug: "rolling_cookie", desc: "rolling cookie boulder hazard" },
    { slug: "syrup_spill", desc: "syrup spill hazard" },
    { slug: "licorice_whip", desc: "whipping licorice hazard" },
  ];

  for (let i = 0; i < hazardList.length; i++) {
    const h = hazardList[i];
    items.push({
      id: makeId("hazard", i + 1, h.slug),
      category: "hazards",
      model: "schnell",
      size: "square_hd",
      prompt: [STYLE_LOCK_SPRITE, h.desc, "single hazard", HARD_NEGATIVE].join(", "),
    });
  }

  // PROPS / SCENERY (bulk).
  const propsList = [
    "lollipop signpost prop",
    "marshmallow bush prop",
    "cotton candy tree prop",
    "wafer fence segment prop",
    "candy cane pole prop",
    "gumdrop rock prop",
    "cookie stump prop",
    "sprinkle pile prop",
    "frosting drip banner prop",
    "marshmallow lantern prop",
    "sugar crystal cluster prop",
    "jelly mushroom prop",
    "cupcake pedestal prop (NO BASE; floating)" ,
    "peppermint pinwheel prop",
    "chocolate fountain prop",
    "marshmallow cloud puff prop",
    "candy arch prop",
    "cookie bridge support prop",
    "cocoa bean sack prop",
    "caramel barrel prop",
    "ice cream cone prop",
    "wafer ladder prop",
    "marshmallow balloon prop",
    "sprinkle confetti pile prop",
    "candy mailbox prop",
    "frosted donut prop",
    "marshmallow flag prop",
    "candy sprayer prop",
    "gumdrop lamp prop",
    "cookie signboard prop",
  ];

  for (let i = 0; i < propsList.length; i++) {
    const slug = propsList[i]
      .toLowerCase()
      .replace(/\([^)]*\)/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40);

    items.push({
      id: makeId("prop", i + 1, slug || `prop_${pad2(i + 1)}`),
      category: "props",
      model: "schnell",
      size: "square_hd",
      prompt: [STYLE_LOCK_SPRITE, propsList[i], "single prop", HARD_NEGATIVE].join(", "),
    });
  }

  // VFX sprites (bulk). These are intentionally simple.
  const vfxList = [
    { slug: "puff_small", desc: "small marshmallow puff poof VFX" },
    { slug: "puff_big", desc: "big marshmallow puff poof VFX" },
    { slug: "sparkle_star", desc: "sparkle star burst VFX" },
    { slug: "sparkle_trail", desc: "sparkle trail VFX" },
    { slug: "sugar_dust", desc: "sugar dust burst VFX" },
    { slug: "candy_pop", desc: "candy pop burst VFX" },
    { slug: "jelly_splash", desc: "jelly splash VFX" },
    { slug: "caramel_splash", desc: "caramel splash VFX" },
    { slug: "mint_shimmer", desc: "mint shimmer VFX" },
    { slug: "glow_orb", desc: "glowing orb VFX" },
    { slug: "ring_ping", desc: "ring ping VFX" },
    { slug: "portal_swirl", desc: "portal swirl VFX" },
    { slug: "jump_twinkle", desc: "jump twinkle VFX" },
    { slug: "land_dust", desc: "landing dust puff VFX" },
    { slug: "hit_flash", desc: "hit flash VFX" },
    { slug: "collect_burst", desc: "collect burst VFX" },
    { slug: "checkpoint_ping", desc: "checkpoint ping VFX" },
    { slug: "damage_smoke", desc: "damage smoke VFX" },
    { slug: "respawn_fade", desc: "respawn fade cloud VFX" },
    { slug: "wind_wisp", desc: "wind wisp VFX" },
  ];

  for (let i = 0; i < vfxList.length; i++) {
    const v = vfxList[i];
    items.push({
      id: makeId("vfx", i + 1, v.slug),
      category: "vfx",
      model: "schnell",
      size: "square_hd",
      prompt: [STYLE_LOCK_SPRITE, v.desc, "VFX sprite", "simple", HARD_NEGATIVE].join(", "),
    });
  }

  // UI icons (bulk).
  const uiIcons = [
    { slug: "play", desc: "play button icon, triangle" },
    { slug: "pause", desc: "pause icon, two rounded bars" },
    { slug: "resume", desc: "resume icon" },
    { slug: "restart", desc: "restart icon, circular arrow" },
    { slug: "settings", desc: "settings icon, gear" },
    { slug: "sound_on", desc: "sound on icon, speaker" },
    { slug: "sound_off", desc: "sound off icon" },
    { slug: "music", desc: "music note icon" },
    { slug: "heart", desc: "health heart icon" },
    { slug: "star", desc: "collectible star icon" },
    { slug: "coin", desc: "coin icon" },
    { slug: "checkpoint", desc: "checkpoint flag icon" },
    { slug: "portal", desc: "portal icon" },
    { slug: "jump", desc: "jump icon, puffy cloud puff with an upward arrow or upward motion lines" },
    { slug: "move", desc: "move arrows icon" },
    { slug: "warning", desc: "warning triangle icon" },
    { slug: "skull", desc: "hazard skull icon" },
    { slug: "controller", desc: "game controller icon" },
    { slug: "keyboard", desc: "keyboard icon" },
    { slug: "trophy", desc: "trophy icon" },
  ];

  for (let i = 0; i < uiIcons.length; i++) {
    const u = uiIcons[i];
    items.push({
      id: makeId("ui", i + 1, u.slug),
      category: "ui",
      model: "schnell",
      size: "square_hd",
      prompt: [STYLE_LOCK_ICON, u.desc, "flat icon", "no gradients background", HARD_NEGATIVE].join(", "),
    });
  }

  // PORTALS / GOALS (higher quality). Use Kontext for prompt-following.
  const portalGoal = [
    { slug: "portal_ring", desc: "magical candy portal ring, swirly frosting, sparkles" },
    { slug: "portal_gate", desc: "portal gate frame made of marshmallow and candy cane" },
    { slug: "goal_star_gate", desc: "goal gate with star emblem made of sugar" },
    { slug: "checkpoint_pole", desc: "checkpoint pole with marshmallow flag" },
    { slug: "checkpoint_beacon", desc: "checkpoint beacon, glowing sugar crystal" },
    { slug: "finish_banner", desc: "finish banner made of frosting ribbon" },
    { slug: "level_key", desc: "level key collectible, candy key" },
    { slug: "treasure_chest", desc: "tiny treasure chest made of wafer and chocolate" },
    { slug: "portal_emitter", desc: "portal emitter device, candy tech" },
    { slug: "goal_trophy", desc: "goal trophy made of marshmallow and gold sugar" },
  ];

  for (let i = 0; i < portalGoal.length; i++) {
    const g = portalGoal[i];
    items.push({
      id: makeId("goal", i + 1, g.slug),
      category: "portals",
      model: "kontext",
      size: "1:1",
      prompt: [
        STYLE_LOCK_SPRITE,
        g.desc,
        "hero prop",
        "high quality",
        "clean silhouette",
        HARD_NEGATIVE,
      ].join(", "),
    });
  }

  // Total assets: 60 + 25 + 20 + 30 + 20 + 20 + 10 = 185
  return items;
}

module.exports = {
  buildAssetPlan,
};
