"use client";

import { useEffect, useMemo } from "react";

import { MarshmallowWorld } from "@/game/scene/MarshmallowWorld";
import { useGameStore } from "@/game/state/store";
import { getLevelById } from "@/game/level/levels";

export function LevelManager() {
  const levelId = useGameStore((s) => s.currentLevelId);
  const startLevel = useGameStore((s) => s.startLevel);
  const hydrated = useGameStore((s) => s.hydrated);

  useEffect(() => {
    // Ensure initial level state is computed.
    if (!hydrated) return;
    startLevel(levelId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const level = useMemo(() => getLevelById(levelId), [levelId]);
  return <MarshmallowWorld level={level} />;
}
