"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { DoubleSide, Group, Vector3 } from "three";

import { audio } from "@/game/audio/audio";
import { useGameStore } from "@/game/state/store";

function CheckpointFlag({ raised }: { raised: boolean }) {
  const root = useRef<Group | null>(null);
  const flag = useRef<Group | null>(null);

  const targetRaise = raised ? 1 : 0;
  const raise01 = useRef(0);

  useFrame(({ clock }, dt) => {
    const g = root.current;
    const f = flag.current;
    if (!g || !f) return;

    // Smooth raise animation.
    const t = 1 - Math.exp(-dt * 6);
    raise01.current += (targetRaise - raise01.current) * t;

    const now = clock.getElapsedTime();
    g.rotation.y = now * 0.35;

    // Raise the flag up the pole.
    f.position.y = 0.25 + raise01.current * 0.85;
    // Gentle waving.
    f.rotation.z = Math.sin(now * 2.2) * (0.08 + raise01.current * 0.06);
  });

  const poleMat = useMemo(() => ({ color: "#ffffff", roughness: 0.55, metalness: 0.02 }), []);
  const capMat = useMemo(() => ({ color: "#c9fff0", roughness: 0.35, metalness: 0.05, emissive: "#c9fff0", emissiveIntensity: 0.25 }), []);
  const flagMat = useMemo(() => ({ color: "#ffd6ef", roughness: 0.6, metalness: 0.0, emissive: "#ffd6ef", emissiveIntensity: 0.12 }), []);

  return (
    <group ref={root}>
      {/* Puffy marshmallow base */}
      <group position={[0, -0.15, 0]}>
        <mesh castShadow receiveShadow position={[0.25, 0, 0.1]}>
          <sphereGeometry args={[0.55, 18, 18]} />
          <meshStandardMaterial color="#ffffff" roughness={0.78} metalness={0.02} />
        </mesh>
        <mesh castShadow receiveShadow position={[-0.25, 0, -0.1]}>
          <sphereGeometry args={[0.5, 18, 18]} />
          <meshStandardMaterial color="#ffffff" roughness={0.78} metalness={0.02} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, -0.05, 0]}>
          <sphereGeometry args={[0.6, 18, 18]} />
          <meshStandardMaterial color="#ffffff" roughness={0.78} metalness={0.02} />
        </mesh>
      </group>

      {/* Pole */}
      <mesh castShadow receiveShadow position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.08, 0.09, 2.1, 10]} />
        <meshStandardMaterial
          color={poleMat.color}
          roughness={poleMat.roughness}
          metalness={poleMat.metalness}
        />
      </mesh>
      <mesh castShadow position={[0, 2.05, 0]}>
        <sphereGeometry args={[0.16, 14, 14]} />
        <meshStandardMaterial
          color={capMat.color}
          roughness={capMat.roughness}
          metalness={capMat.metalness}
          emissive={capMat.emissive as any}
          emissiveIntensity={capMat.emissiveIntensity}
        />
      </mesh>

      {/* Flag */}
      <group ref={flag} position={[0.22, 0.25, 0]}>
        <mesh castShadow receiveShadow rotation={[0, 0, 0]}>
          <planeGeometry args={[0.9, 0.55, 1, 1]} />
          <meshStandardMaterial
            side={DoubleSide}
            color={flagMat.color}
            roughness={flagMat.roughness}
            metalness={flagMat.metalness}
            emissive={flagMat.emissive as any}
            emissiveIntensity={flagMat.emissiveIntensity}
          />
        </mesh>
        {/* Little sprinkle dot */}
        <mesh position={[0.18, 0.05, 0.03]} castShadow>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#74c0fc" roughness={0.45} metalness={0.08} emissive="#74c0fc" emissiveIntensity={0.18} />
        </mesh>
      </group>
    </group>
  );
}

export function Checkpoint({ position }: { position: [number, number, number] }) {
  const setCheckpoint = useGameStore((s) => s.setCheckpoint);
  const checkpointPos = useGameStore((s) => s.checkpointPos);
  const raised = checkpointPos?.[0] === position[0] && checkpointPos?.[1] === position[1] && checkpointPos?.[2] === position[2];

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
      <CheckpointFlag raised={raised} />
    </RigidBody>
  );
}
