"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, useTexture } from "@react-three/drei";
import { BallCollider, RigidBody } from "@react-three/rapier";
import { Vector3, type Group } from "three";

import { audio } from "@/game/audio/audio";
import { useGameStore } from "@/game/state/store";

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

  const starTex = useTexture("/generated/sugar_star.png");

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
  if (collectedIds[key]) return null;

  const isBonusStar = kind === "star" && !countsTowardGoal;
  const radius = kind === "sprinkle" ? 0.45 : isBonusStar ? 0.7 : 0.6;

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
          <mesh castShadow>
            <cylinderGeometry args={[0.22, 0.22, 0.08, 18]} />
            <meshStandardMaterial
              color="#fff2a8"
              emissive="#fff2a8"
              emissiveIntensity={0.25}
              roughness={0.35}
              metalness={0.15}
            />
          </mesh>
        ) : (
          <Billboard>
            <mesh>
              <planeGeometry args={[isBonusStar ? 1.35 : 1.1, isBonusStar ? 1.35 : 1.1]} />
              <meshBasicMaterial
                map={starTex}
                transparent
                depthWrite={false}
                opacity={isBonusStar ? 1 : 0.95}
              />
            </mesh>
          </Billboard>
        )}
      </group>
    </group>
  );
}
