// Tiny WebAudio synth: every sound is an oscillator, no audio files.
let ctx = null;
let master = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
}

function tone(freq, dur, type = 'sine', slideTo = null, delay = 0, vol = 1) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, delay = 0, vol = 0.7) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = filterFreq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.28, 2400, 0, 0.35); tone(620, 0.22, 'sine', 180, 0, 0.25); },
  plop() { tone(240, 0.16, 'sine', 70, 0, 0.9); noiseBurst(0.12, 900, 0, 0.5); },
  nibble() { tone(880, 0.07, 'triangle', null, 0, 0.4); },
  bite() { tone(1320, 0.14, 'triangle', null, 0, 0.9); tone(1760, 0.18, 'triangle', null, 0.09, 0.9); },
  hook() { tone(520, 0.12, 'square', 940, 0, 0.35); noiseBurst(0.15, 1600, 0, 0.5); },
  reelClick() { tone(2100, 0.03, 'square', null, 0, 0.12); },
  splash(big = false) { noiseBurst(big ? 0.45 : 0.22, big ? 1200 : 1500, 0, big ? 0.9 : 0.5); },
  snap() { tone(1500, 0.1, 'sawtooth', 200, 0, 0.6); noiseBurst(0.2, 3000, 0, 0.6); },
  escape() { tone(700, 0.3, 'sine', 240, 0, 0.5); },
  catchChime(rare = false) {
    const notes = rare ? [659, 880, 1109, 1319, 1760] : [659, 880, 1109];
    notes.forEach((n, i) => tone(n, 0.32, 'triangle', null, i * 0.09, 0.8));
  },
  coin() { tone(1568, 0.09, 'square', null, 0, 0.3); tone(2093, 0.22, 'square', null, 0.07, 0.3); },
  buy() { tone(784, 0.1, 'triangle', null, 0, 0.6); tone(1047, 0.16, 'triangle', null, 0.08, 0.6); },
  denied() { tone(196, 0.18, 'square', 147, 0, 0.4); },
  dayEnd() { [523, 659, 784, 1047].forEach((n, i) => tone(n, 0.5, 'triangle', null, i * 0.16, 0.7)); },
};
