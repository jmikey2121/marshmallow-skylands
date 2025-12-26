"use client";

import { CuboidCollider, RigidBody } from "@react-three/rapier";

import { audio } from "@/game/audio/audio";
import { useGameStore } from "@/game/state/store";

export function Checkpoint({ position }: { position: [number, number, number] }) {
  const setCheckpoint = useGameStore((s) => s.setCheckpoint);
  const checkpointPos = useGameStore((s) => s.checkpointPos);

  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CuboidCollider
        args={[1.2, 1.2, 1.2]}
        sensor
        onIntersectionEnter={(e) => {
          const otherName = e.other.rigidBodyObject?.name;
          if (otherName !== "player") return;
          if (checkpointPos === position) return;
          setCheckpoint(position);
          audio.checkpoint();
        }}
      />
      <mesh>
        <cylinderGeometry args={[0.18, 0.18, 2.2, 10]} />
        <meshStandardMaterial color="#ffffff" roughness={0.6} metalness={0.0} />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <sphereGeometry args={[0.22, 12, 12]} />
        <meshStandardMaterial color="#c9fff0" emissive="#c9fff0" emissiveIntensity={0.25} roughness={0.35} />
      </mesh>
    </RigidBody>
  );
}
