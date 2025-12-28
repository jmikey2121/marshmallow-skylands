"use client";

import { useEffect, useMemo, useState } from "react";

import { useGameStore } from "@/game/state/store";
import { LEVELS } from "@/game/level/levels";
import { getUiIconUrl } from "@/game/assets/gameAssets";
import { GENERATED_CHARACTERS } from "@/game/assets/characters";

const STORAGE_KEY = "marshmallow-skylands.skipStartOverlay";

function getSkipFlag(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_KEY) === "1";
}

export function StartOverlay() {
  const status = useGameStore((s) => s.status);
  const hydrated = useGameStore((s) => s.hydrated);
  const resume = useGameStore((s) => s.resume);
  const startLevel = useGameStore((s) => s.startLevel);
  const currentLevelId = useGameStore((s) => s.currentLevelId);
  const required = useGameStore((s) => s.required);
  const selectedCharacter = useGameStore((s) => s.selectedCharacter);
  const setSelectedCharacter = useGameStore((s) => s.setSelectedCharacter);

  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [bangAt, setBangAt] = useState<number | null>(null);
  const [selectedLevelId, setSelectedLevelId] = useState(currentLevelId);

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

  useEffect(() => {
    setSelectedLevelId(currentLevelId);
  }, [currentLevelId]);

  if (!shouldShow) return null;

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur">
      <div className="retro-crt relative w-[min(92vw,44rem)] max-h-[92vh] overflow-y-auto rounded-2xl border border-foreground/20 bg-background px-4 py-5 sm:px-6 sm:py-6">
        <div className="retro-flicker">
          <div className="flex items-start justify-between gap-6">
            <div>
              <div className="text-xs font-medium tracking-[0.25em] text-foreground/70">
                SYSTEM BOOT
              </div>
              <h1 className="mt-2 text-balance font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                Welcome to Marshmallow Land
              </h1>
              <div className="retro-cursive mt-2 text-sm text-foreground/70">
                created by Summer and Skip
              </div>
            </div>

            <div className="hidden shrink-0 sm:block">
              <div className="rounded-xl border border-foreground/20 bg-foreground/5 px-4 py-3 font-mono text-xs text-foreground/80">
                <div className="tracking-[0.25em]">CONTROLS</div>
                <div className="mt-2 space-y-1 tracking-wide text-foreground/70">
                  <div>WASD: MOVE</div>
                  <div>SPACE: JUMP</div>
                  <div>SHIFT: DASH</div>
                  <div>R: RESPAWN</div>
                  <div>ESC: PAUSE</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-foreground/20 bg-foreground/5 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="font-mono text-xs tracking-[0.35em] text-foreground/70">
                PLAYER + LEVEL
              </div>
              <div className="font-mono text-xs text-foreground/70">{goalLine}</div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <div className="font-mono text-xs tracking-[0.35em] text-foreground/70">PLAYER SELECT</div>

                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
                  {GENERATED_CHARACTERS.map((c) => {
                    const active = selectedCharacter === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setSelectedCharacter(c.id);
                          setBangAt(Date.now());
                        }}
                        className={
                          "group overflow-hidden rounded-2xl border bg-background p-2 text-left transition-colors " +
                          (active ? "border-foreground bg-foreground/5" : "border-foreground/20 hover:bg-foreground/5")
                        }
                        title={c.label}
                      >
                        <div className="aspect-square w-full overflow-hidden rounded-xl border border-foreground/15 bg-foreground/5">
                          <img
                            src={c.previewUrl}
                            alt={c.label}
                            className="h-full w-full object-contain"
                            draggable={false}
                          />
                        </div>
                        <div
                          className={
                            "mt-2 min-h-[2.1rem] font-mono text-[10px] leading-tight tracking-[0.14em] sm:min-h-[2.25rem] sm:text-[11px] sm:tracking-[0.18em] " +
                            (active ? "text-foreground" : "text-foreground/80")
                          }
                        >
                          {c.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="font-mono text-xs tracking-[0.35em] text-foreground/70">LEVEL SELECT</div>
                <div className="mt-3 rounded-2xl border border-foreground/20 bg-background p-3">
                  <label className="block font-mono text-[11px] tracking-[0.25em] text-foreground/70">
                    START ON
                  </label>
                  <select
                    className="mt-2 h-10 w-full rounded-xl border border-foreground/20 bg-background px-3 font-mono text-sm text-foreground"
                    value={selectedLevelId}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSelectedLevelId(next);
                      startLevel(next);
                    }}
                  >
                    {LEVELS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.id.toUpperCase()} — {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                className="retro-press mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-foreground font-mono text-sm tracking-[0.25em] text-background"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new Event("ml-request-motion-permission"));
                  }
                  if (dontShowAgain && typeof window !== "undefined") {
                    window.localStorage.setItem(STORAGE_KEY, "1");
                  }
                  startLevel(selectedLevelId);
                  resume();
                }}
              >
                <img
                  src={getUiIconUrl("play")}
                  alt=""
                  className="h-5 w-5 object-contain"
                  draggable={false}
                />
                PRESS START
              </button>

              <label className="mt-1 flex select-none items-center justify-center gap-2 rounded-2xl border border-foreground/20 bg-background px-4 py-3 text-sm text-foreground/70 sm:w-64">
                <input
                  type="checkbox"
                  checked={dontShowAgain}
                  onChange={(e) => setDontShowAgain(e.target.checked)}
                />
                Don&apos;t show again
              </label>
            </div>
          </div>
        </div>

        {bangAt ? (
          <div
            key={bangAt}
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="retro-bang rounded-2xl border border-foreground/25 bg-background/70 px-6 py-3 font-mono text-2xl tracking-[0.35em] text-foreground">
              BANG!
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
