"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { useFrame, useLoader } from "@react-three/fiber";
import { Quaternion, Vector3 } from "three";
import { TextureLoader } from "three";

import type { LevelDef } from "@/game/state/types";
import { Collectible } from "@/game/entities/Collectible";
import { Portal } from "@/game/entities/Portal";
import { Checkpoint } from "@/game/entities/Checkpoint";
import { Hazard } from "@/game/entities/Hazard";

function materialFor(kind: "marshmallow" | "gelatin" | "candy") {
  if (kind === "gelatin") {
    return <meshStandardMaterial color="#b4ffd9" transparent opacity={0.75} roughness={0.15} metalness={0.0} />;
  }
  if (kind === "candy") {
    return <meshStandardMaterial color="#ffd6ef" roughness={0.55} metalness={0.05} />;
  }
  return <meshStandardMaterial color="#ffffff" roughness={0.72} metalness={0.02} />;
}

function useTilingTexture(url: string, repeat = 3) {
  const tex = useLoader(TextureLoader, url);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function Island({ island }: { island: LevelDef["islands"][number] }) {
  const marshmallowTex = useTilingTexture("/generated/marshmallow_tile.png", 3);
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
      <mesh receiveShadow castShadow scale={island.scale}>
        <sphereGeometry args={[0.5, 22, 22]} />
        {island.kind === "marshmallow" ? (
          <meshStandardMaterial map={marshmallowTex} roughness={0.85} metalness={0.02} />
        ) : (
          materialFor(island.kind)
        )}
      </mesh>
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
        <Collectible key={`${level.id}:${c.id}`} id={c.id} levelId={level.id} position={c.position} />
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
