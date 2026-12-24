// Builds everything you see around the coins, from the same dimensions the physics uses.
import * as THREE from 'three';
import { PH, PDEPTH, REST, WALLZ, CHZ, CHB, CUPY, CUP, TRAY } from './sim.js';
import { drawArt } from './art.js';
import { cnv } from './gfx.js';

export function buildCabinet(gfx, sim) {
  const { mats, tex, scene } = gfx, c = sim.cfg, FW = c.fw, EW = sim.ew, EDGE = c.depth, G = c.gutter, FLZ = sim.flz, OW = EW + 3.4, TOP = 37;
  const grp = new THREE.Group(); scene.add(grp); const own = [];
  const mat = o => { const m = new THREE.MeshStandardMaterial(o); own.push(m); return m }, glow = (col, k = 1) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) }); own.push(m); return m };
  const mesh = (geo, m, x = 0, y = 0, z = 0, cast = false, parent = grp) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o };
  const box = (w, h, d, m, x, y, z, cast, parent) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, cast, parent);
  const lam = mat({ color: c.cab, roughness: .38, metalness: .05 }), lamIn = mat({ color: new THREE.Color(c.cab).multiplyScalar(.55), roughness: .3, metalness: .15 }), trim = mat({ color: c.acc, roughness: .28, metalness: c.special ? .9 : .1 });
  const deckMat = c.fric < .1 ? Object.assign(mat({ color: '#a4c4d8', metalness: .55, roughness: .16 })) : c.id === 'gold' ? mat({ color: '#a98a4a', metalness: .9, roughness: .42 }) : mats.deck;

  // ---- lower deck, edge bead and win line
  box(EW * 2, 1.2, EDGE + 16, deckMat, 0, -.6, (EDGE - 16) / 2);
  const bead = mesh(new THREE.CylinderGeometry(.09, .09, EW * 2, 10), mats.chrome, 0, .0, EDGE - .09); bead.rotation.z = Math.PI / 2;
  const win = glow('#ffffff'); box(EW * 2, .34, .1, win, 0, -.75, EDGE + .06);
  box(EW * 2, 1, .08, mats.satin, 0, -1.45, EDGE + .05);
  const chute = box(EW * 2 + 2.2, 6.8, .3, mats.tray, 0, -5.2, EDGE + .2); chute.rotation.x = -.12;
  // ---- house gutters: dark openings beside the last few centimetres, partly plated over
  for (const s of [-1, 1]) {
    box(3.4, .6, EDGE - G + 2, mats.dark, s * (EW + 1.7), -5, (EDGE + G) / 2);
    box(3.4, 1.2, G + 14, mats.satin, s * (EW + 1.7), -.6, (G - 14) / 2);
    const closed = c.slot * c.cover; if (closed > .02) box(3.4, .9, closed, mats.satin, s * (EW + 1.7), -.45, G + closed / 2);
    box(.12, 1.2, EDGE - G, mats.dark, s * (EW + .02), -.65, (EDGE + G) / 2);
    // low steel guides that steer the pile out to the full width
    const dx = EW - FW, dz = G - FLZ, L = Math.hypot(dx, dz), gd = box(.35, 2.4, L + .3, mats.satin, s * ((FW + EW) / 2 + .2), 1.2, (FLZ + G) / 2, true); gd.rotation.y = Math.atan2(s * dx, dz);
  }
  // ---- cabinet shell: sloped sides like a real floor cabinet, with T-moulding along the edge
  const prof = [[-17, TOP + 3], [-8, TOP + 3], [-4, TOP - 1], [EDGE + 11.6, 3.5], [EDGE + 11.6, -46], [-17, -46]], shape = new THREE.Shape(prof.map(([z, y]) => new THREE.Vector2(z, y)));
  const sideGeo = new THREE.ExtrudeGeometry(shape, { depth: .9, bevelEnabled: false });
  const mold = new THREE.CurvePath(); for (let i = 1; i < 4; i++) mold.add(new THREE.LineCurve3(new THREE.Vector3(0, prof[i][1], prof[i][0]), new THREE.Vector3(0, prof[i + 1][1], prof[i + 1][0])));
  const moldGeo = new THREE.TubeGeometry(mold, 60, .5, 8), led = glow(c.bulbs[1], 1.7);
  for (const s of [-1, 1]) {
    const sd = mesh(sideGeo, lam, s > 0 ? OW + .9 : -OW, 0, 0, false); sd.rotation.y = -Math.PI / 2;
    mesh(moldGeo, trim, s * (OW + .45), 0, 0);
    // front bezel beside the playfield, with a light strip
    box(OW - FW - .6, 21, .8, lamIn, s * (OW + FW + .6) / 2, 10.7, FLZ - .4, false); box(.36, 17.5, .3, led, s * (FW + 1.15), 11, FLZ + .1);
    // mirrored inner side walls
    { const w = new THREE.Shape([[-14, 0], [-14, TOP], [-8, TOP], [FLZ, 21.2], [FLZ, 0]].map(([z, y]) => new THREE.Vector2(z, y))), m = mesh(new THREE.ExtrudeGeometry(w, { depth: .6, bevelEnabled: false }), [mat({ color: '#7d838c', metalness: 1, roughness: .2 }), lamIn], s > 0 ? FW + .62 : -FW - .02); m.rotation.y = -Math.PI / 2 }
  }
  box(OW * 2, 5, 3, lam, 0, TOP + .6, -14);
  { const sign = tex(cnv(1024, 128, (g, w, h) => { g.fillStyle = c.art[3]; g.fillRect(0, 0, w, h); g.fillStyle = c.art[0]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '88px "Lilita One",sans-serif'; g.fillText(c.name, w / 2, h / 2 + 4) }), true), m = new THREE.MeshBasicMaterial({ map: sign }); own.push(m); const p = mesh(new THREE.PlaneGeometry(FW * 2, FW / 4), m, 0, TOP + .6, -12.44) } box(FW * 2, .4, .3, led, 0, TOP - 2, -12.4);
  // ---- back panel: printed art behind the falling coins
  const artTex = tex(drawArt(c, 1024, false), true), art = mat({ map: artTex, roughness: .7, emissive: '#ffffff', emissiveMap: artTex, emissiveIntensity: .22 });
  mesh(new THREE.PlaneGeometry(FW * 2, 34), art, 0, PH + .3 + 17, WALLZ - .01);
  box(FW * 2, 1.5, .8, mats.satin, 0, PH + .8, WALLZ - .36);
  const glass = mat({ color: '#ffffff', transparent: true, opacity: .05, roughness: .06, depthWrite: false }); mesh(new THREE.PlaneGeometry(FW * 2, 24), glass, 0, CHB + 12, WALLZ + 1.05).receiveShadow = false; box(FW * 2, .35, .35, mats.chrome, 0, CHB, WALLZ + 1.05);
  // ---- chute on its rail
  const rail = mesh(new THREE.CylinderGeometry(.3, .3, FW * 2, 16), mats.chrome, 0, 31.6, CHZ + .9); rail.rotation.z = Math.PI / 2;
  const carriage = new THREE.Group(); grp.add(carriage); carriage.position.set(0, 30, CHZ + .5); const lamp = glow('#ffffff');
  box(4, 3.6, 1.7, mats.satin, 0, 0, 0, true, carriage); box(3, 2.1, .1, trim, 0, .35, .88, false, carriage); box(.42, 1.5, .12, mats.dark, 0, .35, .92, false, carriage);
  { const f = mesh(new THREE.ConeGeometry(1.1, 1.2, 4, 1), lamp, 0, -2.5, .5, false, carriage); f.rotation.x = Math.PI; f.rotation.y = Math.PI / 4; f.scale.z = .3 }
  // ---- pins and skill wheels
  if (sim.pins.length) { const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.28, .3, 1.15, 14), mats.chrome, sim.pins.length), m = new THREE.Matrix4().makeRotationX(Math.PI / 2); sim.pins.forEach(([x, y], i) => { m.setPosition(x, y, CHZ); im.setMatrixAt(i, m) }); grp.add(im) }
  const wheels = sim.wheels.map(w => {
    const S = 512, k = S / 2 / (w.r + .1), face = tex(cnv(S, S, g => {
      g.translate(S / 2, S / 2); g.scale(k, -k); g.fillStyle = 'rgba(235,246,255,.34)'; g.beginPath(); g.arc(0, 0, w.r, 0, 7); g.fill(); g.lineCap = g.lineJoin = 'round';
      const slot = () => { for (let s = 0; s < 4; s++) { g.beginPath(); for (let i = 0; i <= 24; i++) { const [x, y] = sim.slotPos({ ...w, x: 0, y: 0, a: 0 }, s, i / 24); if (!i) g.moveTo(x * 1.35, y * 1.35); g.lineTo(x, y) } g.stroke() } };
      g.lineWidth = 3.05; g.strokeStyle = c.acc; slot(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2.65; g.strokeStyle = '#000'; slot(); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(20,16,28,.28)'; g.globalCompositeOperation = 'destination-over'; g.beginPath(); g.arc(0, 0, w.r, 0, 7); g.fill(); g.globalCompositeOperation = 'source-atop'; g.lineWidth = .3; g.strokeStyle = '#ffffffcc'; g.beginPath(); g.arc(0, 0, w.r - .1, 0, 7); g.stroke();
      g.globalCompositeOperation = 'source-over'; g.fillStyle = c.acc; g.beginPath(); g.arc(0, 0, .75, 0, 7); g.fill(); g.fillStyle = '#2a2530'; g.beginPath(); g.arc(0, 0, .35, 0, 7); g.fill();
    }), true), o = new THREE.Group(), fm = mat({ map: face, transparent: true, roughness: .15, metalness: 0, depthWrite: false }); o.position.set(w.x, w.y, CHZ); grp.add(o);
    const q = new THREE.PlaneGeometry(w.r * 2 + .2, w.r * 2 + .2); const a = mesh(q, fm, 0, 0, .36, false, o), b = mesh(q, fm, 0, 0, -.3, false, o); a.receiveShadow = b.receiveShadow = false; return o;
  });
  // ---- the pusher
  const pusher = new THREE.Group(); grp.add(pusher);
  box(FW * 2 - .1, PH, PDEPTH - .5, mats.shelf, 0, 0, -.25, true, pusher); { const n = mesh(new THREE.CylinderGeometry(.5, .5, FW * 2 - .1, 24), mats.chrome, 0, PH / 2 - .5, PDEPTH / 2 - .5, true, pusher); n.rotation.z = Math.PI / 2 }
  const lip = tex(cnv(1024, 64, (g, w, h) => { g.fillStyle = c.acc; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.78)'; for (let x = -h; x < w; x += 56) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 24, h); g.lineTo(x + 24 + h * .6, 0); g.lineTo(x + h * .6, 0); g.fill() } }), true); box(FW * 2 - .1, PH - .55, .3, mat({ map: lip, roughness: .45 }), 0, -.27, PDEPTH / 2 - .14, false, pusher);
  // ---- bonus cup with five lamps
  const cup = new THREE.Group(); grp.add(cup); cup.position.set(0, CUPY, CHZ + .3);
  { const t = mesh(new THREE.TorusGeometry(CUP.w + .2, .2, 10, 30, Math.PI), mats.chrome, 0, 0, 0, true, cup); t.rotation.z = Math.PI; const f = mesh(new THREE.CircleGeometry(CUP.w + .1, 30, Math.PI, Math.PI), mat({ color: c.acc, transparent: true, opacity: .45, roughness: .3 }), 0, 0, -.5, false, cup); f.receiveShadow = false }
  const cupLamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.27, 12, 8), glow('#ffffff'), CUP.steps); { const m = new THREE.Matrix4(); for (let i = 0; i < CUP.steps; i++) { const a = Math.PI + (i + .5) / CUP.steps * Math.PI; m.setPosition(Math.cos(a) * (CUP.w + .2), Math.sin(a) * (CUP.w + .2), .35); cupLamps.setMatrixAt(i, m); cupLamps.setColorAt(i, new THREE.Color()) } } cup.add(cupLamps);
  // ---- chase bulbs round the back panel
  const path = []; for (let i = 0; i < 11; i++) path.push([-(FW - .5), 7.2 + i * 2.5]); for (let i = 0; i < 15; i++) path.push([-(FW - 1.4) + i * (FW - 1.4) / 7, 34.6]); for (let i = 10; i >= 0; i--) path.push([FW - .5, 7.2 + i * 2.5]);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.38, 12, 8), glow('#ffffff'), path.length); { const m = new THREE.Matrix4(); path.forEach(([x, y], i) => { m.setPosition(x, y, WALLZ + .2); bulbs.setMatrixAt(i, m); bulbs.setColorAt(i, new THREE.Color()) }) } grp.add(bulbs);
  // ---- guard rails that rise over the gutters during a coin shower
  const railM = mat({ color: '#ffd45a', metalness: 1, roughness: .2 }), rails = [-1, 1].map(s => box(.5, 2.4, EDGE - G, railM, s * (EW + .35), -10, (EDGE + G) / 2, true));
  // ---- payout tray, coin door below it
  const T = TRAY, Z0 = EDGE + T.z0, Z1 = EDGE + T.z1, zm = (Z0 + Z1) / 2, BX = EW + 1.1, H = T.top - T.floor;
  box(BX * 2, .6, Z1 - Z0, mats.tray, 0, T.floor - .3, zm); box(BX * 2, H, .3, mats.tray, 0, T.floor + H / 2, Z0 - .15); box(BX * 2, H, .5, mats.tray, 0, T.floor + H / 2, Z1 + .25);
  for (const s of [-1, 1]) { box(.4, H, Z1 - Z0, mats.tray, s * (BX + .2), T.floor + H / 2, zm); box(OW - BX, 1, Z1 - Z0 + 2, lamIn, s * (OW + BX) / 2, T.top - .5, zm - .5); box(OW - EW, 5.6, .6, lamIn, s * (OW + EW) / 2, -3.8, EDGE + .6) }
  const roll = mesh(new THREE.CapsuleGeometry(.42, BX * 2, 6, 14), mats.chrome, 0, T.top, Z1 + .35); roll.rotation.z = Math.PI / 2;
  const panel = tex(cnv(1024, 512, (g, w, h) => { g.fillStyle = c.cab; g.fillRect(0, 0, w, h); const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(255,255,255,.1)'); s.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.strokeStyle = c.acc; g.lineWidth = 6; g.beginPath(); g.roundRect(40, 34, w - 80, h - 68, 26); g.stroke(); g.fillStyle = c.acc; g.textAlign = 'center'; g.font = '84px "Lilita One",sans-serif'; g.fillText(c.name, w / 2, 134); g.font = '600 34px "Outfit Variable",sans-serif'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(`${c.denom >= 100 ? '$1' : '25¢'} PER PLAY  ·  PLAY MONEY ONLY`, w / 2, 192) }), true);
  mesh(new THREE.PlaneGeometry(OW * 2, OW), mat({ map: panel, roughness: .5 }), 0, T.top - .3 - OW / 2, Z1 + .9);

  gfx.glowL.color.set(c.bulbs[0]); gfx.glowR.color.set(c.bulbs[1]); gfx.glowL.position.set(-FW + 1, 17, 17); gfx.glowR.position.set(FW - 1, 17, 17); gfx.trayL.position.set(0, .5, EDGE + 12);
  const shared = new Set(Object.values(mats));
  return {
    grp, wheels, pusher, carriage, lamp, cup, cupLamps, bulbs, path, rails, win, art, led, bulbCols: c.bulbs.map(b => new THREE.Color(b)), ledCol: new THREE.Color(c.bulbs[1]),
    // points the camera must keep in frame: [always, only if there is room]
    frame: { sign: [[-FW, TOP + 3.4, -12.4], [FW, TOP + 3.4, -12.4]], top: [[-FW, 33.4, CHZ], [FW, 33.4, CHZ]], wide: [[-OW, 0, EDGE], [OW, 0, EDGE]], narrow: [[-EW - .6, 0, EDGE], [EW + .6, 0, EDGE]], tray: [[-EW, T.top - 1, Z1 + 1], [EW, T.top - 1, Z1 + 1]], trayWide: [[0, T.floor, zm + 1.5]] },
    trayBox: new THREE.Box3(new THREE.Vector3(-BX, T.floor, Z0), new THREE.Vector3(BX, T.top + .5, Z1 + 1)),
    dispose() { scene.remove(grp); grp.traverse(n => { n.geometry?.dispose(); if (n.isInstancedMesh) n.dispose() }); for (const m of own) { if (shared.has(m)) continue; m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose() } },
  };
}
