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
];

export function getLevelConfig(levelNumber) {
  return LEVELS[Math.min(levelNumber - 1, LEVELS.length - 1)];
}
