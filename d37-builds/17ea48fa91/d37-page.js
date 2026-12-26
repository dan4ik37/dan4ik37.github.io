// d37-page.js — the page glue of the D37 web build (no simulation and no rendering here: both are in the wasm).
// It owns the canvas size, the keys, the mouse (pointer lock, or dragging where the browser refuses the lock),
// touch controls, the frame callback and the Workers (terrain columns of flat scenes, chunks of the planet).
// The default scene is the populated creative planet. Use ?scene=<url> to open a different scene.
// ?gl=1 forces WebGL2, ?auto=1 walks forward by itself, ?workers=0 builds on the main thread, ?hud=1 shows numbers,
// ?gpu_cull=1 enables experimental object and chunk culling on WebGPU.
// ?q=max|mid|low the graphics tier (mid by default), ?invert_y=1 moving the pointer up looks down, ?holes=1 the hole
// probe of the tests (a small second frame without the sky, read back: below-horizon pixels nothing was drawn on).
// Ground materials are made by code in the Workers at load.
// Touch screens: the left half is a move stick (run when pushed to the edge), the right half looks around,
// buttons: jump, «орбита ↔ земля», full screen, ⚙ the admin menu. The same action state as the keys.
// The character (the wasm draws it): G girl → boy → mannequin, P / 1-8 colour presets, M (held) opens the mouth —
// the test input of the mouth channel, N the slow test sine on / off; «🎤» in the admin menu feeds a microphone
// level instead (WebAudio, asked only on that click). Views: F6 / F7 / F8 or X — 3D, from the side, from above (2D views of the same world).
// The admin / test menu: ` or F10 (or ⚙), ?admin=1 shows it at load; its buttons run `app.admin(<command>)`.
// The wardrobe menu: B (or «Гардероб» in the admin menu) — body, colours per slot, the microphone; kept in this browser.
// EP14-config: ?cfg=<url>,<url> settings layers (lowest first; the site's are /d37-config/engine.json and
// /d37-config/games/<id>.json), ?tune=key:value,… a dev layer on top; fetched in parallel with the wasm, applied
// before the world starts (the world Worker gets the same layers), the HUD shows the hashes (crates/d37-app/src/config.rs).
import init, * as api from './d37_web.js';
import { finishChunkJob, finishDigJob, planetJobs, terrainHydroPorts, terrainWorkerCount, treeHands } from './planet-jobs.js';
import { loadSounds, fetchLayers, layersJson, PAGE_BUILD, wasmBuildOf, reloadForBuild, ENGINE_FILES } from './engine-host.js';
const { D37Web, ground_layer, wasm_memory_bytes } = api;

const q = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const canvas = $('view'), hud = $('hud'), hint = $('hint');
const TOUCH = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
const state = { ready: false, loaded: false, error: null, backend: '', firstFrameMs: null, loadedMs: null, frames: 0, fps: 0, stats: null, planet: null, workers: 0, isPlanet: false, quality: '', groundMs: 0, groundLayerMs: [], rejections: 0 };
// promise rejections nobody handled (tests count them: the page must not leave any)
addEventListener('unhandledrejection', (e) => { state.rejections++; console.warn('d37: unhandled rejection', e.reason); e.preventDefault(); });
window.__d37 = state;

// train-1212: the page's error log = the site's errlog (window.d37Err here or in a same-origin parent page), and the
// console always (the probes read it)
function errLog(kind, why) {
  const msg = String(why || '').slice(0, 300);
  console.warn('d37-page: ' + kind + ': ' + msg);
  let up = null;
  try { up = window.parent !== window ? window.parent : null; } catch (e) { /* no parent */ }
  for (const w of [window, up]) {
    try { if (w && typeof w.d37Err === 'function') { w.d37Err('d37-page: ' + kind, new Error(msg)); return; } } catch (e) { /* cross-origin parent */ }
  }
}

// a failure stops the page: the frame loop ends (state.error), the world Worker stops, the reason goes to the error
// log, and a short Russian message with one reload button covers the canvas — never a silent black frame.
// code: 'context-lost' (WebGL2 context or WebGPU device lost), 'start' (before the first frame), 'error' (later)
function fail(e, code) {
  if (state.error) return;
  state.error = String(e && e.message ? e.message : e);
  code = code || (state.firstFrameMs === null ? 'start' : 'error');
  state.errorCode = code;
  errLog(code, state.error);
  try { if (state.stopWorld) state.stopWorld(); } catch (er) { /* gone */ }
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (er) { /* not locked */ }
  const box = $('error');
  box.textContent = '';
  box.style.cssText = 'display:flex;flex-direction:column;gap:12px;color:#fff;font:15px/1.4 system-ui,sans-serif;z-index:20';
  box.setAttribute('role', 'alert');
  const line = (text, css) => { const d = document.createElement('div'); d.textContent = text; if (css) d.style.cssText = css; box.appendChild(d); };
  const lost = code === 'context-lost';
  line(lost ? 'Видеокарта сбросила картинку' : code === 'start' ? 'D37 не запустился' : 'Игра остановилась из-за ошибки', 'font-weight:700;font-size:19px');
  line(lost ? 'Так бывает, если браузеру не хватило памяти видеокарты. Перезагрузи страницу — игра запустится снова.' : 'Перезагрузи страницу. Если повторится — мы уже получили отчёт.');
  line(state.error.slice(0, 200), 'opacity:.55;font-size:12px;max-width:640px;word-break:break-word');
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'Перезагрузить';
  b.style.cssText = 'font:inherit;font-weight:700;padding:12px 22px;border-radius:12px;border:0;background:#ffb347;color:#1a1206;cursor:pointer;min-height:48px;align-self:center';
  b.addEventListener('click', (ev) => { ev.stopPropagation(); location.reload(); });
  box.appendChild(b);
}

// a lost WebGL2 context stops the page with the message (a lost WebGPU device: `device_lost`, polled in the frame)
canvas.addEventListener('webglcontextlost', (e) => {
  try { e.preventDefault(); } catch (er) { /* old event */ }
  fail('WebGL context lost' + (e.statusMessage ? ': ' + e.statusMessage : ''), 'context-lost');
});

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, TOUCH ? 1.5 : 2);
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; return true; }
  return false;
}

// ep13-worker: where the world ticks by default — 'worker' (its own thread) or '' (this page's thread); ?world=worker
// or ?world=main choose per page. Rollback: ''.
const WORLD_DEFAULT = (navigator.hardwareConcurrency || 2) >= 4 ? 'worker' : '';

async function main() {
  // one compile of the module; the world Worker gets it (no second download or compile)
  let module = null;
  const cfgUrls = (q.get('cfg') || '').split(',').map((u) => u.trim()).filter(Boolean).slice(0, 4);
  const tCfg = performance.now();
  const layersP = fetchLayers({ layers: cfgUrls.map((u, i) => ({ name: 'cfg' + i, url: new URL(u, location.href).href })) }).then((l) => { state.cfgFetchMs = Math.round(performance.now() - tCfg); return l; });
  const tScript = Math.round(performance.now());
  try { module = await WebAssembly.compileStreaming(fetch(new URL('./d37_web_bg.wasm', import.meta.url))); } catch (e) { module = null; }
  const tCompiled = Math.round(performance.now());
  // ep38 A2: a page script of one build never runs the wasm / glue of another (a stale cache): refetch and reload once
  if (PAGE_BUILD) {
    const wb = module ? wasmBuildOf(module) : '', gb = api.D37_GLUE_BUILD || '';
    state.build = { page: PAGE_BUILD, wasm: wb, glue: gb };
    if (wb !== PAGE_BUILD || gb !== PAGE_BUILD) await reloadForBuild((f) => new URL('./' + f, import.meta.url).href, ENGINE_FILES, 'wasm ' + wb + ', glue ' + gb);
    try { sessionStorage.removeItem('d37.buildreload.' + PAGE_BUILD); } catch (e) { /* storage off */ }
  }
  await init({ module_or_path: module || new URL('./d37_web_bg.wasm', import.meta.url) });
  // R-LATE-1212-04 timing split (milliseconds from navigation): wasm ready, renderer made, world in, first frame
  state.marks = { wasm: Math.round(performance.now()), script: tScript, compiled: tCompiled };
  // where a slow start goes before the page script runs: the previous document's unload, the response, the parse
  try {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav) Object.assign(state.marks, { unloadEnd: Math.round(nav.unloadEventEnd), fetchStart: Math.round(nav.fetchStart), responseEnd: Math.round(nav.responseEnd), domInteractive: Math.round(nav.domInteractive) });
    const w = performance.getEntriesByType('resource').find((e) => e.name.endsWith('d37_web_bg.wasm'));
    if (w) Object.assign(state.marks, { wasmFetchStart: Math.round(w.fetchStart), wasmResponseStart: Math.round(w.responseStart), wasmResponseEnd: Math.round(w.responseEnd) });
  } catch (e) { /* timing entries off */ }
  const cfgJson = layersJson(await layersP);
  if (typeof api.config_apply === 'function') { try { state.config = JSON.parse(api.config_apply(cfgJson, true)); } catch (e) { console.warn('d37 config', e); } }
  const workshop = q.get('workshop') === 'trees';
  const sceneUrl = q.get('scene') || new URL(workshop ? './scenes/tree_workshop.ron' : './scenes/creative.ron', import.meta.url).href;
  const res = await fetch(sceneUrl);
  if (!res.ok) throw new Error('сцена ' + sceneUrl + ': HTTP ' + res.status);
  const sceneText = await res.text();
  fitCanvas();
  // train-1212 (debug): ?gl_defer=0 = WebGL2 programs linked at once (not deferred)
  if (q.get('gl_defer') === '0' && typeof api.debug_gl_deferred === 'function') api.debug_gl_deferred(false);
  const app = await D37Web.create(canvas, q.get('gl') === '1');
  state.backend = app.backend();
  state.marks.renderer = Math.round(performance.now());
  if (q.get('gpu_cull') === '1' && typeof app.set_gpu_culling === 'function') {
    state.gpuCullingEnabled = await app.set_gpu_culling(true);
  }
  if (q.get('q')) { try { app.set_quality(q.get('q')); } catch (e) { fail(e); return; } }
  state.quality = app.quality();
  // ep15-look L2: the things' CC0 material images, beside the wasm (never inside it); missing files = plain colours
  if (typeof app.object_texture_classes === 'function') {
    const cls = app.object_texture_classes();
    cls.forEach((c, i) => ['albedo', 'surface'].forEach((k, kind) => {
      fetch(new URL('./materials/cc0/obj_' + c + '_' + k + '.png', import.meta.url))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((b) => { try { app.push_object_texture(i, kind, new Uint8Array(b)); } catch (e) { console.warn('object material', c, e); } })
        .catch(() => {});
    }));
  }
  // trees-now-skin (23.12): the near trees' pictures, made in a one-shot Worker (engine-host.js bakeIn, the same)
  if (typeof app.set_baked_trees === 'function' && typeof Worker !== 'undefined') {
    const w = new Worker(new URL('./d37-terrain-worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data: m }) => {
      w.terminate();
      state.treesBakeMs = m.bytes ? Math.round(m.ms) : -1;
      try { if (!m.bytes || !app.set_baked_trees(new Uint8Array(m.bytes))) console.warn('trees: no pictures', m.error || ''); } catch (e) { console.warn('trees', e); }
    };
    w.postMessage({ type: 'bake-trees', size: TOUCH ? 256 : 512 });
  }
  // the player's setting: moving the mouse / finger up looks down (off by default): ?invert_y=1 (or 0), remembered
  // in this browser
  let invY = q.get('invert_y');
  try { if (invY === null) invY = localStorage.getItem('d37.invert_y'); else localStorage.setItem('d37.invert_y', invY); } catch (e) { /* storage blocked */ }
  app.set_invert_y(invY === '1');
  // tests: look() -> [yaw, pitch] in degrees; look(dx, dy) turns as a mouse move would, then returns the angles
  state.look = (dx, dy) => { if (dx !== undefined) (app.turn_look ? app.turn_look(dx, dy || 0) : app.add_look(dx, dy || 0)); return Array.from(app.look_deg()); };

  // Workers: each has its own copy of the wasm and one builder (terrain columns, or planet chunks)
  const pool = [];
  const dispatchPlanetJobs = planetJobs(app, pool);
  const streamBeforeFirstFrame = () => {
    if (state.frames || !app.is_planet()) return;
    dispatchPlanetJobs(pool.filter(s => s.initialized && !s.busy && !s.dead), false);
  };
  const worldWanted = (q.get('world') || WORLD_DEFAULT) === 'worker' && typeof Worker !== 'undefined' && typeof app.load_scene_remote === 'function';
  if (q.get('workers') !== '0' && typeof Worker !== 'undefined') {
    const n = terrainWorkerCount(navigator.hardwareConcurrency || 2, TOUCH, worldWanted);
    for (let i = 0; i < n; i++) {
      try {
        const w = new Worker(new URL('./d37-terrain-worker.js', import.meta.url), { type: 'module' });
        const slot = { w, ready: false, busy: false, dead: false };
        w.onmessage = (ev) => {
          const m = ev.data;
          if (m.type === 'ready') { slot.ready = true; streamBeforeFirstFrame(); return; }
          if (m.type === 'done') {
            slot.busy = false;
            try { app.push_result(m.cx, m.cz, m.lo, m.hi, new Uint8Array(m.bytes), m.ms); } catch (e) { fail(e); }
          }
          if (m.type === 'chunk' || m.type === 'chunk-cancelled') {
            try { finishChunkJob(app, slot, m); streamBeforeFirstFrame(); } catch (e) { fail(e); }
          }
          if (m.type === 'dig') {
            try { finishDigJob(app, slot, m); } catch (e) { fail(e); }
            if (m.error) console.warn('d37 cave worker', m.error);
          }
          if (m.type === 'scatter') {
            slot.busy = false; slot.scatter = false;
            if (m.error) console.warn('d37 scatter worker', m.error);
            else try { app.push_scatter(new Uint8Array(m.bytes)); } catch (e) { fail(e); }
          }
          if (m.type === 'ground') {
            slot.busy = false; slot.ground = false;
            state.groundLayerMs.push(m.ms);
            try { app.push_ground(new Uint8Array(m.bytes)); state.groundMs = app.ground_ms(); } catch (e) { fail(e); }
          }
          if (m.type === 'error') fail(m.error);
        };
        w.onerror = (e) => { slot.dead = true; finishChunkJob(app, slot); finishDigJob(app, slot); console.warn('d37 worker failed', e.message); };
        pool.push(slot);
      } catch (e) { console.warn('d37: no worker', e); }
    }
  }
  state.workers = pool.length;
  const initTerrain = () => {
    const planet = app.is_planet();
    for (const s of pool) {
      if (s.initialized) continue;
      const hydroPort = s.hydroPort;
      s.w.postMessage({ type: 'init', scene: sceneText, planet, module, hydroPort }, hydroPort ? [hydroPort] : []);
      s.hydroPort = undefined;
      s.initialized = true;
    }
    // Send the first jobs with init. The worker can queue them while its
    // builder starts, even when the page is already inside its first frame.
    streamBeforeFirstFrame();
  };
  // ep13-worker: the world in its own thread (?world=worker); any failure falls back to this page's thread
  let ww = null;
  if (worldWanted) {
    let w = null;
    try {
      w = new Worker(new URL('./d37-world-worker.js', import.meta.url), { type: 'module' });
      let graph, basins, preparedBasins, firstFrame;
      let markHydroReady;
      const hydroReady = new Promise(resolve => { markHydroReady = resolve; });
      const ready = new Promise((res, rej) => {
        const to = setTimeout(() => rej(new Error('no first world frame in 20 s')), 20000);
        w.onmessage = (ev) => {
          const m = ev.data;
          if (m.type === 'frame') {
            clearTimeout(to);
            firstFrame ??= m.bytes;
            markHydroReady();
            res();
          } else if (m.type === 'hydro') { graph = m.bytes; basins = m.basins; state.hydro = { ms: Math.round(m.ms), fromDisk: !!m.fromDisk, at: Math.round(performance.now()) }; markHydroReady(); }
          else if (m.type === 'spawn-basins') preparedBasins = m.bytes;
          else if (m.type === 'config') state.workerConfig = m.report;
          else if (m.type === 'error') { clearTimeout(to); rej(new Error(m.error)); }
        };
        w.onerror = (e) => { clearTimeout(to); try { e.preventDefault(); } catch (er) { /* old event */ } rej(new Error(e.message || 'the world Worker did not load')); };
      });
      const profile = q.get('world_profile') === '1';
      const hydroPorts = typeof api.build_spawn_hydro === 'function' ? terrainHydroPorts(pool) : undefined;
      w.postMessage({ type: 'init', scene: sceneText, save: null, module, touch: TOUCH, profile, slow: +(q.get('world_slow') || 1), config: cfgJson, hydroPorts }, hydroPorts || []);
      await Promise.race([hydroReady, ready]);
      app.load_scene_remote(sceneText, pool.length > 0, graph ? new Uint8Array(graph) : undefined,
        basins ? new Uint8Array(basins) : undefined);
      initTerrain();
      await ready;
      if (preparedBasins) {
        try { app.install_boot_basins(new Uint8Array(preparedBasins)); }
        catch (e) { console.warn('d37 spawn basins:', e); }
        preparedBasins = null;
      }
      app.warm_spawn_water?.();
      app.world_in(new Uint8Array(firstFrame));
      if (profile) state.requestWorldProfile = () => { state.worldProfile = null; w.postMessage({ type: 'profile' }); };
      w.onmessage = (ev) => {
        const m = ev.data;
        if (m.type === 'frame') app.world_in(new Uint8Array(m.bytes));
        else if (m.type === 'profile') state.worldProfile = m.report;
        else if (m.type === 'hitch') app.world_hitch?.(m.data);
        else if (m.type === 'pace') { state.paceStats = m.stats; state.treeStats = m.trees; }   // ep14-perf: the world Worker's pacing line (F3)
        else if (m.type === 'error') fail('world Worker: ' + m.error);
      };
      w.onerror = (e) => fail('world Worker: ' + (e.message || 'error'));
      // hotfix ep14: a hidden tab draws nothing: the Worker stops sending frames (the world keeps ticking); shown
      // again, the page and the Worker start again from a keyframe
      document.addEventListener('visibilitychange', () => {
        const hidden = document.visibilityState === 'hidden';
        try { w.postMessage({ type: 'quiet', on: hidden }); if (!hidden && typeof app.world_resync === 'function') app.world_resync(); } catch (e) { /* gone */ }
      });
      ww = w;
      state.stopWorld = () => { try { w.terminate(); } catch (e) { /* gone */ } };
    } catch (e) {
      console.warn('d37: world Worker off —', String(e && e.message || e).slice(0, 200));
      state.worldFallback = { why: String(e && e.message || e).slice(0, 200), at: Math.round(performance.now()) };
      try { w && w.terminate(); } catch (er) { /* gone */ }
      for (const slot of pool) {
        slot.hydroPort?.close();
        slot.hydroPort = undefined;
        slot.w.postMessage({ type: 'hydro-cancel' });
      }
    }
  }
  state.world = ww ? 'worker' : 'main';
  document.addEventListener('visibilitychange', () => app.reset_frame_clock?.());
  state.hitchStats = () => app.hitch_stats ? JSON.parse(app.hitch_stats()) : [];
  state.worldStats = () => JSON.parse(app.world_stats());
  state.memBytes = () => wasm_memory_bytes();
  if (!ww) {
    const tl = performance.now();
    app.load_scene(sceneText, pool.length > 0);
    state.trees = treeHands(module, TOUCH); state.trees.serve(app); state.treeStats = state.trees.stats;
    state.marks.mainLoadSceneMs = Math.round(performance.now() - tl);
    initTerrain();
  }
  state.marks.worldIn = Math.round(performance.now());
  state.app = app;   // tests read the character's state through stats() and drive admin()
  const planet = app.is_planet();
  state.isPlanet = planet;

  // input: the keys held right now -> one action state
  const keys = new Set();
  let fly = false, third = true;
  const stick = { id: -1, x0: 0, y0: 0, sx: 0, sy: 0 }, look = { id: -1, x: 0, y: 0 };
  let touchJump = false, touchCrouch = false, orbitHeld = false;
  // interact (E) = the second button byte's first bit (d37_mover::BTN2_INTERACT), sent as bit 8 of set_move
  const BTN = { run: 1, jump: 2, crouch: 4, fly: 8, orbit: 16, act: 32, use: 64, guard: 128, interact: 256, throw: 512 };
  // EP7 the game layer (a scene with a `game` block): the HUD is drawn and hit tested by the engine; the page forwards
  // keys / pointers and keeps the world's save in this browser (local storage; the site's host may use save() instead)
  const game = app.game_on();
  state.game = game;
  const mouse = { act: false, use: false };
  const saveKey = 'd37.game.' + (sceneText.match(/name:\s*"([^"]+)"/) || [0, 'world'])[1];
  if (game) {
    app.game_set_touch(TOUCH);
    try { const t = localStorage.getItem(saveKey); if (t) app.game_load(t); } catch (e) { /* storage blocked: a fresh world */ }
    state.gameSaves = 0;
  }
  const toCanvas = (e) => [e.clientX * canvas.width / Math.max(1, canvas.clientWidth), e.clientY * canvas.height / Math.max(1, canvas.clientHeight)];
  function publish() {
    const k = (c) => keys.has(c);
    let forward = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
    const strafe = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
    // ep28: the auto-walk starts with the full terrain (`state.loaded`, published then), not with the first frame: the
    // gap between the two varies run to run, and the meadow's walk line meets the sofa at (-77, 31) 5.6 s in, where
    // the body creeps along its face at 0.13 m/s for 2.5 s (native probe) — a slow load put web-e2e's window there
    if (q.get('auto') === '1' && state.loaded) forward = 1;
    let b = 0;
    let sx = strafe, sf = forward;
    if (stick.id !== -1) { sx += stick.sx; sf += stick.sy; if (Math.hypot(stick.sx, stick.sy) > 0.9) b |= BTN.run; }
    sx = Math.max(-1, Math.min(1, sx)); sf = Math.max(-1, Math.min(1, sf));
    if (touchJump) b |= BTN.jump;
    if (k('ShiftLeft') || k('ShiftRight')) b |= BTN.run;
    if (k('Space')) b |= BTN.jump;
    if (touchCrouch || k('ControlLeft') || k('ControlRight') || k('KeyC')) b |= BTN.crouch;
    if (fly) b |= BTN.fly;
    if (planet && (orbitHeld || k('KeyO'))) b |= BTN.orbit;
    if (game && (mouse.act || k('Mouse0'))) b |= BTN.act; // (the act action's canonical code is Mouse0 since E became interact)
    if (game && k('KeyE')) b |= BTN.interact;
    if (game && k('KeyG')) b |= BTN.throw; // R-LATE-1217-06 c: G tap = drop, hold = aim, release = throw
    if (game && mouse.use) b |= BTN.use;
    if (game && k('KeyQ')) b |= BTN.guard; // combat v1: hold = block, tap = dodge
    if (game && app.game_paused()) { app.set_move(0, 0, 0); return; }
    app.set_move(sx, sf, b);
  }
  state.press = (code, ms) => { keys.add(code); publish(); onKey(code); setTimeout(() => { keys.delete(code); publish(); if (code === 'KeyM') app.set_mouth_test(0); }, ms || 120); };   // tests
  // the character, the views and the admin menu (one command language with the native client: app.admin)
  let body = 'girl', palette = 0, view = 0, sine = false;
  const NEXT_BODY = { girl: 'boy', boy: 'mannequin', mannequin: 'girl' };
  const VIEWS = ['persp', 'side', 'top'];
  // every accepted body choice (G and the menu's buttons alike) is where the next G starts from: a menu pick that was
  // not kept sent G on from a stale body (13.11 owner: «нельзя обратно переключиться на другого перса»)
  const run = (cmd) => { try { const r = app.admin(cmd); state.lastAdmin = r; for (const m of cmd.matchAll(/(?:^|;)\s*character\s+(\w+)/g)) if (NEXT_BODY[m[1]]) body = m[1]; state.body = body; if (r.startsWith('shot:')) state.shotNext = r.slice(5); return r; } catch (e) { state.lastAdmin = 'отказ: ' + e; return state.lastAdmin; } };
  if (workshop) {
    const { treeWorkshop } = await import('./tree-workshop.js');
    app.set_game_hud?.(false);
    if (game) treeWorkshop(run);
  }
  function onKey(code) {
    if (code === 'KeyG') { body = NEXT_BODY[body] || 'girl'; run('character ' + body); }
    if (code === 'KeyN') { sine = !sine; run(sine ? 'mouth sine' : 'mouth 0'); }
    if (code === 'KeyP') { palette = (palette + 1) % 8; run('palette ' + palette); }
    if (game) {
      const was = app.game_paused();
      const took = app.game_key(code);
      gameActs();
      if (took) {
        if (app.game_menu_open()) unlockMouse();
        // Esc / ПРОДОЛЖИТЬ from the keyboard: the mouse goes back to the game
        else if (was && !TOUCH && document.pointerLockElement !== canvas && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* dragging works */ } }
        return;
      }
      if (/^(F[1235]|F11|Escape)$/.test(code)) return;   // the game's keys, nothing else here (W9 keys)
    }
    if (/^Digit[1-8]$/.test(code)) { palette = Number(code.slice(5)) - 1; run('palette ' + palette); }
    if (code === 'KeyM') app.set_mouth_test(1);
    if (code === 'F6' || code === 'F7' || code === 'F8') { view = { F6: 0, F7: 1, F8: 2 }[code]; run('view ' + VIEWS[view]); }
    if (code === 'KeyX') { view = (view + 1) % 3; run('view ' + VIEWS[view]); }
    if (code === 'Backquote' || code === 'F10') toggleAdmin();
    if (code === 'KeyB') { run('wardrobe toggle'); syncWardrobe(); }
  }
  // the wardrobe menu (B, or «Гардероб» in the admin menu): the panel is drawn from app.wardrobe_json(); every
  // choice is an admin command (`character`, `tint`) — the same language as the native client's menu. The body is
  // ONE «set body» command (any of the three from any state). The colours and the body are kept in this browser.
  // A garment is cut for one body: this version recolours, it does not move clothes between the girl and the boy.
  const wardrobe = $('wardrobe');
  let wSlot = null, wHue = 330, wSat = 0.3, wVal = 1;
  let evoMsg = ''; // the last refusal of the «Эволюция» tab (not enough points …), shown above its rows
  const hex2 = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
  const hsv = (h, sat, v) => { const c = v * sat, hp = (((h % 360) + 360) % 360) / 60, x = c * (1 - Math.abs((hp % 2) - 1)); const m = v - c; const [r, g, b] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x]; return hex2(r + m) + hex2(g + m) + hex2(b + m); };
  function keepWardrobe() { try { localStorage.setItem('d37.look', app.wardrobe_look()); localStorage.setItem('d37.character', body); } catch (e) { /* storage blocked */ } }
  function wrun(cmd) {
    const r = run(cmd);
    const m = /^character (\w+)$/.exec(cmd);
    if (m && !r.startsWith('отказ')) body = m[1];
    keepWardrobe();
    // the body changes on the next tick: draw the panel again after it
    setTimeout(buildWardrobe, m ? 120 : 0);
    return r;
  }
  function btn(text, on, click) { const b = document.createElement('button'); b.textContent = text; if (on) b.className = 'on'; b.addEventListener('click', (e) => { e.stopPropagation(); click(); }); return b; }
  function buildWardrobe() {
    if (wardrobe.style.display !== 'block') return;
    const w = JSON.parse(app.wardrobe_json());
    wardrobe.textContent = '';
    const title = document.createElement('div'); title.className = 'atitle'; title.textContent = 'Гардероб (B — закрыть)'; wardrobe.appendChild(title);
    const row = (label) => { const h = document.createElement('div'); h.className = 'agroup'; h.textContent = label; wardrobe.appendChild(h); const r = document.createElement('div'); r.className = 'arow'; wardrobe.appendChild(r); return r; };
    const rb = row('Тело');
    for (const b of w.bodies) rb.appendChild(btn(b.label, b.name === w.body, () => wrun('character ' + b.name)));
    if (!w.slots.length) { const n = document.createElement('div'); n.className = 'astatus'; n.textContent = 'У манекена нет одежды и цветов'; wardrobe.appendChild(n); }
    if (!w.slots.find((x) => x.slot === wSlot)) wSlot = w.slots.length ? w.slots[0].slot : null;
    for (const sl of w.slots) {
      const r = row(sl.label + (sl.slot === wSlot ? ' ◂' : ''));
      r.appendChild(btn('свой', sl.color === null, () => { wSlot = sl.slot; wrun('tint ' + w.body + ' ' + sl.slot + ' own'); }));
      for (const c of sl.swatches) {
        const b = btn('', sl.color === c, () => { wSlot = sl.slot; wrun('tint ' + w.body + ' ' + sl.slot + ' ' + c); });
        b.className += ' sw'; b.style.background = '#' + c; b.title = '#' + c; r.appendChild(b);
      }
    }
    if (wSlot) {
      const range = (label, min, max, step, val, set) => { const r = row(label); const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = val; i.addEventListener('input', () => { set(Number(i.value)); wrun('tint ' + w.body + ' ' + wSlot + ' ' + hsv(wHue, Math.max(wSat, 0.3), wVal)); }); r.appendChild(i); };
      range('Оттенок', 0, 359, 1, wHue, (v) => { wHue = v; });
      range('Яркость', 0.25, 1, 0.01, wVal, (v) => { wVal = v; });
    }
    // W9 «Эволюция»: parts on the skeleton (ears, tail, horns…) and a covering, drawn from app.evo_json(); every button
    // is an app.evo_admin command (in a world the world pays with evolution points; here — a free try-on). Kept in
    // this browser as d37.evo. Older engine builds have no evo_* — the section is simply not shown.
    if (app.evo_json) {
      const e = JSON.parse(app.evo_json());
      if (e.cats) {
        const erun = (cmd) => {
          evoMsg = '';
          try { app.evo_admin(cmd); } catch (er) { evoMsg = String((er && er.message) || er || 'нельзя'); } // refused: say why
          try { localStorage.setItem('d37.evo', app.evo_look()); } catch (er) { /* storage blocked */ }
          buildWardrobe();
        };
        const h = document.createElement('div'); h.className = 'atitle'; h.textContent = 'Эволюция' + (e.points === null || e.points === undefined ? '' : ' (очки: ' + e.points + ')') + (e.fx ? ' — ' + e.fx : ''); wardrobe.appendChild(h);
        if (evoMsg) { const m = document.createElement('div'); m.className = 'atitle'; m.textContent = evoMsg; wardrobe.appendChild(m); }
        for (const c of e.cats) {
          const r = row(c.icon + ' ' + c.name);
          r.appendChild(btn('нет', c.worn === null, () => erun('off ' + c.id)));
          for (const pt of c.parts) { const b = btn(pt.icon + ' ' + pt.name + (e.points === null || pt.owned ? '' : ' · ' + pt.cost), pt.worn, () => erun('wear ' + pt.id + (c.col !== null ? ' ' + c.col : ''))); b.title = pt.fx + (e.points === null ? '' : ' · ' + pt.cost + ' очк.'); r.appendChild(b); }
          if (c.worn !== null) {
            const rc = row('цвет: ' + c.name);
            for (const col of e.colors) { const b = btn('', c.col === col.i, () => erun('color ' + c.id + ' ' + col.i)); b.className += ' sw'; b.style.background = '#' + col.hex; b.title = col.name; rc.appendChild(b); }
          }
        }
        const rs = row('Покров');
        let cover = null;
        for (const cv of e.coverings) { if (cv.worn) cover = cv; const b = btn(cv.icon + ' ' + cv.name, cv.worn, () => erun('skin ' + cv.id)); b.title = cv.fx; rs.appendChild(b); }
        if (cover && cover.id !== 'skin') {
          const rc = row('цвет: ' + cover.name);
          for (const col of e.colors) { const b = btn('', e.cover_col === col.i, () => erun('color skin ' + col.i)); b.className += ' sw'; b.style.background = '#' + col.hex; b.title = col.name; rc.appendChild(b); }
        }
        row('').appendChild(btn('Снять всё', false, () => erun('reset')));
      }
    }
    const rm = row('Микрофон');
    rm.appendChild(btn(micStarted ? '🎤 вкл (нажми — выкл)' : '🎤 выкл (нажми — вкл)', micStarted, () => { startMic().then(() => buildWardrobe()); }));
    const re = row('');
    if (w.slots.length) re.appendChild(btn('Свои цвета (сброс)', false, () => wrun('tint ' + w.body + ' reset')));
    re.appendChild(btn('Готово', false, () => { run('wardrobe off'); syncWardrobe(); }));
  }
  function syncWardrobe() {
    const show = app.wardrobe_shown();
    wardrobe.style.display = show ? 'block' : 'none';
    state.wardrobeShown = show;
    if (show) { if (document.pointerLockElement) document.exitPointerLock(); buildWardrobe(); }
  }
  state.syncWardrobe = syncWardrobe;
  // the choice of an earlier visit
  try {
    const look = localStorage.getItem('d37.look'); if (look) run('look ' + look);
    const evo = localStorage.getItem('d37.evo'); if (evo && app.evo_admin) { try { app.evo_admin('look ' + evo); } catch (e) { /* an older save */ } }
    const ch = localStorage.getItem('d37.character'); if (ch && NEXT_BODY[ch]) { body = ch; run('character ' + ch); }
  } catch (e) { /* storage blocked */ }
  // the admin menu: buttons from app.admin_items(), grouped; touch and mouse alike
  const admin = $('admin');
  let micStarted = false;
  function buildAdmin() {
    admin.textContent = '';
    const title = document.createElement('div'); title.className = 'atitle'; title.textContent = 'Меню админа (` или F10 — скрыть)'; admin.appendChild(title);
    let group = '', box = null;
    for (const it of JSON.parse(app.admin_items())) {
      if (it.group !== group) {
        group = it.group;
        const h = document.createElement('div'); h.className = 'agroup'; h.textContent = group; admin.appendChild(h);
        box = document.createElement('div'); box.className = 'arow'; admin.appendChild(box);
      }
      const b = document.createElement('button'); b.textContent = it.label; b.dataset.cmd = it.cmd;
      b.addEventListener('click', (e) => {
        e.stopPropagation(); status.textContent = run(it.cmd); syncWardrobe();
        if (it.cmd.startsWith('tune page')) toggleTune();
      });
      box.appendChild(b);
    }
    // EP7: the page «Настройка вида» — one slider per look tuning number (app.tune_json(); the same table as the native
    // menu and tuning/look.ron); every change is an admin command `tune <key> <value>`, kept in this browser
    const tune = document.createElement('div'); tune.id = 'atune'; tune.style.display = 'none'; admin.appendChild(tune);
    state.tuneBox = tune;
    // the page's own: the mouth by the microphone (the voice server feeds the same input later)
    const mic = document.createElement('button'); mic.textContent = '🎤 Рот по голосу'; mic.id = 'amic';
    mic.addEventListener('click', (e) => { e.stopPropagation(); startMic().then((m) => { status.textContent = m; }); });
    box.appendChild(mic);
    const status = document.createElement('div'); status.className = 'astatus'; admin.appendChild(status);
  }
  function tuneSave() {
    try { const m = {}; for (const r of JSON.parse(app.tune_json())) m[r.key] = r.value; localStorage.setItem('d37.tune', JSON.stringify(m)); } catch (e) { /* storage blocked */ }
  }
  function buildTune() {
    const box = state.tuneBox; if (!box) return;
    box.textContent = '';
    const h = document.createElement('div'); h.className = 'agroup'; h.textContent = 'Настройка вида (свет, небо, персонаж)'; box.appendChild(h);
    let group = '';
    for (const r of JSON.parse(app.tune_json())) {
      if (r.group !== group) { group = r.group; const g = document.createElement('div'); g.className = 'agroup'; g.textContent = group; box.appendChild(g); }
      const row = document.createElement('label'); row.style.cssText = 'display:block;font-size:12px;margin:3px 0';
      const name = document.createElement('div'); row.appendChild(name);
      const show = (v) => { name.textContent = r.label + ': ' + (Math.round(v * 1000) / 1000); };
      show(r.value);
      const inp = document.createElement('input'); inp.type = 'range'; inp.min = r.min; inp.max = r.max; inp.step = (r.max - r.min) / 200; inp.value = r.value;
      inp.style.cssText = 'width:100%;touch-action:none';
      inp.addEventListener('input', (e) => { e.stopPropagation(); run('tune ' + r.key + ' ' + inp.value); show(Number(inp.value)); tuneSave(); });
      row.appendChild(inp); box.appendChild(row);
    }
    const rowb = document.createElement('div'); rowb.className = 'arow'; box.appendChild(rowb);
    const text = document.createElement('textarea'); text.readOnly = true; text.style.cssText = 'display:none;width:100%;height:160px;font:11px monospace;margin-top:6px';
    const bt = document.createElement('button'); bt.textContent = 'Текст для файла tuning/look.ron';
    bt.addEventListener('click', (e) => { e.stopPropagation(); text.value = app.tune_text(); text.style.display = 'block'; text.select(); });
    const br = document.createElement('button'); br.textContent = 'Сброс';
    br.addEventListener('click', (e) => { e.stopPropagation(); run('tune reset'); try { localStorage.removeItem('d37.tune'); } catch (x) { /* storage blocked */ } buildTune(); });
    rowb.appendChild(bt); rowb.appendChild(br); box.appendChild(text);
  }
  function toggleTune(on) {
    const box = state.tuneBox; if (!box) return;
    const show = on === undefined ? box.style.display !== 'block' : on;
    if (show) buildTune();
    box.style.display = show ? 'block' : 'none';
    if (show) box.scrollIntoView({ block: 'start' });
  }
  state.toggleTune = toggleTune;
  // the look tuning of an earlier visit (this browser only)
  try {
    const t = JSON.parse(localStorage.getItem('d37.tune') || 'null');
    if (t) for (const k of Object.keys(t)) if (/^[a-z_]+$/.test(k) && Number.isFinite(Number(t[k]))) run('tune ' + k + ' ' + Number(t[k]));
  } catch (e) { /* storage blocked or old text */ }
  function toggleAdmin(on) {
    const show = on === undefined ? admin.style.display !== 'block' : on;
    if (show && !admin.childElementCount) buildAdmin();
    admin.style.display = show ? 'block' : 'none';
    state.adminShown = show;
    if (show && document.pointerLockElement) document.exitPointerLock();
  }
  state.toggleAdmin = toggleAdmin;
  // the microphone is a toggle: the second click stops the tracks, closes the audio context and the level timer
  let micSrc = null;
  async function startMic() {
    if (micSrc) {
      clearInterval(micSrc.timer); micSrc.stream.getTracks().forEach((t) => t.stop());
      try { await micSrc.ctx.close(); } catch (e) { /* already closed */ }
      micSrc = null; micStarted = false; state.micLevel = 0; app.set_mouth_level(0);
      return 'микрофон выключен';
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'микрофон недоступен в этом браузере';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      // the context was made after an awaited permission prompt: stricter browsers start it suspended
      if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) { /* the level stays 0 */ } }
      const an = ctx.createAnalyser(); an.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Float32Array(an.fftSize);
      micStarted = true;
      state.micLevel = 0;
      // the level (RMS, scaled) a few dozen times a second; the engine smooths it into the mouth channel
      const timer = setInterval(() => { an.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; const l = Math.min(1, Math.sqrt(e / buf.length) * 6); state.micLevel = l; app.set_mouth_level(l); }, 33);
      micSrc = { stream, ctx, timer };
      return 'микрофон слушается: рот открывается по голосу (ещё раз — выключить)';
    } catch (err) { return 'микрофон не дали: ' + err; }
  }
  state.setFly = (on) => { fly = !!on; publish(); };   // tests: free flight held on (as after F)
  // ── W9 keys: Esc / F1–F11 are the game's (game/pause.rs); fullscreen with the keyboard lock; F2 pictures in memory ──
  let selfRelease = false, hadLock = false, pauseAt = -1e9;
  function unlockMouse() { if (document.pointerLockElement === canvas) { selfRelease = true; try { document.exitPointerLock(); } catch (e) { /* gone */ } } }
  const kb = navigator.keyboard && navigator.keyboard.lock ? navigator.keyboard : null;
  function toggleFull() {
    const el = document.documentElement;
    try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) { /* no fullscreen */ }
  }
  state.shots = [];
  state.shotWanted = false;
  // R-LATE-1120-01: the profiler's КОПИРОВАТЬ: the «ЗАМЕР» report to the clipboard (local only, nothing is sent)
  function copyReport(eng) {
    let text = '';
    try { text = String(eng.prof_report()); } catch (e) { return; }
    const fallback = () => { try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } catch (e) { /* no clipboard */ } };
    try { navigator.clipboard.writeText(text).catch(fallback); } catch (e) { fallback(); }
    state.copiedReport = text;
  }
  function gameActs() {
    for (let i = 0; i < 8; i++) {
      const a = app.game_act();
      if (!a) return;
      state.lastAct = a;
      if (a === 'camera') { third = !third; app.set_third_person(third); }
      else if (a === 'fullscreen') toggleFull();
      else if (a === 'shot') state.shotWanted = true;
      else if (a === 'copy') copyReport(app);
      else if (a === 'exit') { unlockMouse(); state.exited = true; if (q.get('stay') !== '1') location.href = '/'; }
    }
  }
  document.addEventListener('fullscreenchange', () => {
    if (!kb) return;
    try { if (document.fullscreenElement) { const p = kb.lock(['Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11']); if (p && p.catch) p.catch(() => {}); hint.textContent = 'Esc теперь у игры (пауза). Выйти из полного экрана — удерживай Esc'; } else kb.unlock(); } catch (e) { /* not allowed */ }
  });
  // the browser took the mouse back with Esc (the key never reaches the page): the game's pause menu opens
  document.addEventListener('pointerlockchange', () => {
    const lockedNow = document.pointerLockElement === canvas;
    if (game && !lockedNow && hadLock && !selfRelease && !app.game_menu_open()) { app.game_pause(true); pauseAt = performance.now(); keys.clear(); publish(); }
    hadLock = lockedNow;
    selfRelease = false;
  });
  addEventListener('keydown', (e) => {
    // W9 keys: F5 never reloads, F1 / F3 / F11 never reach the browser; F12 stays the browser's
    if (/^F([1-9]|1[01])$/.test(e.code) || (game && e.code === 'Escape')) e.preventDefault();
    if (game && e.code === 'Escape' && performance.now() - pauseAt < 400) return;   // the Esc that already opened the pause
    if (!game && !e.repeat && e.code === 'F5') { third = !third; app.set_third_person(third); }
    if (!game && !e.repeat && e.code === 'F11') toggleFull();
    if (e.code === 'KeyV' && !e.repeat) { third = !third; app.set_third_person(third); }
    if (e.code === 'KeyF' && !e.repeat) fly = !fly;
    if (['F6', 'F7', 'F8', 'F10', 'Backquote'].includes(e.code)) e.preventDefault();
    if (!e.repeat) onKey(e.code);
    if (e.code === 'F3' && !e.repeat && !game) { e.preventDefault(); hud.style.display = hud.style.display === 'block' ? 'none' : 'block'; }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    keys.add(e.code); publish();
  });
  addEventListener('keyup', (e) => { keys.delete(e.code); publish(); if (e.code === 'KeyM') app.set_mouth_test(0); });
  addEventListener('blur', () => { keys.clear(); publish(); });
  // the mouse: pointer lock where the browser gives it; embedded browsers refuse it — then holding the button and
  // dragging looks around (both paths call the same add_look)
  let drag = false;
  // cell2 phone: the cell stage (the engine says "cell"): no pointer lock, the held mouse steers, no jump / orbit buttons
  let cellMode = false, cellMouse = false;
  const cellSync = () => {
    let on = false;
    try { on = game && !!app.game_mode && app.game_mode() === 'cell'; } catch (e) { /* an older engine */ }
    if (on === cellMode) return;
    cellMode = on;
    for (const id of ['jump', 'orbit']) { const b = document.getElementById(id); if (b) b.style.visibility = on ? 'hidden' : ''; }
    if (on && document.pointerLockElement === canvas) document.exitPointerLock();
  };
  canvas.addEventListener('click', () => { if (!workshop && !TOUCH && !cellMode && !(game && app.game_menu_open()) && document.pointerLockElement !== canvas && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* dragging still works */ } } });
  canvas.addEventListener('contextmenu', (e) => { if (game) e.preventDefault(); });
  canvas.addEventListener('mousedown', (e) => {
    if (TOUCH) return;
    if (game) {
      const [x, y] = toCanvas(e);
      // a menu or the tray takes the click; with the pointer locked: left = the action, right = place / eat
      if (cellMode && app.game_pointer(x, y, 0, 1)) { cellMouse = true; gameActs(); publish(); return; }
      if (document.pointerLockElement !== canvas && app.game_pointer(x, y, 0, 1)) { app.game_pointer(x, y, 2, 1); gameActs(); publish(); return; }
      if (document.pointerLockElement === canvas) { if (e.button === 0) mouse.act = true; if (e.button === 2) mouse.use = true; publish(); return; }
    }
    drag = true;
    lookReset(false);
  });
  addEventListener('mouseup', (e) => { drag = false; if (cellMouse) { cellMouse = false; const [x, y] = toCanvas(e); app.game_pointer(x, y, 2, 1); gameActs(); publish(); return; } if (game) { if (e.button === 0) mouse.act = false; if (e.button === 2) mouse.use = false; publish(); } });
  addEventListener('blur', () => { drag = false; });
  // look-fix: the engine drops pointer-lock spikes; a new lock drops its first event, a drag or a finger starts afresh
  const lookReset = (skip) => { try { if (app.look_reset) app.look_reset(skip); } catch (e) { /* an older engine */ } };
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === canvas) lookReset(true); });
  // the third-person zoom: the mouse wheel (as the site's «Мир Денчика»)
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); app.zoom_by(-e.deltaY / (e.deltaMode === 1 ? 3 : 100)); }, { passive: false });
  addEventListener('mousemove', (e) => {
    if (game && (app.game_menu_open() || cellMouse || cellMode)) { const [x, y] = toCanvas(e); app.game_pointer(x, y, 1, 1); return; } // ep32: in a mode the cursor steers with no button held
    if (document.pointerLockElement === canvas || drag) app.add_look(e.movementX, e.movementY);
  });

  // buttons (mouse and touch alike): «орбита ↔ земля» is held while pressed (the engine takes the press), full screen
  const hold = (el, set) => {
    const on = (v) => (e) => { e.preventDefault(); set(v); publish(); };
    el.addEventListener('pointerdown', on(true));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, on(false));
  };
  if (planet) { $('orbit').style.display = 'flex'; hold($('orbit'), (v) => { orbitHeld = v; }); }
  $('gear').addEventListener('click', (e) => { e.stopPropagation(); toggleAdmin(); });
  if (q.get('admin') === '1') toggleAdmin(true);
  $('full').addEventListener('click', () => {
    toggleFull();
  });
  hint.textContent = workshop
    ? (TOUCH ? 'Слева — движение · справа — поворот камеры' : 'Зажмите мышь, чтобы повернуть камеру · WASD — движение')
    : game
    ? (TOUCH ? 'Слева — идти · справа — смотреть · кнопки: ДЕЙСТВИЕ, СУМКА, РЕМЕСЛО' : 'ЛКМ — рубить / брать / ставить · ПКМ — поставить / съесть · 1-8 — в руку · I — сумка · Q — защита · T — ремесло · R — повернуть · E — действие')
    : TOUCH
    ? (planet ? 'Слева — лететь / идти · справа — смотреть · 🌍 — орбита ↔ земля' : 'Слева — идти (до упора — бег) · справа — смотреть')
    : 'Осмотреться: нажми на картинку или зажми кнопку мыши и веди · W A S D — ' + (planet ? 'лететь / идти · O — орбита ↔ земля · Shift — быстро' : 'ходить · Shift — бег · Пробел — прыжок · F — полёт');
  if (TOUCH) {
    const R = 56;   // stick radius in CSS px
    // proto-ui (ENGINE_TOUCH in engine-host.js): in the game the engine's own HUD draws Jump and Pose (crouch) — this
    // test page keeps its two discs only for an engine without them and for the viewer scenes
    const engineTouch = game && typeof app.game_hud_ask === 'function';
    const jump = $('jump');
    if (!engineTouch) {
      jump.style.display = 'flex';
      hold(jump, (v) => { touchJump = v; });
      // ep11-fix-body (CHECK-BODY 2): crouch (roll, let go of a hang / tree / ladder); fly only in the creative world
      $('crouch').style.display = 'flex';
      hold($('crouch'), (v) => { touchCrouch = v; });
    }
    if (/creative:\s*true/.test(sceneText)) {
      const bFly = $('fly');
      bFly.style.display = 'flex';
      bFly.addEventListener('pointerdown', (e) => { e.preventDefault(); fly = !fly; bFly.classList.toggle('on', fly); publish(); });
    }
    const hudTouch = new Set();
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      if (game) { const [x, y] = toCanvas(e); if (app.game_pointer(x, y, 0, e.pointerId)) { hudTouch.add(e.pointerId); publish(); return; } }
      if (e.clientX < innerWidth / 2 && stick.id === -1) { stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY; stick.sx = 0; stick.sy = 0; }
      else if (look.id === -1) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; lookReset(false); }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (hudTouch.has(e.pointerId)) { const [x, y] = toCanvas(e); app.game_pointer(x, y, 1, e.pointerId); return; }
      if (e.pointerId === stick.id) {
        stick.sx = Math.max(-1, Math.min(1, (e.clientX - stick.x0) / R));
        stick.sy = Math.max(-1, Math.min(1, (stick.y0 - e.clientY) / R));
        publish();
      } else if (e.pointerId === look.id) {
        app.add_look((e.clientX - look.x) * 2.5, (e.clientY - look.y) * 2.5);
        look.x = e.clientX; look.y = e.clientY;
      }
    });
    const end = (e) => {
      if (hudTouch.has(e.pointerId)) { hudTouch.delete(e.pointerId); const [x, y] = toCanvas(e); app.game_pointer(x, y, 2, e.pointerId); publish(); return; }
      if (e.pointerId === stick.id) { stick.id = -1; stick.sx = 0; stick.sy = 0; publish(); }
      if (e.pointerId === look.id) look.id = -1;
    };
    for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, end);
  }
  // the game draws its own hints and tray at the bottom: the page's help line goes to the top for a few seconds
  if (game) { hint.style.bottom = 'auto'; hint.style.top = '52px'; setTimeout(() => { hint.style.display = 'none'; }, 9000); }
  if (q.get('hud') === '1') hud.style.display = 'block';
  if (q.get('holes') === '1') { const pw = 480; app.enable_hole_probe(pw, Math.max(16, Math.round(pw * canvas.height / Math.max(1, canvas.width)))); }
  publish();

  let last = performance.now(), acc = 0, n = 0, lastHud = 0;
  function frame(now) {
    if (state.error) return;
    if (fitCanvas()) app.resize(canvas.width, canvas.height);
    // hand queued jobs to idle workers
    let idle = pool.filter((s) => s.ready && !s.busy && !s.dead);
    if (planet) {
      // ground material layers first (they make the near ground); with no Workers: one layer per frame here
      // after the first view has settled (the orbit needs no near-ground textures), one Worker at a time, so the
      // chunk builds never wait for them (the landing must not find holes)
      const busyGround = pool.some((s) => s.busy && s.ground);
      const g = state.loaded && !busyGround && (idle.length > 0 || !pool.length) ? app.ground_jobs(1) : [];
      if (g.length > 1) {
        for (let i = 1; i < g.length; i++) {
          if (pool.length) { idle[i - 1].busy = true; idle[i - 1].ground = true; idle[i - 1].w.postMessage({ type: 'ground', index: g[i], size: g[0] }); }
          else { const t0 = performance.now(); app.push_ground(ground_layer(g[i], g[0])); state.groundLayerMs.push(performance.now() - t0); state.groundMs = app.ground_ms(); }
        }
        idle = idle.slice(g.length - 1);
      }
    }
    if (planet) {
      dispatchPlanetJobs(idle, state.loaded);
    } else if (idle.length) {
      const jobs = app.take_jobs(idle.length);
      for (let i = 0; i * 4 < jobs.length; i++) {
        idle[i].busy = true;
        idle[i].w.postMessage({ type: 'job', cx: jobs[i * 4], cz: jobs[i * 4 + 1], lo: jobs[i * 4 + 2] >>> 0, hi: jobs[i * 4 + 3] >>> 0 });
      }
    }
    // train-1212: a lost WebGPU device (wgpu's device-lost callback) stops the page with the message
    // (its own counter: after a device loss the frames stop counting, `state.frames` may never reach a multiple of 16)
    state.lostPoll = (state.lostPoll || 0) + 1;
    if ((state.lostPoll & 15) === 0 && typeof app.device_lost === 'function') { const why = app.device_lost(); if (why) { fail('graphics device lost: ' + why, 'context-lost'); return; } }
    try {
      app.frame(now);
      state.trees?.pump();
      state.frames++;
      // ep13-worker: this frame's action state and commands to the world's thread
      if (ww) { const b = app.world_out(); if (b.length) ww.postMessage({ type: 'in', bytes: b.buffer }, [b.buffer]); }
      // a screenshot asked by the admin menu: read the canvas in the same task as the frame (WebGPU clears it after)
      if (state.shotNext) {
        const name = state.shotNext; state.shotNext = null;
        const receipt = JSON.stringify({ kind: 'd37-web-shot', name, made: new Date().toISOString(), backend: state.backend, stats: JSON.parse(app.stats()), planet: planet ? JSON.parse(app.planet_stats()) : null, fps: state.fps }, null, 1);
        const save = (blob, file) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
        canvas.toBlob((b) => { if (b) save(b, 'd37_' + name + '.png'); save(new Blob([receipt], { type: 'application/json' }), 'd37_' + name + '.json'); });
      }
      if (state.shotWanted) { state.shotWanted = false; const w = canvas.width, h = canvas.height; canvas.toBlob((b) => { if (b) { state.shots.push({ w, h, size: b.size, blob: b }); if (state.shots.length > 8) state.shots.shift(); hint.textContent = '📸 Снимок сделан (F2)'; } }, 'image/png'); }
      if (game && n === 0) { try { app.game_set_fps(state.fps); } catch (e) { /* numbers only */ } cellSync(); }
      // gl2fast 14.12: the first frame / 'loaded' are the first DRAWN picture (WebGL2 shows nothing while its
      // first-picture programs compile; the world was 'loaded' seconds before anything was on the screen)
      const drawn = typeof app.drawn !== 'function' || app.drawn();
      if (state.firstFrameMs === null && drawn) { state.firstFrameMs = performance.now(); state.ready = true; loadSounds(app, () => !state.error, (s) => { state.sounds = s; }); }
      if (!state.loaded && drawn && app.loaded()) { state.loaded = true; state.loadedMs = performance.now(); if (q.get('auto') === '1') publish(); }
    } catch (e) {
      // a surface that had to be configured again is not an error; anything else stops the page
      if (!String(e).includes('reconfigured')) { let why = ''; try { why = app.device_lost ? app.device_lost() : ''; } catch (er) { /* gone */ } fail(why ? 'graphics device lost: ' + why + ' (' + e + ')' : e, why ? 'context-lost' : undefined); return; }
    }
    // the game's autosave: keep the newest text in this browser
    if (game) { const t = app.game_save(); if (t) { try { localStorage.setItem(saveKey, t); state.gameSaves++; } catch (e) { /* storage full / blocked */ } } }
    acc += now - last; last = now; n++;
    if (now - lastHud > 500) {
      state.fps = n * 1000 / Math.max(acc, 1); acc = 0; n = 0; lastHud = now;
      const s = JSON.parse(app.stats());
      state.stats = s;
      // the menu's «бюджеты» switch shows the HUD with the budget line
      if (state.lastAdmin && /budgets on/.test(state.lastAdmin)) { state.budgets = true; hud.style.display = 'block'; }
      if (state.lastAdmin && /budgets off/.test(state.lastAdmin)) { state.budgets = false; }
      let text = state.backend + '\n' + state.fps.toFixed(0) + ' кадров/с · тик ' + s.tick + ' · пропущено ' + s.dropped_ticks + '\n';
      if (state.paceStats) text += 'мир (поток): ' + state.paceStats + '\n';
      // hotfix ep14: the frame stream from the world Worker (applied, gaps, keyframes applied / asked)
      if (ww) { try { const k = state.worldStats(); text += 'кадры мира: ' + k.applied + ' · разрывы ' + k.gaps + ' · ошибки ' + k.errors + ' · ключевые ' + k.keys_applied + '/' + k.keys_asked + (k.waiting_key ? ' · ждём ключевой' : '') + '\n'; } catch (e) { /* numbers only */ } }
      if (planet) {
        const p = JSON.parse(app.planet_stats());
        state.planet = p;
        if (q.get('holes') === '1') state.holes = JSON.parse(app.hole_stats());
        text += 'высота ' + (p.alt > 1000 ? (p.alt / 1000).toFixed(1) + ' км' : p.alt.toFixed(1) + ' м') + ' · кусков ' + p.shown + ' (в памяти ' + p.cached + ', очередь ' + p.queued + ')\n'
          + (s.triangles / 1000).toFixed(0) + ' тыс. треугольников · сборка куска ' + p.build_ms_mean.toFixed(1) + ' мс';
      } else {
        text += 'место ' + s.pos.map((v) => v.toFixed(1)).join(' ') + '\n'
          + 'земля: ' + s.terrain_blocks + ' блоков, очередь ' + s.queue + ' + ' + s.ready + ' · ' + (s.triangles / 1000).toFixed(0) + ' тыс. треугольников';
      }
      text += '\nперсонаж: ' + s.body + ' (' + s.body_triangles + ' треуг.) · цвета ' + s.palette + ' · вид ' + s.view + ' · рот ' + s.mouth.toFixed(2);
      if (state.budgets) {
        const mem = performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(0) + ' МБ JS' : 'память: нет данных';
        text += '\nбюджеты: ' + state.fps.toFixed(0) + ' кадров/с (' + (1000 / Math.max(state.fps, 1)).toFixed(1) + ' мс; 16.7) · треуг. ' + (s.triangles / 1000).toFixed(0) + ' тыс. · draws ' + s.draws + ' · ' + mem;
      }
      hud.textContent = text + '\nпотоков: ' + pool.length + (state.config ? '\n' + state.config.line : '');
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main().catch(fail);
