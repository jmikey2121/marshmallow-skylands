import { Vector3 } from "three";

export function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function moveToward(current: number, target: number, maxDelta: number) {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

export function vec3FromArray(a: [number, number, number]) {
  return new Vector3(a[0], a[1], a[2]);
}
