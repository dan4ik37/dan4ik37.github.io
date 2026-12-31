// newyear-show.js — салюты хозяина сайта сразу во всех новогодних дворах (31.12.2026). Дополняет newyear.js; без ключа в NEWYEAR_SHOW_KEY спит.
// Его страница шлёт каждый запуск в живой канал 'newyear-show-1', вкладка хозяина каждой комнаты слышит и говорит то же слово своему движку.
// ПИСАТЬ В КАНАЛ МОЖЕТ КТО УГОДНО, поэтому верим не каналу, а подписи (ECDSA P-256, WebCrypto):
//   • закрытый ключ сделан в браузере хозяина сайта и лежит там же (IndexedDB), прочесть или скопировать его нельзя (extractable: false);
//     в коде сайта — только открытый (js/core/config.js NEWYEAR_SHOW_KEY), он не тайна;
//   • в каждом письме время и растущий номер, оба под подписью: старое (больше 15 секунд) и уже слышанное письмо не сработает второй раз;
//   • слово — только из списка (салюты, батарея, финал, отсчёт, сани), не чаще четырёх в секунду.
// Пока показ идёт (раз в 15 секунд приходит подписанное «я здесь»), пульт в других комнатах спрятан: strip off. Замолчал на 45 секунд —
// пульты возвращаются. Кнопки показа видит администратор сайта; это удобство, а не защита — защищает подпись.
(() => {
  'use strict';
  const root = window, doc = document;
  if (root.D37NewYearShow || !root.D37NewYear) return;
  const CH = 'newyear-show-1', FRESH = 15000, BEAT = 15000, SILENT = 45000, DB = 'd37_newyear_show', ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
  const DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const KEY = (() => { let k = ''; try { k = NEWYEAR_SHOW_KEY; } catch (e) {} if (DEV) { try { k = localStorage.getItem('d37_ny_show_key') || k; } catch (e) {} } return /^[A-Za-z0-9_-]{87}$/.test(k) ? k : ''; })();   // свой компьютер: тест подставляет свой открытый ключ
  const NY = root.D37NewYear, WORDS = new RegExp('^(?:fire (?:' + NY.KINDS.join('|') + ')(?: [0-8])?|volley|finale|count|arrive)$');
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const text = m => new TextEncoder().encode(['d37-newyear-show', 1, m.t, m.n, m.c].join('|'));
  // не больше n за секунду
  const bucket = n => { let left = n, at = performance.now(); return () => { const now = performance.now(); left = Math.min(n, left + (now - at) / 1000 * n); at = now; if (left < 1) return false; left--; return true; }; };

  // ═══ Ключ хозяина сайта ═══
  const store = (mode, f) => new Promise((res, rej) => {
    const o = indexedDB.open(DB, 1); o.onupgradeneeded = () => o.result.createObjectStore('k'); o.onerror = () => rej(o.error);
    o.onsuccess = () => { const d = o.result, t = d.transaction('k', mode), r = f(t.objectStore('k')); t.oncomplete = () => { d.close(); res(r.result); }; t.onerror = t.onabort = () => { d.close(); rej(t.error); }; };
  });
  let mine = null;   // { priv, pub }
  async function load(){ try { const k = await store('readonly', s => s.get('key')); if (k && k.priv && k.pub) mine = k; } catch (e) {} return mine; }
  async function make(){
    if (await load()) return mine;   // второй раз не делаем: старый открытый ключ уже в коде сайта
    const p = await crypto.subtle.generateKey(ALG, false, ['sign', 'verify']);
    const k = { priv: p.privateKey, pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)) };
    await store('readwrite', s => s.put(k, 'key')); mine = k;
    return k;
  }

  // ═══ Канал ═══ Один для всех, поэтому прямо Supabase: свой сервер и запасной путь развели бы людей по двум каналам
  let ch = null, up = false;
  function join(){
    if (ch) return true;
    const key = Math.random().toString(36).slice(2, 12), c = DEV && root.__d37P2PChannel ? root.__d37P2PChannel(CH, key) : typeof sbClient !== 'undefined' && sbClient ? sbClient.channel(CH, { config: { broadcast: { self: false } } }) : null;
    if (!c) return false;
    ch = c; c.on('broadcast', { event: 'c' }, m => { hear(m && (m.payload || m)).catch(() => {}); });
    c.subscribe(s => { if (ch === c) { up = s === 'SUBSCRIBED'; if (up && sending) send('here'); } });
    return true;
  }
  function part(){
    const c = ch; if (!c) return; ch = null; up = false;
    try { if (typeof sbClient !== 'undefined' && sbClient && sbClient.removeChannel && !(DEV && root.__d37P2PChannel)) sbClient.removeChannel(c); else c.unsubscribe(); } catch (e) {}
  }

  // ═══ Отправить ═══
  let sending = false, last = 0;
  const outs = bucket(4);
  // канал ещё соединяется — слово ждёт его до восьми секунд, а не пропадает молча
  async function ready(){ for (let i = 0; i < 32 && !up && sending; i++) await new Promise(r => setTimeout(r, 250)); return up; }
  async function send(c){
    if (!sending || !mine) return false;
    if (!up && !(c !== 'here' && c !== 'bye' && await ready())) return false;
    if (c !== 'here' && c !== 'bye' && (!WORDS.test(c) || !outs())) return false;
    const t = Math.round(NY.utc()), m = { t, n: last = Math.max(last + 1, t), c };
    m.s = b64(await crypto.subtle.sign(SIG, mine.priv, text(m)));
    try { if (await ch.send({ type: 'broadcast', event: 'c', payload: m }) === 'timed out') return false; } catch (e) { return false; }
    return c === 'here' || c === 'bye' ? true : m.n;
  }
  function show(on){
    if (on && !(mine && mine.pub === KEY && join())) return false;
    if (!on && sending) send('bye').finally(() => { sending = false; });
    if (on) { sending = true; live = 0; send('here'); }
    return true;
  }

  // ═══ Услышать ═══
  // «запустил»: вкладка хозяина двора отвечает номером письма. Подписи у ответа нет, он только для надписи у того, кто запускал
  const heard = new Map();
  const answered = n => new Promise(r => { let i = 0; const t = setInterval(() => { if (heard.has(n) || ++i > 20) { clearInterval(t); r(heard.get(n) || 0); } }, 200); });
  let pub = null, seen = 0, live = 0, bare = false;
  const looks = bucket(20), words = bucket(4);   // чужой мусор не должен занять процессор проверкой подписей
  async function hear(m){
    if (sending && m && Number.isSafeInteger(m.ok)) { if (heard.size > 200) heard.clear(); heard.set(m.ok, (heard.get(m.ok) || 0) + 1); return; }
    if (sending || !m || typeof m !== 'object' || typeof m.c !== 'string' || typeof m.s !== 'string' || m.s.length !== 86 || !Number.isSafeInteger(m.t) || !Number.isSafeInteger(m.n)) return;
    if (m.c !== 'here' && m.c !== 'bye' && !WORDS.test(m.c)) return;
    if (Math.abs(NY.utc() - m.t) > FRESH || m.n <= seen || !looks()) return;
    pub = pub || await crypto.subtle.importKey('raw', raw(KEY), ALG, false, ['verify']);
    if (!await crypto.subtle.verify(SIG, pub, raw(m.s), text(m)) || m.n <= seen) return;
    seen = m.n; live = m.c === 'bye' ? 0 : performance.now();
    tick();
    if (WORDS.test(m.c) && NY.host() && words() && !/^отказ/.test(NY.run(m.c) || 'отказ')) { try { ch.send({ type: 'broadcast', event: 'c', payload: { ok: m.n } }).catch(() => {}); } catch (e) {} }
  }
  const isLive = () => !!live && performance.now() - live < SILENT;
  // раз в секунду: слушаем, пока двор открыт; пульт в комнате прячем, только пока показ идёт
  let beat = 0, was = null;
  function tick(){
    const s = NY.state;
    if (s !== was) { was = s; bare = false; }
    if (!s || !s.ready) { if (!s && ch) { if (sending) show(false); setTimeout(() => { if (!NY.state) part(); }, 500); live = 0; } return; }
    if (!KEY) return;
    join();
    if (sending && performance.now() - beat > BEAT) { beat = performance.now(); send('here'); }
    const off = isLive() && !sending; if (off !== bare && NY.run('strip ' + (off ? 'off' : 'on'))) bare = off;
  }
  setInterval(tick, 1000);
  if (KEY) load();   // есть ли в этом браузере ключ показа: от этого зависит кнопка 🎆

  // ═══ Кнопки администратора сайта в пульте ═══
  const admin = () => { try { return currentRole === 'admin'; } catch (e) { return false; } };
  function ui(box){
    if (!admin() || !root.crypto || !crypto.subtle || !root.indexedDB) return;
    const el = (t, c, x) => { const n = doc.createElement(t); n.className = c; if (x) n.textContent = x; return n; };
    const p = el('div', 'nyd-show'), note = el('small', ''), b = el('button', 'gb-k'); b.type = 'button'; p.append(b, note); box.append(p);
    const paint = () => {
      b.setAttribute('aria-pressed', String(sending));
      if (!mine) { b.textContent = 'Сделать ключ показа'; note.textContent = 'Один раз, в этом браузере. Потом твои салюты увидят во всех комнатах.'; }
      else if (mine.pub !== KEY) { b.textContent = 'Скопировать открытый ключ'; note.textContent = 'Ключ готов. Эту строку надо вписать в сайт (NEWYEAR_SHOW_KEY), она не тайна: ' + mine.pub; }
      else { b.textContent = sending ? 'Показ во всех комнатах идёт' : 'Показывать во всех комнатах'; note.textContent = sending ? 'Каждый твой салют видят во всех дворах. Нажми, чтобы закончить.' : 'Другие хозяева не смогут запускать салюты, пока идёт показ.'; }
    };
    b.addEventListener('click', async () => {
      try {
        if (!mine) await make();
        else if (mine.pub !== KEY) { await navigator.clipboard.writeText(mine.pub); b.textContent = 'Скопировано'; return; }
        else if (!show(!sending)) { note.textContent = 'Нет связи с сайтом, попробуй ещё раз.'; return; }
      } catch (e) { note.textContent = 'Не получилось: ' + String(e && e.message || e).slice(0, 80); return; }
      setTimeout(paint, 150);
    });
    load().then(paint);
  }
  root.D37NewYearShow = { get owner(){ return !!KEY && !!mine && mine.pub === KEY && admin(); }, ui, send, show, answered, make, load, get sending(){ return sending; }, get live(){ return isLive(); }, get up(){ return up; } };
})();
