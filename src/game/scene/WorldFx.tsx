"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { Billboard, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Color, type Mesh, type MeshBasicMaterial, Vector3 } from "three";

import { useGameStore } from "@/game/state/store";
import { getVfxUrl } from "@/game/assets/gameAssets";
import { GENERATED_ALIGNMENT_BY_URL } from "@/game/assets/generatedAssetAlignment";

type FxKind = "jump" | "land" | "collect" | "sprinkle";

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

  const vfxUrls = useMemo(
    () => ({
      jump: getVfxUrl("jump", "static"),
      land: getVfxUrl("land", "static"),
      collect: getVfxUrl("collect", "static"),
      sprinkle: getVfxUrl("sprinkle", "static"),
    }),
    []
  );

  const textures = useTexture(vfxUrls as any) as any;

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
      // Bigger burst: 11 puffs.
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
        [0.18, 0.14, 0.18],
        [-0.18, 0.16, -0.18],
        [0.0, 0.2, -0.28],
        [0.0, 0.18, 0.3],
      ];
      for (const o of offsets) {
        add("collect", [x + o[0], y + o[1], z + o[2]], 0.55 + strength * 0.45);
      }
      return;
    }

    if (lastFx.kind === "sprinkle") {
      const x = lastFx.position[0];
      const y = lastFx.position[1];
      const z = lastFx.position[2];
      const offsets: Array<[number, number, number]> = [
        [0, 0, 0],
        [0.12, 0.06, -0.1],
        [-0.12, 0.05, 0.08],
        [0.05, 0.03, 0.15],
      ];
      for (const o of offsets) {
        add("sprinkle", [x + o[0], y + o[1], z + o[2]], 0.45 + strength * 0.35);
      }
      return;
    }

    if (lastFx.kind === "jump") {
      // Tiny trail for jump 2/3.
      const jumpStrength = strength;
      if (jumpStrength >= 0.55) {
        const x = lastFx.position[0];
        const y = lastFx.position[1];
        const z = lastFx.position[2];
        const offsets: Array<[number, number, number]> = [
          [0.08, 0.06, -0.12],
          [-0.08, 0.04, -0.1],
          [0.0, 0.08, -0.18],
        ];
        for (const o of offsets) {
          add("jump", [x + o[0], y + o[1], z + o[2]], 0.25 + jumpStrength * 0.35);
        }
        return;
      }
    }

    add(lastFx.kind, lastFx.position, strength);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fxToken]);

  useFrame(() => {
    const now = performance.now();
    setFx((cur) => cur.filter((f) => now - f.startMs < 650));
  });

  const tintJump = useMemo(() => new Color("#ffffff"), []);
  const tintLand = useMemo(() => new Color("#ffffff"), []);
  const tintCollect = useMemo(() => new Color("#fff2a8"), []);
  const tintSprinkle = useMemo(() => new Color("#ffffff"), []);

  return (
    <group>
      {fx.map((f) => (
        <FxSprite
          key={f.id}
          fx={f}
          url={vfxUrls[f.kind] ?? vfxUrls.collect}
          tex={textures[f.kind] ?? textures.collect}
          tintJump={tintJump}
          tintLand={tintLand}
          tintCollect={tintCollect}
          tintSprinkle={tintSprinkle}
        />
      ))}
    </group>
  );
}

function FxSprite({
  fx,
  url,
  tex,
  tintJump,
  tintLand,
  tintCollect,
  tintSprinkle,
}: {
  fx: FxInstance;
  url: string;
  tex: any;
  tintJump: Color;
  tintLand: Color;
  tintCollect: Color;
  tintSprinkle: Color;
}) {
  const meshRef = useRef<Mesh | null>(null);
  const matRef = useRef<MeshBasicMaterial | null>(null);
  const billboardPos = useMemo(() => fx.pos.clone(), [fx.pos]);

  useFrame(() => {
    const age = (performance.now() - fx.startMs) / 1000;
    const t = Math.min(1, Math.max(0, age / 0.65));

    const easeOut = 1 - Math.pow(1 - t, 2);
    const baseScale =
      fx.kind === "land" ? 1.6 : fx.kind === "collect" ? 1.1 : fx.kind === "sprinkle" ? 0.95 : 1.0;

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

  const tint =
    fx.kind === "collect"
      ? tintCollect
      : fx.kind === "sprinkle"
        ? tintSprinkle
        : fx.kind === "land"
          ? tintLand
          : tintJump;

  // Land dust sprites often have a very low-alpha background haze that reads as a square.
  // Use a higher cutoff just for land.
  const alphaTest = fx.kind === "land" ? 0.085 : 0.02;

  return (
    <Billboard position={billboardPos}>
      <mesh
        ref={meshRef}
        position={[
          (GENERATED_ALIGNMENT_BY_URL[url]?.center?.x ?? 0) * 1,
          0.12 + (GENERATED_ALIGNMENT_BY_URL[url]?.center?.y ?? 0) * 1,
          0,
        ]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          ref={matRef}
          map={tex}
          transparent
          alphaTest={alphaTest}
          depthWrite={false}
          opacity={1}
          color={tint}
        />
      </mesh>
    </Billboard>
  );
}
