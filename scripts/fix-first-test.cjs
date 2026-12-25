// 🛟 «Fix first» 22.12.2026 — то, что сайт отбирал у игрока, без браузера: node scripts/fix-first-test.cjs
//   1) рекорды, достижения и XP режимов движка доходят до игрока (js/features/join.js onMode → js/features/mode-records.js);
//   2) «Позвать друга» на планете даёт ссылку с кодом, код доходит до движка, свой мир при этом не подменяется;
//   3) кольцо копий сохранения (js/features/hub-saves.js): испорченное не затирается, «вернуть прошлое сохранение» есть.
// Настоящие hub.js / join.js / hub-saves.js / mode-records.js в vm: подменные IndexedDB (транзакции, «места нет»), облако, движок и
// маленький DOM. Боевая база не нужна и не трогается: sbClient — подменный. Выборочно: node scripts/fix-first-test.cjs saves
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = path.join(__dirname, '..');
const only = process.argv.slice(2);
let pass = 0, fail = 0;
const ok = (c, msg, extra) => { if (c) pass++; else { fail++; console.log('  ✗ ' + msg + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 400) : '')); } };
const sec = async (id, title, fn) => {
  if (only.length && !only.includes(id)) return;
  console.log('— ' + title);
  try { await fn(); } catch (e) { fail++; console.log('  ✗ [' + id + '] упало: ' + (e && e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); }
};
const tick = (n = 6) => new Promise(r => { const f = () => (n-- > 0 ? setImmediate(f) : r()); f(); });

// ═══ маленький DOM: ровно то, что нужно листам и экрану игры ═══
class El {
  constructor(tag){ this.tagName = String(tag).toUpperCase(); this.nodes = []; this.parentElement = null; this.className = ''; this.dataset = {}; this.style = {}; this.attrs = {}; this.on_ = {}; this.hidden = false; this.disabled = false; }
  get children(){ return this.nodes.filter(n => n instanceof El); }
  get firstChild(){ return this.nodes[0] || null; } get lastChild(){ return this.nodes[this.nodes.length - 1] || null; }
  get childElementCount(){ return this.children.length; }
  get isConnected(){ let n = this; while (n.parentElement) n = n.parentElement; return !!n.root_; }
  get textContent(){ return this.nodes.map(n => n instanceof El ? n.textContent : n).join(''); }
  set textContent(t){ for (const c of this.children) c.parentElement = null; this.nodes = t == null || t === '' ? [] : [String(t)]; }
  set innerHTML(t){ throw new Error('innerHTML: ' + String(t).slice(0, 60)); }
  get classList(){ const me = this, get = () => me.className.split(/\s+/).filter(Boolean), set = a => { me.className = [...new Set(a)].join(' '); };
    return { add: (...c) => set(get().concat(c)), remove: (...c) => set(get().filter(x => !c.includes(x))), contains: c => get().includes(c), toggle: (c, on) => { const h = get().includes(c), w = on === undefined ? !h : !!on; set(w ? get().concat(c) : get().filter(x => x !== c)); return w; } }; }
  append(...a){ for (const n of a) { if (n instanceof El) { n.remove(); n.parentElement = this; this.nodes.push(n); } else if (n != null) this.nodes.push(String(n)); } }
  appendChild(n){ this.append(n); return n; }
  prepend(n){ n.remove(); n.parentElement = this; this.nodes.unshift(n); }
  insertBefore(n, ref){ n.remove(); n.parentElement = this; const i = ref ? this.nodes.indexOf(ref) : -1; if (i < 0) this.nodes.push(n); else this.nodes.splice(i, 0, n); return n; }
  replaceWith(n){ const p = this.parentElement; if (!p) return; p.nodes[p.nodes.indexOf(this)] = n; n.parentElement = p; this.parentElement = null; }
  remove(){ const p = this.parentElement; if (p) { p.nodes = p.nodes.filter(x => x !== this); this.parentElement = null; } }
  setAttribute(k, v){ this.attrs[k] = String(v); } getAttribute(k){ return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k){ delete this.attrs[k]; }
  addEventListener(t, f){ (this.on_[t] = this.on_[t] || []).push(f); } removeEventListener(t, f){ this.on_[t] = (this.on_[t] || []).filter(x => x !== f); }
  click(){ const e = { type: 'click', target: this, preventDefault(){}, stopPropagation(){} }; return Promise.all((this.on_.click || []).map(f => f(e))); }
  focus(){} blur(){}
  match(s){ const m = /^([a-z0-9]*)((?:\.[\w-]+)*)(?:\[data-([\w-]+)="([^"]*)"\])?$/i.exec(s); if (!m) return false;
    return (!m[1] || this.tagName === m[1].toUpperCase()) && m[2].split('.').filter(Boolean).every(c => this.classList.contains(c)) && (!m[3] || this.dataset[m[3].replace(/-(\w)/g, (x, c) => c.toUpperCase())] === m[4]); }
  all(){ return this.children.flatMap(c => [c, ...c.all()]); }
  querySelectorAll(s){ const out = []; for (const one of s.split(',').map(x => x.trim())) { const ps = one.split(/\s+/); for (const e of this.all()) { if (!e.match(ps[ps.length - 1])) continue; let i = ps.length - 2, p = e.parentElement; while (i >= 0 && p) { if (p.match(ps[i])) i--; p = p.parentElement; } if (i < 0 && !out.includes(e)) out.push(e); } } return out; }
  querySelector(s){ return this.querySelectorAll(s)[0] || null; }
  closest(s){ let n = this; while (n) { if (n.match(s)) return n; n = n.parentElement; } return null; }
}
function dom(){
  const body = new El('body'); body.root_ = true;
  const page = new El('div'); page.id = 'hub-page'; body.append(page);
  const byId = id => [body, ...body.all()].find(e => e.id === id) || null;
  return { body, head: new El('head'), activeElement: null, hidden: false, readyState: 'complete', fullscreenElement: null, documentElement: new El('html'),
    createElement: t => new El(t), getElementById: byId, querySelector: s => body.querySelector(s), querySelectorAll: s => body.querySelectorAll(s), addEventListener(){}, removeEventListener(){}, _page: page };
}

// ═══ подменная IndexedDB: одна база, транзакции целиком (или ничего), «места нет» = abort без error, как у браузера ═══
function fakeIdb(){
  const data = new Map(), S = { data, quota: Infinity, abortWrites: false, writes: 0, off: false };
  const size = m => { let n = 0; for (const v of m.values()) n += v && v.bytes ? v.bytes.length : 0; return n; };
  const clone = v => v == null ? v : structuredClone(v);
  const later = f => setImmediate(f);
  const store = (tx) => {
    const req = fn => { const r = {}; tx.n++; later(() => { try { r.result = fn(); r.onsuccess && r.onsuccess({ target: r }); } catch (e) { r.error = e; r.onerror && r.onerror({ target: r }); } tx.n--; tx.check(); }); return r; };
    return { get: k => req(() => clone(tx.draft.get(k))), put: (v, k) => { const c = clone(v); return req(() => { tx.wrote = true; tx.draft.set(k, c); }); }, delete: k => req(() => { tx.wrote = true; tx.draft.delete(k); }), getAllKeys: () => req(() => [...tx.draft.keys()]) };
  };
  const db = { transaction(){
    if (S.off) throw new Error('InvalidStateError');
    const tx = { n: 0, draft: new Map(data), wrote: false, done: false, objectStore: () => store(tx), abort(){ tx.kill = true; },
      check(){ later(() => { if (tx.n || tx.done) return; tx.done = true;
        if (tx.kill || (tx.wrote && (S.abortWrites || size(tx.draft) > S.quota))) { tx.error = new Error('QuotaExceededError'); tx.onabort && tx.onabort({ target: tx }); return; }
        if (tx.wrote) { S.writes++; data.clear(); for (const [k, v] of tx.draft) data.set(k, v); }
        tx.oncomplete && tx.oncomplete({ target: tx }); }); } };
    tx.check(); return tx; } };
  S.api = { open(){ const r = {}; later(() => { r.result = db; r.onsuccess && r.onsuccess(); }); return r; } };
  return S;
}

// ═══ настоящее сохранение движка «D37S v1» с контрольной суммой ═══
function save(text){
  const b = Buffer.concat([Buffer.from([68, 51, 55, 83, 1, 0]), Buffer.from(String(text), 'utf8')]);
  let h = 0x811c9dc5; for (const c of b) { h ^= c; h = Math.imul(h, 0x01000193) >>> 0; }
  return new Uint8Array([...b, h & 255, h >>> 8 & 255, h >>> 16 & 255, h >>> 24]);
}
const textOf = b => b && b.length > 10 ? Buffer.from(b.slice(6, b.length - 4)).toString('utf8') : '';
const hurt = b => { const c = new Uint8Array(b); c[8] ^= 0x55; return c; };

// ═══ сайт в vm ═══
function site(o = {}){
  const clock = { now: Date.UTC(2026, 11, 22, 12, 0, 0) }, ls = new Map(), ss = new Map(), idb = o.idb || fakeIdb(), toasts = [], reports = [], rpc = [], shares = [], starts = [], confirms = [], events = [];
  class D extends Date { constructor(...a){ if (a.length) super(...a); else super(clock.now); } static now(){ return clock.now; } }
  const stor = m => ({ getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } });
  const doc = dom(), loc = { pathname: '/hub', search: '', hostname: 'site.test', origin: 'https://site.test', href: 'https://site.test/hub', reload(){} };
  const go = url => { const [p, q] = String(url).split('?'); loc.pathname = p; loc.search = q ? '?' + q : ''; };
  const world = { text: 'fresh', loadedFrom: null, bytes: null };   // «движок»: что он сейчас сохранит
  const host = { start: async a => { starts.push({ ...a, save: a.save ? new Uint8Array(a.save) : a.save }); if (o.onStart) o.onStart(a, world); else if (a.save && a.save.length) world.text = textOf(a.save); else world.text = 'fresh';
    const h = { save: () => world.bytes || save(world.text), pause(){}, resume(){}, dispose(){ h.dead = true; }, send(){}, net: { ok: () => true } };
    host.last = h; host.emit = a.onMessage; return h; } };
  const ctx = { console, setTimeout: (f, ms) => setTimeout(f, ms >= 3000 ? 3000 : Math.min(ms || 0, 30)),   // плашки (3 с и дольше) должны успеть попасть в проверку
    clearTimeout, setInterval: () => 0, clearInterval(){}, setImmediate, queueMicrotask, structuredClone, Math, JSON, Promise, Map, Set, WeakMap, Object, Array, Uint8Array, Uint32Array, Error, String, Number, Boolean, RegExp, Symbol,
    TextDecoder, TextEncoder, URL, URLSearchParams, Blob, crypto: require('crypto').webcrypto, Date: D, performance: { now: () => clock.now - Date.UTC(2026, 11, 22, 0, 0, 0) },
    document: doc, location: loc, history: { state: null, replaceState: (s, t, u) => go(u) }, matchMedia: () => ({ matches: false, addEventListener(){} }), Element: El, HTMLElement: El, Option: class extends El { constructor(t, v){ super('option'); this.textContent = t; this.value = v; } },
    navigator: { onLine: true, gpu: { requestAdapter: async () => ({}) }, hardwareConcurrency: 6, clipboard: { writeText: async t => { shares.push({ url: String(t) }); } }, ...(o.share ? { share: async d => { shares.push(d); } } : {}) },
    localStorage: stor(ls), sessionStorage: stor(ss), indexedDB: o.noIdb ? undefined : idb.api, HUB_ENGINE: '/d37/', HUB_ON: true,
    confirm: t => { confirms.push(String(t)); return o.confirm !== false; }, alert(){}, CustomEvent: class { constructor(t, i){ this.type = t; this.detail = i && i.detail; } }, dispatchEvent: e => { events.push(e); }, addEventListener(){}, removeEventListener(){},
    fetch: async u => { const p = String(u).split('?')[0], F = { '/d37/build.json': '{"id":"aaaaaa1111","bridge":1}', '/d37-config/games/valley.json': '{"format":1,"id":"valley","scene":"' + (o.scene || 'valley') + '"}', '/d37-config/games/world_random.json': '{"format":1,"id":"world_random","scene":"world_random"}' }; return { ok: !!F[p], status: F[p] ? 200 : 404, text: async () => F[p], json: async () => JSON.parse(F[p]) }; },
    d37Err: (w, e) => reports.push(w + ': ' + (e && e.message)), currentUser: o.user || null, currentProfile: o.user ? { nick: 'Тест' } : null,
    sbClient: o.sb === null ? null : { rpc: async (fn, a) => { rpc.push([fn, a]); return o.rpc ? o.rpc(fn, a) : { data: { ok: false, reason: 'game' }, error: null }; } },
    currentRoute: () => 'hub', currentRouteParam: () => loc.pathname.replace(/^\/hub\/?/, ''), __import: async () => host,
    JOIN_ON: true, JOIN_P2P: o.p2p !== false, ROOMS_ON: { world: o.p2pWorld !== false, kolesoboy: o.kolRooms !== false }, ROOMS_OPEN: { klet2: true, kolesoboy: !!o.kolOpen } };
  ctx.window = ctx.globalThis = ctx.self = ctx;
  ctx.D37Route = { abs: p => 'https://site.test' + p, go: p => { go(p); events.push({ go: p }); }, hash: () => '' };
  if (o.cloud) ctx.D37Cloud = o.cloud;
  if (o.games !== false) {   // те же две функции, что в js/features/games.js (сам файл тянет весь раздел игр)
    ctx.gameLocalStats = id => { try { return JSON.parse(ls.get('d37_game_' + id) || '{}'); } catch (e) { return {}; } };
    ctx.gameSaveLocal = (id, p) => { const s = { plays: 0, wins: 0, best: 0, ...ctx.gameLocalStats(id), ...p }; ls.set('d37_game_' + id, JSON.stringify(s)); return s; };
  }
  ctx.D37JoinP2P = { on: () => o.p2p !== false, enter: async (h, t, opt) => { ctx.__enter = { h, t, opt }; return o.enter ? o.enter(h, t, opt) : true; }, leave(){}, state: () => ({ failed: o.failed || '' }), list: async () => [], relayOk: () => true, diagLine: () => '' };
  vm.createContext(ctx);
  const load = f => { const p = path.join(SITE, f); if (!fs.existsSync(p)) return false; let s = fs.readFileSync(p, 'utf8'); if (o.list && f.endsWith('engine-games.js')) s = o.list; if (f.endsWith('hub.js')) { const n = s.replace('await import(', 'await __import('); if (n === s) throw new Error('hub.js: нет «await import(»');
    // общий мир на сайте может быть выключен (ROOMS_ON.world в config.js, 24.12): его правила проверяем включённым (ctx.ROOMS_ON выше), а выключенный — своим разделом
    s = n; } vm.runInContext(s, ctx, { filename: f }); return true; };
  for (const f of ['js/core/engine-games.js', 'js/features/hub-saves.js', 'js/features/hub.js', 'js/features/mode-records.js', 'js/features/join.js', ...(o.more || [])]) load(f);
  const H = ctx.D37Hub;
  const S = { ctx, H, clock, ls, idb, host, world, starts, toasts, reports, rpc, shares, confirms, events, go, doc, page: doc._page,
    st: H._st, keys: () => [...idb.data.keys()], all: () => [...idb.data.values()].filter(v => v && v.bytes && v.bytes.length).map(v => textOf(v.bytes)),
    raw: () => [...idb.data.values()].filter(v => v && v.bytes && v.bytes.length).map(v => Buffer.from(v.bytes).toString('hex')),
    // «сижу в игре»: движок без open() — только сохранения
    sit(mode = 'play', opt = ''){ Object.assign(H._st, { active: true, mode, opt, sub: '', join: '', crashed: false, playBase: 0, t0: ctx.performance.now(), h: { save: () => world.bytes || save(world.text), pause(){}, resume(){}, dispose(){}, send(){} } }); },
    async play(text, min = 0){ world.text = text; clock.now += min * 60000; const r = await H.saveWorld('auto'); await tick(); return r; },
    async open(url){ go(url); const p = loc.pathname.replace(/^\/hub\//, '').split('/'); await H.open(p[0], p[1] || '', p[2] || ''); await tick(); if (host.emit) host.emit({ t: 'ready' }), host.emit({ t: 'loaded' }); await tick(12); } };
  return S;
}
const USER = { id: '11111111-1111-1111-1111-111111111111' };
// облако в памяти (правила версий — настоящие, из js/core/cloud.js resolve)
function fakeCloud(row, bytes){
  const C = { row, bytes, puts: [], gets: 0, slow: null, available: () => true, list: async () => ({ ok: true, list: C.row ? [C.row] : [] }), get: async () => { C.gets++; return C.bytes; }, del: async () => { C.row = null; return { ok: true }; },
    put: async (g, w, o) => { C.puts.push({ w, text: textOf(o.data), base: o.base }); if (C.slow) await C.slow; const ver = (C.row ? C.row.ver : 0) + 1; C.row = { world: w, ver, gt: o.gt, at: new Date(C.now ? C.now() : 0).toISOString() }; C.bytes = o.data; return { ok: true, ver }; },
    resolve(m, r){ const on = !!m?.on, base = Number.isInteger(m?.ver) ? m.ver : -1, dirty = !!m?.dirty; if (!r) return on && base > 0 ? 'gone' : on ? 'up' : 'new'; if (base < 0) return 'conflict'; if (r.ver === base) return dirty ? 'up' : 'same'; if (r.ver > base) return dirty ? 'conflict' : 'down'; return 'up'; } };
  return C;
}
const findBtn = (S, re) => S.doc.body.querySelectorAll('button').find(b => re.test(b.textContent));

(async () => {
  // ═══ 1. Рекорды, достижения, XP режимов движка ═══
  await sec('meta', 'итоги режимов движка доходят до игрока', async () => {
    const S = site(), J = S.ctx.D37Join;
    ok(!!J && typeof J.onMode === 'function', 'join.js загрузился');
    J.onMode({ kind: 'meta', mode: 'klet2', ev: 'life', best: 800 });
    J.onMode({ kind: 'meta', mode: 'klet2', ev: 'round', round: 1, place: 1, of: 12, best: 1234, gulps: 5, gold: 2, boss_hits: 0, xp: 25, people: 1 });
    await tick();
    const l = JSON.parse(S.ls.get('d37_game_klet2') || '{}');
    ok(l.best === 1234 && l.plays === 1 && l.wins === 1, 'гость: раунд «Клеточек» — рекорд, партия и победа записаны в браузере', l);
    J.onMode({ kind: 'meta', mode: 'hole2', ev: 'achievement', id: 'hole2_sun' }); await tick();
    ok([...S.ls.values()].some(v => v.includes('hole2_sun')), 'достижение режима записано', [...S.ls]);
    ok(!S.rpc.length, 'гость: на сервер ничего не идёт');
  });
  await sec('meta', 'вошедший: итог раунда уходит на сервер один раз, XP решает сервер', async () => {
    const S = site({ user: USER, rpc: fn => fn === 'game_result' ? { data: { ok: true, xp: 4, record: true, best: 900 }, error: null } : { data: null, error: { message: 'нет' } } }), J = S.ctx.D37Join;
    S.sit('play', 'hole2'); if (J.mountGame) J.mountGame(S.page);
    J.onMode({ kind: 'meta', mode: 'hole2', ev: 'round', round: 3, place: 1, of: 9, best: 900, swallowed: 40, holes: 2, thrown: 1, suns: 0, xp: 9999, people: 2 }); await tick(20);
    const c = S.rpc.filter(r => r[0] === 'game_result');
    ok(c.length === 1 && c[0][1].p_game === 'hole2' && c[0][1].p_win === true && c[0][1].p_score === 900, 'game_result: ключ, победа, счёт', c);
    ok(!JSON.stringify(c).includes('9999'), 'XP из движка на сервер не уходит');
    ok(/\+4 XP/.test(S.page.textContent), 'начисленный сервером XP виден в самой игре', S.page.textContent);
  });

  await sec('meta', 'новые «Клеточки» и «Червячки 2» пишут свой рекорд, прежний не трогают (R-LATE-1223-24)', async () => {
    const S = site({ user: USER, rpc: () => ({ data: { ok: true, xp: 0 }, error: null }) }), J = S.ctx.D37Join;
    S.ls.set('d37_game_klet2', JSON.stringify({ plays: 7, wins: 2, best: 4321 }));
    S.sit('play', 'klet2'); J.mountGame(S.page);
    J.onMode({ kind: 'meta', mode: 'klet2', ev: 'life', best: 210, map: 'drop' });
    J.onMode({ kind: 'meta', mode: 'klet2', ev: 'round', round: 1, place: 1, of: 10, best: 210, people: 2, map: 'drop' }); await tick(20);
    J.onMode({ kind: 'meta', mode: 'worms', ev: 'round', round: 1, place: 2, of: 18, best: 455, people: 1 }); await tick(20);
    J.onMode({ kind: 'meta', mode: 'klet2', ev: 'life', best: 5000, map: 'constructor' }); await tick();   // неизвестная карта — запись самого режима
    const g = k => JSON.parse(S.ls.get('d37_game_' + k) || '{}');
    ok(g('klet2').plays === 7 && g('klet2').wins === 2 && g('klet2').best === 5000, 'прежние партии и рекорд «Клеточек» на месте', g('klet2'));
    ok(g('klet2_drop').best === 210 && g('klet2_drop').wins === 1 && g('worms').best === 455, 'новые игры — в своих записях', [g('klet2_drop'), g('worms')]);
    ok(JSON.stringify(S.rpc.filter(r => r[0] === 'game_result').map(r => r[1].p_game)) === '["klet2_drop","chervyachki2"]', 'на сервер — под своими ключами', S.rpc);
  });
  await sec('meta', 'числа и имена из движка не доверенные; таблица клиента = SQL', async () => {
    const S = site({ user: USER, rpc: (fn, a) => ({ data: a.p_game === 'klet2' ? { ok: true, xp: 0 } : { ok: false, reason: 'game' }, error: null }) }), J = S.ctx.D37Join, R = S.ctx.D37ModeRecords;
    S.sit('play', 'klet2'); J.mountGame(S.page);
    const round = (o, no) => J.onMode({ kind: 'meta', mode: 'klet2', ev: 'round', round: no, place: 2, of: 5, best: 10, people: 1, ...o });
    round({ best: 9e99 }, 1); round({ best: '<img src=x>' }, 2); round({ best: -5, place: 'x' }, 3); round({ best: NaN, of: null }, 4); round({}, 4); await tick(30);
    const l = JSON.parse(S.ls.get('d37_game_klet2'));
    ok(l.best === 50000 && l.plays === 4 && l.wins === 0, 'счёт режется по пределу, мусор = 0, повтор того же раунда не считается', l);
    ok(S.rpc.every(c => Number.isInteger(c[1].p_score) && c[1].p_score >= 0 && c[1].p_score <= 50000), 'на сервер — только целые в границах');
    const n = S.rpc.length;
    for (const mode of ['__proto__', 'constructor', 'toString', 'нет такого', null, {}]) J.onMode({ kind: 'meta', mode, ev: 'round', round: 1, place: 1, of: 9, best: 5 });
    J.onMode({ kind: 'meta', mode: 'klet2', ev: 'achievement', id: '__proto__' }); J.onMode({ kind: 'meta', mode: 'klet2', ev: 'achievement', id: '<b>x</b>' }); await tick(10);
    ok(S.rpc.length === n && S.ls.size === 1, 'неизвестный режим и неизвестное достижение — ничего', [...S.ls.keys()]);
    J.onMode({ kind: 'meta', mode: 'hole2', ev: 'round', round: 1, place: 1, of: 3, best: 7, people: 1 }); await tick(10);
    J.onMode({ kind: 'meta', mode: 'hole2', ev: 'round', round: 2, place: 1, of: 3, best: 8, people: 1 }); await tick(10);
    ok(S.rpc.filter(c => c[1].p_game === 'hole2').length === 1 && JSON.parse(S.ls.get('d37_game_hole2')).wins === 2, 'сервер ещё не знает режим (SQL не выполнен) — спрашиваем один раз, в браузере всё записано');
    J.onMode({ kind: 'meta', mode: 'umode', ev: 'round', round: 1, place: 1, of: 9, people: 1 }); J.onMode({ kind: 'meta', mode: 'pzh', ev: 'round', why: 'time', win: 0 }); await tick(10);
    ok(!S.rpc.some(c => /umode|pzh/.test(c[1].p_game)), 'арены игроков и «Пж Зарегай» на сервер не идут');
    const D = R.DEFS, sql = fs.readFileSync(path.join(SITE, 'games-more.sql'), 'utf8'), eco = fs.readFileSync(path.join(SITE, 'economy.sql'), 'utf8'), ach = fs.readFileSync(path.join(SITE, 'js/features/achievements.js'), 'utf8');
    const cap = k => { const m = [...sql.matchAll(/when p_game (?:= '([^']+)'|in \(([^)]*)\)) then (\d+)/g)].find(x => x[1] === k || (x[2] || '').includes("'" + k + "'")); return m ? +m[3] : null; };
    for (const [m, d] of Object.entries(D)) { if (d.server) ok(cap(d.server) === d.cap && new RegExp("when '" + d.server + "' then \\d").test(sql), m + ': предел счёта и XP есть в games-more.sql', cap(d.server));
      for (const [id, a] of Object.entries(d.ach || {})) ok(cap(id) === 1 && eco.includes("('" + id + "',") && ach.includes("code: '" + id + "'") && ach.includes("title: '" + a.title + "'"), id + ': отметка в games-more.sql, код в economy.sql и achievements.js'); }
  });
  await sec('meta', 'достижение: один раз игроку, в аккаунт — отметкой без победы; взятое гостем уходит после входа', async () => {
    const S = site({ rpc: () => ({ data: { ok: true, xp: 0 }, error: null }) }), J = S.ctx.D37Join;
    S.sit('play', 'hole2'); J.mountGame(S.page);
    for (let i = 0; i < 3; i++) J.onMode({ kind: 'meta', mode: 'hole2', ev: 'achievement', id: 'hole2_sun' });
    await tick(4);
    ok((S.page.textContent.match(/Проглотил солнце/g) || []).length === 1, 'плашка — одна', S.page.textContent);
    ok(!S.rpc.length, 'гость — на сервер ничего');
    S.ctx.currentUser = USER;
    J.onMode({ kind: 'meta', mode: 'hole2', ev: 'round', round: 9, place: 3, of: 9, best: 50, people: 1 }); await tick(30);
    J.onMode({ kind: 'meta', mode: 'hole2', ev: 'achievement', id: 'hole2_sun' }); await tick(10);
    const m = S.rpc.filter(c => c[1].p_game === 'hole2_sun');
    ok(m.length === 1 && m[0][1].p_win === false && m[0][1].p_score === 1, 'отметка ушла один раз, без победы', S.rpc);
    const c = S.ctx.D37ModeRecords.card('hole2');
    ok(c && /масса 50/.test(c.textContent) && /Проглотил солнце/.test(c.textContent), 'карточка «Твои итоги» на странице режима', c && c.textContent);
    ok(S.ctx.D37ModeRecords.card('klet2') === null, 'не играл — карточки нет');
  });

  // ═══ 2. «Позвать друга» ═══
  await sec('invite', '«Позвать друга»: ссылка с кодом, один и тот же код, та же планета', async () => {
    const S = site({ scene: 'world_random' });
    await S.H.invite(); await tick();
    const btn = findBtn(S, /Скопировать|Поделиться|Отправить/); if (btn) { await btn.click(); await tick(); }
    const u = String((S.shares[0] || {}).url || ''), code = (/\/hub\/play\?join=([A-HJKMNP-Z2-9]{6})$/.exec(u) || [])[1];
    ok(!!code, 'в ссылке есть код общей планеты', S.shares);
    S.shares.length = 0; S.page.textContent = ''; await S.H.invite(); await tick();
    const b2 = findBtn(S, /Скопировать|Поделиться|Отправить/); if (b2) { await b2.click(); await tick(); }
    ok(!!code && String((S.shares[0] || {}).url || '').endsWith(code), 'второй раз — тот же код (друзья не разойдутся по разным планетам)', S.shares);
    // позвавший и друг: свой мир у каждого свой, а в движок уходит один код
    const a = site({ scene: 'world_random' }), b = site({ scene: 'world_random' });
    await a.H._idb.put('planet', { bytes: save('мир хозяина'), at: 1, gt: 7200 });
    const url = '/hub/play?join=' + (code || 'ABCDEF');
    await a.open(url); await b.open(url);
    const ja = (a.starts[0] || {}).join, jb = (b.starts[0] || {}).join;
    ok(ja && jb && ja.code === jb.code && ja.code === (code || 'ABCDEF'), 'движок обоих получает один код планеты', { ja, jb });
    ok(a.starts[0] && !(a.starts[0].save && a.starts[0].save.length), 'в общую планету свой мир не подсовывается (иначе у хозяина другая планета)');
    ok(a.starts[0] && a.starts[0].world === 'worker', 'мир считается в Worker, как и раньше', a.starts[0] && a.starts[0].world);
  });
  await sec('shared', 'общий мир выключен (ROOMS_ON.world = false): ссылка с кодом открывает свой мир с сохранением и говорит об этом', async () => {
    const S = site({ scene: 'world_random', p2pWorld: false });
    ok(S.H.sharedOn() === false, 'сайт знает, что общего мира нет');
    await S.H._idb.put('planet', { bytes: save('мой мир 40 часов'), at: 1, gt: 144000 });
    await S.open('/hub/play?join=ABCDEF'); await tick();
    const st = S.starts[0] || {};
    ok(!st.join && textOf(st.save) === 'мой мир 40 часов', 'движок получает свой мир, а не код (сервер мира не запускается)', { join: st.join });
    ok(S.doc.body.textContent.includes('Игра с друзьями на планете сейчас чинится, вот твой мир'), 'и это сказано игроку одной простой строкой, а не молча', S.doc.body.textContent.slice(-200));
    const load = S.doc.body.querySelectorAll('.hub-load')[0]; if (load) load.hidden = false;   // вылет, пока идёт загрузка
    S.host.emit({ t: 'error', code: 'world-worker', msg: 'x', crash: { panic: 'no world frame for 20 s', log: [] } });
    ok(load && load.hidden === true, 'вылет во время загрузки: экран загрузки не закрывает сообщение игры');
    ok(/вылет: world-worker: no world frame for 20 s/.test(S.H.debugLine()), 'причина вылета читается в строке отладки', S.H.debugLine());
    S.shares.length = 0; await S.H.invite(); await tick();
    ok(/\/hub\/play$/.test(String((S.shares[0] || {}).url || '')), '«Позвать друга» даёт ссылку на игру без кода', S.shares);
  });
  await sec('shared', 'комнаты «Колесобоя» выключены (ROOMS_ON.kolesoboy = false): ссылка в комнату открывает игру с ботами и говорит об этом', async () => {
    for (const on of [false, true]) {
      const S = site({ kolRooms: on, scene: 'kolesoboy' }); await S.open('/hub/play/kolesoboy/ABCDEF'); await tick();
      const said = S.doc.body.textContent.includes('Игра с друзьями здесь сейчас чинится, пока с ботами');
      ok(S.starts.length === 1 && said === !on && S.st.sub === (on ? 'ABCDEF' : ''), on ? 'включены: ссылка ведёт в комнату, как раньше' : 'выключены: игра открыта, комнаты нет, сказано одной строкой', { starts: S.starts.length, said, sub: S.st.sub });
    }
  });
  await sec('shared', 'общая планета не затирает свой мир', async () => {
    const S = site();
    await S.H._idb.put('planet', { bytes: save('мой мир 40 часов'), at: 1, gt: 144000 });
    await S.open('/hub/play?join=ABCDEF');
    S.world.text = 'общая планета'; S.clock.now += 60000;
    await S.H.saveWorld('auto'); await tick(); await S.H.close('route'); await tick();
    ok(textOf((S.idb.data.get('planet') || {}).bytes) === 'мой мир 40 часов', 'свой мир на месте', textOf((S.idb.data.get('planet') || {}).bytes));
    ok(S.all().includes('общая планета'), 'общая планета сохранена отдельно', S.keys());
    // не вышло войти: открывается свой мир (а не пустая планета под словами «играешь в своём»)
    const F = site({ enter: () => false, failed: 'nosig' });
    await F.H._idb.put('planet', { bytes: save('мой мир 40 часов'), at: 1, gt: 144000 });
    await F.open('/hub/play?join=ABCDEF'); await new Promise(r => setTimeout(r, 400)); await tick(20);
    const last = F.starts[F.starts.length - 1];
    ok(last && textOf(last.save) === 'мой мир 40 часов' && !F.ctx.location.search, 'не вошёл в общую — открыт свой мир', { n: F.starts.length, s: last && textOf(last.save), q: F.ctx.location.search });
    // общие миры выключены: ссылка с кодом открывает свой мир и сохраняет в него
    const X = site({ p2p: false });
    await X.H._idb.put('planet', { bytes: save('мой мир'), at: 1, gt: 60 });
    await X.open('/hub/play?join=ABCDEF');
    ok(X.starts[0] && textOf(X.starts[0].save) === 'мой мир', 'общие миры выключены — свой мир, как раньше');
  });

  // ═══ 3. Копии сохранения ═══
  await sec('saves', 'испорченное сохранение: открывается прошлая копия, испорченное не затёрто', async () => {
    const S = site(); S.sit();
    for (let i = 1; i <= 6; i++) await S.play('час ' + i, 30);
    const cur = S.idb.data.get('planet'), bad = hurt(cur.bytes); S.idb.data.set('planet', { ...cur, bytes: bad });
    Object.assign(S.st, { h: null });
    const rec = await S.H.pickSave(); await tick();
    ok(rec && S.H.okSave(rec.bytes) && /^час [345]$/.test(textOf(rec.bytes)), 'вместо испорченного открывается последняя целая копия', rec && textOf(rec.bytes));
    S.sit(); await S.play('после', 1);
    ok(S.raw().includes(Buffer.from(bad).toString('hex')), 'испорченная запись лежит отдельно, не затёрта');
    ok(textOf(S.idb.data.get('planet').bytes) === 'после', 'дальше игра сохраняется как обычно');
    // испорчено, а копий нет (старое сохранение, до кольца): испорченное всё равно не затирается
    const Z = site(), only = hurt(save('единственный')); await Z.H._idb.put('planet', { bytes: only, at: 5, gt: 600 });
    const z = await Z.H.pickSave(); ok(!z || !z.bytes || !z.bytes.length, 'целых копий нет — движку испорченное не отдаётся');
    Z.sit(); await Z.play('новый', 1); await Z.play('новый 2', 30);
    ok(Z.raw().includes(Buffer.from(only).toString('hex')), 'единственное испорченное не затёрто новым миром');
  });
  await sec('saves', 'кольцо копий: 3–5 штук, есть свежая и старая, место не растёт', async () => {
    const S = site(); S.sit();
    for (let m = 1; m <= 600; m++) await S.play('минута ' + m, 1);   // 10 часов игры, запись раз в минуту
    const R = S.ctx.D37HubSaves, L = R ? await S.H._saves.list('planet') : [];
    ok(L.length >= 3 && L.length <= 5, 'копий от 3 до 5', L.length);
    const ages = L.map(e => Math.round((S.clock.now - e.at) / 60000)).sort((a, b) => a - b);
    ok(ages[0] <= 21 && ages.some(a => a >= 30 && a <= 180) && ages[ages.length - 1] >= 180, 'есть копия до 20 минут, около часа и старше 3 часов', ages);
    ok(S.all().length <= 6, 'записей с миром не больше шести', S.all().length);
  });
  await sec('saves', '«вернуть прошлое сохранение» — кнопка есть и работает, нынешний мир остаётся в копиях', async () => {
    const S = site(); S.sit();
    for (let i = 1; i <= 5; i++) await S.play('шаг ' + i, 30);
    Object.assign(S.st, { h: null, active: false, mode: '' });
    S.page.textContent = ''; await S.H._ui.saveSheet(); await tick();
    const b = findBtn(S, /[Вв]ернуть прошлое сохранение/); ok(!!b, 'в «Сохранение» есть «Вернуть прошлое сохранение»', S.page.textContent.slice(0, 200));
    if (!b) return;
    await b.click(); await tick(20);
    const row = findBtn(S, /^Вернуть$/); ok(!!row, 'в списке копий есть «Вернуть»', S.page.textContent.slice(0, 300));
    await row.click(); await tick(20);
    const now = textOf(S.idb.data.get('planet').bytes); ok(/^шаг [1-4]$/.test(now), 'мир вернулся к копии', now);
    ok(S.all().includes('шаг 5'), 'мир, который был до возврата, остался в копиях', S.all());
    const rec = await S.H.pickSave(); ok(textOf(rec.bytes) === now, '«Продолжить» открывает возвращённую копию');
  });
  await sec('saves', 'новый мир и «Начать заново» не уничтожают старый', async () => {
    const S = site();
    await S.H._idb.put('planet', { bytes: save('старый мир 40 часов'), at: S.clock.now - 9e6, gt: 144000 });
    await S.open('/hub/play/new'); S.world.text = 'новый 1'; await S.H.saveWorld('auto'); await tick();
    await S.H.close('route'); await S.open('/hub/play/new'); S.world.text = 'новый 2'; await S.H.saveWorld('auto'); await tick();
    await S.H.close('route'); await S.open('/hub/play/new'); for (let i = 0; i < 90; i++) await S.play('новый 3', 2);
    ok(S.all().includes('старый мир 40 часов'), 'три новых мира подряд и 3 часа игры — мир на 40 часов всё ещё в копиях', S.all());
    await S.H.close('route'); S.page.textContent = ''; await S.H._ui.saveSheet(); await tick();
    const b = findBtn(S, /Начать заново/); await b.click(); await tick(20);
    ok(S.all().includes('старый мир 40 часов') && S.all().includes('новый 3'), '«Начать заново» — мир уходит в копии', S.all());
    ok(!/вернуть их будет нельзя/.test(S.confirms.join(' ')), 'вопрос больше не обещает, что вернуть нельзя', S.confirms);
    const head = S.idb.data.get('planet'); ok(!(head && head.bytes && head.bytes.length), 'в слоте пусто — игра начнётся заново');
  });
  await sec('saves', 'движок не открыл сохранение: оно не затёрто, открыта прошлая копия', async () => {
    let refuse = 'последнее';
    const S = site({ onStart: (a, w) => { const t = textOf(a.save); if (t === refuse) { a.onMessage({ t: 'error', code: 'save', msg: 'too many parts' }); w.text = 'пустой мир'; } else w.text = t || 'пустой мир'; } });
    S.sit(); for (const t of ['раз', 'два', 'три', 'последнее']) await S.play(t, 30);
    Object.assign(S.st, { h: null, active: false, mode: '' });
    await S.open('/hub/play'); await new Promise(r => setTimeout(r, 300)); await tick(20);
    await S.H.saveWorld('auto'); await tick();
    ok(S.all().includes('последнее'), 'сохранение, которое движок не открыл, на месте', S.all());
    ok(!S.all().includes('пустой мир') && textOf((S.idb.data.get('planet') || {}).bytes) === 'три', 'открыта прошлая копия, пустой мир никуда не записан', S.all());
  });
  await sec('saves', 'движок не открывает ни одну копию: ничего не потеряно, новый мир сохраняется отдельно, без вечных перезапусков', async () => {
    const S = site({ onStart: (a, w) => { if (a.save && a.save.length) a.onMessage({ t: 'error', code: 'save', msg: 'version' }); w.text = 'пустой мир'; } });
    S.sit(); for (const t of ['раз', 'два', 'три', 'четыре']) await S.play(t, 30);
    Object.assign(S.st, { h: null, active: false, mode: '' });
    await S.open('/hub/play'); await new Promise(r => setTimeout(r, 300)); await tick(30);
    ok(S.starts.length === 3, 'запусков не больше трёх', S.starts.length);
    await S.H.saveWorld('auto'); await tick();
    ok(['раз', 'два', 'три', 'четыре'].every(t => S.all().includes(t)), 'все старые сохранения на месте', S.all());
    ok(textOf(S.idb.data.get('planet').bytes) === 'пустой мир', 'новый мир сохраняется', textOf(S.idb.data.get('planet').bytes));
  });
  await sec('saves', 'браузер без хранилища (приватное окно): игра идёт, про это сказано честно', async () => {
    const S = site({ noIdb: true }); S.sit(); await S.play('раз', 1);
    ok(!/^Сохранено/.test(S.st.status) && /не хранит/.test(S.st.status), 'не «Сохранено», а почему нет', S.st.status);
    const r = await S.H.pickSave(); ok(r && textOf(r.bytes) === 'раз', 'до закрытия вкладки мир помнится');
  });
  await sec('shared', 'копию общей планеты можно открыть как свой мир, свой мир уходит в копии', async () => {
    const S = site();
    await S.H._idb.put('planet', { bytes: save('мой мир'), at: 5, gt: 7200 });
    await S.open('/hub/play?join=ABCDEF'); await S.play('общая 1', 1); await S.play('общая 2', 20); await S.H.close('route'); await tick();
    S.page.textContent = ''; await S.H._ui.copiesSheet(); await tick(10);
    const sec = S.page.querySelector('[data-world="planet-shared"]'); ok(!!sec, 'в списке есть общая планета', S.page.textContent);
    await sec.querySelectorAll('button')[0].click(); await tick(20);
    ok(textOf(S.idb.data.get('planet').bytes) === 'общая 2' && S.all().includes('мой мир'), 'общая стала своей, свой мир — в копиях', S.all());
  });
  await sec('saves', 'место кончилось: «сохранено» не говорим, игра не перестаёт сохранять', async () => {
    const S = site(); S.sit(); await S.play('до', 1);
    S.idb.abortWrites = true;
    const r = await Promise.race([S.play('не влезло', 1), new Promise(x => setTimeout(() => x('зависло'), 500))]);
    ok(r !== 'зависло', 'запись, которую браузер отменил, не вешает сохранения навсегда', r);
    ok(!/^(☁️ )?Сохранено/.test(S.st.status), 'при отказе браузера не написано «Сохранено»', S.st.status);
    S.idb.abortWrites = false; Object.assign(S.st, { saveBusy: S.st.saveBusy });
    await Promise.race([S.play('снова есть место', 1), new Promise(x => setTimeout(x, 300))]);
    ok(textOf(S.idb.data.get('planet').bytes) === 'снова есть место', 'место появилось — сохраняем дальше', textOf(S.idb.data.get('planet').bytes));
    // место на 3 мира: старые копии уступают место новому сохранению
    const Q = site(); Q.sit(); for (let i = 1; i <= 5; i++) await Q.play('мир ' + i, 30);
    Q.idb.quota = save('мир 1').length * 3 + 4; await Q.play('мир 6', 30);
    ok(textOf(Q.idb.data.get('planet').bytes) === 'мир 6', 'тесно — уходит старая копия, а не новое сохранение', Q.all());
  });
  await sec('cloud', 'облако: испорченный файл не берём, проигравшую версию не выбрасываем', async () => {
    const C = fakeCloud({ world: 'planet', ver: 5, gt: 9000, at: new Date(Date.UTC(2026, 11, 22, 11)).toISOString() }, hurt(save('облако')));
    const S = site({ user: USER, cloud: C });
    await S.H._idb.put('planet', { bytes: save('здешний'), at: S.clock.now - 1e6, gt: 3000, cloud: { on: true, ver: 4, dirty: false } });
    const r = await S.H.pickSave(); await tick();
    ok(r && textOf(r.bytes) === 'здешний' && textOf(S.idb.data.get('planet').bytes) === 'здешний', 'испорченная копия из облака не заменила целый мир', r && textOf(r.bytes));
    C.bytes = save('облако'); S.idb.data.get('planet').cloud = { on: true, ver: 4, dirty: true };
    const r2 = await S.H.pickSave(); await tick();
    ok(textOf(r2.bytes) === 'облако' && S.all().includes('здешний'), 'в облаке мир новее — взят он, здешний остался в копиях', S.all());
    const C2 = fakeCloud({ world: 'planet', ver: 9, gt: 60, at: new Date(Date.UTC(2026, 11, 22, 11)).toISOString() }, save('облако с телефона'));
    const T = site({ user: USER, cloud: C2 });
    await T.H._idb.put('planet', { bytes: save('здешний'), at: T.clock.now - 1e6, gt: 3000, cloud: { on: true, ver: 4, dirty: true } });
    const r3 = await T.H.pickSave(); await tick(20);
    ok(textOf(r3.bytes) === 'здешний' && T.all().includes('облако с телефона'), 'оставили здешний — версия из облака в копиях, а не потеряна', T.all());
  });
  await sec('cloud', 'выход во время отправки в облако не теряет последнее', async () => {
    let free; const C = fakeCloud(null, null); C.slow = new Promise(r => { free = r; });
    const S = site({ user: USER, cloud: C }); S.sit(); S.world.text = 'первое';
    const p = S.H.saveWorld('auto'); await tick(20);
    S.world.text = 'последнее перед выходом'; S.clock.now += 5000;
    const q = S.H.saveWorld('exit'); await tick(20);
    ok(textOf((S.idb.data.get('planet') || {}).bytes) === 'последнее перед выходом', 'последний мир записан, пока прошлый ещё уходит в облако', textOf((S.idb.data.get('planet') || {}).bytes));
    free(); await p; await q; await tick(20);
    const rec = S.idb.data.get('planet');
    ok(textOf(rec.bytes) === 'последнее перед выходом' && rec.cloud && rec.cloud.ver >= 1, 'отправка кончилась — запись цела, версия облака известна', rec.cloud);
  });

  // ═══ 24.12: комнаты по приглашению и плашка доната при больной базе ═══
  await sec('open', 'занятие человека → кнопка «Присоединиться»: в игру по приглашению — только от друга', async () => {
    const at = (S, g, v) => S.ctx.D37Join.joinTarget({ d: { g, c: 'K7M2QX', v, n: 1, m: 4 } });
    const S = site();
    ok(at(S, 'kolesoboy', 'o') === null, '«для всех» «Колесобоя» (старая страница, написано руками) → кнопки нет', at(S, 'kolesoboy', 'o'));
    ok((at(S, 'kolesoboy', 'f') || {}).code === 'K7M2QX', 'друг в «Колесобое» → кнопка есть', at(S, 'kolesoboy', 'f'));
    ok((at(S, 'klet2', 'o') || {}).href === '/hub/play/klet2/K7M2QX', '«Клеточки» для всех → как раньше', at(S, 'klet2', 'o'));
    ok((at(site({ kolOpen: true }), 'kolesoboy', 'o') || {}).code === 'K7M2QX', 'выключатель открыт → «Колесобой» как все');
  });
  // R-LATE-1223-34 «мультиплеер должен быть уже движковым подхватываться»: в движке написали новую игру (zzz), сборку положили на сайт —
  // у игры сразу есть плитка, карточка, страница, «Играть с людьми», комната и ссылка; на сайте не дописано ни строчки
  await sec('newgame', 'новая игра движка появляется на сайте сама', async () => {
    const { make } = await import('./make-engine-games.mjs');
    const root = fs.mkdtempSync(path.join(process.env.D37_TMP || require('os').tmpdir(), 'engine-games-')), put = (f, v) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), typeof v === 'string' ? v : JSON.stringify(v)); };
    try {
      const old = {"games": [{"id": "klet2", "game": "klet2", "title": "РљР»РµС‚РѕС‡РєРё", "about": "Р–РёРІР°СЏ РєР°РїР»СЏ: РµС€СЊ, СЂР°СЃС‚Рё, РіР»РѕС‚Р°Р№ Рё РІС‹Р±РёСЂР°Р№СЃСЏ", "icon": "cell", "scene": "klet2", "people": 16, "age": 0}, {"id": "hole2", "game": "hole2", "title": "Р§С‘СЂРЅР°СЏ РґС‹СЂР°", "about": "РџСЂРѕСЃС‚СЂР°РЅСЃС‚РІРѕ РіРЅС‘С‚СЃСЏ: РіР»РѕС‚Р°Р№, Р»РѕРІРё Р»СѓРЅС‹, РєСЂСѓР¶РёСЃСЊ РІРґРІРѕС‘Рј", "icon": "hole", "scene": "hole2", "people": 8, "age": 0}, {"id": "umode", "game": "umode", "title": "Р РµР¶РёРј РёР· С„Р°Р№Р»Р°", "about": "Р РµР¶РёРј, СЃРѕР±СЂР°РЅРЅС‹Р№ РёР· Р±Р»РѕРєРѕРІ: РїСЂР°РІРёР»Р° Р»РµР¶Р°С‚ РІ С„Р°Р№Р»Рµ", "icon": "blocks", "scene": "umode", "people": 8, "age": 0}, {"id": "board", "game": "board", "title": "РљСЂРµСЃС‚РёРєРё-РЅРѕР»РёРєРё", "about": "РўСЂРё РІ СЂСЏРґ: СЃ РґСЂСѓРіРѕРј, СЃ Р±РѕС‚РѕРј РёР»Рё РІРґРІРѕС‘Рј РЅР° РѕРґРЅРѕРј СЌРєСЂР°РЅРµ", "icon": "grid", "scene": "board", "people": 8, "age": 0}, {"id": "kolesoboy", "game": "arena", "title": "РљРѕР»РµСЃРѕР±РѕР№", "about": "РњСЏС‡, РјР°С€РёРЅС‹, РґРІРµ РєРѕРјР°РЅРґС‹", "icon": "car", "scene": "kolesoboy_s1_w1001", "people": 8, "age": 0}]};   // свой список пяти прежних игр: настоящий опустел 25.12, когда все они перешли на сборку со списком
      const zzz = { id: 'zzz', game: 'zz', was: ['zz'], title: 'Зызыка', about: 'Кто громче', icon: 'worm', scene: 'zzz_a', seats: 4, people: 12, age: 12, picks: [] };
      put('d37-config/games-old.json', old); put('d37/build.json', { id: 'aaaaaa1111' });
      put('d37-config/games/kolesoboy.json', { id: 'kolesoboy', title: 'Колесобой — пре-демо', engine: { build: 'bbbbbb2222' } });
      ok(make(root).rows.length === 5 && !make(root).bad.length, 'сборки без своего списка — пять прежних игр', make(root).bad);
      put('d37-builds/bbbbbb2222/games.json', { v: 1, games: [zzz, { ...zzz, id: 'kolesoboy', game: 'arena', title: 'Колесобой', people: 16 }, { ...zzz, id: 'one', game: 'one', people: 1 }] });
      let m = make(root);
      ok(!m.rows.some(r => r.id === 'zzz') && m.rows.find(r => r.id === 'kolesoboy').people === 16, 'закреплённая сборка подаёт только свою игру', m.rows);
      ok(m.stale.join() === 'kolesoboy' && m.bad.length === 1, 'старая строка игры, у которой сборка уже со списком, — ошибка', m.bad);
      put('d37/games.json', { v: 1, games: [zzz, { ...zzz, id: 'one', game: 'one', people: 1 }, { ...zzz, id: '<b>', game: 'x' }] }); put('d37-config/games-old.json', { games: [] });
      m = make(root);
      ok(m.rows.map(r => r.id).sort().join() === 'kolesoboy,zzz', 'игра на одного и странное имя в список не попадают', m.rows);
      const S = site({ list: m.out, more: ['js/features/hub2.js', 'js/features/modepage.js', 'js/features/join-p2p.js'] }), C = S.ctx;
      const t = C.D37Hub.TILES.find(t => t.id === 'zzz');
      ok(t && t.href === '/hub/play/zzz' && t.title === 'Зызыка' && t.icon === '🪱' && t.age === '12+' && /с друзьями/.test(t.sub), 'плитка', t);
      ok(C.D37Hub2.ROWS.find(r => r.id === 'big').items.includes('e-zzz'), 'карточка в ряду «Большие режимы»');
      const it = C.D37Hub2.item('e-zzz'); ok(it && it.play === '/hub/play/zzz' && it.join === 'zzz' && it.href === '/hub/mode/e-zzz', 'карточка ведёт на страницу и в игру', it);
      const p = await C.D37Mode._resolve('e-zzz'); ok(p && p.kind === 'engine' && p.join === 'zzz' && p.play === '/hub/play/zzz/v-solo', 'страница игры с «Играть с людьми»', p);
      ok(C.D37Join.GAMES.zzz && C.D37Join.GAMES.zzz.max === 12 && await C.D37Join.bridge() === true, 'комнаты: 12 человек', C.D37Join.GAMES.zzz);
      ok((C.D37Join.joinTarget({ d: { g: 'zzz', c: 'K7M2QX', v: 'f', n: 1, m: 4 } }) || {}).href === '/hub/play/zzz/K7M2QX', 'к другу в неё — кнопкой');
      ok(C.D37Join.joinTarget({ d: { g: 'zzz', c: 'K7M2QX', v: 'o', n: 1, m: 4 } }) === null, 'для чужих новая игра закрыта, пока её не откроют в config.js');
      await S.open('/hub/play/zzz'); const a = S.starts[S.starts.length - 1];
      ok(a && a.scene === 'zzz_a' && !a.save && a.saves === false, 'открывается её сцена, мир игрока не читают и не пишут', a && { scene: a.scene, saves: a.saves });
      ok(/Зызыка/.test(S.doc.body.textContent) || /Зызыка/.test((S.doc.body.querySelector('.hub-title') || {}).textContent || ''), 'название в игре');
      const off = site({ list: 'var D37_ENGINE_GAMES = [];', more: ['js/features/hub2.js', 'js/features/modepage.js'] }).ctx;
      ok(await off.D37Join.bridge() === false && (await off.D37Mode._resolve('e-klet')).join === '', 'список пуст → комнаты прячутся, игры остаются');
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
    // ни одного списка руками: имена игр движка с комнатами не перечислены подряд ни в одном из файлов
    for (const f of ['hub', 'hub2', 'modepage', 'join', 'join-p2p']) { const s = fs.readFileSync(path.join(SITE, 'js/features/' + f + '.js'), 'utf8').replace(/^\s*\/\/.*$/gm, ''); ok(!/klet2\W[^\n]{0,40}hole2\W[^\n]{0,40}(umode|board)/.test(s), f + '.js: список игр руками'); }
  });
  await sec('donate', 'плашка доната: база не отвечает — вопросы всё реже, а не без конца', async () => {
    const src = f => fs.readFileSync(path.join(SITE, f), 'utf8').replace(/\r\n/g, '\n');
    const prof = src('js/features/profile.js'), a = prof.indexOf('function donateMode(){'), z = prof.indexOf("window.addEventListener('d37:auth'", a);
    ok(a > 0 && z > a && z - a < 9000, 'плашка нашлась в profile.js');
    const page = answers => {   // настоящие premium.js и плашка, свои часы; answers(k) — что ответил сервер на вопрос k
      const el = {}, P = { now: 0, q: [], asked: [], el, ls: {} }, ls = new Map();
      const box = id => (el[id] = el[id] || { id, textContent: '', innerHTML: '', appendChild(){}, append(){}, classList: { add(){}, remove(){}, toggle(){} }, setAttribute(){} });
      const ctx = { console, Promise, Math, JSON, Date, Map, Set, Object, Array, String, Number, Boolean, RegExp, Error, parseInt, isNaN, URL, esc: String, currentUser: null, currentProfile: null,
        document: { body: { dataset: { route: 'donate' } }, head: box('head'), getElementById: box, createElement: () => box('x'), querySelector: () => null, querySelectorAll: () => [], addEventListener(){}, readyState: 'complete' },
        localStorage: { getItem: k => ls.has(k) ? ls.get(k) : null, setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) }, location: { href: '', hash: '' }, navigator: {},
        CustomEvent: class { constructor(t, i){ this.type = t; this.detail = i && i.detail; } }, addEventListener: (t, f) => { (P.ls[t] = P.ls[t] || []).push(f); }, dispatchEvent: e => { for (const f of P.ls[e.type] || []) f(e); },
        setTimeout: (f, ms) => { const t = { at: P.now + (ms || 0), f }; P.q.push(t); return t; }, clearTimeout: t => { P.q = P.q.filter(x => x !== t); }, setInterval: () => 0, clearInterval(){},
        sbClient: { rpc: async name => { if (name !== 'donor_me') return { data: null, error: { code: '500' } }; P.asked.push(P.now); if (P.asked.length > 200) return new Promise(() => {}); return answers(P.asked.length) || { data: null, error: { code: '500', message: 'timeout' } }; } } };
      ctx.window = ctx.globalThis = ctx.self = ctx; vm.createContext(ctx);
      vm.runInContext(src('js/core/premium.js'), ctx, { filename: 'premium.js' }); vm.runInContext(prof.slice(a, z), ctx, { filename: 'profile.js' });
      P.ctx = ctx; P.draw = () => vm.runInContext('renderDonateVipHint()', ctx);
      ctx.addEventListener('d37:donor', () => { if (ctx.document.body.dataset.route === 'donate') P.draw(); });   // как в profile.js
      P.go = async ms => { const end = P.now + ms; await tick(12); for (;;) { P.q.sort((x, y) => x.at - y.at); const t = P.q[0]; if (!t || t.at > end) break; P.q.shift(); P.now = Math.max(P.now, t.at); t.f(); await tick(12); } P.now = end; };
      return P;
    };
    const P = page(() => null); P.draw(); await P.go(1000);
    ok(P.asked.length === 1, 'в начале — один вопрос', P.asked.length);
    P.draw(); P.draw(); await P.go(28000); ok(P.asked.length === 1, 'плашку рисуют ещё — новых вопросов нет', P.asked.length);
    await P.go(2000); ok(P.asked.length === 2, 'через 30 с — второй', P.asked);
    await P.go(3600e3); ok(P.asked.length === 6, 'за час не больше шести', P.asked);
    ok(P.asked.map(t => Math.round(t / 1000)).join() === '0,30,90,210,450,930', 'всё реже: 30 с, 1, 2, 4, 8 минут', P.asked);
    ok(/Донатер|VIP/.test(P.el.donateVipTitle.textContent) && P.el.donateVipText.innerHTML.length > 40, 'и без ответа человек видит, что даёт донат', P.el.donateVipTitle.textContent);
    const rt = src('js/ui/router.js'), line = rt.split('\n').find(l => l.includes("route==='donate' && typeof renderDonateVipHint")); ok(!!line, 'строка страницы в router.js');
    P.ctx.route = 'donate'; vm.runInContext(line, P.ctx); await P.go(1000); ok(P.asked.length === 7, 'страницу открыли заново — спросили ещё раз', P.asked.length);
    const Q = page(k => k === 2 ? { data: { ok: false, mode: 'off', level: 0 }, error: null } : null); Q.draw(); await Q.go(31000); const shown = Q.el.donateVipText.innerHTML;
    await Q.go(3600e3); ok(Q.asked.length === 2 && Q.ctx.D37Donor.ready() === true && /поддержка стрима/.test(shown), 'ответ пришёл со второго раза: плашка нарисована, вопросов больше нет', [Q.asked, shown.slice(0, 80)]);
    const L = page(() => null); L.draw(); await L.go(1000); L.ctx.document.body.dataset.route = 'home'; await L.go(3600e3); ok(L.asked.length === 1, 'ушёл со страницы — тихо', L.asked);
  });

  console.log('fix-first-test: ' + pass + ' прошло, ' + fail + ' упало');
  process.exit(fail ? 1 : 0);
})();
