"use client";

import Link from "next/link";
import { useEffect } from "react";

import { useGameStore } from "@/game/state/store";
import { GENERATED_CHARACTERS } from "@/game/assets/characters";

export default function Home() {
  const selectedCharacter = useGameStore((s) => s.selectedCharacter);
  const setSelectedCharacter = useGameStore((s) => s.setSelectedCharacter);
  const graphicsMode = useGameStore((s) => s.graphicsMode);
  const setGraphicsMode = useGameStore((s) => s.setGraphicsMode);

  // Ensure persisted settings hydrate once on the client.
  const hydrate = useGameStore((s) => s.hydrate);
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <main className="mx-auto flex min-h-[100dvh] w-full max-w-3xl flex-col justify-center gap-8 px-6 py-12">
        <header className="space-y-2">
          <h1 className="text-balance text-4xl font-semibold tracking-tight">
            Marshmallow Skylands
          </h1>
          <p className="text-pretty text-foreground/70">
            Float between puffy pads, collect Sugar Stars, reach the portal.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-sm font-medium text-foreground/70">
            Character
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
            {GENERATED_CHARACTERS.map((c) => {
              const active = selectedCharacter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCharacter(c.id)}
                  className={
                    "group overflow-hidden rounded-2xl border bg-background p-2 text-left transition-colors " +
                    (active
                      ? "border-foreground bg-foreground/5"
                      : "border-foreground/20 hover:bg-foreground/5")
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
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-medium text-foreground/70">
            Graphics
          </h2>
          <div className="flex flex-wrap gap-2">
            {(["low", "med", "high"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setGraphicsMode(mode)}
                className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                  graphicsMode === mode
                    ? "border-foreground"
                    : "border-foreground/20 hover:bg-foreground/5"
                }`}
              >
                {mode.toUpperCase()}
              </button>
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/play"
            className="inline-flex h-12 items-center justify-center rounded-full bg-foreground px-6 text-background"
          >
            Play
          </Link>
          <div className="flex items-center text-sm text-foreground/70">
            Controls: WASD, Space, Shift, R, Esc
          </div>
        </div>
      </main>
    </div>
  );
}
