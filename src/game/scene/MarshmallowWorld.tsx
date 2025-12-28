"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { CuboidCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { useFrame, useLoader } from "@react-three/fiber";
import { Quaternion, Vector3 } from "three";
import { TextureLoader } from "three";

import type { LevelDef } from "@/game/state/types";
import { Collectible } from "@/game/entities/Collectible";
import { Portal } from "@/game/entities/Portal";
import { Checkpoint } from "@/game/entities/Checkpoint";
import { Hazard } from "@/game/entities/Hazard";
import { useGameStore } from "@/game/state/store";
import { audio } from "@/game/audio/audio";
import { getPlatformDecalUrl } from "@/game/assets/gameAssets";

function materialFor(kind: "marshmallow" | "gelatin" | "candy") {
  if (kind === "gelatin") {
    return <meshStandardMaterial color="#b4ffd9" transparent opacity={0.75} roughness={0.15} metalness={0.0} />;
  }
  if (kind === "candy") {
    return <meshStandardMaterial color="#ffd6ef" roughness={0.55} metalness={0.05} />;
  }
  return <meshStandardMaterial color="#ffffff" roughness={0.72} metalness={0.02} />;
}

function useStickerTexture(url: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let cancelled = false;
    let prev: THREE.Texture | null = null;

    const run = async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Failed to load sticker: ${res.status}`);
        const blob = await res.blob();
        const bmp = await createImageBitmap(blob);

        const size = 512;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("No 2D context");

        // Mostly-white sticker look.
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);

        // Keep border minimal so the image fills the platform.
        const pad = Math.floor(size * 0.02);
        const avail = size - pad * 2;
        // Use "cover" scaling (crop rather than letterbox) to avoid lots of white showing.
        const scale = Math.max(avail / bmp.width, avail / bmp.height);
        const drawW = Math.max(1, Math.floor(bmp.width * scale));
        const drawH = Math.max(1, Math.floor(bmp.height * scale));
        const dx = Math.floor((size - drawW) / 2);
        const dy = Math.floor((size - drawH) / 2);

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.filter = "contrast(170%) saturate(140%)";
        ctx.globalAlpha = 0.98;
        ctx.drawImage(bmp, dx, dy, drawW, drawH);
        ctx.restore();

        const out = new THREE.CanvasTexture(canvas);
        out.colorSpace = THREE.SRGBColorSpace;
        out.anisotropy = 8;
        out.needsUpdate = true;

        if (cancelled) {
          out.dispose();
          return;
        }

        prev = out;
        setTex(out);
      } catch {
        if (cancelled) return;
        setTex(null);
      }
    };

    void run();
    return () => {
      cancelled = true;
      if (prev) prev.dispose();
    };
  }, [url]);

  return tex;
}

function Island({ island }: { island: LevelDef["islands"][number] }) {
  const decalUrl = getPlatformDecalUrl(
    `${island.id}:${island.position.join(",")}:${island.scale.join(",")}:${island.kind}`
  );
  const stickerTex = useStickerTexture(decalUrl);

  const axis = island.moving?.axis;
  const base = useMemo(
    () => new Vector3(island.position[0], island.position[1], island.position[2]),
    [island.position]
  );
  const bodyType = island.moving ? "kinematicPosition" : "fixed";
  const bounce = island.bounce ?? 0;

  const q = useMemo(() => new Quaternion(), []);
  const tmp = useMemo(() => new Vector3(), []);

  const api = useRef<RapierRigidBody | null>(null);

  const triggerLaunch = useGameStore((s) => s.triggerLaunch);
  const grantWings = useGameStore((s) => s.grantWings);
  const emitFx = useGameStore((s) => s.emitFx);

  const lastPadTriggerAt = useRef(0);

  useFrame(() => {
    const self = api.current;
    if (!self) return;

    if (island.moving) {
      const t = performance.now() / 1000;
      const offset = Math.sin(t * island.moving.speed) * island.moving.amplitude;
      tmp.copy(base);
      if (axis === "x") tmp.x += offset;
      if (axis === "y") tmp.y += offset;
      if (axis === "z") tmp.z += offset;
      self.setNextKinematicTranslation(tmp);
    }

    if (island.rotating) {
      const t = performance.now() / 1000;
      const a = t * island.rotating.speed;
      q.set(0, 0, 0, 1);
      if (island.rotating.axis === "x") q.setFromAxisAngle(new Vector3(1, 0, 0), a);
      if (island.rotating.axis === "y") q.setFromAxisAngle(new Vector3(0, 1, 0), a);
      if (island.rotating.axis === "z") q.setFromAxisAngle(new Vector3(0, 0, 1), a);
      self.setNextKinematicRotation(q);
    }
  });

  return (
    <RigidBody
      ref={api}
      type={bodyType as any}
      colliders="cuboid"
      position={island.position}
      restitution={bounce > 0 ? 0.2 : 0}
      friction={0.9}
    >
      {island.effect ? (
        <CuboidCollider
          args={[Math.max(0.6, island.scale[0] * 0.35), 0.28, Math.max(0.6, island.scale[2] * 0.35)]}
          position={[0, island.scale[1] * 0.5 + 0.35, 0]}
          sensor
          onIntersectionEnter={(e) => {
            const otherName = e.other.rigidBodyObject?.name;
            if (otherName !== "player") return;

            const now = performance.now();
            if (now - lastPadTriggerAt.current < 350) return;
            lastPadTriggerAt.current = now;

            if (island.effect?.kind === "highJump") {
              triggerLaunch(island.effect.launchY ?? 15.5);
              emitFx("jump", [island.position[0], island.position[1] + island.scale[1] * 0.55, island.position[2]], 1);
              audio.jump(3);
            }

            if (island.effect?.kind === "wings") {
              grantWings((island.effect.durationSec ?? 5) * 1000);
              emitFx("collect", [island.position[0], island.position[1] + island.scale[1] * 0.55, island.position[2]], 0.95);
              audio.pickupStar();
            }
          }}
        />
      ) : null}

      <mesh receiveShadow castShadow scale={island.scale}>
        <sphereGeometry args={[0.5, 22, 22]} />
        <meshStandardMaterial
          // Plain white platforms.
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={0.06}
          // Apply the sticker image directly to the platform so it warps/wraps naturally.
          map={stickerTex ?? undefined}
          emissiveMap={stickerTex ?? undefined}
          roughness={0.86}
          metalness={0.0}
          toneMapped={false}
        />
      </mesh>

      {island.effect?.kind === "highJump" ? (
        <mesh position={[0, island.scale[1] * 0.55 + 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[Math.max(0.55, island.scale[0] * 0.25), 0.06, 10, 28]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.25} roughness={0.35} />
        </mesh>
      ) : null}

      {island.effect?.kind === "wings" ? (
        <mesh position={[0, island.scale[1] * 0.55 + 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[Math.max(0.55, island.scale[0] * 0.25), 0.06, 10, 28]} />
          <meshStandardMaterial color="#c9fff0" emissive="#c9fff0" emissiveIntensity={0.35} roughness={0.35} />
        </mesh>
      ) : null}
    </RigidBody>
  );
}

export function MarshmallowWorld({ level }: { level: LevelDef }) {
  return (
    <group>
      {level.islands.map((island) => (
        <Island key={island.id} island={island} />
      ))}

      {level.collectibles.map((c) => (
        <Collectible
          key={`${level.id}:${c.id}`}
          id={c.id}
          levelId={level.id}
          position={c.position}
          kind={c.kind}
          countsTowardGoal={c.countsTowardGoal}
        />
      ))}

      {level.hazards.map((h) => (
        <Hazard
          key={h.id}
          position={h.position}
          size={(h.size as [number, number, number]) ?? [4, 2, 4]}
          kind={h.kind}
        />
      ))}

      {level.checkpoint ? <Checkpoint position={level.checkpoint.position} /> : null}
      <Portal position={level.portal.position} />
    </group>
  );
}
