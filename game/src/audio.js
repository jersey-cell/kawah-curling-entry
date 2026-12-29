// Synthesised rink sounds: granite rumble, stone clack, brush swish, end chime.
let ctx = null;
export function ensureAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, filterFreq, gain = 0.1) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(ctx.destination); src.start();
}
export const sfx = {
  release() { noise(0.5, 320, 0.10); tone(90, 0.4, 'triangle', 0.06, 55); },
  clack(power = 1) { noise(0.09, 2600, Math.min(0.22, 0.07 + power * 0.05)); tone(1180, 0.07, 'square', 0.03, 700); },
  sweep() { noise(0.16, 1500, 0.045); },
  score() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.11), i * 110)); },
  blank() { tone(392, 0.3, 'triangle', 0.09); setTimeout(() => tone(330, 0.4, 'triangle', 0.09), 150); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'triangle', 0.12), i * 140)); },
};
