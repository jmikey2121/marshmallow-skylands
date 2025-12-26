"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, RigidBody, type RapierRigidBody, useRapier } from "@react-three/rapier";
import { PerspectiveCamera, Vector3 } from "three";

import { ensureKeyboardListeners, pollKeyboard } from "@/game/input/keyboard";
import { audio } from "@/game/audio/audio";
import { createControllerState, getTuning, stepController } from "@/game/player/controller";
import { useGameStore } from "@/game/state/store";
import { vec3FromArray } from "@/game/utils/math";
import { computeDesiredCamera, smoothVector } from "@/game/player/cameraRig";
import { GoldenAvatar, ReindeerAvatar, UnicornAvatar } from "@/game/player/avatars";

export function Player() {
  const rb = useRef<RapierRigidBody | null>(null);
  const { gl } = useThree();

  const selectedCharacter = useGameStore((s) => s.selectedCharacter);
  const lastNonGoldenCharacter = useGameStore((s) => s.lastNonGoldenCharacter);
  const status = useGameStore((s) => s.status);
  const spawn = useGameStore((s) => s.spawn);
  const checkpointPos = useGameStore((s) => s.checkpointPos);
  const onHazard = useGameStore((s) => s.onHazard);
  const markRespawned = useGameStore((s) => s.markRespawned);
  const notifyRespawn = useGameStore((s) => s.notifyRespawn);
  const respawnToken = useGameStore((s) => s.respawnToken);
  const pause = useGameStore((s) => s.pause);
  const resume = useGameStore((s) => s.resume);
  const restartLevel = useGameStore((s) => s.restartLevel);
  const emitFx = useGameStore((s) => s.emitFx);

  const cameraFov = useGameStore((s) => s.cameraFov);
  const cameraSensitivity = useGameStore((s) => s.cameraSensitivity);
  const cameraAutoBehind = useGameStore((s) => s.cameraAutoBehind);

  const { rapier, world } = useRapier();

  const controllerState = useMemo(() => createControllerState(), []);

  const [goldVisualReady, setGoldVisualReady] = useState(false);
  useEffect(() => {
    if (selectedCharacter !== "golden") {
      setGoldVisualReady(false);
      return;
    }
    setGoldVisualReady(false);
    const t = window.setTimeout(() => setGoldVisualReady(true), 1000);
    return () => window.clearTimeout(t);
  }, [selectedCharacter]);

  const cameraPos = useRef(new Vector3(0, 6, 10));
  const cameraLook = useRef(new Vector3(0, 2, 0));
  const cameraForward = useRef(new Vector3(0, 0, -1));
  const movingSinceMs = useRef<number | null>(null);
  const cameraYaw = useRef(0);
  const manualCameraUntilMs = useRef(0);

  const avatarVel = useRef(new Vector3(0, 0, 0));

  useEffect(() => {
    ensureKeyboardListeners();
  }, []);

  useEffect(() => {
    const el = gl.domElement;
    let dragging = false;
    let lastX = 0;

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      lastX = e.clientX;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Ignore.
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      const sens = Math.max(0.5, Math.min(2.0, cameraSensitivity));
      cameraYaw.current += -dx * 0.006 * sens;
      manualCameraUntilMs.current = performance.now() + 1200;
    };

    const onUp = (e: PointerEvent) => {
      dragging = false;
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore.
      }
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [gl, cameraSensitivity]);

  const tmpPos = useMemo(() => new Vector3(), []);
  const tmpVel = useMemo(() => new Vector3(), []);
  const tmpForward = useMemo(() => new Vector3(), []);
  const tmpRight = useMemo(() => new Vector3(), []);
  const tmpMove = useMemo(() => new Vector3(), []);

  const resetDownAtMs = useRef<number | null>(null);
  const resetHoldTriggered = useRef(false);
  const lastSeenRespawnToken = useRef(0);

  const prevGrounded = useRef(false);
  const shakeUntilMs = useRef(0);

  useEffect(() => {
    // Spawn player at level start.
    const body = rb.current;
    if (!body) return;
    body.setTranslation(vec3FromArray(spawn), true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  }, [spawn]);

  useFrame((state, dt) => {
    const body = rb.current;
    if (!body) return;

    const input = pollKeyboard();
    if (input.pausePressed) {
      if (status === "playing" || status === "paused") {
        if (status === "paused") resume();
        else pause();
      }
    }

    if (status !== "playing") {
      // Keep camera following even when paused.
      const p = body.translation();
      const v = body.linvel();
      tmpPos.set(p.x, p.y, p.z);
      tmpVel.set(v.x, v.y, v.z);

      if (state.camera instanceof PerspectiveCamera) {
        if (Math.abs(state.camera.fov - cameraFov) > 0.05) {
          state.camera.fov = cameraFov;
          state.camera.updateProjectionMatrix();
        }
      }

      cameraForward.current
        .set(Math.sin(cameraYaw.current), 0, -Math.cos(cameraYaw.current))
        .normalize();
      const { camPos, lookAt } = computeDesiredCamera(tmpPos, tmpVel, cameraForward.current);
      smoothVector(cameraPos.current, camPos, dt, 6 * cameraSensitivity);
      smoothVector(cameraLook.current, lookAt, dt, 10 * cameraSensitivity);
      state.camera.position.copy(cameraPos.current);
      state.camera.lookAt(cameraLook.current);
      return;
    }

    const now = performance.now();

    const respawnAtCheckpoint = () => {
      const target = checkpointPos ?? spawn;
      body.setTranslation(vec3FromArray(target), true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      markRespawned();
      notifyRespawn();
    };

    if (respawnToken !== lastSeenRespawnToken.current) {
      lastSeenRespawnToken.current = respawnToken;
      respawnAtCheckpoint();
    }

    // Reset: tap R = respawn at last checkpoint, hold R = restart level.
    const HOLD_TO_RESTART_MS = 450;
    if (input.resetPressed) {
      resetDownAtMs.current = now;
      resetHoldTriggered.current = false;
    }

    if (
      input.resetHeld &&
      resetDownAtMs.current !== null &&
      !resetHoldTriggered.current &&
      now - resetDownAtMs.current >= HOLD_TO_RESTART_MS
    ) {
      resetHoldTriggered.current = true;
      resetDownAtMs.current = null;
      restartLevel();
      return;
    }

    if (input.resetReleased && resetDownAtMs.current !== null) {
      const heldFor = now - resetDownAtMs.current;
      resetDownAtMs.current = null;
      if (!resetHoldTriggered.current && heldFor < HOLD_TO_RESTART_MS) {
        respawnAtCheckpoint();
      }
      resetHoldTriggered.current = false;
    }

    const p = body.translation();
    const v = body.linvel();
    tmpPos.set(p.x, p.y, p.z);
    tmpVel.set(v.x, v.y, v.z);
    avatarVel.current.set(v.x, v.y, v.z);
    avatarVel.current.set(v.x, v.y, v.z);

    if (state.camera instanceof PerspectiveCamera) {
      if (Math.abs(state.camera.fov - cameraFov) > 0.05) {
        state.camera.fov = cameraFov;
        state.camera.updateProjectionMatrix();
      }
    }

    // Ground check raycast.
    // The rigid-body translation is at the capsule center.
    // Probe slightly past the capsule "feet" so we reliably detect landings.
    const CAPSULE_HALF_HEIGHT = 0.55;
    const CAPSULE_RADIUS = 0.35;
    const FOOT_DISTANCE = CAPSULE_HALF_HEIGHT + CAPSULE_RADIUS;
    const GROUND_PROBE = 0.18;
    const GROUNDED_EPS = 0.06;

    const rayOrigin = { x: p.x, y: p.y, z: p.z };
    const rayDir = { x: 0, y: -1, z: 0 };
    const ray = new rapier.Ray(rayOrigin, rayDir);
    const maxToi = FOOT_DISTANCE + GROUND_PROBE;
    const hit = world.castRay(ray, maxToi, true, undefined, undefined, undefined, body);
    const grounded = !!hit && hit.timeOfImpact <= FOOT_DISTANCE + GROUNDED_EPS;

    // 360 controls: translate input into world-space based on camera yaw.
    cameraForward.current
      .set(Math.sin(cameraYaw.current), 0, -Math.cos(cameraYaw.current))
      .normalize();
    tmpForward.copy(cameraForward.current);
    tmpRight.crossVectors(tmpForward, new Vector3(0, 1, 0)).normalize();
    const forwardInput = -input.moveZ;
    tmpMove
      .set(0, 0, 0)
      .addScaledVector(tmpRight, input.moveX)
      .addScaledVector(tmpForward, forwardInput);

    const tuning = getTuning(selectedCharacter);
    const next = stepController({
      dt,
      nowMs: now,
      grounded,
      moveX: tmpMove.x,
      moveZ: tmpMove.z,
      runHeld: input.runHeld,
      jumpPressed: input.jumpPressed,
      jumpHeld: input.jumpHeld,
      jumpReleased: input.jumpReleased,
      currentVel: v,
      tuning,
      state: controllerState,
    });

    if (next.jumped) audio.jump();

    if (next.jumped) {
      emitFx("jump", [p.x, p.y - 0.8, p.z], 0.25);
    }

    body.setLinvel({ x: next.x, y: next.y, z: next.z }, true);

    if (!prevGrounded.current && grounded) {
      // Land puff + small camera shake when landing with some downward speed.
      if (v.y < -5) {
        const strength = Math.max(0, Math.min(1, (-v.y - 5) / 18));
        emitFx("land", [p.x, p.y - 0.75, p.z], strength);
        audio.land(strength);
        shakeUntilMs.current = now + 140;
      }
    }
    prevGrounded.current = grounded;

    // Basic fall reset.
    if (p.y < -20) {
      onHazard();
      respawnAtCheckpoint();
      audio.hazard();
    }

    // Camera follow + clip avoidance.
    // Camera alignment: optional auto-behind + dead zone to avoid jitter.
    if (!cameraAutoBehind) {
      cameraYaw.current = 0;
      cameraForward.current.set(0, 0, -1);
      movingSinceMs.current = null;
    } else {
      if (now < manualCameraUntilMs.current) {
        // Manual camera input recently; don't auto-align.
      } else {
      const horizSpeedSq = v.x * v.x + v.z * v.z;
      const MOVING_SPEED_SQ = 0.35 * 0.35;
      const ALIGN_AFTER_MS = 1000;
      const DEAD_ZONE_DEG = 6;

      if (horizSpeedSq > MOVING_SPEED_SQ) {
        if (movingSinceMs.current === null) movingSinceMs.current = now;
      } else {
        movingSinceMs.current = null;
      }

      if (movingSinceMs.current !== null && now - movingSinceMs.current >= ALIGN_AFTER_MS) {
        tmpForward.set(v.x, 0, v.z);
        if (tmpForward.lengthSq() > 0.05) {
          tmpForward.normalize();
          const cur = cameraForward.current.clone().setY(0).normalize();
          const dot = Math.max(-1, Math.min(1, cur.dot(tmpForward)));
          const angleDeg = (Math.acos(dot) * 180) / Math.PI;
          if (angleDeg >= DEAD_ZONE_DEG) {
            const t = 1 - Math.exp(-(2.0 * cameraSensitivity) * dt);
            cameraForward.current.lerp(tmpForward, t).normalize();
            cameraYaw.current = Math.atan2(cameraForward.current.x, -cameraForward.current.z);
          }
        }
      }
      }
    }

    const { camPos, lookAt } = computeDesiredCamera(tmpPos, tmpVel, cameraForward.current);
    // Raycast from player to desired camera; if it hits geometry, pull camera in.
    const camRayDir = camPos.clone().sub(tmpPos).normalize();
    const camDist = camPos.distanceTo(tmpPos);
    const camRay = new rapier.Ray(
      { x: tmpPos.x, y: tmpPos.y + 1.2, z: tmpPos.z },
      { x: camRayDir.x, y: camRayDir.y, z: camRayDir.z }
    );
    const camHit = world.castRay(camRay, camDist, true, undefined, undefined, undefined, body);
    if (camHit && camHit.timeOfImpact > 0) {
      camPos
        .copy(tmpPos)
        .add(camRayDir.multiplyScalar(Math.max(0.8, camHit.timeOfImpact - 0.35)));
      camPos.y = Math.max(camPos.y, tmpPos.y + 1.6);
    }

    smoothVector(cameraPos.current, camPos, dt, 7 * cameraSensitivity);
    smoothVector(cameraLook.current, lookAt, dt, 12 * cameraSensitivity);

    if (performance.now() < shakeUntilMs.current) {
      const t = (shakeUntilMs.current - performance.now()) / 140;
      const amp = 0.12 * Math.max(0, Math.min(1, t));
      cameraPos.current.x += (Math.sin(now * 0.08) * amp);
      cameraPos.current.y += (Math.cos(now * 0.11) * amp);
    }

    state.camera.position.copy(cameraPos.current);
    state.camera.lookAt(cameraLook.current);
  });

  return (
    <RigidBody
      ref={rb}
      name="player"
      colliders={false}
      position={[0, 4, 0]}
      enabledRotations={[false, false, false]}
      linearDamping={0.6}
      angularDamping={1}
      friction={0.8}
    >
      <CapsuleCollider args={[0.55, 0.35]} friction={0.8} restitution={0} />
      {selectedCharacter === "unicorn" ? (
        <UnicornAvatar velRef={avatarVel} />
      ) : selectedCharacter === "golden" ? (
        goldVisualReady ? (
          <GoldenAvatar velRef={avatarVel} />
        ) : lastNonGoldenCharacter === "reindeer" ? (
          <ReindeerAvatar velRef={avatarVel} />
        ) : (
          <UnicornAvatar velRef={avatarVel} />
        )
      ) : (
        <ReindeerAvatar velRef={avatarVel} />
      )}
    </RigidBody>
  );
}
