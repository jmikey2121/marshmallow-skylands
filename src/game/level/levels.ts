import type { LevelDef } from "@/game/state/types";

const v = (n: number) => n;

function computeSegmentDx(level: LevelDef) {
  const xs: number[] = [];
  for (const i of level.islands) xs.push(i.position[0]);
  xs.push(level.portal.position[0]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  // Add a small buffer so segment joins don't overlap.
  return (maxX - minX) + 10;
}

function shiftVec3(p: [number, number, number], dx: number): [number, number, number] {
  return [p[0] + dx, p[1], p[2]];
}

function makeId(id: string, suffix: string) {
  return `${id}${suffix}`;
}

function expandLevel3x(base: LevelDef): LevelDef {
  const dx = computeSegmentDx(base);

  const cloneIsland = (island: LevelDef["islands"][number], suffix: string, offsetX: number) => ({
    ...island,
    id: makeId(island.id, suffix),
    position: shiftVec3(island.position, offsetX),
  });

  const cloneHazard = (h: LevelDef["hazards"][number], suffix: string, offsetX: number) => ({
    ...h,
    id: makeId(h.id, suffix),
    position: shiftVec3(h.position, offsetX),
  });

  const isRouteIsland = (i: LevelDef["islands"][number]) =>
    !i.id.startsWith("recover") && !i.id.startsWith("goal");

  const easeIsland = (island: LevelDef["islands"][number]): LevelDef["islands"][number] => {
    if (!isRouteIsland(island)) return island;
    if (island.id === "start") return island;

    // More forgiving landings for the jump-only movement: widen platforms a bit.
    const [sx, sy, sz] = island.scale;
    const widenFactor = 1.18;
    const maxXZ = 3.4;
    return {
      ...island,
      scale: [Math.min(sx * widenFactor, maxXZ), sy, Math.min(sz * widenFactor, maxXZ)],
    };
  };

  const makeBridgeIslands = (
    segmentIslands: LevelDef["islands"],
    suffix: "" | "_2" | "_3",
    offsetX: number
  ): LevelDef["islands"] => {
    const route = segmentIslands.filter(isRouteIsland);
    const bridges: LevelDef["islands"] = [];

    let bridgeIdx = 0;
    for (let i = 0; i < route.length - 1; i++) {
      const a = route[i]!;
      const b = route[i + 1]!;
      const dx = b.position[0] - a.position[0];
      const dz = b.position[2] - a.position[2];
      const distXZ = Math.hypot(dx, dz);
      if (distXZ < 5.0) continue;

      bridgeIdx++;
      bridges.push({
        id: makeId(`bridge${bridgeIdx}`, suffix),
        position: shiftVec3(
          [
            (a.position[0] + b.position[0]) * 0.5,
            Math.min(a.position[1], b.position[1]) + 0.25,
            (a.position[2] + b.position[2]) * 0.5,
          ],
          offsetX
        ),
        scale: [2.4, 0.95, 2.4],
        kind: "marshmallow",
      });
    }
    return bridges;
  };

  // Islands / hazards: repeat the whole route 3 times (skip duplicate "start" pads).
  // Make things easier and more fun by:
  // - widening most route platforms a bit (more forgiving landings)
  // - adding extra "bridge" platforms where gaps are larger
  // - reducing hazard repetition (no hazards in the 3rd segment)
  const seg1 = base.islands.map(easeIsland);
  const seg2 = base.islands
    .filter((i) => i.id !== "start")
    .map((i) => easeIsland(cloneIsland(i, "_2", dx)));
  const seg3 = base.islands
    .filter((i) => i.id !== "start")
    .map((i) => easeIsland(cloneIsland(i, "_3", dx * 2)));

  const islands: LevelDef["islands"] = [
    ...seg1,
    ...makeBridgeIslands(base.islands, "", 0),
    ...seg2,
    ...makeBridgeIslands(base.islands.filter((i) => i.id !== "start"), "_2", dx),
    ...seg3,
    ...makeBridgeIslands(base.islands.filter((i) => i.id !== "start"), "_3", dx * 2),
  ];

  const hazards: LevelDef["hazards"] = [
    ...base.hazards,
    ...base.hazards.map((h) => cloneHazard(h, "_2", dx)),
  ];

  // Add a few special effect platforms by tagging *existing* islands (safer than adding new ones).
  // Pick stable-ish candidates by index within each segment.
  const withEffects = islands.map((i) => ({ ...i }));
  const applyEffect = (
    suffix: "" | "_2" | "_3",
    pick: "early" | "mid",
    effect: NonNullable<LevelDef["islands"][number]["effect"]>
  ) => {
    const candidates = withEffects
      .filter((i) => (suffix ? i.id.endsWith(suffix) : !i.id.endsWith("_2") && !i.id.endsWith("_3")))
      .filter((i) => !i.id.startsWith("recover") && !i.id.startsWith("goal"));

    const marshy = candidates.filter((i) => i.kind === "marshmallow");
    const pool = marshy.length > 0 ? marshy : candidates;
    if (pool.length === 0) return;

    const idx =
      pick === "early"
        ? Math.min(2, pool.length - 1)
        : Math.min(Math.floor(pool.length * 0.55), pool.length - 1);
    const targetId = pool[idx]!.id;
    const target = withEffects.find((x) => x.id === targetId);
    if (target) target.effect = effect;
  };

  applyEffect("", "early", { kind: "highJump", launchY: 16.5 });
  applyEffect("_2", "early", { kind: "highJump", launchY: 16.5 });
  applyEffect("_3", "early", { kind: "highJump", launchY: 16.5 });
  applyEffect("_2", "mid", { kind: "wings", durationSec: 5 });

  // Collectibles: normalize to 4 stars total (3 required + 1 bonus), spread across segments.
  const starCollectibles = base.collectibles.filter((c) => (c.kind ?? "star") === "star");
  const goalStars = starCollectibles.filter((c) => (c.countsTowardGoal ?? true) === true);
  const bonusStar = starCollectibles.find((c) => (c.countsTowardGoal ?? true) === false);
  const sprinkle = base.collectibles.find((c) => (c.kind ?? "star") === "sprinkle");

  // Ensure we always have 3 goal stars (level 2 originally had 2).
  const ensuredGoalStars = [...goalStars];
  while (ensuredGoalStars.length < 3) {
    const last = ensuredGoalStars[ensuredGoalStars.length - 1] ?? {
      id: `c${ensuredGoalStars.length + 1}`,
      position: base.spawn,
    };
    ensuredGoalStars.push({
      id: `c${ensuredGoalStars.length + 1}`,
      position: [base.portal.position[0] - 8, base.portal.position[1] - 1.8, last.position[2]] as any,
      kind: "star",
      countsTowardGoal: true,
    });
  }

  const c1 = ensuredGoalStars[0]!;
  const c2 = ensuredGoalStars[1]!;
  const c3 = ensuredGoalStars[2]!;

  const collectibles: LevelDef["collectibles"] = [
    { ...c1, id: "c1", kind: "star", countsTowardGoal: true, position: shiftVec3(c1.position, 0) },
    { ...c2, id: "c2", kind: "star", countsTowardGoal: true, position: shiftVec3(c2.position, dx) },
    { ...c3, id: "c3", kind: "star", countsTowardGoal: true, position: shiftVec3(c3.position, dx * 2) },
    {
      ...(bonusStar ?? { id: "b1", position: [base.portal.position[0] - 3, base.portal.position[1] - 1.4, 2.2] as any }),
      id: "b1",
      kind: "star",
      countsTowardGoal: false,
      position: shiftVec3((bonusStar?.position ?? ([base.portal.position[0] - 3, base.portal.position[1] - 1.4, 2.2] as any)) as any, dx * 2),
    },
  ];

  if (sprinkle) {
    collectibles.push({
      ...sprinkle,
      id: "sp1",
      kind: "sprinkle",
      position: shiftVec3(sprinkle.position, dx),
    });
  }

  const checkpoint = base.checkpoint
    ? { position: shiftVec3(base.checkpoint.position, dx) }
    : undefined;

  const portal = { position: shiftVec3(base.portal.position, dx * 2) };

  const goal =
    base.goal.type === "collect"
      ? {
          ...base.goal,
          count: 3,
          timeParSec: base.goal.timeParSec ? base.goal.timeParSec * 3 : undefined,
        }
      : {
          ...base.goal,
          timeParSec: base.goal.timeParSec ? base.goal.timeParSec * 3 : undefined,
        };

  return {
    ...base,
    islands: withEffects,
    hazards,
    collectibles,
    checkpoint,
    portal,
    goal,
  };
}

const BASE_LEVELS: LevelDef[] = [
  {
    id: "l1",
    name: "Sugar Steps",
    spawn: [0, 4, 0],
    islands: [
      {
        id: "start",
        position: [0, 2, 0],
        scale: [6, 1.6, 6],
        kind: "marshmallow",
      },
      {
        id: "s0",
        position: [3, 2.6, -2],
        scale: [2.4, 1.0, 2.4],
        kind: "marshmallow",
      },
      {
        id: "p1",
        position: [6, 3.2, -2],
        scale: [3, 1.2, 3],
        kind: "marshmallow",
      },
      {
        id: "s1",
        position: [9, 3.8, -0.5],
        scale: [2.4, 1.0, 2.4],
        kind: "marshmallow",
      },
      {
        id: "p2",
        position: [12, 4.4, 1],
        scale: [3, 1.2, 3],
        kind: "gelatin",
        bounce: 1.15,
      },
      {
        id: "s2",
        position: [15, 5.0, -1],
        scale: [2.4, 1.0, 2.4],
        kind: "candy",
      },
      {
        id: "p3",
        position: [18, 5.5, -2],
        scale: [3, 1.2, 3],
        kind: "marshmallow",
      },
      {
        id: "s3",
        position: [21, 5.9, -0.5],
        scale: [2.4, 1.0, 2.4],
        kind: "marshmallow",
      },
      {
        id: "p4",
        position: [24, 6.2, 1],
        scale: [3, 1.2, 3],
        kind: "candy",
        moving: { axis: "y", amplitude: 0.6, speed: 1.25 },
      },
      {
        id: "recover1",
        position: [14, -2.5, 0],
        scale: [10, 1.2, 10],
        kind: "marshmallow",
      },
      {
        id: "goal",
        position: [30, 7.3, 0],
        scale: [6, 1.6, 6],
        kind: "marshmallow",
      },
    ],
    collectibles: [
      { id: "c1", position: [6, 5.3, -2] },
      { id: "c2", position: [12, 6.4, 1] },
      { id: "c3", position: [18, 7.3, -2] },
      { id: "sp1", position: [14, -0.6, 3.2], kind: "sprinkle" },
      { id: "b1", position: [24.4, 7.6, 2.2], countsTowardGoal: false },
    ],
    hazards: [
      {
        id: "h1",
        kind: "hotCocoa",
        position: [12, 2.4, -4],
        size: [8, 2, 8],
      },
    ],
    checkpoint: { position: [18, 7.0, -2] },
    portal: { position: [30, 9.0, 0] },
    goal: { type: "collect", count: 3, timeParSec: 35 },
  },
  {
    id: "l2",
    name: "Candy Drift",
    spawn: [0, 4, 0],
    islands: [
      {
        id: "start",
        position: [0, 2, 0],
        scale: [7, 1.6, 7],
        kind: "marshmallow",
      },
      {
        id: "pad1",
        position: [4, 2.8, -2],
        scale: [2.4, 1.0, 2.4],
        kind: "marshmallow",
      },
      {
        id: "ring1",
        position: [8, 3.2, 0],
        scale: [3, 1.2, 3],
        kind: "candy",
        rotating: { axis: "y", speed: 0.9 },
      },
      {
        id: "pad2",
        position: [12, 4.0, -1.8],
        scale: [2.4, 1.0, 2.4],
        kind: "marshmallow",
      },
      {
        id: "ring2",
        position: [16, 4.6, 2],
        scale: [3, 1.2, 3],
        kind: "gelatin",
        bounce: 1.25,
      },
      {
        id: "pad3",
        position: [20, 5.3, 1.4],
        scale: [2.4, 1.0, 2.4],
        kind: "candy",
        rotating: { axis: "y", speed: 1.3 },
      },
      {
        id: "ring3",
        position: [24, 6.0, 0],
        scale: [3, 1.2, 3],
        kind: "candy",
        moving: { axis: "x", amplitude: 1.2, speed: 1.1 },
      },
      {
        id: "recover",
        position: [16, -2.5, 0],
        scale: [12, 1.2, 12],
        kind: "marshmallow",
      },
      {
        id: "end",
        position: [32, 7.2, 0],
        scale: [8, 1.6, 8],
        kind: "marshmallow",
      },
    ],
    collectibles: [
      { id: "c1", position: [8, 5.2, 0] },
      { id: "c2", position: [16, 6.5, 2] },
      { id: "sp1", position: [4.0, 3.7, -4.2], kind: "sprinkle" },
      { id: "b1", position: [24.6, 7.2, -2.6], countsTowardGoal: false },
    ],
    hazards: [
      {
        id: "h1",
        kind: "sprinkles",
        position: [20, 5.0, -4],
        size: [6, 2, 6],
      },
    ],
    checkpoint: { position: [16, 6.2, 2] },
    portal: { position: [32, 9.0, 0] },
    goal: { type: "collect", count: 2, timeParSec: 28 },
  },
  {
    id: "l3",
    name: "Gelatin Gauntlet",
    spawn: [0, 4, 0],
    islands: [
      { id: "start", position: [0, 2, 0], scale: [7, 1.6, 7], kind: "marshmallow" },
      { id: "g1", position: [4.2, 3.0, -1.5], scale: [2.2, 1.0, 2.2], kind: "gelatin", bounce: 1.2 },
      { id: "g2", position: [8.6, 4.2, 1.2], scale: [2.2, 1.0, 2.2], kind: "gelatin", bounce: 1.2 },
      { id: "c1", position: [12.6, 5.0, -1.8], scale: [2.4, 1.0, 2.4], kind: "candy" },
      { id: "g3", position: [16.6, 5.8, 1.6], scale: [2.1, 1.0, 2.1], kind: "gelatin", bounce: 1.25 },
      { id: "g4", position: [21.2, 6.6, -0.2], scale: [2.1, 1.0, 2.1], kind: "marshmallow", moving: { axis: "x", amplitude: 1.0, speed: 1.05 } },
      { id: "recover", position: [14, -2.5, 0], scale: [12, 1.2, 12], kind: "marshmallow" },
      { id: "goal", position: [28.5, 7.6, 0], scale: [7, 1.6, 7], kind: "marshmallow" },
    ],
    collectibles: [
      { id: "c1", position: [4.2, 5.1, -1.5] },
      { id: "c2", position: [12.6, 6.9, -1.8] },
      { id: "c3", position: [21.2, 8.3, -0.2] },
      { id: "sp1", position: [14.0, -0.6, -3.4], kind: "sprinkle" },
      { id: "b1", position: [21.9, 8.9, 2.7], countsTowardGoal: false },
    ],
    hazards: [
      { id: "h1", kind: "sprinkles", position: [10.5, 2.5, 4], size: [7, 2, 7] },
    ],
    checkpoint: { position: [16.6, 7.2, 1.6] },
    portal: { position: [28.5, 9.2, 0] },
    goal: { type: "collect", count: 3, timeParSec: 34 },
  },
  {
    id: "l4",
    name: "Sprinkle Sprints",
    spawn: [0, 4, 0],
    islands: [
      { id: "start", position: [0, 2, 0], scale: [7, 1.6, 7], kind: "marshmallow" },
      { id: "p1", position: [4.2, 2.9, -2.2], scale: [2.0, 0.95, 2.0], kind: "candy", moving: { axis: "y", amplitude: 0.6, speed: 1.3 } },
      { id: "p2", position: [8.5, 3.8, 0.4], scale: [2.0, 0.95, 2.0], kind: "marshmallow" },
      { id: "p3", position: [12.6, 4.7, -2.0], scale: [2.0, 0.95, 2.0], kind: "candy", moving: { axis: "x", amplitude: 1.2, speed: 1.15 } },
      { id: "p4", position: [17.0, 5.6, 1.6], scale: [2.0, 0.95, 2.0], kind: "gelatin", bounce: 1.2 },
      { id: "p5", position: [22.0, 6.4, -0.6], scale: [2.2, 1.0, 2.2], kind: "marshmallow", rotating: { axis: "y", speed: 1.25 } },
      { id: "recover", position: [14, -2.5, 0], scale: [12, 1.2, 12], kind: "marshmallow" },
      { id: "goal", position: [30.0, 7.3, 0], scale: [7, 1.6, 7], kind: "marshmallow" },
    ],
    collectibles: [
      { id: "c1", position: [8.5, 5.4, 0.4] },
      { id: "c2", position: [17.0, 7.2, 1.6] },
      { id: "c3", position: [22.0, 8.2, -0.6] },
      { id: "sp1", position: [12.6, 5.6, -3.6], kind: "sprinkle" },
      { id: "b1", position: [22.8, 8.9, 2.8], countsTowardGoal: false },
    ],
    hazards: [
      { id: "h1", kind: "sprinkles", position: [10.5, 2.3, 3.8], size: [9, 2, 9] },
      { id: "h2", kind: "sprinkles", position: [20.5, 4.9, 4.2], size: [6, 2, 6] },
    ],
    checkpoint: { position: [17.0, 6.9, 1.6] },
    portal: { position: [30.0, 9.0, 0] },
    goal: { type: "collect", count: 3, timeParSec: 33 },
  },
  {
    id: "l5",
    name: "Cocoa Crossing",
    spawn: [0, 4, 0],
    islands: [
      { id: "start", position: [0, 2, 0], scale: [8, 1.6, 8], kind: "marshmallow" },
      { id: "s1", position: [5.0, 3.0, -2.4], scale: [2.2, 1.0, 2.2], kind: "marshmallow" },
      { id: "s2", position: [10.2, 4.0, 2.2], scale: [2.0, 0.95, 2.0], kind: "candy" },
      { id: "s3", position: [15.6, 5.0, -2.0], scale: [2.0, 0.95, 2.0], kind: "marshmallow", moving: { axis: "z", amplitude: 1.3, speed: 1.05 } },
      { id: "s4", position: [21.0, 6.0, 1.8], scale: [2.0, 0.95, 2.0], kind: "gelatin", bounce: 1.25 },
      { id: "s5", position: [26.2, 6.9, -0.4], scale: [2.2, 1.0, 2.2], kind: "candy", rotating: { axis: "y", speed: 1.35 } },
      { id: "recover", position: [15, -2.5, 0], scale: [12, 1.2, 12], kind: "marshmallow" },
      { id: "goal", position: [34.0, 7.8, 0], scale: [8, 1.6, 8], kind: "marshmallow" },
    ],
    collectibles: [
      { id: "c1", position: [5.0, 5.2, -2.4] },
      { id: "c2", position: [15.6, 7.0, -2.0] },
      { id: "c3", position: [26.2, 8.8, -0.4] },
      { id: "c4", position: [34.0, 10.1, 0] },
      { id: "sp1", position: [10.2, 5.2, 2.4], kind: "sprinkle" },
      { id: "b1", position: [21.8, 7.8, 3.2], countsTowardGoal: false },
    ],
    hazards: [
      { id: "h1", kind: "hotCocoa", position: [12.0, 2.3, 0.0], size: [10, 2, 10] },
      { id: "h2", kind: "hotCocoa", position: [24.0, 4.6, 0.0], size: [8, 2, 8] },
    ],
    checkpoint: { position: [21.0, 6.7, 1.8] },
    portal: { position: [34.0, 10.0, 0] },
    goal: { type: "collect", count: 4, timeParSec: 40 },
  },
  {
    id: "l6",
    name: "Rotary Rings",
    spawn: [0, 4, 0],
    islands: [
      { id: "start", position: [0, 2, 0], scale: [8, 1.6, 8], kind: "marshmallow" },
      { id: "r1", position: [5.2, 3.1, -1.8], scale: [2.0, 0.9, 2.0], kind: "candy", rotating: { axis: "y", speed: 1.6 } },
      { id: "r2", position: [10.6, 4.2, 1.8], scale: [2.0, 0.9, 2.0], kind: "candy", rotating: { axis: "y", speed: -1.9 } },
      { id: "r3", position: [16.2, 5.3, -1.6], scale: [2.0, 0.9, 2.0], kind: "gelatin", bounce: 1.15, rotating: { axis: "y", speed: 1.8 } },
      { id: "r4", position: [22.0, 6.4, 1.6], scale: [2.0, 0.9, 2.0], kind: "candy", rotating: { axis: "y", speed: -2.1 } },
      { id: "r5", position: [28.0, 7.2, 0.0], scale: [2.4, 1.0, 2.4], kind: "marshmallow" },
      { id: "recover", position: [16, -2.5, 0], scale: [12, 1.2, 12], kind: "marshmallow" },
      { id: "goal", position: [36.0, 8.2, 0], scale: [8, 1.6, 8], kind: "marshmallow" },
    ],
    collectibles: [
      { id: "c1", position: [10.6, 6.2, 1.8] },
      { id: "c2", position: [16.2, 7.1, -1.6] },
      { id: "c3", position: [22.0, 8.2, 1.6] },
      { id: "c4", position: [36.0, 10.4, 0] },
      { id: "sp1", position: [12.0, 4.4, 4.2], kind: "sprinkle" },
      { id: "b1", position: [22.8, 8.8, -2.9], countsTowardGoal: false },
    ],
    hazards: [
      { id: "h1", kind: "sprinkles", position: [18.0, 3.0, 4.5], size: [7, 2, 7] },
    ],
    checkpoint: { position: [22.0, 7.0, 1.6] },
    portal: { position: [36.0, 10.2, 0] },
    goal: { type: "collect", count: 4, timeParSec: 44 },
  },
  {
    id: "l7",
    name: "Marshmallow Mirage",
    spawn: [0, 4, 0],
    islands: [
      { id: "start", position: [0, 2, 0], scale: [8, 1.6, 8], kind: "marshmallow" },
      { id: "m1", position: [5.5, 3.2, -2.0], scale: [1.9, 0.9, 1.9], kind: "marshmallow", moving: { axis: "y", amplitude: 0.85, speed: 1.35 } },
      { id: "m2", position: [11.0, 4.6, 1.8], scale: [1.9, 0.9, 1.9], kind: "candy", moving: { axis: "x", amplitude: 1.5, speed: 1.15 } },
      { id: "m3", position: [16.8, 6.0, -1.6], scale: [1.9, 0.9, 1.9], kind: "gelatin", bounce: 1.25, moving: { axis: "y", amplitude: 0.8, speed: 1.25 } },
      { id: "m4", position: [22.4, 7.0, 1.4], scale: [1.9, 0.9, 1.9], kind: "candy", rotating: { axis: "y", speed: 1.35 } },
      { id: "m5", position: [28.4, 7.8, -0.2], scale: [2.2, 1.0, 2.2], kind: "marshmallow" },
      { id: "recover", position: [16, -2.5, 0], scale: [12, 1.2, 12], kind: "marshmallow" },
      { id: "goal", position: [38.0, 8.6, 0], scale: [8, 1.6, 8], kind: "marshmallow" },
    ],
    collectibles: [
      { id: "c1", position: [5.5, 5.6, -2.0] },
      { id: "c2", position: [11.0, 6.6, 1.8] },
      { id: "c3", position: [22.4, 9.0, 1.4] },
      { id: "c4", position: [28.4, 9.6, -0.2] },
      { id: "c5", position: [38.0, 10.8, 0] },
      { id: "sp1", position: [16.8, 4.8, -4.1], kind: "sprinkle" },
      { id: "b1", position: [28.9, 10.2, 2.6], countsTowardGoal: false },
    ],
    hazards: [
      { id: "h1", kind: "hotCocoa", position: [14.0, 2.3, 0.0], size: [10, 2, 10] },
      { id: "h2", kind: "sprinkles", position: [26.0, 6.0, 4.0], size: [6, 2, 6] },
    ],
    checkpoint: { position: [22.4, 7.8, 1.4] },
    portal: { position: [38.0, 10.4, 0] },
    goal: { type: "collect", count: 5, timeParSec: 55 },
  },
  {
    id: "l8",
    name: "Candy Canyon",
    spawn: [0, 4, 0],
    islands: [
      { id: "start", position: [0, 2, 0], scale: [9, 1.6, 9], kind: "marshmallow" },
      { id: "c1", position: [6.2, 3.3, -2.4], scale: [1.8, 0.9, 1.8], kind: "candy" },
      { id: "c2", position: [12.8, 4.8, 2.0], scale: [1.8, 0.9, 1.8], kind: "candy", moving: { axis: "z", amplitude: 1.6, speed: 1.1 } },
      { id: "c3", position: [19.8, 6.1, -2.0], scale: [1.8, 0.9, 1.8], kind: "gelatin", bounce: 1.25 },
      { id: "c4", position: [26.8, 7.2, 1.6], scale: [1.8, 0.9, 1.8], kind: "candy", moving: { axis: "x", amplitude: 1.7, speed: 1.2 } },
      { id: "c5", position: [34.0, 8.0, -0.6], scale: [2.0, 1.0, 2.0], kind: "marshmallow", rotating: { axis: "y", speed: 1.5 } },
      { id: "recover", position: [18, -2.5, 0], scale: [13, 1.2, 13], kind: "marshmallow" },
      { id: "goal", position: [44.0, 9.0, 0], scale: [9, 1.6, 9], kind: "marshmallow" },
    ],
    collectibles: [
      { id: "c1", position: [6.2, 5.4, -2.4] },
      { id: "c2", position: [12.8, 6.9, 2.0] },
      { id: "c3", position: [19.8, 8.2, -2.0] },
      { id: "c4", position: [34.0, 10.0, -0.6] },
      { id: "c5", position: [44.0, 11.3, 0] },
      { id: "sp1", position: [12.8, 5.2, -3.8], kind: "sprinkle" },
      { id: "b1", position: [26.8, 8.0, 3.2], countsTowardGoal: false },
    ],
    hazards: [
      { id: "h1", kind: "hotCocoa", position: [16.0, 2.3, 0.0], size: [12, 2, 12] },
      { id: "h2", kind: "hotCocoa", position: [30.0, 5.8, 0.0], size: [10, 2, 10] },
    ],
    checkpoint: { position: [26.8, 8.0, 1.6] },
    portal: { position: [44.0, 11.1, 0] },
    goal: { type: "collect", count: 5, timeParSec: 65 },
  },
  {
    id: "l9",
    name: "Skyline Switchbacks",
    spawn: [0, 4, 0],
    islands: [
      { id: "start", position: [0, 2, 0], scale: [9, 1.6, 9], kind: "marshmallow" },
      { id: "s1", position: [6.0, 3.3, -3.0], scale: [1.8, 0.9, 1.8], kind: "marshmallow" },
      { id: "s2", position: [12.2, 4.8, -1.0], scale: [1.8, 0.9, 1.8], kind: "candy", moving: { axis: "x", amplitude: 1.4, speed: 1.25 } },
      { id: "s3", position: [18.8, 6.0, 2.4], scale: [1.8, 0.9, 1.8], kind: "gelatin", bounce: 1.25 },
      { id: "s4", position: [25.6, 7.0, 0.2], scale: [1.8, 0.9, 1.8], kind: "candy", rotating: { axis: "y", speed: 1.85 } },
      { id: "s5", position: [32.6, 8.0, -2.6], scale: [1.8, 0.9, 1.8], kind: "marshmallow", moving: { axis: "z", amplitude: 1.9, speed: 1.15 } },
      { id: "s6", position: [39.6, 8.9, 1.8], scale: [2.0, 1.0, 2.0], kind: "candy" },
      { id: "recover", position: [22, -2.5, 0], scale: [13, 1.2, 13], kind: "marshmallow" },
      { id: "goal", position: [50.0, 10.0, 0], scale: [9, 1.6, 9], kind: "marshmallow" },
    ],
    collectibles: [
      { id: "c1", position: [6.0, 5.3, -3.0] },
      { id: "c2", position: [18.8, 8.2, 2.4] },
      { id: "c3", position: [25.6, 9.0, 0.2] },
      { id: "c4", position: [39.6, 10.9, 1.8] },
      { id: "c5", position: [50.0, 12.4, 0] },
      { id: "c6", position: [32.6, 10.0, -2.6] },
      { id: "sp1", position: [12.2, 4.2, -4.2], kind: "sprinkle" },
      { id: "b1", position: [39.9, 11.5, -1.2], countsTowardGoal: false },
    ],
    hazards: [
      { id: "h1", kind: "sprinkles", position: [14.0, 2.3, 4.0], size: [8, 2, 8] },
      { id: "h2", kind: "hotCocoa", position: [30.0, 6.0, 3.8], size: [7, 2, 7] },
    ],
    checkpoint: { position: [32.6, 8.8, -2.6] },
    portal: { position: [50.0, 12.2, 0] },
    goal: { type: "collect", count: 6, timeParSec: 75 },
  },
  {
    id: "l10",
    name: "Final Fondant",
    spawn: [0, 4, 0],
    islands: [
      { id: "start", position: [0, 2, 0], scale: [10, 1.6, 10], kind: "marshmallow" },
      { id: "f1", position: [6.8, 3.5, -3.2], scale: [1.7, 0.85, 1.7], kind: "candy", moving: { axis: "y", amplitude: 0.9, speed: 1.4 } },
      { id: "f2", position: [14.0, 5.1, 2.8], scale: [1.7, 0.85, 1.7], kind: "candy", moving: { axis: "x", amplitude: 1.9, speed: 1.3 } },
      { id: "f3", position: [21.6, 6.6, -2.6], scale: [1.7, 0.85, 1.7], kind: "gelatin", bounce: 1.3, moving: { axis: "z", amplitude: 2.0, speed: 1.2 } },
      { id: "f4", position: [29.6, 7.8, 2.2], scale: [1.7, 0.85, 1.7], kind: "candy", rotating: { axis: "y", speed: 2.2 } },
      { id: "f5", position: [37.6, 8.8, -2.0], scale: [1.7, 0.85, 1.7], kind: "marshmallow", moving: { axis: "x", amplitude: 2.2, speed: 1.25 } },
      { id: "f6", position: [46.0, 9.8, 1.6], scale: [2.0, 1.0, 2.0], kind: "candy" },
      { id: "f7", position: [54.0, 10.6, -0.8], scale: [2.2, 1.0, 2.2], kind: "marshmallow", rotating: { axis: "y", speed: 1.6 } },
      { id: "recover", position: [26, -2.5, 0], scale: [14, 1.2, 14], kind: "marshmallow" },
      { id: "goal", position: [66.0, 11.6, 0], scale: [10, 1.6, 10], kind: "marshmallow" },
    ],
    collectibles: [
      { id: "c1", position: [6.8, 5.8, -3.2] },
      { id: "c2", position: [14.0, 7.3, 2.8] },
      { id: "c3", position: [21.6, 8.7, -2.6] },
      { id: "c4", position: [29.6, 9.9, 2.2] },
      { id: "c5", position: [37.6, 10.9, -2.0] },
      { id: "c6", position: [54.0, 12.6, -0.8] },
      { id: "c7", position: [66.0, 13.9, 0] },
      { id: "sp1", position: [46.0, 10.5, 3.2], kind: "sprinkle" },
      { id: "b1", position: [54.6, 13.4, 2.6], countsTowardGoal: false },
    ],
    hazards: [
      { id: "h1", kind: "hotCocoa", position: [16.0, 2.3, 0.0], size: [14, 2, 14] },
      { id: "h2", kind: "sprinkles", position: [34.0, 7.0, 4.8], size: [7, 2, 7] },
      { id: "h3", kind: "hotCocoa", position: [50.0, 8.0, 3.8], size: [7, 2, 7] },
    ],
    checkpoint: { position: [46.0, 10.6, 1.6] },
    portal: { position: [66.0, 13.7, 0] },
    goal: { type: "collect", count: 7, timeParSec: 95 },
  },
];

export const LEVELS: LevelDef[] = BASE_LEVELS.map(expandLevel3x);

export function getLevelById(levelId: string): LevelDef {
  const level = LEVELS.find((l) => l.id === levelId);
  if (!level) throw new Error(`Unknown level id: ${levelId}`);
  return level;
}

export function getNextLevelId(currentLevelId: string): string {
  const idx = LEVELS.findIndex((l) => l.id === currentLevelId);
  if (idx === -1) return LEVELS[0]!.id;
  return LEVELS[(idx + 1) % LEVELS.length]!.id;
}

export function getRequiredCount(level: LevelDef): number {
  if (level.goal.type === "collect") return level.goal.count;
  return 0;
}
