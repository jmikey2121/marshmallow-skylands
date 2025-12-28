"use client";

import * as THREE from "three";
import { useMemo } from "react";
import { Billboard, useTexture } from "@react-three/drei";

import { GENERATED_ALIGNMENT_BY_URL, type GeneratedAssetAlignment } from "@/game/assets/generatedAssetAlignment";

type Anchor = "center" | "bottom";

function getAlignment(url: string): GeneratedAssetAlignment | null {
  return GENERATED_ALIGNMENT_BY_URL[url] ?? null;
}

export function AlignedBillboardSprite(props: {
  url: string;
  position?: [number, number, number];
  size: [number, number];
  anchor?: Anchor;
  tight?: boolean;
  opacity?: number;
  color?: THREE.ColorRepresentation;
}) {
  const { url, position = [0, 0, 0], size, anchor = "center", tight = true, opacity = 1, color = "#ffffff" } = props;

  const tex = useTexture(url);
  tex.colorSpace = THREE.SRGBColorSpace;

  const align = useMemo(() => getAlignment(url), [url]);

  const [baseW, baseH] = size;
  const scale = tight && align ? align.tightScale : 1;
  const w = baseW * scale;
  const h = baseH * scale;

  const offsetX = align ? align.center.x * w : 0;
  const offsetY =
    align
      ? (anchor === "bottom" ? align.bottom.y * h : align.center.y * h)
      : 0;

  return (
    <Billboard position={position}>
      <mesh position={[offsetX, offsetY, 0]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial
          map={tex}
          transparent
          alphaTest={0.02}
          depthWrite={false}
          opacity={opacity}
          color={color}
        />
      </mesh>
    </Billboard>
  );
}
