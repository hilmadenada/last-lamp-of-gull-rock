// Synthesized sound only — no audio files. A WebAudio context is built on
// the first gesture (browsers block audio before one); every sound guards
// on it existing and on the mute flag.

let ctx = null;
let master = null;
let muted = false;
let stormNodes = null;

/** Build the context and start the storm bed. Call from a user gesture. */
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startStorm();
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

/** A looped wash of filtered noise with slow gusts: the storm never stops. */
function startStorm() {
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  noise.start();
  lfo.start();
  stormNodes = { noise, lfo };
}

function tone(freq, at, dur, type, vol, slideTo) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), at + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(vol, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function noiseBurst(at, dur, vol, freq) {
  if (!ctx || !master) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(at);
}

/** Two descending cries, the gull answering. */
export function playGull() {
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(920, t, 0.16, 'sine', 0.12, 620);
  tone(980, t + 0.2, 0.14, 'sine', 0.1, 640);
}

/** One soft footstep on wet rock. */
export function playStep() {
  if (!ctx) return;
  noiseBurst(ctx.currentTime, 0.07, 0.12, 500);
}

/** A bright two-note chime for picking something up. */
export function playChime() {
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(660, t, 0.18, 'sine', 0.14);
  tone(990, t + 0.09, 0.25, 'sine', 0.12);
}

/** A door's long wooden groan. */
export function playCreak() {
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(140, t, 0.5, 'sawtooth', 0.05, 90);
  tone(210, t + 0.08, 0.4, 'sawtooth', 0.03, 130);
}

/** The crank's ratchet: a run of dry clicks. */
export function playRatchet() {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (let i = 0; i < 6; i += 1) noiseBurst(t + i * 0.07, 0.03, 0.16, 1800);
}

/** The lamp's low warm hum, once it is lit. */
export function playHum() {
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(98, t, 1.6, 'sine', 0.08);
  tone(147, t + 0.05, 1.6, 'sine', 0.05);
}

/** The win: a rising arpeggio. */
export function playWin() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [523, 659, 784, 1047].forEach((freq, i) => tone(freq, t + i * 0.12, 0.4, 'sine', 0.14));
}

/** The lose: two low falling tones. */
export function playLose() {
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(220, t, 0.7, 'triangle', 0.12, 110);
  tone(165, t + 0.5, 0.9, 'triangle', 0.12, 82);
}

/** A tiny UI blip for selecting and confirming. */
export function playClick() {
  if (!ctx) return;
  tone(880, ctx.currentTime, 0.05, 'sine', 0.06);
}
