import { CONFIG } from "./config.js";

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a simple, logical visual sequence using the 4 reactor tile types.
 * Returns { ruleName, sequence, missingIndex, answer }.
 */
export function generatePattern(level = 1) {
  const nodeCount = CONFIG.colors.nodes.length;
  const pool = shuffle(Array.from({ length: nodeCount }, (_, i) => i));

  // Build available pattern templates based on level
  const templates = [
    {
      ruleName: "AB ALTERNATING",
      build: () => {
        const [a, b] = pool;
        return [a, b, a, b, a];
      },
    },
    {
      ruleName: "ABC CYCLE",
      build: () => {
        const [a, b, c] = pool;
        return [a, b, c, a, b, c];
      },
    },
    {
      ruleName: "AAB GROUP",
      build: () => {
        const [a, b] = pool;
        return [a, a, b, a, a, b];
      },
    },
  ];

  if (level >= 2) {
    templates.push({
      ruleName: "ABCD CYCLE",
      build: () => {
        const [a, b, c, d] = pool;
        return [a, b, c, d, a, b];
      },
    });
  }

  const chosen = templates[Math.floor(Math.random() * templates.length)];
  const sequence = chosen.build();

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
