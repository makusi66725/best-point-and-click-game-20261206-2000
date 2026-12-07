// Synthesised WebAudio sound effects (no external audio files).
// Unlocked lazily on the first user gesture; safe when AudioContext is unavailable.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (muted) return null;
  if (ctx === null) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(freq, duration, type = 'sine', gainPeak = 0.12, delay = 0, endFreq = freq) {
  const audio = ensureCtx();
  if (!audio) return;
  const now = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playPickup() {
  tone(587.33, 0.16, 'triangle', 0.13, 0);
  tone(880.0, 0.28, 'sine', 0.12, 0.09);
}

export function playUnlock() {
  tone(220, 0.09, 'square', 0.07, 0, 140);
  tone(440, 0.18, 'triangle', 0.11, 0.07);
  tone(659.25, 0.24, 'sine', 0.1, 0.14);
}

export function playLamp() {
  tone(196, 0.55, 'sine', 0.12, 0, 392);
  tone(523.25, 0.48, 'triangle', 0.09, 0.12, 659.25);
}

export function playFoghorn() {
  tone(110, 0.95, 'sawtooth', 0.07, 0, 106);
  tone(164.81, 0.95, 'triangle', 0.09, 0.02, 160);
}

export function playClick() {
  tone(340, 0.045, 'triangle', 0.05, 0, 220);
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (!muted) playClick();
  return muted;
}
