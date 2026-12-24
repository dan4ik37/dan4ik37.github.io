// d37-world-worker.js — ep13-worker: the world of the D37 web build in its own thread (`?world=worker`). Its own
// instance of the engine's wasm runs the simulation (WorldWorker: core world + mover + game layer + its net link) on
// the native world thread's clock; the page's thread only draws. Glue only: the clock rule, the ticks and the
// messages' bytes are in the wasm (crates/d37-web/src/worker.rs, wire.rs).
// Messages: {type:'init', scene, save?, module?} -> {type:'frame', bytes} after every wake that ran ticks (the first
//   one = the world is ready); {type:'in', bytes} (the page's action state + commands, wire::Input);
//   {type:'pause'} / {type:'resume'} (the host paused the game); {type:'stop'}; an error -> {type:'error', error} (the world stops; the page shows its error screen).
// bytes are transferred ArrayBuffers both ways (no copies, no JSON on the hot path).
// EP14-config: init carries `config` (the page's settings layers as JSON): applied here before the world starts, so
//   this world runs the page's RULE values -> {type:'config', report: {hash, rules_hash}} (the page compares);
//   {type:'config', config} later = a live change (LOOK values only). {type:'alive'} every 2 s while no frame went
//   out (the pause menu): the page's watchdog knows a silent Worker from a dead one. {type:'debug_panic'} (tests).
// hotfix ep14: every frame carries its sequence number; the page asks for a keyframe inside its input bytes (a gap,
//   an overflow, a failed apply, a stall). {type:'quiet', on} = the page is hidden (on) / shown again (off): the
//   world keeps ticking but makes no frames while hidden (nothing piles up for a page that does not draw); shown
//   again, the next frame is a keyframe (WorldWorker::set_quiet).
import init, * as api from './d37_web.js';
import { rememberWorld, worldCacheEntry } from './planet-cache.js';
import { treeHands } from './planet-jobs.js';
const { WorldWorker, last_panic } = api;

const ACCOUNT_FOR_FRAME_POST_TIME = true;
// trees-now: the Workers that grow and lay this world's trees (they end with this one)
let trees = null;
let world = null, timer = 0, paused = false, lastPost = 0, lastPace = 0;
let queued = 0, wakeId = 0;
const pulse = new MessageChannel();
const now = () => performance.timeOrigin + performance.now();

pulse.port1.onmessage = ({ data }) => {
  if (data !== queued) return;
  queued = 0;
  wake();
};

function cancelWake() {
  clearTimeout(timer);
  timer = 0;
  queued = 0;
}

function fail(e) {
  let p = '';
  try { p = last_panic(); } catch (er) { /* the instance is gone */ }
  postMessage({ type: 'error', error: (p || String(e)).slice(0, 400) });
  cancelWake();
  world = null;
}

function wake(pauseAfterFrame = false) {
  timer = 0;
  if (!world || paused) return;
  let wait = 16;
  let scheduleFrom = 0;
  try {
    wait = world.wake(now());
    scheduleFrom = performance.now();
    const f = world.take_frame();
    if (f) { postMessage({ type: 'frame', bytes: f.buffer }, [f.buffer]); lastPost = performance.now(); }
    else if (performance.now() - lastPost > 2000) { postMessage({ type: 'alive' }); lastPost = performance.now(); }
    trees?.pump();
    const hitch = world.take_hitch?.();
    if (hitch) postMessage({ type: 'hitch', data: hitch });
    // ep14-perf's pacing numbers (WorldWorker::pace_stats, one JSON line) about once a second for the F3 numbers; an
    // engine build without the method: nothing
    if (typeof world.pace_stats === 'function' && performance.now() - lastPace > 1000) {
      lastPace = performance.now();
      try { postMessage({ type: 'pace', stats: String(world.pace_stats()).slice(0, 2000), trees: trees?.stats }); } catch (e) { /* numbers only */ }
    }
  } catch (e) { fail(e); return; }
  if (pauseAfterFrame) { paused = true; return; }
  const elapsed = ACCOUNT_FOR_FRAME_POST_TIME ? performance.now() - scheduleFrom : 0;
  const delay = wait - elapsed;
  if (delay > 0) {
    timer = setTimeout(wake, delay);
  } else {
    // Yield to the worker's message queue while avoiding nested zero-delay timer clamping during catch-up.
    queued = ++wakeId;
    pulse.port2.postMessage(queued);
  }
}

onmessage = async (ev) => {
  const m = ev.data;
  // real-car: the page has the machines' meshes (sent after the first frame, so the wasm is up)
  if (m.type === 'cars') { try { api.car_meshes_told(); } catch (e) { /* the simple shapes */ } return; }
  if (m.type === 'init') {
    // R-LATE-1213 startup split (PROFILE.md): the Worker's own steps, ms since its init message
    const boot = { t0: performance.now() }, step = (k) => { boot[k] = Math.round(performance.now() - boot.t0); };
    try {
      // the page passes the module it compiled already: no second download or compile
      await init({ module_or_path: m.module || new URL('./d37_web_bg.wasm', import.meta.url) });
      step('wasm');
      if (typeof m.config === 'string' && typeof api.config_apply === 'function') {
        let r = {};
        try { r = JSON.parse(api.config_apply(m.config, true)); } catch (e) { /* the defaults */ }
        postMessage({ type: 'config', report: { hash: r.hash || '', rules_hash: r.rules_hash || '', warnings: r.warnings || 0 } });
      }
      // (they compile and start while the world is made)
      if (typeof WorldWorker.prototype.tree_hands === 'function') trees = treeHands(m.module, m.touch === true);
      let graph, basins, cache;
      let fromDisk = false;
      if (m.hydroPorts) {
        const started = performance.now();
        try {
          const key = api.spawn_water_cache_key(m.scene);
          if (key) {
            cache = await worldCacheEntry(key);
            if (cache.record && api.valid_spawn_hydro(m.scene, cache.record.graph)) {
              ({ graph, basins } = cache.record);
              fromDisk = true;
            } else if (m.sceneHydro?.length && api.valid_spawn_hydro(m.scene, m.sceneHydro)) {
              // R-LATE-1213: the drainage the scene's start search built (the scene Worker): not built a second time
              graph = m.sceneHydro;
              boot.hydroFromScene = true;
            } else {
              graph = api.build_spawn_hydro(m.scene);
            }
          }
        } catch (e) {
          console.warn('d37 shared drainage:', e);
        }
        // R-LATE-1213 startup: the spawn chunks are planned HERE with the drainage just built (the page planned them
        // on its own thread, building the whole drainage again: 2.3-2.7 s, job26). The plan goes to the page first
        // (same Worker, so it lands before the 'hydro' message the page waits for), then each terrain Worker gets its
        // share with the graph.
        const parts = m.hydroPorts.map(() => []);
        if (m.planSpawn > 0 && graph?.length && typeof api.plan_spawn_chunks_hydro === 'function') {
          try {
            const jobs = api.plan_spawn_chunks_hydro(m.scene, m.planSpawn, graph);
            for (let at = 0; at + 1 < jobs.length; at += 2) parts[(at / 2) % parts.length].push(jobs[at], jobs[at + 1]);
          } catch (e) { console.warn('d37 spawn plan:', e); }
          step('plan');
        }
        const keys = parts.map((p) => Uint32Array.from(p));
        if (m.planSpawn > 0) postMessage({ type: 'spawn-plan', parts: keys.map((k) => k.slice()) });
        m.hydroPorts.forEach((port, i) => {
          if (graph?.length) {
            const workerGraph = graph.slice();
            const workerBasins = basins?.slice();
            const transfer = [workerGraph.buffer, keys[i].buffer];
            if (workerBasins) transfer.push(workerBasins.buffer);
            port.postMessage({ graph: workerGraph, basins: workerBasins, bootstrap: keys[i] }, transfer);
          } else {
            port.postMessage(null);
          }
          port.close();
        });
        const bytes = graph?.length ? graph.slice().buffer : null;
        const lakeBytes = basins?.length ? basins.slice().buffer : null;
        postMessage({ type: 'hydro', bytes, basins: lakeBytes, fromDisk, ms: performance.now() - started },
          [bytes, lakeBytes].filter(Boolean));
        boot.hydroFromDisk = fromDisk;
      }
      step('hydro');
      world = new WorldWorker(m.scene, m.save && m.save.length ? m.save : new Uint8Array(0), graph, basins);
      step('world_new');
      trees?.serve(world);

      if (m.profile) world.set_profile(true);
      if (m.slow > 1) world.set_slow(m.slow);   // tests: a phone emulation's CPU factor (DevTools cannot throttle Workers)
      // optim lane r2 (worker.rs WARM_START_TICKS): the world's first ticks — the weather's spin-up, the first forest
      // list — run now, while the page still shows its loading state, not as a frozen third of a second after it
      if (typeof world.warm_start === 'function') world.warm_start();
      step('warm_start');
      trees?.pump();
      delete boot.t0;
      postMessage({ type: 'boot', ms: boot });
      const prepared = cache && graph?.length ? world.basin_snapshot() : null;
      if (prepared?.length && !basins?.length) {
        const bytes = prepared.slice().buffer;
        postMessage({ type: 'spawn-basins', bytes }, [bytes]);
      }
      wake(m.pauseAfterFirstFrame === true);
      if (cache) {
        if (prepared) setTimeout(() => void rememberWorld(cache, graph, prepared), 0);
        else void cache.db.then(db => db?.close());
      }
    } catch (e) { fail(e); }
  } else if (m.type === 'in') {
    if (!world) return;
    try {
      world.input(new Uint8Array(m.bytes));
      // a stepped run (tests): tick at once instead of on the clock
      if (world.stepped()) { cancelWake(); wake(); }
    } catch (e) { fail(e); }
  } else if (m.type === 'config') {
    // a live change: the LOOK values (pacing numbers) — the RULE values stay the world's
    try { if (typeof api.config_apply === 'function') api.config_apply(String(m.config || '[]'), false); } catch (e) { /* keeps the old */ }
  } else if (m.type === 'debug_panic') {
    try { api.debug_panic('worker'); } catch (e) { fail(e); }
  } else if (m.type === 'profile' && world) {
    postMessage({ type: 'profile', report: world.profile() });
  } else if (m.type === 'ping') {
    // the page's watchdog asks before it calls the world dead (engine-host.js watchWorker): answered in every state, paused too
    postMessage({ type: 'alive' });
  } else if (m.type === 'quiet') {
    // an engine build without the method: frames go on as before
    try { if (world && typeof world.set_quiet === 'function') world.set_quiet(!!m.on); } catch (e) { fail(e); }
  } else if (m.type === 'pause') {
    // the host page paused the game (a sheet over it, the tab): no ticks until it resumes (time is dropped, as on
    // the page's thread)
    paused = true; cancelWake();
  } else if (m.type === 'resume') {
    if (paused) world?.resume_clock?.();
    paused = false; if (!timer && !queued) wake();
  } else if (m.type === 'stop') {
    cancelWake();
    try { world && world.free(); } catch (e) { /* gone */ }
    world = null;
  }
};
