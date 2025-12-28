import type { CharacterId } from "@/game/state/types";

export type GeneratedCharacterId = Exclude<
  CharacterId,
  "unicorn" | "reindeer" | "golden"
>;

export type CharacterDef = {
  id: GeneratedCharacterId;
  label: string;
  previewUrl: string;
  glbUrl: string;
  style?: {
    model?: {
      /** Extra rotation applied to the GLB root (Euler radians). */
      rotation?: [number, number, number];
      /** Try these base rotations and keep the best upright pose. */
      rotationCandidates?: Array<[number, number, number]>;
      /** Additional Y offset applied after fitting (in meters). */
      offsetY?: number;
    };
    material?: {
      color?: string;
      metalness?: number;
      roughness?: number;
      emissive?: string;
      emissiveIntensity?: number;
    };
  };
};

export const GENERATED_CHARACTERS: CharacterDef[] = [
  {
    id: "char_01_unicorn_marshmallow",
    label: "UNICORN MARSHMALLOW",
    previewUrl: "/generated/characters/char_01_unicorn_marshmallow_v4.png",
    glbUrl: "/generated/models/characters/char_01_unicorn_marshmallow.glb",
    style: {
      model: {
        // Some generated versions import on their head/face.
        rotationCandidates: [
          [0, 0, 0],
          [Math.PI, 0, 0],
          [0, 0, Math.PI],
          [Math.PI, 0, Math.PI],
          [Math.PI / 2, 0, 0],
          [-Math.PI / 2, 0, 0],
        ],
      },
    },
  },
  {
    id: "char_02_reindeer_cloud",
    label: "REINDEER CLOUD",
    previewUrl: "/generated/characters/char_02_reindeer_cloud_v4.png",
    glbUrl: "/generated/models/characters/char_02_reindeer_cloud.glb",
    style: {
      model: {
        // Some generated versions import upside-down; try common flips.
        rotationCandidates: [
          [0, 0, 0],
          [Math.PI, 0, 0],
          [0, 0, Math.PI],
          [Math.PI, 0, Math.PI],
          // Some imports need a yaw/roll combo (axis swap) to stand upright.
          [0, Math.PI / 2, 0],
          [0, -Math.PI / 2, 0],
          [Math.PI, Math.PI / 2, 0],
          [Math.PI, -Math.PI / 2, 0],
          [0, Math.PI / 2, Math.PI],
          [0, -Math.PI / 2, Math.PI],
          // Pitch quarter-turns (face-down/face-up cases).
          [Math.PI / 2, 0, 0],
          [-Math.PI / 2, 0, 0],
        ],
      },
    },
  },
  {
    id: "char_03_golden_marshmallow",
    label: "GOLDEN MARSHMALLOW",
    previewUrl: "/generated/characters/char_03_golden_marshmallow_v4.png",
    glbUrl: "/generated/models/characters/char_03_golden_marshmallow.glb",
    style: {
      model: {
        // This model can import face-down; try a couple of common corrections.
        rotationCandidates: [
          [Math.PI / 2, 0, 0],
          [-Math.PI / 2, 0, 0],
          [Math.PI, 0, 0],
          [0, 0, 0],
        ],
      },
      material: {
        color: "#ffd43b",
        metalness: 0.85,
        roughness: 0.22,
        emissive: "#ffd43b",
        emissiveIntensity: 0.22,
      },
    },
  },
  {
    id: "char_04_jelly_blob",
    label: "JELLY BLOB",
    previewUrl: "/generated/characters/char_04_jelly_blob_v4.png",
    glbUrl: "/generated/models/characters/char_04_jelly_blob.glb",
  },
  {
    id: "char_05_cotton_candy_dragon",
    label: "COTTON CANDY DRAGON",
    previewUrl: "/generated/characters/char_05_cotton_candy_dragon_v4.png",
    glbUrl: "/generated/models/characters/char_05_cotton_candy_dragon.glb",
  },
  {
    id: "char_06_sprinkle_bunny",
    label: "SPRINKLE BUNNY",
    previewUrl: "/generated/characters/char_06_sprinkle_bunny_v4.png",
    glbUrl: "/generated/models/characters/char_06_sprinkle_bunny.glb",
    style: {
      model: {
        // Some generated versions import on their head.
        rotationCandidates: [
          [0, 0, 0],
          [Math.PI, 0, 0],
          [0, 0, Math.PI],
          [Math.PI, 0, Math.PI],
          [Math.PI / 2, 0, 0],
          [-Math.PI / 2, 0, 0],
        ],
      },
    },
  },
  {
    id: "char_07_star_sprite",
    label: "STAR SPRITE",
    previewUrl: "/generated/characters/char_07_star_sprite_v4.png",
    glbUrl: "/generated/models/characters/char_07_star_sprite.glb",
  },
  {
    id: "char_08_gumdrop_golem",
    label: "GUMDROP GOLEM",
    previewUrl: "/generated/characters/char_08_gumdrop_golem_v4.png",
    glbUrl: "/generated/models/characters/char_08_gumdrop_golem.glb",
  },
  {
    id: "char_09_muffin_owl",
    label: "MUFFIN OWL",
    previewUrl: "/generated/characters/char_09_muffin_owl_v4.png",
    glbUrl: "/generated/models/characters/char_09_muffin_owl.glb",
  },
  {
    id: "char_10_peppermint_fox",
    label: "PEPPERMINT FOX",
    previewUrl: "/generated/characters/char_10_peppermint_fox_v4.png",
    glbUrl: "/generated/models/characters/char_10_peppermint_fox.glb",
    style: {
      model: {
        // Some generated versions import upside-down; try common flips.
        rotationCandidates: [
          [0, 0, 0],
          [Math.PI, 0, 0],
          [0, 0, Math.PI],
          [Math.PI, 0, Math.PI],
        ],
      },
    },
  },
];

const CHARACTER_BY_ID: Record<GeneratedCharacterId, CharacterDef> = Object.fromEntries(
  GENERATED_CHARACTERS.map((c) => [c.id, c])
) as Record<GeneratedCharacterId, CharacterDef>;

export function isGeneratedCharacterId(id: CharacterId): id is GeneratedCharacterId {
  return id !== "unicorn" && id !== "reindeer" && id !== "golden";
}

export function getCharacterDef(id: CharacterId): CharacterDef | null {
  if (!isGeneratedCharacterId(id)) return null;
  return CHARACTER_BY_ID[id] ?? null;
}

export function getCharacterPreviewUrl(id: CharacterId): string {
  const def = getCharacterDef(id);
  if (def) return def.previewUrl;

  // Legacy fallbacks (keeps older persisted saves from breaking).
  if (id === "reindeer") return CHARACTER_BY_ID["char_02_reindeer_cloud"].previewUrl;
  if (id === "golden") return CHARACTER_BY_ID["char_03_golden_marshmallow"].previewUrl;
  return CHARACTER_BY_ID["char_01_unicorn_marshmallow"].previewUrl;
}

export function getCharacterGlbUrl(id: CharacterId): string {
  const def = getCharacterDef(id);
  if (def) return def.glbUrl;

  if (id === "reindeer") return CHARACTER_BY_ID["char_02_reindeer_cloud"].glbUrl;
  if (id === "golden") return CHARACTER_BY_ID["char_03_golden_marshmallow"].glbUrl;
  return CHARACTER_BY_ID["char_01_unicorn_marshmallow"].glbUrl;
}

export function getCharacterStyle(id: CharacterId): CharacterDef["style"] | undefined {
  const def = getCharacterDef(id);
  if (def?.style) return def.style;

  // Legacy aliases.
  if (id === "golden") return CHARACTER_BY_ID["char_03_golden_marshmallow"].style;
  return undefined;
}
