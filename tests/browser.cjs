const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), D = path.join(__dirname, '..', 'dist', 'site');
const T = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', json: 'application/json', woff2: 'font/woff2', mp3: 'audio/mpeg' };
exports.open = async (opt = {}, init) => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), ctx = await b.newContext(opt), errs = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.protocol === 'blob:' || u.protocol === 'data:') return r.continue(); let f = u.pathname === '/single' ? path.join(D, '../Coin_Pusher_Arcade.html') : path.join(D, u.pathname === '/' ? 'index.html' : u.pathname); if (u.host !== 'game.test') { errs.push('external ' + u.href); return r.abort() } if (!fs.existsSync(f)) return r.fulfill({ status: 404 }); r.fulfill({ body: fs.readFileSync(f), contentType: T[f.split('.').pop()] }) });
  await ctx.addInitScript(() => { window.DEBUG = true }); if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && errs.push(m.text())); return { b, ctx, p, errs };
};
exports.ready = p => p.waitForFunction(() => window.game?.ready, null, { timeout: 60000 });
