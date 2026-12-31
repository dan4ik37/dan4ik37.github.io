// THE ONE WAY A FILE COMES AFTER THE GAME HAS BEGUN (28.12; loadSounds was the first of them and is now a row of later.json).
// The list is later.json (made by scripts/pack.mjs: size and SHA-256 of each file). One file at a time, by rank. A file is checked, then kept in
// the browser under its hash: a new build with the same file downloads nothing. Until it is here, and if it never comes, the engine shows what it
// has without it. Nothing in here may stop a game: every failure is a line in the journal.

// What takes the bytes: (app, api, bytes) => a word for the journal; it throws if it refuses them. `can`: does this engine take such a file at
// all (no: it is not even downloaded). `none`: what to tell the engine if the file never came.
export const RECEIVERS = {
  // the recordings; without them the engine plays its synth recipes
  sounds: { can: (app) => typeof app.audio_bank === 'function', give: (app, api, b) => app.audio_bank(b), none: (app) => app.audio_bank(new Uint8Array(0)) },
  // the baked flame and smoke; it throws at a cut file or another version, and without them the flame of noise stands
  fire: { can: (app) => typeof app.set_fire_sheets === 'function', give: (app, api, b) => app.set_fire_sheets(b) },
};

const DB = 'd37-later', STORE = 'files', TRIES = 3, WAIT_MAX = 120000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const within = (p, ms) => Promise.race([p, sleep(ms).then(() => { throw new Error('no answer in ' + ms + ' ms'); })]);
const asked = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

async function store() {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    return await within(asked(r), 2000);
  } catch (e) { return null; }
}
const row = (db, mode) => db.transaction(STORE, mode).objectStore(STORE);

/** SHA-256 in hex; '' where the browser has none (a page not over https). */
export async function hashOf(bytes) {
  if (!globalThis.crypto?.subtle) return '';
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function whole(bytes, f) {
  if (bytes.length !== f.bytes) throw new Error(`${bytes.length} bytes of ${f.bytes}`);
  const h = await hashOf(bytes);
  if (h && h !== f.sha) throw new Error('another hash');
  return bytes;
}

async function bring(db, f, here, alive) {
  if (db) {
    try {
      const b = await within(asked(row(db, 'readonly').get(f.sha)), 4000);
      if (b) return { bytes: await whole(new Uint8Array(b), f), kept: true };
    } catch (e) { /* broken or slow: from the net */ }
  }
  for (let n = 1; ; n++) {
    try {
      const r = await fetch(here(f.file) + '?h=' + f.sha.slice(0, 12), { priority: 'low' });
      if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { gone: r.status >= 400 && r.status < 500 });
      const bytes = await whole(new Uint8Array(await r.arrayBuffer()), f);
      if (db) { try { await within(asked(row(db, 'readwrite').put(bytes, f.sha)), 8000); } catch (e) { /* no room: the next visit downloads again */ } }
      return { bytes, kept: false };
    } catch (e) {
      if (n >= TRIES || e.gone || !alive()) throw e;
      await sleep(2000 * n);
    }
  }
}

/** Called once, after the first picture. o: { app, api, here(file) -> address, phone, alive(), settled() -> does the world stand?, say(line) }.
 *  Resolves with { id: 'kept' | 'net' | 'none' | 'skipped' } when every file has had its turn. */
export async function loadLater(o) {
  const done = {}, say = (t) => { try { o.say?.(t); } catch (e) { /* no journal */ } };
  let list = [];
  try {
    const r = await fetch(o.here('later.json'), { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    list = (await r.json()).files || [];
  } catch (e) { say('later: no list: ' + String(e && e.message || e).slice(0, 80)); }
  const none = (id) => { const x = RECEIVERS[id]; try { if (x.none && x.can(o.app, o.api)) x.none(o.app, o.api); } catch (e) { say(`later: ${id}: ${String(e).slice(0, 80)}`); } };
  if (!list.length) { if (o.alive()) for (const id of Object.keys(RECEIVERS)) none(id); return done; }
  const db = await store(), began = Date.now();
  try {
    for (const l of [...list].sort((a, b) => a.rank - b.rank)) {
      while (!l.soon && o.alive() && !(o.settled?.() ?? true) && Date.now() - began < WAIT_MAX) await sleep(500);
      if (!o.alive()) return done;
      const f = o.phone && l.phone !== undefined ? l.phone : l.pc, x = RECEIVERS[l.id];
      if (!f || !x || !x.can(o.app, o.api)) { done[l.id] = 'skipped'; continue; }
      const t = Date.now();
      let got = null;
      try {
        got = await bring(db, f, o.here, o.alive);
        if (!o.alive()) return done;
        const word = x.give(o.app, o.api, got.bytes);
        done[l.id] = got.kept ? 'kept' : 'net';
        say(`later: ${l.id}: ${f.bytes} bytes, ${done[l.id]}, ${Date.now() - t} ms${typeof word === 'string' ? ': ' + word : ''}`);
      } catch (e) {
        if (!o.alive()) return done;
        done[l.id] = 'none';
        say(`later: ${l.id}: ${String(e && e.message || e).slice(0, 100)}`);
        if (!got) none(l.id);
      }
    }
    // files no list names any more
    if (db) {
      const live = new Set(list.flatMap((l) => [l.pc, l.phone]).filter(Boolean).map((f) => f.sha));
      try { for (const k of await within(asked(row(db, 'readonly').getAllKeys()), 4000)) if (!live.has(k)) row(db, 'readwrite').delete(k); } catch (e) { /* next time */ }
    }
  } finally { db?.close(); }
  return done;
}
