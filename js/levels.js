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
];

export function getLevelConfig(levelNumber) {
  return LEVELS[Math.min(levelNumber - 1, LEVELS.length - 1)];
}
