"use client";

import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, useTexture } from "@react-three/drei";
import { BallCollider, RigidBody } from "@react-three/rapier";
import { Vector3, type Group } from "three";

import { audio } from "@/game/audio/audio";
import { useGameStore } from "@/game/state/store";

export function Portal({ position }: { position: [number, number, number] }) {
  const status = useGameStore((s) => s.status);
  const collected = useGameStore((s) => s.collected);
  const required = useGameStore((s) => s.required);
  const completeLevel = useGameStore((s) => s.completeLevel);
  const advanceLevel = useGameStore((s) => s.advanceLevel);
  const lastLevelCompleteAtMs = useGameStore((s) => s.lastLevelCompleteAtMs);

  const root = useRef<Group | null>(null);
  const base = useMemo(() => new Vector3(position[0], position[1], position[2]), [position]);

  const ringTex = useTexture("/generated/portal_ring.png");

  useFrame(({ clock }) => {
    const g = root.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    g.rotation.y = t * 1.4;
    g.position.set(base.x, base.y + Math.sin(t * 2.0) * 0.15, base.z);
  });

  useEffect(() => {
    if (status !== "level-complete") return;
    if (!lastLevelCompleteAtMs) return;
    const timeout = window.setTimeout(() => {
      advanceLevel();
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [advanceLevel, lastLevelCompleteAtMs, status]);

  const goalMet = required <= 0 ? true : collected >= required;
  const active = status === "playing" && goalMet;
  const ringOpacity = active ? 0.95 : 0.35;
  const portalOpacity = active ? 0.18 : 0.06;
  const ringEmissive = active ? 0.55 : 0.12;
  const torusEmissive = active ? 0.45 : 0.12;

  return (
    <group>
      <RigidBody type="fixed" colliders={false} position={position}>
        <BallCollider
          args={[1.2]}
          sensor
          onIntersectionEnter={(e) => {
            if (status !== "playing") return;
            const otherName = e.other.rigidBodyObject?.name;
            if (otherName !== "player") return;
            if (!goalMet) return;
            audio.portal();
            completeLevel();
          }}
        />
      </RigidBody>

      <group ref={root}>
      <mesh position={[0, 2.8, 0]}>
        <cylinderGeometry args={[0.35, 1.05, 6.2, 16, 1, true]} />
        <meshStandardMaterial
          color="#b9d6ff"
          emissive="#b9d6ff"
          emissiveIntensity={ringEmissive}
          transparent
          opacity={portalOpacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <Billboard>
        <mesh position={[0, 1.35, 0]}>
          <planeGeometry args={[3.2, 2.1]} />
          <meshBasicMaterial map={ringTex} transparent depthWrite={false} opacity={ringOpacity} />
        </mesh>
      </Billboard>

      <mesh>
        <torusGeometry args={[1.0, 0.18, 10, 24]} />
        <meshStandardMaterial color="#b9d6ff" emissive="#b9d6ff" emissiveIntensity={torusEmissive} roughness={0.3} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.55, 16, 16]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={active ? 0.2 : 0.05} transparent opacity={active ? 0.75 : 0.25} roughness={0.2} />
      </mesh>
      </group>
    </group>
  );
}
