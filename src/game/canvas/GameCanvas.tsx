"use client";

import { Suspense, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";

import { Lighting } from "@/game/scene/Lighting";
import { Sky } from "@/game/scene/Sky";
import { WorldFx } from "@/game/scene/WorldFx";
import { Player } from "@/game/player/Player";
import { LevelManager } from "@/game/level/LevelManager";
import { useGameStore } from "@/game/state/store";

function Tick() {
  const tick = useGameStore((s) => s.tick);
  const status = useGameStore((s) => s.status);
  useFrame((_, dt) => {
    if (status === "playing") tick(dt);
  });
  return null;
}

export function GameCanvas() {
  const graphicsMode = useGameStore((s) => s.graphicsMode);
  const cameraFov = useGameStore((s) => s.cameraFov);
  const hydrate = useGameStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const enablePost = graphicsMode !== "low";
  const enableShadows = graphicsMode !== "low";

  return (
    <Canvas
      className="absolute inset-0"
      style={{ touchAction: "none" }}
      shadows={enableShadows}
      dpr={[1, 2]}
      camera={{ fov: cameraFov, near: 0.1, far: 200, position: [0, 7, 12] }}
    >
      <Suspense fallback={null}>
        <Sky />
        <Lighting />
        <Physics gravity={[0, -18, 0]} timeStep="vary">
          <Tick />
          <LevelManager />
          <WorldFx />
          <Player />
        </Physics>

        {enablePost ? (
          <EffectComposer multisampling={0}>
            <Bloom luminanceThreshold={0.85} intensity={0.28} mipmapBlur />
            <Vignette eskil={false} offset={0.15} darkness={0.5} />
          </EffectComposer>
        ) : null}
      </Suspense>
    </Canvas>
  );
}
