// The machine itself: physics, bonus cup, payouts. No DOM, no rendering, no wall-clock time,
// so tools/ can play thousands of coins through exactly the code the browser runs.
import { COIN } from './machines.js';

export const PH = 3.2, PDEPTH = 26, REST = 8, WALLZ = -13, CHZ = -12.55, CHB = 8.2, DROPY = 27.2, CUPY = 9.4;
export const DT = 1 / 60;
export const TRAY = { floor: -11.5, top: -6.6, z0: 1.0, z1: 10.5 };   // z measured from the edge
export const CUP = { w: 1.7, recharge: 8, steps: 5, showerQ: 10, showerG: 5 };
// skill-wheel slots as [depth from rim, angle] waypoints; the deeper the slot, the longer it holds the coin
export const SLOTS = [[[0, 0], [2.9, 0]], [[0, 0], [2.0, 0], [2.0, .45]], [[0, 0], [2.5, 0], [2.5, .72]], [[0, 0], [2.7, 0], [2.7, .8], [1.3, .82]]];
const HOLD = [1.05, 2.0, 3.05, 4.25];

const qz = a => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) });
const qy = a => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
const qx = a => ({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) });
const VERT = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Sim {
  // on(event, data) receives: drop pin land edge pay house cup shower catch release turn tick
  constructor(R, cfg, on = () => {}) {
    this.R = R; this.cfg = cfg; this.on = on; this.t = 0; this.phase = 0; this.speed = 1; this.coins = []; this.queue = [];
    this.meter = 0; this.charge = CUP.recharge; this.trapUntil = 0; this.railsUntil = 0; this.railY = -10; this.quiet = true; this.cupX = 0;
    this.halfW = z => z < this.flz ? cfg.fw : Math.min(this.ew, cfg.fw + cfg.flare * (z - this.flz) / (cfg.gutter - this.flz));
    this.build();
  }
  front(ph = this.phase) { return REST + this.cfg.stroke * Math.sin(ph) }

  build() {
    const R = this.R, c = this.cfg, FW = c.fw, EW = this.ew = FW + c.flare, EDGE = c.depth, G = c.gutter, FLZ = this.flz = REST + c.stroke + .6;
    const w = this.world = new R.World({ x: 0, y: -981, z: 0 });
    w.timestep = DT; w.numSolverIterations = 8; w.lengthUnit = 5; w.integrationParameters.contact_natural_frequency = 120;   // stiff steel, not rubber
    const fixed = this.fixed = w.createRigidBody(R.RigidBodyDesc.fixed());
    const box = (hx, hy, hz, x, y, z, f = .2, rot) => { const d = R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(f).setRestitution(.12); if (rot) d.setRotation(rot); return w.createCollider(d, fixed) };
    // deck: one flat plate that simply ends. Coins hang over the edge until they are shoved past their balance point.
    box(EW, 3, (EDGE + 30) / 2, 0, -3, (EDGE - 30) / 2, c.fric);
    const nose = c.bead;   // the tiny raised bead that keeps single loose coins from skating off
    w.createCollider(R.ColliderDesc.convexHull(new Float32Array([-EW, -.5, EDGE - .9, EW, -.5, EDGE - .9, -EW, 0, EDGE - .9, EW, 0, EDGE - .9, -EW, -.5, EDGE, EW, -.5, EDGE, -EW, nose, EDGE - .15, EW, nose, EDGE - .15, -EW, nose * .6, EDGE, EW, nose * .6, EDGE])).setFriction(c.fric), fixed);
    // walls: the inner walls stop at the gutter, the outer walls frame the house gutters
    for (const s of [-1, 1]) {
      box(.3, 20, (FLZ + 30) / 2, s * (FW + .3), 20, (FLZ - 30) / 2, .12);
      const dx = EW - FW, dz = G - FLZ, L = Math.hypot(dx, dz), a = Math.atan2(s * dx, dz);
      box(.3, 12, L / 2 + .25, s * ((FW + EW) / 2 + .3), 12, (FLZ + G) / 2, .12, qy(a));
      box(.3, 14, (EDGE + 14) / 2, s * (EW + 3.4), 2, (EDGE + 14) / 2);
    }
    // payout chute and tray
    const T = TRAY, Z0 = EDGE + T.z0, Z1 = EDGE + T.z1, zm = (Z0 + Z1) / 2, hz = (Z1 - Z0) / 2, BX = EW + 1.1;
    box(BX, 3.4, .3, 0, -4.4, EDGE + .35, .1, qx(-.12));
    box(BX + .6, 1.5, hz + .6, 0, T.floor - 1.5, zm, .35);
    box(BX + .6, 4, .3, 0, T.floor + 3.5, Z0 - .3); box(BX + .6, 6, .3, 0, T.floor + 5, Z1 + .3);
    for (const s of [-1, 1]) box(.3, 6, hz + .6, s * (BX + .3), T.floor + 5, zm);
    // back panel (also the scraper that shoves coins off the shelf) and the chamber glass
    box(FW, 13, .4, 0, PH + .03 + 13, WALLZ - .4, .12); box(FW, 12, .1, 0, CHB + 12, WALLZ + 1.0, .08);
    const sx = FW / 18;
    this.pins = [];
    for (const [y, xs] of c.lay.pins) for (const x0 of xs) { const x = x0 * sx; this.pins.push([x, y]); w.createCollider(R.ColliderDesc.cylinder(.6, .3).setRotation(VERT).setTranslation(x, y, CHZ).setRestitution(.35).setFriction(.1), fixed) }
    this.wheels = c.lay.wheels.map((q, i) => {
      const o = { ...q, x: q.x * sx, a: i * 1.3, w: c.wheelSpeed * q.dir, free: [null, null, null, null], tick: 0 };
      o.paths = SLOTS.map(sp => sp.map(([dr, ph]) => [q.r - dr, -ph * q.dir]));
      o.body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(o.x, o.y, CHZ));
      w.createCollider(R.ColliderDesc.cylinder(.34, q.r).setRotation(VERT).setFriction(.35).setRestitution(.05), o.body); return o;
    });
    // the pusher: a shelf with a rounded front lip
    const RR = .5, p = this.pusher = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, PH / 2, REST - PDEPTH / 2));
    const pc = d => w.createCollider(d.setFriction(.16), p);
    pc(R.ColliderDesc.cuboid(FW - .04, PH / 2, PDEPTH / 2 - RR / 2).setTranslation(0, 0, -RR / 2));
    pc(R.ColliderDesc.cuboid(FW - .04, PH / 2 - RR / 2, RR / 2).setTranslation(0, -RR / 2, PDEPTH / 2 - RR / 2));
    pc(R.ColliderDesc.cylinder(FW - .04, RR).setRotation(qz(Math.PI / 2)).setTranslation(0, PH / 2 - RR, PDEPTH / 2 - RR));
    // plates over the side gutters; the operator slides them to set the odds
    const LM = c.slot, closed = LM * c.cover;
    if (closed > .02) for (const s of [-1, 1]) box(1.7, .5, closed / 2, s * (EW + 1.7), -.5, G + closed / 2, c.fric);
    // guard rails: hidden below the deck, raised over the gutters during a coin shower
    this.rails = [-1, 1].map(s => { const b = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(s * (EW + .35), -10, (EDGE + G) / 2)); w.createCollider(R.ColliderDesc.cuboid(.25, 1.2, (EDGE - G) / 2).setFriction(.12), b); return b });
    this.cupAmp = c.straight ? FW - 4 : 0;
  }

  add(type, p, q, v, extra) {
    const R = this.R, c = COIN[type], d = R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setAngularDamping(.6).setLinearDamping(.05);
    if (v) d.setLinvel(v.x, v.y, v.z).setCcdEnabled(true);
    const b = this.world.createRigidBody(d);
    this.world.createCollider(R.ColliderDesc.cylinder(c.h / 2, c.r).setDensity(c.m / (Math.PI * c.r * c.r * c.h)).setFriction(this.cfg.grip).setRestitution(.12), b);
    const o = { b, type, pv: 0, still: 0, tint: Math.random(), p1: [p.x, p.y, p.z], q1: [q.x, q.y, q.z, q.w], ccd: !!v, ...extra };
    o.p0 = o.p1.slice(); o.q0 = o.q1.slice(); this.coins.push(o); return o;
  }
  remove(c) { if (c.ride) c.ride.w.free[c.ride.k] = null; c.gone = true; this.world.removeRigidBody(c.b) }
  after(s, fn) { this.queue.push([this.t + s, fn]) }

  // ---- things the player does
  drop(x, type = this.cfg.coin, free = false) {
    if (!free) this.charge = Math.min(CUP.recharge, this.charge + 1);
    return this.add(type, { x: x + (Math.random() - .5) * .3, y: DROPY + Math.random() * .8, z: CHZ }, VERT, { x: (Math.random() - .5) * 5, y: -30, z: 0 }, { born: this.t, free });
  }
  prize(n, type) { for (let i = 0; i < n; i++) this.after(i * .11, () => { this.drop((Math.random() - .5) * 2 * (this.cfg.fw - 2.5), type, true); this.on('tick') }) }
  bump() { for (const c of this.coins) if (!c.paid && !c.ride) { const m = COIN[c.type].m; c.b.applyImpulse({ x: (Math.random() - .5) * 1.5 * m, y: (2 + Math.random() * 1.5) * m, z: (.4 + Math.random() * .5) * m }, true) } }

  // ---- bonus cup
  cupHit(c) {
    c.cup = true; if (this.charge < CUP.recharge) return; this.charge = 0; this.meter++;
    const t = this.cfg.coin; this.on('cup', { meter: this.meter }); this.after(.3, () => this.prize(1, t));
    if (this.meter >= CUP.steps) { this.meter = 0; this.after(.9, () => { this.on('shower'); this.railsUntil = this.t + 10; if (t === 'g') this.prize(CUP.showerG, 'g'); else { this.prize(CUP.showerQ, 'q'); this.after(1.2, () => this.prize(1, 'g')) } }) }
  }

  // ---- skill wheels
  slotPos(w, k, u) {
    const P = w.paths[k], seg = []; let L = 0;
    for (let i = 0; i < P.length - 1; i++) { const d = Math.hypot(P[i + 1][0] - P[i][0], (P[i + 1][1] - P[i][1]) * P[i][0]); seg.push(d); L += d }
    let t = u * L, i = 0; while (i < seg.length - 1 && t > seg[i]) t -= seg[i++];
    const f = seg[i] ? Math.min(1, t / seg[i]) : 1, r = P[i][0] + (P[i + 1][0] - P[i][0]) * f, th = w.a + k * Math.PI / 2 + P[i][1] + (P[i + 1][1] - P[i][1]) * f;
    return [w.x + r * Math.cos(th), w.y + r * Math.sin(th)];
  }
  catchCoin(c, p) {
    for (const w of this.wheels) {
      const dx = p.x - w.x, dy = p.y - w.y; if (Math.hypot(dx, dy) > w.r + COIN[c.type].r + .35 || dy < -.5) continue;
      const ang = Math.atan2(dy, dx); let best = -1, bd = 1.1;
      for (let k = 0; k < 4; k++) { if (w.free[k]) continue; const base = w.a + k * Math.PI / 2; if (wrap(Math.PI / 2 + w.dir * HOLD[k] - base) * w.dir < .6) continue; const d = Math.abs(wrap(base - ang)); if (d < bd) { bd = d; best = k } }
      if (best < 0) return;
      c.ride = { w, k: best, t: 0, x0: p.x, y0: p.y, rel: Math.PI / 2 + w.dir * HOLD[best] }; w.free[best] = c; c.b.setBodyType(this.R.RigidBodyType.KinematicPositionBased, true); this.on('catch', { x: w.x }); return;
    }
  }
  ride(c) {
    const r = c.ride, w = r.w; r.t += DT; const [sx, sy] = this.slotPos(w, r.k, Math.min(1, r.t / .35)), e = Math.min(1, r.t / .12), base = w.a + r.k * Math.PI / 2;
    c.b.setNextKinematicTranslation({ x: r.x0 + (sx - r.x0) * e, y: r.y0 + (sy - r.y0) * e, z: CHZ }); c.b.setNextKinematicRotation(VERT);
    if (r.t > .45 && wrap(r.rel - base) * w.dir <= 0) {
      w.free[r.k] = null; c.ride = null; c.b.setBodyType(this.R.RigidBodyType.Dynamic, true); const v = w.w * (w.r - 2.4);
      c.b.setLinvel({ x: -Math.sin(base) * v, y: Math.cos(base) * v - 10, z: 0 }, true); this.on('release', { x: w.x });
    }
  }

  // ---- one 1/60 s tick
  step() {
    this.t += DT; const c = this.cfg, pv0 = Math.cos(this.phase);
    for (let i = 0; i < this.queue.length;) if (this.queue[i][0] <= this.t) this.queue.splice(i, 1)[0][1](); else i++;
    this.phase += DT * 2 * Math.PI / c.period * this.speed; const pf = this.front(), pv = Math.cos(this.phase);
    if (pv0 * pv < 0) this.on('turn', { out: pv < 0 });
    this.pusher.setNextKinematicTranslation({ x: 0, y: PH / 2, z: pf - PDEPTH / 2 });
    const ry = this.t < this.railsUntil ? 1.2 : -10; if (Math.abs(ry - this.railY) > .01) { this.railY += Math.max(-.25, Math.min(.25, ry - this.railY)); for (const [i, r] of this.rails.entries()) r.setNextKinematicTranslation({ x: (i ? 1 : -1) * (this.ew + .35), y: this.railY, z: (c.depth + c.gutter) / 2 }) }
    this.cupX = this.cupAmp * Math.sin(this.t * 1.15);
    for (const w of this.wheels) { w.a += w.w * DT; w.body.setNextKinematicRotation(qz(w.a)); const k = Math.floor(w.a / (Math.PI / 2)); if (k !== w.tick) { w.tick = k; this.on('wheel', { x: w.x }) } }
    for (const o of this.coins) { o.p0[0] = o.p1[0]; o.p0[1] = o.p1[1]; o.p0[2] = o.p1[2]; o.q0[0] = o.q1[0]; o.q0[1] = o.q1[1]; o.q0[2] = o.q1[2]; o.q0[3] = o.q1[3]; if (o.ride) this.ride(o) }
    this.world.step(); this.scan(pf);
  }
  scan(pf) {
    const c = this.cfg, EDGE = c.depth, EW = this.ew; let gone = false; this.slide = 0; this.hang = 0;
    for (const o of this.coins) {
      if (o.b.isSleeping()) { o.pv = 0; continue }
      const p = o.b.translation(), r = o.b.rotation(), y0 = o.p1[1], v = o.b.linvel(), sp = Math.hypot(v.x, v.y, v.z), h = COIN[o.type].h, rad = COIN[o.type].r;
      o.p1[0] = p.x; o.p1[1] = p.y; o.p1[2] = p.z; o.q1[0] = r.x; o.q1[1] = r.y; o.q1[2] = r.z; o.q1[3] = r.w;
      const chamber = p.z < WALLZ + 1.1 && p.y > CHB - .5;
      if (chamber) {
        // the cup is tested against the whole path travelled this tick, so fast coins cannot skip it
        if (!o.free && !o.cup && y0 >= CUPY && p.y < CUPY && Math.abs(p.x - this.cupX) < CUP.w) this.cupHit(o);
        if (this.wheels.length && !o.ride) this.catchCoin(o, p);
        // a coin balanced on a pin gets a nudge, as if the player tapped the glass
        if (!o.ride) { o.still = sp < 4 ? o.still + DT : 0; if (o.still > .8) { const m = COIN[o.type].m; o.b.applyImpulse({ x: (Math.random() - .5) * 60 * m * .4, y: 8 * m, z: 0 }, true); o.still = .4 } }
      } else if (o.ccd && p.y < 5 && sp < 25) { o.ccd = false; o.b.enableCcd(false) }
      if (!o.paid && !o.lost && p.z > EDGE + .1 && p.y < -.25 && Math.abs(p.x) < EW + .3) {
        if (this.t < this.trapUntil) { o.lost = true } else { o.paid = true; this.on('pay', o) }
      }
      if (o.pv > 18 && o.pv - sp > 12) this.on('land', { x: p.x, y: p.y, z: p.z, dv: o.pv - sp, type: o.type, plate: p.y < .3 || Math.abs(p.y - PH - h / 2) < .1, tray: p.y < -4, chamber });
      if (sp > .4 && sp < 18 && p.y > -.3 && p.y < 3) this.slide += sp;
      if (p.z > EDGE - .5 && p.y > -.2 && p.y < 2) this.hang++;
      o.pv = sp;
      // safety net: nothing may end up inside the pusher or below the deck
      if (!o.ride && Math.abs(p.x) < c.fw && p.y > -.2 && p.y < PH - .3 && p.z < pf - rad * .3) { const z = pf + rad + .03; o.b.setTranslation({ x: p.x, y: Math.max(p.y, h / 2 + .02), z }, true); o.b.setLinvel({ x: 0, y: 0, z: 0 }, true); this.rescues = (this.rescues || 0) + 1 }
      const side = Math.abs(p.x) > EW + .1;
      if ((o.lost && p.y < -5) || (!o.paid && p.y < -5) || p.y < -30 || (side && p.y < -2.5 && !o.paid)) { this.remove(o); gone = true; if (!o.paid) this.on('house', { x: p.x, type: o.type }) }
    }
    if (gone) this.coins = this.coins.filter(o => !o.gone);
  }
  trayCoins() { return this.coins.filter(o => o.paid && !o.gone) }
  take(o) { if (o.gone) return 0; this.remove(o); this.coins = this.coins.filter(q => q !== o); return COIN[o.type].val }

  // ---- racks: a compact list of settled coins, [type, x, y, z, quaternion]
  dump() { return this.coins.filter(o => !o.paid && !o.ride && !o.lost && o.p1[1] < 7).map(o => [o.type === 'g' ? 1 : 0, ...o.p1.map(v => Math.round(v * 1000)), ...o.q1.map(v => Math.round(v * 10000))]) }
  load(rack, phase = 0) { this.phase = phase; this.pusher.setTranslation({ x: 0, y: PH / 2, z: this.front() - PDEPTH / 2 }, true); for (const [g, x, y, z, a, b, c, d] of rack) this.add(g ? 'g' : 'q', { x: x / 1000, y: y / 1000, z: z / 1000 }, { x: a / 1e4, y: b / 1e4, z: c / 1e4, w: d / 1e4 }) }
  // a rough hand-stacked start, only used by the bake tool to grow a natural pile from
  stack(layers = 3) {
    const cfg = this.cfg, t = cfg.coin, c = COIN[t], sp = 2 * c.r + .05, flat = () => qy(Math.random() * 6.28), pf = this.front();
    const fill = (z0, z1, hw, y0, n) => { for (let L = 0; L < n; L++) for (let z = z0 + c.r + (L % 2) * .6, k = 0; z < z1 - c.r; z += sp * .87, k++) { const w = hw(z) - c.r - .1; for (let x = -w + (k + L) % 2 * sp / 2; x <= w; x += sp) if (L < n - 1 || Math.random() < .6) this.add(t, { x, y: y0 + c.h / 2 + .02 + L * (c.h + .03), z }, flat()) } };
    fill(WALLZ, pf, () => cfg.fw, PH, 2); fill(pf, cfg.depth + .4, this.halfW, 0, layers);
  }
  // everything needed to resume later: field, uncollected winnings, coins still in the air, bonus progress
  save() { const fl = this.coins.filter(o => !o.paid && !o.lost && (o.ride || o.p1[1] >= 7)); return { v: 2, rack: this.dump(), tray: this.trayCoins().map(o => o.type), air: fl.map(o => [o.type, o.free ? 1 : 0]), owed: this.owed || 0, phase: this.phase % (Math.PI * 2), meter: this.meter, charge: this.charge } }
  restore(d) {
    this.load(d.rack, d.phase); this.meter = d.meter; this.charge = d.charge; const W = this.ew - 1;
    d.tray.forEach((t, i) => this.add(t, { x: (Math.random() - .5) * 2 * W, y: TRAY.floor + .4 + Math.floor(i / 40) * .5, z: this.cfg.depth + 2.5 + Math.random() * 6 }, qy(i)).paid = true);
    d.air.forEach(([t, f], i) => this.after(.3 + i * .15, () => this.drop((Math.random() - .5) * 20, t, !!f)));
  }
  free() { this.world.free() }
}
