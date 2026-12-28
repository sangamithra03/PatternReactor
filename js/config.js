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
    background: "#060a12",
    gridLine: "rgba(56, 189, 248, 0.08)",
    ring: "rgba(56, 189, 248, 0.22)",
    nodes: [
      { id: "cyan", base: "#0c4a6e", active: "#38bdf8", label: "Q" },
      { id: "emerald", base: "#064e3b", active: "#34d399", label: "W" },
      { id: "amber", base: "#78350f", active: "#fbbf24", label: "A" },
      { id: "rose", base: "#881337", active: "#fb7185", label: "S" },
    ],
  },
};
