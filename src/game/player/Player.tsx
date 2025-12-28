"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, RigidBody, type RapierRigidBody, useRapier } from "@react-three/rapier";
import { DoubleSide, PerspectiveCamera, Vector3, type Group } from "three";

import { ensureKeyboardListeners, pollKeyboard } from "@/game/input/keyboard";
import { audio } from "@/game/audio/audio";
import { createControllerState, getTuning, stepController } from "@/game/player/controller";
import { useGameStore } from "@/game/state/store";
import { clamp, vec3FromArray } from "@/game/utils/math";
import { computeDesiredCamera, smoothVector } from "@/game/player/cameraRig";
import { GeneratedCharacterAvatar } from "@/game/player/GeneratedCharacterAvatar";

export function Player() {
  const rb = useRef<RapierRigidBody | null>(null);
  const { gl } = useThree();

  const selectedCharacter = useGameStore((s) => s.selectedCharacter);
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
  const wingsUntilMs = useGameStore((s) => s.wingsUntilMs);
  const padToken = useGameStore((s) => s.padToken);
  const pendingLaunchY = useGameStore((s) => s.pendingLaunchY);

  const cameraFov = useGameStore((s) => s.cameraFov);
  const cameraSensitivity = useGameStore((s) => s.cameraSensitivity);
  const cameraAutoBehind = useGameStore((s) => s.cameraAutoBehind);

  const { rapier, world } = useRapier();

  const controllerState = useMemo(() => createControllerState(), []);

  const cameraPos = useRef(new Vector3(0, 6, 10));
  const cameraLook = useRef(new Vector3(0, 2, 0));
  const cameraForward = useRef(new Vector3(0, 0, -1));
  const movingSinceMs = useRef<number | null>(null);
  const cameraYaw = useRef(0);
  const manualCameraUntilMs = useRef(0);

  const isTouchDevice = useMemo(() => {
    if (typeof navigator === "undefined") return false;
    return (navigator.maxTouchPoints ?? 0) > 0;
  }, []);

  const touchCamVelDir = useRef(new Vector3(0, 0, -1));
  const touchCamYawTarget = useRef(0);

  const avatarVel = useRef(new Vector3(0, 0, 0));

  const avatarScale = useRef(new Vector3(1, 1, 1));
  const avatarScaleTarget = useRef(new Vector3(1, 1, 1));
  const avatarScaleNeutral = useRef(new Vector3(1, 1, 1));
  const avatarGroup = useRef<Group | null>(null);

  const wingsRoot = useRef<Group | null>(null);
  const wingsLeft = useRef<Group | null>(null);
  const wingsRight = useRef<Group | null>(null);
  const wingsFlapPhase = useRef(0);
  const wingsFlapEnergy = useRef(0);

  useEffect(() => {
    ensureKeyboardListeners();
  }, []);

  useEffect(() => {
    const el = gl.domElement;
    let dragging = false;
    let lastX = 0;

    const onDown = (e: PointerEvent) => {
      // Touch is reserved for gameplay (on-screen controls).
      if (e.pointerType === "touch") return;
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
  const lastSeenPadToken = useRef(0);

  const prevGrounded = useRef(false);
  const groundedGraceUntilMs = useRef(0);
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

    if (padToken !== lastSeenPadToken.current) {
      lastSeenPadToken.current = padToken;
      if (pendingLaunchY) {
        const cur = body.linvel();
        body.setLinvel({ x: cur.x, y: Math.max(cur.y, pendingLaunchY), z: cur.z }, true);
      }
    }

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
    const rawGrounded = !!hit && hit.timeOfImpact <= FOOT_DISTANCE + GROUNDED_EPS;

    // Grounded hysteresis: tiny grace window to prevent edge flicker.
    // This keeps movement/jump feeling consistent when stepping off platform edges.
    if (rawGrounded) {
      groundedGraceUntilMs.current = now + 90;
    }
    const grounded =
      rawGrounded ||
      (now <= groundedGraceUntilMs.current && v.y <= 1.2);

    // Input: keyboard + touch joystick (provided via pollKeyboard).
    const moveX = clamp(input.moveX, -1, 1);
    const moveZ = clamp(input.moveZ, -1, 1);

    // 360 controls: translate input into world-space based on camera yaw.
    cameraForward.current
      .set(Math.sin(cameraYaw.current), 0, -Math.cos(cameraYaw.current))
      .normalize();
    tmpForward.copy(cameraForward.current);
    tmpRight.crossVectors(tmpForward, new Vector3(0, 1, 0)).normalize();
    const forwardInput = -moveZ;
    tmpMove
      .set(0, 0, 0)
      .addScaledVector(tmpRight, moveX)
      .addScaledVector(tmpForward, forwardInput);

    let tuning = getTuning(selectedCharacter);

    // Global grounded feel: slightly slower walk/run and less instant snap.
    if (grounded) {
      tuning = {
        ...tuning,
        baseSpeed: tuning.baseSpeed * 0.85,
        runSpeed: tuning.runSpeed * 0.85,
        groundAccel: tuning.groundAccel * 0.85,
      };
    }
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

    const wingsActive = now <= wingsUntilMs;

    // Wings visuals + flap impulse.
    if (wingsRoot.current) {
      wingsRoot.current.visible = wingsActive;
    }
    if (wingsActive && next.jumped) {
      wingsFlapEnergy.current = 1;
    }

    // Animate wings: gentle idle flap, stronger flap on jump press.
    if (wingsActive && (wingsLeft.current || wingsRight.current)) {
      const baseOpen = 0.62;
      const idle = 0.08 * Math.sin(now * 0.004);
      wingsFlapPhase.current += dt * (10 + 10 * wingsFlapEnergy.current);
      const impulse = Math.sin(wingsFlapPhase.current) * (0.55 * wingsFlapEnergy.current);
      const flap = idle + impulse;

      wingsFlapEnergy.current *= Math.exp(-6.5 * dt);

      const left = wingsLeft.current;
      const right = wingsRight.current;
      if (left) {
        left.rotation.z = baseOpen + flap;
        left.rotation.y = -0.18;
      }
      if (right) {
        right.rotation.z = -(baseOpen + flap);
        right.rotation.y = 0.18;
      }
    }

    let nextY = next.y;
    if (wingsActive) {
      // Hold jump to gain/maintain altitude; otherwise glide.
      if (input.jumpHeld) {
        nextY = Math.max(nextY, 8.8);
      } else {
        nextY = Math.max(nextY, -3.2);
      }
      nextY = Math.min(nextY, 12.5);
    }

    if (next.jumped) {
      const jumpIndex = Math.max(1, Math.min(3, controllerState.jumpCountSinceGround)) as 1 | 2 | 3;
      audio.jump(jumpIndex);
      emitFx("jump", [p.x, p.y - 0.8, p.z], jumpIndex / 3);
      const stretch = 0.07 + jumpIndex * 0.03;
      avatarScaleTarget.current.set(1 - stretch, 1 + stretch * 1.4, 1 - stretch);
    }

    body.setLinvel({ x: next.x, y: nextY, z: next.z }, true);

    if (!prevGrounded.current && grounded) {
      // Land puff + small camera shake when landing with some downward speed.
      if (v.y < -2.5) {
        const strength = Math.max(0, Math.min(1, (-v.y - 2.5) / 16));
        emitFx("land", [p.x, p.y - 0.75, p.z], strength);
        audio.land(strength);
        shakeUntilMs.current = now + 140;

        const squash = 0.08 + strength * 0.12;
        avatarScaleTarget.current.set(1 + squash, 1 - squash * 1.25, 1 + squash);
      }
    }
    prevGrounded.current = grounded;

    // Ease avatar squash/stretch back to neutral.
    const tScale = 1 - Math.exp(-18 * dt);
    avatarScale.current.lerp(avatarScaleTarget.current, tScale);
    avatarScaleTarget.current.lerp(avatarScaleNeutral.current, 1 - Math.exp(-10 * dt));

    const g = avatarGroup.current;
    if (g) g.scale.copy(avatarScale.current);

    // Basic fall reset.
    if (p.y < -20) {
      onHazard();
      respawnAtCheckpoint();
      audio.hazard();
    }

    // Camera follow + clip avoidance.
    // Touch devices: camera stays behind (based on cameraYaw), no drag-look.
    if (isTouchDevice) {
      manualCameraUntilMs.current = 0;
      movingSinceMs.current = null;

      // Touch yaw smoothing + rate limit to prevent camera/input feedback.
      const normalizeAngle = (a: number) => {
        let v = a;
        while (v > Math.PI) v -= Math.PI * 2;
        while (v < -Math.PI) v += Math.PI * 2;
        return v;
      };

      const hx = next.x;
      const hz = next.z;
      const horizSpeedSq = hx * hx + hz * hz;
      const MIN_SPEED_SQ = 0.6 * 0.6;
      if (horizSpeedSq > MIN_SPEED_SQ) {
        tmpForward.set(hx, 0, hz);
        if (tmpForward.lengthSq() > 0.0001) {
          tmpForward.normalize();
          const tau = 0.2;
          const t = 1 - Math.exp(-dt / Math.max(0.001, tau));
          touchCamVelDir.current.lerp(tmpForward, t).normalize();
          touchCamYawTarget.current = Math.atan2(touchCamVelDir.current.x, -touchCamVelDir.current.z);
        }
      }

      const target = touchCamYawTarget.current;
      const delta = normalizeAngle(target - cameraYaw.current);
      const maxYawRate = (170 * Math.PI) / 180;
      const maxStep = maxYawRate * dt;
      cameraYaw.current += clamp(delta, -maxStep, maxStep);

      cameraForward.current
        .set(Math.sin(cameraYaw.current), 0, -Math.cos(cameraYaw.current))
        .normalize();
    } else if (!cameraAutoBehind) {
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
      friction={0.25}
    >
      <CapsuleCollider args={[0.55, 0.35]} friction={0.25} restitution={0} />
      <group ref={avatarGroup}>
        <GeneratedCharacterAvatar characterId={selectedCharacter} velRef={avatarVel}>
          <group ref={wingsRoot} visible={false} position={[0, 0.22, 0]}>
            <group ref={wingsLeft} position={[0.28, 0.12, 0]}>
              <mesh castShadow position={[0.22, 0.02, -0.02]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[0.42, 0.26]} />
                <meshStandardMaterial color="#ffffff" roughness={0.7} metalness={0.02} side={DoubleSide} />
              </mesh>
            </group>
            <group ref={wingsRight} position={[-0.28, 0.12, 0]}>
              <mesh castShadow position={[-0.22, 0.02, -0.02]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[0.42, 0.26]} />
                <meshStandardMaterial color="#ffffff" roughness={0.7} metalness={0.02} side={DoubleSide} />
              </mesh>
            </group>
          </group>
        </GeneratedCharacterAvatar>
      </group>
    </RigidBody>
  );
}
