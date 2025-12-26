"use client";

import { useEffect, useMemo, useState } from "react";

import { useGameStore } from "@/game/state/store";
import { useFpsText } from "@/game/utils/perf";

function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 1000);
  return `${m}:${s.toString().padStart(2, "0")}.${Math.floor(ms / 10)
    .toString()
    .padStart(2, "0")}`;
}

export function HUD() {
  const status = useGameStore((s) => s.status);
  const levelName = useGameStore((s) => s.levelName);
  const timerSec = useGameStore((s) => s.timerSec);
  const collected = useGameStore((s) => s.collected);
  const required = useGameStore((s) => s.required);
  const deaths = useGameStore((s) => s.deaths);
  const isGoalMet = useGameStore((s) => s.isGoalMet);
  const toggleFps = useGameStore((s) => s.toggleFps);
  const showFps = useGameStore((s) => s.showFps);
  const fxToken = useGameStore((s) => s.fxToken);
  const lastFx = useGameStore((s) => s.lastFx);

  const [collectPopId, setCollectPopId] = useState(0);
  const [showPlusOne, setShowPlusOne] = useState(false);

  useEffect(() => {
    if (!lastFx) return;
    if (lastFx.kind !== "collect") return;
    setCollectPopId((v) => v + 1);
    setShowPlusOne(true);
    const t = window.setTimeout(() => setShowPlusOne(false), 650);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fxToken]);

  const fpsText = useFpsText(showFps);
  const goalText = required > 0 ? `${collected}/${required}` : "Portal";

  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="pointer-events-auto absolute left-4 top-4 rounded-xl border border-foreground/15 bg-background/70 px-3 py-2 backdrop-blur">
        <div className="text-sm font-medium">{levelName || ""}</div>
        <div className="mt-1 flex items-center gap-3 text-sm text-foreground/70">
          <div>Time: {formatTime(timerSec)}</div>
          <div className="relative flex items-center gap-2">
            <span>Goal:</span>
            {required > 0 ? (
              <span key={collectPopId} className="inline-flex items-center gap-1">
                <img
                  src="/generated/sugar_star.png"
                  alt="Star"
                  className="h-4 w-4"
                />
                {goalText}
              </span>
            ) : (
              <span>{goalText}</span>
            )}
            {showPlusOne ? (
              <span className="absolute -right-8 -top-3 text-xs text-foreground/70">+1</span>
            ) : null}
          </div>
          <div>Falls: {deaths}</div>
          <button
            type="button"
            onClick={toggleFps}
            className="rounded-full border border-foreground/15 px-3 py-1 text-xs"
          >
            FPS
          </button>
        </div>
        {showFps ? <div className="mt-1 text-xs text-foreground/70">{fpsText}</div> : null}
        <div className="mt-1 text-xs text-foreground/60">WASD, Space, Shift, R, Esc</div>
      </div>

      {status === "level-complete" ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-2xl border border-foreground/15 bg-background/80 px-6 py-4 text-center backdrop-blur">
            <div className="text-lg font-semibold">Level Complete</div>
            <div className="mt-1 text-sm text-foreground/70">
              {isGoalMet() ? "Loading next level..." : ""}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
