"use client";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = "sine",
  gainVal = 0.14
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

// Cute high-pitched Chihuahua double "yip-yip!"
export function playAbiBark(enabled: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  [0, 0.14].forEach((offset, idx) => {
    const now = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    const startF = idx === 0 ? 780 : 860;
    const peakF = idx === 0 ? 1120 : 1220;
    const endF = idx === 0 ? 520 : 580;

    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(peakF, now + 0.03);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.1);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1350, now);
    filter.Q.setValueAtTime(2.2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  });
}

// Chunky low-mid Pug "borf!"
export function playTobiBark(enabled: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(290, now);
  osc.frequency.exponentialRampToValueAtTime(380, now + 0.035);
  osc.frequency.exponentialRampToValueAtTime(145, now + 0.17);

  sub.type = "triangle";
  sub.frequency.setValueAtTime(150, now);
  sub.frequency.exponentialRampToValueAtTime(95, now + 0.17);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(920, now);
  filter.frequency.exponentialRampToValueAtTime(380, now + 0.17);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

  osc.connect(filter);
  sub.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  sub.start(now);
  osc.stop(now + 0.2);
  sub.stop(now + 0.2);
}

export function playSuccessChime(enabled: boolean) {
  if (!enabled) return;
  playTone(587.33, 0, 0.12, "triangle", 0.16);
  playTone(880.0, 0.1, 0.22, "triangle", 0.18);
}

export function playPipiPop(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0, 0.1, "sine", 0.15);
  playTone(783.99, 0.08, 0.18, "sine", 0.16);
}

export function playLevelUp(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0, 0.1, "triangle", 0.14);
  playTone(659.25, 0.09, 0.1, "triangle", 0.15);
  playTone(783.99, 0.18, 0.12, "triangle", 0.16);
  playTone(1046.5, 0.28, 0.26, "triangle", 0.18);
}

export function playSoftAlert(enabled: boolean) {
  if (!enabled) return;
  playTone(440, 0, 0.12, "sine", 0.12);
  playTone(392, 0.12, 0.16, "sine", 0.12);
}
