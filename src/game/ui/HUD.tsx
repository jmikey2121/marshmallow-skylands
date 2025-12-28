"use client";

import { useEffect, useState } from "react";

import { useGameStore } from "@/game/state/store";
import { useFpsText } from "@/game/utils/perf";
import { getHudStarIconUrl } from "@/game/assets/gameAssets";
import { TouchControls } from "@/game/ui/TouchControls";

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
  const bonusCollected = useGameStore((s) => s.bonusCollected);
  const bonusTotal = useGameStore((s) => s.bonusTotal);
  const sprinkles = useGameStore((s) => s.sprinkles);
  const sprinklesTotal = useGameStore((s) => s.sprinklesTotal);
  const required = useGameStore((s) => s.required);
  const timeParSec = useGameStore((s) => s.timeParSec);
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
  const parText = timeParSec ? formatTime(timeParSec) : null;
  const starIconUrl = getHudStarIconUrl();

  return (
    <div className="pointer-events-none absolute inset-0">
      <TouchControls />
      <div className="pointer-events-auto absolute left-2 top-2 max-w-[92vw] rounded-xl border border-foreground/15 bg-background/70 px-2 py-2 backdrop-blur sm:left-4 sm:top-4 sm:px-3">
        <div className="text-xs font-medium sm:text-sm">{levelName || ""}</div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground/70 sm:text-sm">
          <div>Time: {formatTime(timerSec)}</div>
          {parText ? <div>Par: {parText}</div> : null}
          <div className="relative flex items-center gap-2">
            <span>Goal:</span>
            {required > 0 ? (
              <span key={collectPopId} className="inline-flex items-center gap-1">
                <img
                  src={starIconUrl}
                  alt="Star"
                  className="h-3 w-3 sm:h-4 sm:w-4"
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

          {bonusTotal > 0 ? (
            <div className="inline-flex items-center gap-2">
              <span>Bonus:</span>
              <span className="inline-flex items-center gap-1">
                <img
                  src={starIconUrl}
                  alt="Bonus star"
                  className="h-3 w-3 opacity-80 sm:h-4 sm:w-4"
                />
                {bonusCollected}/{bonusTotal}
              </span>
            </div>
          ) : null}

          {sprinklesTotal > 0 ? <div>Sprinkles: {sprinkles}</div> : null}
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
        <div className="mt-1 hidden text-xs text-foreground/60 sm:block">WASD, Space, Shift, R, Esc</div>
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
