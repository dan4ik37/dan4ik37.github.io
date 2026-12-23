// d37-warm-worker.js — startup2 step 6 (SITE_WARMUP): while the player is on the site, build the game's renderer once on an
// OffscreenCanvas in this hidden Worker and wait until the browser has compiled its pipelines (crates/d37-web/src/web.rs
// `warm_shaders`): the browser's shader cache then holds them and the game's own start skips those compiles. Nothing is
// drawn, nothing is sent anywhere. Messages: {module (the compiled wasm), canvas (an OffscreenCanvas, transferred), gl, maxMs}
// -> {type:'done', report} | {type:'error', error}. The page terminates the Worker whenever it wants (game opened, tab hidden).
import init, { warm_shaders } from './d37_web.js';

onmessage = async ({ data }) => {
  try {
    await init({ module_or_path: data.module });
    const report = await warm_shaders(data.canvas, !!data.gl, +data.maxMs || 240000);
    postMessage({ type: 'done', report: JSON.parse(report) });
  } catch (e) {
    postMessage({ type: 'error', error: String(e && e.message || e).slice(0, 300) });
  }
};
