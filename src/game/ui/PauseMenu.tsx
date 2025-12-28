"use client";

import { useGameStore } from "@/game/state/store";
import { getUiIconUrl } from "@/game/assets/gameAssets";

export function PauseMenu() {
  const status = useGameStore((s) => s.status);
  const resume = useGameStore((s) => s.resume);
  const restartLevel = useGameStore((s) => s.restartLevel);
  const queueRespawn = useGameStore((s) => s.queueRespawn);
  const graphicsMode = useGameStore((s) => s.graphicsMode);
  const setGraphicsMode = useGameStore((s) => s.setGraphicsMode);

  const cameraFov = useGameStore((s) => s.cameraFov);
  const setCameraFov = useGameStore((s) => s.setCameraFov);
  const cameraSensitivity = useGameStore((s) => s.cameraSensitivity);
  const setCameraSensitivity = useGameStore((s) => s.setCameraSensitivity);
  const cameraAutoBehind = useGameStore((s) => s.cameraAutoBehind);
  const toggleCameraAutoBehind = useGameStore((s) => s.toggleCameraAutoBehind);

  if (status !== "paused") return null;

  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur">
      <div className="w-full max-w-sm rounded-2xl border border-foreground/15 bg-background px-6 py-5">
        <div className="text-lg font-semibold">Paused</div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={resume}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-background"
          >
            <img
              src={getUiIconUrl("resume")}
              alt=""
              className="h-5 w-5 object-contain"
              draggable={false}
            />
            Resume
          </button>
          <button
            type="button"
            onClick={() => {
              resume();
              queueRespawn();
            }}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-foreground/15 px-5"
          >
            <img
              src={getUiIconUrl("checkpoint")}
              alt=""
              className="h-5 w-5 object-contain"
              draggable={false}
            />
            Checkpoint
          </button>
        </div>

        <button
          type="button"
          onClick={restartLevel}
          className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-full border border-foreground/15 px-5"
        >
          <img
            src={getUiIconUrl("restart")}
            alt=""
            className="h-5 w-5 object-contain"
            draggable={false}
          />
          Restart Level
        </button>

        <div className="mt-4 text-sm font-medium text-foreground/70">Graphics</div>
        <div className="mt-2 flex gap-2">
          {(["low", "med", "high"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setGraphicsMode(m)}
              className={`h-9 flex-1 rounded-full border px-4 text-sm ${
                graphicsMode === m ? "border-foreground" : "border-foreground/15"
              }`}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="mt-4 text-xs text-foreground/60">
          Esc: resume/pause · R: tap respawn / hold restart
        </div>

        <div className="mt-4 text-sm font-medium text-foreground/70">Camera</div>

        <div className="mt-2 text-xs text-foreground/60">FOV: {Math.round(cameraFov)}</div>
        <input
          className="mt-1 w-full"
          type="range"
          min={75}
          max={95}
          step={1}
          value={cameraFov}
          onChange={(e) => setCameraFov(Number(e.target.value))}
        />

        <div className="mt-3 text-xs text-foreground/60">
          Sensitivity: {cameraSensitivity.toFixed(1)}
        </div>
        <input
          className="mt-1 w-full"
          type="range"
          min={0.5}
          max={2}
          step={0.1}
          value={cameraSensitivity}
          onChange={(e) => setCameraSensitivity(Number(e.target.value))}
        />

        <label className="mt-3 flex cursor-pointer select-none items-center gap-2 text-sm text-foreground/70">
          <input
            type="checkbox"
            checked={cameraAutoBehind}
            onChange={toggleCameraAutoBehind}
          />
          Auto-behind alignment
        </label>

        <div className="mt-3 text-xs text-foreground/60">
          Controls: WASD / Arrows, Space, Shift, R (tap/hold), Esc
        </div>
      </div>
    </div>
  );
}
