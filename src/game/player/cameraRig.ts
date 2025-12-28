import { Vector3 } from "three";

export type CameraRigParams = {
  playerPos: Vector3;
  playerVel: Vector3;
  dt: number;
};

export function computeDesiredCamera(playerPos: Vector3, playerVel: Vector3, forwardOverride?: Vector3) {
  const forward = forwardOverride
    ? forwardOverride.clone().setY(0)
    : new Vector3(playerVel.x, 0, playerVel.z);
  if (forward.lengthSq() < 0.05) forward.set(0, 0, 1);
  forward.normalize();

  const behind = forward.clone().multiplyScalar(-1);
  const camPos = playerPos
    .clone()
    .add(new Vector3(0, 3.0, 0))
    .add(behind.multiplyScalar(6.2));

  const lookAt = playerPos.clone().add(new Vector3(0, 1.4, 0));
  return { camPos, lookAt };
}

export function smoothVector(current: Vector3, target: Vector3, dt: number, speed: number) {
  // Exponential smoothing.
  const t = 1 - Math.exp(-speed * dt);
  current.lerp(target, t);
}
