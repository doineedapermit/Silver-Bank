// node tools/odds.mjs <machine> '{"burn":200,"drops":400,"opt":{"slot":5}}'
import fs from 'node:fs'; import { loadRapier } from './rapier-node.mjs'; import { play } from './play.mjs';
// add "rack":true to start from the pile players get
const id = process.argv[2], o = JSON.parse(process.argv[3] || '{}'); if (o.rack) o.rack = JSON.parse(fs.readFileSync(new URL(`../racks/${id}.json`, import.meta.url)));
console.log(JSON.stringify(play(await loadRapier(), id, o).r));
