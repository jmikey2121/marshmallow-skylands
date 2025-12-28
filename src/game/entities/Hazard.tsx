"use client";

import { CuboidCollider, RigidBody } from "@react-three/rapier";

import { audio } from "@/game/audio/audio";
import { useGameStore } from "@/game/state/store";
import { useMemo } from "react";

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

  const baseY = useMemo(() => -size[1] * 0.5 + 0.05, [size]);
  const radius = useMemo(() => Math.max(size[0], size[2]) * 0.45, [size]);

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

      {/* 3D hazard visuals (no billboards) */}
      {kind === "hotCocoa" ? (
        <group position={[0, baseY, 0]}>
          <mesh castShadow receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[radius, 26]} />
            <meshStandardMaterial color="#3b2416" roughness={0.95} metalness={0.0} />
          </mesh>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[radius * 0.62, radius * 0.92, 26]} />
            <meshStandardMaterial color="#5c3a22" roughness={0.85} metalness={0.0} transparent opacity={0.85} />
          </mesh>
          {/* Tiny bubbles */}
          <mesh position={[radius * 0.2, 0.06, -radius * 0.1]} castShadow>
            <sphereGeometry args={[Math.max(0.08, radius * 0.06), 12, 12]} />
            <meshStandardMaterial color="#7a4a2a" roughness={0.55} metalness={0.05} />
          </mesh>
          <mesh position={[-radius * 0.18, 0.05, radius * 0.16]} castShadow>
            <sphereGeometry args={[Math.max(0.07, radius * 0.05), 12, 12]} />
            <meshStandardMaterial color="#6a4026" roughness={0.55} metalness={0.05} />
          </mesh>
        </group>
      ) : (
        <group position={[0, baseY + 0.12, 0]}>
          {/* Sprinkle spikes */}
          {Array.from({ length: 7 }).map((_, i) => {
            const a = (i / 7) * Math.PI * 2;
            const r = radius * (0.18 + (i % 3) * 0.06);
            const x = Math.cos(a) * r;
            const z = Math.sin(a) * r;
            const h = 0.55 + (i % 4) * 0.18;
            const c = i % 3 === 0 ? "#74c0fc" : i % 3 === 1 ? "#ffd43b" : "#b197fc";
            return (
              <mesh key={i} position={[x, h * 0.5, z]} rotation={[0.35, a, 0]} castShadow receiveShadow>
                <coneGeometry args={[0.14, h, 10]} />
                <meshStandardMaterial color={c} roughness={0.55} metalness={0.05} emissive={c} emissiveIntensity={0.08} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.02, 0]} castShadow receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[radius * 0.6, 22]} />
            <meshStandardMaterial color="#ffffff" roughness={0.85} metalness={0.02} transparent opacity={0.35} />
          </mesh>
        </group>
      )}
    </RigidBody>
  );
}
