# Pattern Reactor

A futuristic sci-fi memory and pattern-recognition puzzle game built with **HTML5 Canvas**, **CSS**, and **vanilla JavaScript (ES Modules)**.

## How to Run
Because the project uses ES modules, serve the folder with any local HTTP server:
- **VS Code**: Install **Live Server** and click **Go Live** on `index.html`.
- **Python**: Run `python -m http.server 8000` inside the project folder and open `http://localhost:8000`.

## Controls
- **Mouse / Touch**: Click or tap the matching reactor tile to complete the `?` slot.
- **Keyboard**: Press `Q`, `W`, `A`, or `S` to select a tile.
- **Pause / Resume**: Press `P`, `Escape`, or the **Pause** button.

## Features
- **6 Progressive Levels** (`Core Calibration` through `Core Ascendancy`) with persistent unlocking in `localStorage`.
- **Distinct Geometric Tiles** combining color, shape, and key badge (`Q` Diamond, `W` Hexagon, `A` Triangle, `S` Star).
- **Reactor Stability & Streak Scoring** with `localStorage` Best Score persistence.
- **Countdown Timers** on Levels 5–6 and **moving hazard collision** detection.
- **Synthesized Web Audio Sound Effects** with a live **Sound: On/Off** toggle.
- **Responsive Design** for desktop, tablet, and mobile screens.

## Project Structure
- `index.html` — Layout, HUD, menus, and gameplay canvas.
- `css/style.css` — Reactor theme, glassmorphic overlays, and responsive breakpoints.
- `js/config.js` — Canvas dimensions, grid layout, and palette configuration.
- `js/levels.js` — Definitions for all 6 playable levels, hints, timers, and obstacles.
- `js/patternGenerator.js` — Logical pattern sequence generator (`AB`, `ABC`, `AAB`, `ABCD`).
- `js/audio.js` — Zero-dependency Web Audio synthesizer for game SFX.
- `js/main.js` — Game loop, canvas rendering, input, collisions, HUD sync, and state management.
