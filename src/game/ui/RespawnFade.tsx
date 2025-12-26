"use client";

import { useEffect, useState } from "react";

import { useGameStore } from "@/game/state/store";

export function RespawnFade() {
  const lastRespawnAtMs = useGameStore((s) => s.lastRespawnAtMs);
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!lastRespawnAtMs) return;
    setVisible(true);
    setFading(false);

    const raf = window.requestAnimationFrame(() => {
      setFading(true);
    });

    const t = window.setTimeout(() => {
      setVisible(false);
    }, 300);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [lastRespawnAtMs]);

  if (!visible) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
      <div
        className={
          "rounded-full border border-foreground/15 bg-background/70 px-4 py-2 text-sm text-foreground/80 backdrop-blur transition-opacity duration-300 " +
          (fading ? "opacity-0" : "opacity-100")
        }
      >
        Respawn
      </div>
    </div>
  );
}
