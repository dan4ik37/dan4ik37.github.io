// engine-host.js — the engine-owned glue that puts D37 inside a hosting page (the site's hub, /hub/play): the loader
// with real progress (the wasm's bytes, then the graphics device, then the world around the player), the canvas, keys /
// mouse / touch, the build Workers (they get the compiled module: one download, one compile), the wardrobe panel, and
// the transport of bridge v1 (crates/d37-web/src/bridge.rs):
//   page -> engine: send({t:'session', uid, nick, realm, band, staff}) · send({t:'look', body, text}) · send({t:'wardrobe', on})
//   engine -> page: onMessage({t:'ready'|'loaded'|'look_changed'|'wardrobe'|'save_ready'|'event'|'travel' (cellexit: {to: 'planet|…'} the cell exit's next planet)|'error'|'progress', ...})
//   W9 keys: onMessage({t:'exit'}) = the pause menu's «НА САЙТ»; onMessage({t:'shot', blob, w, h}) = F2 (a PNG of the
//   game; the page puts it into its gallery, the host never downloads); o.fullscreenEl = the element F11 makes fullscreen
//   (default: the root). Esc / F1–F11 are the game's while it is live (F12 stays the browser's); in fullscreen the
//   Keyboard Lock API keeps Esc from the browser (holding Esc still leaves fullscreen — the browser's rule).
//   bytes: save() -> Uint8Array (bridge::SaveV1); the page's earlier save goes in as o.save before the world loads.
//   EP14-config (layered live settings, crates/d37-app/src/config.rs): o.config = {layers: [{name, url} | {name, text}],
//   build, poll} — the files are fetched in parallel with the wasm compile (revalidated: cache 'no-cache' = ETag, the
//   last good text kept per build in this browser), checked by the engine's key table, applied before the world
//   starts (the RULE values are frozen for the world and handed to the world Worker), re-read when the tab comes back
//   and every o.config.poll ms (LOOK values change live; a RULE change waits for the next start). ?tune=key:value,...
//   adds a dev layer on top. onMessage({t:'config', report, live}) after each apply; state.config = the report.
//   EP14-config crash handling: a wasm panic, a dead / silent world Worker or a lost graphics context stop the game
//   with a short Russian message and «Перезагрузить» over it (o.onReload, default: reload the page), and
//   onMessage({t:'error', code, msg, crash: {panic, build, config, rules, world, log: [last 20 lines]}}); save() is
//   empty after a crash (a host never stores a half-dead world over the last good save).
// It ships with the wasm (same folder, same version). No simulation and no rendering here, no site globals: the page
// (site-owned js/features/hub.js) talks only to the handle start() returns. Text from the engine is codes and the look
// text; this file puts strings into the DOM with textContent only.
import init, * as wasmApi from './d37_web.js';
const { D37Web, ground_layer, bridge_version, last_panic } = wasmApi;
import { characterHand, finishChunkJob, finishDigJob, nearRing, planetJobs, terrainHydroPorts, terrainWorkerCount, treeHands } from './planet-jobs.js';
import { SpeedLog, saved as speedSaved } from './speed-log.js';
import { loadLater } from './later.js';

export const BRIDGE = 1;

// c-settings ST-05b (checker round): the frame cap as a due-time accumulator. A frame is drawn when the display's
// frame reaches the next due time (less half a display frame); each drawn frame moves the due time on by 1000 / cap.
// The old rule («skip while less than 1000 / cap - 1.5 ms passed since the last drawn frame») never skipped at 144 on
// a 165 Hz display and halved 90 and 120 to ~82. `g` = {due, prev, dt} kept by the caller; returns true = draw.
// CAP_ACCUMULATOR = false is the one-line rollback to the old rule.
export const CAP_ACCUMULATOR = true;
export function capGate(g, now, cap) {
  if (g.prev) { const d = now - g.prev; if (d > 0 && d < 100) g.dt = g.dt ? g.dt * 0.9 + d * 0.1 : d; }
  g.prev = now;
  if (!(cap > 0 && cap < 1e9)) { g.due = 0; g.last = now; return true; }
  if (!CAP_ACCUMULATOR) {
    if (g.last && now - g.last < 1000 / cap - 1.5) return false;
    g.last = now; return true;
  }
  const step = 1000 / cap;
  if (!g.due || now - g.due > step * 2) g.due = now; // the first frame, or after a stall: count again from now
  if (now < g.due - (g.dt || step) * 0.5) return false;
  g.due += step;
  return true;
}
// ── page-sharp begin (R-LATE-1224-02, owner 24.12: «облака на сайте были пиксельные»). Pure parts, tested without a browser:
// node scripts/first-run-measure-check.mjs · node scripts/page-sharp-check.mjs
// Before: the page shrank its picture to a half for everybody (switched on once by itself, on a PC too) and wrote «Низкая» into the
// player's settings for good after 5 s measured while the world was still being built. Now: a PC draws the full picture; the game's
// own choice is kept apart from the player's (SKEY + '.auto') and never lasts for ever.
//
// The first measure (13.12: a hidden pane measured 1 fps): a frame counts only while the page is looked at (visible, in focus) and the
// world is calm, never a gap over MEASURE_GAP_MS (a throttled tab, a stall, a pause); the verdict comes after MEASURE_MS of counted
// play AND MEASURE_MIN_FRAMES frames and is the MIDDLE frame, not the mean: a few long ones do not make a PC slow. `m` = {n, t}.
// 31.12 (the owner: «на альтаб есть функция как у шифт таб»): Tab with Alt, Ctrl or the Windows key is the system's. A Tab still held when
// the window comes back (Alt let go first, Tab repeats without it) belongs to that switch too, until it is let go; a fresh Tab works at once
// after any release, or after TAB_HELD_MS. `g` = the gate's own memory; true = the game may have this Tab.
export const TAB_HELD_MS = 600;
export function tabGate(g, what, now, system) {
  if (what === 'focus') { g.at = now; g.up = false; g.held = false; return true; }
  if (what === 'up') { g.up = true; g.held = false; return true; }
  if (system || (!g.up && now - g.at < TAB_HELD_MS)) g.held = true;
  return !g.held;
}
export const MEASURE_MS = 5000, MEASURE_GAP_MS = 450, MEASURE_MIN_FRAMES = 60;
export function measureFrame(m, dt, live) {
  if (!live || !(dt > 0) || dt > MEASURE_GAP_MS) return;
  m.n++; m.t += dt; (m.dt ||= []).push(dt);
}
export function measureVerdict(m) {
  return m.t >= MEASURE_MS && m.n >= MEASURE_MIN_FRAMES ? 1000 / m.dt.slice().sort((a, b) => a - b)[m.n >> 1] : null;
}
// It starts this long after the world stood for the first time, and only a graphics card that is itself the slow part makes the
// game choose less than the full picture: on a busy PC (a build, a stream) everything is slow and less picture helps nobody.
export const MEASURE_WAIT_MS = 20000, MEASURE_SLOW_FPS = 28;
export const middle = (l) => (l.length ? l.slice().sort((a, b) => a - b)[l.length >> 1] : 0);
// who holds the frame back: 'gpu' | 'page' (this thread's own work) | 'other' (the machine is busy). gpuMs 0 = the browser tells no
// time of the card (WebGL2): then it is the card unless the page's own work fills the frame.
export function holdsBack(frameMs, gpuMs, hostMs) {
  if (gpuMs > 0) return gpuMs >= 0.7 * frameMs ? 'gpu' : hostMs >= 0.6 * frameMs ? 'page' : 'other';
  return hostMs >= 0.6 * frameMs ? 'page' : 'gpu';
}
// The game's own choice for one build: {tier: '' | 'low', fps, n, hold}. «Низкая» holds for 1, then 3, then 8 starts; the start after
// that plays the full picture and is measured anew.
export const AUTO_HOLD = [1, 3, 8];
//
// 28.12: «Авто» goes up as well. A PC's card that has the time for the best picture (`max`) gets it from the next start on: never in the
// middle of a play, where new shadow maps and materials are a jerk. AUTO_UP_COST = what `max` costs the card against `mid`. On `max` it is
// measured again every start; a card that does not keep it goes back to `mid` and tries once more after 1, 3, 8 starts.
export const AUTO_GPU_MS = 9, AUTO_HOST_MS = 7, AUTO_UP_COST = 2;
export function autoFits(tier, gpuMs, hostMs) {
  if (!(gpuMs > 0)) return false;   // the browser tells no time of the card: nobody knows
  return tier === 'max' ? gpuMs <= AUTO_GPU_MS * 1.25 : gpuMs * AUTO_UP_COST <= AUTO_GPU_MS && hostMs <= AUTO_HOST_MS;
}
export function autoUp(rec, fps, fits) {
  const was = rec && rec.tier === 'max', tries = rec && +rec.tries || 0;
  if (fits && !(rec && rec.rest > 0)) return { tier: 'max', fps, n: 0, hold: 0, tries };
  if (!was) return { tier: '', fps, n: 0, hold: 0, tries, rest: rec && +rec.rest || 0 };
  return { tier: '', fps, n: 0, hold: 0, tries: tries + 1, rest: AUTO_HOLD[Math.min(tries, AUTO_HOLD.length - 1)] };
}
export function autoStart(rec) {
  if (rec && rec.tier === 'max') return { low: false, max: true, rec };
  if (rec && rec.rest > 0) return { low: false, rec: { ...rec, rest: rec.rest - 1 } };
  if (!rec || rec.tier !== 'low') return { low: false, rec: rec || null };
  return rec.hold > 0 ? { low: true, rec: { ...rec, hold: rec.hold - 1 } } : { low: false, rec: { ...rec, tier: '' } };
}
export function autoNext(rec, fps, slow) {
  if (!slow) return { tier: '', fps, n: 0, hold: 0 };
  const n = Math.min(AUTO_HOLD.length, (rec && +rec.n || 0) + 1);
  return { tier: 'low', fps, n, hold: AUTO_HOLD[n - 1] };
}
// The dynamic resolution (gfx.dynamic_res; by itself only on a phone, on a PC only when the player switches it on): called once a
// second when the world stands. Down one step after two slow seconds in a row, only while the CARD is what is slow, never under
// DYN_FLOOR; up again after one second with room (it knows the card's time) or two; a step that had to be taken back waits longer.
export const DYN_FLOOR = 0.75, DYN_STEP = 0.125;
export function dynStep(d, s) {
  const who = holdsBack(s.frameMs, s.gpuMs, s.hostMs);
  d.since = (d.since || 0) + 1;
  if (s.frameMs > s.goalMs * 1.18 && who === 'gpu') {
    d.room = 0;
    if (++d.slow < 2 || d.k <= DYN_FLOOR) return d.k;
    d.wait = d.up && d.since < 8 ? Math.min(16, d.wait * 2) : d.since > 60 ? 2 : d.wait;
    d.k = Math.max(DYN_FLOOR, d.k - DYN_STEP); d.slow = 0; d.since = 0; d.up = false;
    return d.k;
  }
  d.slow = 0;
  if (d.k >= 1) return d.k;
  const next = Math.min(1, d.k + DYN_STEP);
  const room = who !== 'gpu' || (s.gpuMs > 0 ? s.gpuMs * (next / d.k) ** 2 < s.goalMs * 0.85 : s.frameMs < s.goalMs * 1.04);
  if (!room) { d.room = 0; return d.k; }
  if (++d.room >= (s.gpuMs > 0 ? Math.max(1, d.wait >> 1) : d.wait)) { d.k = next; d.room = 0; d.since = 0; d.up = true; }
  return d.k;
}
// Set free once (SKEY + '.free1'): what the game wrote into the player's settings before 24.12.
//  «Низкая»: told apart. The game left a note when IT chose it (`.measured`, picked 'low'); without that note, or with any other quality
//    now in force («Своя» too), the choice is the player's and stays. (He who had «Низкая» from the game, chose another one and came
//    back to «Низкая» himself looks the same as the stuck one: he is set free too.)
//  The shrinking: cannot be told apart. The game switched it on for everybody (`.dynres1`) with the very same line a player's own
//    switch writes. On a PC it goes off once; a player who wants it switches it on again and keeps it. «Off» after `.dynres1` is
//    always the player's. A phone keeps it.
// The two old notes are left (and made) so that an older engine build in the same browser does not do it all again.
const LOW_LINES = /^\s*gfx\.(preset|base|cover|distance|bloom|look)\s*=/;
export function freeOnce(store, key, phone, said) {
  const text = store.getItem(key) || '';
  if (store.getItem(key + '.free1')) return text;
  let picked = '';
  try { picked = JSON.parse(store.getItem(key + '.measured') || '{}').picked || ''; } catch (e) { /* not a note */ }
  const low = picked === 'low' && /^\s*gfx\.preset\s*=\s*low\s*(#.*)?$/m.test(text);
  const shrunk = !phone && !!store.getItem(key + '.dynres1') && /^\s*gfx\.dynamic_res\s*=\s*(on|true|1|yes)\s*(#.*)?$/mi.test(text);
  const out = low || shrunk ? text.split('\n').filter((l) => !(low && LOW_LINES.test(l)) && !(shrunk && /^\s*gfx\.dynamic_res\s*=/.test(l))).join('\n') : text;
  if (out !== text) store.setItem(key, out);
  store.setItem(key + '.free1', '1');
  if (!phone) store.setItem(key + '.dynres1', '1');
  if (!store.getItem(key + '.measured') || low) store.setItem(key + '.measured', '{"fps":0,"picked":"auto","by":"free1"}');
  if (said && (low || shrunk)) said([low && 'low', shrunk && 'shrunk'].filter(Boolean));
  return out;
}
// a new player is told to be a cell at the first frames, not at the engine's `loaded` (see newLife)
export const CELL_FIRST = true;
// The loading screen stays until the land round the player stands: the engine's `loaded` means only that the ground under the feet is there (the
// sea without a shore, water hanging over holes). Everything farther goes on loading behind the open picture. After HOLD_MS of drawn time from
// the first drawn frame, or HOLD_STILL_MS in which nothing moved, it opens anyway: nobody waits for ever. Rollback: HOLD_MS = 0. A hole in the
// far land (the engine has one word for all holes) is waited for HOLE_MS longer than the ring.
export const HOLD_MS = 40000, HOLD_STILL_MS = 12000, HOLE_MS = 4000;
// a game with a round has one look from its start: the wood on the horizon came 1 to 3 s after the opening (control, 24.12). Its tiles go before
// the far ground, and the screen gives them this long after everything else stands. An open world does not wait for them. Rollback: 0.
export const WOOD_MS = 3000;
// 29.12: the ground's own pictures and the grass before the feet were not waited for, and a player who came back in saw a bare yellow plain for
// 20 to 60 s. After everything else stands the screen gives them this long, within HOLD_MS; a slow PC opens without them. Rollback: 0.
export const LOOK_MS = 20000;
// all that is still missing in the whole view ('' = it stands): the measure of the graphics card waits for this, not the loading screen
export function missing(w) {
  if (!w.planet) return '';
  if (!w.settled) return 'ground';   // the engine's own word (every piece of this view is drawn); a queue may keep a piece nobody wants any more
  if (w.layers) return 'ground pictures';
  if (w.shaders > 0) return 'shaders';
  if (w.trees) return 'trees';
  if (w.plantsAgo < 750) return 'plants';
  return w.pictures > 0 ? 'pictures' : '';
}
// what the loading screen waits for: the ring round the player (planet-jobs.js nearRing) without a hole, and the shaders. Not the ground's
// pictures, not the small things, not the far land. `near` undefined = no ring (an orbit, no Worker): the engine's word about the whole view.
// The cell (every new player's first minutes) swims in its own water: no ground, no trees, so not even the engine's `loaded` is waited for.
// Measured 24.12: a new player saw his cell after 64 s, 40 s of them for a planet he does not see.
// 31.12: a game that keeps no world (a round, a yard) stood ready behind the loading screen for 25 to 35 s more, till the last of the graphics programs was compiled: the
// ground and the things have quick ones that draw the same picture a little simpler, and clouds, puddles of light or another planet's sea are
// not there at all. Programs of the list come behind the open picture, SHADERS_MS after everything else; any other is waited for as before (without
// it the picture is black or a person is missing). An open world waits for all of them, as before. Rollback: SHADERS_MS = Infinity.
export const SHADERS_MS = 3000;
const LATE = /^(flying things|object( finish| fade| depth fade)?|glass .*|fx .*|bursts|halo|fs_.*|planet( clouds.*| stars| shadow.*)?|dug .*|car.*|reflect .*|scatter.*|spawn.*|field.*|skin shadow)$/;
export const lateOnly = (waits) => Array.isArray(waits) && waits.length > 0 && waits.every((n) => LATE.test(n));
export function curtain(w) {
  if (w.planet && !w.cell && !(w.near ?? w.settled)) return 'ground';
  if (w.match) return 'match';   // 28.12: its field is made in the world's own thread, the land round the empty start stood long before it
  return w.shaders > 0 && !(w.late && w.lateFor >= SHADERS_MS) ? 'shaders' : w.bare && w.bareFor < LOOK_MS ? 'look' : w.wood && w.woodFor < WOOD_MS ? 'wood' : '';
}
// 28.12: A HELPER THREAD THAT HANGS IS REPLACED. A file the server never finished held Workers for ever: no ground was built, the match stood with
// every key dead. `s` = { ready, busy, dead, heard (it spoke since the last look), quiet (ms of drawn time without a word) }, gap = drawn time since
// the last look, others = another thread of the pool is ready. true = it hangs: at work without a word for POOL_BUSY_MS, or not ready POOL_READY_MS
// after a start that others have finished (when nobody is, the PC is slow and a new one would only be slower: twice as long).
export const POOL_BUSY_MS = 45000, POOL_READY_MS = 30000;
export function hangs(s, gap, others) {
  if (s.dead || s.heard || (s.ready && !s.busy)) { s.heard = false; s.quiet = 0; return false; }
  s.quiet = (s.quiet || 0) + Math.min(Math.max(gap, 0), 1000);
  return s.quiet >= (s.ready ? POOL_BUSY_MS : others ? POOL_READY_MS : 2 * POOL_READY_MS);
}
// one drawn frame behind the loading screen: does it stay? `h` = { held, still, was } (ms of drawn time), `moved` = the numbers of the work
export function isStudioScene(scene) {
  return scene === 'studio' || (typeof scene === 'string' && scene.startsWith('studio_'));
}
export function holdOn(h, gap, miss, moved, scene, loaded) {
  // The studio sends its own world only after the engine reports
  // ready. Waiting for the planet ring here can outlast its play timeout.
  // This also applies to the editor's meadow, winter, shore and camp.
  if (loaded && isStudioScene(scene)) return false;
  const dt = Math.min(Math.max(gap, 0), 1000);
  h.held += dt;
  if (moved !== h.was) { h.was = moved; h.still = 0; } else h.still += dt;
  return miss !== '' && h.held < HOLD_MS && h.still < HOLD_STILL_MS;
}
// the bar of the loading screen, 0..1, never backwards: the pieces under the feet (to `loaded`), the ring, the shaders
export function worldShare(b, w) {
  const left = w.ringLeft ?? w.left;
  if (w.loaded) b.most = Math.max(b.most, left); else b.feet = Math.max(b.feet || 0, w.left);
  b.shaders = Math.max(b.shaders || 0, w.shaders || 0);
  const ring = b.most ? 1 - left / b.most : w.loaded ? 1 : 0, sh = b.shaders ? 1 - w.shaders / b.shaders : 1;
  const x = !w.loaded ? 0.5 * (b.feet ? 1 - w.left / b.feet : 0) : 0.5 + 0.4 * ring + 0.1 * sh;
  return b.at = Math.max(b.at, Math.min(1, x));
}
// what the engine is doing just now, for the words on the loading screen: 'feet' | 'ring' | 'shaders'
export const worldStep = (w) => !w.loaded ? 'feet' : (w.near ?? w.settled) ? 'shaders' : 'ring';
// A time limit that counts only while the page itself runs, and lets everything that has already come be read before it strikes. A plain
// setTimeout fires FIRST after a long block of the page's thread and throws away an answer that has been waiting in the line.
export function aliveTimer(ms, strike, step = 250) {
  let left = ms, at = performance.now(), over = false;
  const iv = setInterval(() => {
    if (over) { clearInterval(iv); strike(); return; }
    const now = performance.now();
    left -= Math.min(now - at, 1000); at = now;
    over = left <= 0;
  }, Math.min(step, ms));
  return () => clearInterval(iv);
}
// the first world frame: a busy PC needs longer than 20 s, and without the Worker the whole world would run on the page's thread
// (24.12, 45 s before: on a full PC with 4 threads the Worker was at work for 44 s, was sent away and the page made the same world once more,
// 28 s, and kept it for the whole session. A Worker that dies says so by itself; this limit is only for one that dies without a word)
export const WORLD_FIRST_MS = 90000;
// The graphics card's programs do not wait for the first frame: 27.12 it stood idle for 10 to 14 s of Kolesoboy's entry. Rollback: false.
const AHEAD = true;   // 31.12: measured on the New Year yard, a cold and a warm browser
const AHEAD_MS = 4000;
// ── page-sharp end
// a phone or a tablet: the finger is the main pointer (a PC with a touch screen has a mouse and is a PC)
const PHONE = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const HERE = (f) => new URL('./' + f, import.meta.url).href;
// ep38 A2 switches (one-line rollbacks): the CC0 object images loaded by this page; the build check below.
const OBJ_TEXTURES = true;
// real-car: the machines of «Колесобой» from their own file (cars/<id>.shines). Rollback: false
const CAR_MESHES = true;
const BUILD_CHECK = true;
// c-studio R2 (the page froze after 2–3 «Играть» in a row at 1920 / 3440): a disposed start gives its GPU memory back
// at once. wgpu's WebGPU backend never destroys a device, a buffer or a texture on drop (they wait for the JS garbage
// collector, which does not see GPU memory), and a WebGL2 context lives until its canvas is collected — so every start
// of a page (each studio world opens a new one) left a device full of screen-sized targets behind. Rollback: false.
// (`?gpufree=0` / `=1` in the page address overrides it for the A/B check in studio-d37-e2e.cjs)
const GPU_FREE = true;
// R2 round 3 (the checker: the freeze was not reproduced and its cause is unknown, so GPU_FREE is unproven): only a
// «Студия 3D» start (scene 'studio') collects and frees its devices; every other page of the site starts as before and
// never patches GPUAdapter.requestDevice. Rollback: false (every start frees its device, round 2).
const GPU_FREE_STUDIO_ONLY = true;
const gpuFree = (o) => { try { const q = new URLSearchParams(location.search).get('gpufree'); if (q !== null) return q === '1'; } catch (e) { /* no address */ } return GPU_FREE && (!GPU_FREE_STUDIO_ONLY || (o && o.scene) === 'studio'); };
// R2 round 3: «Играть» on a studio world starts with the old engine's camera (studio3d.js: E.cameraRig pitch 0.42 rad
// down, 10 units = 8.57 m behind the head): the look 24° down, the zoom that makes the engine's chibi boom (4.9 m ×
// 0.87) 8.57 m. Rollback: false (the look and zoom the player had).
const STUDIO_OLD_CAM = true;
const OLD_CAM_PITCH = -24, OLD_CAM_ZOOM = 2.0;
// the WebGPU devices made while one start creates its renderer (one start at a time: an overlapping start keeps the
// old behaviour rather than ever destroying a device it did not make)
let devCollect = null, devPatched = false;
function collectDevices(list) {
  if (typeof GPUAdapter === 'undefined' || !GPUAdapter.prototype || typeof GPUAdapter.prototype.requestDevice !== 'function') return false;
  if (!devPatched) {
    devPatched = true;
    const rd = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = function (...a) { const p = rd.apply(this, a); const c = devCollect; if (c) p.then((d) => { c.push(d); }, () => { /* refused: nothing to free */ }); return p; };
  }
  if (devCollect) return false;
  devCollect = list;
  return true;
}
// ep38 A2: the build this page script belongs to — stamped by scripts/pack.mjs into this file, d37-page.js, d37_web.js
// (D37_GLUE_BUILD) and the wasm (custom section «d37_build»); '' = an unpacked page (the repo's web/): no check.
export const PAGE_BUILD = '5358325487';
export function wasmBuildOf(module) {
  try { const s = WebAssembly.Module.customSections(module, 'd37_build'); return s.length ? new TextDecoder().decode(s[0]) : ''; } catch (e) { return ''; }
}
// A page script of one build with the wasm / glue of another (a stale cache) draws garbage or panics: refetch the
// engine files past the cache and reload ONCE; a second mismatch is an error, never a loop.
export async function reloadForBuild(here, files, why) {
  const key = 'd37.buildreload.' + PAGE_BUILD;
  let done = false;
  try { done = sessionStorage.getItem(key) === '1'; sessionStorage.setItem(key, '1'); } catch (e) { done = true; }
  if (done) throw new Error('build mismatch (' + why + ') after a reload: the page is ' + PAGE_BUILD);
  await Promise.all(files.map((f) => fetch(here(f), { cache: 'reload' }).catch(() => null)));
  location.reload();
  await new Promise(() => {}); // the reload takes the page away
}
// freeze-fix (site 03.12, «браузер зависает при заходе в игру»): the page's scene load made the characters' tables on
// its own thread (the two packs' atlases + skinned meshes with the hair weights: ~90 % of a 2.9 s frozen page at CPU x1,
// 12.4 s on the phone profile x4). A one-shot Worker bakes them from the module compiled here while the page sets up
// its graphics; the page only assembles them (`set_baked_characters`, the same bytes: d37-app tests/startup_cost.rs).
// Rollback (one line): CHARS_IN_WORKER = false — the page bakes them itself, as before. An engine build without the
// exports does that too. CHARS_WAIT_MS: how long the page waits for the Worker before it bakes them itself.
// The game's icon atlas (~600 ray-cast pictures, ~1.1 s native: the larger part of what was left) the same way, in a
// second one-shot Worker beside it (`set_baked_icons`); rollback ICONS_IN_WORKER = false.
const ICONS_IN_WORKER = true;
// split-speed (26.12), WebGL2: shaders a closed game left with the browser are not deleted before they are compiled, or the next game of the
// tab stands until they are (measured: 333 s instead of 56). The page must live on for it: a reload between two games waits for them again.
let sweeping = 0;
function sweepShaders() {
  if (sweeping || typeof wasmApi.sweep_left_shaders !== 'function') return;
  const ask = () => { try { if (wasmApi.sweep_left_shaders() > 0) return; } catch (e) { /* the engine is gone */ } clearInterval(sweeping); sweeping = 0; };
  sweeping = setInterval(ask, 500);
}
// split-speed (26.12): and the world does not wait for them: a room of Kolesoboy stood 8 to 15 s before its first frame for pictures it does
// not even show there. The bag's cells are empty until they come. Rollback (one line): ICONS_LATER = false.
const ICONS_LATER = true;
const CHARS_IN_WORKER = true;
const CHARS_WAIT_MS = 30000;
// trees-now-skin (23.12): the near trees' pictures too (`set_baked_trees`), after the game's own start: a tree waits undrawn
// until they are there. 512 px a layer on a PC (33 MB on the card), 256 on a phone (8 MB). Rollback: TREES_IN_WORKER = false.
const TREES_IN_WORKER = true;
// 28.12 (the live Studio: every crown a smooth green blot for the whole game): the pictures take ten seconds of a free core, and the start of a
// game has none free; past CHARS_WAIT_MS their Worker was sent away and no near tree was ever drawn. A Worker that dies says so by itself:
// this limit is only for one that dies without a word. Then again, smaller, for nothing else draws these pictures.
const TREES_WAIT_MS = 240000;
const TREES_AGAIN = 3;
async function bakeTrees(module, size, alive) {
  for (let k = 0; k < TREES_AGAIN && alive(); k++) {
    const b = await bakeIn(module, 'bake-trees', { size: k ? 256 : size }, TREES_WAIT_MS);
    if (b) return b;
    await new Promise((r) => setTimeout(r, 2000 * (k + 1)));
  }
  return null;
}
function bakeIn(module, type, more, wait = CHARS_WAIT_MS) {
  return new Promise((resolve) => {
    let w = null, done = false, stop = () => {};
    const end = (bytes, ms) => {
      if (done) return;
      done = true;
      stop();
      try { w && w.terminate(); } catch (e) { /* gone */ }
      resolve(bytes ? { bytes, ms } : null);
    };
    stop = aliveTimer(wait, () => end(null));
    try {
      w = new Worker(HERE('d37-terrain-worker.js'), { type: 'module' });
      w.onmessage = ({ data: m }) => { if (m && m.type === 'chars') end(m.bytes ? new Uint8Array(m.bytes) : null, m.ms); else if (m && m.type === 'error') end(null); };
      w.onerror = (e) => { try { e.preventDefault(); } catch (er) { /* old event */ } end(null); };
      w.postMessage({ type, module, ...more });
    } catch (e) { end(null); }
  });
}
// R-LATE-1213 startup (DEVICES.md rule 8: no long task on the page's thread): a new generated world's scene is made in
// a one-shot Worker; its start search's drainage goes on to the world Worker. Rollback: false (made on the page).
const SCENE_IN_WORKER = true;
function sceneInWorker(module, template, save, seed) {
  return new Promise((resolve) => {
    let w = null, done = false, stop = () => {};
    const end = (r) => {
      if (done) return;
      done = true;
      stop();
      try { w && w.terminate(); } catch (e) { /* gone */ }
      resolve(r);
    };
    stop = aliveTimer(60000, () => end(null));
    try {
      w = new Worker(HERE('d37-terrain-worker.js'), { type: 'module' });
      w.onmessage = ({ data: m }) => { if (m && m.type === 'scene') end(m); else if (m && m.type === 'error') end({ error: m.error }); };
      w.onerror = (e) => { try { e.preventDefault(); } catch (er) { /* old event */ } end(null); };
      w.postMessage({ type: 'gen-scene', module, template, save, seed });
    } catch (e) { end(null); }
  });
}
export const ENGINE_FILES = ['engine-host.js', 'd37-page.js', 'd37_web.js', 'd37_web_bg.wasm', 'd37-world-worker.js', 'd37-terrain-worker.js', 'd37-warm-worker.js', 'planet-jobs.js', 'planet-cache.js', 'speed-log.js', 'index.html'];

// startup2 step 6 (SITE_WARMUP; owner 10.12: «при заходе на сайте немного подгружать всё чтобы не грузить в игре»): called by
// the site while the player is elsewhere on it (js/features/d37-warmup.js decides when — idle, guards for data, battery,
// a hidden tab). (1) the engine's files go into the HTTP cache (low priority) and the wasm is compiled once — kept in this
// module (`compiledWasm`), so a game opened later in the same page starts without the download or the compile; (2) a hidden
// Worker (d37-warm-worker.js) builds the renderer on an OffscreenCanvas and waits until the browser has compiled the game's
// pipelines, so its shader cache holds them for the game's start (measured: WebGL2 cold ~260 s vs ~16 s with the cache).
// Returns { stop(), done } — stop() ends everything at once (the game opens, the tab hides); done resolves to a report.
let warmJob = null;
export function warm(o = {}) {
  if (warmJob) warmJob.stop();
  let worker = null, stopped = false, settle = null;
  const stop = () => {
    stopped = true;
    if (worker) { worker.terminate(); worker = null; }
    if (settle) { settle({ stopped: true }); settle = null; }
    if (warmJob === job) warmJob = null;
  };
  const done = (async () => {
    const t0 = performance.now();
    const files = ['d37-world-worker.js', 'd37-terrain-worker.js', 'd37-warm-worker.js', 'planet-cache.js'];
    for (const f of files) {
      if (stopped) return { stopped: true };
      try { const r = await fetch(HERE(f), { priority: 'low' }); await r.arrayBuffer(); } catch (e) { /* the game fetches it again */ }
    }
    if (stopped) return { stopped: true };
    const module = await compiledWasm(HERE('d37_web_bg.wasm'), 0, () => {});
    const fetchedMs = Math.round(performance.now() - t0);
    if (stopped || o.shaders === false || typeof OffscreenCanvas === 'undefined') return { stopped, fetchedMs, shaders: false };
    const canvas = new OffscreenCanvas(64, 64);
    worker = new Worker(HERE('d37-warm-worker.js'), { type: 'module' });
    const report = await new Promise((res) => {
      settle = res;
      worker.onmessage = ({ data }) => { settle = null; res(data); };
      worker.onerror = (e) => { settle = null; res({ type: 'error', error: String(e && e.message || 'warm worker error') }); };
      worker.postMessage({ module, canvas, gl: !!o.gl, maxMs: o.maxMs || 240000 }, [canvas]);
    });
    if (!stopped) stop();
    return { fetchedMs, totalMs: Math.round(performance.now() - t0), ...report };
  })().catch((e) => ({ type: 'error', error: String(e && e.message || e).slice(0, 200) }));
  const job = { stop, done };
  warmJob = job;
  return job;
}
// Match the standalone page for solo play. Keep the existing default for shared worlds and the wardrobe.
// o.world or ?world=worker|main override the default. Failure to start the Worker falls back to the page's thread.
// freeze-fix (site 03.12): with fewer than 4 cores the world was made and ticked on the page's thread: a 2-core laptop
// froze 17.5 s at the start (CPU x4 profile) instead of 12.5 s with the Worker. The Worker keeps the page answering on 2
// cores too (one terrain Worker is left then: planet-jobs.js terrainWorkerCount). Rollback (one line): 4.
const WORLD_WORKER_MIN_CORES = 2;
function worldWanted(o, studio) {
  let q = '';
  try { q = new URLSearchParams(location.search).get('world') || ''; } catch (e) { /* no address */ }
  const requested = o.world || q;
  if (requested === 'worker' || requested === 'main') return requested === 'worker';
  return !studio && !o.join && (navigator.hardwareConcurrency || 2) >= WORLD_WORKER_MIN_CORES;
}
// -- EP14-config: the settings layers --
// One layer's text: fetched (revalidated with the server: an unchanged file is a 304) with a time limit; on failure
// the last good text of this build in this browser, else nothing (the engine then starts on the lower layers).
const CFG_TIMEOUT = 2500;
async function fetchLayer(l, build) {
  if (typeof l.text === 'string') return { name: l.name, text: l.text, from: 'inline' };
  const key = 'd37.cfg.' + (build || '-') + '.' + l.name;
  let ctl = null, stop = () => {};
  try {
    ctl = typeof AbortController === 'function' ? new AbortController() : null;
    stop = aliveTimer(CFG_TIMEOUT, () => { try { ctl && ctl.abort(); } catch (e) { /* done */ } });
    const res = await fetch(l.url, { cache: 'no-cache', signal: ctl ? ctl.signal : undefined });
    if (res.status === 404) return { name: l.name, text: null, from: 'none' };   // no file = no layer (not an error)
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = await res.text();
    try { localStorage.setItem(key, text.slice(0, 65536)); } catch (e) { /* storage off */ }
    return { name: l.name, text, from: 'net' };
  } catch (e) {
    let text = null;
    try { text = localStorage.getItem(key); } catch (er) { /* storage off */ }
    return { name: l.name, text, from: text != null ? 'cache' : 'error', error: String(e && e.message || e).slice(0, 120) };
  } finally { stop(); }
}
// ?tune=key:value,key:value — the dev layer (on top of everything; the page's address only, never stored)
function tuneLayer() {
  let q = '';
  try { q = new URLSearchParams(location.search).get('tune') || ''; } catch (e) { return null; }
  if (!q) return null;
  const values = {};
  for (const kv of q.split(',')) { const m = /^([a-z_]{1,40})[:=](-?[0-9.eE+-]{1,20})$/.exec(kv.trim()); if (m) values[m[1]] = Number(m[2]); }
  return { name: 'dev', text: JSON.stringify({ format: 1, values }), from: 'url' };
}
export async function fetchLayers(cfg) {
  const list = cfg && Array.isArray(cfg.layers) ? cfg.layers.filter((l) => l && typeof l.name === 'string' && (typeof l.text === 'string' || typeof l.url === 'string')) : [];
  const got = await Promise.all(list.map((l) => fetchLayer(l, cfg.build)));
  const dev = tuneLayer();
  if (dev) got.push(dev);
  return got;
}
export const layersJson = (got) => JSON.stringify(got.filter((l) => l.text != null).map((l) => ({ name: l.name, text: l.text })));

const TOUCH = () => (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
const HEX = /^[0-9a-f]{6}$/i;
// proto-ui (COMBAT_UI_V1 §5.1 / UI-10, 27.11): ONE touch layer. true = in the game the engine's own HUD draws the phone
// controls (Jump, Pose, Action, the tray handle, the menu; «Защита» only in a fight; the wardrobe in the Pose ring) and
// this page draws none of its jump / crouch / guard / 👕 discs there. Rollback (one line): false = the page's discs as
// before — together with HUD_CLEAN = false in crates/d37-app/src/game/hud.rs. The viewer scenes without the game layer
// (planet, the wardrobe studio) keep the page's discs either way; the creative world keeps its fly / orbit discs.
const ENGINE_TOUCH = true;

// the buttons and the wardrobe panel over the canvas (one <style>, whatever page hosts the engine)
const CSS = `.d37h-btn{position:absolute;z-index:3;width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;
background:rgba(10,14,22,.42);border:1px solid rgba(255,255,255,.32);color:#fff;font-size:24px;line-height:1;cursor:pointer;touch-action:none;
user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;padding:0}
.d37h-btn:active,.d37h-btn.on{background:rgba(255,160,60,.55)}
.d37h-jump{right:16px;bottom:calc(24px + env(safe-area-inset-bottom))}.d37h-orbit{right:16px;bottom:calc(92px + env(safe-area-inset-bottom))}
.d37h-ward{right:16px;bottom:calc(160px + env(safe-area-inset-bottom))}
/* ep11-fix-body: crouch (roll, let go of a hang / tree / ladder) and the creative world's fly toggle, the same right column */
.d37h-crouch{right:16px;bottom:calc(228px + env(safe-area-inset-bottom))}.d37h-fly{right:16px;bottom:calc(296px + env(safe-area-inset-bottom))}
.d37h-game.d37h-crouch{bottom:calc(212px + env(safe-area-inset-bottom))}.d37h-game.d37h-fly{bottom:calc(280px + env(safe-area-inset-bottom))}
.d37h-game.d37h-orbit{bottom:calc(348px + env(safe-area-inset-bottom))}
@media (pointer:fine){.d37h-orbit,.d37h-game.d37h-orbit{bottom:24px}.d37h-ward{bottom:92px}}
.d37h-game.d37h-guard{right:16px;bottom:calc(280px + env(safe-area-inset-bottom))}
.d37h-game.d37h-jump{bottom:calc(76px + env(safe-area-inset-bottom))}.d37h-game.d37h-ward{bottom:calc(144px + env(safe-area-inset-bottom))}
.d37h-cell .d37h-jump,.d37h-cell .d37h-ward,.d37h-cell .d37h-orbit,.d37h-cell .d37h-hint{display:none!important}
/* c-settings: the touch buttons' size (touch.button_size) and the lefty mirror (touch.lefty) */
.d37h-btn{transform:scale(var(--d37h-bs,1));transform-origin:100% 100%}
.d37h-lefty .d37h-btn{right:auto!important;left:16px;transform-origin:0 100%}
.d37h-menuopen .d37h-btn,.d37h-menuopen .d37h-hint{display:none!important}
.d37h-stick{position:absolute;z-index:2;left:calc(92px + env(safe-area-inset-left));bottom:calc(92px + env(safe-area-inset-bottom));width:112px;height:112px;margin:0 0 -56px -56px;box-sizing:border-box;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(10,14,22,.22);pointer-events:none;opacity:.5}
.d37h-stick.on{opacity:.9}.d37h-stick i{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px;border-radius:50%;background:rgba(255,255,255,.55)}
.d37h-lefty .d37h-stick:not(.on){left:auto;right:calc(36px + env(safe-area-inset-right))}
.d37h-cell .d37h-stick,.d37h-flat .d37h-stick,.d37h-menuopen .d37h-stick{display:none}
.d37h-safe{position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.d37h-hint{position:absolute;z-index:2;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:min(92%,640px);
padding:6px 12px;border-radius:10px;background:rgba(0,0,0,.5);color:#fff;font:13px/1.35 system-ui,sans-serif;text-align:center;pointer-events:none;transition:opacity .8s}
.d37h-wardrobe{position:absolute;z-index:4;right:84px;top:64px;width:min(360px,calc(100% - 100px));max-height:calc(100% - 80px);overflow-y:auto;
padding:10px 12px;border-radius:14px;background:rgba(10,13,20,.86);border:1px solid rgba(255,255,255,.16);color:#eef2f8;font:14px/1.35 system-ui,sans-serif}
.d37h-admin{position:absolute;z-index:6;left:8px;top:8px;bottom:8px;width:min(420px,92%);display:none;padding:8px 10px;background:rgba(8,10,14,.88);border:1px solid rgba(255,255,255,.18);border-radius:8px}
.d37h-wardrobe .d37h-wt{font-weight:700;font-size:16px;color:#ffd36b;margin-bottom:4px}
.d37h-wardrobe .d37h-wg{margin:8px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;opacity:.75}
.d37h-wardrobe .d37h-wr{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.d37h-wardrobe button{font:inherit;font-size:13px;padding:8px 11px;border-radius:9px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:inherit;cursor:pointer}
.d37h-wardrobe button.on{background:rgba(255,160,60,.6)}
.d37h-wardrobe button.sw{width:32px;height:32px;padding:0}.d37h-wardrobe button.sw.on{outline:2px solid #fff;outline-offset:1px}
.d37h-wardrobe input[type=range]{width:100%}.d37h-wardrobe .d37h-ws{font-size:12px;color:#9f9;margin-top:6px}
@media (max-width:700px){.d37h-wardrobe{top:auto;right:8px;left:8px;bottom:calc(8px + env(safe-area-inset-bottom));width:auto;max-height:44%}}`;
function style() {
  if (document.getElementById('d37h-style')) return;
  const s = document.createElement('style');
  s.id = 'd37h-style';
  s.textContent = CSS;
  document.head.appendChild(s);
}

// cellexit (critic 04.12: the trip to the next planet waited 15–17 s): the compiled module is kept for the page's life.
// The glue keeps its one instance anyway (`init` returns the instance it already has), but every start downloaded and
// compiled the whole wasm again only to hand it to the Workers; a second start (the cell exit's new planet, «Новый
// мир» after a game) now hands them the same module. A failed compile is not kept.
let wasmCompiled = null;
function compiledWasm(url, rawSize, onBytes) {
  // (a game opened in the middle of the early download (`warm`) joins it: nothing is fetched twice and its bar goes on from there)
  if (wasmCompiled && wasmCompiled.url === url) {
    const w = wasmCompiled;
    if (w.ready) onBytes(1, 1); else { w.raw = w.raw || rawSize; w.ears.push(onBytes); if (w.got) w.tell(w.got, 0); }
    return w.p;
  }
  const w = { url, p: null, raw: rawSize, got: 0, ready: false, ears: [onBytes] };
  w.tell = (got, total) => { w.got = got; for (const f of w.ears) f(got, w.raw || total); };
  w.p = compileWasm(url, rawSize, w.tell);
  wasmCompiled = w;
  w.p.then(() => { w.ready = true; }, () => { if (wasmCompiled === w) wasmCompiled = null; });
  return w.p;
}
// The engine's program: the copy squeezed as hard as brotli can (`.wasm.br`, about 7 MB instead of 12) if this server serves it as
// such, else the plain file. A line that broke is tried again, twice.
async function compileWasm(url, rawSize, onBytes) {
  let squeezed = PAGE_BUILD !== '';
  for (let left = 2; ;) {
    try { return await compileWasmOnce(url, squeezed, rawSize, onBytes); } catch (e) {
      if (squeezed && !(e instanceof TypeError)) { squeezed = false; continue; }   // not there, or not unpacked by the browser
      if (!(e instanceof TypeError)) throw e;                                      // (a broken line is a TypeError)
      if (left-- <= 0) { if (!squeezed) throw e; squeezed = false; left = 0; }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}
async function compileWasmOnce(url, squeezed, rawSize, onBytes) {
  const res = await fetch(squeezed ? url + '.br' : url);
  if (!res.ok) throw new Error('wasm: HTTP ' + res.status);
  const enc = (res.headers.get('content-encoding') || '').toLowerCase();
  if (squeezed && enc !== 'br') { if (res.body) res.body.cancel().catch(() => {}); throw new Error('wasm: the squeezed copy came without its header'); }
  const len = +res.headers.get('content-length') || 0;
  // Content-Length is the compressed size when the server compresses: the raw size comes from build.json then
  const total = rawSize > 0 ? rawSize : (!enc || enc === 'identity' ? len : 0);
  if (!res.body || typeof ReadableStream === 'undefined') {
    const buf = await res.arrayBuffer();
    onBytes(buf.byteLength, total || buf.byteLength);
    return WebAssembly.compile(buf);
  }
  const rd = res.body.getReader();
  let got = 0;
  const stream = new ReadableStream({
    async pull(c) {
      const { done, value } = await rd.read();
      if (done) { onBytes(got, total || got); c.close(); return; }
      got += value.byteLength;
      onBytes(got, total);
      c.enqueue(value);
    },
    cancel(r) { try { rd.cancel(r); } catch (e) { /* gone */ } },
  });
  const counted = new Response(stream, { headers: { 'content-type': 'application/wasm' } });
  if (typeof WebAssembly.compileStreaming === 'function') return WebAssembly.compileStreaming(counted);
  return WebAssembly.compile(await counted.arrayBuffer());
}

// Start the engine inside o.root (an element the page sized; it gets position:relative children).
// o: { root, scene: 'planet' | 'planet_ground' | 'valley' (EP7: the game) | 'creative' (T-163: the free-flight world) | 'wardrobe'
//      (T-163: the character alone on a pedestal — the light wardrobe), rawSize, gl, quality, session, look: {body, text}, save: Uint8Array,
//      wardrobe: bool, oldBodies: bool (the girl and the boy instead of the grown person: the light wardrobe), workers: number, onMessage(msg), onProgress({phase, done, total}),
//      w11 kit-port: arena: 'klet' (`game klet play`: «Клеточки» as an engine mode in the player's world).
//      W8 hub: newWorld: bool (`game progress new`: a cell at the tide pool), planet: {kind, seed} (with newWorld or skipTribe: `chosenPlanet`), skipTribe: bool (`game progress skip tribe`),
//      cellexit: trip: 'planet|…' (the cell exit's next planet, from the engine's `travel` {to} message: a new world),
//      spawn: 'last' | 'home' | 'orbit' (where a saved world starts: as saved / `game place goto home_valley` / `travel orbit`),
//      W11 net-shards: join: {url, code} («Играть вместе»: the shared world with that join code on our d37-server),
//      NET_JOIN: joinSession: {url, game, id} (straight into a game session;
//      the handle's `lobby` lists / quick-plays / hosts sessions),
//      ep36 arena editor: scene: 'umode' + modeText: '<a mode file, JSON text>' (a person's own mode, solo; the handle's
//      checkMode(text) / runMode(text) check it with the engine's checker and restart it at once after an edit) }
// The 'wardrobe' scene is a studio: the panel is open from the start, no walking (the keys and the left half of a phone
// turn the camera round the character instead), no jump / orbit / 👕 buttons; «Готово» is sent to the page as
// {t:'wardrobe', on:false} as always (the site goes back where it came from).
const SCENE_ID = /^[a-z0-9_]{1,32}$/;
// R-LATE-1212-04 rollback switch: false = an old home-planet save opens as it is (no move onto a random planet)
const HOME_MOVE = true;
// FNV-1a of some bytes as a planet seed: the moved planet's (the old save's bytes: the same save -> the same new planet on
// every retry) and a shared world's (its join code)
function homeMoveSeed(bytes) { let h = 0x811c9dc5; for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 0x01000193); return (h >>> 0) & 0x7fffffff; }
// ep36: a mode file as one command word (hex of its UTF-8 bytes: no spaces, no `;`), solo, (re)started at once
const MODE_CMD = (text) => { let h = ''; for (const b of new TextEncoder().encode(String(text))) h += (b < 16 ? '0' : '') + b.toString(16); return 'game umode file ' + h + '; game umode play mine'; };
// c-studio: a text as one command word (base64 of its UTF-8 bytes: no spaces, no `;`)
const B64 = (text) => { const b = new TextEncoder().encode(String(text)); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
const CHECK = (text) => { try { return JSON.parse(wasmApi.blocks_check(String(text))); } catch (e) { return { ok: false, error: 'проверка не прошла: ' + e }; } };
// The world Worker's watchdog (startup2 M15; new rule R-LATE-1224-02). The clock on the wall says nothing about a page the browser
// does not draw: a covered window gets no frames for minutes and `visibilityState` still says «visible» (seen on the live planet
// 24.12: ten minutes on the loading screen, then «Игра остановилась» with the first frame). So only time in which the page itself
// got frames counts: a gap between two frames is worth WD_FRAME_MS at most, however long it was. Half-way the Worker is asked
// once (ping -> alive); it is called dead only at the limit, and never before the question has waited WD_ANSWER_MS of such time.
// A Worker that is really gone behind a page at 60 fps is found after the limit, behind a page below 1 fps after `limit` frames.
// Pure: `w` = { ran: such time since the Worker was last heard (-1 = heard since the last frame: that gap is not silence),
// asked: `ran` at the question, -1 = not asked }.
export const WD_FRAME_MS = 1000, WD_ANSWER_MS = 5000;
export const worldLimit = (own, open, busy) => own || (busy || !open ? WORLD_FIRST_MS : 20000);   // (busy: it said what it is doing)
export function watchWorker(w, gap, limit) {
  if (w.ran < 0) { w.ran = 0; return ''; }
  w.ran += Math.min(Math.max(gap, 0), WD_FRAME_MS);
  if (w.asked < 0) { if (w.ran < limit / 2) return ''; w.asked = w.ran; return 'ask'; }
  return w.ran >= limit && w.ran - w.asked >= Math.min(WD_ANSWER_MS, limit / 2) ? 'dead' : '';
}
// A NEW WORLD THE PERSON CHOSE: planet: { kind: 'any' | 'ocean' | 'temperate' | 'cold' | 'arid', seed: a number or any words }, only
// together with newWorld (from the cell) or skipTribe (people at once: PLANET_FROM). No seed (or an empty one) = a random one. Pure: -> null (nothing chosen) or { seed, trip }; trip '' = kind
// 'any', today's random world of that seed. Any other kind is the planet request whose hand-over names the stage: '' = the cell, 'tribe'.
export const PLANET_KINDS = ['any', 'ocean', 'temperate', 'cold', 'arid'], PLANET_FROM = ['new', 'tribe'];
export function chosenPlanet(o, random = () => crypto.getRandomValues(new Uint32Array(1))[0]) {
  if (!o || !(o.newWorld || o.skipTribe) || !o.planet || o.trip || o.join) return null;
  const kind = PLANET_KINDS.includes(o.planet.kind) ? o.planet.kind : 'any', said = String(o.planet.seed ?? '').trim();
  const seed = !said ? random() & 0x7fffffff : /^-?\d{1,15}$/.test(said) ? +said | 0 : homeMoveSeed(new TextEncoder().encode(said));
  const universe = (BigInt(random()) << 20n | BigInt(random() & 0xfffff)) | 1n;
  return { seed, trip: kind === 'any' ? '' : `planet|world_random_v3_${kind}@${seed}|0|${universe}|${o.newWorld ? '' : 'tribe'}` };
}
// F10 (or `): THE ADMIN MENU, one for every page and every mode (28.12: the owner pressed it in Kolesoboy on the site and nothing came: only the
// engine's own page had it). The buttons are the engine's (`app.admin_items()`, the list of the PC's menu), a press runs `app.admin(cmd)`.
// `sim` = the button changes the world: not offered while somebody else plays in the same room (`alone()` false).
//   o = { box, app(), run(cmd) -> text, alone(), after(), shown(on), more: [[label, fn -> text or a promise of it]] }
const MENU_CSS = `
.d37-menu{overflow-y:auto;font:14px/1.35 system-ui,sans-serif;color:#eef2f8}
.d37-menu .atitle{font-weight:600;margin-bottom:4px;color:#ffd36b}
.d37-menu .agroup{margin:8px 0 3px;font-size:12px;text-transform:uppercase;opacity:.75}
.d37-menu .arow{display:flex;flex-wrap:wrap;gap:5px}
.d37-menu button{font:inherit;font-size:13px;padding:7px 10px;border-radius:6px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:inherit;cursor:pointer;touch-action:manipulation}
.d37-menu button:active{background:rgba(255,160,60,.5)}
.d37-menu .astatus{position:sticky;top:0;min-height:1.4em;padding:3px 0;background:rgba(8,10,14,.94);font-size:12px;color:#9f9;white-space:pre-wrap}
.d37-menu label{display:block;font-size:12px;margin:3px 0}.d37-menu label input{width:100%;touch-action:none}
.d37-menu textarea{display:none;width:100%;height:160px;font:11px monospace;margin-top:6px}`;
//       whole() = this player gets all of it; else only what looks and measures (GUEST_MENU), under a plain name }
// 28.12: who gets the whole menu: the site's staff, anybody in a world of his own (the creative planet, the Studio), and the PC it is made on
// (`?guest` in the address there = what a guest sees). A match against bots is no such world: its hour and weather are its rules.
export function wholeMenu(w) {
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(w.host || '')) return !w.guest;
  return w.staff === true || (!w.arena && (w.scene === 'creative' || isStudioScene(w.scene)));
}
export const GUEST_MENU = [
  { group: 'Скорость', label: 'Что тормозит', cmd: 'game ui prof' },
  { group: 'Скорость', label: 'Замер 15 секунд', cmd: 'game ui zamer' },
  { group: 'Картинка', label: 'Настройки картинки', cmd: 'game ui pause settings' },
];
export function adminMenu(o) {
  const KEEP = 'd37.tune', mk = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; to?.appendChild(e); return e; };
  const box = o.box, button = (to, text, click) => { const b = mk('button', '', text, to); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); click(b); }); return b; };
  let open = false, sliders = null, status = null, was = null, whole = true;
  const kept = () => { try { const m = {}; for (const r of JSON.parse(o.app().tune_json())) m[r.key] = r.value; localStorage.setItem(KEEP, JSON.stringify(m)); } catch (e) { /* storage off */ } };
  function tune(on) {
    if (!sliders) return;
    const show = on === undefined ? sliders.style.display !== 'block' : on;
    sliders.style.display = show ? 'block' : 'none';
    if (!show) return;
    sliders.textContent = '';
    let group = '';
    mk('div', 'agroup', 'Настройка вида (свет, небо, персонаж)', sliders);
    for (const r of JSON.parse(o.app().tune_json())) {
      if (r.group !== group) { group = r.group; mk('div', 'agroup', group, sliders); }
      const row = mk('label', '', '', sliders), name = mk('div', '', '', row), i = mk('input', '', '', row);
      const say = (v) => { name.textContent = r.label + ': ' + Math.round(v * 1000) / 1000; };
      say(r.value);
      i.type = 'range'; i.min = r.min; i.max = r.max; i.step = (r.max - r.min) / 200; i.value = r.value;
      i.addEventListener('input', (e) => { e.stopPropagation(); o.run('tune ' + r.key + ' ' + i.value); say(Number(i.value)); kept(); });
    }
    const row = mk('div', 'arow', '', sliders), text = mk('textarea', '', '', sliders);
    text.readOnly = true;
    button(row, 'Текст для файла tuning/look.ron', () => { text.value = o.app().tune_text(); text.style.display = 'block'; text.select(); });
    button(row, 'Сброс', () => { o.run('tune reset'); try { localStorage.removeItem(KEEP); } catch (e) { /* storage off */ } tune(true); });
    sliders.scrollIntoView({ block: 'start' });
  }
  function build() {
    was = o.alone ? !!o.alone() : true; whole = o.whole ? !!o.whole() : true;
    if (!document.getElementById('d37-menu-css')) { const s = mk('style', '', MENU_CSS, document.head); s.id = 'd37-menu-css'; }
    box.classList.add('d37-menu'); box.textContent = '';
    mk('div', 'atitle', (whole ? 'Меню админа' : 'Скорость и картинка') + ' (F10 или ` — скрыть)', box);
    status = mk('div', 'astatus', was || !whole ? '' : 'В комнате есть другие игроки: кнопки, которые меняют мир, спрятаны.', box);
    let group = '', row = null;
    for (const it of whole ? JSON.parse(o.app().admin_items()) : GUEST_MENU) {
      if (it.sim && !was) continue;
      if (it.group !== group) { group = it.group; mk('div', 'agroup', group, box); row = mk('div', 'arow', '', box); }
      button(row, it.label, () => {
        if (it.sim && o.alone && !o.alone()) { build(); return; }   // somebody has come in since
        if (it.cmd.startsWith('tune page')) { tune(); return; }
        status.textContent = o.run(it.cmd); o.after?.(it.cmd);
        if (!whole) api.toggle(false);   // (what it opens is a window of the game: the list gives the place up)
      }).dataset.cmd = it.cmd;
    }
    if (whole) for (const [label, fn] of o.more || []) button(row || (row = mk('div', 'arow', '', box)), label, async () => { status.textContent = await fn(); });
    sliders = mk('div', '', '', box); sliders.style.display = 'none';
  }
  const api = {
    get open() { return open; }, tune,
    again() { box.textContent = ''; if (open) build(); },   // another player, another list
    toggle(on) {
      const show = on === undefined ? !open : !!on;
      if (show === open) return;
      if (show) { try { if (!box.childElementCount || was !== (o.alone ? !!o.alone() : true) || whole !== (o.whole ? !!o.whole() : true)) build(); } catch (e) { return; /* an older engine: no list */ } }
      open = show; box.style.display = show ? 'block' : 'none';
      o.shown?.(show);
    },
    // the look an earlier visit tuned (this browser only)
    recall() { try { const t = JSON.parse(localStorage.getItem(KEEP) || 'null'); for (const k of Object.keys(t || {})) if (/^[a-z_]+$/.test(k) && Number.isFinite(Number(t[k]))) o.run('tune ' + k + ' ' + Number(t[k])); } catch (e) { /* storage off, an old text */ } },
  };
  return api;
}
// The microphone opens the hero's mouth (one for every page: the site's way in and the engine's own page). Only by the player's own
// press, never by itself; nothing is recorded, kept or sent: one loudness 0..1 goes to `feed`, the engine makes the mouth of it.
//   const v = voiceMouth((l) => app.set_mouth_level(l)); await v.toggle(); v.on; v.level; v.stop()
export function voiceMouth(feed) {
  let src = null, asking = 0;
  const v = { level: 0, get on() { return !!src; } };
  const close = (s) => { clearInterval(s.timer); s.stream.getTracks().forEach((t) => t.stop()); s.ctx?.close().catch(() => { /* already closed */ }); };
  const say = (l) => { v.level = l; try { feed(l); } catch (e) { /* no world just now */ } };
  v.stop = () => { asking++; if (!src) return; const s = src; src = null; close(s); say(0); };
  v.start = async () => {
    if (src) return 'on';
    if (!navigator.mediaDevices?.getUserMedia) return 'none';
    const mine = ++asking, s = { stream: null, ctx: null, timer: 0 };
    try {
      s.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (mine !== asking) { close(s); return 'off'; }   // shut again while the browser was asking
      s.ctx = new (window.AudioContext || window.webkitAudioContext)();
      // the context was made after an awaited permission prompt: stricter browsers start it suspended
      if (s.ctx.state === 'suspended') s.ctx.resume().catch(() => { /* the level stays 0 */ });
      const an = s.ctx.createAnalyser(); an.fftSize = 512;
      s.ctx.createMediaStreamSource(s.stream).connect(an);
      const buf = new Float32Array(an.fftSize);
      s.timer = setInterval(() => { an.getFloatTimeDomainData(buf); let e = 0; for (const x of buf) e += x * x; say(Math.min(1, Math.sqrt(e / buf.length) * 6)); }, 33);
      s.stream.getTracks().forEach((t) => { t.onended = () => { if (src === s) v.stop(); }; });   // unplugged, or taken back in the browser
      src = s;
      return 'on';
    } catch (e) { if (s.stream) close(s); return 'refused'; }
  };
  v.toggle = () => { if (src) { v.stop(); return Promise.resolve('off'); } return v.start(); };
  return v;
}
export async function start(o) {
  // startup2 step 6: a site warm-up still running stops before the game makes its own device (never two at once)
  if (warmJob) warmJob.stop();
  const root = o.root;
  style();
  const emit = (m) => { try { o.onMessage && o.onMessage(m); } catch (e) { console.warn('d37 host: onMessage', e); } };
  const progress = (phase, done, total, more) => { try { o.onProgress && o.onProgress({ phase, done, total, ...more }); } catch (e) { /* page */ } };
  const touch = TOUCH();
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const made = [];
  const add = (e) => { root.appendChild(e); made.push(e); return e; };
  const canvas = add(el('canvas', 'd37h-canvas'));
  canvas.setAttribute('tabindex', '0');
  canvas.setAttribute('aria-label', 'Игра D37');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none';
  const st = { t0: performance.now(), clockOff: 0, frozen: false, marks: {}, app: null, pool: [], raf: 0, paused: false, dead: false, loaded: false, error: null, frames: 0, fps: 0, backend: '', listeners: [], keys: new Set(), inputOn: true, config: null, crash: null, log: [], timers: [], poolLog: [] };
  // R-LATE-1213 startup split (PROFILE.md): ms since start() for each step of the way in, the first time it is reached
  const mark = (k) => { if (st.marks[k] == null) st.marks[k] = Math.round(performance.now() - st.t0); };
  // the last 20 lines of what happened (a crash report carries them)
  // the world Worker was heard (a frame, its 'alive', a fresh start / resume): the watchdog (watchWorker) starts again
  // `what`: it said that it begins a long work (a match's map in one step): till it is heard again it has as long as for its first frame
  const seenWorld = (what = '') => { const w = st.wd || (st.wd = { ran: -1, asked: -1 }); w.ran = -1; w.asked = -1; st.busy = what; st.worldAt = performance.now(); };
  const log = (line) => { st.log.push(new Date().toISOString().slice(11, 23) + ' ' + String(line).slice(0, 200)); if (st.log.length > 20) st.log.shift(); };
  const on = (t, ev, f, opt) => { t.addEventListener(ev, f, opt); st.listeners.push([t, ev, f, opt]); };
  // a lost graphics context (WebGL2; a lost WebGPU device fails the next frame) stops the game with the message
  on(canvas, 'webglcontextlost', (e) => { try { e.preventDefault(); } catch (er) { /* old event */ } fail('context-lost', 'WebGL context lost'); });

  // R-LATE-1212-04 (owner 12.12: «У нас же должна быть рандомная а не старая»): the old home planet's scene `valley` is
  // gone — a page that still asks for it gets the player's own random planet (REPLACES: scenes/valley.ron)
  const sceneName = typeof o.scene === 'string' && SCENE_ID.test(o.scene) ? (o.scene === 'valley' ? 'world_random' : o.scene) : 'planet';
  const studio = sceneName === 'wardrobe';
  // real-car (23.12): the machines built of real parts are too long to make in a page: their meshes come as a file (gzip inside), beside
  // the wasm. A match asks for it at once and its scene waits for it at most 9 s; everywhere else it comes with the first car that is to be
  // drawn (`car_meshes_wanted`). Until it is here a car is not drawn: there are no simple shapes of it any more. Rollback: CAR_MESHES = false.
  const fetchCar = (id, left = 3) => fetch(HERE('cars/' + id + '.shines') + '?b=' + PAGE_BUILD)
    .then((r) => (!r.ok ? Promise.reject(new Error('HTTP ' + r.status)) : typeof DecompressionStream === 'function' ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : r.arrayBuffer()))   // (an old browser: the engine unpacks it)
    .then((b) => new Uint8Array(b))
    .catch((e) => {
      log('car ' + id + ': ' + String(e && e.message || e).slice(0, 120));
      return left > 1 && !st.dead ? new Promise((r) => setTimeout(r, 1500)).then(() => fetchCar(id, left - 1)) : null;
    });
  const giveCar = (id, b) => {
    if (!b || !st.app || st.dead) return;
    try { wasmApi.car_meshes(id, b); st.cars = (st.cars || 0) + b.length; } catch (e) { log('cars: ' + String(e && e.message || e).slice(0, 120)); }
  };
  // each car once: [its name, its bytes on the way]
  st.carsAsked = new Map();
  const askCar = (id) => { if (!st.carsAsked.has(id)) st.carsAsked.set(id, fetchCar(id)); return st.carsAsked.get(id); };
  // a match: every car it gives out, together, while the program itself is on its way
  const cars = CAR_MESHES && /^(kolesoboy|stand_car)/.test(sceneName)
    ? fetch(HERE('cars/match.json') + '?b=' + PAGE_BUILD).then((r) => (r.ok ? r.json() : [])).catch(() => []).then((ids) => ids.map((id) => [id, askCar(id)]))
    : null;
  // The girl and the boy (24.12 the games' people are the grown ones, `figure::folk`): their bodies are not in the wasm, they lie beside it
  // and come only when the page asks for them (o.oldBodies: the wardrobe's «Прежние персонажи»). Without them the grown person stands there.
  const heroes = o.oldBodies === true
    ? fetch(HERE('characters/heroes.bin') + '?b=' + PAGE_BUILD)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status)))).then((b) => new Uint8Array(b))
      .catch((e) => { log('bodies: ' + String(e && e.message || e).slice(0, 120)); return null; })
    : null;
  // a portrait phone: the wardrobe panel takes the lower 44 % — the studio draws the character in the free part above it
  // any wider window: the panel (360 px, 84 px from the right) takes the right side, so the picture goes 444 px over the left edge and the
  // character stands in the middle of the free part (in the middle of the window a narrow one hid his face behind the panel)
  const place = () => {
    const phone = studio && typeof matchMedia === 'function' && matchMedia('(max-width: 700px)').matches, side = studio && !phone;
    canvas.style.height = phone ? '56%' : '100%';
    canvas.style.left = side ? '-444px' : '0'; canvas.style.width = side ? 'calc(100% + 444px)' : '100%';
  };
  place();
  // Fetch the scene while the WASM is downloading and compiling.
  progress('wasm', 0, o.rawSize || 0);
  // EP14-config: the settings files come in parallel with the wasm (they never wait for it, it never waits for them)
  const tCfg = performance.now();
  const [module, sceneTemplate, layers] = await Promise.all([
    compiledWasm(HERE('d37_web_bg.wasm'), o.rawSize || 0, (d, t) => progress('wasm', d, t)),
    fetch(HERE('scenes/' + sceneName + '.ron')).then(res => {
      if (!res.ok) throw new Error('scene: HTTP ' + res.status);
      return res.text();
    }).then((t) => (typeof o.mode === 'string' && /^[a-z][a-z0-9_]*(\+[a-z0-9_]+){1,40}$/.test(o.mode) ? t.replace(/mode: Some\("[^"]*"\)/, 'mode: Some("' + o.mode + '")') : t)),   // o.mode: this scene with more of the engine in it (`studio+vehicles+fish`, game/scene/mode.rs)
    fetchLayers(o.config).then((l) => { st.cfgFetchMs = Math.round(performance.now() - tCfg); return l; }),
  ]);
  mark('wasm_scene');
  if (BUILD_CHECK && PAGE_BUILD) {
    const wb = wasmBuildOf(module), gb = wasmApi.D37_GLUE_BUILD || '';
    st.build = { page: PAGE_BUILD, wasm: wb, glue: gb };
    if (wb !== PAGE_BUILD || gb !== PAGE_BUILD) { log('build mismatch: page ' + PAGE_BUILD + ' wasm ' + wb + ' glue ' + gb); await reloadForBuild(HERE, ENGINE_FILES, 'wasm ' + wb + ', glue ' + gb); }
    try { sessionStorage.removeItem('d37.buildreload.' + PAGE_BUILD); } catch (e) { /* storage off */ }
  }
  await init({ module_or_path: module });
  mark('init');
  // lane M 04.12 (owner: «чтобы не создавалось через племя»): a bare mode (the engine's game/scene/bare.rs — klet2, hole2,
  // a player's arena) has no world under it: no world Worker, no terrain Workers, no character bake, no object images,
  // nothing of the planet is fetched, built or drawn. An older engine without the check boots as before.
  let bareMode = false;
  try { bareMode = typeof wasmApi.scene_is_bare === 'function' && !!wasmApi.scene_is_bare(sceneTemplate); } catch (e) { bareMode = false; }
  st.bare = bareMode;
  if (bareMode) log('bare mode: no planet, no person, no world Worker');
  // freeze-fix: the characters' heavy half starts now, beside the graphics setup below (see bakeCharacters)
  // R-LATE-1220-01: a mode with its own plain figure (or nobody) needs no character packs: no bake
  let heroMode = true, bodies = heroes ? await heroes : null;
  // (always said: the engine outlives a scene, and the bodies of the one before must not stay for this one)
  if (typeof wasmApi.give_bodies === 'function') { try { wasmApi.give_bodies(bodies || new Uint8Array(0)); } catch (e) { log('bodies: ' + String(e && e.message || e).slice(0, 120)); bodies = null; } }
  try { heroMode = typeof wasmApi.scene_has_hero !== 'function' || !!wasmApi.scene_has_hero(sceneTemplate); } catch (e) { heroMode = true; }
  st.hero = heroMode;
  // 23.12: whose saves are read: every game of the planet's person, whatever body he is drawn with
  let hisGame = heroMode;
  try { if (typeof wasmApi.scene_is_his_game === 'function') hisGame = !!wasmApi.scene_is_his_game(sceneTemplate); } catch (e) { hisGame = heroMode; }
  st.dress = heroMode || hisGame;   // the wardrobe has something to change: the hero's bodies or the grown person
  const charsBaked = !bareMode && heroMode && CHARS_IN_WORKER && typeof wasmApi.set_baked_characters === 'function' && typeof Worker !== 'undefined' ? bakeIn(module, 'bake-chars', { bodies }) : null;
  const iconsWorker = ICONS_IN_WORKER && typeof wasmApi.set_baked_icons === 'function' && typeof Worker !== 'undefined';
  const iconsLater = iconsWorker && ICONS_LATER && typeof wasmApi.icons_later === 'function';
  // (this page has them already: the second game in the same tab)
  const iconsMissing = iconsLater ? wasmApi.icons_later(true) : true;
  const iconsBaked = iconsWorker && iconsMissing ? bakeIn(module, 'bake-icons') : null;
  const takeChars = async () => {
    const t = performance.now();
    const got = charsBaked ? await charsBaked : null;
    st.charsWaitMs = Math.round(performance.now() - t);
    if (got && !st.dead) {
      try { st.charsBaked = !!wasmApi.set_baked_characters(got.bytes); st.charsBakeMs = Math.round(got.ms || 0); } catch (e) { log('characters: ' + String(e).slice(0, 120)); }
    }
    log('characters: ' + (!heroMode ? 'none (the mode has its own body)' : st.charsBaked ? 'baked in a Worker (' + st.charsBakeMs + ' ms there, waited ' + st.charsWaitMs + ' ms)' : 'baked on the page'));
    if (!iconsBaked || iconsLater) return;
    const t2 = performance.now();
    const ic = await iconsBaked;
    st.iconsWaitMs = Math.round(performance.now() - t2);
    if (!ic || st.dead) { log('icons: made on the page (no Worker result)'); return; }
    try { st.iconsBaked = !!wasmApi.set_baked_icons(ic.bytes); st.iconsBakeMs = Math.round(ic.ms || 0); } catch (e) { log('icons: ' + String(e).slice(0, 120)); }
  };
  // cellexit (owner 03.12: «старая планета вечно после эволюции из клетки»): the WORLD OF A CELL RUN. o.trip =
  // the cell exit's planet request (`travel` {to: "planet|<profile>|<run>|<universe>|<cell_done>"}, the page opens
  // it as a new world); a save made in such a world (`run_<k>`) opens that planet again whatever scene the page asked
  // for («Продолжить»). Both are made from the generated-world template; any other save opens as before.
  const chosen = (o.scene === 'valley' || o.scene === 'world_random') ? chosenPlanet(o) : null;
  if (chosen) { o.save = null; if (chosen.trip) o.trip = chosen.trip; }
  const trip = typeof o.trip === 'string' && /^planet\|/.test(o.trip) && o.trip.length < 4096 && typeof wasmApi.run_planet_scene === 'function' ? o.trip : '';
  let runSave = '';
  // (a mode with its own people never opens the planet of a save the page happens to hand it: control 22.12)
  if (!trip && hisGame && o.save && o.save.length && typeof wasmApi.saved_run_planet === 'function') { try { runSave = wasmApi.saved_run_planet(o.save); } catch (e) { runSave = ''; } }
  const runTemplate = trip || runSave ? await fetch(HERE('scenes/world_random.ron')).then(res => { if (!res.ok) throw new Error('scene: HTTP ' + res.status); return res.text(); }) : '';
  st.runWorld = trip ? { kind: chosen ? 'new' : 'trip', planet: trip.split('|')[1] || '', run: +(trip.split('|')[2] || 0) } : runSave ? { kind: 'run', planet: runSave } : { kind: 'scene', planet: '', own: !!chosen };
  // R-LATE-1212-04: a save of the old home planet moves ONCE onto a new random planet (the pockets, skills, path and
  // play time with it; the old base as materials in a chest at the new start); the page stores the moved save in the
  // player's slot on its next save, so it never moves twice
  // The new planet's seed comes from the old save's bytes (critic 13.12): a tab closed before the site stored the moved
  // save moves it again onto the SAME planet. A move that fails stops the start (critic 13.12): a fresh world here would
  // be saved over the player's only home save; the old save stays untouched in the slot.
  if (HOME_MOVE && !trip && !runSave && sceneName === 'world_random' && o.save && o.save.length && typeof wasmApi.is_home_save === 'function' && wasmApi.is_home_save(o.save)) {
    let moved;
    try { moved = wasmApi.migrate_home_save(sceneTemplate, o.save, homeMoveSeed(o.save)); } catch (e) {
      log('home save move: ' + String(e).slice(0, 160));
      emit({ t: 'error', code: 'home-move', msg: String(e).slice(0, 200) });
      throw new Error('home-move: ' + String(e).slice(0, 200));
    }
    o.save = moved;
    st.migrated = true;
    log('old home-planet save moved onto a new random planet');
    emit({ t: 'event', code: 'migrated_home' });
  }
  const joinSeed = o.join && typeof o.join.code === 'string' && o.join.code.trim() ? homeMoveSeed(new TextEncoder().encode('join:' + o.join.code.trim().toUpperCase())) : null;
  if (joinSeed !== null) log('shared world: the planet of join code ' + o.join.code.trim().toUpperCase());
  mark('save_checked');
  const tScene = performance.now();
  // R-LATE-1213: a new generated world (random or a join code's) is made in a Worker; a refusal there (a save of
  // another world: an Error with its text) is thrown as before; no Worker result: made here as before
  let workerScene = null;
  const genSeed = joinSeed !== null ? joinSeed : chosen ? chosen.seed : crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff;
  const genSave = joinSeed !== null ? new Uint8Array(0) : (o.save || new Uint8Array(0));
  if (SCENE_IN_WORKER && !trip && !runSave && sceneName === 'world_random' && typeof Worker !== 'undefined' && typeof wasmApi.take_scene_hydro === 'function') {
    workerScene = await sceneInWorker(module, sceneTemplate, genSave.slice(), genSeed);
    if (workerScene?.error) throw new Error(String(workerScene.error).replace(/^Error: /, ''));
    if (workerScene) { st.sceneWorkerMs = Math.round(workerScene.ms || 0); st.sceneHydro = workerScene.hydro; }
  }
  const sceneText = workerScene ? workerScene.scene
    : trip ? wasmApi.run_planet_scene(runTemplate, trip)
    : runSave ? wasmApi.run_planet_resume_scene(runTemplate, o.save)
    // «Играть вместе» (W11 net-shards): every player of one join code must stand on ONE planet (the home planet was
    // the same for all before R-LATE-1212-04) — the code's own planet, the same for everyone who joins with it
    : sceneName === 'world_random'
    ? wasmApi.generated_planet_scene(sceneTemplate, genSave, genSeed)
    : sceneTemplate;
  // cellexit: the trip's timing (the page's loading screen while the new planet is made): start -> scene -> loaded
  mark('scene_text');
  if (trip || runSave) { st.tripT = { start: st.t0 || tScene, scene: Math.round(performance.now() - tScene) }; log('run world: ' + st.runWorld.kind + ' ' + st.runWorld.planet + ' (scene ' + st.tripT.scene + ' ms)'); }
  try { st.panic0 = last_panic(); } catch (e) { st.panic0 = ''; }
  if (bridge_version() !== BRIDGE) throw new Error('bridge version ' + bridge_version() + ', the page speaks ' + BRIDGE);
  // apply the layers before anything starts (an older engine without the key table: the built-in numbers)
  st.cfgLayers = layers;
  st.cfgJson = layersJson(layers);
  const applyConfig = (start) => {
    if (typeof wasmApi.config_apply !== 'function') return null;
    let rep = null;
    try { rep = JSON.parse(wasmApi.config_apply(st.cfgJson, start)); } catch (e) { log('config: ' + String(e).slice(0, 120)); return null; }
    for (const l of st.cfgLayers) if (l.from === 'error' || l.from === 'cache') rep.layers.push({ name: l.name, ok: l.from === 'cache', skipped: l.from === 'error' ? 'не загрузился: ' + l.error : '', fetch: l.from, warn: [] });
    st.config = rep;
    log('config ' + (start ? 'start' : 'live') + ': ' + rep.line);
    emit({ t: 'config', report: rep, live: !start });
    return rep;
  };
  const t0 = performance.now();
  applyConfig(true);
  st.cfgApplyMs = Math.round((performance.now() - t0) * 10) / 10;
  mark('config');
  // the world Worker's own apply: the same RULE hash as this page, or the run is reported (never two rule sets)
  function checkWorkerConfig(m) {
    st.workerConfig = m.report || null;
    const mine = st.config && st.config.rules_hash, theirs = m.report && m.report.rules_hash;
    if (mine && theirs && mine !== theirs) { log('config: Worker rules ' + theirs + ' != page ' + mine); emit({ t: 'error', code: 'config-mismatch', msg: 'rules page ' + mine + ' worker ' + theirs }); }
  }
  // Prepare the initial keyframe while the renderer compiles its pipelines.
  let worldStart = null;
  if (!bareMode && worldWanted(o, studio) && typeof Worker !== 'undefined' && typeof D37Web.prototype.load_scene_remote === 'function') {
    let worker = null;
    try {
      worker = new Worker(HERE('d37-world-worker.js'), { type: 'module' });
      const first = { bytes: null, error: null, hydro: null };
      let hydroSettled;
      const hydroReady = new Promise((resolve) => { hydroSettled = resolve; });
      const ready = new Promise((resolve) => {
        const failed = (error) => { first.error = error; hydroSettled(); resolve(); };
        worker.onmessage = ({ data: m }) => {
          if (m.type === 'frame') { first.bytes ??= m.bytes; hydroSettled(); resolve(); }
          else if (m.type === 'spawn-basins') first.preparedBasins = m.bytes;
          // R-LATE-1213: the spawn chunks planned in the world Worker (each terrain Worker's share, pool order)
          else if (m.type === 'spawn-plan') {
            m.parts.forEach((keys, i) => { const slot = st.pool[i]; if (slot?.boot) slot.boot.keys = keys; });
            mark('spawn_plan');
          }
          else if (m.type === 'boot') st.workerBoot = m.ms;   // R-LATE-1213 startup split
          else if (m.type === 'hydro') {
            first.hydro = m.bytes;
            first.basins = m.basins;
            st.hydroBuildMs = m.ms;
            hydroSettled();
          }
          else if (m.type === 'config') checkWorkerConfig(m);
          else if (m.type === 'error') failed(m.error);
        };
        worker.onerror = (e) => { e.preventDefault(); failed(e.message || 'the world Worker did not load'); };
        worker.onmessageerror = () => failed('world Worker message error');
      });
      worldStart = { worker, ready, first, hydroReady };
    } catch (e) {
      worker?.terminate();
      log('world worker init: ' + String(e).slice(0, 120));
    }
  }
  // Workers: each builds planet chunks / ground layers from the module compiled above
  let dispatchPlanetJobs;
  let terrainAttached = false;
  const groundAgain = [];   // [index, size]: pictures of the ground a lost thread had in hand
  let replaced = 0;
  const dropTerrainWorker = (slot) => {
    if (slot.dead) return;
    slot.dead = true;
    if (slot.ground) { groundAgain.push(slot.ground); slot.ground = false; }
    slot.scatter = false;
    if (terrainAttached && slot.boot) st.app.release_spawn_chunks(slot.boot.keys.subarray(slot.boot.next));
    if (st.app) {
      finishChunkJob(st.app, slot);
      finishDigJob(st.app, slot);
    }
  };
  const streamBeforeFirstFrame = () => {
    if (!terrainAttached || st.frames || st.dead || !st.app.is_planet()) return;
    dispatchPlanetJobs ??= planetJobs(st.app, st.pool, st.ring);
    dispatchPlanetJobs(st.pool.filter(s => s.initialized && !s.busy && !s.dead), false);
  };
  const nW = bareMode ? 0 : terrainWorkerCount(navigator.hardwareConcurrency || 2, touch, !!worldStart, o.workers ?? 4);
  const makeTerrainWorker = (i) => {
      const w = new Worker(HERE('d37-terrain-worker.js'), { type: 'module' });
      const slot = { w, ready: false, busy: false, dead: false, ground: false };
      const slotIx = i;
      w.onmessage = (ev) => {
        const m = ev.data;
        if (slot.dead) return;
        slot.heard = true;
        // R-LATE-1213 tail: what each terrain Worker answered and when (ms since start(), the job's own ms, bootstrap /
        // from disk, the drainage it got) — startprof-e2e reads st.poolLog to find where 'loaded' waits after frame 1
        if (st.poolLog && st.poolLog.length < 1500 && m.type !== 'cancel') st.poolLog.push([Math.round(performance.now() - st.t0), slotIx, m.type, Math.round(m.ms || 0), m.bootstrap ? 1 : 0, m.fromDisk ? 1 : 0, m.type === 'ready' ? (m.hydro ? 1 : 0) : -1, m.type === 'ready' ? Math.round(m.hydroWaitMs || 0) : -1]);
        try {
          if (m.type === 'ready') slot.ready = true;
          else if (m.type === 'chunk' && m.bootstrap) {
            slot.boot.next += 2;
            if (terrainAttached) st.app.push_chunk(new Uint8Array(m.bytes), m.ms);
            else slot.boot.results.push(m);
          } else if (m.type === 'bootstrap-done') {
            slot.busy = false;
          } else if (m.type === 'error') {
            const preparing = slot.boot && slot.boot.next < slot.boot.keys.length;
            dropTerrainWorker(slot);
            if (!preparing) emit({ t: 'error', code: 'worker', msg: String(m.error).slice(0, 200) });
          } else if (!terrainAttached) return;
          else if (m.type === 'done') { slot.busy = false; st.app.push_result(m.cx, m.cz, m.lo, m.hi, new Uint8Array(m.bytes), m.ms); }
          else if (m.type === 'chunk' || m.type === 'chunk-cancelled') finishChunkJob(st.app, slot, m);
          else if (m.type === 'dig') { finishDigJob(st.app, slot, m); if (m.error) console.warn('d37 cave worker', m.error); }
          else if (m.type === 'ground') { slot.busy = false; slot.ground = false; st.layersGot = (st.layersGot || 0) + 1; st.app.push_ground(new Uint8Array(m.bytes)); }
          // fly-hitch: a scatter LOD tile built off the page's thread (an error is looks only: logged, not fatal)
          else if (m.type === 'scatter') { slot.busy = false; slot.scatter = false; if (m.error) console.warn('d37 scatter worker', m.error); else st.app.push_scatter(new Uint8Array(m.bytes)); }
          if (m.type === 'ready' || m.type === 'chunk' || m.type === 'bootstrap-done') streamBeforeFirstFrame();
        } catch (e) { fail('worker-result', e); }
      };
      w.onerror = () => dropTerrainWorker(slot);
      return slot;
  };
  for (let i = 0; i < nW && typeof Worker !== 'undefined'; i++) {
    try { st.pool.push(makeTerrainWorker(i)); } catch (e) { /* no Worker: built on this thread */ }
  }
  // (four times a second, once the world is attached: `hangs`)
  const watchPool = (gap) => {
    if (!terrainAttached) return;
    st.pool.forEach((s, i) => {
      if (!s.initialized || !hangs(s, gap, st.pool.some((x) => x !== s && x.ready && !x.dead))) return;
      log('helper thread ' + i + (s.ready ? ' gave no word at work' : ' never got ready') + ' for ' + Math.round(s.quiet / 1000) + ' s: replaced');
      dropTerrainWorker(s);
      try { s.w.terminate(); } catch (e) { /* gone */ }
      if (++replaced > 8) return;   // (it does not help: the others do the work)
      try { const n = makeTerrainWorker(i); initTerrainWorker(n, st.app.is_planet()); st.pool[i] = n; } catch (e) { log('helper thread: ' + String(e).slice(0, 120)); }
    });
  };
  mark('terrain_workers');
  const hydroPorts = worldStart && typeof wasmApi.build_spawn_hydro === 'function' ? terrainHydroPorts(st.pool) : undefined;
  // R-LATE-1213 startup: a fresh world's spawn chunks are planned in the world Worker with the drainage it builds
  // (PLAN_IN_WORLD; rollback: false = planned here on the page's thread, which built the drainage a second time)
  const PLAN_IN_WORLD = true;
  const planInWorld = PLAN_IN_WORLD && !!hydroPorts && !o.save?.length && st.pool.length > 0
    && typeof wasmApi.plan_spawn_chunks_hydro === 'function';
  if (worldStart) {
    try {
      worldStart.worker.postMessage({
        type: 'init', scene: sceneText, save: o.save && o.save.length ? o.save : null, module, touch,
        config: st.cfgJson, pauseAfterFirstFrame: true, hydroPorts,
        planSpawn: planInWorld ? Math.min(96, st.pool.length * 24) : 0,
        sceneHydro: hydroPorts && st.sceneHydro ? new Uint8Array(st.sceneHydro) : undefined,
      }, hydroPorts && st.sceneHydro ? [...hydroPorts, st.sceneHydro] : (hydroPorts || []));
      st.sceneHydro = null;
    } catch (e) {
      worldStart.worker.terminate();
      worldStart = null;
      for (const slot of st.pool) { slot.hydroPort?.close(); slot.hydroPort = undefined; }
      log('world worker init: ' + String(e).slice(0, 120));
    }
  }
  const initTerrainWorker = (slot, planet, bootstrap, bootFromWorld) => {
    const hydroPort = slot.hydroPort;
    slot.w.postMessage({ type: 'init', scene: sceneText, planet, module, bootstrap, hydroPort, bootFromWorld }, hydroPort ? [hydroPort] : []);
    slot.hydroPort = undefined;
    slot.initialized = true;
  };
  if (worldStart && planInWorld) {
    // the keys arrive with the world Worker's 'spawn-plan' (before its 'hydro', which initTerrain waits for)
    for (const slot of st.pool) {
      initTerrainWorker(slot, true, undefined, true);
      slot.boot = { keys: new Uint32Array(0), next: 0, results: [] };
      slot.busy = true;
    }
  } else if (worldStart && !o.save?.length && st.pool.length && typeof wasmApi.plan_spawn_chunks === 'function') {
    try {
      // Each worker can keep building while the main thread is in GPU setup.
      const jobs = wasmApi.plan_spawn_chunks(sceneText, Math.min(96, st.pool.length * 24));
      const partitions = st.pool.map(() => []);
      for (let at = 0; at < jobs.length; at += 2) {
        partitions[(at / 2) % partitions.length].push(jobs[at], jobs[at + 1]);
      }
      for (let i = 0; i < st.pool.length; i++) {
        const keys = Uint32Array.from(partitions[i]);
        if (!keys.length) break;
        const slot = st.pool[i];
        initTerrainWorker(slot, true, keys);
        slot.boot = { keys, next: 0, results: [] };
        slot.busy = true;
      }
    } catch (e) { log('terrain bootstrap: ' + String(e).slice(0, 120)); }
    mark('spawn_plan');
  }
  const initTerrain = () => {
    const planet = st.app.is_planet();
    for (const s of st.pool) {
      if (!s.initialized && !s.dead) initTerrainWorker(s, planet);
      if (!s.boot) continue;
      const { keys, next, results } = s.boot;
      st.app.reserve_spawn_chunks(keys.subarray(next - 2 * results.length, s.dead ? next : keys.length));
      for (const m of results) st.app.push_chunk(new Uint8Array(m.bytes), m.ms);
      results.length = 0;
    }
    terrainAttached = true;
    streamBeforeFirstFrame();
  };
  progress('gpu', 0, 1);
  // c-settings ST-05b: the render scale (gfx.render_scale, battery mode, the dynamic resolution) shrinks the canvas'
  // backing size; the page's CSS size stays (the browser scales the picture up)
  // R-LATE-1212-03 (the site's FPS counter and «что не так», js/features/perf.js): per drawn frame the rAF interval and the page's
  // own work (JS + wasm: frame building, submits, the world's messages) in ms — a ring of the last 1024 frames. Nothing is sent from here.
  const pr = { iv: new Float32Array(1024), host: new Float32Array(1024), n: 0, last: 0 };
  // R-LATE-1222-03: the record of this play (speed-log.js): kept in this browser every 30 s and when the page goes away
  const speed = new SpeedLog(), speedId = Date.now().toString(36);
  let speedAt = 0;
  const keepSpeed = () => {
    if (st.dead && !speed.frames) return;
    let all = [];   // «t=12.4s frame 3301 87.2 ms (p50 6.1) cause: … | top: …», one line per freeze
    let total = 0;  // the log keeps the last freezes; its first line counts them all
    try { const text = String(st.app && st.app.hitch_log ? st.app.hitch_log() : ''); total = +(/^freezes (\d+)/.exec(text) || [])[1] || 0; all = text.split('\n').map((l) => /frame \d+ ([\d.]+) ms .*?cause: ([^|]*)/.exec(l)).filter(Boolean).map((m) => ({ ms: +m[1], cause: m[2].trim().slice(0, 120) })); } catch (e) { /* an older engine */ }
    const worst = all.slice().sort((x, y) => y.ms - x.ms).slice(0, 5);
    speed.keep(speedId, { build: { exe: PAGE_BUILD, commit: PAGE_BUILD, profile: 'timing' }, scene: sceneName, backend: String(st.backend || ''), size: [canvas.width, canvas.height],
      scale: Math.round(renderScale() * 100) / 100, quality: String(o.quality || ''), capped: true, load_s: st.marks && st.marks.loaded ? Math.round(st.marks.loaded / 100) / 10 : 0, freezes: total, worst });
  };
  window.__d37speed = () => speedSaved();
  const hs = { gen: -1, v: {}, dyn: { k: 1, slow: 0, room: 0, wait: 2 }, fpsT: 0, gate: { due: 0, prev: 0, dt: 0, last: 0 }, measure: null, auto: null, low: false };
  const phone = PHONE();   // a PC with a touch screen is a PC: its picture is a PC's
  const renderScale = () => {
    let k = (hs.v['gfx.render_scale'] || 100) / 100;
    if (hs.v['gfx.battery']) k = Math.min(k, 0.75);
    if (hs.v['gfx.dynamic_res']) k = Math.min(k, Math.max(DYN_FLOOR, k * hs.dyn.k));   // by itself never under the floor
    return Math.max(0.25, Math.min(1, k));
  };
  // cell-speed: the canvas' CSS size is read again only when the browser says it changed — reading it every frame makes the
  // browser lay the whole page out inside our frame. `fresh` = read it now (a new scale, a page that moved the canvas).
  let box = null;
  const boxEye = typeof ResizeObserver === 'function' ? new ResizeObserver((es) => { box = null; const d = es[es.length - 1].devicePixelContentBoxSize?.[0]; dev = d ? [d.inlineSize, d.blockSize] : null; }) : null;
  // 28.12: the canvas in the screen's OWN points. With Windows' 125 % or a zoomed page the size in CSS points is no whole number of them: a canvas
  // of 1 point more or less is stretched by the browser, and the whole picture is soft. (Safari does not tell: counted as before)
  let dev = null;
  try { boxEye?.observe(canvas, { box: 'device-pixel-content-box' }); } catch (e) { boxEye?.observe(canvas); }
  const fit = (fresh) => {
    if (fresh || !box || !boxEye) box = [canvas.clientWidth, canvas.clientHeight];
    const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2) * renderScale();
    let w = Math.max(1, Math.round(box[0] * dpr)), h = Math.max(1, Math.round(box[1] * dpr));
    if (dev && dev[0] > 0 && dev[1] > 0 && Math.abs(dev[0] - w) <= 2 && Math.abs(dev[1] - h) <= 2) [w, h] = dev;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; return true; }
    return false;
  };
  fit();
  const gpuDevices = [];
  const collecting = gpuFree(o) && collectDevices(gpuDevices);
  let app;
  mark('gpu_start');
  try {
    app = await D37Web.create(canvas, !!o.gl);
  } catch (e) {
    worldStart?.worker.terminate();
    for (const slot of st.pool) slot.w.terminate();
    throw e;
  } finally {
    if (collecting) devCollect = null;
  }
  mark('gpu_created');
  st.gpuDevices = gpuDevices;
  st.app = app;
  try { app.audio_veil?.(true); } catch (e) { /* an older build */ }   // 25.12: nothing is heard behind the loading screen (openWhenStands lifts it)
  if (st.pool.length && app.push_chunk && app.chunk_selected) st.ring = nearRing(app);
  st.backend = app.backend();
  // train-1212 (R-LATE-1213-07): a WebGPU PC never sits on WebGL2 silently — the engine retried WebGPU; when it still fell
  // back (not asked for), the reason goes to the site's error log (no notice on the player's screen: minimal HUD)
  st.backendNote = typeof app.backend_note === 'function' ? app.backend_note() : '';
  if (st.backendNote && !o.gl) { log(st.backendNote); emit({ t: 'error', code: 'webgl2-fallback', msg: st.backendNote + ' · ' + st.backend }); }
  if (typeof app.set_gpu_culling === 'function'
    && (o.gpuCulling ?? (new URLSearchParams(location.search).get('gpu_cull') === '1'))) {
    st.gpuCullingEnabled = await app.set_gpu_culling(true);
  }
  // c-settings ST-04: the player's settings of this device (localStorage «d37.settings»), the device class and the
  // tier the site chose today («Авто» keeps it); ?q= stays a developer's override over everything
  const SKEY = 'd37.settings';
  const hasSettings = typeof wasmApi.settings_load === 'function' && typeof app.settings_device === 'function';
  if (hasSettings) {
    let saved = '';
    try { saved = freeOnce(localStorage, SKEY, phone, (t) => { st.freed = t; log('settings: set free once: ' + t.join(', ')); }); } catch (e) { /* storage off: the defaults */ }
    try { const w = JSON.parse(wasmApi.settings_load(saved)); if (w.length) log('settings: ' + w.slice(0, 3).join('; ')); } catch (e) { log('settings: ' + String(e).slice(0, 120)); }
    // «Авто»: a tier this game's own measure chose on an earlier start; the setting stays «Авто» (see autoStart)
    if (!o.quality) try {
      const all = JSON.parse(localStorage.getItem(SKEY + '.auto') || '{}'), was = autoStart(all[PAGE_BUILD || 'dev']);
      hs.auto = was.rec; hs.low = was.low; hs.max = !!was.max && !touch;
      if (was.rec) { all[PAGE_BUILD || 'dev'] = was.rec; localStorage.setItem(SKEY + '.auto', JSON.stringify(all)); }
    } catch (e) { /* storage off */ }
    try { app.settings_device(touch, o.quality || (hs.low ? 'low' : hs.max ? 'max' : 'mid')); } catch (e) { /* an older engine */ }
    try {
      const dt = document.documentElement.dataset.theme;
      wasmApi.settings_theme_hint(dt ? dt === 'light' : typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches);
    } catch (e) { /* no theme hint */ }
  }
  let qUrl = '';
  try { qUrl = new URLSearchParams(location.search).get('q') || ''; } catch (e) { /* no address */ }
  if (qUrl) { try { app.set_quality(qUrl); } catch (e) { /* keeps the settings' tier */ } }
  else if (o.quality && !hasSettings) { try { app.set_quality(o.quality); } catch (e) { /* keeps mid */ } }
  // ep38 A2 (R-LATE-1122-05, the site's game drew leaf cards and tufts as flat pale squares): the things' CC0 material
  // images, as the standalone page loads them — this page never did, so every card kept the 1 x 1 stand-in (no
  // cut-out). Rollback: OBJ_TEXTURES = false.
  if (OBJ_TEXTURES && !bareMode && typeof app.object_texture_classes === 'function') {
    st.objTex = { want: 0, got: 0, failed: [] };
    app.object_texture_classes().forEach((c, i) => ['albedo', 'surface'].forEach((k, kind) => {
      st.objTex.want++;
      fetch(HERE('materials/cc0/obj_' + c + '_' + k + '.png'))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))))
        .then((b) => { if (st.app !== app) return; app.push_object_texture(i, kind, new Uint8Array(b)); st.objTex.got++; })
        .catch((e) => { st.objTex.failed.push(c + '_' + k); log('object material ' + c + '_' + k + ': ' + String(e && e.message || e).slice(0, 80)); });
    }));
  }
  if (TREES_IN_WORKER && !bareMode && typeof app.set_baked_trees === 'function' && typeof Worker !== 'undefined') {
    st.treesWait = true;
    bakeTrees(module, touch ? 256 : 512, () => st.app === app && !st.dead).then((b) => {
      st.treesWait = false;
      if (st.app !== app || st.dead) return;
      st.treesBakeMs = b ? Math.round(b.ms || 0) : -1;
      if (b && !app.set_baked_trees(b.bytes)) log('trees: the pictures were refused');
      if (!b) log('trees: no pictures came, the near trees stay undrawn');
    }).catch((e) => log('trees: ' + String(e && e.message || e).slice(0, 120)));
  }
  progress('gpu', 1, 1);
  mark('gpu_done');
  // the graphics programs are compiled while the world is being made, not after its first frame (a refused one is told by the frame)
  if (AHEAD && typeof app.compile_ahead === 'function') {
    const iv = setInterval(() => {
      if (st.app !== app || st.dead || st.frames) { clearInterval(iv); return; }
      try { app.compile_ahead(); } catch (e) { clearInterval(iv); }
    }, 30);
  }
  if (cars && typeof wasmApi.car_meshes === 'function') {
    // (whoever is late comes into the running match)
    const all = cars.then((l) => Promise.all(l.map(([id, b]) => b.then((b) => giveCar(id, b)))));
    await Promise.race([all, new Promise((resolve) => setTimeout(resolve, 9000))]);
    mark('cars');
  }
  await takeChars();   // freeze-fix: before the scene load (load_scene_remote / load_scene) takes them
  mark('chars');
  // a world made on this very thread holds it for 10 to 16 s, and nothing more can be handed to the graphics card meanwhile: so the programs go
  // first (the card's own process compiles them beside the world), AHEAD_MS at most
  if (AHEAD && !worldStart && typeof app.compile_ahead === 'function') {
    for (const t = performance.now(); performance.now() - t < AHEAD_MS && st.app === app && !st.dead;) {
      let n = 0;
      try { app.compile_ahead(); const s = JSON.parse(app.start_stats()); n = s.all - s.ready - s.failed.length; } catch (e) { break; }
      if (!n) break;
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
    mark('ahead');
  }

  // a save made earlier: the world starts where it was made (refused saves are reported, the world starts fresh)
  if (o.save && o.save.length) {
    try { emit({ t: 'resumed', summary: JSON.parse(app.load_save(o.save)) }); } catch (e) {
      // a refused MOVED save stops the game (critic 13.12): a fresh world would be saved over the old home save
      if (st.migrated) { fail('home-move', e); throw new Error('home-move: ' + String(e).slice(0, 200)); }
      emit({ t: 'error', code: 'save', msg: String(e).slice(0, 200) });
    }
  }
  // The renderer and the world use the same scene, save and rule layers.
  let ww = null;
  if (worldStart) {
    const { worker: w, ready, first, hydroReady } = worldStart;
    let stopWait = () => {};
    try {
      const deadline = new Promise((resolve) => {
        stopWait = aliveTimer(WORLD_FIRST_MS, () => { first.error = 'no first world frame in ' + WORLD_FIRST_MS / 1000 + ' s'; resolve(); });
      });
      await Promise.race([hydroReady, deadline]);
      mark('hydro');
      if (first.error) throw new Error(first.error);
      app.load_scene_remote(sceneText, st.pool.some(s => !s.dead),
        first.hydro ? new Uint8Array(first.hydro) : undefined,
        first.basins ? new Uint8Array(first.basins) : undefined);
      first.hydro = first.basins = null;
      mark('scene_remote');
      initTerrain();
      await Promise.race([ready, deadline]);
      mark('keyframe');
      if (first.error) throw new Error(first.error);
      if (first.preparedBasins) {
        try { app.install_boot_basins(new Uint8Array(first.preparedBasins)); }
        catch (e) { log('spawn basins: ' + String(e).slice(0, 120)); }
        first.preparedBasins = null;
      }
      app.warm_spawn_water?.();
      seenWorld();
      app.world_in(new Uint8Array(first.bytes));
      mark('world_in');
      w.onmessage = (ev) => {
        const m = ev.data;
        if (!st.app || st.dead) return;
        if (m.type === 'frame') { seenWorld(); st.app.world_in(new Uint8Array(m.bytes)); }
        else if (m.type === 'alive') seenWorld(st.busy);
        else if (m.type === 'busy') { seenWorld(m.what); log('the world: ' + m.what); }
        else if (m.type === 'hitch') st.app.world_hitch?.(m.data);
        else if (m.type === 'pace') { st.paceStats = m.stats; st.treeStats = m.trees; }   // ep14-perf: the world Worker's pacing line (F3 / tests)
        else if (m.type === 'config') checkWorkerConfig(m);
        else if (m.type === 'error') fail('world-worker', m.error);
      };
      w.onerror = (e) => fail('world-worker', e.message || 'world Worker error');
      w.onmessageerror = () => fail('world-worker', 'world Worker message error');
      // hotfix ep14: a hidden tab draws nothing: the Worker stops sending frames (the world keeps ticking); shown
      // again, the page and the Worker start again from a keyframe
      on(document, 'visibilitychange', () => {
        if (st.dead || !st.app) return;
        const hidden = document.visibilityState === 'hidden';
        try { w.postMessage({ type: 'quiet', on: hidden }); if (!hidden && typeof st.app.world_resync === 'function') st.app.world_resync(); } catch (e) { /* gone */ }
        if (!hidden) seenWorld();
      });
      ww = w;
    } catch (e) {
      // the page's thread runs the world (the save is handed in again: load_scene_remote took it)
      console.warn('d37 host: world Worker off —', String(e && e.message || e).slice(0, 200));
      w.terminate();
      for (const slot of st.pool) slot.w.postMessage({ type: 'hydro-cancel' });
      if (o.save && o.save.length) { try { app.load_save(o.save); } catch (er) { /* refused before: reported then */ } }
    } finally {
      stopWait();
    }
  }
  st.worldWorker = ww;
  st.world = ww ? 'worker' : 'main';
  log('world: ' + st.world + ' · backend ' + st.backend);
  st.people = characterHand(module, app);
  if (!ww) {
    app.load_scene(sceneText, st.pool.some(s => !s.dead));
    // trees-now: this world lives on the page's thread (together with others, the Studio, few cores): its trees are made in Workers too
    if (!bareMode) { st.trees = treeHands(module, touch); st.trees.serve(app); st.treeStats = st.trees.stats; }
    mark('scene_main');
    initTerrain();
  }
  // split-speed (26.12): the items' pictures, when they come (ICONS_LATER). None came: made here, as before.
  if (iconsLater && iconsBaked) iconsBaked.then((ic) => {
    if (st.app !== app || st.dead) return;
    const t = performance.now();
    if (ic) { try { st.iconsBaked = !!wasmApi.set_baked_icons(ic.bytes); st.iconsBakeMs = Math.round(ic.ms || 0); } catch (e) { log('icons: ' + String(e).slice(0, 120)); } }
    wasmApi.icons_later(false);
    app.renew_icons();
    log('icons: ' + (st.iconsBaked ? 'came after the world (' + st.iconsBakeMs + ' ms in a Worker)' : 'made on the page') + ', ' + Math.round(performance.now() - t) + ' ms here');
  }).catch((e) => log('icons: ' + String(e && e.message || e).slice(0, 120)));
  const planet = app.is_planet();
  // EP7 the game layer (a scene with a `game` block): the HUD is drawn and hit tested by the engine; this glue only
  // forwards keys / pointers (the same rules as the engine's page d37-page.js). Its save rides in save() (GAME section).
  const game = app.game_on();
  const creative = o.scene === 'creative';   // ep11 publish: the orbit button in the creative world (see the touch buttons)
  // c-studio: a «Студия 3D» world (scene 'studio'): the studio page owns the HUD and the hints — no wardrobe button (its key is
  // the one of every mode, while he plays: `live`), no crouch disc, no start hint over its world; the stick and the jump stay (the old studio has them too)
  const s3d = isStudioScene(o.scene);
  st.game = game;
  if (game) app.game_set_touch(touch);
  // proto-ui: the engine's HUD in the page's theme and language (o.theme: 'light' | 'dark', o.lang: 'ru' | 'en';
  // the site passes its settings.theme / language; none given = dark, Russian, as before)
  const hudSet = (k, v) => { try { if (game && v && app.game_hud_set) app.game_hud_set(k, String(v)); } catch (e) { /* an older engine */ } };
  hudSet('theme', o.theme); hudSet('lang', o.lang);
  // R-LATE-1213 (owner rule: minimal HUD): the systems' status lines only for a developer (o.dev or ?dev=1)
  let devUrl = ''; try { devUrl = new URLSearchParams(location.search).get('dev') || ''; } catch (e) { /* no address */ }
  hudSet('dev', o.dev || devUrl === '1' ? '1' : '');
  // the engine's own phone controls replace this page's discs (an older engine without them keeps the page's)
  const engineTouch = ENGINE_TOUCH && game && typeof app.game_hud_ask === 'function';
  const mouse = { act: false, use: false };
  const toCanvas = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / Math.max(1, r.width), (e.clientY - r.top) * canvas.height / Math.max(1, r.height)]; };
  const menuOpen = () => { try { return game && st.app.game_menu_open(); } catch (e) { return false; } };
  // cell2 phone: the cell stage (the engine says "cell"): every pointer is the game's (swim to the finger / the held
  // mouse, double tap = dash), no pointer lock, the page's own buttons hidden; the safe-area insets go to the engine
  let cellMode = false;
  const safeProbe = add(el('div', 'd37h-safe'));
  // the page's own round buttons in the top right corner (⏸, 👥): how far down they reach, in pixels of the frame. The engine
  // puts its small map under them. Whatever button stands there is found by itself, whoever drew it.
  let corner = -1;
  function cornerSync() {
    try { root.classList.toggle('d37h-flat', !!(game && st.app.game_flat && st.app.game_flat())); } catch (e) { /* an older engine */ }   // seen from above: the page's hints go to the side
    if (!st.app.game_hud_set) return;
    const r = canvas.getBoundingClientRect(), k = canvas.height / Math.max(1, r.height);
    let low = 0;
    for (const dy of [14, 26, 40]) {
      const b = document.elementFromPoint(r.right - 25, r.top + dy)?.closest?.('button');
      if (b && !canvas.contains(b)) low = Math.max(low, Math.min(b.getBoundingClientRect().bottom - r.top, 90));
    }
    low = Math.round(low * k);
    if (low !== corner) { corner = low; try { st.app.game_hud_set('corner', String(low)); } catch (e) { /* numbers only */ } }
  }
  function cellSync() {
    let m = '';
    try { m = st.app.game_mode ? st.app.game_mode() : ''; } catch (e) { /* an older engine */ }
    const on = m === 'cell';
    if (on !== cellMode) {
      cellMode = on;
      root.classList.toggle('d37h-cell', on);
      if (on && document.pointerLockElement === canvas) { try { document.exitPointerLock(); } catch (e) { /* not locked */ } }
    }
    if (!on || !st.app.game_set_safe) return;
    try {
      const cs = getComputedStyle(safeProbe), r = canvas.getBoundingClientRect(), k = canvas.width / Math.max(1, r.width);
      const px = (v) => (parseFloat(v) || 0) * k;
      st.app.game_set_safe(px(cs.paddingLeft), px(cs.paddingTop), px(cs.paddingRight), px(cs.paddingBottom));
      let joy = false;
      try { joy = localStorage.getItem('d37_cell_joystick') === '1'; } catch (e) { /* storage off */ }
      st.app.game_set_joystick(joy);
    } catch (e) { /* numbers only */ }
  }
  const paused = () => { try { return game && st.app.game_paused(); } catch (e) { return false; } };
  // W9 keys: our own release of the pointer lock (a menu, the wardrobe) is not the player's Esc
  let selfRelease = false, hadLock = false, pauseAt = -1e9;
  const unlock = () => { if (document.pointerLockElement === canvas) { selfRelease = true; relock = true; try { document.exitPointerLock(); } catch (e) { /* gone */ } } };
  // R-LATE-1224-14: a mode's own window (the shop) took the mouse, by a key or by itself: when it shuts, the mouse goes back
  // to the look. The planet's ring keeps its way (a click takes the mouse again).
  let relock = false, tabKind = null;
  const tabOf = () => { try { return st.app.game_tab(); } catch (e) { return 'ring'; /* an older engine: the ring everywhere */ } };
  const lockBack = () => {
    if (!relock || touch || cellMode || wardrobeShown || adminUi.open || menuOpen() || document.pointerLockElement === canvas || !canvas.requestPointerLock) return;
    relock = false;
    if (tabOf().includes('ring')) return;
    try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* a click takes it */ }
  };
  // R-LATE-1224-14: B is the shop where the mode sells now (the engine says so), else the wardrobe; a key and a pad alike
  const shopOrWardrobe = () => { if (!shopKey(true) && st.dress !== false) send({ t: 'wardrobe', on: !wardrobeShown }); };
  const carBack = () => { try { return st.app.game_car_back(); } catch (e) { return false; /* an older engine */ } };
  const keysHint = () => { try { const t = st.app.game_keys_hint(); return t ? ' · ' + t : ''; } catch (e) { return ''; /* an older engine */ } };   // the mode's own actions
  const shopKey = (page) => { try { if (!game || !st.app.game_key('KeyB')) return false; if (page) { if (menuOpen()) unlock(); else lockBack(); } return true; } catch (e) { return false; } };
  let staff = false, menuAgain = null;   // (the site's word about who plays; anybody can forge it in his own browser, so no rule of a match leans on it)
  const send = (m) => {
    if (m && m.t === 'session') { staff = m.staff === true; menuAgain?.(); }
    if (!st.app) return false;
    try { st.app.host_in(JSON.stringify(Object.assign({ v: BRIDGE }, m))); return true; } catch (e) { emit({ t: 'error', code: 'host_in', msg: String(e).slice(0, 200) }); return false; }
  };
  if (o.session) send(Object.assign({ t: 'session' }, o.session));
  if (o.look && (o.look.text || o.look.body)) send({ t: 'look', body: o.look.body || '', text: o.look.text || '' });
  if (o.wardrobe || studio) send({ t: 'wardrobe', on: true });

  // ── input: the held keys -> one action state (the same as the engine's test page d37-page.js) ──
  // interact (E) = the second button byte's first bit (d37_mover::BTN2_INTERACT), sent as bit 8 of set_move
  const BTN = { run: 1, jump: 2, crouch: 4, fly: 8, orbit: 16, act: 32, use: 64, guard: 128, interact: 256, throw: 512 };
  // R-LATE-1223-27: flight is the creative world's (the phone's button always was); in the survival world F did it too on a PC.
  // On this PC's own test address it stays, to look at the land from above.
  const mayFly = !game || creative || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  let fly = false, third = true, body = (o.look && o.look.body) || 'girl', touchJump = false, touchCrouch = false, orbitHeld = false, touchGuard = false, guardOn = false;
  // c-settings IN-02c: the gamepad (the Gamepad API, polled each frame): the left stick, the buttons as actions
  const pad = { sx: 0, sy: 0, held: new Map(), present: false };
  const stick = { id: -1, x0: 0, y0: 0, sx: 0, sy: 0 }, look = { id: -1, x: 0, y: 0 };
  let drawStick = () => {};   // a touch screen draws it (below)
  const NEXT_BODY = { girl: 'boy', boy: 'mannequin', mannequin: 'girl' };
  const keys = st.keys;
  function publish() {
    if (!st.app) return;
    if (!st.inputOn || studio || paused()) { st.app.set_move(0, 0, 0); return; }
    const k = (c) => keys.has(c);
    let fw = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
    let sx = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
    let b = 0;
    if (stick.id !== -1) { sx += stick.sx; fw += stick.sy; if (Math.hypot(stick.sx, stick.sy) > 0.9) b |= BTN.run; }
    // c-settings IN-02c: the pad's left stick walks like the touch stick
    if (pad.sx || pad.sy) { sx += pad.sx; fw += pad.sy; if (Math.hypot(pad.sx, pad.sy) > 0.9) b |= BTN.run; }
    sx = Math.max(-1, Math.min(1, sx)); fw = Math.max(-1, Math.min(1, fw));
    if (touchJump || k('Space')) b |= BTN.jump;
    if (k('ShiftLeft') || k('ShiftRight')) b |= BTN.run;
    if (touchCrouch || k('ControlLeft') || k('ControlRight') || k('KeyC')) b |= BTN.crouch;
    if (fly) b |= BTN.fly;
    if (planet && (!game || creative) && (orbitHeld || k('KeyO'))) b |= BTN.orbit;
    if (game && (mouse.act || k('Mouse0'))) b |= BTN.act; // (the act action's canonical code is Mouse0 since E became interact)
    if (game && k('KeyE')) b |= BTN.interact;
    // At a wheel nothing is thrown: the held R (bring the car back) goes the way of aiming a throw. The engine says when.
    if (game && k('KeyR') && carBack()) b |= 1024;
    if (game && k('KeyG')) b |= BTN.throw; // R-LATE-1217-06 c: G tap = drop, hold = aim, release = throw
    if (game && (mouse.use || k('Mouse2'))) b |= BTN.use;
    // combat v1: the one guard button (Q / the phone's shield): hold = block, tap = dodge
    // c-settings: «Защита: нажать, не держать» (ctl.guard_toggle) — Q / the shield toggle the same guard bit
    if (game && (hs.v['ctl.guard_toggle'] ? guardOn : (touchGuard || k('KeyQ')))) b |= BTN.guard;
    st.app.set_move(sx, fw, b);
  }
  const run = (cmd) => { try { const r = st.app.admin(cmd); const m = /^character (\w+)$/.exec(cmd); if (m) body = m[1]; return r; } catch (e) { return 'отказ: ' + e; } };
  // typing in the page (chat, search) is never game input
  const typing = () => { const a = document.activeElement; return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable); };
  const live = () => !st.paused && !st.dead && st.inputOn && !typing();
  // W9 keys: Esc and F1–F11 are the game's while it is live (F12 stays the browser's: developer tools)
  const GAME_FKEY = /^(Escape|F[1-9]|F1[01])$/;
  // ── fullscreen with the keyboard lock (F11, the pause menu, the page's own fullscreen button) ──
  const fsEl = o.fullscreenEl || root;
  const kb = typeof navigator !== 'undefined' && navigator.keyboard && navigator.keyboard.lock ? navigator.keyboard : null;
  const LOCK_KEYS = ['Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11'];
  function toggleFull() {
    const d = document;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) { const x = d.exitFullscreen || d.webkitExitFullscreen; if (x) { const p = x.call(d); if (p && p.catch) p.catch(() => {}); } return; }
      const f = fsEl.requestFullscreen || fsEl.webkitRequestFullscreen;
      if (f) { const p = f.call(fsEl, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { /* no fullscreen here */ }
  }
  let fsHinted = false;
  try { fsHinted = localStorage.getItem('d37_fs_hint') === '1'; } catch (e) { /* storage off */ }
  on(document, 'fullscreenchange', () => {
    const f = document.fullscreenElement;
    if (f && f.contains(canvas)) {
      if (kb) { try { const p = kb.lock(LOCK_KEYS); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed here */ } }
      if (!fsHinted) {
        fsHinted = true;
        try { localStorage.setItem('d37_fs_hint', '1'); } catch (e) { /* storage off */ }
        say(kb ? 'Esc теперь у игры (пауза). Выйти из полного экрана — удерживай Esc' : 'Выйти из полного экрана — Esc');
      }
    } else if (kb) { try { kb.unlock(); } catch (e) { /* not locked */ } }
  });
  // a short line in the hint pill (the hint pill already exists below; set later)
  let say = () => {};
  let shotWanted = false;
  st.shots = [];
  // R-LATE-1120-01: the profiler's КОПИРОВАТЬ: the «ЗАМЕР» report to the clipboard (local only, nothing is sent)
  function copyReport() {
    let text = '';
    try { text = String(st.app.prof_report()); } catch (e) { return; }
    const fallback = () => { try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } catch (e) { /* no clipboard */ } };
    try { navigator.clipboard.writeText(text).catch(fallback); } catch (e) { fallback(); }
  }
  function acts() {
    if (!game) return;
    for (let i = 0; i < 8; i++) {
      let a = '';
      try { a = st.app.game_act(); } catch (e) { return; }
      if (!a) return;
      if (a === 'camera') { third = !third; st.app.set_third_person(third); }
      else if (a === 'fullscreen') toggleFull();
      else if (a === 'shot') shotWanted = true;
      else if (a === 'copy') copyReport();
      else if (a === 'exit') { unlock(); emit({ t: 'exit' }); }
    }
  }
  // the browser took the mouse back (Esc outside fullscreen never reaches the page): the game's pause menu opens
  on(document, 'pointerlockchange', () => {
    const lockedNow = document.pointerLockElement === canvas;
    if (!lockedNow && hadLock && !selfRelease && game && live() && !menuOpen() && !wardrobeShown) {
      // 31.12 (the owner: "on Shift+Tab, not on Alt+Tab"): the mouse is let go by Alt+Tab as well, and the window is only then left. Going to
      // another window opens nothing; Esc does. Which of the two it was is known a moment later.
      pauseAt = performance.now(); keys.clear(); publish();
      setTimeout(() => {
        if (away || !document.hasFocus() || document.visibilityState === 'hidden') { pauseAt = -1e9; return; }
        if (live() && !menuOpen() && !wardrobeShown && document.pointerLockElement !== canvas) menuKey(true);
      }, 120);
    }
    if (lockedNow) selfRelease = false;
    hadLock = lockedNow;
    if (!lockedNow) selfRelease = false;
  });
  // look-fix: a turn the page means exactly (keys, the lift after a landing) skips the engine's spike filter
  const turn = (dx, dy) => { if (st.app.turn_look) st.app.turn_look(dx, dy); else st.app.add_look(dx, dy); };
  // c-settings IN-02a: every key / mouse button / pad button goes through the engine's action map (the identity with
  // the default map; '' = a key the player took away from its action: nothing; the raw code while a field of the
  // controls page waits for a key). `down` remembers what a held key was translated to (the release matches it).
  const tr = (c) => { try { return st.app && typeof st.app.input_code === 'function' ? st.app.input_code(c) : c; } catch (er) { return c; } };
  const down = new Map();
  const tab = { at: -1e9, up: true, held: false };
  // the pause menu from the keyboard: Shift+Tab opens and shuts it in every mode, as Esc does
  function menuKey(on) {
    try {
      st.app.game_pause(on); keys.clear(); publish();
      if (on) { hint.style.opacity = '0'; unlock(); }
      else if (!touch && !menuOpen() && document.pointerLockElement !== canvas && canvas.requestPointerLock) { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { /* the world is gone */ }
  }
  on(window, 'keydown', (ev) => {
    if (ev.code === 'Tab' && !tabGate(tab, 'down', performance.now(), ev.altKey || ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.ctrlKey && !ev.metaKey) {
      if (live()) { ev.preventDefault(); ev.stopPropagation(); }
      return;
    }
    if (ev.code === 'Tab' && ev.shiftKey && live() && game && !wardrobeShown && !ev.altKey && !ev.ctrlKey && !ev.metaKey) {
      ev.preventDefault(); ev.stopPropagation();
      if (!ev.repeat) menuKey(!paused());
      return;
    }
    // Alt alone opened the browser's own menu, and the next key went there
    if (live() && game && (ev.code === 'AltLeft' || ev.code === 'AltRight')) ev.preventDefault();
    // team-pzh-guns (R-LATE-1219-07): Alt + a number = that kind of ammo for the gun in hand (never the browser's tab jump)
    if (live() && game && ev.altKey && !ev.ctrlKey && !ev.metaKey && /^Digit[1-8]$/.test(ev.code)) {
      ev.preventDefault();
      if (!ev.repeat) { try { st.app.game_key('Alt' + ev.code); } catch (er) { /* an older engine: no such key */ } }
      return;
    }
    if (!live() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    // R-LATE-1212-03: F4 (Reserved in the engine) is the site's FPS counter — kept from the browser, passed on to the page
    if (ev.code === 'F4') { ev.preventDefault(); return; }
    // R-LATE-1216-02: Shift+F3 = the dev freeze line («last freeze: X ms - cause»)
    if (ev.code === 'F3' && ev.shiftKey) { ev.preventDefault(); hitchBox(); return; }
    // 28.12: F10 (Chrome and Windows open their own menu with it) and ` are the admin menu, in every mode
    if (ev.code === 'F10' || ev.code === 'Backquote') { ev.preventDefault(); ev.stopPropagation(); if (!ev.repeat) adminUi.toggle(); return; }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(ev.code)) ev.preventDefault();
    // F5 never reloads the site, F1 never opens the browser's help, F3 never its search, F11 is ours
    if (GAME_FKEY.test(ev.code)) ev.preventDefault();
    // the same Esc that released the pointer lock (and opened the pause through pointerlockchange) does not close it
    if (ev.code === 'Escape' && performance.now() - pauseAt < 400) { ev.stopPropagation(); return; }
    // Esc shuts the wardrobe before anything else, in every mode (its own stage has «Готово» and the site's way back)
    if (ev.code === 'Escape' && wardrobeShown && !studio) { ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat) closeWardrobe(); return; }
    const mapped = ev.repeat && down.has(ev.code) ? down.get(ev.code) : tr(ev.code);
    if (!mapped) { ev.stopPropagation(); return; }
    down.set(ev.code, mapped);
    const e = { code: mapped, repeat: ev.repeat, preventDefault: () => ev.preventDefault() };
    if (!e.repeat && e.code === 'KeyQ' && game && hs.v['ctl.guard_toggle'] && !paused()) guardOn = !guardOn;
    if (!e.repeat && !game) {
      // scenes without the game layer: F5 = the view, F11 = our fullscreen
      if (e.code === 'F5') { third = !third; st.app.set_third_person(third); }
      if (e.code === 'F11') toggleFull();
    }
    if (!e.repeat) {
      if (e.code === 'KeyV' && !paused()) { third = !third; st.app.set_third_person(third); }
      if (!paused()) {
        if (e.code === 'KeyF' && mayFly) fly = !fly;
        if (e.code === 'KeyG' && !game) run('character ' + (NEXT_BODY[body] || 'girl')); // in a game G drops (inv-fix)
        if (e.code === 'KeyB') shopOrWardrobe();
      }
      // the game takes digits, R, Q / I, T, Esc in a menu (a menu frees the mouse)
      if (game) {
        try {
          const was = paused();
          if (e.code !== 'KeyB' && st.app.game_key(e.code)) { if (menuOpen()) unlock(); else lockBack(); e.preventDefault(); }
          acts();
          if (paused()) hint.style.opacity = '0';   // the start hint never sits over the pause menu
          // Esc / ПРОДОЛЖИТЬ from the keyboard: the mouse goes back to the game (a key press is a user gesture)
          if (was && !menuOpen() && !touch && !wardrobeShown && document.pointerLockElement !== canvas && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (er) { /* dragging works */ } }
        } catch (er) { /* not a game key */ }
      }
    }
    if (studio && !e.repeat) { const t = { KeyA: [-180, 0], ArrowLeft: [-180, 0], KeyD: [180, 0], ArrowRight: [180, 0], KeyW: [0, -60], ArrowUp: [0, -60], KeyS: [0, 60], ArrowDown: [0, 60] }[e.code]; if (t) turn(t[0], t[1]); }
    keys.add(e.code); publish();
    // the key is the game's: the page under it (site hotkeys, Esc of its panels, a focused site button) never sees it
    ev.stopPropagation();
  }, true);
  on(window, 'keyup', (e) => { if (e.code === 'Tab') tabGate(tab, 'up'); const m = down.has(e.code) ? down.get(e.code) : e.code; down.delete(e.code); if (keys.delete(m)) publish(); if (live() && !e.ctrlKey && !e.metaKey && !e.altKey) e.stopPropagation(); }, true);
  let away = false;   // the window is not the player's now: a pad is not read either
  on(window, 'blur', () => { away = true; releaseAll(); focus(false); });
  on(window, 'focus', () => { away = false; tabGate(tab, 'focus', performance.now()); focus(true); });
  on(document, 'visibilitychange', () => { const seen = document.visibilityState !== 'hidden'; if (!seen) releaseAll(); focus(seen); });
  // c-settings ST-02: «Тихо в другой вкладке» needs to know where the focus is
  function focus(onPage) { try { st.app && st.app.audio_focus && st.app.audio_focus(onPage); } catch (e) { /* no sound */ } }
  // look-fix (owner 13.11 «резко в разные стороны тащит»): the engine drops pointer-lock spikes (camera::LookFilter);
  // a new lock drops its first event (the cursor's jump to the centre), a drag or a finger starts a fresh gesture
  const lookReset = (skip) => { try { if (st.app && st.app.look_reset) st.app.look_reset(skip); } catch (e) { /* an older engine: no filter */ } };
  on(document, 'pointerlockchange', () => { if (document.pointerLockElement === canvas) lookReset(true); });
  if (studio) on(window, 'resize', place);   // the phone turned / the window changed: the character stays above the panel
  let drag = false;
  on(canvas, 'click', () => { canvas.focus({ preventScroll: true }); if (!touch && !cellMode && !wardrobeShown && !menuOpen() && document.pointerLockElement !== canvas && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* dragging works */ } } });
  on(canvas, 'contextmenu', (e) => { if (game) e.preventDefault(); });
  let hudMouse = false;
  // the workshop of living bodies has every button, and shift, control, alt (an older engine: no such calls)
  let shopButton = 0;
  const shopOpen = () => !!(game && st.app.game_shop && st.app.game_shop());
  const shopHeld = (e) => { if (shopOpen()) st.app.game_shop_held(e.shiftKey, e.ctrlKey || e.metaKey, e.altKey); };
  on(window, 'keydown', shopHeld, true); on(window, 'keyup', shopHeld, true);
  on(canvas, 'mousedown', (e) => {
    if (touch) return;
    if (game && live()) {
      const [x, y] = toCanvas(e);
      if (shopOpen() && e.button) { e.preventDefault(); shopHeld(e); st.app.game_shop_button(x, y, 0, e.button); shopButton = e.button; return; }
      // a menu or the tray takes the click; with the pointer locked: left = the action, right = place / eat
      // (the HUD's release comes on mouseup: the inventory window drags items; the other menus act the same on it)
      if (document.pointerLockElement !== canvas && st.app.game_pointer(x, y, 0, 1)) { hudMouse = true; return; }
      if (document.pointerLockElement === canvas) { mouseBtn(e.button, true); publish(); return; }
    }
    drag = true;
    lookReset(false);
  });
  on(window, 'mouseup', (e) => { drag = false; if (game && mouseHeld.has('Mouse' + e.button)) { mouseBtn(e.button, false); publish(); return; } if (shopButton && e.button === shopButton) { shopButton = 0; const [x, y] = toCanvas(e); st.app.game_shop_button(x, y, 2, e.button); return; } if (hudMouse) { hudMouse = false; if (game) { const [x, y] = toCanvas(e); st.app.game_pointer(x, y, 2, 1); acts(); publish(); } return; } });
  // c-settings IN-02a: a mouse button as its action (Mouse0 = act, Mouse2 = use by default; a key bound to act / use
  // reaches them as KeyE / ... through the key path, a mouse button moved to another action presses that action's key)
  const mouseHeld = new Map();
  function mouseBtn(b, isDown) {
    const raw = 'Mouse' + b;
    if (!isDown && !mouseHeld.has(raw)) return;
    const c = isDown ? tr(raw) : (mouseHeld.get(raw) || '');
    if (isDown) mouseHeld.set(raw, c); else mouseHeld.delete(raw);
    if (c === 'Mouse0') mouse.act = isDown;
    else if (c === 'Mouse2') mouse.use = isDown;
    else if (c) { if (isDown) keys.add(c); else keys.delete(c); }
  }
  // 28.12: the page lost the focus or went out of sight: whatever was held is let go, for the browser tells no release that
  // happens outside. What the pad still holds stays marked as held by nothing: it acts again only after a new press.
  function releaseAll() {
    for (const raw of pad.held.keys()) pad.held.set(raw, '');
    pad.sx = 0; pad.sy = 0;
    keys.clear(); down.clear(); mouseHeld.clear(); mouse.act = false; mouse.use = false; drag = false;
    touchJump = false; touchCrouch = false; touchGuard = false; orbitHeld = false;
    stick.id = -1; stick.sx = 0; stick.sy = 0; look.id = -1; drawStick();
    if (shopButton) { try { st.app.game_shop_button(-1, -1, 2, shopButton); } catch (e) { /* an older engine */ } shopButton = 0; }
    publish();
  }
  on(canvas, 'wheel', (e) => { e.preventDefault(); st.app.zoom_by(-e.deltaY / (e.deltaMode === 1 ? 3 : 100)); }, { passive: false });
  on(window, 'mousemove', (e) => {
    if (!live()) return;
    if (menuOpen() || cellMode) { const [x, y] = toCanvas(e); st.app.game_pointer(x, y, 1, 1); return; } // ep32: in a mode the cursor steers with no button held
    if (document.pointerLockElement === canvas || drag) st.app.add_look(e.movementX, e.movementY);
  });

  // buttons over the canvas (touch first; the mouse can use them too): jump, orbit <-> ground, wardrobe
  const button = (cls, text, title) => { const b = add(el('button', 'd37h-btn ' + cls + (game ? ' d37h-game' : ''), text)); b.type = 'button'; b.title = title; b.setAttribute('aria-label', title); return b; };
  const hold = (b, set) => {
    const h = (v) => (e) => { e.preventDefault(); e.stopPropagation(); set(v); publish(); };
    b.addEventListener('pointerdown', h(true));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, h(false));
  };
  // the touch button only (desktop uses B). bWard lives here, outside the if: syncPanel toggles it and must not throw
  // when there is none (a1e2c85 scoped it inside the if and every B press on desktop died in syncPanel)
  let bWard = null;
  if (touch && !studio && !engineTouch && !s3d) {
    bWard = button('d37h-ward', '👕', 'Гардероб');
    bWard.addEventListener('click', (e) => { e.stopPropagation(); send({ t: 'wardrobe', on: !wardrobeShown }); });
  }
  // ep11 publish: the creative world has the game layer (creative rules) and still flies back up with one button
  if (planet && (!game || creative)) hold(button('d37h-orbit', '🌍', 'Орбита ↔ земля (O)'), (v) => { orbitHeld = v; });
  if (touch) {
    if (!studio && !engineTouch) hold(button('d37h-jump', '⤒', 'Прыжок'), (v) => { touchJump = v; });
    // combat v1: the guard button of the phone (hold = block, tap = dodge); the attack is the existing action button
    if (!studio && game && !creative && !engineTouch) hold(button('d37h-guard', '🛡', 'Защита: держать — блок, тап — уворот (Q)'), (v) => { if (hs.v['ctl.guard_toggle']) { if (v) guardOn = !guardOn; } else touchGuard = v; });
    // ep11-fix-body (CHECK-BODY 2): the touch prompts say «ПРИСЕСТЬ: СЛЕЗТЬ / СПРЫГНУТЬ», the roll needs crouch at the
    // landing, and the creative world flies (F on a PC): a held crouch disc and a fly toggle
    if (!studio && !engineTouch && !s3d) hold(button('d37h-crouch', '⤓', 'Присесть / слезть (C)'), (v) => { touchCrouch = v; });
    if (o.scene === 'creative') {
      const bFly = button('d37h-fly', '🕊', 'Полёт (F)');
      bFly.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fly = !fly; bFly.classList.toggle('on', fly); publish(); });
    }
    const R = 56;
    // the walking stick is seen: at rest it waits in its corner, under a finger it stands where the finger came down
    const ring = studio || s3d ? null : add(el('div', 'd37h-stick')), knob = ring && ring.appendChild(el('i'));
    drawStick = () => {
      if (!ring) return;
      const held = stick.id !== -1, r = canvas.getBoundingClientRect(), n = Math.max(1, Math.hypot(stick.sx, stick.sy));
      ring.classList.toggle('on', held);
      ring.style.left = held ? stick.x0 - r.left + 'px' : ''; ring.style.right = held ? 'auto' : ''; ring.style.bottom = held ? r.bottom - stick.y0 + 'px' : '';
      knob.style.transform = held ? `translate(${stick.sx / n * R}px,${-stick.sy / n * R}px)` : '';
    };
    const hudTouch = new Set();
    on(canvas, 'pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      if (game) { const [x, y] = toCanvas(e); if (st.app.game_pointer(x, y, 0, e.pointerId)) { hudTouch.add(e.pointerId); acts(); publish(); return; } }
      const r = canvas.getBoundingClientRect();
      const stickSide = hs.v['touch.lefty'] ? e.clientX - r.left >= r.width / 2 : e.clientX - r.left < r.width / 2;
      if (!studio && stickSide && stick.id === -1) { stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY; stick.sx = 0; stick.sy = 0; drawStick(); }
      else if (look.id === -1) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; lookReset(false); }
    });
    on(canvas, 'pointermove', (e) => {
      if (hudTouch.has(e.pointerId)) { const [x, y] = toCanvas(e); st.app.game_pointer(x, y, 1, e.pointerId); return; }
      if (e.pointerId === stick.id) { stick.sx = Math.max(-1, Math.min(1, (e.clientX - stick.x0) / R)); stick.sy = Math.max(-1, Math.min(1, (stick.y0 - e.clientY) / R)); drawStick(); publish(); }
      else if (e.pointerId === look.id) { const k = hs.v['ctl.touch_sens'] || 2.5; st.app.add_look((e.clientX - look.x) * k, (e.clientY - look.y) * k); look.x = e.clientX; look.y = e.clientY; }
    });
    const end = (e) => { if (hudTouch.has(e.pointerId)) { hudTouch.delete(e.pointerId); const [x, y] = toCanvas(e); st.app.game_pointer(x, y, 2, e.pointerId); publish(); return; } if (e.pointerId === stick.id) { stick.id = -1; stick.sx = 0; stick.sy = 0; drawStick(); publish(); } if (e.pointerId === look.id) look.id = -1; };
    on(canvas, 'pointerup', end); on(canvas, 'pointercancel', end);
  }
  const hintGame = touch ? 'Слева — идти · справа — смотреть' : 'Щелчок — управление · Tab — действия';
  const hint = add(el('div', 'd37h-hint', studio ? (touch ? 'Проведи пальцем — повернуть камеру' : 'Тяни мышью — повернуть камеру · колесо — ближе и дальше') : game
    ? hintGame
    : touch
    ? (planet ? 'Слева — идти / лететь · справа — смотреть · 🌍 — на землю и обратно · 👕 — гардероб' : 'Слева — идти · справа — смотреть')
    : 'Нажми на картинку — мышь смотрит · W A S D — идти · Пробел — прыжок · O — на землю и обратно · B — гардероб · V — вид'));
  if (game) hint.style.bottom = 'calc(30% + env(safe-area-inset-bottom))';   // above both of the game's own lines: «[ДЕРЖИ ЛКМ] ВЗЯТЬ» and over it «[ПРОБЕЛ] ЗАЛЕЗТЬ НАВЕРХ», which ends at 27 %
  if (s3d) hint.style.display = 'none';
  let sayT = 0;
  say = (t) => { hint.textContent = t; hint.style.opacity = '1'; clearTimeout(sayT); sayT = setTimeout(() => { hint.style.opacity = '0'; }, 5000); };

  // ── the wardrobe panel: drawn from app.wardrobe_json(); every choice is one engine command (character / tint) ──
  const panel = add(el('div', 'd37h-wardrobe'));
  panel.style.display = 'none';
  // F10: the engine's admin menu over this mode (alone in the room: all of it)
  const adminUi = adminMenu({
    box: add(el('div', 'd37h-admin')), app: () => st.app, run: (cmd) => run(cmd) || 'ок',
    whole: () => wholeMenu({ staff, scene: o.scene, arena: o.arena, host: location.hostname, guest: new URLSearchParams(location.search).has('guest') }),
    alone: () => { try { const s = handle.net.state(); return !s || !(s.people > 1 || s.people?.length > 1); } catch (e) { return true; } },
    shown: (on) => { if (on) { keys.clear(); publish(); if (document.pointerLockElement === canvas) unlock(); } else lockBack(); },
  });
  menuAgain = adminUi.again;
  let wardrobeShown = false, wSlot = null, wHue = 330, wVal = 1, panelBody = '';
  const hex2 = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
  const hsv = (h, s, v) => { const c = v * s, hp = (((h % 360) + 360) % 360) / 60, x = c * (1 - Math.abs((hp % 2) - 1)), m = v - c; const [r, g, b] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x]; return hex2(r + m) + hex2(g + m) + hex2(b + m); };
  const wbtn = (text, isOn, click) => { const b = el('button', isOn ? 'on' : '', text); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); click(); }); return b; };
  let voiceSaid = '';
  const voice = voiceMouth((l) => st.app.set_mouth_level(l));
  function wrun(cmd) { run(cmd); setTimeout(buildPanel, /^(character|game combat body)/.test(cmd) ? 120 : 0); }
  function buildPanel() {
    if (!wardrobeShown || !st.app) return;
    let w; try { w = JSON.parse(st.app.wardrobe_json()); } catch (e) { return; }
    // (the grown person: his colours are his whichever of the two old bodies is saved)
    const folk = w.wearer === 'folk', who = folk ? 'folk' : w.body;
    panelBody = folk ? body : String(w.body || '');
    panel.textContent = '';
    panel.appendChild(el('div', 'd37h-wt', 'Гардероб'));
    // (the games draw the grown person: what is chosen for the two old bodies is worn on this stage only, and the player is told so)
    if (studio && !folk) panel.appendChild(el('div', 'd37h-ws', 'Девочка и мальчик пока только здесь, в играх их ещё нет. В играх ты ходишь «Новым персонажем»: одень его кнопкой внизу.'));
    const row = (label) => { panel.appendChild(el('div', 'd37h-wg', label)); const r = el('div', 'd37h-wr'); panel.appendChild(r); return r; };
    const rb = row('Персонаж');
    // (combat prototype: a creature body brings its own command — `b.cmd` — and its own note; the human bodies keep `character`)
    for (const b of w.bodies || []) rb.appendChild(wbtn(String(b.label), b.name === w.body, () => wrun(typeof b.cmd === 'string' && /^(game combat body [a-z0-9_]+|folk [a-z]+( [0-9.n]+)?)$/.test(b.cmd) ? b.cmd : 'character ' + b.name)));
    // the workshop of living bodies takes the whole screen: the panel shuts
    if (/^game (evolve|cellevo) open$/.test(String(w.shape))) row('').appendChild(wbtn(String(w.shape_label), false, () => { send({ t: 'wardrobe', on: false }); run(w.shape); }));
    // what the grown person puts on: clothes, haircut, hat
    for (const g of Array.isArray(w.wear) ? w.wear : []) {
      const r = row(String(g.label));
      for (const c of g.choices || []) if (/^folk [a-z]+ [a-z0-9.]+$/.test(String(c.cmd))) {
        const paint = HEX.test(String(c.color)), b = wbtn(paint ? '' : String(c.label), c.name === g.on, () => wrun(c.cmd));
        if (paint) { b.className += ' sw'; b.style.background = '#' + c.color; b.title = String(c.label); b.setAttribute('aria-label', String(c.label)); }
        r.appendChild(b);
      }
    }
    const slots = Array.isArray(w.slots) ? w.slots : [];
    if (!slots.length) panel.appendChild(el('div', 'd37h-ws', typeof w.note === 'string' ? w.note : 'У манекена нет одежды и цветов — выбери девочку или мальчика'));
    if (!slots.find((x) => x.slot === wSlot)) wSlot = slots.length ? slots[0].slot : null;
    for (const sl of slots) {
      const r = row(String(sl.label) + (sl.slot === wSlot ? ' ◂' : ''));
      r.appendChild(wbtn('свой', sl.color === null, () => { wSlot = sl.slot; wrun('tint ' + who + ' ' + sl.slot + ' own'); }));
      for (const c of sl.swatches || []) {
        if (!HEX.test(String(c))) continue;
        const b = wbtn('', sl.color === c, () => { wSlot = sl.slot; wrun('tint ' + who + ' ' + sl.slot + ' ' + c); });
        b.className += ' sw'; b.style.background = '#' + c; b.title = '#' + c; b.setAttribute('aria-label', 'цвет #' + c); r.appendChild(b);
      }
    }
    if (wSlot) {
      const range = (label, min, max, step, val, set) => { const r = row(label); const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = val; i.setAttribute('aria-label', label); i.addEventListener('input', () => { set(Number(i.value)); run('tint ' + who + ' ' + wSlot + ' ' + hsv(wHue, 0.55, wVal)); }); i.addEventListener('change', buildPanel); r.appendChild(i); };
      range('Оттенок', 0, 359, 1, wHue, (v) => { wHue = v; });
      range('Яркость', 0.25, 1, 0.01, wVal, (v) => { wVal = v; });
    }
    // the voice in the mouth: only where the person has one that opens
    if (w.mouth === true) row('Рот по голосу').appendChild(wbtn({ refused: 'Микрофон не разрешён', none: 'Нет микрофона' }[voiceSaid] || (voice.on ? 'Микрофон включён' : 'Включить микрофон'), voice.on, () => voice.toggle().then((r) => { voiceSaid = r; buildPanel(); })));
    const re = row('');
    if (slots.length) re.appendChild(wbtn('Цвета как были', false, () => wrun('tint ' + who + ' reset')));
    // the light wardrobe: the other wardrobe opens in its place (the page starts the scene again with or without the old bodies)
    if (studio) re.appendChild(wbtn(folk ? 'Прежние: девочка и мальчик' : 'Новый персонаж', false, () => emit({ t: 'wardrobe', on: false, again: folk ? 'old' : 'new' })));
    re.appendChild(wbtn('Готово', false, () => send({ t: 'wardrobe', on: false })));
  }
  function closeWardrobe() { if (!wardrobeShown) return false; send({ t: 'wardrobe', on: false }); syncPanel(false); return true; }
  function syncPanel(show) {
    wardrobeShown = !!show;
    panel.style.display = wardrobeShown ? 'block' : 'none';
    if (bWard) bWard.classList.toggle('on', wardrobeShown);
    if (wardrobeShown) {
      if (document.pointerLockElement === canvas) unlock(); else if (document.pointerLockElement) document.exitPointerLock();
      hint.style.opacity = '0';
      // the wardrobe turns the camera to the face; a look steeply down would still show the top of the head
      // (on the wardrobe's stage a little up: the camera stands as high as his face, the mouth is seen)
      if (studio) lookAt(10); else levelLook(-8);
      buildPanel();
    }
  }

  // The orbit starts looking steeply down (-75°): on the ground that look shows the top of the head and the ground only.
  // After a landing, a start on the ground and in the wardrobe the look is lifted to just under the horizon (add_look:
  // 0.08° per pixel, moving up looks up); a player who looks down on purpose later is not touched.
  function lookAt(target) { try { turn(0, (st.app.look_deg()[1] - target) / 0.08); } catch (e) { /* the look stays */ } }
  function levelLook(target) {
    try { const [, pitch] = Array.from(st.app.look_deg()); if (pitch < target - 13) turn(0, (pitch - target) / 0.08); } catch (e) { /* the look stays */ }
  }

  // ── the frame: jobs to idle Workers, one engine frame, the bridge's messages ──
  let last = performance.now(), acc = 0, n = 0, lastT = 0;
  function fail(code, e) {
    if (st.dead) return;
    st.error = String(e && e.message ? e.message : e).slice(0, 300);
    // the page's own panic text, only when it is new (one wasm instance serves every start of this page) and the
    // failure is the page's (a world Worker's error carries its own panic text)
    let panic = '';
    if (code !== 'world-worker') { try { panic = last_panic(); } catch (er) { /* the instance is gone */ } if (panic === st.panic0) panic = ''; }
    st.dead = true;
    cancelAnimationFrame(st.raf);
    log('CRASH ' + code + ': ' + (panic || st.error));
    // the world Worker stops with the page's world (it would keep ticking a world nobody draws)
    if (st.worldWorker) { try { st.worldWorker.terminate(); } catch (er) { /* gone */ } }
    try { st.people?.stop(); } catch (er) { /* gone */ }
    const c = st.config || {};
    st.crash = { code, panic: (panic || st.error).slice(0, 600), build: String(o.build || (o.config && o.config.build) || ''), config: c.hash || '', rules: c.rules_hash || '', world: st.world || '', backend: st.backend || '', log: st.log.slice(-20) };
    showCrash(code);
    emit({ t: 'error', code, msg: (panic || st.error).slice(0, 300), crash: st.crash });
  }
  // the message over the stopped game: short, Russian, one button (text through textContent only)
  function showCrash(code) {
    if (st.disposed || o.crashUi === false) return;
    const box = add(el('div', 'd37h-crash'));
    box.setAttribute('role', 'alert');
    box.style.cssText = 'position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;background:rgba(8,10,16,.82);color:#fff;font:15px/1.4 system-ui,sans-serif;text-align:center';
    const lost = code === 'context-lost';
    box.appendChild(el('div', '', lost ? 'Видеокарта сбросила картинку' : 'Игра остановилась из-за ошибки')).style.cssText = 'font-weight:700;font-size:19px';
    // (a match and a world without a save begin anew: nothing of them was kept, so nothing is promised)
    const anew = !!o.round || o.saves === false;
    const next = !anew ? 'Мир сохранён до ошибки — перезагрузи, и продолжим.' : o.round ? 'Перезагрузи — матч начнётся заново.' : 'Этот мир не сохраняется: после перезагрузки он начнётся заново.';
    box.appendChild(el('div', '', (lost ? 'Так бывает, если не хватает памяти. ' : 'Мы уже получили отчёт. ') + next)).style.cssText = 'max-width:420px;opacity:.85';
    const b = el('button', 'd37h-reload', 'Перезагрузить');
    b.type = 'button';
    b.style.cssText = 'font:inherit;font-weight:700;padding:12px 22px;border-radius:12px;border:0;background:#ffb347;color:#1a1206;cursor:pointer;min-height:48px';
    b.addEventListener('click', (ev) => { ev.stopPropagation(); try { if (typeof o.onReload === 'function') o.onReload(); else location.reload(); } catch (er) { location.reload(); } });
    box.appendChild(b);
    // the same error may wait in the saved world too: the way out is the site's menu (an earlier save lies there), as from the pause menu
    const out = el('button', 'd37h-leave', 'На сайт');
    out.type = 'button';
    out.style.cssText = 'font:inherit;padding:10px 20px;border-radius:12px;border:1px solid rgba(255,255,255,.35);background:none;color:inherit;cursor:pointer;min-height:44px';
    out.addEventListener('click', (ev) => { ev.stopPropagation(); emit({ t: 'exit' }); });
    box.appendChild(out);
    // the reason, small, to be read out or photographed (the hub's debug line has it too)
    box.appendChild(el('div', 'd37h-why', 'Причина для отчёта: ' + code + ' · ' + String((st.crash && st.crash.panic) || st.error || '').slice(0, 220))).style.cssText = 'max-width:640px;font-size:11px;line-height:1.35;opacity:.55;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text';
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (er) { /* not locked */ }
  }
  // NET_JOIN §6 P2P: {ev:'send', link, b: base64 of [u32 len][frame]…} → handle.net.onSend(link, frame) per frame;
  // other events (role, connect, drop, closed) → handle.net.onEvent(ev)
  function p2pLine(d) {
    if (d.ev === 'send') {
      if (typeof st.p2pSend !== 'function') return;
      let bin = '';
      try { bin = atob(String(d.b || '')); } catch (e) { return; }
      const b = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      const v = new DataView(b.buffer);
      for (let o = 0; o + 4 <= b.length;) {
        const n = v.getUint32(o, true); o += 4;
        if (o + n > b.length) break;
        // the third word: this frame may be lost or overtaken (a room's ticks, d37-net room_msg.rs): the page's quick channel, if there is one
        try { const f = b.slice(o, o + n); st.p2pSend(d.link >>> 0, f, n > 6 && f[0] === 0 && f[1] === 30 && f[6] === 0); } catch (e) { console.warn('d37 host: p2p send', e); }
        o += n;
      }
      return;
    }
    try { if (typeof st.p2pEvent === 'function') st.p2pEvent(d); } catch (e) { console.warn('d37 host: p2p event', e); }
  }
  function frame(now) {
    st.raf = 0;
    if (st.dead || st.paused || !st.app) return;
    const a = st.app;
    // c-settings ST-05b: the frame cap (gfx.fps_cap, battery mode = 30 at most): a frame comes early is skipped
    const cap = Math.min(+hs.v['gfx.fps_cap'] || 1e9, hs.v['gfx.battery'] ? 30 : 1e9);
    if (!capGate(hs.gate, now, cap)) { st.raf = requestAnimationFrame(frame); return; }
    const prT = performance.now();   // R-LATE-1212-03: the page's own work for this frame starts here
    pollPad();
    if (CAR_MESHES && st.loaded && wasmApi.car_meshes_wanted) for (const id of wasmApi.car_meshes_wanted().split(' ')) if (id && !st.carsAsked.has(id)) askCar(id).then((b) => giveCar(id, b));
    // a world Worker that died without a word (killed for memory): nothing heard for o.worldTimeoutMs of the page's own frames, and no
    // answer to the question either. Before the first frame it is silent on purpose (it waits for our `resume`): nothing to watch yet.
    if (ww && st.wd && st.frames > 0 && document.visibilityState !== 'hidden') {
      // (behind the loading screen it has as long as for its first frame: the first steps of a world on a busy PC took over 20 s, and the
      // game was called dead 20 s after its first drawn frame, Kolesoboy 27.12)
      const w = watchWorker(st.wd, now - last, worldLimit(o.worldTimeoutMs, st.open, st.busy));
      if (w === 'ask') { log('the world is silent, asked'); ww.postMessage({ type: 'ping' }); }
      if (w === 'dead') { fail('world-worker', 'no world frame for ' + Math.round(st.wd.ran / 1000) + ' s of drawn time (' + Math.round((now - st.worldAt) / 1000) + ' s on the clock), and no answer when asked'); return; }
    }
    if (fit()) a.resize(canvas.width, canvas.height);
    // the interface keeps its size on the screen when the canvas is drawn smaller (an engine build that can: hud.rs Layout::for_drawn)
    if (st.toldShare !== renderScale()) { st.toldShare = renderScale(); a.set_drawn_share?.(st.toldShare); }
    let idle = st.pool.filter((s) => s.ready && !s.busy && !s.dead);
    try {
      if (planet) {
        const busyGround = st.pool.some((s) => s.busy && s.ground);
        // one Worker at a time makes the ground's pictures, the others build the ground itself (a void is worse than a plain ground); behind
        // the loading screen, and for the first seconds after it, once the ring round the player stands, all of them
        const up = st.loaded || !!st.ring?.known;   // the short first cut is over (or there was none)
        const all = up && st.ringLeft === 0 && !(st.openAt && now - st.openAt > 15000);
        const asks = up && (all || !busyGround) && (idle.length > 0 || !st.pool.length), g = asks ? a.ground_jobs(all ? Math.max(1, idle.length) : 1) : [];
        if (g.length > 1) st.layersAsked = true; else if (asks) st.layersNone = true;   // (this land has none to make)
        for (let i = 1; i < g.length; i++) {
          if (st.pool.length) { const s = idle[i - 1]; s.busy = true; s.ground = [g[i], g[0]]; s.w.postMessage({ type: 'ground', index: g[i], size: g[0] }); }
          else a.push_ground(ground_layer(g[i], g[0]));
        }
        if (g.length > 1) idle = idle.slice(g.length - 1);
        while (groundAgain.length && idle.length) { const s = idle.shift(), [index, size] = s.ground = groundAgain.shift(); s.busy = true; s.w.postMessage({ type: 'ground', index, size }); }
        dispatchPlanetJobs ??= planetJobs(a, st.pool, st.ring);
        dispatchPlanetJobs(idle, up, WOOD_MS > 0 && !!o.round && !st.open && !!st.ring?.known && st.ringLeft === 0);
      } else if (idle.length) {
        const jobs = a.take_jobs(idle.length);
        for (let i = 0; i * 4 < jobs.length; i++) { idle[i].busy = true; idle[i].w.postMessage({ type: 'job', cx: jobs[i * 4], cz: jobs[i * 4 + 1], lo: jobs[i * 4 + 2] >>> 0, hi: jobs[i * 4 + 3] >>> 0 }); }
      }
      // train-1212: a lost WebGPU device (wgpu's device-lost callback) stops the game with the context-lost message
      // (its own counter: after a device loss the frames stop counting)
      st.lostPoll = (st.lostPoll || 0) + 1;
      if ((st.lostPoll & 15) === 0 && typeof a.device_lost === 'function') { const why = a.device_lost(); if (why) { fail('context-lost', 'graphics device lost: ' + why); return; } }
      if (st.debugPanic) { st.debugPanic = false; wasmApi.debug_panic('page'); }
      // R-LATE-1216-02: long tasks the browser saw since the last frame go into the engine's hitch catcher
      if (st.longMs && typeof a.hitch_fact === 'function') { a.hitch_fact('long task ms', st.longMs); st.longMs = 0; }
      // a round played on the page's own thread stands still behind the loading screen: the engine's clock stops (no tick is due)
      if (st.frozen) st.clockOff += now - last;
      a.frame(now - st.clockOff);
      st.trees?.pump();
      st.people?.pump();
      st.frames++;
      if (st.frames === 1) { mark('frame1'); loadLater({ app: a, api: wasmApi, here: HERE, phone: PHONE(), alive: () => st.app === a && !st.dead, say: log, settled: () => st.clear >= 2 && !st.treesWait }).then((d) => { st.later = d; }); }
      // a new player begins as a cell in its own water: the world is told so at once, not when the planet's ground (which he does not see) is
      // there. Only his own world, nothing shared. Rollback: CELL_FIRST = false.
      if (CELL_FIRST && st.frames === 3 && game && newLife() && st.runWorld?.kind === 'scene' && !o.arena && !o.join && !o.joinSession) spawnOnce();
      // ep13-worker: this frame's action state and commands to the world's thread
      if (ww) {
        const b = a.world_out();
        if (b.length) ww.postMessage({ type: 'in', bytes: b.buffer }, [b.buffer]);
        // The first frame can build the local water cache. Let it consume the
        // initial keyframe before the simulation starts producing more frames.
        if (st.frames === 1) {
          seenWorld();
          ww.postMessage({ type: 'resume' });
        }
      }
      if (shotWanted) { shotWanted = false; takeShot(); }
      const out = a.host_out();
      if (out) {
        for (const m of JSON.parse(out)) {
          // NET_JOIN §6 P2P: the engine's room frames for the page's data channels, its events (never logged per frame)
          if (m.t === 'mode' && m.data && m.data.kind === 'p2p') { p2pLine(m.data); continue; }
          if (m.t === 'loaded') { mark('loaded'); const seen = st.open && !cellMode; st.loaded = true; if (st.tripT) { st.tripT.loaded = Math.round(performance.now() - st.tripT.start); log('run world loaded in ' + st.tripT.loaded + ' ms'); } if (!seen) arrived(); }
          if (m.t === 'event' && m.code === 'landed') levelLook(-12);
          if (m.t === 'wardrobe') syncPanel(m.on);
          if (m.t !== 'look_changed') log('engine: ' + m.t + (m.code ? ' ' + m.code : '') + (m.why ? ' ' + m.why : ''));
          // the body changed (a click, G, the page's saved look): the panel shows that body's parts
          if (m.t === 'look_changed' && m.body) { body = m.body; if (wardrobeShown && m.body !== panelBody) buildPanel(); }
          if (m.t === 'loaded' && st.told) continue;   // opened before it (the cell; the ring of a whole view): said once
          if (m.t === 'loaded' && !st.open) { st.loadedMsg = m; continue; }   // the page is told when the world stands (openWhenStands)
          emit(m);
        }
      }
      if (!st.open && (st.loadedMsg || planet)) openWhenStands(now);
    } catch (e) {
      // a surface configured again is not an error; anything else stops the world (the page shows its error screen)
      if (!String(e).includes('reconfigured')) { fail('frame', e); return; }
    }
    if (hs.measure) measureFrame(hs.measure, now - last, !!st.calm && looking() && !st.paused && !paused());
    acc += now - last; last = now; n++;
    if (now - lastT > 250) {
      st.fps = n * 1000 / Math.max(acc, 1); acc = 0; n = 0; lastT = now;
      if (game) { try { a.game_set_fps(st.fps); } catch (e) { /* numbers only */ } cellSync(); cornerSync(); }
      if (st.pool.length) { watchPool(now - (st.poolAt || now)); st.poolAt = now; }
      standTick(now);
      // (the screen had to open before the land was there: the player is told why nothing answers yet)
      if (st.open && !st.loaded && planet && !cellMode && st.veil === 'ground') say('Мир ещё загружается…');
      else if (st.loaded && hint.textContent === 'Мир ещё загружается…') hint.style.opacity = '0';
      if (!st.open && planet && st.work) {
        const bar = st.bar ||= { most: 0, at: 0 }, share = worldShare(bar, st.work), step = worldStep(st.work);
        progress('world', Math.round(1000 * share), 1000, { step, left: step === 'ring' ? st.work.ringLeft ?? st.work.left : step === 'shaders' ? st.work.shaders : st.work.left, of: step === 'ring' ? bar.most : step === 'shaders' ? bar.shaders : 0 });
      }
      settingsTick(now);
      // c-settings: the page's touch buttons never sit over the game's menu
      const menuNow = menuOpen();
      root.classList.toggle('d37h-menuopen', menuNow);
      // the game's own ≡ (or an open window's X) stands in the upper right corner: the site takes its pause button away (css/hub.css)
      let corner = false; try { corner = engineTouch && st.app.game_own_corner(); } catch (e) { /* an older engine */ }
      root.classList.toggle('d37h-owncorner', corner);
      if (game) {
        // R-LATE-1224-14: the start hint names the keys this mode has, and only them
        const tab = st.loadedMsg || st.open ? tabOf() : null;
        if (tab !== null && tab !== tabKind) {
          tabKind = tab;
          const first = tab.split(',')[0];
          if (hint.textContent === hintGame) hint.textContent = touch ? hintGame : 'Щелчок — управление' + ({ ring: ' · Tab — действия', shop: ' · B или Tab — магазин', score: ' · Tab — счёт' }[first] || '') + keysHint();
        }
        if (tab !== null && !tab.includes('ring')) { if (menuOpen()) unlock(); else lockBack(); }   // its window opened / shut by itself
      }
      // proto-ui: the engine HUD's pose ring asked for the wardrobe (the page owns its panel)
      if (engineTouch) { try { if (a.game_hud_ask() === 'wardrobe') send({ t: 'wardrobe', on: !wardrobeShown }); } catch (e) { /* numbers only */ } }
    }
    { const i = pr.n & 1023; pr.iv[i] = pr.last ? now - pr.last : 0; pr.host[i] = performance.now() - prT; pr.n++; pr.last = now;
      // R-LATE-1222-03: this play's own speed record (this browser only, nothing is sent)
      speed.frame(now, pr.iv[i], st.open && document.visibilityState === 'visible' && !paused());
      if (now - speedAt > 30000) { speedAt = now; keepSpeed(); } }
    st.raf = requestAnimationFrame(frame);
  }
  // W9 keys, F2: a PNG of the frame just drawn into the page's gallery (onMessage {t:'shot'}); never a download
  function takeShot() {
    try {
      const w = canvas.width, h = canvas.height;
      canvas.toBlob((b) => {
        if (!b) { say('Снимок не получился'); return; }
        st.shots.push(b); if (st.shots.length > 8) st.shots.shift();
        say('📸 Снимок — в галерее');
        emit({ t: 'shot', blob: b, w, h });
      }, 'image/png');
    } catch (e) { say('Снимок не получился'); }
  }
  // W8 hub: the world is there — a new world / the shortcut / the spawn choice, once, through the admin path (§5.2)
  let spawned = false;
  // he is there: the engine's `loaded`, or the open screen before it
  function arrived() {
    try { const p = JSON.parse(st.app.planet_stats()); if (planet && p.alt < 100) levelLook(-12); } catch (e) { /* numbers only */ }
    spawnOnce();
  }
  // «Играть» without a world, or «Новый мир»: the path begins with the cell
  function newLife() { return !!o.newWorld || ((o.scene === 'valley' || o.scene === 'world_random') && !(o.save && o.save.length) && !o.skipTribe && o.spawn !== 'orbit' && !o.arena); }
  function spawnOnce() {
    if (spawned || !game) return;
    spawned = true;
    // EP8 fix (play check): «Играть» with no world yet starts the path from the cell, like «Новый мир»
    // R-LATE-1223-28: the builds of 27.11 to 22.12 made every new player the clawtooth and wrote it into the save. A person is a
    // human again: once for each world of this browser (who takes a creature in the wardrobe afterwards keeps it).
    if (o.save && o.save.length && !o.arena) try { const k = 'd37_human_1223:' + o.scene; if (!localStorage.getItem(k)) { run('game combat body human'); localStorage.setItem(k, '1'); } } catch (e) {}
    // cellexit: a run world (the exit's new planet, or its save) is never «fresh»: its own scene starts the creature era
    if (st.runWorld && st.runWorld.kind !== 'scene') return;
    const fresh = newLife();
    const cmds = fresh ? ['game progress new'] : o.skipTribe ? ['game progress skip tribe'] : o.spawn === 'orbit' ? ['travel orbit'] : o.spawn === 'home' ? ['game place goto home_valley'] : [];
    // cellexit: every new world is its own lineage UNIVERSE (the seed chain's root): two fresh runs never share their
    // exit planets (the root was the home world's seed before: every «Новый мир» exited onto the same first planet)
    if (fresh) { const r = crypto.getRandomValues(new Uint32Array(2)); cmds.push('game cell run 0 ' + ((BigInt(r[0]) << 20n | BigInt(r[1] & 0xfffff)) | 1n).toString() + (st.runWorld && st.runWorld.own ? ' own' : '')); }
    // w11 kit-port: an old site game as an engine mode, started in the player's world (the realm
    // comes from the bridge session: an adult arena only for a verified adult)
    // (a mode with a match of its own is begun by its scene: `start` of scenes/<name>.ron, games.json tells which; no words here)
    if (typeof o.modeText === 'string' && CHECK(o.modeText).ok) cmds.push(MODE_CMD(o.modeText)); // ep36: a person's own file
    if (o.arena === 'klet') cmds.push(o.session && o.session.realm === 'adult' && o.session.band === 'adult' ? 'game klet play adult' : 'game klet play');
    if (/^pzh/.test(o.scene || '')) cmds.push('game combat body human'); // R-LATE-1223-28: this build still starts a new player as the clawtooth
    for (const c of cmds) { const r = run(c); if (typeof r === 'string' && /^отказ|error|no such/i.test(r)) emit({ t: 'error', code: 'spawn', msg: (c + ': ' + r).slice(0, 200) }); }
    // NET_JOIN: straight into a game session (a lobby pick, an invite link ?game=klet2&s=<id>, quick play)
    if (o.joinSession && o.joinSession.url && o.joinSession.game && o.joinSession.id && typeof st.app.join_session === 'function') {
      try { st.app.join_session(String(o.joinSession.url), String(o.joinSession.game), String(o.joinSession.id), ''); emit({ t: 'event', code: 'net_join' }); } catch (e) { emit({ t: 'error', code: 'join', msg: String(e && e.message || e).slice(0, 200) }); }
    }
    // W11 net-shards: «Играть вместе» — the shared world by its code; an older engine build without join_code plays alone
    if (o.join && o.join.url && o.join.code) {
      try {
        if (typeof st.app.join_code === 'function') { st.app.join_code(String(o.join.url), String(o.join.code), ''); emit({ t: 'event', code: 'net_join' }); }
        else emit({ t: 'error', code: 'join', msg: 'engine build without join_code' });
      } catch (e) { emit({ t: 'error', code: 'join', msg: String(e && e.message || e).slice(0, 200) }); }
    }
  }
  // c-settings: the settings moved (the game menu, a load): keep the text in localStorage, re-read what the page
  // applies itself, resize for a new render scale, show / hide the hint pill, the touch buttons' size and side
  function settingsTick(now) {
    if (!hasSettings || !st.app) return;
    let g = -1;
    try { g = wasmApi.settings_gen(); } catch (e) { return; }
    if (g !== hs.gen) {
      const first = hs.gen === -1;
      hs.gen = g;
      try { hs.v = JSON.parse(wasmApi.settings_host_json()); } catch (e) { hs.v = {}; }
      if (!first) { try { localStorage.setItem(SKEY, wasmApi.settings_text()); } catch (e) { /* storage off: this session only */ } }
      root.classList.toggle('d37h-lefty', !!hs.v['touch.lefty']);
      root.style.setProperty('--d37h-bs', String((hs.v['touch.button_size'] || 100) / 100));
      if (hs.v['ui.hints'] === 0) hint.style.display = 'none'; else hint.style.display = '';
      if (fit(true)) st.app.resize(canvas.width, canvas.height);
    }
    // the dynamic resolution (dynStep): from the moment the world stood for the first time
    if (hs.v['gfx.dynamic_res'] && st.stoodAt && now - hs.fpsT > 1000) {
      hs.fpsT = now;
      dynStep(hs.dyn, Object.assign(lately(), { goalMs: 1000 / Math.min(+hs.v['gfx.fps_cap'] || 60, hs.v['gfx.battery'] ? 30 : 1e9) }));
      if (fit(true)) st.app.resize(canvas.width, canvas.height);
    }
    if (!st.stoodAt || typeof wasmApi.settings_set !== 'function') return;
    // a phone's shrinking is switched on ONCE; turned off in the menu it stays off (the note is never cleared)
    try {
      if (phone && !localStorage.getItem(SKEY + '.dynres1')) {
        localStorage.setItem(SKEY + '.dynres1', '1');
        if (!hs.v['gfx.dynamic_res']) wasmApi.settings_set('gfx.dynamic_res', 1);
      }
    } catch (e) { /* storage off or an older engine: unchanged */ }
    // «Авто»: one measure a start, of the full picture (autoStart / autoNext). A quality the player chose (in the game's menu, on the
    // site's page, ?q=) is never measured or changed, and nothing is written into his settings.
    let auto = false;
    try { auto = !hs.measuredOnce && !hs.low && !o.quality && !qUrl && wasmApi.settings_preset() === 'auto'; } catch (e) { /* older engine */ }
    if (!auto) { hs.measure = null; hs.measuredOnce = true; }
    else if (now - st.stoodAt >= MEASURE_WAIT_MS) {
      const m = hs.measure ||= { n: 0, t: 0, gpu: [], host: [] };   // its frames come from frame() (measureFrame)
      if (st.calm) { const l = lately(); m.gpu.push(l.gpuMs); m.host.push(l.hostMs); }
      const fps = measureVerdict(m);
      if (fps != null) {
        const who = holdsBack(1000 / fps, middle(m.gpu), middle(m.host));
        const slow = fps < MEASURE_SLOW_FPS && who === 'gpu';
        const gpu = middle(m.gpu), fits = !touch && autoFits(hs.max ? 'max' : '', gpu, middle(m.host));
        hs.auto = slow && !hs.max ? autoNext(hs.auto, Math.round(fps), true) : autoUp(hs.auto, Math.round(fps), fits);
        hs.measuredOnce = true; hs.measure = null;
        st.measured = { fps: Math.round(fps), who, gpu: +middle(m.gpu).toFixed(2), host: +middle(m.host).toFixed(2), picked: hs.auto.tier || 'full', on: hs.max ? 'max' : 'mid' };
        log('settings: measured ' + JSON.stringify(st.measured));
        try {
          const all = JSON.parse(localStorage.getItem(SKEY + '.auto') || '{}');
          all[PAGE_BUILD || 'dev'] = hs.auto;
          for (const k of Object.keys(all).slice(0, -6)) delete all[k];
          localStorage.setItem(SKEY + '.auto', JSON.stringify(all));
        } catch (e) { /* storage off */ }
        if (slow && !hs.max) { hs.low = true; try { st.app.settings_device(touch, 'low'); } catch (e) { /* older engine */ } }
        else if (slow) { hs.max = false; try { st.app.settings_device(touch, 'mid'); } catch (e) { /* older engine */ } }
      }
    }
  }
  // the last second in numbers: the middle frame, the page's own work in it, the graphics card's time (0 = the browser does not tell it)
  function lately() {
    const iv = [], host = [];
    for (let i = pr.n - 1, t = 0; i >= 0 && i > pr.n - 1024 && t < 1000; i--) { const v = pr.iv[i & 1023]; if (!(v > 0)) break; iv.push(v); host.push(pr.host[i & 1023]); t += v; }
    let gpuMs = 0;
    try { const g = st.app.gpu_ms(); for (let i = 1; i < g.length; i++) gpuMs += g[i]; } catch (e) { /* older engine */ }
    return { frameMs: middle(iv), hostMs: middle(host), gpuMs };
  }
  // the page is really looked at, and has been for a second (a tab that comes back is slow at first)
  let lookedAt = 0;
  function looking() {
    const t = performance.now(), is = document.visibilityState === 'visible' && document.hasFocus();
    if (!is) lookedAt = 0; else if (!lookedAt) lookedAt = t;
    return is && t - lookedAt > 1000;
  }
  // the graphics card's programs that come long after the others, by name (28.12: Kolesoboy's screen stood 12 s for ONE of them, nobody knew which)
  const waited = new Map();
  function sayWaits(names, now) {
    for (const n of names) if (!waited.has(n)) waited.set(n, now);
    for (const [n, t] of waited) if (t && !names.includes(n)) { waited.set(n, 0); if (now - t > 3000) log('program ' + n + ': ' + Math.round(now - t) + ' ms after the first frame'); }
  }
  // four times a second until the screen is open and the measure is done: what of the world is still missing (missing())
  let plantsAt = 0;
  function standTick(now) {
    if (!st.app || (st.open && hs.measuredOnce && st.stoodAt)) return;
    const w = { planet, settled: true, left: 0, shaders: 0, trees: !!st.treesWait, plantsAgo: 1e9, pictures: 0 };
    if (planet) {
      try { const p = JSON.parse(st.app.planet_stats()); w.settled = p.settled !== false; w.left = (p.queued || 0) + (p.ready || 0); w.shown = p.shown || 0; w.built = p.built || 0; w.holes = p.holes || 0; w.alt = p.cam_alt ?? p.alt ?? 0; w.tiles = p.scatter_tiles || 0; } catch (e) { /* numbers only */ }
      if (st.pool.some((s) => s.busy && s.scatter && !s.dead)) plantsAt = now;
      w.plantsAgo = now - plantsAt;
      const ring = st.ring;
      // (a world without the short first cut: its first frames may still look from a place where nobody stands)
      if (ring && (st.loaded || (ring.whole && st.frames > 30)) && !ring.known && !(Math.abs(w.alt) > 200)) ring.open();
      if (ring && ring.known && !w.settled) {
        // (the first tick after `loaded` still speaks of the old, coarse view: the engine asks for the fine one in its next frame)
        const seen = st.ringSeen; st.ringSeen = true;
        w.ringLeft = ring.left();
        if (!seen || w.ringLeft > 0) st.ringAt = now;
        w.near = !!seen && w.ringLeft === 0 && (w.holes === st.holesWere || now - st.ringAt > HOLE_MS);
      }
      st.holesWere = w.holes;
      if (ring && st.open && (w.settled || now - st.openAt > 60000)) ring.finish();
      st.ringLeft = w.settled ? 0 : w.ringLeft ?? w.left;
      try { w.layers = !!st.layersAsked && !(st.app.ground_ms() > 0); } catch (e) { /* older engine */ }
      w.loaded = st.loaded || !!ring?.known; st.work = w;
    }
    try { const s = JSON.parse(st.app.start_stats()); w.shaders = s.all - s.ready - s.failed.length; w.late = (!!o.round || o.saves === false) && lateOnly(s.waits); if (s.waits) sayWaits(s.waits, now); w.match = !!o.round && !!ww && s.match === false; } catch (e) { /* older engine */ }
    if (st.objTex) w.pictures = st.objTex.want - st.objTex.got - st.objTex.failed.length;
    w.cell = cellMode;
    if (w.late && !st.open) {
      if (curtain({ ...w, shaders: 0, bare: false, wood: false })) st.lateFrom = 0; else st.lateFrom ||= now;   // everything else stands since then
      w.lateFor = st.lateFrom ? now - st.lateFrom : 0;
    }
    if (planet && !st.open && !w.cell) {
      w.bare = !!w.layers || (!!st.ring?.known && !st.layersAsked && !st.layersNone) || (!o.round && w.plantsAgo < 750);
      if (curtain({ ...w, bare: false, wood: false })) st.bareFrom = 0; else st.bareFrom ||= now;
      w.bareFor = st.bareFrom ? now - st.bareFrom : 0;
    }
    if (o.round && planet && !st.open && st.ring?.known) {
      w.wood = !!dispatchPlanetJobs?.plantsLeft();
      if (curtain({ ...w, wood: false })) st.woodFrom = 0; else st.woodFrom ||= now;   // everything else stands since then
      w.woodFor = st.woodFrom ? now - st.woodFrom : 0;
    }
    const miss = missing(w), veil = curtain(w);
    if (miss !== st.missing) { st.missing = miss; (st.missLog ||= []).push([Math.round(performance.now() - st.t0), miss]); if (st.missLog.length > 60) st.missLog.shift(); }
    // (a Worker at work is no sign: small jobs, a cave brick or one new piece, go out in nearly every frame of a world that stands)
    st.calm = !!st.open && !miss && !(w.shaders > 0);
    st.veil = veil;
    st.clear = veil || !(st.loaded || w.cell || st.ring?.known) ? 0 : (st.clear || 0) + 1;   // ticks in a row: the first word after `loaded` may still be about the old view
    if (st.calm && !st.stoodAt) st.stoodAt = now;
  }
  // the site hears `loaded` (and takes its loading screen away) when the world stands, HOLD_MS after the first drawn frame at the latest. The
  // engine's own `loaded` is not waited for once the ring stands: without a body it means the whole view (Kolesoboy, 58 s on a full PC).
  function openWhenStands(now) {
    st.holdFrom ||= now;
    if (!st.stoodAsked && (o.round ? !st.work?.match && (st.loadedMsg || st.ring?.known) : cellMode)) {
      st.stoodAsked = true;
      // a game with a round (o.round) stands still meanwhile (its thread's own pause: the time is dropped): no bot plays against somebody who
      // sees nothing, the round's clock does not run. An open world goes on: its step bakes the near trees and sends them, a paused one would
      // open on a coarse wood. The cell too: nobody eats it and its welcome words (four seconds of the world's time) are not said before the
      // player sees them. Not when a server's room is already joined.
      if (!o.joinSession && !(o.join && o.join.url)) { if (ww) { st.stood = true; ww.postMessage({ type: 'pause' }); } else st.frozen = true; }
    }
    // drawn time only: a covered window must not open into a void. Nor does the time count in which the world's thread says it makes the match
    const w = st.work || {}, h = st.hold ||= { held: 0, still: 0, was: '' };
    if (planet && holdOn(h, st.busy && w.match ? 0 : now - last, st.clear >= 2 ? '' : st.veil || 'ground', [w.left, w.ringLeft, w.shown, w.built, w.tiles, w.shaders, w.pictures, st.layersGot].join(), o.scene, !!st.loadedMsg)) return;
    // o.hold: people still gather (the site's waiting room): the world stands ready and silent till lobby.begin()
    if (o.hold && !st.begun) {
      if (!st.heldSaid) { st.heldSaid = true; mark('held'); emit({ t: 'held' }); }
      return;
    }
    st.open = true; st.openAt = now; mark('open');
    if (ww) seenWorld();   // (the shorter limit counts from here)
    try { st.app.audio_veil?.(false); } catch (e) { /* an older build */ }
    log('open ' + Math.round(now - st.holdFrom) + ' ms after the first frame' + (st.veil ? ', still missing: ' + st.veil : '') + (st.loaded ? '' : ', before the engine\'s loaded'));
    if (!st.loaded && !cellMode) arrived();
    st.frozen = false;
    if (st.stood) { st.stood = false; seenWorld(); ww.postMessage({ type: 'resume' }); }
    const m = st.loadedMsg; st.loadedMsg = null;
    if (!m) st.told = true;
    emit(m || { t: 'loaded' });
    setTimeout(() => { hint.style.opacity = '0'; }, 9000);   // the keys' hint: from now, not from behind the loading screen
  }
  // c-settings IN-02c: the first connected gamepad — buttons as actions (through the map), the left stick walks, the
  // right stick looks; unplugging releases whatever it held
  function pollPad() {
    let p = null;
    try { const list = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of list) if (g && g.connected) { p = g; break; } } catch (e) { p = null; }
    // the phone's controls tab lists the pad rows only while a gamepad is there (said to the engine on a change)
    if (!!p !== pad.present) { pad.present = !!p; try { if (typeof wasmApi.input_pad_present === 'function') wasmApi.input_pad_present(pad.present); } catch (e) { /* older engine */ } }
    if (!p) { if (pad.held.size || pad.sx || pad.sy) padRelease(); return; }
    if (away) return;
    const dz = hs.v['ctl.pad_deadzone'] || 0.15;
    const ax = (v) => (Math.abs(v) < dz ? 0 : Math.sign(v) * (Math.abs(v) - dz) / (1 - dz));
    const nsx = ax(p.axes[0] || 0), nsy = -ax(p.axes[1] || 0);
    if (nsx !== pad.sx || nsy !== pad.sy) { pad.sx = nsx; pad.sy = nsy; publish(); }
    const lx = ax(p.axes[2] || 0), ly = ax(p.axes[3] || 0);
    if ((lx || ly) && !paused()) { try { st.app.add_look(lx * 14, ly * 14); } catch (e) { /* gone */ } }
    p.buttons.forEach((b, i) => {
      const raw = 'Pad' + i, was = pad.held.has(raw), is = !!(b && b.pressed);
      if (is === was) return;
      if (is) {
        const c = tr(raw);
        pad.held.set(raw, c);
        if (!c) return;
        if (c === 'KeyQ' && game && hs.v['ctl.guard_toggle']) guardOn = !guardOn;
        if (c === 'Mouse0') mouse.act = true; else if (c === 'Mouse2') mouse.use = true;
        else if (game && c !== 'KeyB') { try { if (st.app.game_key(c)) { if (menuOpen()) unlock(); } acts(); } catch (e) { /* not a game key */ } }
        if (!paused()) { if (c === 'KeyV') { third = !third; st.app.set_third_person(third); } if (c === 'KeyF' && mayFly) fly = !fly; if (c === 'KeyB') shopOrWardrobe(); }
        keys.add(c);
      } else {
        const c = pad.held.get(raw) || '';
        pad.held.delete(raw);
        if (c === 'Mouse0') mouse.act = false; else if (c === 'Mouse2') mouse.use = false; else if (c) keys.delete(c);
      }
      publish();
    });
  }
  function padRelease() {
    for (const c of pad.held.values()) { if (c === 'Mouse0') mouse.act = false; else if (c === 'Mouse2') mouse.use = false; else if (c) keys.delete(c); }
    pad.held.clear(); pad.sx = 0; pad.sy = 0; publish();
  }
  on(window, 'gamepaddisconnected', () => padRelease());
  settingsTick(performance.now());
  publish();
  on(document, 'visibilitychange', () => { pr.last = 0; st.app?.reset_frame_clock?.(); if (document.visibilityState === 'hidden') keepSpeed(); });
  on(window, 'pagehide', () => keepSpeed());
  // R-LATE-1216-02: long tasks (main thread > 50 ms: GC, shader compile/link, big uploads) for the hitch catcher; the
  // dev freeze line (Shift+F3) and window.__d37hitch() (the session's freezes, for agents and benches)
  try { const po = new PerformanceObserver((l) => { for (const e of l.getEntries()) st.longMs = (st.longMs || 0) + e.duration; }); po.observe({ type: 'longtask', buffered: false }); } catch (e) { /* no longtask API */ }
  window.__d37hitch = () => (st.app && typeof st.app.hitch_log === 'function' ? st.app.hitch_log() : '');
  function hitchBox() {
    if (st.hitchEl) { clearInterval(st.hitchT); st.hitchEl.remove(); st.hitchEl = null; return; }
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99999;padding:4px 8px;background:rgba(0,0,0,.6);color:#ffcc66;font:12px monospace;pointer-events:none';
    document.body.appendChild(el); st.hitchEl = el;
    const show = () => { try { el.textContent = (st.app && st.app.hitch_line && st.app.hitch_line()) || 'no freeze yet'; } catch (e) { el.textContent = ''; } };
    show(); st.hitchT = setInterval(show, 500);
  }
  st.raf = requestAnimationFrame(frame);

  // EP14-config live: the files again when the tab comes back and every o.config.poll ms (default 5 min); a changed
  // text is applied at once (LOOK keys; the RULE keys wait for the next world start)
  let polling = false;
  async function pollConfig() {
    if (polling || st.dead || !o.config || typeof wasmApi.config_apply !== 'function') return;
    polling = true;
    try {
      const got = await fetchLayers(o.config);
      if (st.dead) return;
      const json = layersJson(got);
      if (json === st.cfgJson) return;
      st.cfgLayers = got; st.cfgJson = json;
      const rep = applyConfig(false);
      if (ww) ww.postMessage({ type: 'config', config: json });
      if (rep && rep.rules_pending) log('config: RULE values changed — at the next start');
    } catch (e) { log('config poll: ' + String(e).slice(0, 100)); } finally { polling = false; }
  }
  st.pollConfig = pollConfig;
  if (o.config && o.config.poll !== 0) {
    on(document, 'visibilitychange', () => { if (document.visibilityState === 'visible') pollConfig(); });
    st.timers.push(setInterval(pollConfig, Math.max(30000, +o.config.poll || 300000)));
  }

  const handle = {
    state: st,
    send,
    // c-settings ST-04: the site's account values (bridge message `settings`): the text is loaded and kept here
    settings(text) {
      if (!hasSettings || typeof text !== 'string') return false;
      try { wasmApi.settings_load(text); localStorage.setItem(SKEY, wasmApi.settings_text()); } catch (e) { return false; }
      return true;
    },
    settingsText() { try { return hasSettings ? wasmApi.settings_text() : ''; } catch (e) { return ''; } },
    // the player's game as bytes (bridge::SaveV1); empty when the engine is gone
    save() { try { return st.app && !st.dead ? st.app.save() : new Uint8Array(0); } catch (e) { return new Uint8Array(0); } },
    stats() { try { return st.app ? JSON.parse(st.app.stats()) : null; } catch (e) { return null; } },
    // EP7: the game's numbers (items, parts, saves...; null without a game layer)
    gameStats() { try { return st.app && game ? JSON.parse(st.app.game_stats()) : null; } catch (e) { return null; } },
    hitchStats() { return st.app?.hitch_stats ? JSON.parse(st.app.hitch_stats()) : []; },
    // a DOM sheet over the world (chat, menu): the keys stop reaching the game
    // (the page took the game's keys, as the Studio does when he stops playing: the wardrobe is a window of the game and goes with it.
    // The camera and the panel follow the engine's own word; said at once too, for a page that stops the frames in the same breath)
    // a page that takes Esc before the engine asks here first: true = the wardrobe was open and is shut now
    closeWardrobe() { return !studio && closeWardrobe(); },
    input(enabled) { st.inputOn = !!enabled; try { st.app?.set_measure?.(!!enabled); } catch (e) { /* an engine that is gone */ } if (!enabled) { if (!studio) closeWardrobe(); releaseAll(); unlock(); } else publish(); },
    pause() { if (st.paused || st.dead) return; st.paused = true; pr.last = 0; if (ww) ww.postMessage({ type: 'pause' }); keys.clear(); publish(); try { st.app && st.app.audio_park(true); } catch (e) { /* no sound */ } cancelAnimationFrame(st.raf); st.raf = 0; unlock(); },
    // W9 keys: the pictures F2 took this run (newest last, at most 8; Blob PNG)
    shots() { return st.shots.slice(); },
    // W9 keys: the game's pause menu (the page opens it e.g. when its own sheet closes)
    // R-LATE-1212-03: numbers for the site's FPS counter / «Производительность» (read-only; the ring is live — copy what you keep)
    perf() {
      let preset = '', text = '';
      try { preset = hasSettings ? String(wasmApi.settings_preset()) : ''; text = hasSettings ? String(wasmApi.settings_text()) : ''; } catch (e) { /* older engine */ }
      const base = /^gfx\.base\s*=\s*([a-z]+)/m.exec(text);
      return { ring: pr, fps: st.fps, backend: st.backend, w: canvas.width, h: canvas.height, cw: canvas.clientWidth, ch: canvas.clientHeight,
        scale: renderScale(), dyn: hs.dyn.k, v: Object.assign({}, hs.v), preset, base: base ? base[1] : '', touch: !!touch, quality: o.quality || '',
        loaded: !!st.loaded, paused: !!st.paused, gamePaused: !!paused(), canSet: hasSettings && typeof wasmApi.settings_set === 'function' };
    },
    // R-LATE-1212-03: one settings value through the engine's own settings (kept in localStorage like a menu change)
    setting(id, value) {
      if (!hasSettings || typeof wasmApi.settings_set !== 'function' || st.dead) return false;
      let ok = false;
      try { ok = !!wasmApi.settings_set(String(id), +value); } catch (e) { return false; }
      try { settingsTick(performance.now()); } catch (e) { /* applied on the next tick */ }
      return ok;
    },
    pauseMenu(on) { if (game && st.app && !st.dead) { try { st.app.game_pause(!!on); if (on) unlock(); publish(); } catch (e) { /* gone */ } } },
    // tests: force a crash — 'page' (a panic in the page's wasm), 'worker' (a panic in the world Worker), 'kill' (the
    // Worker terminated without a word: the watchdog notices)
    debugCrash(kind) { if (kind === 'page') st.debugPanic = true; else if (kind === 'worker' && ww) ww.postMessage({ type: 'debug_panic' }); else if (kind === 'kill' && ww) { try { ww.terminate(); } catch (e) { /* gone */ } } },
    config() { return st.config; },
    // ep36 arena editor: the engine's own checker ({ok, error, warnings, hash, counts}); runMode = check, then the file
    // goes to the engine and the round restarts with it (solo; no page reload). A refused file is not sent.
    checkMode(text) { return CHECK(text); },
    runMode(text) { const r = CHECK(text); if (r.ok && st.app && !st.dead) { const a = run(MODE_CMD(text)); if (typeof a === 'string' && /^отказ/.test(a)) return { ok: false, error: a.slice(0, 300) }; } return r; },
    // c-studio (EDITOR_ONE S7 / S8): a «Студия 3D» world on the engine (scene 'studio', game/sys/studio). check(text) — the
    // engine's gate report {ok, fits, needs, missing, …} (fits = every need is on this engine); load(text) — the world (the
    // site's own snapshot JSON) into the edit view; cam(eye, at) — the editor's camera (studio units); play() / stop();
    // cmd(list) — the scripts' commands of this frame (the engine re-checks each with the site's rules, ≤ 4000 a tick);
    // quit(). Its page lines come as onMessage {t:'mode', data:{kind:'studio', ev, …}}.
    studio: {
      ok() { return typeof wasmApi.studio_check === 'function'; },
      check(text) { try { return JSON.parse(wasmApi.studio_check(String(text))); } catch (e) { return { ok: false, fits: false, error: 'движок не ответил: ' + String(e).slice(0, 120) }; } },
      load(text) { return st.app && !st.dead ? run('game studio file ' + B64(text)) : 'отказ: нет движка'; },
      cam(e, a) { if (!st.app || st.dead) return; const n = (v) => (Number.isFinite(+v) ? Math.max(-4999, Math.min(4999, +v)) : 0).toFixed(3); run('game studio cam ' + [e[0], e[1], e[2], a[0], a[1], a[2]].map(n).join(' ')); },
      play() {
        if (!st.app || st.dead) return 'отказ: нет движка';
        const r = run('game studio play');
        if (STUDIO_OLD_CAM) {
          // the zoom: to the far end, then back to OLD_CAM_ZOOM (each wheel step × 0.88; the far end is 2.2); the look
          try { st.app.zoom_by(-100); st.app.zoom_by(Math.log(OLD_CAM_ZOOM / 2.2) / Math.log(0.88)); } catch (e) { /* older build */ }
          try { const [, pitch] = Array.from(st.app.look_deg()); turn(0, (pitch - OLD_CAM_PITCH) / 0.08); } catch (e) { /* the look stays */ }
        }
        return r;
      },
      stop() { return st.app && !st.dead ? run('game studio stop') : 'отказ: нет движка'; },
      cmd(list) { if (!st.app || st.dead || !list || !list.length) return; for (let i = 0; i < list.length; i += 4000) run('game studio cmd ' + B64(JSON.stringify(list.slice(i, i + 4000)))); },
      // lane S: the page's host side (the mode rules: spawn, freeze, hurt, take, add, destroy, deadfor, setspawn, npcpush —
      // game/sys/studio apply_host), [E] on the part in reach (a held prompt done, the page's button) and a click along the look
      host(list) { if (!st.app || st.dead || !list || !list.length) return; for (let i = 0; i < list.length; i += 256) run('game studio host ' + B64(JSON.stringify(list.slice(i, i + 256)))); },
      use() { if (st.app && !st.dead) run('game studio use'); },
      click() { if (st.app && !st.dead) run('game studio click'); },
      quit() { if (st.app && !st.dead) run('game studio quit'); },
      hud(on) { try { st.app && !st.dead && st.app.set_game_hud(!!on); } catch (e) { /* older build */ } },
    },
    // NET_JOIN (d37-core/spec/NET_JOIN.md): sessions of the game modes on our d37-server. server = 'ws://host:7377'
    // (or wss:// behind the TLS proxy); the HTTP list is the same host. The engine emits {t:'mode', data:{kind:
    // 'presence'|'meta', …}} messages: presence = where the player is / can friends join; meta = records,
    // achievements, XP, season goals (the site's server decides any coins).
    lobby: {
      httpOf(server) { return String(server).replace(/^ws(s?):\/\//, 'http$1://').replace(/\/+$/, ''); },
      async list(server, game) { const r = await fetch(handle.lobby.httpOf(server) + '/sessions' + (game ? '?game=' + encodeURIComponent(game) : ''), { cache: 'no-store' }); return r.json(); },
      async quick(server, game) { const r = await fetch(handle.lobby.httpOf(server) + '/quick?game=' + encodeURIComponent(game), { cache: 'no-store' }); return r.json(); },
      join(server, game, id, nick) { if (!st.app || st.dead) return false; st.app.join_session(String(server), String(game), String(id), String(nick || '')); return true; },
      joinCode(server, code, nick) { if (!st.app || st.dead) return false; st.app.join_code(String(server), String(code), String(nick || '')); return true; },
      async quickPlay(server, game, nick) { const q = await handle.lobby.quick(server, game); handle.lobby.join(server, game, q.id, nick); return q; },
      // host powers (the server takes them from the session's host only): meta(vis, mode, map, ages, name), limit(n), kick(peer)
      meta(game, vis, mode, map, ages, name) { return run('game ' + game + ' lobby meta ' + [vis || 'open', mode || game, map || '-', ages || 'all', String(name || '').replace(/[;\s]+/g, '_')].join(' ')); },
      limit(game, n) { return run('game ' + game + ' lobby limit ' + (n | 0)); },
      kick(game, peer) { return run('game ' + game + ' kick ' + (peer | 0)); },
      // a word to the room's vote: 'yes' | 'no' | 'kick <person>' | 'giveup' | 'map <n>' | 'again' | 'pause' | 'go'; what the room says is state().votes
      vote(game, w) { return /^[a-z]+( \d{1,9})?$/.test(w) ? run('game ' + game + ' vote ' + w) : 'отказ: такого слова нет'; },
      // a line for everybody in the room (d37_room::talk); what is said comes as {t:'mode', data:{kind:'talk', …}}. In hex: the text may hold any sign
      talk(game, text) { return run('game ' + game + ' talk ' + Array.from(new TextEncoder().encode(String(text).slice(0, 240)), (b) => b.toString(16).padStart(2, '0')).join('')); },
      // where they have their heads on the picture: person, x, y (0..1), metres, again and again
      heads() { try { return st.app && !st.dead && typeof st.app.talk_heads === 'function' ? st.app.talk_heads() : null; } catch (e) { return null; } },
      // the waiting room: start({ hold: true }) loads the world and says {t:'held'} when it stands; begin() lets it go on (said
      // before that, the world opens as soon as it stands)
      begin() { st.begun = true; },
      // the host, before anybody is in the room: another map (`picks` of games.json) and settings (its `opts`): open('klet2', { map: 2, opts: { bots: 4 } })
      open(game, o = {}) {
        const w = Object.entries(o.opts || {}).filter(([k, v]) => /^\w{1,24}$/.test(k) && Number.isFinite(+v)).map(([k, v]) => k + ' ' + +v);
        if (o.map != null) w.unshift('map ' + (o.map | 0));
        return w.length ? run('game ' + game + ' open ' + w.join(' ')) : '';
      },
      // my side and look (ids of games.json `teams`, `looks`), said for me as soon as I am in the room; a taken side: the no is
      // on the screen, and state().votes.men says which side I have
      wish(game, o = {}) {
        const w = [['side', o.team], ['look', o.look]].filter(([, v]) => /^\w{1,24}$/.test(String(v ?? ''))).map((x) => x.join(' '));
        return w.length ? run('game ' + game + ' wish ' + w.join(' ')) : '';
      },
      // the host gives the room to somebody (state().votes.men[].id)
      give(game, person) { return run('game ' + game + ' host ' + (person | 0)); },
      // who steers what: 'give <person> <parts, 0 = all> <seconds, 0 = till taken back>' | 'share <person> <parts>' | 'back' | 'away' |
      // 'friend <person>' | 'take <person>' | 'leave <person>'; what the room says is state().votes: hands, parts, friend, body
      hands(game, w) { return /^[a-z]+( \d{1,5}){0,3}$/.test(w) ? run('game ' + game + ' hands ' + w) : 'отказ: такого слова нет'; },
      state() { try { const s = st.app && st.app.mode_state(); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
      rejoinKey(k) { try { st.app && st.app.set_rejoin_key(k >>> 0); } catch (e) { /* older build */ } },
      leave(game) { if (game) run('game ' + game + ' quit'); try { st.app && st.app.leave(); } catch (e) { /* gone */ } },
    },
    // NET_JOIN §6 P2P (d37-core/spec/NET_JOIN.md): a session with NO game server. The page owns the WebRTC data channels
    // (ordered, reliable) and its signalling; the engine orders the room on the host's page and follows it elsewhere.
    // tag = this page's random id; link = the page's number for one remote page (a data channel). onSend(fn(link,
    // bytes)) — send these bytes on that link as one message; onEvent(fn(ev)) — {ev:'role', role:'host'} (this page
    // hosts now: a migration), {ev:'connect', tag, peer} (the room's new host: open a channel to it), {ev:'drop'},
    // {ev:'closed', why}. state() — {role, me, host, hostTag, code, people, migrations, desync} (null without a room).
    net: {
      ok() { return !!(st.app && typeof st.app.p2p_start === 'function'); },
      host(game, code, nick, tag) { if (!st.app || st.dead) return false; st.app.p2p_start(String(game), String(code), String(nick || ''), String(tag), ''); return true; },
      join(game, code, nick, tag, hostTag) { if (!st.app || st.dead) return false; st.app.p2p_start(String(game), String(code), String(nick || ''), String(tag), String(hostTag)); return true; },
    // 24.12: which planet this page plays (a save without the game in it: seed, planet, start; about 200 bytes). It goes to a friend
    // before he joins: his page starts with it as its `save` and without `join`, then he stands on the host's planet and not on the code's
    card() { try { return st.app && !st.dead && typeof st.app.planet_card === 'function' ? st.app.planet_card() : new Uint8Array(0); } catch (e) { return new Uint8Array(0); } },
    // lane N (N4): host the MAIN WORLD as a host-authority room (this engine runs the room's world; friends join with join())
    worldOk() { return !!(st.app && typeof st.app.p2p_host_world === 'function'); },
    hostWorld(game, code, nick, tag) { if (!st.app || st.dead || typeof st.app.p2p_host_world !== 'function') return false; st.app.p2p_host_world(String(game), String(code), String(nick || ''), String(tag)); return true; },
      peerJoined(link, tag) { try { st.app && st.app.p2p_link_up(link >>> 0, String(tag)); } catch (e) { /* gone */ } },
      peerLeft(link) { try { st.app && st.app.p2p_link_down(link >>> 0); } catch (e) { /* gone */ } },
      deliver(link, bytes) { try { st.app && st.app.p2p_deliver(link >>> 0, bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)); } catch (e) { /* gone */ } },
      // a quick channel stands beside this link (unordered, no repeats): from now on the engine marks what may go over it (onSend's third word)
      quickUp(link) { handle.net.deliver(link, Uint8Array.of(0x51)); },
      failed(tag) { try { st.app && st.app.p2p_failed(String(tag)); } catch (e) { /* gone */ } },
      onSend(fn) { st.p2pSend = fn; },
      onEvent(fn) { st.p2pEvent = fn; },
      state() { const s = handle.lobby.state(); return s && s.p2p ? s.p2p : null; },
      leave(game) { handle.lobby.leave(game); },
    },
    resume() { if (!st.paused || st.dead) return; st.paused = false; st.app?.reset_frame_clock?.(); seenWorld(); if (ww && st.frames > 0 && !st.stood) ww.postMessage({ type: 'resume' }); try { st.app && st.app.audio_park(false); } catch (e) { /* no sound */ } last = performance.now(); if (!st.raf) st.raf = requestAnimationFrame(frame); },
    // everything this start made goes away: the frame loop, listeners, Workers, the GPU device (free), the DOM
    dispose() {
      if (st.disposed) return;
      st.disposed = true; st.dead = true; boxEye?.disconnect();
      voice.stop();
      cancelAnimationFrame(st.raf); st.raf = 0;
      for (const t of st.timers) clearInterval(t);
      st.timers.length = 0;
      unlock();
      if (kb) { try { kb.unlock(); } catch (e) { /* not locked */ } }
      for (const [t, ev, f, opt] of st.listeners) t.removeEventListener(ev, f, opt);
      st.listeners.length = 0;
      for (const s of st.pool) { try { s.w.terminate(); } catch (e) { /* gone */ } }
      st.pool.length = 0;
      if (ww) { try { ww.terminate(); } catch (e) { /* gone */ } ww = null; st.worldWorker = null; }
      st.trees?.stop();
      st.people?.stop();
      const a = st.app; st.app = null;
      // the game's sound stops with the game (it lives outside the app object and would keep playing on the site)
      try { a && a.audio_close(); } catch (e) { /* no sound */ }
      try { a && a.free(); } catch (e) { /* already freed */ }
      sweepShaders();
      // c-studio R2 GPU_FREE: the device's memory now, not whenever the garbage collector runs
      if (gpuFree(o)) {
        for (const d of st.gpuDevices || []) { try { d.destroy(); } catch (e) { /* gone */ } }
        st.gpuDevices = [];
        try { const gl = canvas.getContext('webgl2'); const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { /* no GL context */ }
        canvas.width = 1; canvas.height = 1;
      }
      for (const e of made) e.remove();
      made.length = 0;
    },
  };
  return handle;
}
