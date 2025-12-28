import type { CharacterId } from "@/game/state/types";
import { clamp, moveToward } from "@/game/utils/math";

export type ControllerTuning = {
  baseSpeed: number;
  runSpeed: number;
  groundAccel: number;
  airAccel: number;
  jumpSpeed: number;
  maxJumps: number;
  coyoteMs: number;
  jumpBufferMs: number;
  jumpHoldMs: number;
  jumpHoldAccel: number;
};

export function getTuning(character: CharacterId): ControllerTuning {
  if (character === "reindeer" || character.includes("reindeer")) {
    return {
      baseSpeed: 6.4,
      runSpeed: 9.2,
      groundAccel: 40,
      airAccel: 16,
      jumpSpeed: 7.0,
      maxJumps: 3,
      coyoteMs: 120,
      jumpBufferMs: 100,
      jumpHoldMs: 170,
      jumpHoldAccel: 26,
    };
  }

  if (character === "golden" || character.includes("golden")) {
    return {
      baseSpeed: 6.3,
      runSpeed: 9.0,
      groundAccel: 40,
      airAccel: 16,
      jumpSpeed: 7.9,
      maxJumps: 3,
      coyoteMs: 120,
      jumpBufferMs: 100,
      jumpHoldMs: 170,
      jumpHoldAccel: 30,
    };
  }

  return {
    baseSpeed: 6.0,
    runSpeed: 8.6,
    groundAccel: 40,
    airAccel: 16,
    jumpSpeed: 7.6,
    maxJumps: 3,
    coyoteMs: 120,
    jumpBufferMs: 100,
    jumpHoldMs: 165,
    jumpHoldAccel: 28,
  };
}

export type ControllerState = {
  coyoteUntilMs: number;
  jumpBufferedUntilMs: number;
  jumpHoldUntilMs: number;
  jumpCountSinceGround: number;
  wasGrounded: boolean;
};

export function createControllerState(): ControllerState {
  return {
    coyoteUntilMs: 0,
    jumpBufferedUntilMs: 0,
    jumpHoldUntilMs: 0,
    jumpCountSinceGround: 0,
    wasGrounded: false,
  };
}

export type StepParams = {
  dt: number;
  nowMs: number;
  grounded: boolean;
  moveX: number;
  moveZ: number;
  runHeld: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  jumpReleased: boolean;
  currentVel: { x: number; y: number; z: number };
  tuning: ControllerTuning;
  state: ControllerState;
};

export function stepController(p: StepParams) {
  const {
    dt,
    nowMs,
    grounded,
    moveX,
    moveZ,
    runHeld,
    jumpPressed,
    jumpHeld,
    jumpReleased,
    currentVel,
    tuning,
    state,
  } = p;

  if (jumpPressed) {
    state.jumpBufferedUntilMs = nowMs + tuning.jumpBufferMs;
  }

  // Reset jump count when landing.
  if (grounded && !state.wasGrounded) {
    state.jumpCountSinceGround = 0;
    state.jumpHoldUntilMs = 0;
  }

  if (grounded) {
    state.coyoteUntilMs = nowMs + tuning.coyoteMs;
  } else if (state.wasGrounded && !grounded) {
    state.coyoteUntilMs = nowMs + tuning.coyoteMs;
  }
  state.wasGrounded = grounded;

  const dirLen = Math.hypot(moveX, moveZ);
  const dirX = dirLen > 0 ? moveX / dirLen : 0;
  const dirZ = dirLen > 0 ? moveZ / dirLen : 0;

  const targetSpeed = runHeld ? tuning.runSpeed : tuning.baseSpeed;
  const desiredVX = dirX * targetSpeed;
  const desiredVZ = dirZ * targetSpeed;
  const accel = grounded ? tuning.groundAccel : tuning.airAccel;

  const nextVX = moveToward(currentVel.x, desiredVX, accel * dt);
  const nextVZ = moveToward(currentVel.z, desiredVZ, accel * dt);

  let nextVY = currentVel.y;

  const hasJumpsLeft = state.jumpCountSinceGround < tuning.maxJumps;
  const canJump = grounded || nowMs <= state.coyoteUntilMs || hasJumpsLeft;
  const wantsJump = nowMs <= state.jumpBufferedUntilMs;
  if (canJump && wantsJump) {
    state.jumpBufferedUntilMs = 0;
    nextVY = tuning.jumpSpeed;
    state.jumpHoldUntilMs = nowMs + tuning.jumpHoldMs;

    // Consume a jump.
    // When grounded (or in coyote), this is the first jump of the chain.
    // In air, this allows double/triple jumps.
    state.jumpCountSinceGround = Math.min(tuning.maxJumps, state.jumpCountSinceGround + 1);
  }

  // Hold-to-jump-higher: add upward acceleration for a short window after takeoff.
  if (jumpHeld && nowMs <= state.jumpHoldUntilMs && nextVY > 0) {
    nextVY += tuning.jumpHoldAccel * dt;
  }

  // Variable jump height: releasing jump while rising cuts upward velocity.
  // This makes short hops feel intentional and reduces "floaty" jumps.
  if (jumpReleased && nextVY > 0) {
    nextVY *= 0.45;
    state.jumpHoldUntilMs = 0;
  }

  // Soft clamp to keep things stable.
  const maxH = tuning.runSpeed * 1.25;
  return {
    x: clamp(nextVX, -maxH, maxH),
    y: clamp(nextVY, -40, 20),
    z: clamp(nextVZ, -maxH, maxH),
    jumped: canJump && wantsJump,
  };
}
