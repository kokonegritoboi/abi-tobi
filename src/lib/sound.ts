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
