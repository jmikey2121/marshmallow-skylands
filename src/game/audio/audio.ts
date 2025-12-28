"use client";

type Tone = {
  freq: number;
  durMs: number;
  gain?: number;
  type?: OscillatorType;
};

let audioCtx: AudioContext | null = null;

let lastStarPickupAtMs = 0;
let starPickupCombo = 0;

function getCtx() {
  if (audioCtx) return audioCtx;
  audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  return audioCtx;
}

function playTone({ freq, durMs, gain = 0.06, type = "sine" }: Tone) {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.value = gain;
  osc.connect(g);
  g.connect(ctx.destination);

  const t0 = ctx.currentTime;
  const t1 = t0 + durMs / 1000;
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t1);
  osc.start(t0);
  osc.stop(t1);
}

export const audio = {
  jump(jumpIndex: 1 | 2 | 3 = 1) {
    try {
      const idx = jumpIndex;
      const base = idx === 1 ? 440 : idx === 2 ? 520 : 660;
      const type: OscillatorType = idx === 1 ? "sine" : idx === 2 ? "triangle" : "square";
      playTone({ freq: base, durMs: 80, gain: 0.045, type });
      if (idx >= 2) {
        setTimeout(() => playTone({ freq: base * 1.25, durMs: 55, gain: 0.03, type: "triangle" }), 35);
      }
    } catch {
      // Ignore audio errors (autoplay restrictions, etc.).
    }
  },
  land(strength = 0.5) {
    try {
      const s = Math.max(0, Math.min(1, strength));
      playTone({ freq: 180 + s * 90, durMs: 110, gain: 0.05 + s * 0.02 });
      setTimeout(() => playTone({ freq: 140 + s * 70, durMs: 90, gain: 0.035 + s * 0.015 }), 35);
    } catch {
      // Ignore.
    }
  },
  pickupStar() {
    try {
      const now = performance.now();
      const COMBO_WINDOW_MS = 650;
      if (now - lastStarPickupAtMs <= COMBO_WINDOW_MS) {
        starPickupCombo = Math.min(3, starPickupCombo + 1);
      } else {
        starPickupCombo = 1;
      }
      lastStarPickupAtMs = now;

      // Stacky chime: 1st/2nd/3rd pickup ramps up slightly.
      const stage = starPickupCombo;
      const root = stage === 1 ? 784 : stage === 2 ? 880 : 988;
      const gain = stage === 1 ? 0.034 : stage === 2 ? 0.038 : 0.042;

      playTone({ freq: root, durMs: 65, gain, type: "triangle" });
      setTimeout(() => playTone({ freq: root * 1.25, durMs: 60, gain: gain * 0.9, type: "triangle" }), 45);
      if (stage >= 2) {
        setTimeout(() => playTone({ freq: root * 1.5, durMs: 80, gain: gain * 0.75, type: "triangle" }), 90);
      }
      if (stage >= 3) {
        setTimeout(() => playTone({ freq: root * 2.0, durMs: 110, gain: gain * 0.65, type: "triangle" }), 135);
      }
    } catch {
      // Ignore.
    }
  },
  pickupSprinkle() {
    try {
      // Short "coin" blip.
      playTone({ freq: 660, durMs: 55, gain: 0.03, type: "square" });
      setTimeout(() => playTone({ freq: 990, durMs: 45, gain: 0.02, type: "triangle" }), 40);
    } catch {
      // Ignore.
    }
  },
  checkpoint() {
    try {
      playTone({ freq: 520, durMs: 70, gain: 0.035 });
      setTimeout(() => playTone({ freq: 780, durMs: 85, gain: 0.03 }), 28);
    } catch {
      // Ignore.
    }
  },
  portal() {
    try {
      playTone({ freq: 660, durMs: 120, gain: 0.04 });
      setTimeout(() => playTone({ freq: 990, durMs: 140, gain: 0.035 }), 60);
    } catch {
      // Ignore.
    }
  },
  hazard() {
    try {
      playTone({ freq: 220, durMs: 160, gain: 0.04 });
    } catch {
      // Ignore.
    }
  },
};
