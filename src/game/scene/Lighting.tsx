"use client";

import { useGameStore } from "@/game/state/store";

export function Lighting() {
  const graphicsMode = useGameStore((s) => s.graphicsMode);
  const shadows = graphicsMode !== "low";

  return (
    <>
      <hemisphereLight intensity={0.9} groundColor="#f6e9ff" color="#d7f1ff" />
      <directionalLight
        position={[12, 16, 10]}
        intensity={1.0}
        castShadow={shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
      />
      <ambientLight intensity={0.25} />
    </>
  );
}
