import type { LevelDef } from "@/game/state/types";

const v = (n: number) => n;

export const LEVELS: LevelDef[] = [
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
