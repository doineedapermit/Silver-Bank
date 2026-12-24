// Renderer, lighting, materials, coins and post. Nothing here knows about the rules of the game.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COIN } from './machines.js';
import { star } from './art.js';

export function cnv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h); return c }
const std = o => new THREE.MeshStandardMaterial(o);

export function createGfx(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 10, 260);
  const tex = (c, srgb, rep) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep) } return t };

  // what the metal reflects: white strip lights, a dim warm room, a few coloured signs
  {
    const pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(60, 34, 60), new THREE.MeshBasicMaterial({ color: '#2b282e', side: THREE.BackSide })));
    const panel = (w, h, col, k, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m) };
    for (const z of [-17, 6]) panel(44, 2.6, '#fffaf0', 9, 0, 16.5, z, Math.PI / 2);
    panel(24, 14, '#ffe2c4', 1.5, -29.5, 4, 0, 0, Math.PI / 2); panel(24, 14, '#d8e2ff', 1.4, 29.5, 4, 0, 0, -Math.PI / 2);
    panel(40, 10, '#ffffff', 1.5, 0, 6, -29.5); panel(34, 6, '#fff3e0', 1.2, 0, 2, 29.5, 0, Math.PI); panel(60, 60, '#5a5148', .7, 0, -16.5, 0, -Math.PI / 2);
    scene.environment = pm.fromScene(s, .03).texture; scene.environmentIntensity = .8; pm.dispose();
  }
  // behind the cabinet: the rest of the arcade, far out of focus
  scene.background = tex(cnv(512, 512, (g, w, h) => {
    const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#0d0a14'); b.addColorStop(.6, '#171021'); b.addColorStop(1, '#0a0810'); g.fillStyle = b; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { const x = rnd() * w, y = h * (.08 + rnd() * .7), q = 8 + rnd() * 26, c = ['255,120,60', '255,60,150', '90,120,255', '255,210,120', '60,220,210'][i % 5], a = .05 + rnd() * .13, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, `rgba(${c},${a})`); k.addColorStop(.8, `rgba(${c},${a * .8})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2) }
  }), true);

  scene.add(new THREE.HemisphereLight('#fff6ec', '#3a3340', .25));
  const key = new THREE.DirectionalLight('#fff7ea', 3); key.position.set(9, 62, 30); key.target.position.set(0, 0, 8); key.castShadow = true; key.shadow.bias = -.0005; key.shadow.normalBias = .03; key.shadow.radius = 2.5;
  Object.assign(key.shadow.camera, { left: -27, right: 27, top: 30, bottom: -26, near: 20, far: 100 }); scene.add(key, key.target);
  const glowL = new THREE.PointLight('#fff', 150, 60, 2), glowR = glowL.clone(), trayL = new THREE.PointLight('#fff2dc', 90, 26, 2); scene.add(glowL, glowR, trayL);

  // ---- materials
  const normalFrom = (c, k, rep) => {
    const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, o = new ImageData(w, h), d = o.data, H = new Float32Array(w * h); for (let i = 0; i < H.length; i++) H[i] = s[i * 4] / 255;
    for (let y = 0; y < h; y++) { const u = (y + h - 1) % h * w, v = (y + 1) % h * w, row = y * w; for (let x = 0; x < w; x++) { const dx = (H[row + (x + 1) % w] - H[row + (x + w - 1) % w]) * k, dy = (H[v + x] - H[u + x]) * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (row + x) * 4; d[i] = (-dx * l * .5 + .5) * 255; d[i + 1] = (dy * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 255 } }
    return tex(cnv(w, h, g => g.putImageData(o, 0, 0)), false, rep);
  };
  const scratch = cnv(256, 256, (g, w, h) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = Math.random() < .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * .1})`; g.fillRect(Math.random() * w, Math.random() * h, .7, 30 + Math.random() * 120) } g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = .6; for (let i = 0; i < 60; i++) { const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 14, y + 20 + Math.random() * 60); g.stroke() } });
  const scrR = tex(scratch, false, [3, 2]), scrN = normalFrom(scratch, .5, [3, 2]);
  const mats = {
    deck: std({ color: '#7f8387', metalness: .85, roughness: .62, roughnessMap: scrR, normalMap: scrN, normalScale: new THREE.Vector2(.25, .25) }),
    shelf: std({ color: '#8f9397', metalness: .85, roughness: .55, roughnessMap: scrR, normalMap: scrN, normalScale: new THREE.Vector2(.2, .2) }),
    chrome: std({ color: '#f1f2f3', metalness: 1, roughness: .12 }), satin: std({ color: '#c8cacc', metalness: 1, roughness: .34 }), tray: std({ color: '#8d9094', metalness: .9, roughness: .42, normalMap: scrN, normalScale: new THREE.Vector2(.3, .3) }),
    dark: std({ color: '#0b0a0d', roughness: .95 }), black: std({ color: '#17161a', roughness: .5 }),
  };

  // ---- coins: rounded rim, struck faces (different on each side), clad copper-core edge
  const ring = (g, txt, m, r, px) => { g.font = `600 ${px}px "Outfit Variable",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = txt.length; for (let i = 0; i < n; i++) { g.save(); g.translate(m, m); g.rotate(i / n * Math.PI * 2); g.fillText(txt[i], 0, -r); g.restore() } };
  const face = (gold, tails) => cnv(512, 512, (g, w) => {
    const m = w / 2; g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, w, w); g.filter = 'blur(1.6px)'; g.strokeStyle = '#e6e6e6'; g.lineWidth = 26; g.beginPath(); g.arc(m, m, 243, 0, 7); g.stroke(); g.fillStyle = '#a8a8a8';
    ring(g, tails ? 'COIN PUSHER ARCADE ★ COIN PUSHER ARCADE ★ ' : 'PLAY TOKEN • NO CASH VALUE • PLAY TOKEN • ', m, 202, 31);
    if (tails) { g.fillStyle = '#c4c4c4'; star(g, m, m + 4, 128, 56); g.fill(); g.fillStyle = '#5c5c5c'; star(g, m, m + 4, 84, 37); g.fill(); g.fillStyle = '#e0e0e0'; star(g, m, m + 4, 46, 21); g.fill() }
    else { g.fillStyle = '#d4d4d4'; g.font = `400 ${gold ? 210 : 200}px "Lilita One",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(gold ? '$1' : '25', m, m - 4); g.fillRect(m - 74, m + 92, 148, 9) }
  });
  const wear = c => { const s = c.getContext('2d').getImageData(0, 0, 512, 512).data; return tex(cnv(512, 512, g => { const o = g.createImageData(512, 512), d = o.data; for (let i = 0; i < s.length; i += 4) { const v = Math.max(40, 152 - s[i] * .42 + (Math.random() - .5) * 16); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255 } g.putImageData(o, 0, 0) }), false) };
  const dirt = c => { const s = c.getContext('2d').getImageData(0, 0, 512, 512).data; return tex(cnv(512, 512, g => { const o = g.createImageData(512, 512), d = o.data; for (let i = 0; i < s.length; i += 4) { const v = Math.min(255, 118 + s[i] * .72); d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255 } g.putImageData(o, 0, 0) }), true) };
  const reed = normalFrom(cnv(1024, 4, (g, w, h) => { for (let x = 0; x < w; x++) { const v = (.5 + .5 * Math.sin(x / w * Math.PI * 2 * 119)) * 255 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h) } }), 1.6, [1, 1]);
  const clad = tex(cnv(4, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4784a'; g.fillRect(0, h * .27, w, h * .46) }), true);
  const coinGeo = c => {
    const B = .035, disc = up => { const g = new THREE.CircleGeometry(c.r - B, 40); g.rotateX(up ? -Math.PI / 2 : Math.PI / 2); g.translate(0, up ? c.h / 2 : -c.h / 2, 0); return g }, h = c.h / 2, V = (x, y) => new THREE.Vector2(x, y);
    const edge = new THREE.LatheGeometry([V(c.r - B, -h), V(c.r, -h + B), V(c.r, h - B), V(c.r - B, h)], 40); return mergeGeometries([edge, disc(true), disc(false)], true);
  };
  const coinMesh = (c, col, gold, max) => {
    const mk = t => { const f = face(gold, t); return std({ color: col, metalness: .96, roughness: .62, map: dirt(f), roughnessMap: wear(f), normalMap: normalFrom(f, 1.7) }) };
    const m = new THREE.InstancedMesh(coinGeo(c), [std({ color: gold ? col : '#e2dfd8', map: gold ? null : clad, metalness: .95, roughness: .38, normalMap: reed, normalScale: new THREE.Vector2(.7, .7) }), mk(false), mk(true)], max);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; scene.add(m); return m;
  };
  const coins = { q: coinMesh(COIN.q, '#dcdee0', false, 1400), g: coinMesh(COIN.g, '#e8b23c', true, 1000) };

  // ---- sparks
  const N = 400, sp = { position: new Float32Array(N * 3), vel: new Float32Array(N * 3), t0: new Float32Array(N).fill(-99), col: new Float32Array(N * 3) }, sg = new THREE.BufferGeometry(); for (const k in sp) sg.setAttribute(k, new THREE.BufferAttribute(sp[k], k === 't0' ? 1 : 3));
  const sm = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, px: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 vel,col;attribute float t0;uniform float time,px;varying float vA;varying vec3 vC;void main(){float t=time-t0;vA=(t<0.||t>.8)?0.:pow(1.-t/.8,1.5);vec3 p=position+vel*t+vec3(0.,-260.,0.)*t*t*.5;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=vA>0.?px*(50.+90.*vA)/-mv.z:0.;vC=col;}`,
    fragmentShader: `varying float vA;varying vec3 vC;void main(){float r=length(gl_PointCoord-.5);float c=smoothstep(.5,0.,r);gl_FragColor=vec4(vC*c*c*vA*2.,1.);}` });
  const pts = new THREE.Points(sg, sm); pts.frustumCulled = false; scene.add(pts); let si = 0;
  const sparks = (x, y, z, n, gold, now) => { for (let k = 0; k < n; k++) { const i = si++ % N, a = Math.random() * 6.28, s = 8 + Math.random() * 28; sp.position.set([x + (Math.random() - .5) * 1.5, y, z], i * 3); sp.vel.set([Math.cos(a) * s, 35 + Math.random() * 55, Math.sin(a) * s * .4 + 14], i * 3); sp.t0[i] = now; sp.col.set(gold ? [1, .72, .22] : [1, .93, .75], i * 3) } for (const k in sp) sg.attributes[k].needsUpdate = true };

  // ---- post: HDR + MSAA, gentle bloom on the lamps only, filmic output
  let tier = 0, composer, bloom;
  const makeComposer = () => { composer?.renderTarget1.dispose(); composer?.renderTarget2.dispose(); bloom?.dispose(); composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: tier === 2 ? 2 : 4 })); composer.addPass(new RenderPass(scene, cam)); bloom = null; if (tier < 2) { bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), .22, .4, 1.6); composer.addPass(bloom) } composer.addPass(new OutputPass()) };
  const G = {
    THREE, renderer, scene, cam, mats, coins, tex, sparks, key, glowL, glowR, trayL, get tier() { return tier }, get bloom() { return bloom },
    setTier(t) { tier = t; key.shadow.mapSize.setScalar([2048, 2048, 1024][t]); key.shadow.map?.dispose(); key.shadow.map = null; makeComposer() },
    size(w, h) { const pr = Math.min(devicePixelRatio, [2, 1.6, 1.15][tier]); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); sm.uniforms.px.value = h * pr / 600; cam.aspect = w / h; cam.updateProjectionMatrix() },
    render(now) { sm.uniforms.time.value = now; composer.render() },
  };
  return G;
}
