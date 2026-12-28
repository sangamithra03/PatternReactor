import { CONFIG } from "./config.js";
import { getLevelConfig } from "./levels.js";

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const TEMPLATE_BUILDERS = {
  AB: {
    ruleName: "AB ALTERNATING",
    build: (pool) => {
      const [a, b] = pool;
      return [a, b, a, b, a];
    },
  },
  ABC: {
    ruleName: "ABC CYCLE",
    build: (pool) => {
      const [a, b, c] = pool;
      return [a, b, c, a, b, c];
    },
  },
  AAB: {
    ruleName: "AAB GROUP",
    build: (pool) => {
      const [a, b] = pool;
      return [a, a, b, a, a, b];
    },
  },
  ABCD: {
    ruleName: "ABCD CYCLE",
    build: (pool) => {
      const [a, b, c, d] = pool;
      return [a, b, c, d, a, b];
    },
  },
};

/**
 * Generates a simple, logical visual sequence using the 4 reactor tile types.
 * Returns { ruleName, sequence, missingIndex, answer }.
 */
export function generatePattern(level = 1) {
  const nodeCount = CONFIG.colors.nodes.length;
  const pool = shuffle(Array.from({ length: nodeCount }, (_, i) => i));
  const levelCfg = getLevelConfig(level);

  const allowedKeys = levelCfg?.templates?.length ? levelCfg.templates : ["AB"];
  const key = allowedKeys[Math.floor(Math.random() * allowedKeys.length)];
  const chosen = TEMPLATE_BUILDERS[key] || TEMPLATE_BUILDERS.AB;
  const sequence = chosen.build(pool);

  // Keep the missing element clear and unambiguous at the end on early levels,
  // or occasionally one step before the end on higher levels.
  const missingIndex =
    level >= 3 && Math.random() < 0.35 ? sequence.length - 2 : sequence.length - 1;

  return {
    ruleName: chosen.ruleName,
    sequence,
    missingIndex,
    answer: sequence[missingIndex],
  };
}
