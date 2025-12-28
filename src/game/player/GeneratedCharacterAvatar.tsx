"use client";

import { useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

import type { CharacterId } from "@/game/state/types";
import { getCharacterGlbUrl, getCharacterStyle } from "@/game/assets/characters";
import { useIdleAndLean } from "@/game/player/avatars";

type Props = {
  characterId: CharacterId;
  velRef: React.MutableRefObject<THREE.Vector3>;
  children?: React.ReactNode;
};

const TARGET_HEIGHT = 1.15;
// The player's Rapier capsule origin is at its center; place the visual model's
// lowest point slightly below the origin so it reads as standing on the ground.
const TARGET_MIN_Y = -0.55;

function computeGeometryWeightedCenterY(scene: THREE.Object3D): number {
  let sumY = 0;
  let sumW = 0;

  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh || !(mesh as any).isMesh) return;

    const geom = mesh.geometry as THREE.BufferGeometry | undefined;
    if (!geom) return;
    if (!geom.boundingBox) geom.computeBoundingBox();
    if (!geom.boundingBox) return;

    box.copy(geom.boundingBox);
    box.getCenter(center);
    box.getSize(size);
    center.applyMatrix4(mesh.matrixWorld);

    const volume =
      Math.max(1e-6, size.x) * Math.max(1e-6, size.y) * Math.max(1e-6, size.z);
    sumY += center.y * volume;
    sumW += volume;
  });

  if (sumW <= 0) return 0;
  return sumY / sumW;
}

function computeBottomVolumeFrac(scene: THREE.Object3D, overallBox: THREE.Box3): number {
  // Heuristic: in most characters, the "interesting" mass (head/body) should be
  // above the feet. If a model is upside-down, a lot of volume tends to fall into
  // the lowest band of the bounding box.
  const size = new THREE.Vector3();
  overallBox.getSize(size);
  const h = Math.max(1e-6, size.y);
  const bottomCut = overallBox.min.y + h * 0.35;

  let totalV = 0;
  let bottomV = 0;

  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  const meshSize = new THREE.Vector3();

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh || !(mesh as any).isMesh) return;

    const geom = mesh.geometry as THREE.BufferGeometry | undefined;
    if (!geom) return;
    if (!geom.boundingBox) geom.computeBoundingBox();
    if (!geom.boundingBox) return;

    box.copy(geom.boundingBox);
    box.getCenter(center);
    box.getSize(meshSize);
    center.applyMatrix4(mesh.matrixWorld);

    const volume =
      Math.max(1e-6, meshSize.x) * Math.max(1e-6, meshSize.y) * Math.max(1e-6, meshSize.z);
    totalV += volume;
    if (center.y <= bottomCut) bottomV += volume;
  });

  if (totalV <= 0) return 0;
  return bottomV / totalV;
}

function autoOrientUpright(scene: THREE.Object3D, baseQuat?: THREE.Quaternion) {
  // Try a full set of right-angle rotations.
  // Generated GLBs often come in as a rotated axis-aligned blob.
  // Evaluating a larger discrete set is cheap and more reliable.
  const angles = [0, Math.PI / 2, -Math.PI / 2, Math.PI];
  const candidates: Array<[number, number, number]> = [];
  for (const rx of angles) {
    for (const ry of angles) {
      for (const rz of angles) {
        candidates.push([rx, ry, rz]);
      }
    }
  }

  // Important: many GLBs are already correctly oriented.
  // We want to fix upside-down and sideways imports while avoiding random flips.
  let best: [number, number, number] = candidates[0]!;
  let bestHeight = -Infinity;
  let bestFootprint = Infinity;
  let bestCenterY = -Infinity;
  let bestBottomFrac = Infinity;

  const base = baseQuat ? baseQuat.clone() : scene.quaternion.clone();
  const euler = new THREE.Euler();
  const candQuat = new THREE.Quaternion();

  const score = () => {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const footprint = Math.max(1e-6, size.x) * Math.max(1e-6, size.z);
    const centerY = computeGeometryWeightedCenterY(scene);
    const bottomFrac = computeBottomVolumeFrac(scene, box);
    return { box, size, footprint, centerY, bottomFrac };
  };

  const applyQuat = (q: THREE.Quaternion) => {
    scene.quaternion.copy(q);
    scene.updateMatrixWorld(true);
  };

  const findDominantAxisLocal = (): THREE.Vector3 | null => {
    // Compute a covariance matrix of vertex positions in *scene-local* space.
    // Then use power iteration to find the dominant eigenvector (principal axis).
    scene.updateMatrixWorld(true);
    const invScene = new THREE.Matrix4().copy(scene.matrixWorld).invert();

    let n = 0;
    let meanX = 0;
    let meanY = 0;
    let meanZ = 0;

    const wp = new THREE.Vector3();
    const lp = new THREE.Vector3();
    const tmp = new THREE.Vector3();

    // First pass: mean
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh || !(mesh as any).isMesh) return;
      const geom = mesh.geometry as THREE.BufferGeometry | undefined;
      if (!geom) return;
      const pos = geom.attributes.position as THREE.BufferAttribute | undefined;
      if (!pos) return;

      const stride = Math.max(1, Math.floor(pos.count / 650));
      for (let i = 0; i < pos.count; i += stride) {
        tmp.fromBufferAttribute(pos, i);
        wp.copy(tmp).applyMatrix4(mesh.matrixWorld);
        lp.copy(wp).applyMatrix4(invScene);
        meanX += lp.x;
        meanY += lp.y;
        meanZ += lp.z;
        n++;
      }
    });

    if (n < 12) return null;
    meanX /= n;
    meanY /= n;
    meanZ /= n;

    // Second pass: covariance
    let c00 = 0;
    let c01 = 0;
    let c02 = 0;
    let c11 = 0;
    let c12 = 0;
    let c22 = 0;

    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh || !(mesh as any).isMesh) return;
      const geom = mesh.geometry as THREE.BufferGeometry | undefined;
      if (!geom) return;
      const pos = geom.attributes.position as THREE.BufferAttribute | undefined;
      if (!pos) return;

      const stride = Math.max(1, Math.floor(pos.count / 650));
      for (let i = 0; i < pos.count; i += stride) {
        tmp.fromBufferAttribute(pos, i);
        wp.copy(tmp).applyMatrix4(mesh.matrixWorld);
        lp.copy(wp).applyMatrix4(invScene);
        const x = lp.x - meanX;
        const y = lp.y - meanY;
        const z = lp.z - meanZ;
        c00 += x * x;
        c01 += x * y;
        c02 += x * z;
        c11 += y * y;
        c12 += y * z;
        c22 += z * z;
      }
    });

    // Power iteration for dominant eigenvector.
    let vx = 0.577;
    let vy = 0.577;
    let vz = 0.577;
    for (let iter = 0; iter < 14; iter++) {
      const nx = c00 * vx + c01 * vy + c02 * vz;
      const ny = c01 * vx + c11 * vy + c12 * vz;
      const nz = c02 * vx + c12 * vy + c22 * vz;
      const len = Math.hypot(nx, ny, nz) || 1;
      vx = nx / len;
      vy = ny / len;
      vz = nz / len;
    }

    const axis = new THREE.Vector3(vx, vy, vz);
    if (!Number.isFinite(axis.x + axis.y + axis.z)) return null;
    if (axis.lengthSq() < 1e-6) return null;
    axis.normalize();
    return axis;
  };

  for (const rot of candidates) {

    euler.set(rot[0], rot[1], rot[2]);
    candQuat.setFromEuler(euler);
    applyQuat(base.clone().multiply(candQuat));
    const { size, footprint, centerY, bottomFrac } = score();

    // Primary goal: maximize vertical extent.
    // Secondary: minimize footprint (upright should be "narrower" than sideways).
    // Also: prefer less "mass" in the bottom band (helps catch upside-down).
    const heightWin = size.y > bestHeight * 1.03;
    const similarHeight = size.y >= bestHeight * 0.985;

    if (heightWin) {
      bestHeight = size.y;
      bestFootprint = footprint;
      bestCenterY = centerY;
      bestBottomFrac = bottomFrac;
      best = rot;
      continue;
    }

    if (similarHeight) {
      const bottomBetter = bottomFrac < bestBottomFrac - 0.01;
      const centerBetter = centerY > bestCenterY + 0.01;
      const footprintBetter = footprint < bestFootprint * 0.92;
      if (bottomBetter || centerBetter || footprintBetter) {
        bestHeight = size.y;
        bestFootprint = footprint;
        bestCenterY = centerY;
        bestBottomFrac = bottomFrac;
        best = rot;
      }
    }
  }

  euler.set(best[0], best[1], best[2]);
  candQuat.setFromEuler(euler);

  // Apply the best right-angle orientation.
  applyQuat(base.clone().multiply(candQuat));

  // Extra robustness: some generated GLBs come in with non-90° rotations.
  // If we still look "sideways" (short height vs width/depth), do a principal-axis
  // alignment to stand the model up.
  const s0 = score();
  const h0 = s0.size.y;
  const w0 = Math.max(s0.size.x, s0.size.z);
  if (h0 < w0 * 1.06) {
    const axis = findDominantAxisLocal();
    if (axis) {
      const up = new THREE.Vector3(0, 1, 0);
      // Try both directions (axis -> up) and (-axis -> up).
      const q1 = new THREE.Quaternion().setFromUnitVectors(axis, up);
      const q2 = new THREE.Quaternion().setFromUnitVectors(axis.clone().multiplyScalar(-1), up);

      const original = scene.quaternion.clone();

      applyQuat(original.clone().multiply(q1));
      const s1 = score();

      applyQuat(original.clone().multiply(q2));
      const s2 = score();

      const better = (a: ReturnType<typeof score>, b: ReturnType<typeof score>) => {
        const ha = a.size.y;
        const hb = b.size.y;
        if (ha > hb * 1.02) return true;
        if (hb > ha * 1.02) return false;
        // Prefer smaller footprint and less bottom-heavy.
        if (a.footprint < b.footprint * 0.92) return true;
        if (b.footprint < a.footprint * 0.92) return false;
        return a.bottomFrac < b.bottomFrac;
      };

      const bestLocal = better(s1, s2) ? s1 : s2;
      const bestQuat = better(s1, s2) ? original.clone().multiply(q1) : original.clone().multiply(q2);

      // Only keep if it actually improves standing-ness.
      if (bestLocal.size.y > s0.size.y * 1.06) {
        applyQuat(bestQuat);
      } else {
        applyQuat(original);
      }
    }
  }
}

function applyMaterialOverride(scene: THREE.Object3D, material?: {
  color?: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
}) {
  if (!material) return;

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh || !(mesh as any).isMesh) return;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const std = m as THREE.MeshStandardMaterial;
      if (!std || typeof (std as any).metalness !== "number") continue;

      if (material.color) std.color.set(material.color);
      if (material.emissive) std.emissive.set(material.emissive);
      if (typeof material.emissiveIntensity === "number") std.emissiveIntensity = material.emissiveIntensity;
      if (typeof material.metalness === "number") std.metalness = material.metalness;
      if (typeof material.roughness === "number") std.roughness = material.roughness;

      std.needsUpdate = true;
    }
  });
}

function normalizeImportedPbrMaterials(scene: THREE.Object3D) {
  // Many generated GLBs come in with very high metalness and little/no environment.
  // With our simple lights, that reads as grey/black even if baseColor is vibrant.
  // Clamp to more "painted" values so the albedo shows in gameplay.
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh || !(mesh as any).isMesh) return;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const std = m as THREE.MeshStandardMaterial;
      if (!std || typeof (std as any).metalness !== "number") continue;

      // Keep texture colors correct.
      if (std.map) {
        std.map.colorSpace = THREE.SRGBColorSpace;
        std.map.needsUpdate = true;
      }
      if ((std as any).emissiveMap) {
        (std as any).emissiveMap.colorSpace = THREE.SRGBColorSpace;
        (std as any).emissiveMap.needsUpdate = true;
      }

      std.metalness = Math.min(std.metalness ?? 0, 0.12);
      std.roughness = Math.max(std.roughness ?? 0.8, 0.65);
      // With environment lighting enabled, keep this reasonable.
      // We intentionally avoid global environment lighting; keep this low so any
      // accidental env assignment doesn't wash characters out.
      std.envMapIntensity = Math.min(std.envMapIntensity ?? 1, 0.25);
      std.needsUpdate = true;
    }
  });
}

function ensureUniqueMaterials(scene: THREE.Object3D) {
  // GLTF clones often share material instances. We want character-only tweaks
  // (contrast shader) to not accidentally affect other instances.
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh || !(mesh as any).isMesh) return;
    if (!mesh.material) return;

    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map((m) => (m ? m.clone() : m));
    } else {
      mesh.material = mesh.material.clone();
    }
  });
}

function applyCharacterContrast(scene: THREE.Object3D, params?: { contrast?: number; saturation?: number }) {
  // Strong character-only pop. Keep world lighting unchanged.
  const contrast = params?.contrast ?? 1.55;
  const saturation = params?.saturation ?? 1.28;

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh || !(mesh as any).isMesh) return;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const mat = m as THREE.MeshStandardMaterial;
      if (!mat || typeof (mat as any).onBeforeCompile !== "function") continue;

      // Avoid stacking modifications.
      if ((mat as any).userData?.mmContrastApplied) continue;
      (mat as any).userData = { ...(mat as any).userData, mmContrastApplied: true };

      mat.onBeforeCompile = (shader) => {
        shader.uniforms.mmContrast = { value: contrast };
        shader.uniforms.mmSaturation = { value: saturation };

        shader.fragmentShader =
          `uniform float mmContrast;\nuniform float mmSaturation;\n` + shader.fragmentShader;

        // Apply after lighting is accumulated.
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <output_fragment>",
          [
            "// MarshmallowLand: character-only contrast/sat tweak",
            "vec3 mmCol = outgoingLight;",
            "mmCol = (mmCol - 0.5) * mmContrast + 0.5;",
            "float luma = dot(mmCol, vec3(0.2126, 0.7152, 0.0722));",
            "mmCol = mix(vec3(luma), mmCol, mmSaturation);",
            "outgoingLight = max(mmCol, 0.0);",
            "#include <output_fragment>",
          ].join("\n")
        );
      };

      mat.needsUpdate = true;
    }
  });
}

function prepareModel(scene: THREE.Object3D, characterId: CharacterId) {
  const style = getCharacterStyle(characterId);

  ensureUniqueMaterials(scene);

  // Use per-character rotation candidates (when provided) to handle models that
  // import consistently on their head/face. We try a few plausible base rotations
  // and keep the pose that scores best as "upright".
  const originalQuat = scene.quaternion.clone();

  const candidatesEuler =
    (style as any)?.model?.rotationCandidates && Array.isArray((style as any).model.rotationCandidates)
      ? ((style as any).model.rotationCandidates as Array<[number, number, number]>)
      : style?.model?.rotation
        ? [style.model.rotation]
        : [[0, 0, 0] as [number, number, number]];

  const measure = () => {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const footprint = Math.max(1e-6, size.x) * Math.max(1e-6, size.z);
    const bottomFrac = computeBottomVolumeFrac(scene, box);
    return { size, footprint, bottomFrac };
  };

  let bestQuat = originalQuat.clone();
  let bestScore: ReturnType<typeof measure> | null = null;
  const better = (a: ReturnType<typeof measure>, b: ReturnType<typeof measure>) => {
    if (a.size.y > b.size.y * 1.02) return true;
    if (b.size.y > a.size.y * 1.02) return false;
    if (a.footprint < b.footprint * 0.92) return true;
    if (b.footprint < a.footprint * 0.92) return false;
    return a.bottomFrac < b.bottomFrac;
  };

  for (const rot of candidatesEuler) {
    scene.quaternion.copy(originalQuat);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    const baseQuat = originalQuat.clone().multiply(q);

    autoOrientUpright(scene, baseQuat);
    const s = measure();
    if (!bestScore || better(s, bestScore)) {
      bestScore = s;
      bestQuat = scene.quaternion.clone();
    }
  }

  scene.quaternion.copy(bestQuat);
  scene.updateMatrixWorld(true);

  // Only normalize when we are not explicitly stylizing the material.
  if (!style?.material) {
    normalizeImportedPbrMaterials(scene);
  }

  applyMaterialOverride(scene, style?.material);

  // Increase perceived contrast for the character only (keeps world lighting softer).
  applyCharacterContrast(scene);

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh && (mesh as any).isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

function fitModelToHeight(scene: THREE.Object3D, targetHeight: number) {
  scene.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  box.getSize(size);

  const height = size.y || 1;
  const scale = targetHeight / height;
  scene.scale.setScalar(scale);

  scene.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(scene);
  const minY = box2.min.y;
  scene.position.y += TARGET_MIN_Y - minY;
}

function applyGoldenHeadWhite(scene: THREE.Object3D) {
  scene.updateMatrixWorld(true);
  const overall = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  overall.getSize(size);
  if (size.y <= 1e-6) return;

  const thresholdY = overall.min.y + size.y * 0.65;

  const meshBox = new THREE.Box3();
  const center = new THREE.Vector3();
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh || !(mesh as any).isMesh) return;

    meshBox.setFromObject(mesh);
    meshBox.getCenter(center);
    if (center.y < thresholdY) return;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const std = m as THREE.MeshStandardMaterial;
      if (!std || typeof (std as any).metalness !== "number") continue;

      std.color.set("#ffffff");
      std.emissive.set("#000000");
      std.emissiveIntensity = 0;
      std.metalness = Math.min(std.metalness, 0.15);
      std.roughness = Math.max(std.roughness, 0.5);
      std.needsUpdate = true;
    }
  });
}

export function GeneratedCharacterAvatar({ characterId, velRef, children }: Props) {
  const g = useRef<THREE.Group>(null);
  useIdleAndLean(g, velRef);

  const url = getCharacterGlbUrl(characterId);
  const gltf = useGLTF(url);

  const model = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    prepareModel(cloned, characterId);
    fitModelToHeight(cloned, TARGET_HEIGHT);
    const style = getCharacterStyle(characterId);
    if (style?.model?.offsetY) cloned.position.y += style.model.offsetY;

    if (characterId === "golden" || characterId === "char_03_golden_marshmallow") {
      applyGoldenHeadWhite(cloned);
    }
    return cloned;
  }, [characterId, gltf.scene]);

  return (
    <group ref={g}>
      <primitive object={model} />
      {children}
    </group>
  );
}

// Keep TS happy for useGLTF.
useGLTF.preload("/generated/models/characters/char_01_unicorn_marshmallow.glb");
