"use client";

type Tone = {
  freq: number;
  durMs: number;
  gain?: number;
  type?: OscillatorType;
};

let audioCtx: AudioContext | null = null;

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
  jump() {
    try {
      playTone({ freq: 440, durMs: 90, gain: 0.05 });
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
  pickup() {
    try {
      // Star pickup: a short magical chime.
      // (No audio files needed; keep it light and consistent across browsers.)
      playTone({ freq: 784, durMs: 70, gain: 0.038, type: "triangle" });
      setTimeout(() => playTone({ freq: 988, durMs: 65, gain: 0.033, type: "triangle" }), 55);
      setTimeout(() => playTone({ freq: 1175, durMs: 60, gain: 0.03, type: "triangle" }), 105);
      setTimeout(() => playTone({ freq: 1568, durMs: 90, gain: 0.028, type: "triangle" }), 150);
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
