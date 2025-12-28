"use client";

import { CuboidCollider, RigidBody } from "@react-three/rapier";

import { audio } from "@/game/audio/audio";
import { useGameStore } from "@/game/state/store";

export function Hazard({
  position,
  size = [4, 2, 4],
  kind,
}: {
  position: [number, number, number];
  size?: [number, number, number];
  kind: "sprinkles" | "hotCocoa";
}) {
  const onHazard = useGameStore((s) => s.onHazard);
  const queueRespawn = useGameStore((s) => s.queueRespawn);

  const half: [number, number, number] = [size[0] / 2, size[1] / 2, size[2] / 2];

  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CuboidCollider
        args={half}
        sensor
        onIntersectionEnter={(e) => {
          const otherName = e.other.rigidBodyObject?.name;
          if (otherName !== "player") return;
          onHazard();
          audio.hazard();
          queueRespawn();
        }}
      />
      {/* Visible hint */}
      <mesh>
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={kind === "hotCocoa" ? "#5a3a2a" : "#ff7edb"}
          transparent
          opacity={0.22}
          roughness={0.8}
        />
      </mesh>
    </RigidBody>
  );
}
