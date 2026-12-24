// Loads the same WebAssembly physics build the site ships, but in Node.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { build } from 'esbuild';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
export const wasmFile = v => path.join(root, `node_modules/@dimforge/${v}/rapier_wasm3d_bg.wasm`);
// swap the package's `import "*.wasm"` for a manual start, so the page can stream the file itself
export const rapierPlugin = { name: 'rapier', setup(b) { b.onResolve({ filter: /rapier_wasm3d(\.js)?$/ }, a => a.importer.includes('@dimforge') ? { path: path.join(root, 'node_modules/@dimforge/rapier3d-simd/rapier_wasm3d_bg.js') } : null) } };
export async function loadRapier() {
  const out = path.join(root, 'node_modules/.cache/rapier-node.mjs');
  if (!fs.existsSync(out)) { fs.mkdirSync(path.dirname(out), { recursive: true }); const tmp = out + process.pid + '.mjs'; await build({ stdin: { contents: `export * as R from '@dimforge/rapier3d-simd/exports.js';export * as bg from '@dimforge/rapier3d-simd/rapier_wasm3d_bg.js';`, resolveDir: root }, bundle: true, format: 'esm', platform: 'node', outfile: tmp, plugins: [rapierPlugin] }); fs.renameSync(tmp, out) }
  const { R, bg } = await import(pathToFileURL(out)); const { instance } = await WebAssembly.instantiate(fs.readFileSync(wasmFile('rapier3d-simd')), { './rapier_wasm3d_bg.js': bg });
  bg.__wbg_set_wasm(instance.exports); instance.exports.__wbindgen_start?.(); return R;
}
