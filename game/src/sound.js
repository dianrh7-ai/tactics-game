// sound.js — tiny WebAudio synth: every effect is oscillators + noise,
// created on the first user gesture so a silent browser never breaks.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = "sine", vol = 0.16, slideTo = null, delay = 0) {
  const ac = audio();
  if (!ac || muted) return;
  try {
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration, never fatal */ }
}

function noise(dur, vol = 0.12, delay = 0) {
  const ac = audio();
  if (!ac || muted) return;
  try {
    const t = ac.currentTime + delay;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const gain = ac.createGain();
    gain.gain.value = vol;
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t);
  } catch { /* ignore */ }
}

export const sfx = {
  select: () => tone(660, 0.08, "triangle", 0.1),
  move: () => { tone(330, 0.07, "triangle", 0.07); tone(440, 0.07, "triangle", 0.07, null, 0.07); },
  attack: () => { noise(0.14, 0.16); tone(220, 0.14, "square", 0.08, 90); },
  crit: () => { noise(0.2, 0.2); tone(880, 0.22, "square", 0.1, 1400); },
  miss: () => tone(500, 0.18, "sine", 0.1, 240),
  hurt: () => tone(180, 0.16, "sawtooth", 0.1, 110),
  heal: () => { tone(523, 0.16, "sine", 0.12); tone(659, 0.16, "sine", 0.12, null, 0.1); tone(784, 0.24, "sine", 0.12, null, 0.2); },
  ko: () => { tone(392, 0.14, "square", 0.1); tone(311, 0.14, "square", 0.1, null, 0.13); tone(233, 0.3, "square", 0.1, null, 0.26); },
  stun: () => { tone(1200, 0.1, "triangle", 0.1, 700); tone(1200, 0.1, "triangle", 0.1, 700, 0.12); },
  blast: () => { noise(0.45, 0.28); tone(90, 0.45, "sawtooth", 0.18, 40); },
  turn: () => tone(587, 0.12, "triangle", 0.12),
  foeTurn: () => tone(233, 0.2, "sawtooth", 0.09, 196),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, "triangle", 0.14, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, "triangle", 0.13, null, i * 0.17)),
};
