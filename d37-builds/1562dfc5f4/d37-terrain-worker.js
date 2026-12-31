// d37-terrain-worker.js — a build Worker of the D37 web build: its own instance of the engine's wasm and one
// builder — a terrain column mesher (flat scenes) or a planet chunk builder (the planet).
// Messages: {type:'init', scene, planet, module?} -> {type:'ready'} (module: a compiled WebAssembly.Module);
//   {type:'job', cx, cz, lo, hi} -> {type:'done', cx, cz, lo, hi, bytes, ms};
//   {type:'chunk', lo, hi} -> {type:'chunk', bytes, ms}   (bytes is transferred, not copied);
//   {type:'ground', index, size} -> {type:'ground', bytes, ms}   (one ground material layer: from its CC0 set's two PNGs
//   beside the page (materials/cc0/<stem>_albedo.png, _surface.png; ep15-look L2), else made by code);
//   {type:'scatter', w, rows} -> {type:'scatter', w, bytes, ms}   (fly-hitch: one scatter LOD tile; w = the job's
//   5 words from take_scatter_jobs, rows = scatter_rows(); the builder is made on the first job).
//   {type:'bake-chars', module?} -> {type:'chars', bytes, ms}   (freeze-fix, site 03.12: the characters' heavy half —
//   atlases + skinned meshes with the hair weights — for the page's `set_baked_characters`; bytes = null: no such export);
//   {type:'bake-icons', module?} -> {type:'chars', bytes, ms}   (the game's icon atlas RGBA for `set_baked_icons`);
//   {type:'grow', module?} -> {type:'tree-ready'}; {type:'tree', job} -> {type:'tree', bytes, ms}   (one piece of a grown
//   tree: planet-jobs.js treeHands);
//   {type:'bake-trees', size, module?} -> {type:'chars', bytes, ms}   (the near trees' leaf and bark pictures for `set_baked_trees`).
import init, { ColumnWorker, PlanetWorker, D37_GLUE_BUILD, ground_layer, ground_layer_cc0, ground_layer_cc0_stem } from './d37_web.js';
// freeze-fix: the optional exports (an older engine build has no bake_characters: the page then bakes them itself)
import * as api from './d37_web.js';

let mesher = null, builder = null, scatter = null, sceneText = '';
let chunkCache = null, writeTimer = 0, writing = false, batches = 0;
const chunkWrites = [];
let cancelHydro, activeChunk;
const CHUNK_STORE = 'chunks';
const CHUNK_LIMIT = 2048;
const CHUNK_BYTES_LIMIT = 96 * 1024;
const READ_TIMEOUT_MS = 120;
const pending = [];

// first-start 28.12: the pictures our code makes the same way at every visit (the ground's layers, the trees' leaves and barks: some 80 MB,
// ten and more seconds of the free cores at the start of every game) are kept for the next one. The key holds the engine's build, the rows of
// other builds go. No store, no room, or a slow disk: they are made, as before. Rollback (one line): MADE_KEPT = false.
const MADE_KEPT = true;
const MADE_READ_MS = 2000, MADE_WRITE_MS = 3000;
let madeDb = null;
const within = (p, ms) => Promise.race([p, new Promise((resolve) => setTimeout(resolve, ms, null))]).catch(() => null);
function madeStore() {
  if (!MADE_KEPT || typeof D37_GLUE_BUILD !== 'string' || !D37_GLUE_BUILD) return Promise.resolve(null);
  return madeDb ||= new Promise((resolve) => {
    const request = indexedDB.open('d37-made', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('made');
    request.onsuccess = () => {
      const db = request.result, mine = D37_GLUE_BUILD + '/';
      db.onversionchange = () => db.close();
      resolve(db);
      const store = db.transaction('made', 'readwrite').objectStore('made'), keys = store.getAllKeys();
      keys.onsuccess = () => { for (const k of keys.result) if (!String(k).startsWith(mine)) store.delete(k); };
    };
    request.onerror = request.onblocked = () => resolve(null);
  }).catch(() => null);
}
const madeRead = (name) => within(madeStore().then((db) => db && new Promise((resolve) => {
  const request = db.transaction('made').objectStore('made').get(D37_GLUE_BUILD + '/' + name);
  request.onsuccess = () => resolve(request.result instanceof Uint8Array && request.result.length ? request.result : null);
  request.onerror = () => resolve(null);
})), MADE_READ_MS);
const madeKeep = (name, bytes) => within(madeStore().then((db) => db && new Promise((resolve) => {
  const tx = db.transaction('made', 'readwrite');
  tx.oncomplete = tx.onerror = tx.onabort = () => resolve(null);
  tx.objectStore('made').put(bytes, D37_GLUE_BUILD + '/' + name);   // (the caller gives the buffer away only after this answered)
})), MADE_WRITE_MS);

function openChunkStore() {
  return new Promise((resolve) => {
    const request = indexedDB.open('d37-planet-chunks', 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore(CHUNK_STORE, { keyPath: 'key' });
      store.createIndex('created', 'created');
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = request.onblocked = () => resolve(null);
  });
}

async function chunkStore(scene) {
  try {
    const [db, hash] = await Promise.all([
      openChunkStore(),
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(scene)),
    ]);
    if (!db) return null;
    const world = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
    return { db, world };
  } catch {
    return null;
  }
}

function readChunk(cache, key) {
  return new Promise((resolve) => {
    const request = cache.db.transaction(CHUNK_STORE).objectStore(CHUNK_STORE).get(key);
    request.onsuccess = () => resolve(request.result?.bytes);
    request.onerror = () => resolve(null);
  });
}

function scheduleChunkWrites(cache) {
  if (!chunkWrites.length || writeTimer || writing) return;
  writeTimer = setTimeout(() => {
    writeTimer = 0;
    const batch = chunkWrites.splice(0);
    try {
      const tx = cache.db.transaction(CHUNK_STORE, 'readwrite');
      writing = true;
      tx.oncomplete = tx.onabort = () => {
        writing = false;
        scheduleChunkWrites(cache);
      };
      const store = tx.objectStore(CHUNK_STORE);
      for (const row of batch) store.put(row);
      if (batches++ % 4 !== 0) return;
      const count = store.count();
      count.onsuccess = () => {
        let excess = count.result - CHUNK_LIMIT;
        if (excess <= 0) return;
        const oldest = store.index('created').openKeyCursor();
        oldest.onsuccess = () => {
          const row = oldest.result;
          if (!row || excess-- <= 0) return;
          store.delete(row.primaryKey);
          row.continue();
        };
      };
    } catch {
      // If storage closes, the meshes can still be used and regenerated.
      writing = false;
      scheduleChunkWrites(cache);
    }
  }, 32);
}

function keepChunk(cache, key, bytes) {
  if (chunkWrites.length >= 32) chunkWrites.shift();
  // The caller transfers the mesh buffer to the renderer immediately.
  chunkWrites.push({ key, bytes: bytes.slice(), created: Date.now() });
  scheduleChunkWrites(cache);
}

function validChunk(bytes, lo, hi) {
  if (!(bytes instanceof ArrayBuffer) || bytes.byteLength < 48 || bytes.byteLength > CHUNK_BYTES_LIMIT) return false;
  const data = new DataView(bytes);
  return data.getUint32(0, true) === lo && data.getUint32(4, true) === hi
    && data.getUint32(36, true) + 48 === bytes.byteLength;
}

function validScatter(bytes, words) {
  if (!(bytes instanceof ArrayBuffer) || bytes.byteLength < 184 || bytes.byteLength > CHUNK_BYTES_LIMIT) return false;
  const data = new DataView(bytes);
  return words.every((word, i) => data.getUint32(i * 4, true) === word)
    && 184 + data.getUint32(176, true) * 64 + data.getUint32(180, true) * 16 === bytes.byteLength;
}

async function loadTerrain(address, valid, build, cancelled) {
  let timer;
  let cache, key, bytes;
  try {
    if (chunkCache) {
      const deadline = new Promise(resolve => { timer = setTimeout(resolve, READ_TIMEOUT_MS); });
      const lookup = chunkCache.then(async (store) => {
        cache = store;
        if (!cache) return null;
        key = [D37_GLUE_BUILD, cache.world, ...address];
        return readChunk(cache, key);
      });
      bytes = await Promise.race([lookup, deadline]);
    }
  } catch {
    // A slow, blocked or unavailable cache is a normal miss.
  } finally {
    clearTimeout(timer);
  }
  const fromDisk = valid(bytes);
  if (!fromDisk) {
    if (cancelled) {
      // A worker message can supersede the request while the disk read is
      // pending. Give it a chance before entering the synchronous mesher.
      await new Promise(resolve => setTimeout(resolve, 0));
      if (cancelled()) return null;
    }
    const built = build();
    bytes = built.buffer.slice(built.byteOffset, built.byteOffset + built.byteLength);
    if (cache && valid(bytes)) keepChunk(cache, key, bytes);
  }
  return { bytes, fromDisk };
}

async function run(m) {
  const t0 = performance.now();
  if (m.type === 'dig') {
    try {
      const bytes = builder.build_dig(new Uint8Array(m.bytes));
      postMessage({ type: 'dig', ticket: m.ticket, bytes: bytes.buffer, ms: performance.now() - t0 }, [bytes.buffer]);
    } catch (e) {
      postMessage({ type: 'dig', ticket: m.ticket, error: String(e) });
    }
    return;
  }
  if (m.type === 'scatter') {
    try {
      const { bytes, fromDisk } = await loadTerrain(
        ['scatter', ...m.rows, ...m.w],
        cached => validScatter(cached, m.w),
        () => {
          if (!scatter) scatter = builder.make_scatter(sceneText, m.rows[0], m.rows[1]);
          return scatter.build(Uint32Array.from(m.w));
        },
      );
      postMessage({ type: 'scatter', w: m.w, bytes, ms: performance.now() - t0, fromDisk }, [bytes]);
    } catch (e) {
      // A scatter tile is looks only: report it and keep building chunks.
      postMessage({ type: 'scatter', w: m.w, error: String(e) });
    }
    return;
  }
  if (m.type === 'ground') {
    const post = (b) => {
      const gb = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
      postMessage({ type: 'ground', bytes: gb, ms: performance.now() - t0 }, [gb]);
    };
    const name = 'ground-' + m.size + '-' + m.index;
    const send = (b, keep) => { if (keep) madeKeep(name, b); post(b); };
    const stem = ground_layer_cc0_stem(m.index);
    // the CC0 set's files (separate from the wasm); any failure: the layer made by code, as before (not kept: the next visit asks for the files again)
    // (28.12: a file the server never finished held the Worker for good, and no ground was ever built: twenty seconds, then the code's own)
    const get = (k) => fetch(new URL('./materials/cc0/' + stem + '_' + k + '.png', import.meta.url), { signal: AbortSignal.timeout(20000) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    const make = () => {
      if (!stem) { send(ground_layer(m.index, m.size), true); return null; }
      return Promise.all([get('albedo'), get('surface')])
        .then(([a, s2]) => send(ground_layer_cc0(m.index, m.size, new Uint8Array(a), new Uint8Array(s2)), true))
        .catch(() => send(ground_layer(m.index, m.size), false));
    };
    madeRead(name).then((b) => (b ? post(b) : make())).catch((e) => postMessage({ type: 'error', error: String(e) }));
    return;
  }
  if (m.type === 'chunk') {
    const result = await loadTerrain(
      ['ground', m.hi, m.lo],
      cached => validChunk(cached, m.lo, m.hi),
      () => builder.build(m.lo, m.hi),
      m.ticket === undefined ? undefined : () => m.cancelled,
    );
    if (activeChunk === m) activeChunk = null;
    if (!result || m.cancelled) {
      postMessage({ type: 'chunk-cancelled', ticket: m.ticket });
      return;
    }
    const { bytes, fromDisk } = result;
    postMessage({ type: 'chunk', ticket: m.ticket, bytes, ms: performance.now() - t0, fromDisk, bootstrap: m.bootstrap }, [bytes]);
    return;
  }
  const bytes = mesher.mesh(m.cx, m.cz);
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  postMessage({ type: 'done', cx: m.cx, cz: m.cz, lo: m.lo, hi: m.hi, bytes: buf, ms: performance.now() - t0 }, [buf]);
}

onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (m.type === 'init') {
      // a host page that compiled the module already passes it (engine-host.js): no second download or compile
      const tInit = performance.now();
      const graph = m.hydroPort ? new Promise((resolve) => {
        const finish = (value) => {
          clearTimeout(deadline);
          m.hydroPort.close();
          cancelHydro = undefined;
          resolve(value);
        };
        const deadline = setTimeout(() => finish(null), 20000);
        cancelHydro = () => finish(null);
        m.hydroPort.onmessage = (e) => finish(e.data);
      }) : null;
      await init({ module_or_path: m.module || new URL('./d37_web_bg.wasm', import.meta.url) });
      sceneText = m.scene;
      let water = null, hydroWaitMs = 0;
      if (m.planet) {
        const next = new PlanetWorker(m.scene);
        if (m.cacheChunks !== false) chunkCache = chunkStore(m.scene);
        water = await graph;
        hydroWaitMs = performance.now() - tInit;
        if (water) {
          try {
            next.install_spawn_hydro(water.graph);
            if (water.basins?.length) next.install_spawn_basins(water.basins);
          } catch (e) { console.warn('d37 terrain water cache:', e); }
        }
        builder = next;
      } else {
        mesher = new ColumnWorker(m.scene);
      }
      postMessage({ type: 'ready', hydro: !!water, hydroWaitMs });
      // R-LATE-1213: the spawn plan comes with the drainage from the world Worker (m.bootFromWorld) or, as before,
      // with this init message; a Worker told to wait for the world's plan always answers bootstrap-done (an empty
      // plan, no drainage, a timeout) so the page frees it
      const bootstrap = m.bootstrap?.length ? m.bootstrap : (m.bootFromWorld ? water?.bootstrap : null);
      if (bootstrap?.length) {
        for (let i = 0; i < bootstrap.length; i += 2) {
          await run({ type: 'chunk', lo: bootstrap[i], hi: bootstrap[i + 1], bootstrap: true });
        }
      }
      if (bootstrap?.length || m.bootFromWorld) postMessage({ type: 'bootstrap-done' });
      while (pending.length) await run(pending.shift());
    } else if (m.type === 'bake-chars') {
      // freeze-fix: a one-shot Worker of the host page (engine-host.js bakeCharacters): the page's thread stays free
      await init({ module_or_path: m.module || new URL('./d37_web_bg.wasm', import.meta.url) });
      const t0 = performance.now();
      if (m.bodies) api.give_bodies(m.bodies);
      const bytes = typeof api.bake_characters === 'function' ? api.bake_characters() : null;
      postMessage({ type: 'chars', bytes: bytes ? bytes.buffer : null, ms: performance.now() - t0 }, bytes ? [bytes.buffer] : []);
    } else if (m.type === 'gen-scene') {
      // R-LATE-1213 startup: a new generated world's scene (seed, start search: 2.1 s that froze the page's thread) and
      // the drainage the start search built, for the world Worker (engine-host.js sceneInWorker)
      await init({ module_or_path: m.module || new URL('./d37_web_bg.wasm', import.meta.url) });
      const t0 = performance.now();
      const scene = api.generated_planet_scene(m.template, m.save || new Uint8Array(0), m.seed);
      const hydro = typeof api.take_scene_hydro === 'function' ? api.take_scene_hydro() : null;
      postMessage({ type: 'scene', scene, hydro: hydro?.length ? hydro.buffer : null, ms: performance.now() - t0 }, hydro?.length ? [hydro.buffer] : []);
    } else if (m.type === 'bake-icons') {
      // freeze-fix: the game's icon atlas (~600 ray-cast pictures) for the page's `set_baked_icons`
      await init({ module_or_path: m.module || new URL('./d37_web_bg.wasm', import.meta.url) });
      const t0 = performance.now();
      const bytes = typeof api.bake_icons === 'function' ? api.bake_icons() : null;
      postMessage({ type: 'chars', bytes: bytes ? bytes.buffer : null, ms: performance.now() - t0 }, bytes ? [bytes.buffer] : []);
    } else if (m.type === 'bake-trees') {
      await init({ module_or_path: m.module || new URL('./d37_web_bg.wasm', import.meta.url) });
      const t0 = performance.now();
      const name = 'trees-' + (m.size || 256);
      let bytes = await madeRead(name);
      if (!bytes && typeof api.bake_trees === 'function') { bytes = api.bake_trees(m.size || 256); await madeKeep(name, bytes); }   // (the page sends this Worker away at the answer)
      postMessage({ type: 'chars', bytes: bytes ? bytes.buffer : null, ms: performance.now() - t0 }, bytes ? [bytes.buffer] : []);
    } else if (m.type === 'grow') {
      // trees-now: this Worker makes trees and nothing else (planet-jobs.js treeHands)
      await init({ module_or_path: m.module || new URL('./d37_web_bg.wasm', import.meta.url) });
      postMessage({ type: 'tree-ready' });
    } else if (m.type === 'tree') {
      const t0 = performance.now();
      const bytes = api.tree_work(m.job);
      postMessage({ type: 'tree', bytes: bytes.buffer, ms: performance.now() - t0 }, [bytes.buffer]);
    } else if (m.type === 'cancel-chunk') {
      if (activeChunk?.ticket === m.ticket) activeChunk.cancelled = true;
    } else if (m.type === 'hydro-cancel') {
      cancelHydro?.();
    } else if (m.type === 'job' || m.type === 'chunk' || m.type === 'ground' || m.type === 'scatter' || m.type === 'dig') {
      if (m.type === 'chunk' && m.ticket !== undefined) activeChunk = m;
      if (mesher || builder) await run(m); else pending.push(m);
    }
  } catch (e) {
    postMessage({ type: 'error', error: String(e) });
  }
};
