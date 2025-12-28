import { beforeEach, describe, expect, it } from "vitest";

import { useGameStore } from "@/game/state/store";

describe("game store", () => {
  beforeEach(() => {
    useGameStore.getState().startLevel("l1");
  });

  it("starts a level with required count", () => {
    const s = useGameStore.getState();
    expect(s.currentLevelId).toBe("l1");
    expect(s.required).toBe(3);
    expect(s.collected).toBe(0);
  });

  it("collect increments once per id", () => {
    const store = useGameStore.getState();
    store.collect("l1:c1");
    store.collect("l1:c1");
    store.collect("l1:c2");
    const s = useGameStore.getState();
    expect(s.collected).toBe(2);
  });

  it("goal met for collect levels", () => {
    const store = useGameStore.getState();
    expect(store.isGoalMet()).toBe(false);
    store.collect("l1:c1");
    store.collect("l1:c2");
    store.collect("l1:c3");
    expect(useGameStore.getState().isGoalMet()).toBe(true);
  });

  it("requires stars before portal (level 2)", () => {
    useGameStore.getState().startLevel("l2");
    const store = useGameStore.getState();
    expect(store.required).toBe(3);
    expect(store.isGoalMet()).toBe(false);
    store.collect("l2:c1");
    expect(useGameStore.getState().isGoalMet()).toBe(false);
    store.collect("l2:c2");
    expect(useGameStore.getState().isGoalMet()).toBe(false);
    store.collect("l2:c3");
    expect(useGameStore.getState().isGoalMet()).toBe(true);
  });

  it("pause and resume", () => {
    const store = useGameStore.getState();
    store.pause();
    expect(useGameStore.getState().status).toBe("paused");
    store.resume();
    expect(useGameStore.getState().status).toBe("playing");
  });
});
