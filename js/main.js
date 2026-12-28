import { CONFIG } from "./config.js";
import { generatePattern } from "./patternGenerator.js";
import { getLevelConfig, LEVELS } from "./levels.js";
import { playCorrect, playWrong, playHazard, playLevelUp, playVictory, sound } from "./audio.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const ui = {
  score: document.getElementById("scoreValue"),
  bestScore: document.getElementById("bestScoreValue"),
  level: document.getElementById("levelValue"),
  stability: document.getElementById("stabilityValue"),
  timer: document.getElementById("timerValue"),
  state: document.getElementById("stateValue"),
  statusDot: document.getElementById("statusDot"),
  startBtn: document.getElementById("startBtn"),
  pauseBtn: document.getElementById("pauseBtn"),
  muteBtn: document.getElementById("muteBtn"),
  resetBtn: document.getElementById("resetBtn"),
  menuBtn: document.getElementById("menuBtn"),
  gameControls: document.getElementById("gameControls"),
  menuOverlay: document.getElementById("menuOverlay"),
  playBtn: document.getElementById("playBtn"),
  levelsBtn: document.getElementById("levelsBtn"),
  levelGrid: document.getElementById("levelGrid"),
  instructionsBtn: document.getElementById("instructionsBtn"),
  aboutBtn: document.getElementById("aboutBtn"),
  backBtns: document.querySelectorAll("[data-back='menu']"),
  views: {
    menu: document.getElementById("mainMenuView"),
    levels: document.getElementById("levelSelectView"),
    instructions: document.getElementById("instructionsView"),
    about: document.getElementById("aboutView"),
    victory: document.getElementById("victoryView"),
    gameOver: document.getElementById("gameOverView"),
  },
  victoryScore: document.getElementById("victoryScore"),
  victoryStatus: document.getElementById("victoryStatus"),
  victoryReplayBtn: document.getElementById("victoryReplayBtn"),
  gameOverScore: document.getElementById("gameOverScore"),
  gameOverStatus: document.getElementById("gameOverStatus"),
  retryBtn: document.getElementById("retryBtn"),
};

const STORAGE_KEY = "patternReactor.progress";

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { unlockedLevel: 1, completedLevels: [] };
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Math.max(1, Math.min(LEVELS.length, Number(parsed.unlockedLevel) || 1)),
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
    };
  } catch {
    return { unlockedLevel: 1, completedLevels: [] };
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        unlockedLevel: state.unlockedLevel,
        completedLevels: state.completedLevels,
      })
    );
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
}

const initialProgress = loadProgress();
let initialBest = 0;
try {
  initialBest = Number(localStorage.getItem("patternReactor.bestScore")) || 0;
} catch {
  initialBest = 0;
}

const state = {
  mode: "READY", // READY | ACTIVE | OVERLOAD | VICTORY
  score: 0,
  bestScore: initialBest,
  streak: 0,
  level: 1,
  levelProgress: 0,
  unlockedLevel: initialProgress.unlockedLevel,
  completedLevels: initialProgress.completedLevels,
  stability: 100,
  time: 0,
  lastTimestamp: 0,
  nodes: [],
  particles: [],
  puzzle: null,
  hoveredIndex: -1,
  selectedIndex: -1,
  feedback: null, // { type: "correct" | "wrong", text: string, timer: number }
  nextPuzzleTimer: 0,
  puzzleTimer: 0,
  hazardCooldown: 0,
  paused: false,
  ripples: [],
};

function createParticles() {
  const { logicalWidth, logicalHeight } = CONFIG.canvas;
  state.particles = Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 24) * Math.PI * 2 + Math.random() * 0.4;
    const radius = 215 + Math.random() * 115;
    return {
      angle,
      radius,
      speed: (0.08 + Math.random() * 0.14) * (i % 2 === 0 ? 1 : -1),
      size: 1.2 + Math.random() * 2,
      alpha: 0.2 + Math.random() * 0.35,
      cx: logicalWidth / 2,
      cy: logicalHeight / 2,
    };
  });
}

function setupCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const { logicalWidth, logicalHeight } = CONFIG.canvas;
  canvas.width = logicalWidth * dpr;
  canvas.height = logicalHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function buildNodes() {
  const { rows, cols, nodeSize, gap, offsetY = 0 } = CONFIG.grid;
  const { logicalWidth, logicalHeight } = CONFIG.canvas;

  const totalWidth = cols * nodeSize + (cols - 1) * gap;
  const totalHeight = rows * nodeSize + (rows - 1) * gap;
  const startX = (logicalWidth - totalWidth) / 2;
  const startY = (logicalHeight - totalHeight) / 2 + offsetY;

  state.nodes = CONFIG.colors.nodes.map((nodeCfg, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    return {
      ...nodeCfg,
      x: startX + col * (nodeSize + gap),
      y: startY + row * (nodeSize + gap),
      size: nodeSize,
      glow: 0,
    };
  });
}

function drawConduits(cx, cy, logicalWidth, logicalHeight) {
  ctx.save();
  ctx.strokeStyle = CONFIG.colors.conduit;
  ctx.lineWidth = 1.5;

  // Four clean horizontal/vertical power conduits leading into the outer ring
  const ringR = 224;
  ctx.beginPath();
  // Top & Bottom
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, cy - ringR);
  ctx.moveTo(cx, cy + ringR);
  ctx.lineTo(cx, logicalHeight);
  // Left & Right
  ctx.moveTo(0, cy);
  ctx.lineTo(cx - ringR, cy);
  ctx.moveTo(cx + ringR, cy);
  ctx.lineTo(logicalWidth, cy);
  ctx.stroke();

  // Small terminal nodes where conduits meet the ring
  ctx.fillStyle = "rgba(56, 189, 248, 0.6)";
  const points = [
    [cx, cy - ringR],
    [cx, cy + ringR],
    [cx - ringR, cy],
    [cx + ringR, cy],
  ];
  for (const [px, py] of points) {
    ctx.beginPath();
    ctx.arc(px, py, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCornerBrackets(w, h) {
  const pad = 20;
  const len = 26;
  ctx.save();
  ctx.strokeStyle = CONFIG.colors.bracket;
  ctx.lineWidth = 2;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(pad, pad + len);
  ctx.lineTo(pad, pad);
  ctx.lineTo(pad + len, pad);
  // Top-right
  ctx.moveTo(w - pad - len, pad);
  ctx.lineTo(w - pad, pad);
  ctx.lineTo(w - pad, pad + len);
  // Bottom-left
  ctx.moveTo(pad, h - pad - len);
  ctx.lineTo(pad, h - pad);
  ctx.lineTo(pad + len, h - pad);
  // Bottom-right
  ctx.moveTo(w - pad - len, h - pad);
  ctx.lineTo(w - pad, h - pad);
  ctx.lineTo(w - pad, h - pad - len);
  ctx.stroke();
  ctx.restore();
}

function drawContainmentRings(cx, cy) {
  const isActive = state.mode === "ACTIVE";
  const pulse = isActive ? Math.sin(state.time * 2.5) * 4 : 0;

  // Outer dashed ring (slow rotation)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.time * (isActive ? 0.14 : 0.04));
  ctx.strokeStyle = CONFIG.colors.ring;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, 224 + pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Inner counter-rotating tick ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-state.time * (isActive ? 0.1 : 0.03));
  ctx.strokeStyle = isActive ? CONFIG.colors.ringSecondary : CONFIG.colors.ring;
  ctx.lineWidth = 2;
  const innerR = 200;
  const ticks = 36;
  ctx.beginPath();
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2;
    const tickLen = i % 3 === 0 ? 10 : 5;
    ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    ctx.lineTo(Math.cos(a) * (innerR + tickLen), Math.sin(a) * (innerR + tickLen));
  }
  ctx.stroke();
  ctx.restore();
}

function drawParticles() {
  ctx.save();
  for (const p of state.particles) {
    const x = p.cx + Math.cos(p.angle) * p.radius;
    const y = p.cy + Math.sin(p.angle) * p.radius;
    ctx.fillStyle = `rgba(125, 211, 252, ${p.alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBackground() {
  const { logicalWidth, logicalHeight } = CONFIG.canvas;
  const cx = logicalWidth / 2;
  const cy = logicalHeight / 2;

  // Base deep space navy
  ctx.fillStyle = CONFIG.colors.background;
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);

  // Soft radial core glow behind the puzzle area
  const glowColor =
    state.mode === "ACTIVE" ? CONFIG.colors.coreGlowActive : CONFIG.colors.coreGlow;
  const radial = ctx.createRadialGradient(cx, cy, 40, cx, cy, 340);
  radial.addColorStop(0, glowColor);
  radial.addColorStop(0.55, "rgba(15, 23, 42, 0.35)");
  radial.addColorStop(1, "rgba(5, 9, 17, 0)");
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);

  // Subtle blueprint grid
  ctx.strokeStyle = CONFIG.colors.gridLine;
  ctx.lineWidth = 1;
  const step = 36;
  ctx.beginPath();
  for (let x = step; x < logicalWidth; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, logicalHeight);
  }
  for (let y = step; y < logicalHeight; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(logicalWidth, y);
  }
  ctx.stroke();

  // Reactor chamber details kept outside the puzzle grid
  drawConduits(cx, cy, logicalWidth, logicalHeight);
  drawContainmentRings(cx, cy);
  drawParticles();
  drawCornerBrackets(logicalWidth, logicalHeight);

  // Clean recessed dark pad behind the 2x2 puzzle nodes for high clarity
  const padSize =
    CONFIG.grid.cols * CONFIG.grid.nodeSize +
    CONFIG.grid.gap +
    CONFIG.layout.padPadding * 2;
  const padCenterY = cy + (CONFIG.grid.offsetY || 0);
  ctx.save();
  drawRoundedRect(cx - padSize / 2, padCenterY - padSize / 2, padSize, padSize, 26);
  ctx.fillStyle = CONFIG.colors.padBackground;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
  ctx.stroke();
  ctx.restore();
}

function drawRoundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawNodeSymbol(cx, cy, symbol, color, glow, radius = 26) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = Math.max(2, radius * 0.115);
  ctx.strokeStyle = glow > 0.45 ? "#06101f" : color;
  ctx.fillStyle = glow > 0.45 ? "rgba(6, 16, 31, 0.25)" : `${color}28`;

  ctx.beginPath();
  if (symbol === "diamond") {
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.5, radius * 0.21), 0, Math.PI * 2);
    ctx.fillStyle = glow > 0.45 ? "#06101f" : color;
    ctx.fill();
  } else if (symbol === "hexagon") {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2);
    ctx.stroke();
  } else if (symbol === "triangle") {
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * 0.96, radius * 0.78);
    ctx.lineTo(-radius * 0.96, radius * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (symbol === "star") {
    const inner = radius * 0.38;
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? radius : inner;
      const a = (Math.PI / 4) * i - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawNodes() {
  const r = CONFIG.grid.cornerRadius;

  state.nodes.forEach((node, idx) => {
    const isHovered = state.mode === "ACTIVE" && state.hoveredIndex === idx;
    const isSelected = state.selectedIndex === idx;
    const ncx = node.x + node.size / 2;
    const ncy = node.y + node.size / 2;
    const lift = isSelected ? -2 : isHovered ? -1 : 0;

    ctx.save();
    if (node.glow > 0.01 || isHovered || isSelected) {
      ctx.shadowColor = node.active;
      ctx.shadowBlur = isSelected ? 30 : Math.max(24 * node.glow, isHovered ? 18 : 0);
    }

    // Outer tile body
    drawRoundedRect(node.x, node.y + lift, node.size, node.size, r);
    ctx.fillStyle = isSelected || node.glow > 0.45 ? node.active : node.base;
    ctx.fill();

    ctx.lineWidth = isSelected ? 3 : isHovered ? 2.5 : 2;
    ctx.strokeStyle = isSelected ? "#ffffff" : node.active;
    ctx.stroke();

    // Inner energy bezel for a structured reactor-tile look
    const inset = 10;
    drawRoundedRect(
      node.x + inset,
      node.y + lift + inset,
      node.size - inset * 2,
      node.size - inset * 2,
      r - 6
    );
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${isHovered || isSelected ? 0.42 : 0.12 + node.glow * 0.25})`;
    ctx.stroke();
    ctx.restore();

    // Geometric pattern symbol in the center
    const visualGlow = isSelected ? 1 : node.glow;
    drawNodeSymbol(ncx, ncy - 4 + lift, node.symbol, node.active, visualGlow);

    // Compact key badge in the bottom-right corner
    ctx.fillStyle = visualGlow > 0.45 ? "rgba(6, 16, 31, 0.85)" : "rgba(226, 232, 240, 0.8)";
    ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(node.label, node.x + node.size - 16, node.y + lift + node.size - 13);
  });
}

function drawStatusStrip() {
  const { logicalWidth } = CONFIG.canvas;
  const cx = logicalWidth / 2;
  const y = CONFIG.layout.statusBarY;
  const isActive = state.mode === "ACTIVE";

  // Top translucent pill container
  ctx.save();
  drawRoundedRect(cx - 150, y - 16, 300, 32, 16);
  ctx.fillStyle = "rgba(7, 13, 26, 0.78)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = isActive ? "rgba(52, 211, 153, 0.4)" : "rgba(56, 189, 248, 0.25)";
  ctx.stroke();

  // Status text
  const levelCfg = getLevelConfig(state.level);
  const timerLabel =
    isActive && levelCfg?.timeLimit
      ? ` • ${Math.max(0, Math.ceil(state.puzzleTimer))}s`
      : "";
  ctx.fillStyle = isActive ? "#34d399" : "#38bdf8";
  ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    isActive ? `LVL ${state.level}${timerLabel}` : "CORE STANDBY",
    cx - 34,
    y
  );

  // Placeholder pattern progress pips (for future sequence length)
  const totalPips = Math.max(3, state.level + 2);
  const pipStartX = cx + 68;
  const pipGap = 13;
  for (let i = 0; i < Math.min(totalPips, 6); i++) {
    ctx.beginPath();
    ctx.arc(pipStartX + i * pipGap, y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = isActive && i === 0 ? "#34d399" : "rgba(148, 163, 184, 0.3)";
    ctx.fill();
  }
  ctx.restore();
}

function getStabilityColor(stability) {
  if (stability <= 30) return "#fb7185";
  if (stability <= 60) return "#fbbf24";
  return "#38bdf8";
}

function drawSideGauges() {
  const { logicalWidth, logicalHeight } = CONFIG.canvas;
  const { gaugeOffsetX, gaugeWidth, gaugeHeight } = CONFIG.layout;
  const cx = logicalWidth / 2;
  const cy = logicalHeight / 2 + (CONFIG.grid.offsetY || 0);
  const isActive = state.mode === "ACTIVE";
  const stabilityRatio = Math.max(0, Math.min(1, state.stability / 100));
  const syncLevel = isActive ? 0.65 + 0.1 * Math.sin(state.time * 2.2) : 0.22;

  const drawGauge = (x, label, color, ratio, readout = null) => {
    const topY = cy - gaugeHeight / 2;
    ctx.save();
    // Track
    drawRoundedRect(x - gaugeWidth / 2, topY, gaugeWidth, gaugeHeight, 7);
    ctx.fillStyle = "rgba(7, 13, 26, 0.78)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ctx.stroke();

    // Fill bar
    if (ratio > 0) {
      const fillH = Math.max(10, (gaugeHeight - 6) * ratio);
      drawRoundedRect(
        x - gaugeWidth / 2 + 3,
        topY + gaugeHeight - 3 - fillH,
        gaugeWidth - 6,
        fillH,
        4
      );
      ctx.fillStyle = color;
      ctx.fill();
    }

    // Label below gauge
    ctx.fillStyle = "rgba(148, 163, 184, 0.8)";
    ctx.font = "700 9px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x, topY + gaugeHeight + 16);

    if (readout) {
      ctx.fillStyle = color;
      ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(readout, x, topY - 10);
    }
    ctx.restore();
  };

  const stabColor = getStabilityColor(state.stability);
  drawGauge(cx - gaugeOffsetX, "CORE", stabColor, stabilityRatio, `${Math.round(state.stability)}%`);
  drawGauge(cx + gaugeOffsetX, "SYNC", isActive ? "#34d399" : "rgba(52, 211, 153, 0.45)", syncLevel);
}

function drawSequenceStrip() {
  if (!state.puzzle) return;
  const { logicalWidth } = CONFIG.canvas;
  const cx = logicalWidth / 2;
  const y = 88;
  const slotSize = 40;
  const gap = 10;
  const count = state.puzzle.sequence.length;
  const totalW = count * slotSize + (count - 1) * gap;
  const startX = cx - totalW / 2;

  ctx.save();
  // Backing pill
  drawRoundedRect(startX - 14, y - slotSize / 2 - 8, totalW + 28, slotSize + 16, 14);
  ctx.fillStyle = "rgba(7, 13, 26, 0.82)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
  ctx.stroke();

  state.puzzle.sequence.forEach((nodeIdx, i) => {
    const x = startX + i * (slotSize + gap);
    const sy = y - slotSize / 2;
    const isMissing = i === state.puzzle.missingIndex;

    drawRoundedRect(x, sy, slotSize, slotSize, 9);
    if (isMissing) {
      if (state.feedback && state.selectedIndex >= 0) {
        const picked = CONFIG.colors.nodes[state.selectedIndex];
        const ok = state.feedback.type === "correct";
        ctx.fillStyle = picked.base;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = ok ? "#34d399" : "#fb7185";
        ctx.stroke();
        drawNodeSymbol(x + slotSize / 2, y, picked.symbol, picked.active, 0, 11);
      } else {
        const pulse = 0.55 + 0.35 * Math.sin(state.time * 4.5);
        ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = `rgba(125, 211, 252, ${pulse})`;
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "#e0f2fe";
        ctx.font = "800 20px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("?", x + slotSize / 2, y + 1);
      }
    } else {
      const nodeCfg = CONFIG.colors.nodes[nodeIdx];
      ctx.fillStyle = nodeCfg.base;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = nodeCfg.active;
      ctx.stroke();
      drawNodeSymbol(x + slotSize / 2, y, nodeCfg.symbol, nodeCfg.active, 0, 11);
    }
  });
  ctx.restore();
}

function getObstacleRect(obs, time = state.time) {
  const x =
    obs.type === "moving"
      ? obs.baseX + Math.sin(time * obs.speed + (obs.phase || 0)) * obs.range
      : obs.x;
  return { x, y: obs.y, w: obs.w, h: obs.h };
}

function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

function showResultScreen(type) {
  state.paused = false;
  ui.menuOverlay.classList.remove("is-hidden");
  ui.gameControls.hidden = true;
  if (type === "victory") {
    ui.victoryScore.textContent = String(state.score);
    ui.victoryStatus.textContent = `STABILIZED (${Math.round(state.stability)}%)`;
    showMenuView("victory");
  } else {
    ui.gameOverScore.textContent = String(state.score);
    ui.gameOverStatus.textContent = `OVERLOADED (LVL ${state.level})`;
    showMenuView("gameOver");
  }
  syncUI();
}

function spawnRipple(x, y, color, maxRadius = 110) {
  state.ripples.push({ x, y, radius: 18, maxRadius, color, alpha: 0.85 });
}

function drawRipples() {
  if (!state.ripples.length) return;
  ctx.save();
  for (const rp of state.ripples) {
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
    ctx.strokeStyle = rp.color;
    ctx.globalAlpha = Math.max(0, rp.alpha);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

function checkHazardHit(x, y) {
  if (state.mode !== "ACTIVE" || state.hazardCooldown > 0) return false;
  const levelCfg = getLevelConfig(state.level);
  if (!levelCfg?.obstacles?.length) return false;

  for (const obs of levelCfg.obstacles) {
    if (obs.type !== "moving") continue;
    const rect = getObstacleRect(obs);
    if (pointInRect(x, y, rect)) {
      state.hazardCooldown = 0.8;
      state.streak = 0;
      state.stability = Math.max(0, state.stability - 10);
      playHazard();
      spawnRipple(x, y, "#fbbf24", 75);
      if (state.stability <= 0) {
        state.mode = "OVERLOAD";
        showResultScreen("gameOver");
      } else {
        state.feedback = {
          type: "wrong",
          text: `⚠ HAZARD CONTACT • STABILITY -10% (${Math.round(state.stability)}% LEFT)`,
          timer: 0.7,
        };
        syncUI();
      }
      return true;
    }
  }
  return false;
}

function drawObstacles() {
  const levelCfg = getLevelConfig(state.level);
  if (!levelCfg?.obstacles?.length) return;

  ctx.save();
  for (const obs of levelCfg.obstacles) {
    const { x, y, w, h } = getObstacleRect(obs);

    drawRoundedRect(x, y, w, h, 5);
    ctx.fillStyle = obs.type === "moving" ? "rgba(251, 191, 36, 0.28)" : "rgba(251, 113, 133, 0.24)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = obs.type === "moving" ? "rgba(251, 191, 36, 0.85)" : "rgba(251, 113, 133, 0.72)";
    ctx.stroke();

    // Subtle hazard notch
    ctx.fillStyle = obs.type === "moving" ? "rgba(251, 191, 36, 0.85)" : "rgba(251, 113, 133, 0.65)";
    ctx.fillRect(x + 6, y + h / 2 - 1, w - 12, 2);
  }
  ctx.restore();
}

function drawStatusBanner() {
  const { logicalWidth } = CONFIG.canvas;
  const levelCfg = getLevelConfig(state.level);
  let text = "PRESS START REACTOR TO INITIALIZE";
  let color = "rgba(148, 163, 184, 0.85)";

  if (state.feedback) {
    text = state.feedback.text;
    color = state.feedback.type === "correct" ? "#34d399" : "#fb7185";
  } else if (state.mode === "ACTIVE" && state.puzzle) {
    const goal = levelCfg?.goal || 3;
    text = levelCfg?.hint
      ? `${levelCfg.hint} (${state.levelProgress}/${goal})`
      : `PATTERN: ${state.puzzle.ruleName} (${state.levelProgress}/${goal})`;
  }

  ctx.fillStyle = color;
  ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, logicalWidth / 2, CONFIG.layout.cueBarY);
}

function update(dt) {
  if (state.paused) return;
  state.time += dt;
  if (state.hazardCooldown > 0) state.hazardCooldown -= dt;

  // Animate glowing shockwave ripples
  for (let i = state.ripples.length - 1; i >= 0; i--) {
    const rp = state.ripples[i];
    rp.radius += (rp.maxRadius - rp.radius) * Math.min(1, dt * 7);
    rp.alpha -= dt * 1.9;
    if (rp.alpha <= 0.02) state.ripples.splice(i, 1);
  }

  // Drift ambient energy particles around the containment rings
  const speedScale = state.mode === "ACTIVE" ? 1.8 : 0.7;
  for (const p of state.particles) {
    p.angle += p.speed * speedScale * dt;
  }

  // Smooth feedback & next-puzzle timers
  if (state.feedback) {
    state.feedback.timer -= dt;
    if (state.feedback.timer <= 0) {
      state.feedback = null;
      if (state.nextPuzzleTimer <= 0) state.selectedIndex = -1;
    }
  }

  if (state.nextPuzzleTimer > 0) {
    state.nextPuzzleTimer -= dt;
    if (state.nextPuzzleTimer <= 0 && state.mode === "ACTIVE") {
      state.selectedIndex = -1;
      state.puzzle = generatePattern(state.level);
      const nextCfg = getLevelConfig(state.level);
      state.puzzleTimer = nextCfg?.timeLimit || 0;
    }
  } else if (state.mode === "ACTIVE" && state.puzzle) {
    const levelCfg = getLevelConfig(state.level);
    if (levelCfg?.timeLimit && state.puzzleTimer > 0) {
      const prevSec = Math.ceil(state.puzzleTimer);
      state.puzzleTimer -= dt;
      const nextSec = Math.ceil(state.puzzleTimer);
      if (nextSec !== prevSec) syncUI();
      if (state.puzzleTimer <= 0) {
        state.stability = Math.max(0, state.stability - 12);
        state.puzzleTimer = levelCfg.timeLimit;
        if (state.stability <= 0) {
          state.mode = "OVERLOAD";
          state.feedback = {
            type: "wrong",
            text: "✕ TIME OUT • CORE OVERLOAD — PRESS RESET",
            timer: 99,
          };
        } else {
          state.feedback = {
            type: "wrong",
            text: `⏱ TIME UP • STABILITY -12% (${Math.round(state.stability)}% LEFT)`,
            timer: 0.75,
          };
        }
        syncUI();
      }
    }
  }

  // Smooth ambient glow + hover/selection responsiveness
  state.nodes.forEach((node, idx) => {
    const isHovered = state.mode === "ACTIVE" && state.hoveredIndex === idx;
    const target =
      state.selectedIndex === idx
        ? 1
        : state.mode === "ACTIVE"
          ? isHovered
            ? 0.45
            : 0.18 + 0.1 * Math.sin(state.time * 2.5 + idx * 1.4)
          : 0;
    node.glow += (target - node.glow) * Math.min(1, dt * 10);
  });
}

function drawPauseOverlay() {
  if (!state.paused) return;
  const { logicalWidth, logicalHeight } = CONFIG.canvas;
  ctx.save();
  ctx.fillStyle = "rgba(5, 9, 17, 0.58)";
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);

  const cx = logicalWidth / 2;
  const cy = logicalHeight / 2;
  drawRoundedRect(cx - 120, cy - 42, 240, 84, 14);
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
  ctx.stroke();

  ctx.fillStyle = "#38bdf8";
  ctx.font = "800 22px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PAUSED", cx, cy - 8);

  ctx.fillStyle = "rgba(148, 163, 184, 0.9)";
  ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("PRESS P OR RESUME TO CONTINUE", cx, cy + 18);
  ctx.restore();
}

function render() {
  drawBackground();
  drawStatusStrip();
  drawSequenceStrip();
  drawSideGauges();
  drawObstacles();
  drawNodes();
  drawRipples();
  drawStatusBanner();
  drawPauseOverlay();
}

function gameLoop(timestamp) {
  const dt = state.lastTimestamp ? Math.min((timestamp - state.lastTimestamp) / 1000, 0.05) : 0;
  state.lastTimestamp = timestamp;

  update(dt);
  render();
  requestAnimationFrame(gameLoop);
}

function syncUI() {
  ui.score.textContent = String(state.score);
  if (ui.bestScore) ui.bestScore.textContent = String(state.bestScore);
  ui.level.textContent = String(state.level);
  ui.stability.textContent = `${Math.round(state.stability)}%`;
  ui.stability.style.color = getStabilityColor(state.stability);
  if (ui.timer) {
    const levelCfg = getLevelConfig(state.level);
    if (state.mode === "ACTIVE" && levelCfg?.timeLimit) {
      const secs = Math.max(0, Math.ceil(state.puzzleTimer));
      ui.timer.textContent = `${secs}s`;
      ui.timer.style.color = secs <= 4 ? "#fb7185" : secs <= 7 ? "#fbbf24" : "#38bdf8";
    } else {
      ui.timer.textContent = "—";
      ui.timer.style.color = "#38bdf8";
    }
  }
  ui.state.textContent = state.paused ? "PAUSED" : state.mode;
  ui.statusDot.classList.toggle("active", state.mode === "ACTIVE" && !state.paused);
  ui.startBtn.textContent = state.mode === "ACTIVE" ? "Reactor Online" : "Start Reactor";
  if (ui.pauseBtn) {
    ui.pauseBtn.disabled = state.mode !== "ACTIVE";
    ui.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
  }
}

function renderLevelSelect() {
  if (!ui.levelGrid) return;
  ui.levelGrid.innerHTML = "";

  LEVELS.forEach((lvl) => {
    const isCompleted = state.completedLevels.includes(lvl.id);
    const isUnlocked = lvl.id <= state.unlockedLevel;
    const status = isCompleted ? "completed" : isUnlocked ? "available" : "locked";

    const card = document.createElement("button");
    card.type = "button";
    card.className = `level-card is-${status}`;
    card.disabled = !isUnlocked;
    card.innerHTML = `
      <span class="level-num">LVL ${lvl.id}</span>
      <span class="level-name">${lvl.name}</span>
      <span class="level-badge ${status}">${status.toUpperCase()}</span>
    `;
    if (isUnlocked) {
      card.addEventListener("click", () => {
        state.level = lvl.id;
        playFromMenu();
      });
    }
    ui.levelGrid.appendChild(card);
  });
}

function showMenuView(targetKey) {
  if (targetKey === "levels") renderLevelSelect();
  Object.entries(ui.views).forEach(([key, el]) => {
    const isTarget = key === targetKey;
    if (isTarget) {
      el.hidden = false;
      requestAnimationFrame(() => el.classList.add("is-active"));
    } else {
      el.classList.remove("is-active");
      el.hidden = true;
    }
  });
}

function openMenu() {
  state.mode = "READY";
  ui.menuOverlay.classList.remove("is-hidden");
  ui.gameControls.hidden = true;
  showMenuView("menu");
  syncUI();
}

function playFromMenu() {
  if (ui.menuOverlay) ui.menuOverlay.classList.add("is-hidden");
  if (ui.gameControls) ui.gameControls.hidden = false;
  startGame();
}

function togglePause() {
  if (state.mode !== "ACTIVE") return;
  state.paused = !state.paused;
  syncUI();
}

function startGame() {
  state.mode = "ACTIVE";
  state.paused = false;
  state.levelProgress = 0;
  state.stability = 100;
  state.hazardCooldown = 0;
  state.nextPuzzleTimer = 0;
  state.hoveredIndex = -1;
  state.feedback = null;
  state.selectedIndex = -1;
  state.puzzle = generatePattern(state.level);
  const levelCfg = getLevelConfig(state.level);
  state.puzzleTimer = levelCfg?.timeLimit || 0;
  syncUI();
}

function resetGame() {
  state.mode = "READY";
  state.paused = false;
  state.score = 0;
  state.streak = 0;
  state.level = 1;
  state.levelProgress = 0;
  state.stability = 100;
  state.hazardCooldown = 0;
  state.puzzle = null;
  state.feedback = null;
  state.selectedIndex = -1;
  state.nextPuzzleTimer = 0;
  state.puzzleTimer = 0;
  syncUI();
}

function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CONFIG.canvas.logicalWidth / rect.width;
  const scaleY = CONFIG.canvas.logicalHeight / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function hitTestNode(x, y) {
  return state.nodes.findIndex(
    (node) => x >= node.x && x <= node.x + node.size && y >= node.y && y <= node.y + node.size
  );
}

function validateSelection(selectedIndex, puzzle) {
  return {
    isCorrect: selectedIndex === puzzle.answer,
    expected: puzzle.answer,
    selected: selectedIndex,
  };
}

function handleNodeSelection(index) {
  if (state.mode !== "ACTIVE" || !state.puzzle || state.nextPuzzleTimer > 0) return;
  if (index < 0 || index >= state.nodes.length) return;

  state.selectedIndex = index;
  const result = validateSelection(index, state.puzzle);

  const pickedNode = state.nodes[index];
  const ncx = pickedNode.x + pickedNode.size / 2;
  const ncy = pickedNode.y + pickedNode.size / 2;

  if (result.isCorrect) {
    const levelCfg = getLevelConfig(state.level);
    const goal = levelCfg?.goal || 3;
    state.streak += 1;
    const multiplier = Math.min(state.streak, 5);
    const points = 100 * state.level * multiplier;
    state.score += points;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      try {
        localStorage.setItem("patternReactor.bestScore", String(state.bestScore));
      } catch {
        // Ignore storage errors
      }
    }
    state.levelProgress += 1;
    state.stability = Math.min(100, state.stability + 8);
    const streakLabel = multiplier > 1 ? ` (${multiplier}× STREAK)` : "";
    spawnRipple(ncx, ncy, pickedNode.active, 115);

    if (state.levelProgress >= goal) {
      if (!state.completedLevels.includes(state.level)) {
        state.completedLevels.push(state.level);
      }
      if (state.level < LEVELS.length && state.level + 1 > state.unlockedLevel) {
        state.unlockedLevel = state.level + 1;
      }
      saveProgress();

      if (state.level >= LEVELS.length) {
        playVictory();
        state.mode = "VICTORY";
        showResultScreen("victory");
      } else {
        playLevelUp();
        state.level += 1;
        state.levelProgress = 0;
        state.feedback = {
          type: "correct",
          text: `✓ LEVEL CLEARED! +${points}${streakLabel} • LVL ${state.level}`,
          timer: 0.9,
        };
        state.nextPuzzleTimer = 0.9;
      }
    } else {
      playCorrect();
      state.feedback = {
        type: "correct",
        text: `✓ CORRECT! +${points}${streakLabel} • ${state.levelProgress}/${goal}`,
        timer: 0.75,
      };
      state.nextPuzzleTimer = 0.75;
    }
    syncUI();
  } else {
    playWrong();
    spawnRipple(ncx, ncy, "#fb7185", 95);
    state.streak = 0;
    state.stability = Math.max(0, state.stability - 20);
    if (state.stability <= 0) {
      state.mode = "OVERLOAD";
      showResultScreen("gameOver");
    } else {
      state.feedback = {
        type: "wrong",
        text: `✕ INCORRECT • STABILITY -20% (${Math.round(state.stability)}% LEFT)`,
        timer: 0.75,
      };
      syncUI();
    }
  }
}

canvas.addEventListener("pointermove", (event) => {
  if (state.mode !== "ACTIVE") {
    state.hoveredIndex = -1;
    return;
  }
  const { x, y } = getCanvasPoint(event);
  state.hoveredIndex = hitTestNode(x, y);
  canvas.style.cursor = state.hoveredIndex >= 0 ? "pointer" : "default";
});

canvas.addEventListener("pointerleave", () => {
  state.hoveredIndex = -1;
});

canvas.addEventListener("pointerdown", (event) => {
  if (state.mode !== "ACTIVE" || state.paused) return;
  const { x, y } = getCanvasPoint(event);
  if (checkHazardHit(x, y)) return;
  const idx = hitTestNode(x, y);
  if (idx >= 0) handleNodeSelection(idx);
});

window.addEventListener("keydown", (event) => {
  if (!ui.menuOverlay.classList.contains("is-hidden")) return;
  const key = event.key.toUpperCase();
  if (key === "P" || key === "ESCAPE") {
    togglePause();
    return;
  }
  if (state.mode !== "ACTIVE" || state.paused) return;
  const idx = state.nodes.findIndex((node) => node.label === key);
  if (idx >= 0) handleNodeSelection(idx);
});

ui.victoryReplayBtn.addEventListener("click", () => {
  state.score = 0;
  state.streak = 0;
  state.level = 1;
  playFromMenu();
});
ui.retryBtn.addEventListener("click", () => {
  state.streak = 0;
  playFromMenu();
});

if (ui.playBtn) {
  ui.playBtn.addEventListener("click", (event) => {
    event.preventDefault();
    playFromMenu();
  });
}
ui.levelsBtn.addEventListener("click", () => showMenuView("levels"));
ui.instructionsBtn.addEventListener("click", () => showMenuView("instructions"));
ui.aboutBtn.addEventListener("click", () => showMenuView("about"));
ui.backBtns.forEach((btn) => btn.addEventListener("click", () => showMenuView("menu")));

ui.startBtn.addEventListener("click", startGame);
ui.pauseBtn.addEventListener("click", togglePause);
ui.muteBtn.addEventListener("click", () => {
  const isMuted = sound.toggleMute();
  ui.muteBtn.textContent = isMuted ? "Sound: Off" : "Sound: On";
});
ui.resetBtn.addEventListener("click", resetGame);
ui.menuBtn.addEventListener("click", openMenu);

setupCanvas();
buildNodes();
createParticles();
openMenu();
requestAnimationFrame(gameLoop);
