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
}: {
  id: string;
  levelId: string;
  position: [number, number, number];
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
    g.position.set(base.x, base.y + Math.sin(t * 2.2) * 0.25, base.z);
    g.rotation.y = t * 1.8;
  });

  const key = `${levelId}:${id}`;
  if (collectedIds[key]) return null;

  return (
    <group>
      <RigidBody type="fixed" colliders={false} position={position}>
        <BallCollider
          args={[0.6]}
          sensor
          onIntersectionEnter={(e) => {
            const otherName = e.other.rigidBodyObject?.name;
            if (otherName !== "player") return;
            collect(key);
            emitFx("collect", position, 0.7);
            audio.pickup();
          }}
        />
      </RigidBody>

      <group ref={root}>
        <Billboard>
          <mesh>
            <planeGeometry args={[1.1, 1.1]} />
            <meshBasicMaterial map={starTex} transparent depthWrite={false} opacity={0.95} />
          </mesh>
        </Billboard>
      </group>
    </group>
  );
}
