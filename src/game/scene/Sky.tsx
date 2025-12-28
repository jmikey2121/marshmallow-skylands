"use client";

import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { TextureLoader } from "three";

import { useGameStore } from "@/game/state/store";

function getSkyUrlForLevel(levelId: string) {
  const m = /^l(\d+)$/.exec(levelId);
  const n = m ? Number(m[1]) : NaN;
  const preferAi = process.env.NEXT_PUBLIC_SKY_ART === "ai";
  if (Number.isFinite(n) && n >= 1 && n <= 10) {
    return preferAi ? `/generated/sky/sky_l${n}.png` : `/generated/sky/sky_l${n}.svg`;
  }
  return "/generated/cloud_sky.png";
}

export function Sky() {
  const levelId = useGameStore((s) => s.currentLevelId);
  const skyTex = useLoader(TextureLoader, getSkyUrlForLevel(levelId));
  skyTex.colorSpace = THREE.SRGBColorSpace;

  return (
    <>
      <primitive attach="background" object={skyTex} />

      <Sparkles count={80} scale={40} size={1.4} speed={0.25} opacity={0.6} />
    </>
  );
}
