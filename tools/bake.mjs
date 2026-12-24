// Plays each machine until its pile is in equilibrium and saves that as the starting rack, so new
// players meet a "worked-in" machine and nothing has to settle while they wait.
import fs from 'node:fs'; import { loadRapier } from './rapier-node.mjs'; import { play } from './play.mjs'; import { MACHINES, COIN } from '../src/machines.js';
const [, , only, burn = 260] = process.argv, R = await loadRapier(); fs.mkdirSync('racks', { recursive: true });
for (const m of MACHINES.filter(m => !only || only.split(',').includes(m.id))) {
  const { s } = play(R, m.id, { burn: +burn, drops: 1 }); if (m.gold) { const deck = s.coins.filter(c => c.type === 'g' && !c.paid).length; for (let k = deck; k < m.gold; k++) { const x = (Math.random() - .5) * 2 * (m.fw - 3), y = 2 + k * .4; s.add('g', { x, y, z: m.gutter - 4 + Math.random() * 5 }, { x: 0, y: 0, z: 0, w: 1 }) } }
  while (s.phase % (Math.PI * 2) > .06) s.step(); for (let k = 0; k < Math.round(m.period * 60) * 3; k++) s.step(); while (s.phase % (Math.PI * 2) > .06) s.step();
  s.phase %= Math.PI * 2; const rack = s.dump(); fs.writeFileSync(`racks/${m.id}.json`, JSON.stringify(rack)); console.log(m.id, rack.length, 'coins, gold', rack.filter(c => c[0]).length);
}
