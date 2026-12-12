// Synthesised WebAudio sounds only — no audio files, no network.
// Everything is a few oscillators and filtered noise, created lazily on
// the first user gesture so browsers never block the context.

let context = null;
let muted = false;
let ambientNodes = null;

function ensureContext() {
  if (context) {
    if (context.state === "suspended") context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  return context;
}

function tone({ from, to, seconds, type = "sine", gain = 0.12, delay = 0 }) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  if (to && to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function noiseBurst({ seconds = 0.08, gain = 0.05, delay = 0, lowpass = 900 }) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(start);
}

export const sound = {
  unlock() {
    ensureContext();
  },
  get muted() {
    return muted;
  },
  toggleMute() {
    muted = !muted;
    if (muted) this.stopAmbient();
    return muted;
  },
  step() {
    noiseBurst({ seconds: 0.06, gain: 0.028, lowpass: 620 });
  },
  click() {
    tone({ from: 660, to: 520, seconds: 0.07, type: "triangle", gain: 0.07 });
  },
  chalk() {
    noiseBurst({ seconds: 0.12, gain: 0.045, lowpass: 2400 });
  },
  key() {
    tone({ from: 1180, seconds: 0.14, type: "triangle", gain: 0.1 });
    tone({ from: 1760, seconds: 0.22, type: "triangle", gain: 0.09, delay: 0.09 });
  },
  oil() {
    tone({ from: 420, to: 760, seconds: 0.18, type: "sine", gain: 0.1 });
    noiseBurst({ seconds: 0.1, gain: 0.03, lowpass: 1200, delay: 0.05 });
  },
  compass() {
    tone({ from: 880, to: 1320, seconds: 0.3, type: "sine", gain: 0.07 });
  },
  denied() {
    tone({ from: 220, to: 165, seconds: 0.16, type: "square", gain: 0.045 });
  },
  gateOpen() {
    tone({ from: 196, to: 392, seconds: 0.55, type: "triangle", gain: 0.12 });
    tone({ from: 587, seconds: 0.4, type: "triangle", gain: 0.08, delay: 0.22 });
    noiseBurst({ seconds: 0.5, gain: 0.035, lowpass: 420 });
  },
  depthClear() {
    [523, 659, 784].forEach((note, i) =>
      tone({ from: note, seconds: 0.32, type: "triangle", gain: 0.1, delay: i * 0.13 }),
    );
  },
  win() {
    [523, 659, 784, 1046, 1318].forEach((note, i) =>
      tone({ from: note, seconds: 0.5, type: "triangle", gain: 0.11, delay: i * 0.15 }),
    );
  },
  lose() {
    tone({ from: 392, to: 130, seconds: 0.9, type: "triangle", gain: 0.11 });
  },
  // A barely-there drip-and-drone ambience; started on play, stopped on mute.
  startAmbient() {
    if (muted || ambientNodes) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const amp = ctx.createGain();
    amp.gain.value = 0.016;
    const drone = ctx.createOscillator();
    drone.type = "sine";
    drone.frequency.value = 82;
    const fifth = ctx.createOscillator();
    fifth.type = "sine";
    fifth.frequency.value = 123;
    drone.connect(amp);
    fifth.connect(amp);
    amp.connect(ctx.destination);
    drone.start();
    fifth.start();
    ambientNodes = { amp, drone, fifth };
  },
  stopAmbient() {
    if (!ambientNodes || !context) return;
    const { amp, drone, fifth } = ambientNodes;
    amp.gain.linearRampToValueAtTime(0.0001, context.currentTime + 0.25);
    drone.stop(context.currentTime + 0.3);
    fifth.stop(context.currentTime + 0.3);
    ambientNodes = null;
  },
};
