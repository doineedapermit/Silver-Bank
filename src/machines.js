// The 13 machines. Units: centimetres, grams, seconds.
export const COIN = { q: { r: 1.213, h: .175, m: 5.67, val: 25 }, g: { r: 1.325, h: .2, m: 8.1, val: 100 } };

const TWIN = { wheels: [{ x: -8.5, y: 19, r: 5.9, dir: 1 }, { x: 8.5, y: 19, r: 5.9, dir: -1 }], pins: [[11.2, [-14, -9.5, -5, 5, 9.5, 14]], [13.4, [-11.75, -7.25, -2.5, 2.5, 7.25, 11.75]]] };
const TRI = { wheels: [{ x: -11.4, y: 19, r: 4, dir: 1 }, { x: 0, y: 21.4, r: 4, dir: -1 }, { x: 11.4, y: 19, r: 4, dir: 1 }], pins: [[11.2, [-14, -9.5, -5, 0, 5, 9.5, 14]], [13.6, [-5, 5]]] };
const BIG = { wheels: [{ x: 0, y: 19, r: 6.6, dir: 1 }], pins: [[11.2, [-14, -9.5, -5, 5, 9.5, 14]], [17, [-15.6, -11, 11, 15.6]]] };
const FOREST = { wheels: [], pins: [...Array(6)].map((_, k) => [12.2 + k * 2.6, [...Array(k % 2 ? 7 : 8)].map((_, i) => -15 + (k % 2 ? 2.14 : 0) + i * 4.29)]) };
const STRAIGHT = { wheels: [], pins: [] };

// fw: half width of the shelf · flare: how far the deck widens · depth: where the edge is
// slot: length of the open gutter at each side. This sets the odds: longer gutters keep more coins.
// cover: optional share of that gutter to plate over
export const MACHINES = [
  { id: 'silver', name: 'Silver Cascade', tag: 'The classic: twin skill wheels.', lay: TWIN, cab: '#6a2fc4', acc: '#ffc612', art: ['#ffe36a', '#ff8a2a', '#d61f7c', '#4a1d8f'], motif: 'pot', bulbs: ['#ffe9b0', '#ffcf3a'], diff: 1, fw: 18, flare: 3, depth: 22, slot: 7.1 },
  { id: 'clover', name: 'Lucky Clover', tag: 'Three little wheels to steer your coins.', lay: TRI, cab: '#17804a', acc: '#f5d142', art: ['#eaffb0', '#7ed957', '#1f8a4c', '#0b3d23'], motif: 'clover', bulbs: ['#f6ffd0', '#9dff6a'], diff: 1, fw: 16, flare: 2, depth: 21, slot: 4.5 },
  { id: 'neon', name: 'Neon Nights', tag: 'Straight drop: every coin lands right where you aim.', lay: STRAIGHT, cab: '#16163a', acc: '#25f4ee', art: ['#ff4fd8', '#7a2cff', '#1b0f45', '#05040f'], motif: 'star', bulbs: ['#25f4ee', '#ff4fd8'], diff: 2, fw: 19, flare: 1.5, depth: 23, slot: 5.7 },
  { id: 'ruby', name: 'Ruby Rush', tag: 'A fast pusher: short, quick shoves.', lay: TWIN, cab: '#9e1027', acc: '#ffd1d8', art: ['#ffd0d6', '#ff4d6d', '#a3122a', '#3d0610'], motif: 'gem', bulbs: ['#ffd0d6', '#ff4d6d'], period: 3.4, stroke: 4.6, diff: 2, fw: 17, flare: 3, depth: 21, slot: 5.6 },
  { id: 'ocean', name: 'Deep Treasure', tag: 'No wheels, just a forest of chrome pins.', lay: FOREST, cab: '#0b5d7a', acc: '#ffcf5a', art: ['#b8f6ff', '#2ec4e6', '#0b5d7a', '#031f2b'], motif: 'wave', bulbs: ['#b8f6ff', '#ffcf5a'], diff: 2, fw: 18, flare: 1.5, depth: 23, slot: 4.2 },
  { id: 'thunder', name: 'Thunder Vault', tag: 'One huge wheel that spins twice as fast.', lay: BIG, cab: '#1d1d21', acc: '#ffe14d', art: ['#fff6a8', '#ffd21a', '#3a3a3a', '#0d0d0e'], motif: 'bolt', bulbs: ['#fff6a8', '#ffd21a'], wheelSpeed: 1.9, diff: 3, fw: 18, flare: 3, depth: 22, slot: 5.1 },
  { id: 'candy', name: 'Candy Drop', tag: 'Straight drop, slow and sweet, extra gold.', lay: STRAIGHT, cab: '#e8679f', acc: '#8be9ff', art: ['#fff0f7', '#ffb3d6', '#ff7eb6', '#a23d7a'], motif: 'candy', bulbs: ['#ffffff', '#8be9ff'], period: 5.6, gold: 10, diff: 1, fw: 16, flare: 3.5, depth: 21, slot: 6.2 },
  { id: 'midnight', name: 'Midnight Jackpot', tag: 'Long, slow strokes and big avalanches.', lay: TWIN, cab: '#151c4a', acc: '#c9b6ff', art: ['#e7e2ff', '#8f7bff', '#2a2f7a', '#080a1f'], motif: 'moon', bulbs: ['#e7e2ff', '#8f7bff'], stroke: 6, period: 6, diff: 2, fw: 18, flare: 2, depth: 24, slot: 6.5 },
  { id: 'cosmic', name: 'Cosmic Coins', tag: 'Three wheels in orbit.', lay: TRI, cab: '#3b1a6b', acc: '#7dffb2', art: ['#ffd4a8', '#ff6ad5', '#5a2ca0', '#10061f'], motif: 'planet', bulbs: ['#7dffb2', '#ff6ad5'], diff: 2, fw: 17, flare: 3, depth: 22, slot: 5.1 },
  { id: 'dragon', name: 'Dragon Hoard', tag: 'Straight drop, longer gutters, a fierce pile.', lay: STRAIGHT, cab: '#6e1a0a', acc: '#ffb020', art: ['#ffe3a0', '#ff8a1a', '#c2321a', '#2a0805'], motif: 'flame', bulbs: ['#ffe3a0', '#ff8a1a'], diff: 3, fw: 18, flare: 2.5, depth: 22, slot: 6.6 },
  { id: 'frost', name: 'Frost Bite', tag: 'Icy deck: coins slide much further.', lay: FOREST, cab: '#2c6e9e', acc: '#e9f7ff', art: ['#ffffff', '#bfe9ff', '#5aa9dd', '#173a5c'], motif: 'snow', bulbs: ['#ffffff', '#bfe9ff'], fric: .07, diff: 3, fw: 18, flare: 3, depth: 23, slot: 4 },
  { id: 'desert', name: 'Desert Gold Rush', tag: 'One big wheel, gold buried in the dunes.', lay: BIG, cab: '#a3602a', acc: '#ffe6a8', art: ['#fff1c9', '#ffc46b', '#d9822b', '#5b2e10'], motif: 'cactus', bulbs: ['#fff1c9', '#ffc46b'], gold: 9, diff: 2, fw: 19, flare: 2, depth: 22, slot: 3.8 },
  { id: 'gold', name: 'Golden Vault', tag: 'Dollar coins only: $1 a drop, $1 for every coin over the edge.', lay: STRAIGHT, cab: '#151310', acc: '#e8b84a', art: ['#fff3c4', '#f5c84c', '#9a6b12', '#1a1206'], motif: 'vault', bulbs: ['#fff3c4', '#f5c84c'], coin: 'g', gold: 0, special: true, diff: 2, fw: 17, flare: 2.5, depth: 22, slot: 5 },
];
for (const m of MACHINES) {
  m.period ??= 4.8; m.stroke ??= 5; m.slot ??= 4; m.fric ??= .16; m.coin ??= 'q'; m.gold ??= 5; m.wheelSpeed ??= 1.1; m.cover ??= 0; m.grip ??= .3; m.bead ??= .16;
  m.denom = COIN[m.coin].val; m.gutter = m.depth - m.slot; m.straight = !m.lay.wheels.length && !m.lay.pins.length;
}
