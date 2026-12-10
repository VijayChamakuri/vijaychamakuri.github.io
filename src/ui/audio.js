// Every sound in the room is synthesised here. No audio files.

let ctx = null, master = null, rainGain = null, humGain = null, on = false, carOsc = null, carGain = null;

function noiseBuffer(ac, seconds = 2) {
  const b = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  return b;
}

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);

  // Rain: brown noise through a band-pass.
  const rain = ctx.createBufferSource(); rain.buffer = noiseBuffer(ctx, 3); rain.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.4;
  rainGain = ctx.createGain(); rainGain.gain.value = 0;
  rain.connect(bp).connect(rainGain).connect(master); rain.start();

  // Room tone: PC fans and a fridge somewhere.
  const hum = ctx.createBufferSource(); hum.buffer = noiseBuffer(ctx, 2); hum.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
  humGain = ctx.createGain(); humGain.gain.value = 0.12;
  hum.connect(lp).connect(humGain).connect(master); hum.start();
  const tone = ctx.createOscillator(); tone.frequency.value = 118; const tg = ctx.createGain(); tg.gain.value = 0.006;
  tone.connect(tg).connect(master); tone.start();
}

export const audio = {
  get on() { return on; },
  toggle() {
    init();
    if (!ctx) return false;
    on = !on;
    if (ctx.state === 'suspended') ctx.resume();
    master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.2);
    return on;
  },
  setRain(level) { if (rainGain) rainGain.gain.setTargetAtTime(level * 0.35, ctx.currentTime, 0.5); },
  key() {
    if (!on) return;
    const s = ctx.createBufferSource(); s.buffer = noiseBuffer(ctx, 0.04);
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2200 + Math.random() * 1500;
    const g = ctx.createGain(); g.gain.value = 0.25;
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    s.connect(f).connect(g).connect(master); s.start();
  },
  clink() {
    if (!on) return;
    [1320, 1975].forEach((fq, i) => {
      const o = ctx.createOscillator(); o.frequency.value = fq; const g = ctx.createGain();
      g.gain.setValueAtTime(0.08 / (i + 1), ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + 0.7);
    });
  },
  click() {
    if (!on) return;
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 90; const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);
    o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + 0.06);
  },
  // North American ring: 440 + 480 Hz, two seconds on, four off. We only ring twice.
  ring(times = 2) {
    if (!on) return;
    for (let r = 0; r < times; r++) {
      const t0 = ctx.currentTime + r * 3;
      [440, 480].forEach((fq) => {
        const o = ctx.createOscillator(); o.frequency.value = fq; const g = ctx.createGain();
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.05, t0 + 0.05);
        g.gain.setValueAtTime(0.05, t0 + 1.6); g.gain.linearRampToValueAtTime(0, t0 + 1.7);
        o.connect(g).connect(master); o.start(t0); o.stop(t0 + 1.8);
      });
    }
  },
  engine(speed) {
    if (!on) { if (carGain) carGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); return; }
    if (!carOsc) {
      carOsc = ctx.createOscillator(); carOsc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      carGain = ctx.createGain(); carGain.gain.value = 0;
      carOsc.connect(lp).connect(carGain).connect(master); carOsc.start();
    }
    carOsc.frequency.setTargetAtTime(80 + speed * 1400, ctx.currentTime, 0.08);
    carGain.gain.setTargetAtTime(speed > 0 ? 0.03 : 0, ctx.currentTime, 0.15);
  },
};
