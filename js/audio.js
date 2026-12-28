let audioCtx = null;

export const sound = {
  muted: false,
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },
};

function getContext() {
  if (sound.muted) return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone({ freq, endFreq = null, duration = 0.14, type = "sine", gain = 0.12, delay = 0 }) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }

  vol.gain.setValueAtTime(0.0001, now);
  vol.gain.linearRampToValueAtTime(gain, now + 0.015);
  vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(vol);
  vol.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCorrect() {
  playTone({ freq: 523.25, duration: 0.12, type: "triangle", gain: 0.12 });
  playTone({ freq: 659.25, duration: 0.18, type: "triangle", gain: 0.12, delay: 0.07 });
}

export function playWrong() {
  playTone({ freq: 190, endFreq: 110, duration: 0.22, type: "sawtooth", gain: 0.09 });
}

export function playHazard() {
  playTone({ freq: 320, endFreq: 95, duration: 0.18, type: "square", gain: 0.08 });
}

export function playLevelUp() {
  playTone({ freq: 440, duration: 0.12, type: "triangle", gain: 0.12 });
  playTone({ freq: 554.37, duration: 0.12, type: "triangle", gain: 0.12, delay: 0.08 });
  playTone({ freq: 659.25, duration: 0.24, type: "triangle", gain: 0.14, delay: 0.16 });
}

export function playVictory() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    playTone({ freq, duration: 0.26, type: "triangle", gain: 0.13, delay: i * 0.09 });
  });
}
