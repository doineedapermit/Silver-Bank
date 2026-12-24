// Recorded samples layered over a small synth, so there is sound even before (or without) the downloads.
export const AU = { ctx: null, on: true, vol: .8, voices: 0, bufs: {}, S: {}, loops: {}, list: [], url: f => 'sfx/' + f };
export function A() { if (!AU.ctx) { try { init() } catch (e) { return null } } if (AU.ctx.state === 'suspended' && !document.hidden) AU.ctx.resume(); return AU.ctx }
const live = () => AU.on && AU.ctx && AU.ctx.state === 'running' ? AU.ctx : null;
function init() {
  const ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); AU.ctx = ac;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = .002; comp.release.value = .2;
  AU.master = ac.createGain(); AU.master.gain.value = AU.on ? AU.vol : 0; comp.connect(AU.master).connect(ac.destination);
  AU.bus = ac.createGain(); AU.bus.connect(comp); AU.loopBus = ac.createGain(); AU.loopBus.connect(AU.bus);
  const rev = ac.createConvolver(); rev.buffer = room(ac, .9); const wet = ac.createGain(); wet.gain.value = .2; AU.send = ac.createGain(); AU.send.connect(rev).connect(wet).connect(comp);
  synth(ac); load(ac);
}
function room(ac, dur) { const sr = ac.sampleRate, n = sr * dur | 0, b = ac.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .35 * t / dur); d[i] = lp * Math.pow(1 - i / n, 3) * (t < .01 ? t / .01 : 1) * .7 } for (const [t, g] of [[.006, .45], [.011, .32], [.019, .26], [.031, .18]]) d[(t * sr * (ch ? 1.09 : 1)) | 0] += g } return b }
function modal(ac, modes, dur, click = 0) {
  const sr = ac.sampleRate, n = sr * dur | 0, b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
  for (const [f, dc, a] of modes) { const w = 2 * Math.PI * f / sr, k = Math.exp(-1 / (dc * sr)); let e = a; for (let i = 0; i < n; i++) { d[i] += e * Math.sin(w * i); e *= k } }
  if (click) { let p = 0; for (let i = 0; i < sr * .008; i++) { const x = Math.random() * 2 - 1; d[i] += click * (x - p) * Math.exp(-i / (sr * .0012)); p = x } }
  let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] /= m || 1; return b;
}
function synth(ac) {
  const R = (a, b) => a + Math.random() * (b - a), B = AU.bufs, disc = [1, 1.594, 2.136, 2.296, 2.653, 2.917];
  B.clink = [...Array(4)].map(() => { const f = R(2150, 3300); return modal(ac, disc.map((r, k) => [f * r, R(.12, .28) / (1 + k * .35), [1, .8, .55, .5, .38, .3][k]]), .4, .5) });
  B.deck = [...Array(3)].map(() => { const f = R(1900, 2700); return modal(ac, [[R(380, 520), .05, .9], ...disc.slice(0, 4).map((r, k) => [f * r, .1 / (1 + k * .4), .6 - k * .1])], .3, .7) });
  B.cup = [...Array(3)].map(() => { const f = R(1050, 1300); return modal(ac, [[f, .4, 1], [f * 1.62, .3, .6], [f * 2.31, .2, .45], [620, .12, .5]], .7, .8) });
  B.tick = [modal(ac, [[3300, .01, 1], [5500, .007, .6], [1600, .018, .45]], .06, .9)]; B.tock = [modal(ac, [[170, .07, 1], [395, .045, .5], [880, .02, .3]], .25, .35)]; B.gutter = [modal(ac, [[140, .12, 1], [300, .07, .5]], .35, .5)];
}
async function load(ac) {
  const get = async f => { try { const b = await ac.decodeAudioData(await (await fetch(AU.url(f))).arrayBuffer()); (AU.S[f.replace(/(_\d+)?\.mp3$/, '')] ??= []).push(b) } catch (e) { /* the synth covers for a missing file */ } };
  await Promise.all(AU.list.filter(f => !f.includes('_loop')).map(get)); await Promise.all(AU.list.filter(f => f.includes('_loop')).map(get));
  const loop = (name, gain) => { const b = AU.S[name]; if (!b) return null; const s = ac.createBufferSource(); s.buffer = b[0]; s.loop = true; const g = ac.createGain(); g.gain.value = gain; s.connect(g).connect(AU.loopBus); s.start(); return g };
  AU.loops.motor = loop('motor_loop', .15); AU.loops.slide = loop('coin_slide_loop', 0); AU.loops.room = loop('arcade_ambience_loop', .09);
}
export function play(name, o = {}) {
  const ac = live(); if (!ac || AU.voices > 30) return false; const arr = AU.S[name] || AU.bufs[o.syn || name]; if (!arr) return false;
  const s = ac.createBufferSource(); s.buffer = arr[Math.random() * arr.length | 0]; s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - .5) * .07); let n = s;
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = .4; n.connect(f); n = f }
  const g = ac.createGain(); g.gain.value = o.gain ?? .5; n.connect(g); let out = g;
  if (o.pan != null && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); out = p }
  out.connect(AU.bus); if ((o.send ?? .3) > 0) { const sg = ac.createGain(); sg.gain.value = o.send ?? .3; out.connect(sg).connect(AU.send) }
  AU.voices++; s.onended = () => AU.voices--; s.start(ac.currentTime + (o.when || 0)); return true;
}
export function setSound(on, vol = AU.vol) { AU.on = on; AU.vol = vol; if (AU.master) AU.master.gain.setTargetAtTime(on ? vol : 0, AU.ctx.currentTime, .05) }
export function quietLoops(q) { if (AU.loopBus) AU.loopBus.gain.setTargetAtTime(q ? 0 : 1, AU.ctx.currentTime, .08) }
