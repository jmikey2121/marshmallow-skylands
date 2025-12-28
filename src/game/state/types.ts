export type CharacterId =
  | "unicorn"
  | "reindeer"
  | "golden"
  | "char_01_unicorn_marshmallow"
  | "char_02_reindeer_cloud"
  | "char_03_golden_marshmallow"
  | "char_04_jelly_blob"
  | "char_05_cotton_candy_dragon"
  | "char_06_sprinkle_bunny"
  | "char_07_star_sprite"
  | "char_08_gumdrop_golem"
  | "char_09_muffin_owl"
  | "char_10_peppermint_fox";

export type GraphicsMode = "low" | "med" | "high";

export type GameStatus = "start" | "playing" | "paused" | "level-complete";

export type Vec3 = [number, number, number];

export type CheckpointState = {
  position: Vec3;
};

export type LevelGoal =
  | { type: "collect"; count: number; timeParSec?: number }
  | { type: "reach"; timeParSec?: number };

export type LevelDef = {
  id: string;
  name: string;
  spawn: Vec3;
  islands: Array<{
    id: string;
    position: Vec3;
    scale: Vec3;
    kind: "marshmallow" | "gelatin" | "candy";
    bounce?: number;
    moving?: { axis: "x" | "y" | "z"; amplitude: number; speed: number };
    rotating?: { axis: "x" | "y" | "z"; speed: number };
    effect?:
      | { kind: "highJump"; launchY?: number }
      | { kind: "wings"; durationSec?: number };
  }>;
  collectibles: Array<{
    id: string;
    position: Vec3;
    kind?: "star" | "sprinkle";
    /**
     * For stars, controls whether it contributes to the level goal count.
     * Defaults to true.
     */
    countsTowardGoal?: boolean;
  }>;
  hazards: Array<{
    id: string;
    position: Vec3;
    kind: "sprinkles" | "hotCocoa";
    size?: Vec3;
  }>;
  checkpoint?: { position: Vec3 };
  portal: { position: Vec3 };
  goal: LevelGoal;
};
