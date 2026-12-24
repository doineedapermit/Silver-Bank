// node tests/check.cjs — plays the built site in headless Chromium and checks the things that used to be broken.
const { open, ready } = require('./browser.cjs'); let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) bad++ };
const fast = () => localStorage.setItem('arcade-q', '2'), real = e => !/KHR_parallel/.test(e);
const jobs = {
  async money() {
    const { b, p, errs } = await open({ viewport: { width: 420, height: 420 } }, fast); await p.goto('http://game.test/'); await ready(p);
    await p.keyboard.press('Enter'); await p.waitForTimeout(400); ok('a drop costs 25¢', await p.evaluate(() => game.wallet) === 1975);
    const t = await p.evaluate(() => { const s = game.sim; let n = 0; for (const c of s.coins) if (n < 8 && c.p1[1] < 3 && c.p1[2] > 14) { c.b.setTranslation({ x: n * 2 - 8, y: -3, z: game.sim.cfg.depth + 3 }, true); n++ } for (let i = 0; i < 90; i++) s.step(); game.save(); return s.trayCoins().length }); await p.reload(); await ready(p);
    const r = await p.evaluate(() => game.sim.trayCoins().length); ok('uncollected winnings survive a reload', t >= 8 && r >= t, `${t} before, ${r} after`);
    const c = await p.evaluate(() => { const v = game.sim.trayCoins().reduce((a, c) => a + (c.type === 'g' ? 100 : 25), 0), w = game.wallet; game.collect(); return [v, game.wallet - w, game.sim.trayCoins().length] }); ok('Collect pays exactly what is in the tray', c[0] === c[1] && !c[2], c.join());
    const s = await p.evaluate(async () => { game.drop(); const n = game.sim.coins.length; await game.go(1); await game.go(0); await new Promise(r => setTimeout(r, 2500)); return [n, game.sim.coins.length] }); ok('switching machines keeps the coin that was still falling', s[1] >= s[0] - 3, s.join(' → ')); ok('no page errors', !errs.filter(real).length, errs.filter(real)[0]); await b.close();
  },
  async pause() {
    const { b, p } = await open({ viewport: { width: 420, height: 420 } }, fast); await p.goto('http://game.test/'); await ready(p); await p.keyboard.press('Enter'); await p.waitForTimeout(500); await p.click('#lobbyBtn'); await p.waitForTimeout(400);
    const d = await p.evaluate(async () => { const a = game.sim.t; await new Promise(r => setTimeout(r, 900)); return game.sim.t - a }); ok('game pauses behind the machine list', d === 0); await p.click('#lobbyClose'); await p.waitForTimeout(500);
    ok('closed menus cannot be focused', await p.evaluate(() => { const e = document.querySelector('.mc'); e.focus(); return document.activeElement !== e }));
    const a = await p.evaluate(async () => { const s = [game.AU.ctx.state]; Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 500)); s.push(game.AU.ctx.state); return s }); ok('sound stops when the tab is hidden', a[0] === 'running' && a[1] === 'suspended', a.join(' → ')); ok('sounds loaded', await p.evaluate(() => Object.keys(game.AU.S).length) >= 26); await b.close();
  },
  async view() {
    const { b, p } = await open({ viewport: { width: 1280, height: 800 } }, fast); await p.goto('http://game.test/'); await ready(p);
    for (const [width, height] of [[1280, 800], [1920, 1080], [390, 844], [360, 640], [844, 390], [820, 1180]]) { await p.setViewportSize({ width, height }); await p.waitForTimeout(900); const r = await p.evaluate(() => { const V = game.cam.position.constructor, y = (y, z) => new V(0, y, z).project(game.cam).y, d = document.documentElement; return { chute: y(31.8, -12), edge: y(0, game.sim.cfg.depth), over: d.scrollWidth > innerWidth || [...document.querySelectorAll('.key,.wal,.nm')].some(e => { const q = e.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.bottom > innerHeight + 1 || q.left < -1 || e.scrollWidth > e.clientWidth + 1) }) } }); ok(`${width}×${height}: chute and edge in view, nothing cut off`, r.chute < 1 && r.edge > -1 && !r.over, JSON.stringify(r)) } await b.close();
  },
  async cup() {
    const { b, p } = await open({ viewport: { width: 300, height: 400 } }, () => { localStorage.setItem('arcade-q', '2'); localStorage.setItem('arcade-cur', '"neon"') }); await p.goto('http://game.test/'); await ready(p);
    const r = await p.evaluate(() => { const s = game.sim; let hits = 0, tries = 0, on = s.on; s.on = (e, d) => { if (e === 'cup') hits++; on(e, d) }; for (let i = 0; i < 12; i++) { s.charge = 99; s.cupAmp = 0; s.drop(0); tries++; for (let k = 0; k < 30; k++) s.step() } return [hits, tries] }); ok('bonus cup catches every coin dropped into it', r[0] === r[1], r.join('/')); await b.close();
  },
  async single() {
    const { b, p, errs } = await open({ viewport: { width: 420, height: 420 } }, fast); await p.goto('http://game.test/single'); await ready(p); await p.keyboard.press('Enter'); await p.waitForTimeout(2500); ok('single-file version runs with no outside requests', !errs.filter(real).length, errs.filter(real)[0]); ok('single-file sounds load', await p.evaluate(() => Object.keys(game.AU.S).length) >= 26); await b.close();
  },
  async offline() { const { b, ctx, p } = await open({ viewport: { width: 420, height: 420 } }, fast); await ctx.route('**/*.wasm', r => r.abort()); await p.goto('http://game.test/'); await p.waitForTimeout(3000); const t = await p.textContent('#lt'); ok('a failed download is explained', /did not load/.test(t), t); await b.close() },
};
(async () => { const pick = process.argv.slice(2); for (const k of pick.length ? pick : Object.keys(jobs)) try { await jobs[k]() } catch (e) { ok(k, false, e.message.slice(0, 300)) } process.exit(bad ? 1 : 0) })();
