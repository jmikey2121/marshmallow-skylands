"use client";

import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

type AvatarProps = {
  velRef: React.MutableRefObject<THREE.Vector3>;
  children?: React.ReactNode;
};

export function useIdleAndLean(g: React.RefObject<THREE.Group | null>, velRef: AvatarProps["velRef"]) {
  const yaw = useRef(0);

  useFrame(({ clock }, dt) => {
    const group = g.current;
    if (!group) return;

    const t = clock.getElapsedTime();

    const vx = velRef.current.x;
    const vz = velRef.current.z;
    const speed = Math.hypot(vx, vz);

    const bob = 0.15 + Math.sin(t * 3) * 0.02;
    const sway = Math.sin(t * 1.5) * 0.05;

    // Lean forward slightly when moving.
    const lean = THREE.MathUtils.clamp(speed / 8.5, 0, 1) * 0.28;

    if (speed > 0.2) {
      const targetYaw = Math.atan2(vx, vz);
      const cur = yaw.current;
      const delta = ((targetYaw - cur + Math.PI) % (Math.PI * 2)) - Math.PI;
      const tYaw = 1 - Math.exp(-8 * dt);
      yaw.current = cur + delta * tYaw;
    }

    group.position.y = bob;
    group.rotation.y = yaw.current + sway;
    group.rotation.x = -lean;
  });
}

export function UnicornAvatar({ velRef, children }: AvatarProps) {
  const g = useRef<THREE.Group>(null);
  useIdleAndLean(g, velRef);

  return (
    <group ref={g}>
      <mesh castShadow>
        <capsuleGeometry args={[0.22, 0.35, 6, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </mesh>

      <mesh position={[0, 0.22, 0.28]} castShadow>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial color="#fff6fb" roughness={0.85} />
      </mesh>

      <mesh
        position={[0, 0.38, 0.36]}
        rotation={[Math.PI * 0.1, 0, 0]}
        castShadow
      >
        <coneGeometry args={[0.05, 0.22, 16]} />
        <meshStandardMaterial color="#ffd6a5" roughness={0.6} />
      </mesh>

      <mesh position={[0.12, 0.38, 0.28]} rotation={[0, 0, 0.5]} castShadow>
        <coneGeometry args={[0.03, 0.12, 10]} />
        <meshStandardMaterial color="#fff6fb" roughness={0.85} />
      </mesh>
      <mesh position={[-0.12, 0.38, 0.28]} rotation={[0, 0, -0.5]} castShadow>
        <coneGeometry args={[0.03, 0.12, 10]} />
        <meshStandardMaterial color="#fff6fb" roughness={0.85} />
      </mesh>

      {children}
    </group>
  );
}

export function ReindeerAvatar({ velRef, children }: AvatarProps) {
  const g = useRef<THREE.Group>(null);
  useIdleAndLean(g, velRef);

  return (
    <group ref={g}>
      <mesh castShadow>
        <capsuleGeometry args={[0.22, 0.35, 6, 12]} />
        <meshStandardMaterial color="#c18a5a" roughness={0.9} />
      </mesh>

      <mesh position={[0, 0.22, 0.28]} castShadow>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial color="#b87745" roughness={0.9} />
      </mesh>

      <mesh position={[0, 0.2, 0.45]} castShadow>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color="#ff6b6b" roughness={0.5} />
      </mesh>

      <mesh position={[0.12, 0.45, 0.25]} rotation={[0, 0, 0.3]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.25, 10]} />
        <meshStandardMaterial color="#8b5a2b" roughness={0.9} />
      </mesh>
      <mesh position={[-0.12, 0.45, 0.25]} rotation={[0, 0, -0.3]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.25, 10]} />
        <meshStandardMaterial color="#8b5a2b" roughness={0.9} />
      </mesh>

      {children}
    </group>
  );
}

export function GoldenAvatar({ velRef, children }: AvatarProps) {
  const g = useRef<THREE.Group>(null);
  useIdleAndLean(g, velRef);

  return (
    <group ref={g}>
      <mesh castShadow>
        <capsuleGeometry args={[0.22, 0.35, 6, 12]} />
        <meshStandardMaterial color="#fff3bf" roughness={0.55} metalness={0.35} />
      </mesh>

      <mesh position={[0, 0.22, 0.28]} castShadow>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial color="#ffe8a3" roughness={0.55} metalness={0.35} />
      </mesh>

      <mesh
        position={[0, 0.38, 0.36]}
        rotation={[Math.PI * 0.1, 0, 0]}
        castShadow
      >
        <coneGeometry args={[0.05, 0.22, 16]} />
        <meshStandardMaterial color="#ffd6a5" roughness={0.5} metalness={0.25} />
      </mesh>

      <mesh position={[0.12, 0.38, 0.28]} rotation={[0, 0, 0.5]} castShadow>
        <coneGeometry args={[0.03, 0.12, 10]} />
        <meshStandardMaterial color="#fff7d6" roughness={0.65} metalness={0.25} />
      </mesh>
      <mesh position={[-0.12, 0.38, 0.28]} rotation={[0, 0, -0.5]} castShadow>
        <coneGeometry args={[0.03, 0.12, 10]} />
        <meshStandardMaterial color="#fff7d6" roughness={0.65} metalness={0.25} />
      </mesh>

      {children}
    </group>
  );
}
