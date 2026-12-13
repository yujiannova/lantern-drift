// Gentle guzheng-like plucks via WebAudio; no audio files, nothing loaded.
// Sound starts on the first step (browser autoplay rules) and M mutes it.

let audioCtx = null;
let muted = false;
const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

function ensureContext() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, when, length, volume) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(volume, when + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(when);
  osc.stop(when + length + 0.05);
}

// A soft pluck on some steps, wandering the pentatonic scale.
export function pluck(step) {
  if (muted || step % 2 !== 0) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const note = PENTATONIC[Math.abs(Math.sin(step * 1.37)) * PENTATONIC.length | 0];
  tone(note, ctx.currentTime, 0.9, 0.05);
}

// Firefly chime, and a small arpeggio on reaching the pavilion.
export function chime(finale = false) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const now = ctx.currentTime;
  if (finale) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, now + i * 0.14, 1.6, 0.09));
  } else {
    tone(1174.66, now, 0.8, 0.07);
    tone(1567.98, now + 0.09, 0.9, 0.05);
  }
}

export function setMuted() {
  muted = !muted;
  return muted;
}
