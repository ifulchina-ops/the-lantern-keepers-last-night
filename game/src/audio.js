// Synthesised sound: every noise in the game is made with WebAudio.
// No audio files, no network. The context starts on the first click.
// R2: a master gain carries a mute toggle (M key / Sound button), and
// ensure() no longer assumes a browser global exists.

let ctx = null;
let waveGain = null;
let master = null;
let muted = false;

export function setMuted(m) {
  muted = !!m;
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.03);
}
export function isMuted() { return muted; }

function ensure() {
  if (typeof window === 'undefined') return null;
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(ctx.destination);
  // Shore ambience: looped filtered noise, gain follows the scene.
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.94 + white * 0.06;
    d[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = 420;
  waveGain = ctx.createGain();
  waveGain.gain.value = 0;
  src.connect(filt).connect(waveGain).connect(master);
  src.start();
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 140;
  lfo.connect(lfoGain).connect(filt.frequency);
  lfo.start();
  return ctx;
}

export function setAmbience(scene) {
  if (!ctx || !waveGain) return;
  const target = scene === 'shore' ? 0.16 : scene === 'lamp' ? 0.07 : scene === 'ground' ? 0.03 : 0.012;
  waveGain.gain.setTargetAtTime(target, ctx.currentTime, 0.6);
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noiseBurst(dur, freq, vol = 0.1, delay = 0) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.value = freq;
  filt.Q.value = 1.1;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(filt).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  click() { tone(660, 0.05, 'triangle', 0.05); },
  step() { noiseBurst(0.05, 300, 0.025); },
  pickup() { tone(523, 0.09, 'triangle', 0.1); tone(784, 0.12, 'triangle', 0.1, null, 0.07); },
  unlock() { tone(220, 0.07, 'square', 0.06); tone(440, 0.1, 'square', 0.06, null, 0.08); noiseBurst(0.06, 2400, 0.05, 0.05); },
  refuse() { tone(196, 0.14, 'triangle', 0.09, 165); },
  splash() { noiseBurst(0.22, 900, 0.09); },
  crab() { noiseBurst(0.08, 1600, 0.07); noiseBurst(0.08, 1300, 0.07, 0.1); },
  pour() { noiseBurst(0.5, 700, 0.07); },
  strike() { noiseBurst(0.07, 3400, 0.12); noiseBurst(0.07, 2900, 0.1, 0.12); },
  ignite() { noiseBurst(0.3, 500, 0.1); tone(330, 0.35, 'sine', 0.08, 392); },
  ring() { tone(880, 0.1, 'sine', 0.07); tone(1318, 0.14, 'sine', 0.05, null, 0.05); },
  door() { noiseBurst(0.12, 500, 0.06); tone(147, 0.12, 'triangle', 0.05); },
  horn() { tone(110, 1.4, 'sawtooth', 0.05); tone(165, 1.4, 'sawtooth', 0.04); tone(220, 1.2, 'triangle', 0.04, null, 0.1); },
  win() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, null, i * 0.13)); },
  meow() { tone(620, 0.18, 'sine', 0.06, 440); },
};
