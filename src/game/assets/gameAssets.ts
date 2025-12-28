import { GENERATED_ASSETS, GENERATED_URLS_BY_CATEGORY, GENERATED_URL_BY_ID } from "@/game/assets/generatedAssets";
import { hashStringToUint32, pickFromList } from "@/game/assets/pick";
import { GENERATED_CHARACTERS } from "@/game/assets/characters";

const ASSET_CACHE_BUST = process.env.NEXT_PUBLIC_ASSET_CACHE_BUST;

function withCacheBust(url: string) {
  if (!ASSET_CACHE_BUST) return url;
  // URLs are local paths; no existing query strings in our registry.
  return `${url}?v=${encodeURIComponent(String(ASSET_CACHE_BUST))}`;
}

export function getUiIconUrl(kind: "play" | "resume" | "restart" | "checkpoint" | "settings") {
  const map: Record<typeof kind, string> = {
    play: "ui_01_play",
    resume: "ui_03_resume",
    restart: "ui_04_restart",
    settings: "ui_05_settings",
    checkpoint: "ui_12_checkpoint",
  };

  const preferred = GENERATED_URL_BY_ID[map[kind]];
  if (preferred) return withCacheBust(preferred);
  return withCacheBust(pickFromList(`ui:${kind}`, GENERATED_URLS_BY_CATEGORY.ui));
}

export function getHudStarIconUrl() {
  // Prefer collectible star PNGs (these are processed for transparency).
  // Some UI icons may be generated with an opaque background.
  return withCacheBust(
    GENERATED_URL_BY_ID["collectible_01_sugar_star"] ??
      GENERATED_URL_BY_ID["ui_10_star"] ??
      "/generated/assets/collectibles/collectible_01_sugar_star.png"
  );
}

export function getPortalRingUrl(levelId: string) {
  // Keep the ring consistent per level.
  const portals = GENERATED_URLS_BY_CATEGORY.portals;
  const preferred = GENERATED_URL_BY_ID["goal_01_portal_ring"];
  if (preferred) return withCacheBust(preferred);
  return withCacheBust(pickFromList(`portal:${levelId}`, portals));
}

export function getCheckpointMarkerUrl(levelId: string) {
  const preferred =
    GENERATED_URL_BY_ID["goal_04_checkpoint_pole"] ??
    GENERATED_URL_BY_ID["goal_05_checkpoint_beacon"];
  if (preferred) return withCacheBust(preferred);
  return withCacheBust(pickFromList(`checkpoint:${levelId}`, GENERATED_URLS_BY_CATEGORY.portals));
}

export function getCollectibleUrl(params: {
  kind: "star" | "sprinkle";
  key: string;
  countsTowardGoal: boolean;
}) {
  const collectibles = GENERATED_ASSETS.filter((a) => a.category === "collectibles");
  const sprinkle = collectibles.filter((a) => a.id.includes("sprinkle"));
  const stars = collectibles.filter((a) => !a.id.includes("sprinkle"));

  if (params.kind === "sprinkle") {
    const preferred =
      GENERATED_URL_BY_ID["collectible_14_rainbow_sprinkle"] ??
      GENERATED_URL_BY_ID["collectible_22_sprinkle_cluster"];
    return withCacheBust(preferred ?? pickFromList(params.key, sprinkle.map((s) => s.url)));
  }

  if (!params.countsTowardGoal) {
    const preferred =
      GENERATED_URL_BY_ID["collectible_20_star_cookie"] ??
      GENERATED_URL_BY_ID["collectible_12_marshmallow_gem"];
    return withCacheBust(preferred ?? pickFromList(`bonus:${params.key}`, stars.map((s) => s.url)));
  }

  const preferred = GENERATED_URL_BY_ID["collectible_01_sugar_star"];
  return withCacheBust(preferred ?? pickFromList(`star:${params.key}`, stars.map((s) => s.url)));
}

export function getHazardUrl(params: { kind: "sprinkles" | "hotCocoa"; key: string }) {
  const hazards = GENERATED_ASSETS.filter((a) => a.category === "hazards");

  if (params.kind === "hotCocoa") {
    return withCacheBust(
      GENERATED_URL_BY_ID["hazard_03_hot_cocoa_puddle"] ??
        pickFromList(`hotCocoa:${params.key}`, hazards.map((h) => h.url))
    );
  }

  // sprinkles hazard: prefer sprinkle-mine-ish visuals, otherwise rotate through hazards.
  const sprinkleish = hazards.filter((h) => h.id.includes("sprinkle") || h.id.includes("candy") || h.id.includes("spike"));
  return withCacheBust(
    GENERATED_URL_BY_ID["hazard_13_sprinkle_mine"] ??
      pickFromList(
        `sprinkles:${params.key}`,
        (sprinkleish.length ? sprinkleish : hazards).map((h) => h.url)
      )
  );
}

export function getVfxUrl(kind: "jump" | "land" | "collect" | "sprinkle", key: string) {
  const vfx = GENERATED_ASSETS.filter((a) => a.category === "vfx");
  const preferredByKind: Record<typeof kind, string | undefined> = {
    // Prefer a soft cloud puff for jump.
    jump:
      GENERATED_URL_BY_ID["vfx_01_puff_small"] ??
      GENERATED_URL_BY_ID["vfx_02_puff_big"] ??
      GENERATED_URL_BY_ID["vfx_13_jump_twinkle"],
    land: GENERATED_URL_BY_ID["vfx_14_land_dust"],
    collect: GENERATED_URL_BY_ID["vfx_16_collect_burst"],
    sprinkle: GENERATED_URL_BY_ID["vfx_05_sugar_dust"],
  };
  return withCacheBust(preferredByKind[kind] ?? pickFromList(`${kind}:${key}`, vfx.map((x) => x.url)));
}

export function getPlatformUrl(params: { kind: "marshmallow" | "gelatin" | "candy"; key: string }) {
  const platforms = GENERATED_URLS_BY_CATEGORY.platforms;
  // Use slices to keep a rough thematic mapping while still spreading variety.
  const marshy = platforms.slice(0, 20); // marshmallow + toasted
  const candy = platforms.slice(30, 50); // chocolate + peppermint
  const gelatin = platforms.slice(50, 60); // gumdrop

  const list =
    params.kind === "marshmallow" ? marshy : params.kind === "gelatin" ? gelatin : candy;

  return withCacheBust(pickFromList(`platform:${params.kind}:${params.key}`, list.length ? list : platforms));
}

export function getPlatformDecalUrl(key: string) {
  // Mix in character previews and a few collectible/prop images as a fun "sticker" on platforms.
  // This is applied as a mesh plane (not a camera-facing billboard).
  const charPreviews = GENERATED_CHARACTERS.map((c) => c.previewUrl);
  const collectibles = GENERATED_URLS_BY_CATEGORY.collectibles;
  const props = GENERATED_URLS_BY_CATEGORY.props;

  const pool = [...charPreviews, ...collectibles.slice(0, 12), ...props.slice(0, 12)];
  return withCacheBust(pickFromList(`platformDecal:${key}`, pool));
}

export function shouldSpawnDecorProp(islandId: string) {
  // Disabled: random decor props can read as stray gameplay geometry.
  // If you want them back later, re-enable with a tighter curated list.
  return false;
}

export function getDecorPropUrl(islandId: string) {
  const props = GENERATED_URLS_BY_CATEGORY.props;
  return withCacheBust(pickFromList(`prop:${islandId}`, props));
}
