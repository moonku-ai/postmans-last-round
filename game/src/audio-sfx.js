// All sound is synthesised with Web Audio: paper footsteps, a stamp thump,
// the parcel knock, a tram bell, the postman's whistle and short fanfares.
// No audio files, nothing loaded, silent until the first key or click.

let context = null;
let muted = false;

export function unlockAudio() {
  if (!context) {
    try { context = new (window.AudioContext || window.webkitAudioContext)(); } catch { context = null; }
  }
  if (context && context.state === 'suspended') context.resume();
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, seconds, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!context || muted) return;
  const at = context.currentTime + delay;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + seconds);
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  osc.connect(amp).connect(context.destination);
  osc.start(at);
  osc.stop(at + seconds + 0.02);
}

function noiseBurst(seconds, gain = 0.08, delay = 0) {
  if (!context || muted) return;
  const at = context.currentTime + delay;
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const amp = context.createGain();
  amp.gain.value = gain;
  source.connect(amp).connect(context.destination);
  source.start(at);
}

export const sfx = {
  footstep() { noiseBurst(0.045, 0.028); },
  bumpWall() { tone(120, 0.09, 'triangle', 0.10, 80); },
  stampPickup() { tone(880, 0.10, 'sine', 0.10); tone(1318, 0.14, 'sine', 0.09, null, 0.06); },
  ladderPickup() { tone(523, 0.09, 'triangle', 0.10); tone(784, 0.12, 'triangle', 0.10, null, 0.07); },
  parcelDelivered() {
    noiseBurst(0.07, 0.10);
    tone(659, 0.16, 'triangle', 0.13, null, 0.05);
    tone(988, 0.24, 'triangle', 0.13, null, 0.16);
  },
  wrongAddress() { tone(220, 0.22, 'sawtooth', 0.06, 165); noiseBurst(0.10, 0.07); },
  tollPaid() { tone(1568, 0.10, 'square', 0.05); tone(1175, 0.16, 'square', 0.05, null, 0.08); },
  tollRefused() { tone(196, 0.18, 'square', 0.06, 147); },
  whistle() { tone(2093, 0.34, 'sine', 0.11, 2637); tone(2093, 0.34, 'sine', 0.05, 2637, 0.02); },
  tramBell() { tone(1568, 0.30, 'sine', 0.09); tone(2093, 0.22, 'sine', 0.05, null, 0.03); },
  tramHit() { noiseBurst(0.22, 0.16); tone(98, 0.35, 'sawtooth', 0.12, 65); },
  ladderClimb() { tone(392, 0.10, 'triangle', 0.10, 587); tone(587, 0.12, 'triangle', 0.10, 880, 0.10); },
  exitOpen() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, null, i * 0.10)); },
  districtCleared() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.34, 'triangle', 0.13, null, i * 0.12)); },
  dawnLost() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.40, 'triangle', 0.12, null, i * 0.16)); },
};
