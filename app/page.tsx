"use client";

import Link from "next/link";
import { useEffect } from "react";

import { useGameStore } from "@/game/state/store";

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
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-8 px-6 py-12">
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setSelectedCharacter("unicorn")}
              className={`rounded-xl border p-4 text-left transition-colors ${
                selectedCharacter === "unicorn"
                  ? "border-foreground"
                  : "border-foreground/20 hover:bg-foreground/5"
              }`}
            >
              <div className="font-medium">Unicorn</div>
              <div className="text-sm text-foreground/70">
                Slightly higher jump
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSelectedCharacter("reindeer")}
              className={`rounded-xl border p-4 text-left transition-colors ${
                selectedCharacter === "reindeer"
                  ? "border-foreground"
                  : "border-foreground/20 hover:bg-foreground/5"
              }`}
            >
              <div className="font-medium">Reindeer</div>
              <div className="text-sm text-foreground/70">
                Slightly faster run
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCharacter("golden")}
              className={`rounded-xl border p-4 text-left transition-colors ${
                selectedCharacter === "golden"
                  ? "border-foreground"
                  : "border-foreground/20 hover:bg-foreground/5"
              }`}
            >
              <div className="font-medium">Golden</div>
              <div className="text-sm text-foreground/70">
                Best of both
              </div>
            </button>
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
