// Terrain opens the scene. Once it is visible, give vegetation a regular turn
// even when the terrain queue never empties during flight.
export function terrainWorkerCount(cores, touch, separateWorld, configured = 4) {
  // Leave room for rendering and, when active, the simulation thread.
  const available = Math.max(1, cores - (separateWorld ? 2 : 1));
  return Math.max(0, Math.min(configured, touch ? 2 : 4, available));
}

// The terrain builders receive the drainage graph independently of main-thread GPU setup.
export function terrainHydroPorts(pool) {
  return pool.map(slot => {
    const { port1, port2 } = new MessageChannel();
    slot.hydroPort = port2;
    return port1;
  });
}

// ── page-sharp 24.12: the ring round the player comes first
// The engine asks for the pieces of ground biggest first, and first of all for the whole sides of the planet, 11 s of work each on a full PC (up
// to 18 s) against 0.02 to 0.05 s for a piece of the land: every Worker sat on them while the land round the feet waited (measured 24.12: 480
// pieces waiting, the number still for 7 s with four Workers and 20 s with two). So while a world opens, the page takes the pieces of the ring
// first and the whole sides last. Between them the engine's order rules: its coarse pieces stand in for the far land while that gets finer,
// without them it has holes. When nothing is missing any more the ring steps aside.
// The engine asks for the sides only with its whole view: a world that opens with a short first cut under the feet asks for them after `loaded`,
// one without it (Kolesoboy, the large planet) from the start, and its `loaded` waits for all of them: `whole` says so to the page.
// A piece's number is (side * 32 + level) << 40 | i << 20 | j (d37-planet cube.rs `key`); the bytes of a finished one begin with its number, its
// centre (three f64) and its radius (f32).
export const RING_M = 300;
const pieceOf = (lo, hi) => ({ f: hi >>> 13, l: (hi >>> 8) & 31, i: (((hi & 255) << 12) | (lo >>> 20)) >>> 0, j: lo & 0xFFFFF });
const wordsOf = (f, l, i, j) => [(((i & 0xFFF) << 20) | j) >>> 0, (((f * 32 + l) << 8) | (i >>> 12)) >>> 0];
export function nearRing(app, metres = RING_M) {
  const came = new Set();
  let near = null, fixed = false, done = false, whole = false, finest = { l: -1, r: 0, at: new Map() };
  const id = (lo, hi) => hi * 4294967296 + lo;
  const push = app.push_chunk.bind(app);
  // the finest pieces, wanted or here, lie under the feet: they say where the ring is
  function see(lo, hi, r) {
    const p = pieceOf(lo, hi);
    if (fixed || p.l < 4 || p.l < finest.l) return;
    if (p.l > finest.l) finest = { l: p.l, r: 0, at: new Map() };
    if (r > 0) finest.r = finest.r ? Math.min(finest.r, r) : r;
    finest.at.delete(id(lo, hi)); finest.at.set(id(lo, hi), p);
    if (finest.at.size > 64) finest.at.delete(finest.at.keys().next().value);   // the feet moved on: the newest ones count
    near = null;
  }
  // every piece comes in through this one call, whoever built it
  app.push_chunk = (bytes, ms) => {
    if (!done && bytes.byteLength >= 36) {
      const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), lo = v.getUint32(0, true), hi = v.getUint32(4, true);
      came.add(id(lo, hi)); see(lo, hi, v.getFloat32(32, true));
    }
    return push(bytes, ms);
  };
  // The ring: every piece that can cover the ground within `metres` of the feet, and the sisters of those pieces: without them a hole gapes
  // beside the fine ground. No finest piece has come yet = its size is not known: six pieces to every side.
  function find() {
    if (near || done || finest.l < 4) return !!near;
    const all = [...finest.at.values()], { f } = all.at(-1), own = all.filter((p) => p.f === f), mid = (k) => own.reduce((a, p) => a + p[k], 0) / own.length;
    const n = finest.r ? Math.max(1, Math.min(12, Math.ceil(metres / (finest.r * 1.41)))) : 6, ci = Math.round(mid('i')), cj = Math.round(mid('j'));
    near = new Map();
    let at = new Map();
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) if (i >= 0 && j >= 0 && i < 2 ** finest.l && j < 2 ** finest.l) at.set((i >> 1) + ',' + (j >> 1), [i >> 1, j >> 1]);
    for (let l = finest.l; l > 0; l--) {
      const up = new Map();
      for (const [i, j] of at.values()) {
        for (let q = 0; q < 4; q++) { const [lo, hi] = wordsOf(f, l, i * 2 + (q & 1), j * 2 + (q >> 1)); near.set(id(lo, hi), [lo, hi]); }
        up.set((i >> 1) + ',' + (j >> 1), [i >> 1, j >> 1]);
      }
      at = up;
    }
    return true;
  }
  return {
    // the whole view is wanted: he stands here. From now on the ring stays where it is
    open() { if (!app.chunk_selected || !find()) return false; fixed = true; return true; },
    get known() { return fixed; },
    get whole() { return whole; },
    // pieces of the ring the engine wants and does not have
    left() {
      if (!near || done) return 0;
      let n = 0;
      for (const [k, [lo, hi]] of near) if (!came.has(k) && app.chunk_selected(lo, hi)) n++;
      return n;
    },
    finish() { done = true; near = null; came.clear(); finest.at.clear(); },
    // up to `max` jobs, as take_chunk_jobs gives them
    take(max) {
      if (done || !app.abandon_chunk || max < 1) return app.take_chunk_jobs(max);
      const all = app.take_chunk_jobs(4096), list = [];
      for (let i = 0; i + 1 < all.length; i += 2) list.push([all[i], all[i + 1], id(all[i], all[i + 1])]);
      if (!fixed) for (const [lo, hi] of list) if (((hi >>> 8) & 31) >= finest.l) see(lo, hi, 0);
      find();
      const first = [], rest = [], sides = [];
      for (const p of list) ((p[1] >>> 8 & 31) === 0 ? sides : near && near.has(p[2]) ? first : rest).push(p);
      whole ||= sides.length > 0;
      const line = [...first, ...rest, ...sides], out = [];
      for (const [lo, hi] of line.slice(0, max)) out.push(lo, hi);
      // what is not taken goes back in the same order (abandon_chunk puts a piece at the head of the queue)
      for (let i = line.length - 1; i >= max; i--) app.abandon_chunk(line[i][0], line[i][1]);
      return Uint32Array.from(out);
    },
  };
}

export function planetJobs(app, pool, ring) {
  let rows;
  let chunkDispatches = 0;
  let nextChunkJob = 0;
  let plants = true;   // tiles of plants may still wait in the engine's queue (it gave as many as it was asked for)

  function scatter(idle, offset, max) {
    if (max <= 0) return 0;
    rows ??= Array.from(app.scatter_rows());
    if (!rows.length) { plants = false; return 0; }   // this scene has none, or the engine lays them itself
    const jobs = app.take_scatter_jobs(max);
    const count = jobs.length / 5;
    plants = count >= max;
    for (let i = 0; i < count; i++) {
      const slot = idle[offset + i];
      slot.busy = true;
      slot.scatter = true;
      slot.w.postMessage({ type: 'scatter', w: Array.from(jobs.subarray(i * 5, i * 5 + 5)), rows });
    }
    if (count > 0) chunkDispatches = 0;
    return count;
  }

  // `plantsFirst`: the ring round the player stands and he does not see it yet: the plants' tiles (the wood on the horizon) go before the far ground
  const dispatch = (idle, loaded, plantsFirst = false) => {
    app.set_dig_background?.(pool.some(slot => slot.ready && !slot.dead));
    if (loaded && app.chunk_selected) {
      for (const slot of pool) {
        const job = slot.chunk;
        if (job && !job.cancelled && !slot.dead && !app.chunk_selected(job.lo, job.hi)) {
          job.cancelled = true;
          slot.w.postMessage({ type: 'cancel-chunk', ticket: job.ticket });
        }
      }
    }
    if (!idle.length) return;
    // cell-speed: a picture covers the planet (the cell): half of the Workers get it ready, the others leave the device to the picture
    if (app.planet_behind?.()) {
      const room = Math.max(1, pool.length >> 1) - pool.filter(slot => slot.busy && !slot.dead).length;
      if (room <= 0) return;
      idle = idle.slice(0, room);
    }
    // Independent cave bricks can be meshed together. Reserve a lane for surface chunks
    // while other terrain workers keep streaming the visible world.
    const caveLimit = Math.max(1, pool.filter(slot => slot.ready && !slot.dead).length >> 1);
    let caves = loaded ? caveLimit - pool.filter(slot => slot.digTicket !== undefined && !slot.dead).length : 0;
    let assigned = 0;
    const available = Math.max(1, idle.length - 1);
    while (caves > 0 && assigned < available) {
      const job = app.take_dig_job?.();
      if (!job?.length) break;
      const slot = idle[assigned++];
      slot.digTicket = new DataView(job.buffer, job.byteOffset, job.byteLength).getUint32(0, true);
      slot.busy = true;
      slot.w.postMessage({ type: 'dig', ticket: slot.digTicket, bytes: job.buffer }, [job.buffer]);
      caves--;
    }
    idle = idle.slice(assigned);
    if (!idle.length) return;
    let room = loaded
      ? Math.max(1, plantsFirst ? pool.length : pool.length >> 1) - pool.filter(slot => slot.busy && slot.scatter && !slot.dead).length
      : 0;
    const reserve = plantsFirst ? idle.length : idle.length > 1 ? idle.length - 1 : Number(chunkDispatches >= 3);
    const first = scatter(idle, 0, Math.min(reserve, room));
    room -= first;

    const jobs = ring ? ring.take(idle.length - first) : app.take_chunk_jobs(idle.length - first);
    const count = jobs.length / 2;
    for (let i = 0; i < count; i++) {
      const slot = idle[first + i];
      slot.busy = true;
      const job = { ticket: ++nextChunkJob, lo: jobs[i * 2], hi: jobs[i * 2 + 1] };
      slot.chunk = job;
      slot.w.postMessage({ type: 'chunk', ...job });
    }
    chunkDispatches = Math.min(3, chunkDispatches + count);
    scatter(idle, first + count, Math.min(idle.length - first - count, room));
  };
  dispatch.plantsLeft = () => pool.some(slot => !slot.dead) && (plants || pool.some(slot => slot.busy && slot.scatter && !slot.dead));
  return dispatch;
}

export function finishChunkJob(app, slot, message) {
  const job = slot.chunk;
  if (!job || (message && message.ticket !== job.ticket)) return;
  slot.chunk = null;
  slot.busy = false;
  if (message?.bytes && (!job.cancelled || app.chunk_selected(job.lo, job.hi))) {
    app.push_chunk(new Uint8Array(message.bytes), message.ms);
  } else {
    app.abandon_chunk?.(job.lo, job.hi);
  }
}

export function finishDigJob(app, slot, message) {
  const ticket = slot.digTicket;
  if (ticket === undefined || (message && message.ticket !== ticket)) return;
  slot.digTicket = undefined;
  slot.busy = false;
  if (!message?.bytes) slot.dead = true;
  app.push_dig_result(ticket, message?.bytes ? new Uint8Array(message.bytes) : new Uint8Array(0));
}

// trees-now (23.12, R-LATE-1223-27a: the browser had the older trees with red-brown root spikes, because a full-grown oak takes a tenth of
// a second to grow): the trees are grown and laid in Workers of their own (forests/away.rs), each with its own copy of the
// engine; the world only says what it needs. `world`: a WorldWorker or a D37Web (tree_hands, tree_job, tree_made, tree_broke).
// Rollback (one line): TREE_HANDS = 0 - the world makes them itself, a level now and then in its tick.
const TREE_HANDS = 2;
const IN_HAND = 2;      // one being made and one waiting, so a hand never stands idle while the world ticks
const NEW_HANDS = 4;    // so many Workers may end over a tree before the world does without them
export function treeHands(module, touch) {
  const cores = navigator.hardwareConcurrency || 2;
  const count = Math.min(TREE_HANDS, touch || cores < 8 ? 1 : 2);
  const stats = { hands: 0, jobs: 0, ms: 0, worst: 0, bytes: 0, broke: 0 };
  let world = null, spare = NEW_HANDS;
  const hands = [];
  const gone = (h) => {
    if (hands[h.i] !== h) return;
    try { h.w.terminate(); } catch (e) { /* gone */ }
    // (the tree it broke over is not asked for again, the one that waited behind it goes to the next hand)
    stats.broke++;
    if (h.jobs.length) world?.tree_broke(h.jobs.shift());
    const left = h.jobs;
    hands[h.i] = undefined;
    if (spare-- > 0) start(h.i, left);
    else if (hands.every((x) => !x)) { stats.hands = 0; world?.tree_hands(0); }
    else { for (const j of left) world?.tree_broke(j); }
  };
  const give = (h) => {
    if (!world || !h.ready) return;
    while (h.jobs.length < IN_HAND) {
      const job = world.tree_job(h.i);
      if (!job.length) return;
      h.jobs.push(job);
      h.w.postMessage({ type: 'tree', job });
    }
  };
  function start(i, again = []) {
    let w;
    try { w = new Worker(new URL('./d37-terrain-worker.js', import.meta.url), { type: 'module' }); } catch (e) { spare = 0; return; }
    const h = { i, w, ready: false, jobs: again };
    hands[i] = h;
    w.onmessage = ({ data: m }) => {
      if (m.type === 'tree-ready') {
        h.ready = true;
        for (const job of h.jobs) w.postMessage({ type: 'tree', job });
        give(h);
      } else if (m.type === 'tree') {
        h.jobs.shift();
        stats.jobs++; stats.ms += m.ms; stats.worst = Math.max(stats.worst, m.ms); stats.bytes += m.bytes.byteLength;
        world?.tree_made(new Uint8Array(m.bytes));
        give(h);
      } else if (m.type === 'error') { console.warn('d37 trees:', m.error); gone(h); }
    };
    w.onerror = (e) => { try { e.preventDefault(); } catch (er) { /* old event */ } gone(h); };
    w.postMessage({ type: 'grow', module });
  }
  return {
    stats,
    // the world is there (before its first tick, so its first wood is not grown inside it); an engine without the doors: nothing
    serve(w) {
      if (!count || typeof w?.tree_hands !== 'function' || typeof Worker === 'undefined') return;
      if (!hands.length) for (let i = 0; i < count; i++) start(i);
      stats.hands = hands.filter(Boolean).length;
      if (stats.hands) { world = w; world.tree_hands(stats.hands); }
    },
    pump() { if (world) for (const h of hands) if (h) give(h); },
    stop() { world = null; for (const h of hands) try { h?.w.terminate(); } catch (e) { /* gone */ } hands.length = 0; },
  };
}

// anime 28.12: the drawn characters (d37-app figure/anime.rs) are made in a Worker with an engine of its own, some seconds each;
// until then a person is drawn as before. The Worker begins with the first one asked for and ends when none was for a while: its
// memory is needed only then.
export function characterHand(module, app) {
  const stats = { made: 0, ms: 0, worst: 0, landMs: 0, broke: 0 };
  let w = null, job = null, ready = false, rest = 0;
  const end = () => { clearTimeout(rest); try { w?.terminate(); } catch (e) { /* gone */ } w = null; ready = false; };
  const land = (bytes) => {
    job = null;
    const t = performance.now();
    if (!app.anime_made(bytes)) stats.broke++;
    stats.landMs = Math.max(stats.landMs, performance.now() - t);
    clearTimeout(rest);
    rest = setTimeout(() => { if (!job) end(); }, 20000);
  };
  const broke = (why) => { console.warn('d37 characters:', why); end(); if (job) land(new Uint8Array(0)); };
  const start = () => {
    try { w = new Worker(new URL('./d37-terrain-worker.js', import.meta.url), { type: 'module' }); } catch (e) { broke(e); return; }
    w.onmessage = ({ data: m }) => {
      if (m.type === 'tree-ready') { ready = true; if (job) w.postMessage({ type: 'tree', job }); }
      else if (m.type === 'tree') { stats.made++; stats.ms += m.ms; stats.worst = Math.max(stats.worst, m.ms); land(new Uint8Array(m.bytes)); }
      else if (m.type === 'error') broke(m.error);
    };
    w.onerror = (e) => { try { e.preventDefault(); } catch (er) { /* old event */ } broke(e.message); };
    w.postMessage({ type: 'grow', module });
  };
  return {
    stats,
    pump() {
      if (job || typeof app.anime_job !== 'function' || typeof Worker === 'undefined') return;
      const j = app.anime_job();
      if (!j.length) return;
      job = j;
      if (!w) start(); else if (ready) w.postMessage({ type: 'tree', job });
    },
    stop() { job = null; end(); },
  };
}
