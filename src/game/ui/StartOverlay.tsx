"use client";

import { useEffect, useMemo, useState } from "react";

import { useGameStore } from "@/game/state/store";

const STORAGE_KEY = "marshmallow-skylands.skipStartOverlay";

function getSkipFlag(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_KEY) === "1";
}

export function StartOverlay() {
  const status = useGameStore((s) => s.status);
  const hydrated = useGameStore((s) => s.hydrated);
  const resume = useGameStore((s) => s.resume);
  const required = useGameStore((s) => s.required);

  const [dontShowAgain, setDontShowAgain] = useState(false);

  const shouldShow = status === "start";

  const goalLine = useMemo(() => {
    if (required > 0) return `Goal: Collect ${required} → Reach Portal`;
    return "Goal: Reach Portal";
  }, [required]);

  useEffect(() => {
    if (!hydrated) return;
    if (!shouldShow) return;
    if (getSkipFlag()) resume();
  }, [hydrated, resume, shouldShow]);

  if (!shouldShow) return null;

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur">
      <div className="w-full max-w-md rounded-2xl border border-foreground/15 bg-background px-6 py-5">
        <div className="text-lg font-semibold">Marshmallow Skylands</div>
        <div className="mt-2 text-sm text-foreground/70">
          WASD / Space / Shift / R / Esc
        </div>
        <div className="mt-1 text-sm text-foreground/70">{goalLine}</div>

        <button
          type="button"
          className="mt-4 h-11 w-full rounded-full bg-foreground text-background"
          onClick={() => {
            if (dontShowAgain && typeof window !== "undefined") {
              window.localStorage.setItem(STORAGE_KEY, "1");
            }
            resume();
          }}
        >
          Click to Play
        </button>

        <label className="mt-4 flex cursor-pointer select-none items-center gap-2 text-sm text-foreground/70">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(e) => setDontShowAgain(e.target.checked)}
          />
          Don't show again
        </label>
      </div>
    </div>
  );
}
