"use client";

import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { TextureLoader } from "three";

export function Sky() {
  const skyTex = useLoader(TextureLoader, "/generated/cloud_sky.png");
  skyTex.colorSpace = THREE.SRGBColorSpace;

  return (
    <>
      <primitive attach="background" object={skyTex} />

      <Sparkles count={80} scale={40} size={1.4} speed={0.25} opacity={0.6} />
    </>
  );
}
