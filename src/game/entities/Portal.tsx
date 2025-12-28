"use client";

import * as THREE from "three";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import { BallCollider, RigidBody } from "@react-three/rapier";
import { Box3, Vector3, type Group } from "three";

import { audio } from "@/game/audio/audio";
import { useGameStore } from "@/game/state/store";
import { getPortalRingUrl } from "@/game/assets/gameAssets";
import { GENERATED_CHARACTERS } from "@/game/assets/characters";
import type { CharacterId } from "@/game/state/types";
import { GeneratedCharacterAvatar } from "@/game/player/GeneratedCharacterAvatar";

function useAssetExists(url: string) {
  const [exists, setExists] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    fetch(url, { method: "HEAD" })
      .then((r) => {
        if (cancelled) return;
        if (r.ok) setExists(true);
        else {
          return fetch(url, { method: "GET" }).then((r2) => {
            if (cancelled) return;
            setExists(Boolean(r2.ok));
          });
        }
      })
      .catch(() => {
        if (cancelled) return;
        setExists(false);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return exists;
}

function fitToHeightAndGround(scene: Group, targetHeight: number, groundY = 0) {
  const box = new Box3().setFromObject(scene);
  const size = box.getSize(new Vector3());
  if (size.y > 1e-5) {
    const s = targetHeight / size.y;
    scene.scale.setScalar(s);
  }

  const box2 = new Box3().setFromObject(scene);
  const center = box2.getCenter(new Vector3());
  scene.position.x -= center.x;
  scene.position.z -= center.z;
  scene.position.y += groundY - box2.min.y;
}

function FalFinishPlatform() {
  const url = "/generated/models/goals/finish_platform.glb";
  const gltf = useGLTF(url) as any;

  const model = useMemo(() => {
    const scene = gltf.scene.clone(true) as Group;
    scene.traverse((obj: any) => {
      if (obj?.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    // Some generated finish platforms come in inverted.
    // Rotate BEFORE fitting/grounding so the base sits on the dais.
    scene.rotateX(Math.PI);
    // Make the castle feel grand: allow it to occupy more vertical space.
    fitToHeightAndGround(scene, 3.2, 0);
    return scene;
  }, [gltf.scene]);

  return <primitive object={model} />;
}

function pickCrowd(levelId: string, count: number): CharacterId[] {
  // Deterministic per level so it feels consistent.
  // Keep it simple: rotate through the generated list based on a hash of the id.
  const ids = GENERATED_CHARACTERS.map((c) => c.id as CharacterId);
  if (!ids.length) return [];
  let h = 0;
  for (let i = 0; i < levelId.length; i++) h = (h * 31 + levelId.charCodeAt(i)) >>> 0;
  const start = h % ids.length;
  const out: CharacterId[] = [];
  for (let i = 0; i < Math.min(count, ids.length); i++) {
    out.push(ids[(start + i) % ids.length]!);
  }
  return out;
}

function CheeringCrowd({ levelId, active }: { levelId: string; active: boolean }) {
  const ids = useMemo(() => pickCrowd(levelId, 6), [levelId]);
  const zeroVel = useRef(new Vector3(0, 0, 0));

  return (
    <group>
      {ids.map((id, i) => {
        const angle = (i / Math.max(1, ids.length)) * Math.PI * 2;
        const r = 1.75 + (i % 2) * 0.25;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        return (
          <group
            key={id}
            position={[x, -0.02, z]}
            rotation={[0, -angle + Math.PI, 0]}
          >
            <CheeringFriend characterId={id} active={active} velRef={zeroVel} index={i} />
          </group>
        );
      })}
    </group>
  );
}

function CheeringFriend({
  characterId,
  active,
  velRef,
  index,
}: {
  characterId: CharacterId;
  active: boolean;
  velRef: React.MutableRefObject<Vector3>;
  index: number;
}) {
  const g = useRef<Group | null>(null);

  useFrame(({ clock }) => {
    const root = g.current;
    if (!root) return;
    const t = clock.getElapsedTime();
    const phase = t * (active ? 3.2 : 1.4) + index * 0.7;
    root.position.y = (active ? 0.08 : 0.03) * Math.abs(Math.sin(phase));
    root.rotation.y = Math.sin(phase * 0.55) * (active ? 0.22 : 0.08);
    const s = 0.82 + (index % 3) * 0.05;
    root.scale.setScalar(s);
  });

  return (
    <group ref={g}>
      <GeneratedCharacterAvatar characterId={characterId} velRef={velRef} />
    </group>
  );
}

function FinishPlatformDais({ active }: { active: boolean }) {
  const baseColor = active ? "#ffffff" : "#ffffff";
  const frostingColor = active ? "#ffd6ef" : "#ffd6ef";

  return (
    <group position={[0, -0.35, 0]}>
      {/* Puffy cloud base */}
      <mesh castShadow receiveShadow position={[0.0, 0.05, 0.0]}>
        <sphereGeometry args={[1.25, 22, 22]} />
        <meshStandardMaterial color={baseColor} roughness={0.82} metalness={0.02} />
      </mesh>
      <mesh castShadow receiveShadow position={[0.85, 0.0, 0.35]}>
        <sphereGeometry args={[0.95, 20, 20]} />
        <meshStandardMaterial color={baseColor} roughness={0.82} metalness={0.02} />
      </mesh>
      <mesh castShadow receiveShadow position={[-0.85, 0.0, -0.35]}>
        <sphereGeometry args={[0.95, 20, 20]} />
        <meshStandardMaterial color={baseColor} roughness={0.82} metalness={0.02} />
      </mesh>

      {/* Frosting ring */}
      <mesh position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[1.05, 0.22, 12, 28]} />
        <meshStandardMaterial
          color={frostingColor}
          roughness={0.55}
          metalness={0.05}
          emissive={frostingColor}
          emissiveIntensity={active ? 0.18 : 0.08}
        />
      </mesh>

      {/* Sprinkle gems */}
      <mesh position={[0.55, 0.9, 0.55]} castShadow>
        <sphereGeometry args={[0.12, 14, 14]} />
        <meshStandardMaterial color="#74c0fc" roughness={0.4} metalness={0.12} emissive="#74c0fc" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[-0.6, 0.92, 0.25]} castShadow>
        <sphereGeometry args={[0.11, 14, 14]} />
        <meshStandardMaterial color="#ffd43b" roughness={0.4} metalness={0.12} emissive="#ffd43b" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0.1, 0.88, -0.65]} castShadow>
        <sphereGeometry args={[0.1, 14, 14]} />
        <meshStandardMaterial color="#b197fc" roughness={0.4} metalness={0.12} emissive="#b197fc" emissiveIntensity={0.18} />
      </mesh>
    </group>
  );
}

export function Portal({ position }: { position: [number, number, number] }) {
  const levelId = useGameStore((s) => s.currentLevelId);
  const status = useGameStore((s) => s.status);
  const collected = useGameStore((s) => s.collected);
  const required = useGameStore((s) => s.required);
  const completeLevel = useGameStore((s) => s.completeLevel);
  const advanceLevel = useGameStore((s) => s.advanceLevel);
  const lastLevelCompleteAtMs = useGameStore((s) => s.lastLevelCompleteAtMs);
  const emitFx = useGameStore((s) => s.emitFx);

  const ringRoot = useRef<Group | null>(null);
  const ringMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const portalMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const torusMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  // Put the portal ON the finish platform (courtyard height), not inside the model.
  const PORTAL_OFFSET_Y = 0.8;
  const portalPos = useMemo(
    () => [position[0], position[1] + PORTAL_OFFSET_Y, position[2]] as [number, number, number],
    [position]
  );
  const base = useMemo(() => new Vector3(portalPos[0], portalPos[1], portalPos[2]), [portalPos]);

  const ringUrl = getPortalRingUrl(levelId);
  void ringUrl;

  useFrame(({ clock }) => {
    const g = ringRoot.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    g.rotation.y = t * 1.4;
    g.position.set(base.x, base.y + Math.sin(t * 2.0) * 0.15, base.z);

    // Rainbow pulse on the finish portal.
    const hue = ((t * 0.12) % 1 + 1) % 1;
    const a = active || status === "level-complete";
    const sat = a ? 0.95 : 0.35;
    const light = a ? 0.6 : 0.75;
    const c = new THREE.Color().setHSL(hue, sat, light);
    const emissive = new THREE.Color().setHSL((hue + 0.08) % 1, sat, Math.min(0.65, light));

    if (ringMatRef.current) {
      ringMatRef.current.color.copy(c);
      ringMatRef.current.emissive.copy(emissive);
    }
    if (portalMatRef.current) {
      portalMatRef.current.color.copy(c);
      portalMatRef.current.emissive.copy(emissive);
    }
    if (torusMatRef.current) {
      torusMatRef.current.color.copy(c);
      torusMatRef.current.emissive.copy(emissive);
    }
    if (coreMatRef.current) {
      coreMatRef.current.color.copy(new THREE.Color().setHSL((hue + 0.5) % 1, 0.15, 0.98));
      coreMatRef.current.emissive.copy(new THREE.Color().setHSL(hue, 0.25, 0.95));
    }
  });

  useEffect(() => {
    if (status !== "level-complete") return;
    if (!lastLevelCompleteAtMs) return;

    // Simple deterministic PRNG (so the burst pattern is stable per completion).
    let seed = (lastLevelCompleteAtMs ^ 0x9e3779b9) >>> 0;
    const rand = () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const start = performance.now();
    const tick = window.setInterval(() => {
      const age = performance.now() - start;
      if (age > 900) return;

      // Burst near the ring, slightly above ground.
      const bursts = 2 + Math.floor(rand() * 3);
      for (let i = 0; i < bursts; i++) {
        const ang = rand() * Math.PI * 2;
        const r = 0.35 + rand() * 1.25;
        const x = base.x + Math.cos(ang) * r;
        const z = base.z + Math.sin(ang) * r;
        const y = base.y + 0.65 + rand() * 2.1;
        emitFx("sprinkle", [x, y, z], 0.65 + rand() * 0.35);
      }
    }, 120);

    const stop = window.setTimeout(() => window.clearInterval(tick), 950);
    return () => {
      window.clearTimeout(stop);
      window.clearInterval(tick);
    };
  }, [base.x, base.y, base.z, emitFx, lastLevelCompleteAtMs, status]);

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

  const falFinishUrl = "/generated/models/goals/finish_platform.glb";
  const hasFalFinish = useAssetExists(falFinishUrl);

  return (
    <group>
      <RigidBody type="fixed" colliders={false} position={portalPos}>
        <BallCollider
          args={[1.6]}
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

      {/* Finish platform (static) */}
      <group position={position}>
        {hasFalFinish ? (
          <Suspense fallback={<FinishPlatformDais active={active} />}>
            <group position={[0, -0.35, 0]}>
              <FalFinishPlatform />
            </group>
          </Suspense>
        ) : (
          <FinishPlatformDais active={active} />
        )}

        {/* Cheering crowd of real in-game characters */}
        {hasFalFinish ? (
          <group position={[0, 0.35, 0]}>
            <CheeringCrowd levelId={levelId} active={active} />
          </group>
        ) : null}
      </group>

      {/* Portal FX (spins/floats) */}
      <group ref={ringRoot}>
        {/* Ground marker so it's obvious where to go */}
        <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.75, 1.55, 40]} />
          <meshStandardMaterial
            ref={ringMatRef}
            color="#ffffff"
            emissive="#b9d6ff"
            emissiveIntensity={active ? 0.55 : 0.18}
            transparent
            opacity={active ? 0.85 : 0.35}
            roughness={0.55}
            metalness={0.0}
            depthWrite={false}
          />
        </mesh>

        <mesh position={[0, 2.8, 0]}>
          <cylinderGeometry args={[0.35, 1.05, 6.2, 16, 1, true]} />
          <meshStandardMaterial
            ref={portalMatRef}
            color="#b9d6ff"
            emissive="#b9d6ff"
            emissiveIntensity={ringEmissive}
            transparent
            opacity={portalOpacity}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/** No billboard sprites in-world. */}

        <mesh>
          <torusGeometry args={[1.25, 0.2, 10, 28]} />
          <meshStandardMaterial
            ref={torusMatRef}
            color="#b9d6ff"
            emissive="#b9d6ff"
            emissiveIntensity={torusEmissive}
            transparent
            opacity={ringOpacity}
            roughness={0.3}
            depthWrite={false}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.55, 16, 16]} />
          <meshStandardMaterial
            ref={coreMatRef}
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={active ? 0.2 : 0.05}
            transparent
            opacity={active ? 0.75 : 0.25}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}
