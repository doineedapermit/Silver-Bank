import * as THREE from 'three';
import { startPhysics } from './physics.js';
import { MACHINES, COIN } from './machines.js';
import { Sim, DT, PH, PDEPTH, REST, CHZ, CUP, DROPY } from './sim.js';
import { createGfx } from './gfx.js';
import { buildCabinet } from './cabinet.js';
import { drawArt } from './art.js';
import { AU, A, play, setSound, quietLoops } from './audio.js';

const $ = id => document.getElementById(id), assets = window.ASSETS;   // filled in by the build: urls or inlined data
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { /* private mode or full: play on without saving */ } } };
const money = c => '$' + (c / 100).toFixed(2), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, buzz = p => { try { navigator.vibrate?.(p) } catch (e) { /* unsupported */ } };
const fail = (m, e) => { $('lt').textContent = m; console.error(e) };
AU.on = store.get('arcade-snd', true); AU.vol = store.get('arcade-vol', .8); AU.list = assets.sfx; AU.url = assets.sfxUrl;

const fontsReady = Promise.all(['400 40px "Lilita One"', '600 20px "Outfit Variable"'].map(f => document.fonts.load(f))).catch(() => {});
const rapierReady = startPhysics(assets.wasm); rapierReady.catch(() => {}); await fontsReady;

let gfx; try { gfx = createGfx($('cv')) } catch (e) { fail('This browser has 3D graphics (WebGL) turned off.', e); throw e }
let R; try { R = await rapierReady } catch (e) { fail('The physics engine did not load. Check your connection and reload.', e); throw e }

// ---------- state
const stage = $('stage'), { cam } = gfx;
let wallet = store.get('arcade-wallet', 2000), shown = wallet, sim = null, cab = null, cfg = null, stats = null, cur = 0, ready = false, acc = 0, aim = 0, aimV = 0, view = 0, viewTo = 0;
let flash = 0, party = 0, shake = 0, cupGlow = 0, slideG = 0, casc = 0, lastWin = -9, bumps = [], tiltUntil = -1, trayN = -1, trayT = [], lastCasc = -9, flying = [], clock = 0, picks = [];
const paused = () => document.hidden || $('lobby').classList.contains('on') || $('sheet').classList.contains('on');
const toast = t => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('on'), 2000) };
const tick = () => { A(); play('ui_click', { syn: 'tick', gain: .35, send: .05 }) };
const saveWallet = () => store.set('arcade-wallet', wallet);

// ---------- what the machine tells us
const on = (e, d) => {
  if (!ready) return;
  const pan = d?.x != null ? d.x / 22 : 0;
  if (e === 'land') {
    const s = Math.min(1, (d.dv - 4) / 80), far = Math.max(0, -d.z) / 60;
    if (d.tray) { play(trayN > 6 ? 'tray_pile' : 'tray_drop', { syn: 'cup', gain: .1 + .42 * s, pan, send: .25, rate: d.type === 'g' ? .88 : 1 }); trayT.push(clock) }
    else { const nm = d.type === 'g' ? 'coin_gold' : d.plate ? 'coin_steel' : 'coin_pile', o = { syn: d.plate ? 'deck' : 'clink', gain: .05 + .4 * s ** 1.2, lp: 1800 + s * 9000, pan, rate: d.chamber ? 1.1 : 1, send: .2 + far }; play(nm, o) }
  } else if (e === 'pay') payout(d);
  else if (e === 'house') play('coin_gutter', { syn: 'gutter', gain: .28, pan, lp: 1400 });
  else if (e === 'turn') play('tock', { gain: d.out ? .16 : .1, rate: d.out ? 1 : 1.15, send: .2 });
  else if (e === 'wheel') play('wheel_tick', { syn: 'tick', gain: .1, pan, send: .15 });
  else if (e === 'catch') play('wheel_tick', { syn: 'tick', gain: .28, rate: .85, pan });
  else if (e === 'release') play('coin_edge_roll', { syn: 'tick', gain: .15, pan, rate: 1.3 });
  else if (e === 'tick') play('wheel_tick', { syn: 'tick', gain: .13, rate: 1.6 });
  else if (e === 'cup') { cupGlow = 1; buzz(20); play('gate_chime', { syn: 'cup', gain: .5 }); if (d.meter < CUP.steps) { combo(`Bonus ${d.meter} of ${CUP.steps}`); play('win_small', { syn: 'cup', gain: .3, send: .2 }) } meter() }
  else if (e === 'shower') { combo('Coin shower!'); party = 4; flash = 1; play('win_big', { syn: 'cup', gain: .5, send: .2 }); play('jackpot_shower', { syn: 'cup', gain: .45, when: .4 }); play('guard_rails', { syn: 'tock', gain: .45, when: .2 }); buzz([40, 40, 40, 40, 90]); meter() }
};
const tmp = new THREE.Vector3();
function payout(c) {
  const g = c.type === 'g', x = Math.max(-sim.ew, Math.min(sim.ew, c.p1[0])); casc = clock - lastWin < 1.6 ? casc + 1 : 1; lastWin = clock; stats.best = Math.max(stats.best, casc);
  play('edge_tip', { syn: 'tick', gain: .22, pan: x / 40 }); gfx.sparks(x, .3, cfg.depth + .6, g ? 34 : 9, g, performance.now() / 1000); flash = Math.max(flash, g ? .8 : .3); buzz(g ? [20, 30, 20] : 8);
  if (!viewTo) { tmp.set(x, 0, cfg.depth).project(cam); const d = document.createElement('div'); d.className = 'pop' + (g ? ' g' : ''); d.textContent = g ? '+$1' : '+25¢'; d.style.left = (tmp.x * .5 + .5) * stage.clientWidth - 20 + 'px'; d.style.top = (-tmp.y * .5 + .5) * stage.clientHeight - 26 + 'px'; stage.append(d); setTimeout(() => d.remove(), 1000) }
  if (casc >= 4) combo(`Cascade ×${casc}`); if (casc === 6) { party = 2.4; buzz([30, 40, 30, 40, 60]) }
}
function combo(t) { const e = $('combo'); e.textContent = t; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go') }
function meter() { const m = $('meter'), n = sim ? sim.meter : 0;[...m.querySelectorAll('i')].forEach((e, i) => e.classList.toggle('on', i < n)); m.setAttribute('aria-label', `Bonus cup ${n} of ${CUP.steps}`) }
function ui() { $('wallet').textContent = money(shown); if (!stats) return; $('stPlayed').textContent = money(stats.played); $('stWon').textContent = money(stats.won); $('stN').textContent = stats.n; $('stBest').textContent = stats.best }

// ---------- what the player does
function setAim(x) { const m = cfg.fw - 1.6, q = Math.round(aim); aim = Math.max(-m, Math.min(m, x)); if (Math.round(aim) !== q && Math.abs(aim) < m) play('wheel_tick', { syn: 'tick', gain: .05, rate: 1.5, pan: aim / 22, send: .05 }) }
let lastDrop = -1;
function drop() {
  A(); if (!ready || paused() || clock - lastDrop < .22 || clock < tiltUntil) return; if (viewTo) look(0);
  if (wallet < cfg.denom) { toast(sim.trayCoins().length ? 'Collect your winnings to keep playing' : 'Out of money. Tap + for more play money.'); play('lose_soft', { syn: 'gutter', gain: .4 }); return }
  lastDrop = clock; wallet -= cfg.denom; shown -= cfg.denom; stats.played += cfg.denom; stats.n++; ui(); $('hint').classList.add('off');
  play('coin_insert', { syn: 'tock', gain: .5, pan: aim / 22, send: .2 }); play('coin_chute', { syn: 'tick', gain: .3, pan: aim / 22, when: .06 }); sim.drop(aim);
}
function bump() {
  A(); if (!ready || paused() || clock < tiltUntil) return; bumps = bumps.filter(t => clock - t < 5); bumps.push(clock); sim.bump(); play('bump', { syn: 'tock', gain: .7, send: .15 }); shake = calm ? 0 : 1; buzz(25);
  if (bumps.length >= 3) { bumps = []; tiltUntil = clock + 6; sim.trapUntil = sim.t + 6; $('tilt').hidden = false; $('drop').disabled = true; play('tilt_alarm', { syn: 'tock', gain: .6 }); buzz([80, 60, 80, 60, 80]) }
}
// skill stop: the shelf glides to a halt, rests, then starts again
const SK = { st: 'run', t: 0, from: 1 }, SKT = { run: ['Skill stop', 'hold the shelf'], slow: ['Slowing', 'tap to release'], stopped: ['Stopped', 'tap to release'], resume: ['Starting', '\u00a0'] };
function skill(st) { SK.st = st; SK.t = 0; SK.from = sim ? sim.speed : 1; $('stopL').textContent = SKT[st][0]; $('stopS').textContent = SKT[st][1]; $('stop').classList.toggle('on', st !== 'run') }
function skillTap() { A(); if (!ready || paused()) return; if (SK.st === 'run' || SK.st === 'resume') { skill('slow'); play('skill_stop', { syn: 'tock', gain: .45, rate: 1.4 }) } else { skill('resume'); play('tock', { gain: .25, rate: 1.2 }) } }
function skillStep(dt) {
  SK.t += dt; if (SK.st === 'slow') { const u = Math.min(1, SK.t / 1.6); sim.speed = SK.from * .5 * (1 + Math.cos(Math.PI * u)); if (u >= 1) { sim.speed = 0; skill('stopped') } }
  else if (SK.st === 'stopped') { if (SK.t >= 3) skill('resume') } else if (SK.st === 'resume') { const u = Math.min(1, SK.t / 1.2); sim.speed = SK.from + (1 - SK.from) * u * u; if (u >= 1) skill('run') }
}
// the money is yours the moment you tap; only the counter waits for the animation
function pick(c, delay = 0, quiet = false) {
  const p = c.p1.slice(), q = c.q1.slice(), val = sim.take(c); if (!val) return; wallet += val; stats.won += val; flying.push({ type: c.type, tint: c.tint, p, q, t: -delay, dx: (Math.random() - .5) * 4, spin: (Math.random() - .5) * 12 });
  picks.push([clock + delay + .42, val, quiet, c.type]);
}
function collect() { A(); if (!ready) return; const t = sim.trayCoins(); if (!t.length) return; t.forEach((c, i) => pick(c, Math.min(i, 30) * .03, i % 3 !== 0)); play('change_hopper', { syn: 'cup', gain: .4, send: .15 }); buzz(20); saveWallet(); save(); if (viewTo) setTimeout(() => look(0), 900) }
function look(v) { viewTo = v; $('back').hidden = !v; stage.classList.toggle('close-up', !!v); if (v) { A(); play('ui_switch', { syn: 'tick', gain: .3 }) } }

// ---------- camera: always frames the whole machine, whatever the window shape
const pose = [new THREE.Vector3(), new THREE.Vector3(), 30], close = [new THREE.Vector3(), new THREE.Vector3(), 30], va = new THREE.Vector3(), vb = new THREE.Vector3();
function fit(out, pts, elev, fov, m) {
  const dir = new THREE.Vector3(0, Math.sin(elev), Math.cos(elev)), at = new THREE.Vector3(0, 6, 10); let dist = 90; cam.fov = fov; cam.updateProjectionMatrix();
  for (let k = 0; k < 12; k++) { cam.position.copy(at).addScaledVector(dir, dist); cam.lookAt(at); cam.updateMatrixWorld(); let x = 0, lo = 9, hi = -9; for (const p of pts) { tmp.set(...p).project(cam); x = Math.max(x, Math.abs(tmp.x)); lo = Math.min(lo, tmp.y); hi = Math.max(hi, tmp.y) } const half = Math.tan(fov * Math.PI / 360) * dist, up = tmp.set(0, 1, 0).applyQuaternion(cam.quaternion); at.addScaledVector(up, (lo * m.b + hi * m.t) / (m.b + m.t) * half); dist *= Math.max(x / m.x, (hi - lo) / 2 / m.y) }
  out[0].copy(at).addScaledVector(dir, dist); out[1].copy(at); out[2] = fov;
}
function frame() {
  if (!cab) return; const f = cab.frame, a = cam.aspect, tall = a < .85;
  fit(pose, [...(tall ? f.sign : f.top), ...(tall ? f.narrow : f.wide), ...(tall ? f.tray : stage.clientHeight < 420 ? [] : f.trayWide)], tall ? .74 : .62, tall ? 32 : 28, { x: .985, y: .955, t: 1, b: 1 });
  const b = cab.trayBox, z0 = b.min.z, z1 = b.max.z; fit(close, [[b.min.x, b.max.y, z0], [b.max.x, b.max.y, z0], [b.min.x, b.max.y, z1], [b.max.x, b.max.y, z1]], 1.12, 30, { x: .93, y: .8, t: 1, b: 1 });
}
let wantTier = store.get('arcade-q', 'auto'), slow = [], drops = 0; const coarse = matchMedia('(pointer:coarse)').matches;
const setTier = t => { gfx.setTier(t); resize() };
function resize() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gfx.size(w, h); frame(); if (sim) draw(0, 1) }

// ---------- draw
const dummy = new THREE.Object3D(), col = new THREE.Color(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), GX = 52, GZ = 46, grid = new Float32Array(GX * GZ);
function draw(dt, al) {
  const now = performance.now() / 1000, ph = sim.phase - (1 - al) * DT * 2 * Math.PI / cfg.period * sim.speed, pf = sim.front(ph), { q: Q, g: Gd } = gfx.coins;
  cab.pusher.position.set(0, PH / 2, pf - PDEPTH / 2); sim.wheels.forEach((w, i) => { cab.wheels[i].rotation.z = w.a - (1 - al) * w.w * DT });
  aimV += (aim - aimV) * Math.min(1, dt * 16); cab.carriage.position.x = aimV; cab.cup.position.x = sim.cupX; cab.rails.forEach(r => { r.position.y = sim.railY });
  // coins buried in the pile sit in shade: find the top of the pile per square centimetre first
  grid.fill(-99); for (const c of sim.coins) { const p = c.p1; if (p[1] > 9) continue; const x = p[0] + 26 | 0, z = p[2] + 14 | 0; for (let i = x - 1; i <= x + 1; i++) for (let j = z - 1; j <= z + 1; j++) if (i >= 0 && j >= 0 && i < GX && j < GZ && p[1] > grid[j * GX + i]) grid[j * GX + i] = p[1] }
  let nq = 0, ng = 0; const put = (type, k, warm) => { col.setRGB(k, k * (1 - warm * .04), k * (1 - warm * .11)); if (type === 'g') { Gd.setMatrixAt(ng, dummy.matrix); Gd.setColorAt(ng++, col) } else { Q.setMatrixAt(nq, dummy.matrix); Q.setColorAt(nq++, col) } };
  for (const c of sim.coins) {
    const a = c.p0, b = c.p1; dummy.position.set(a[0] + (b[0] - a[0]) * al, a[1] + (b[1] - a[1]) * al, a[2] + (b[2] - a[2]) * al); dummy.quaternion.copy(qa.fromArray(c.q0)).slerp(qb.fromArray(c.q1), al); dummy.updateMatrix(); c.slot = c.type === 'g' ? ng : nq;
    const x = b[0] + 26 | 0, z = b[2] + 14 | 0, top = x >= 0 && z >= 0 && x < GX && z < GZ ? grid[z * GX + x] : b[1], deep = Math.min(1, Math.max(0, top - b[1] - .12) / .5); put(c.type, (.62 + c.tint * .4) * (1 - deep * .45), c.tint * c.tint);
  }
  flying = flying.filter(f => (f.t += dt) < .45); for (const f of flying) { const u = Math.max(0, f.t / .45), e = u * u * (3 - 2 * u); dummy.position.set(f.p[0] * (1 - e * .4) + f.dx * e, f.p[1] + 15 * e, f.p[2] + 5 * e); dummy.quaternion.fromArray(f.q); dummy.rotateX(f.spin * u); dummy.scale.setScalar(1 - .85 * e); dummy.updateMatrix(); dummy.scale.setScalar(1); put(f.type, 1.1, 0) }
  Q.count = nq; Gd.count = ng; for (const m of [Q, Gd]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true }
  // lamps
  flash = Math.max(0, flash - dt * 2); party = Math.max(0, party - dt); cupGlow = Math.max(0, cupGlow - dt * 1.4); const speed = party > 0 ? 11 : 2.6, [b0, b1] = cab.bulbCols;
  for (let i = 0; i < cab.path.length; i++) { const lit = Math.sin(i * 1.05 - now * speed) > .3; col.copy(i % 2 ? b0 : b1).multiplyScalar(lit ? 2.1 + flash * 2 : .45); cab.bulbs.setColorAt(i, col) } cab.bulbs.instanceColor.needsUpdate = true;
  const charged = sim.charge >= CUP.recharge; for (let i = 0; i < CUP.steps; i++) { col.set(i < sim.meter ? cfg.acc : '#ffffff').multiplyScalar(cupGlow > 0 ? 4 : i < sim.meter ? 2.2 : charged ? .35 + .3 * Math.sin(now * 4) : .08); cab.cupLamps.setColorAt(i, col) } cab.cupLamps.instanceColor.needsUpdate = true;
  cab.lamp.color.set(clock < tiltUntil ? '#551111' : cfg.acc).multiplyScalar(1.5 + .4 * Math.sin(now * 5)); cab.win.color.set(cfg.acc).multiplyScalar(.9 + flash * 2.4 + (party > 0 ? 1.5 : 0)); cab.led.color.copy(cab.ledCol).multiplyScalar(1.25 + flash + (party > 0 ? .8 + .6 * Math.sin(now * 14) : 0)); cab.art.emissiveIntensity = .22 + flash * .15;
  // camera
  shake = Math.max(0, shake - dt * 3.4); view += (viewTo - view) * Math.min(1, dt * 5); if (calm) view = viewTo; const e = view * view * (3 - 2 * view), s = shake * shake * .7;
  cam.position.lerpVectors(pose[0], close[0], e); cam.position.x += (Math.random() - .5) * s; cam.position.y += (Math.random() - .5) * s; va.lerpVectors(pose[1], close[1], e); cam.fov = pose[2] + (close[2] - pose[2]) * e; cam.updateProjectionMatrix(); cam.lookAt(va); gfx.render(now);
}
function hud(dt) {
  if (AU.loops.slide) { slideG += (Math.min(.45, sim.slide / 380) - slideG) * Math.min(1, dt * 6); AU.loops.slide.gain.value = slideG; AU.loops.motor.gain.value = .03 + .12 * sim.speed }
  for (let i = 0; i < picks.length;) if (picks[i][0] <= clock) { const [, v, quiet, t] = picks.splice(i, 1)[0]; shown += v; ui(); const w = $('wal'); w.classList.remove('up'); void w.offsetWidth; w.classList.add('up'); if (!quiet) play(t === 'g' ? 'coin_gold' : 'coin_pile', { syn: 'clink', gain: .3, rate: 1.1, send: .1 }) } else i++;
  if (!picks.length && shown !== wallet) { shown = wallet; ui() }
  const t = sim.trayCoins(), n = t.length; if (n !== trayN) { trayN = n; $('collect').hidden = !n; $('trayVal').textContent = money(t.reduce((a, c) => a + COIN[c.type].val, 0)) }
  trayT = trayT.filter(x => clock - x < .6); if (trayT.length > 4 && clock - lastCasc > 1.5) { lastCasc = clock; play('tray_cascade', { syn: 'cup', gain: .45, send: .2 }) }
  if (!$('tilt').hidden && clock >= tiltUntil) { $('tilt').hidden = true; $('drop').disabled = false }
  $('phase').style.transform = `scaleX(${(Math.sin(sim.phase) + 1) / 2})`;
}

// ---------- machines
const save = () => { if (!sim || !ready) return; store.set('cpa2-m-' + cfg.id, sim.save()); store.set('cpa2-s-' + cfg.id, stats); saveWallet() };
let going = 0;
async function go(i, fresh = false) {
  i = (i + MACHINES.length) % MACHINES.length; const me = ++going, m = MACHINES[i]; if (!fresh) save(); ready = false; $('lName').textContent = m.name; $('lt').textContent = 'Switching on'; $('load').classList.remove('off');
  const saved = fresh ? null : store.get('cpa2-m-' + m.id, null); let rack; try { rack = saved?.v === 2 ? null : await assets.rack(m.id) } catch (e) { fail('This machine did not load. Check your connection and try again.', e); return }
  await new Promise(r => setTimeout(r, 30)); if (me !== going) return;
  cab?.dispose(); sim?.free(); cur = i; cfg = m; store.set('arcade-cur', m.id); stats = { played: 0, won: 0, n: 0, best: 0, ...store.get('cpa2-s-' + m.id, {}) };
  sim = new Sim(R, m, on); if (rack) sim.load(rack); else sim.restore(saved); cab = buildCabinet(gfx, sim); Object.assign(window, window.DEBUG ? { sim, cab, gfx } : {});
  for (let k = 0; k < 12; k++) sim.step(); if (rack) for (const c of sim.trayCoins()) sim.take(c);   // a fresh rack starts with an empty tray
  aim = aimV = 0; casc = 0; picks = []; flying = []; shown = wallet; trayN = -1; tiltUntil = -1; bumps = []; $('tilt').hidden = true; $('drop').disabled = false; skill('run'); look(0); view = 0;
  document.documentElement.style.setProperty('--acc', m.acc); $('mTitle').textContent = $('sName').textContent = m.name; $('mSub').textContent = `${m.denom >= 100 ? '$1' : '25¢'} a drop`; $('sTag').textContent = m.tag; $('cost').textContent = m.denom >= 100 ? '$1' : '25¢';
  $('cupTxt').textContent = `${m.straight ? 'It slides from side to side. ' : ''}Land a coin in it five times for a coin shower. It recharges over ${CUP.recharge} drops.`; ui(); meter(); frame(); await gfx.renderer.compileAsync(gfx.scene, cam); if (me !== going) return;
  acc = 0; last = performance.now(); ready = true; draw(0, 1); $('load').classList.add('off');
}

// ---------- loop: fixed 60 Hz physics, drawn at whatever rate the screen runs
let last = performance.now(), saveT = 0, asleep = false;
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (t - last) / 1000); last = t; const p = paused();
  if (p !== asleep) { asleep = p; quietLoops(p); if (p) save() } if (!ready || p) return;
  clock += dt; skillStep(dt); acc += dt; let n = 0; while (acc >= DT && n < 4) { sim.step(); acc -= DT; n++ } if (n === 4) acc = Math.min(acc, DT);
  draw(dt, Math.min(1, acc / DT)); hud(dt); saveT += dt; if (saveT > 5) { saveT = 0; save() }
  if (wantTier === 'auto' && gfx.tier < 2 && slow.push(dt) >= 90) { const s = slow.sort((a, b) => a - b)[45]; slow = []; if (s > .024 && drops < 2) { drops++; setTier(gfx.tier + 1) } }
}

// ---------- input
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -CHZ), hit = new THREE.Vector3(); let down = null;
const cast = e => { const r = stage.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam) }, aimAt = e => { cast(e); if (ray.ray.intersectPlane(plane, hit)) setAim(hit.x) };
const cv = $('cv');
cv.addEventListener('pointerdown', e => {
  if (!ready) return; A(); cast(e);
  if (viewTo) { const { q, g } = gfx.coins, h = ray.intersectObjects([q, g], false).find(h => { const c = sim.coins.find(c => c.slot === h.instanceId && (c.type === 'g') === (h.object === g)); return c?.paid && (h.coin = c) }); if (h) { pick(h.coin); saveWallet() } return }
  if (ray.ray.intersectBox(cab.trayBox, hit)) { look(1); return } down = { x: e.clientX, y: e.clientY, moved: false }; aimAt(e); cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => { if (!down) return; if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true; aimAt(e) });
cv.addEventListener('pointerup', () => { if (down && !down.moved) { aimV = aim; drop() } down = null }); cv.addEventListener('pointercancel', () => { down = null });
$('drop').onclick = drop; $('bump').onclick = bump; $('stop').onclick = skillTap; $('collect').onclick = collect; $('back').onclick = () => look(0); for (const b of document.querySelectorAll('.key')) b.addEventListener('mousedown', e => e.preventDefault());
let thumbs = null; const panel = (id, open) => { const e = $(id); e.classList.toggle('on', open); e.inert = !open; $('app').inert = open; if (open) e.querySelector('.ib').focus({ preventScroll: true }) };
function lobby() { thumbs ??= MACHINES.map(m => drawArt(m, 360).toDataURL('image/jpeg', .8)); $('grid').innerHTML = MACHINES.map((m, i) => `<button class="mc${m.special ? ' gold' : ''}${i === cur ? ' cur' : ''}" data-i="${i}"><img alt="" src="${thumbs[i]}"><div><b>${m.name}</b><span><em>${m.denom >= 100 ? '$1' : '25¢'}</em> · ${m.tag}</span></div></button>`).join(''); panel('lobby', true) }
$('grid').onclick = e => { const b = e.target.closest('.mc'); if (!b) return; tick(); panel('lobby', false); if (+b.dataset.i !== cur) go(+b.dataset.i) };
$('lobbyBtn').onclick = $('nameBtn').onclick = () => { tick(); lobby() }; $('lobbyClose').onclick = () => { tick(); panel('lobby', false) }; $('prev').onclick = () => { tick(); go(cur - 1) }; $('next').onclick = () => { tick(); go(cur + 1) };
$('gear').onclick = () => { tick(); panel('sheet', true) }; $('sheetClose').onclick = () => panel('sheet', false); $('sheet').onclick = e => { if (e.target.id === 'sheet') panel('sheet', false) };
$('addCash').onclick = () => { A(); wallet += 1000; shown += 1000; saveWallet(); ui(); toast('Added $10 of play money'); play('change_hopper', { syn: 'cup', gain: .45, send: .2 }) };
const seg = (id, v, fn) => { const el = $(id), set = v => el.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.v === String(v)); b.setAttribute('aria-pressed', b.dataset.v === String(v)) }); set(v); el.onclick = e => { const b = e.target.closest('button'); if (b) { set(b.dataset.v); fn(b.dataset.v); tick() } } };
const auto = () => wantTier === 'auto' ? (coarse ? 1 : 0) : +wantTier;
seg('sndSeg', AU.on ? 1 : 0, v => { A(); setSound(v === '1'); store.set('arcade-snd', AU.on) }); seg('gfxSeg', wantTier, v => { wantTier = v; store.set('arcade-q', v); drops = 0; slow = []; setTier(auto()) });
$('vol').value = AU.vol * 100; $('vol').oninput = e => { setSound(AU.on, e.target.value / 100); store.set('arcade-vol', AU.vol) };
$('rackBtn').onclick = () => { panel('sheet', false); const won = sim.trayCoins().reduce((a, c) => a + COIN[c.type].val, 0); wallet += won; stats.won += won; store.set('cpa2-s-' + cfg.id, stats); saveWallet(); store.set('cpa2-m-' + cfg.id, null); go(cur, true) };
$('walletBtn').onclick = () => { wallet = shown = 2000; picks = []; saveWallet(); ui(); toast('Wallet reset to $20') };
addEventListener('keydown', e => {
  const c = e.code; if (paused()) { if (c === 'Escape') { panel('lobby', false); panel('sheet', false) } return } if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ((c === 'Enter' || c === 'Space') && e.target.closest?.('button:not(.key)')) return; const move = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[c]; if (move) { e.preventDefault(); if (ready) setAim(aim + move * .9); return } if (e.repeat) { if (c === 'Space') e.preventDefault(); return }
  const act = { Space: skillTap, Enter: drop, ArrowDown: drop, KeyS: drop, KeyB: bump, KeyC: collect, KeyP: () => look(viewTo ? 0 : 1), Escape: () => look(0), KeyQ: () => go(cur - 1), KeyE: () => go(cur + 1), KeyL: lobby }[c]; if (act) { e.preventDefault(); act() }
});
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); AU.ctx?.suspend() } else { AU.ctx?.resume(); last = performance.now() } });

gfx.setTier(auto()); new ResizeObserver(resize).observe(stage);
await go(Math.max(0, MACHINES.findIndex(m => m.id === store.get('arcade-cur', 'silver')))); requestAnimationFrame(loop); setTimeout(() => $('hint').classList.add('off'), 9000);
if (window.DEBUG) window.game = { go, drop, collect, save, look, setAim, get wallet() { return wallet }, get ready() { return ready }, get sim() { return sim }, get cur() { return cur }, get stats() { return stats }, AU, MACHINES, cam, loopOff() { ready = false } };
