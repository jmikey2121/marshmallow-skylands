"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BallCollider, RigidBody } from "@react-three/rapier";
import { Vector3, type Group, Shape } from "three";

import { audio } from "@/game/audio/audio";
import { useGameStore } from "@/game/state/store";
import { hashStringToUint32 } from "@/game/assets/pick";

function makeStarShape(outerR: number, innerR: number, points = 5) {
  const shape = new Shape();
  const step = Math.PI / points;

  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + i * step;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function rand01(seed: number) {
  // Simple deterministic LCG-ish.
  const next = (seed * 1664525 + 1013904223) >>> 0;
  return { seed: next, value: next / 0xffffffff };
}

export function Collectible({
  id,
  levelId,
  position,
  kind = "star",
  countsTowardGoal = true,
}: {
  id: string;
  levelId: string;
  position: [number, number, number];
  kind?: "star" | "sprinkle";
  countsTowardGoal?: boolean;
}) {
  const collect = useGameStore((s) => s.collect);
  const collectedIds = useGameStore((s) => s.collectedIds);
  const emitFx = useGameStore((s) => s.emitFx);

  const isBonusStar = kind === "star" && !countsTowardGoal;

  const root = useRef<Group | null>(null);
  const base = useMemo(() => new Vector3(position[0], position[1], position[2]), [position]);

  useFrame(({ clock }) => {
    const g = root.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    const bob = kind === "sprinkle" ? 0.18 : 0.25;
    const spin = kind === "sprinkle" ? 2.2 : 1.8;
    g.position.set(base.x, base.y + Math.sin(t * 2.2) * bob, base.z);
    g.rotation.y = t * spin;
  });

  const key = `${levelId}:${id}`;
  const isCollected = collectedIds[key] === true;

  const radius = kind === "sprinkle" ? 0.45 : isBonusStar ? 0.7 : 0.6;

  const seed = useMemo(() => hashStringToUint32(key), [key]);

  const starShape = useMemo(() => makeStarShape(isBonusStar ? 0.55 : 0.46, isBonusStar ? 0.24 : 0.2), [isBonusStar]);

  const sprinklePieces = useMemo(() => {
    // A few small rods, each with stable random transforms/colors.
    let s = seed;
    const colors = ["#ff6b6b", "#74c0fc", "#b197fc", "#ffd43b", "#69db7c"]; // pastel-ish
    const count = 4;
    const out: Array<{ pos: [number, number, number]; rot: [number, number, number]; color: string; scale: number }> = [];
    for (let i = 0; i < count; i++) {
      let r;
      r = rand01(s); s = r.seed; const px = (r.value - 0.5) * 0.38;
      r = rand01(s); s = r.seed; const py = (r.value - 0.5) * 0.16;
      r = rand01(s); s = r.seed; const pz = (r.value - 0.5) * 0.38;

      r = rand01(s); s = r.seed; const rx = (r.value - 0.5) * 1.2;
      r = rand01(s); s = r.seed; const ry = r.value * Math.PI * 2;
      r = rand01(s); s = r.seed; const rz = (r.value - 0.5) * 1.2;

      r = rand01(s); s = r.seed; const cIdx = Math.floor(r.value * colors.length) % colors.length;
      r = rand01(s); s = r.seed; const scale = 0.85 + r.value * 0.35;

      out.push({
        pos: [px, py, pz],
        rot: [rx, ry, rz],
        color: colors[cIdx]!,
        scale,
      });
    }
    return out;
  }, [seed]);

  if (isCollected) return null;

  return (
    <group>
      <RigidBody type="fixed" colliders={false} position={position}>
        <BallCollider
          args={[radius]}
          sensor
          onIntersectionEnter={(e) => {
            const otherName = e.other.rigidBodyObject?.name;
            if (otherName !== "player") return;
            collect(key, { kind, countsTowardGoal });
            if (kind === "sprinkle") {
              emitFx("sprinkle", position, 0.55);
              audio.pickupSprinkle();
            } else {
              emitFx("collect", position, isBonusStar ? 0.9 : 0.75);
              audio.pickupStar();
            }
          }}
        />
      </RigidBody>

      <group ref={root}>
        {kind === "sprinkle" ? (
          <group>
            {sprinklePieces.map((p, idx) => (
              <mesh
                key={idx}
                position={p.pos}
                rotation={p.rot}
                scale={p.scale}
                castShadow
                receiveShadow
              >
                <capsuleGeometry args={[0.05, 0.22, 6, 12]} />
                <meshStandardMaterial color={p.color} roughness={0.45} metalness={0.12} emissive={p.color} emissiveIntensity={0.18} />
              </mesh>
            ))}
          </group>
        ) : (
          <mesh castShadow receiveShadow scale={isBonusStar ? 1.18 : 1.0}>
            <extrudeGeometry
              args={[
                starShape,
                {
                  depth: 0.18,
                  bevelEnabled: true,
                  bevelThickness: 0.05,
                  bevelSize: 0.04,
                  bevelOffset: 0,
                  bevelSegments: 2,
                  curveSegments: 18,
                },
              ]}
            />
            <meshStandardMaterial
              color={isBonusStar ? "#ffd43b" : "#fff3bf"}
              roughness={0.35}
              metalness={0.28}
              emissive={isBonusStar ? "#ffd43b" : "#fff3bf"}
              emissiveIntensity={isBonusStar ? 0.55 : 0.38}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}
