"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { Billboard, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Color, type Mesh, type MeshBasicMaterial, Vector3 } from "three";

import { useGameStore } from "@/game/state/store";

type FxKind = "jump" | "land" | "collect";

type FxInstance = {
  id: number;
  kind: FxKind;
  startMs: number;
  pos: Vector3;
  strength: number;
};

export function WorldFx() {
  const fxToken = useGameStore((s) => s.fxToken);
  const lastFx = useGameStore((s) => s.lastFx);

  const puffTex = useTexture("/generated/puff.png");

  const [fx, setFx] = useState<FxInstance[]>([]);
  const nextId = useMemo(() => ({ v: 1 }), []);

  useEffect(() => {
    if (!lastFx) return;
    const startMs = performance.now();

    const strength = Math.max(0, Math.min(1, lastFx.strength ?? 0.6));

    const add = (kind: FxKind, position: [number, number, number], s = strength) => {
      setFx((cur) => [
        ...cur,
        {
          id: nextId.v++,
          kind,
          startMs,
          pos: new Vector3(position[0], position[1], position[2]),
          strength: s,
        },
      ]);
    };

    if (lastFx.kind === "collect") {
      // Bigger burst: 7 puffs.
      const x = lastFx.position[0];
      const y = lastFx.position[1];
      const z = lastFx.position[2];
      const offsets: Array<[number, number, number]> = [
        [0, 0, 0],
        [0.25, 0.08, -0.15],
        [-0.22, 0.05, 0.18],
        [0.12, 0.02, 0.28],
        [-0.14, 0.1, -0.25],
        [0.32, 0.04, 0.06],
        [-0.3, 0.02, -0.02],
      ];
      for (const o of offsets) {
        add("collect", [x + o[0], y + o[1], z + o[2]], 0.55 + strength * 0.45);
      }
      return;
    }

    add(lastFx.kind, lastFx.position, strength);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fxToken]);

  useFrame(() => {
    const now = performance.now();
    setFx((cur) => cur.filter((f) => now - f.startMs < 500));
  });

  const tintJump = useMemo(() => new Color("#ffffff"), []);
  const tintLand = useMemo(() => new Color("#ffffff"), []);
  const tintCollect = useMemo(() => new Color("#fff2a8"), []);

  return (
    <group>
      {fx.map((f) => (
        <FxSprite
          key={f.id}
          fx={f}
          puffTex={puffTex}
          tintJump={tintJump}
          tintLand={tintLand}
          tintCollect={tintCollect}
        />
      ))}
    </group>
  );
}

function FxSprite({
  fx,
  puffTex,
  tintJump,
  tintLand,
  tintCollect,
}: {
  fx: FxInstance;
  puffTex: any;
  tintJump: Color;
  tintLand: Color;
  tintCollect: Color;
}) {
  const meshRef = useRef<Mesh | null>(null);
  const matRef = useRef<MeshBasicMaterial | null>(null);
  const billboardPos = useMemo(() => fx.pos.clone(), [fx.pos]);

  useFrame(() => {
    const age = (performance.now() - fx.startMs) / 1000;
    const t = Math.min(1, Math.max(0, age / 0.5));

    const easeOut = 1 - Math.pow(1 - t, 2);
    const baseScale = fx.kind === "land" ? 1.6 : fx.kind === "collect" ? 1.05 : 1.0;

    const strengthScale = 0.9 + fx.strength * 1.15;
    const scale = baseScale * strengthScale * (0.55 + easeOut * 1.35);
    const opacity = 1 - easeOut;

    const m = meshRef.current;
    const mat = matRef.current;
    if (m) {
      m.scale.setScalar(scale);
      m.position.y = 0.12 + easeOut * (fx.kind === "land" ? 0.08 : 0.18);
    }
    if (mat) {
      mat.opacity = opacity;
    }
  });

  const tint = fx.kind === "collect" ? tintCollect : fx.kind === "land" ? tintLand : tintJump;

  return (
    <Billboard position={billboardPos}>
      <mesh ref={meshRef} position={[0, 0.12, 0]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          ref={matRef}
          map={puffTex}
          transparent
          depthWrite={false}
          opacity={1}
          color={tint}
        />
      </mesh>
    </Billboard>
  );
}
