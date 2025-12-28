"use client";

import { GameCanvas } from "@/game/canvas/GameCanvas";
import { HUD } from "@/game/ui/HUD";
import { PauseMenu } from "@/game/ui/PauseMenu";

import { GameErrorBoundary } from "@/game/ui/GameErrorBoundary";
import { RespawnFade } from "@/game/ui/RespawnFade";
import { StartOverlay } from "@/game/ui/StartOverlay";

export default function PlayPage() {
  return (
    <div className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-background text-foreground">
      <GameErrorBoundary>
        <GameCanvas />
        <HUD />
        <PauseMenu />
        <RespawnFade />
        <StartOverlay />
      </GameErrorBoundary>
    </div>
  );
}
