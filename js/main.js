import { CONFIG } from "./config.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const ui = {
  score: document.getElementById("scoreValue"),
  level: document.getElementById("levelValue"),
  state: document.getElementById("stateValue"),
  statusDot: document.getElementById("statusDot"),
  startBtn: document.getElementById("startBtn"),
  resetBtn: document.getElementById("resetBtn"),
};

const state = {
  mode: "READY", // READY | ACTIVE
  score: 0,
  level: 1,
  time: 0,
  lastTimestamp: 0,
  nodes: [],
};

function setupCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const { logicalWidth, logicalHeight } = CONFIG.canvas;
  canvas.width = logicalWidth * dpr;
  canvas.height = logicalHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function buildNodes() {
  const { rows, cols, nodeSize, gap } = CONFIG.grid;
  const { logicalWidth, logicalHeight } = CONFIG.canvas;

  const totalWidth = cols * nodeSize + (cols - 1) * gap;
  const totalHeight = rows * nodeSize + (rows - 1) * gap;
  const startX = (logicalWidth - totalWidth) / 2;
  const startY = (logicalHeight - totalHeight) / 2;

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

function drawBackground() {
  const { logicalWidth, logicalHeight } = CONFIG.canvas;
  ctx.fillStyle = CONFIG.colors.background;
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

  // Concentric reactor core ring
  const cx = logicalWidth / 2;
  const cy = logicalHeight / 2;
  const pulse = state.mode === "ACTIVE" ? Math.sin(state.time * 3) * 6 : 0;

  ctx.strokeStyle = CONFIG.colors.ring;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 205 + pulse, 0, Math.PI * 2);
  ctx.stroke();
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

function drawNodes() {
  const r = CONFIG.grid.cornerRadius;

  state.nodes.forEach((node) => {
    ctx.save();
    if (node.glow > 0.01) {
      ctx.shadowColor = node.active;
      ctx.shadowBlur = 24 * node.glow;
    }

    drawRoundedRect(node.x, node.y, node.size, node.size, r);
    ctx.fillStyle = node.glow > 0.4 ? node.active : node.base;
    ctx.fill();

    ctx.lineWidth = 2;
    ctx.strokeStyle = node.active;
    ctx.stroke();
    ctx.restore();

    // Node key label
    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
    ctx.font = "700 22px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(node.label, node.x + node.size / 2, node.y + node.size / 2);
  });
}

function drawStatusBanner() {
  if (state.mode !== "READY") return;
  const { logicalWidth, logicalHeight } = CONFIG.canvas;
  ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
  ctx.font = "600 14px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PRESS START REACTOR TO INITIALIZE", logicalWidth / 2, logicalHeight - 28);
}

function update(dt) {
  state.time += dt;

  // Placeholder ambient pulse when active
  state.nodes.forEach((node, idx) => {
    if (state.mode === "ACTIVE") {
      node.glow = 0.25 + 0.15 * Math.sin(state.time * 2.5 + idx * 1.4);
    } else {
      node.glow *= Math.max(0, 1 - dt * 6);
    }
  });
}

function render() {
  drawBackground();
  drawNodes();
  drawStatusBanner();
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
  ui.level.textContent = String(state.level);
  ui.state.textContent = state.mode;
  ui.statusDot.classList.toggle("active", state.mode === "ACTIVE");
  ui.startBtn.textContent = state.mode === "ACTIVE" ? "Reactor Online" : "Start Reactor";
}

function startGame() {
  state.mode = "ACTIVE";
  syncUI();
}

function resetGame() {
  state.mode = "READY";
  state.score = 0;
  state.level = 1;
  syncUI();
}

ui.startBtn.addEventListener("click", startGame);
ui.resetBtn.addEventListener("click", resetGame);

setupCanvas();
buildNodes();
syncUI();
requestAnimationFrame(gameLoop);
