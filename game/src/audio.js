// Tiny synthesized sound kit — no audio files, everything is WebAudio.
// A soft felt-table palette: paper ticks, card whooshes, suit chimes whose
// pitch rises with the winning card, and a low thud when damage lands.

let ctx = null;
let muted = false;
try { muted = localStorage.getItem("skyforge-muted") === "1"; } catch { /* file:// may refuse */ }

export function isMuted() { return muted; }
export function toggleMuted() {
  muted = !muted;
  try { localStorage.setItem("skyforge-muted", muted ? "1" : "0"); } catch { /* ignore */ }
  return muted;
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, { type = "sine", dur = 0.18, gain = 0.12, delay = 0, slide = null } = {}) {
  const ac = ensure(); if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.16, gain = 0.08, delay = 0, from = 2400, to = 500 } = {}) {
  const ac = ensure(); if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = "bandpass"; filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const amp = ac.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

const SUIT_PITCH = { ember: 523.25, tide: 440, gale: 587.33, stone: 349.23 };

export const sfx = {
  select() { tone(880, { type: "triangle", dur: 0.07, gain: 0.05 }); },
  play() { noise({ dur: 0.22, gain: 0.1, from: 3200, to: 700 }); tone(196, { type: "triangle", dur: 0.12, gain: 0.06, delay: 0.05 }); },
  reveal() { noise({ dur: 0.14, gain: 0.07, from: 1800, to: 3600 }); },
  win(suit, value) {
    const base = SUIT_PITCH[suit] ?? 440;
    const lift = 1 + (value - 1) * 0.03;
    tone(base * lift, { type: "triangle", dur: 0.22, gain: 0.11 });
    tone(base * 1.5 * lift, { type: "triangle", dur: 0.26, gain: 0.09, delay: 0.07 });
    if (value === 9) tone(base * 2, { type: "sine", dur: 0.5, gain: 0.1, delay: 0.14 });
  },
  lose() { tone(220, { type: "sawtooth", dur: 0.25, gain: 0.045, slide: 147 }); },
  clash() { noise({ dur: 0.3, gain: 0.14, from: 900, to: 240 }); tone(98, { dur: 0.35, gain: 0.14 }); },
  damage() { tone(82, { dur: 0.28, gain: 0.16, slide: 55 }); noise({ dur: 0.12, gain: 0.05, from: 700, to: 200 }); },
  trump() { tone(659.25, { type: "triangle", dur: 0.3, gain: 0.08 }); tone(987.77, { type: "sine", dur: 0.4, gain: 0.06, delay: 0.09 }); },
  exchange() { noise({ dur: 0.18, gain: 0.07, from: 1200, to: 2800 }); },
  fuse() { tone(392, { type: "triangle", dur: 0.3, gain: 0.1, slide: 784 }); tone(587.33, { type: "sine", dur: 0.42, gain: 0.1, delay: 0.1, slide: 1174.66 }); noise({ dur: 0.35, gain: 0.06, from: 900, to: 4200 }); },
  draft() { [659.25, 880, 1318.5].forEach((f, i) => tone(f, { type: "sine", dur: 0.4, gain: 0.09, delay: i * 0.09 })); },
  revive() { [523.25, 783.99, 1046.5, 1568].forEach((f, i) => tone(f, { type: "triangle", dur: 0.5, gain: 0.1, delay: i * 0.11 })); },
  victory() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { type: "triangle", dur: 0.45, gain: 0.11, delay: i * 0.13 })); },
  defeat() { [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, { type: "triangle", dur: 0.5, gain: 0.09, delay: i * 0.16 })); },
};

// A slow sky-road arpeggio under the duel. Starts on the player's first
// click (browser autoplay rules), stops when muted.
let musicTimer = null;
const SCALE = [261.63, 329.63, 392, 493.88, 587.33, 783.99];
export function startMusic() {
  if (musicTimer) return;
  let step = 0;
  const tick = () => {
    if (!muted) {
      const f = SCALE[[0, 2, 4, 3, 5, 4, 2, 1][step % 8]];
      tone(f, { type: "sine", dur: 1.6, gain: 0.028 });
      if (step % 4 === 0) tone(f / 2, { type: "triangle", dur: 2.4, gain: 0.03 });
    }
    step++;
  };
  tick();
  musicTimer = setInterval(tick, 1150);
}
