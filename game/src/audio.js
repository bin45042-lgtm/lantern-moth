// Every sound is synthesised here with Web Audio: no sample files. Effects are short envelopes on
// oscillators and filtered noise; the music is a small step sequencer (bass, arpeggio, soft hats)
// in D minor that speeds up with the wave.

let ctx = null;
let master = null;
let musicBus = null;
let sfxBus = null;
let noiseBuffer = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;
let nextNoteTime = 0;
let tempo = 112;
let intensity = 0;

/** Starts audio on the first user gesture (browsers refuse it before one). */
export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  ctx = new AudioCtx();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.7;
  master.connect(ctx.destination);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.55;
  sfxBus.connect(master);
  musicBus = ctx.createGain();
  musicBus.gain.value = 0.32;
  musicBus.connect(master);
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.02);
  return muted;
}

export const isMuted = () => muted;

function tone({ type = 'square', from, to = from, time = 0.1, gain = 0.2, bus = sfxBus, at = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + time);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + time);
  osc.connect(amp).connect(bus);
  osc.start(t0);
  osc.stop(t0 + time + 0.02);
}

function noise({ time = 0.2, gain = 0.3, freq = 1200, q = 0.8, type = 'bandpass', at = 0, bus = sfxBus }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t0);
  filter.Q.value = q;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + time);
  src.connect(filter).connect(amp).connect(bus);
  src.start(t0, Math.random() * 0.5);
  src.stop(t0 + time + 0.02);
}

let lastShot = 0;
export const sfx = {
  shoot() {
    if (!ctx || ctx.currentTime - lastShot < 0.06) return;
    lastShot = ctx.currentTime;
    tone({ type: 'triangle', from: 1320, to: 660, time: 0.05, gain: 0.05 });
  },
  hit() { tone({ type: 'square', from: 420, to: 300, time: 0.04, gain: 0.04 }); },
  graze(multiplier) { tone({ type: 'sine', from: 1800 + multiplier * 120, to: 2400 + multiplier * 160, time: 0.05, gain: 0.05 }); },
  pop() {
    noise({ time: 0.18, gain: 0.25, freq: 900, q: 0.6 });
    tone({ type: 'sawtooth', from: 300, to: 60, time: 0.18, gain: 0.08 });
  },
  bigPop() {
    noise({ time: 0.6, gain: 0.5, freq: 400, q: 0.4, type: 'lowpass' });
    tone({ type: 'sawtooth', from: 180, to: 30, time: 0.6, gain: 0.18 });
  },
  pollen() { tone({ type: 'sine', from: 990, to: 1480, time: 0.07, gain: 0.07 }); },
  burst() {
    tone({ type: 'sine', from: 140, to: 1400, time: 0.5, gain: 0.25 });
    noise({ time: 0.7, gain: 0.35, freq: 3000, q: 0.3, type: 'highpass' });
  },
  death() {
    tone({ type: 'square', from: 660, to: 40, time: 0.9, gain: 0.2 });
    noise({ time: 0.9, gain: 0.4, freq: 600, q: 0.5 });
  },
  extraLife() {
    [880, 1108, 1318, 1760].forEach((f, i) => tone({ type: 'triangle', from: f, time: 0.12, gain: 0.12, at: i * 0.08 }));
  },
  waveStart() {
    [587, 698, 880].forEach((f, i) => tone({ type: 'square', from: f, time: 0.14, gain: 0.07, at: i * 0.1 }));
  },
  waveClear() {
    [880, 1046, 1318, 1568, 1760].forEach((f, i) => tone({ type: 'triangle', from: f, time: 0.16, gain: 0.1, at: i * 0.07 }));
  },
  bossAlarm() {
    for (let i = 0; i < 3; i += 1) tone({ type: 'sawtooth', from: 220, to: 440, time: 0.35, gain: 0.12, at: i * 0.45 });
  },
  menu() { tone({ type: 'triangle', from: 660, to: 990, time: 0.08, gain: 0.08 }); },
};

// ---- music ----

const ROOTS = [38, 38, 34, 36]; // D, D, Bb, C (MIDI), one bar each
const ARP = [0, 7, 12, 15, 12, 7, 3, 7];
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function scheduleStep(step, time) {
  const bar = Math.floor(step / 16) % ROOTS.length;
  const root = ROOTS[bar];
  const sixteenth = step % 16;
  if (sixteenth % 4 === 0 || (intensity > 1 && sixteenth % 4 === 3)) {
    playNote('sawtooth', midi(root), time, 0.18, 0.16, 520);
  }
  if (intensity > 0 && sixteenth % 2 === 0) {
    playNote('square', midi(root + 36 + ARP[(step / 2) % ARP.length | 0]), time, 0.09, 0.035, 2600);
  }
  if (sixteenth % 4 === 2) hat(time, 0.05);
  if (intensity > 2 && sixteenth % 8 === 4) hat(time, 0.12, 900);
}

function playNote(type, freq, time, length, gain, cutoff) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  amp.gain.setValueAtTime(gain, time);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + length);
  osc.connect(filter).connect(amp).connect(musicBus);
  osc.start(time);
  osc.stop(time + length + 0.02);
}

function hat(time, gain, freq = 7000) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain * 0.4, time);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
  src.connect(filter).connect(amp).connect(musicBus);
  src.start(time, Math.random() * 0.5);
  src.stop(time + 0.06);
}

/** Runs the sequencer; `level` 0 is the title's calm loop, higher waves add parts and tempo. */
export function setMusic(level) {
  intensity = level;
  tempo = 108 + Math.min(level, 6) * 6;
  if (!ctx || musicTimer) return;
  nextNoteTime = ctx.currentTime + 0.05;
  musicTimer = setInterval(() => {
    while (nextNoteTime < ctx.currentTime + 0.12) {
      scheduleStep(musicStep, nextNoteTime);
      musicStep += 1;
      nextNoteTime += 60 / tempo / 4;
    }
  }, 25);
}
