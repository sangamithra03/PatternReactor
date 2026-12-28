export const CONFIG = {
  canvas: {
    logicalWidth: 720,
    logicalHeight: 540,
  },
  grid: {
    rows: 2,
    cols: 2,
    nodeSize: 132,
    gap: 28,
    cornerRadius: 18,
  },
  colors: {
    background: "#050911",
    coreGlow: "rgba(56, 189, 248, 0.16)",
    coreGlowActive: "rgba(52, 211, 153, 0.18)",
    gridLine: "rgba(56, 189, 248, 0.06)",
    conduit: "rgba(56, 189, 248, 0.18)",
    ring: "rgba(56, 189, 248, 0.24)",
    ringSecondary: "rgba(52, 211, 153, 0.18)",
    bracket: "rgba(125, 211, 252, 0.45)",
    particle: "rgba(125, 211, 252, 0.35)",
    padBackground: "rgba(7, 13, 26, 0.72)",
    nodes: [
      { id: "cyan", base: "#0c4a6e", active: "#38bdf8", label: "Q" },
      { id: "emerald", base: "#064e3b", active: "#34d399", label: "W" },
      { id: "amber", base: "#78350f", active: "#fbbf24", label: "A" },
      { id: "rose", base: "#881337", active: "#fb7185", label: "S" },
    ],
  },
};
