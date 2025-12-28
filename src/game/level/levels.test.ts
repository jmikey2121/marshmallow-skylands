import { describe, expect, it } from "vitest";

import { getLevelById, getNextLevelId, getRequiredCount, LEVELS } from "@/game/level/levels";

describe("levels", () => {
  it("loads known levels", () => {
    expect(getLevelById("l1").name).toBeTruthy();
    expect(getLevelById("l2").name).toBeTruthy();
    expect(getLevelById("l10").name).toBeTruthy();
  });

  it("cycles next level", () => {
    const first = LEVELS[0]!.id;
    const last = LEVELS[LEVELS.length - 1]!.id;
    expect(getNextLevelId(last)).toBe(first);
  });

  it("derives required count", () => {
    expect(getRequiredCount(getLevelById("l1"))).toBe(3);
    expect(getRequiredCount(getLevelById("l2"))).toBe(3);
  });

  it("collect goals match collectibles", () => {
    for (const lvl of LEVELS) {
      if (lvl.goal.type !== "collect") continue;
      const requiredStars = lvl.collectibles.filter(
        (c) => (c.kind ?? "star") === "star" && (c.countsTowardGoal ?? true) === true
      ).length;
      expect(lvl.goal.count).toBe(requiredStars);
    }
  });
});
