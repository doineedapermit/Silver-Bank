// Plays a machine with a random-aim player until the pile is in equilibrium, then keeps score.
import { Sim, PH } from '../src/sim.js'; import { MACHINES, COIN } from '../src/machines.js';
export function play(R, id, { burn = 400, drops = 600, opt = {}, rack = null, ms = 1e9, wait = 75 } = {}) {
  let cfg = { ...MACHINES.find(m => m.id === id), ...opt }; cfg.gutter = cfg.depth - cfg.slot; const n = { payN: 0, houseN: 0, pay: 0, bonus: 0, cups: 0, showers: 0, spent: 0 }; let on = false, firstWin = null, i = 0, dry = 0, maxDry = 0;
  const s = new Sim(R, cfg, (e, d) => { if (!on) return; if (e === 'pay') { n.payN++; n.pay += COIN[d.type].val; firstWin ??= i; maxDry = Math.max(maxDry, dry); dry = 0 } if (e === 'house') n.houseN++; if (e === 'cup') n.cups++; if (e === 'shower') n.showers++ });
  const run = k => { while (k--) s.step(); for (const c of s.trayCoins()) if (c.p1[1] < -5) s.take(c) };
  const drop = () => { s.drop((Math.random() - .5) * 2 * (cfg.fw - 1.6)); if (on) n.spent += cfg.denom; run(wait) };
  if (rack) s.load(rack); else { s.stack(3); run(600); for (let k = 0; k < burn; k++) drop() }
  on = true; const t0 = Date.now(), n0 = s.coins.length; for (i = 1; i <= drops && Date.now() - t0 < ms; i++) { dry++; drop() } i--;
  const share = n.payN / Math.max(1, n.payN + n.houseN);
  return { s, cfg, r: { id, ...opt, drops: i, share: +share.toFixed(3), est: +(share * (1 + n.cups * (cfg.coin === 'g' ? 2 : 3.8) / i)).toFixed(3), rtp: +(n.pay / n.spent).toFixed(2), firstWin, maxDry, cups: n.cups, showers: n.showers, house: n.houseN, coins: [n0, s.coins.length], deck: s.coins.filter(c => c.p1[1] < PH && !c.paid).length, rescues: s.rescues || 0, msPerStep: +((Date.now() - t0) / i / wait).toFixed(2) } };
}
