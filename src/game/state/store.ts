"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import type {
  CharacterId,
  GameStatus,
  GraphicsMode,
  LevelDef,
  Vec3,
} from "@/game/state/types";
import { getLevelById, getNextLevelId, getRequiredCount } from "@/game/level/levels";

export type GameState = {
  hydrated: boolean;

  status: GameStatus;
  currentLevelId: string;
  levelName: string;
  spawn: Vec3;

  timerSec: number;
  deaths: number;
  collected: number;
  bonusCollected: number;
  bonusTotal: number;
  sprinkles: number;
  sprinklesTotal: number;
  required: number;
  timeParSec: number | null;
  collectedIds: Record<string, true>;

  selectedCharacter: CharacterId;
  lastNonGoldenCharacter: Exclude<CharacterId, "golden">;
  graphicsMode: GraphicsMode;

  cameraFov: number;
  cameraSensitivity: number;
  cameraAutoBehind: boolean;

  checkpointPos: Vec3 | null;
  invulnerableUntilMs: number;

  wingsUntilMs: number;

  padToken: number;
  pendingLaunchY: number | null;

  showFps: boolean;
  lastLevelCompleteAtMs: number | null;
  lastRespawnAtMs: number | null;
  respawnToken: number;

  fxToken: number;
  lastFx:
    | null
    | {
        kind: "jump" | "land" | "collect" | "sprinkle";
        position: Vec3;
        strength?: number;
      };

  setStatus: (s: GameStatus) => void;

  hydrate: () => void;
  setSelectedCharacter: (c: CharacterId) => void;
  setGraphicsMode: (m: GraphicsMode) => void;
  setCameraFov: (fov: number) => void;
  setCameraSensitivity: (s: number) => void;
  toggleCameraAutoBehind: () => void;
  toggleFps: () => void;

  startLevel: (levelId: string) => void;
  tick: (dt: number) => void;

  pause: () => void;
  resume: () => void;
  restartLevel: () => void;

  setCheckpoint: (pos: Vec3) => void;
  grantWings: (durationMs?: number) => void;
  triggerLaunch: (launchY?: number) => void;
  notifyRespawn: () => void;
  queueRespawn: () => void;
  emitFx: (
    kind: "jump" | "land" | "collect" | "sprinkle",
    position: Vec3,
    strength?: number
  ) => void;
  collect: (
    collectibleKey: string,
    opts?: { kind?: "star" | "sprinkle"; countsTowardGoal?: boolean }
  ) => void;

  onHazard: () => void;
  markRespawned: () => void;
  completeLevel: () => void;
  advanceLevel: () => void;

  getCurrentLevel: () => LevelDef;
  isGoalMet: () => boolean;
};

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

const DEFAULT_LEVEL_ID = "l1";

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      hydrated: false,

      status: "start",
      currentLevelId: DEFAULT_LEVEL_ID,
      levelName: "",
      spawn: [0, 4, 0],

      timerSec: 0,
      deaths: 0,
      collected: 0,
      bonusCollected: 0,
      bonusTotal: 0,
      sprinkles: 0,
      sprinklesTotal: 0,
      required: 0,
      timeParSec: null,
      collectedIds: {},

      selectedCharacter: "unicorn",
      lastNonGoldenCharacter: "unicorn",
      graphicsMode: "high",

      cameraFov: 85,
      cameraSensitivity: 1.0,
      cameraAutoBehind: true,

      checkpointPos: null,
      invulnerableUntilMs: 0,

      wingsUntilMs: 0,

      padToken: 0,
      pendingLaunchY: null,

      showFps: false,
      lastLevelCompleteAtMs: null,
      lastRespawnAtMs: null,
      respawnToken: 0,

      fxToken: 0,
      lastFx: null,

      setStatus: (s) => set({ status: s }),

      hydrate: () => {
        // Zustand persist rehydrates automatically; we just flag readiness.
        set({ hydrated: true });
      },

      setSelectedCharacter: (c) =>
        set((s) => ({
          selectedCharacter: c,
          lastNonGoldenCharacter: c === "golden" ? s.lastNonGoldenCharacter : c,
        })),
      setGraphicsMode: (m) => set({ graphicsMode: m }),
      setCameraFov: (fov) => set({ cameraFov: Math.max(75, Math.min(95, fov)) }),
      setCameraSensitivity: (s) => set({ cameraSensitivity: Math.max(0.5, Math.min(2.0, s)) }),
      toggleCameraAutoBehind: () => set((st) => ({ cameraAutoBehind: !st.cameraAutoBehind })),
      toggleFps: () => set((s) => ({ showFps: !s.showFps })),

      startLevel: (levelId) => {
        const level = getLevelById(levelId);
        const required = getRequiredCount(level);
        const timeParSec = level.goal.timeParSec ?? null;
        const bonusTotal = level.collectibles.filter(
          (c) => (c.kind ?? "star") === "star" && (c.countsTowardGoal ?? true) === false
        ).length;
        const sprinklesTotal = level.collectibles.filter((c) => (c.kind ?? "star") === "sprinkle").length;
        const nextStatus = get().status === "start" ? "start" : "playing";
        set({
          status: nextStatus,
          currentLevelId: level.id,
          levelName: level.name,
          spawn: level.spawn,
          checkpointPos: null,
          timerSec: 0,
          deaths: 0,
          collected: 0,
          bonusCollected: 0,
          bonusTotal,
          sprinkles: 0,
          sprinklesTotal,
          required,
          timeParSec,
          collectedIds: {},
          invulnerableUntilMs: 0,
          lastLevelCompleteAtMs: null,
          lastRespawnAtMs: null,
        });
      },

      tick: (dt) => {
        if (get().status !== "playing") return;
        set((s) => ({ timerSec: s.timerSec + dt }));
      },

      pause: () => set({ status: "paused" }),
      resume: () => set({ status: "playing" }),

      restartLevel: () => {
        const { currentLevelId } = get();
        get().startLevel(currentLevelId);
      },

      setCheckpoint: (pos) => set({ checkpointPos: pos }),

      grantWings: (durationMs = 5000) => {
        const now = nowMs();
        set((s) => ({ wingsUntilMs: Math.max(s.wingsUntilMs, now + durationMs) }));
      },

      triggerLaunch: (launchY = 14.5) =>
        set((s) => ({
          padToken: s.padToken + 1,
          pendingLaunchY: launchY,
        })),

      notifyRespawn: () => set({ lastRespawnAtMs: nowMs() }),

      queueRespawn: () => set((s) => ({ respawnToken: s.respawnToken + 1 })),

      emitFx: (kind, position, strength) =>
        set((s) => ({
          fxToken: s.fxToken + 1,
          lastFx: { kind, position, strength },
        })),

      collect: (collectibleKey, opts) => {
        const { collectedIds } = get();
        if (collectedIds[collectibleKey]) return;
        const kind = opts?.kind ?? "star";
        const countsTowardGoal = opts?.countsTowardGoal ?? true;
        set((s) => ({
          collected:
            kind === "star" && countsTowardGoal ? s.collected + 1 : s.collected,
          bonusCollected:
            kind === "star" && !countsTowardGoal ? s.bonusCollected + 1 : s.bonusCollected,
          sprinkles: kind === "sprinkle" ? s.sprinkles + 1 : s.sprinkles,
          collectedIds: { ...s.collectedIds, [collectibleKey]: true },
        }));
      },

      onHazard: () => {
        const t = nowMs();
        if (t < get().invulnerableUntilMs) return;
        set((s) => ({
          deaths: s.deaths + 1,
          invulnerableUntilMs: t + 750,
        }));
      },

      markRespawned: () => {
        const t = nowMs();
        set({ invulnerableUntilMs: Math.max(get().invulnerableUntilMs, t + 300) });
      },

      completeLevel: () => {
        if (!get().isGoalMet()) return;
        set({ status: "level-complete", lastLevelCompleteAtMs: nowMs() });
      },

      advanceLevel: () => {
        const next = getNextLevelId(get().currentLevelId);
        get().startLevel(next);
      },

      getCurrentLevel: () => getLevelById(get().currentLevelId),

      isGoalMet: () => {
        const level = get().getCurrentLevel();
        if (level.goal.type === "reach") return true;
        return get().collected >= level.goal.count;
      },
    }),
    {
      name: "marshmallow-skylands",
      partialize: (s) => ({
        selectedCharacter: s.selectedCharacter,
        lastNonGoldenCharacter: s.lastNonGoldenCharacter,
        graphicsMode: s.graphicsMode,
        cameraFov: s.cameraFov,
        cameraSensitivity: s.cameraSensitivity,
        cameraAutoBehind: s.cameraAutoBehind,
        showFps: s.showFps,
      }),
    }
  )
);
