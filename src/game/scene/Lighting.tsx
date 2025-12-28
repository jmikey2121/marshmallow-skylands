"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { useGameStore } from "@/game/state/store";

function useOfflineEnvironmentMap(enabled: boolean) {
  const { gl, scene } = useThree();
  const env = useMemo(() => (enabled ? new RoomEnvironment() : null), [enabled]);

  useEffect(() => {
    if (!enabled || !env) return;

    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const rt = pmrem.fromScene(env, 0.04);
    const tex = rt.texture;

    const prevEnv = scene.environment;
    scene.environment = tex;

    return () => {
      scene.environment = prevEnv ?? null;
      rt.dispose();
      pmrem.dispose();
      env.dispose();
    };
  }, [enabled, env, gl, scene]);
}

export function Lighting() {
  const graphicsMode = useGameStore((s) => s.graphicsMode);
  const shadows = graphicsMode !== "low";

  // Disable global environment lighting: it brightens *everything*.
  // Character pop is handled via character-only contrast/material tweaks.
  useOfflineEnvironmentMap(false);

  return (
    <>
      {/* Keep the scene readable but not blown out; character contrast is handled per-material. */}
      <hemisphereLight intensity={0.55} groundColor="#f6e9ff" color="#d7f1ff" />
      <directionalLight
        position={[12, 16, 10]}
        intensity={0.95}
        castShadow={shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
      />
      <ambientLight intensity={0.14} />
    </>
  );
}
