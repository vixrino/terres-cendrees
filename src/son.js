let ctx = null, maitre = null, bruit = null;
export let muet = false;

export function initSon() {
  if (ctx) return;
  try {
    ctx = new AudioContext();
    maitre = ctx.createGain();
    maitre.gain.value = 0.5;
    maitre.connect(ctx.destination);
    bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = bruit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) {
    ctx = null;
  }
}

export function basculeMuet() {
  muet = !muet;
  if (maitre) maitre.gain.value = muet ? 0 : 0.5;
  return muet;
}

function souffle(dur, freq, q, vol, glisse = 1, type = "bandpass") {
  if (!ctx) return;
  const t = ctx.currentTime;
  const s = ctx.createBufferSource();
  s.buffer = bruit;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * glisse), t + dur);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(maitre);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur);
}

function ton(dur, f0, f1, vol, type = "sine", delai = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delai;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(maitre);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const son = {
  coup: () => souffle(0.18, 2400, 1.2, 0.35, 0.3),
  touche: () => { souffle(0.12, 900, 0.8, 0.5, 0.4); ton(0.12, 180, 60, 0.3, "square"); },
  lourd: () => { souffle(0.5, 400, 0.7, 0.8, 0.2, "lowpass"); ton(0.4, 90, 30, 0.5, "sine"); },
  roulade: () => souffle(0.25, 600, 0.6, 0.25, 0.5),
  feu: () => { souffle(0.5, 1200, 0.5, 0.35, 0.3); ton(0.3, 300, 120, 0.1, "sawtooth"); },
  explosion: () => { souffle(0.9, 300, 0.5, 0.9, 0.15, "lowpass"); ton(0.6, 70, 25, 0.5); },
  glace: () => { souffle(0.8, 5000, 3, 0.25, 0.5); ton(0.6, 1800, 900, 0.06, "triangle"); },
  blink: () => { ton(0.25, 300, 1600, 0.12, "triangle"); souffle(0.3, 3000, 2, 0.15, 0.5); },
  soin: () => { ton(0.5, 523, 523, 0.12, "triangle"); ton(0.5, 659, 659, 0.1, "triangle", 0.08); ton(0.7, 784, 784, 0.1, "triangle", 0.16); },
  grace: () => { ton(1.2, 392, 392, 0.1, "sine"); ton(1.2, 587, 587, 0.08, "sine", 0.15); ton(1.6, 784, 784, 0.07, "sine", 0.3); },
  mort: () => { ton(2.5, 110, 55, 0.4, "sawtooth"); ton(2.5, 116, 58, 0.3, "sawtooth"); souffle(2, 200, 0.5, 0.4, 0.5, "lowpass"); },
  victoire: () => { [262, 330, 392, 523].forEach((f, i) => ton(1.8, f, f, 0.12, "triangle", i * 0.12)); },
  runes: () => ton(0.15, 1200, 1800, 0.06, "triangle"),
  vide: () => ton(0.1, 200, 150, 0.08, "square"),
  boss: () => { ton(2, 55, 50, 0.4, "sawtooth"); souffle(2, 150, 0.5, 0.5, 0.6, "lowpass"); },
};

// petite nappe sombre pendant les combats de boss
let nappe = null;
export function musiqueBoss(on) {
  if (!ctx) return;
  if (on && !nappe) {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 2);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 500;
    const os = [55, 55.4, 82.4, 65.4].map((fr, i) => {
      const o = ctx.createOscillator();
      o.type = i < 2 ? "sawtooth" : "triangle";
      o.frequency.value = fr;
      o.connect(f);
      o.start();
      return o;
    });
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 0.15;
    lg.gain.value = 300;
    lfo.connect(lg).connect(f.frequency);
    lfo.start();
    f.connect(g).connect(maitre);
    nappe = { g, os: [...os, lfo] };
  } else if (!on && nappe) {
    const n = nappe;
    nappe = null;
    n.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
    setTimeout(() => n.os.forEach((o) => o.stop()), 1600);
  }
}
