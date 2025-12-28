import { describe, expect, it } from "vitest";

import { createControllerState, getTuning, stepController } from "@/game/player/controller";

function baseParams(overrides: Partial<Parameters<typeof stepController>[0]> = {}) {
  const tuning = getTuning("unicorn");
  const state = createControllerState();

  return {
    dt: 1 / 60,
    nowMs: 0,
    grounded: false,
    moveX: 0,
    moveZ: 0,
    runHeld: false,
    jumpPressed: false,
    jumpHeld: false,
    jumpReleased: false,
    currentVel: { x: 0, y: 0, z: 0 },
    tuning,
    state,
    ...overrides,
  };
}

describe("stepController - ground movement disabled", () => {
  it("does not accelerate horizontally while grounded, even with input", () => {
    const p = baseParams({
      grounded: true,
      moveX: 1,
      moveZ: 0,
      currentVel: { x: 0, y: 0, z: 0 },
    });

    const out = stepController(p);
    expect(out.x).toBe(0);
    expect(out.z).toBe(0);
  });

  it("still allows horizontal control while airborne", () => {
    const p = baseParams({
      grounded: false,
      moveX: 1,
      moveZ: 0,
      currentVel: { x: 0, y: 0, z: 0 },
    });

    const out = stepController(p);
    expect(out.x).toBeGreaterThan(0);
  });
});
