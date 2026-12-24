// Starts Rapier from a streamed .wasm file (about a third of the size of the all-in-one package).
import * as R from '@dimforge/rapier3d-simd/exports.js';
import * as bg from '@dimforge/rapier3d-simd/rapier_wasm3d_bg.js';
export async function startPhysics(source) {
  const src = await source(), imports = { './rapier_wasm3d_bg.js': bg }; let inst;
  if (src instanceof Response) { if (!src.ok) throw new Error('HTTP ' + src.status); const copy = src.clone(); try { inst = (await WebAssembly.instantiateStreaming(src, imports)).instance } catch (e) { inst = (await WebAssembly.instantiate(await copy.arrayBuffer(), imports)).instance } }
  else inst = (await WebAssembly.instantiate(src, imports)).instance;
  bg.__wbg_set_wasm(inst.exports); inst.exports.__wbindgen_start?.(); return R;
}
