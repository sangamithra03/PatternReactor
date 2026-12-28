export const LEVELS = [
  {
    id: 1,
    name: "Core Calibration",
    description: "Simple two-step AB pattern with static reactor barriers.",
    goal: 3,
    hint: "LEVEL 1 • TWO-STEP PATTERN: FOLLOW A → B → A → B",
    templates: ["AB"],
    obstacles: [
      { id: "bar-top", type: "static", x: 184, y: 158, w: 32, h: 12 },
      { id: "bar-bot", type: "static", x: 504, y: 394, w: 32, h: 12 },
    ],
  },
  {
    id: 2,
    name: "Dual Sync",
    description: "Three-step patterns with moving reactor hazards and tighter accuracy.",
    goal: 4,
    hint: "LEVEL 2 • DUAL SYNC: TRACK A → B → C & WATCH MOVING HAZARDS",
    templates: ["ABC", "AAB"],
    obstacles: [
      { id: "hz-top", type: "moving", baseX: 344, y: 128, w: 34, h: 10, range: 130, speed: 1.6, phase: 0 },
      { id: "hz-bot", type: "moving", baseX: 344, y: 446, w: 34, h: 10, range: 130, speed: 1.6, phase: Math.PI },
    ],
  },
  {
    id: 3,
    name: "Tri-Core Matrix",
    description: "Three-step patterns across shapes and colors with static barriers.",
    goal: 4,
    hint: "LEVEL 3 • MATCH THE 3-STEP SHAPE & COLOR CYCLE",
    templates: ["ABC", "AAB", "ABCD"],
    obstacles: [
      { id: "l3-tl", type: "static", x: 184, y: 148, w: 28, h: 12 },
      { id: "l3-tr", type: "static", x: 508, y: 148, w: 28, h: 12 },
      { id: "l3-bl", type: "static", x: 184, y: 416, w: 28, h: 12 },
      { id: "l3-br", type: "static", x: 508, y: 416, w: 28, h: 12 },
    ],
  },
  {
    id: 4,
    name: "Flux Drift",
    description: "Mixed pattern sequences with multiple moving hazards.",
    goal: 5,
    hint: "LEVEL 4 • MIXED SEQUENCES: OBSERVE CAREFULLY BEFORE SELECTING",
    templates: ["AB", "ABC", "AAB", "ABCD"],
    obstacles: [
      { id: "l4-top", type: "moving", baseX: 344, y: 126, w: 36, h: 10, range: 138, speed: 2.1, phase: 0 },
      { id: "l4-bot1", type: "moving", baseX: 344, y: 446, w: 32, h: 10, range: 142, speed: 2.2, phase: Math.PI },
      { id: "l4-bot2", type: "moving", baseX: 344, y: 462, w: 24, h: 8, range: 118, speed: 2.8, phase: Math.PI / 2 },
    ],
  },
  {
    id: 5,
    name: "Surge Protocol",
    description: "Combined pattern types with a gentle time limit and reactor pressure.",
    goal: 5,
    timeLimit: 15,
    hint: "LEVEL 5 • SURGE PROTOCOL: SOLVE BEFORE THE TIMER EXPIRES",
    templates: ["ABC", "AAB", "ABCD"],
    obstacles: [
      { id: "l5-tl", type: "static", x: 182, y: 148, w: 28, h: 12 },
      { id: "l5-br", type: "static", x: 510, y: 416, w: 28, h: 12 },
      { id: "l5-top", type: "moving", baseX: 344, y: 126, w: 38, h: 10, range: 142, speed: 2.3, phase: 0 },
      { id: "l5-bot", type: "moving", baseX: 344, y: 448, w: 38, h: 10, range: 142, speed: 2.3, phase: Math.PI },
    ],
  },
  {
    id: 6,
    name: "Core Ascendancy",
    description: "Final reactor stability challenge with all pattern sequences and choreographed hazards.",
    goal: 6,
    timeLimit: 12,
    hint: "FINAL LEVEL • STABILIZE THE CORE TO WIN",
    templates: ["AB", "ABC", "AAB", "ABCD"],
    obstacles: [
      { id: "l6-top1", type: "moving", baseX: 344, y: 124, w: 36, h: 10, range: 145, speed: 2.5, phase: 0 },
      { id: "l6-top2", type: "moving", baseX: 344, y: 138, w: 22, h: 8, range: 115, speed: 3.1, phase: Math.PI },
      { id: "l6-bot1", type: "moving", baseX: 344, y: 446, w: 36, h: 10, range: 145, speed: 2.5, phase: Math.PI / 2 },
      { id: "l6-bot2", type: "moving", baseX: 344, y: 460, w: 22, h: 8, range: 115, speed: 3.1, phase: -Math.PI / 2 },
    ],
  },
];

export function getLevelConfig(levelNumber) {
  return LEVELS[Math.min(levelNumber - 1, LEVELS.length - 1)];
}
