// ═══════════════════════════════════════
//  СТУДИЯ: 2D-ИГРЫ НА НАШЕМ ДВИЖКЕ (R-LATE-1223-24; владелец 23.12: «надо наш движок сделать и для 2 д игр нормальным»). Флаг STUDIO_FLAT
// ═══════════════════════════════════════
// #/games/studio/flat/new/<заготовка> — новый проект; …/flat/open/<проект> — проект этого браузера; /play/studio/flat/g#<игра> — игра
// друга прямо в ссылке (после решётки: на сервер она не уходит); …/flat/play/<id> — игра, сохранённая на сайте (ссылка
// …/arena/play/<id> приходит сюда же).
// Здесь — только страница: кнопки, полка, поля, окно «Другу». Что можно поставить, чем это управляется, правила, физика, картинка и
// проверка файла — в движке (crates/d37-flat); его маленькая программа лежит в HUB_FLAT (flat.wasm + flat.js, ≈ 225 КБ сжато).
// Списков предметов и настроек тут нет: полка и поля строятся из ответа движка (kit), новое в движке появляется здесь само.
// Рука, кнопки и помощник-ИИ говорят с редактором одними и теми же действиями (ops). Чужой текст — только textContent / esc().
// Проекты: d37_flat_index, d37_flat_<id>, картинка d37_flat_pic_<id>. Сайт — те же функции, что у «Арены» (ugc_arena_*), без SQL.
(() => {
  const BASE = (() => { try { return typeof HUB_FLAT === 'string' && /^\/[a-z0-9/_-]+\/$/i.test(HUB_FLAT) ? HUB_FLAT : ''; } catch (e) { return ''; } })();
  const IDX = 'd37_flat_index', KEY = id => 'd37_flat_' + id, PIC = id => 'd37_flat_pic_' + id;
  const ver = () => (typeof GAMES_VER !== 'undefined' ? GAMES_VER : '1');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const touchy = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const num = v => (Math.round(v * 100) / 100).toLocaleString(document.documentElement.lang || 'ru');
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  // ── Значки кнопок: линии 24×24, цвет — от текста ──
  const I = {
    back: 'M15 5l-7 7 7 7', undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 016 6', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 00-6 6',
    pick: 'M6 3l12 9-6 1.2L15 20l-2.6 1L9.6 14 6 18z', paint: 'M14 4l6 6-9 9H5v-6zM12 6l6 6', erase: 'M9 19l-5-5 9-9 7 7-7 7zM9 19h11M8.5 9.5l6 6',
    rect: 'M4 6h16v12H4z', fill: 'M5 12l7-7 7 7-7 7zM12 5L9 2M20 15s2 2.4 2 3.8a2 2 0 01-4 0c0-1.400 2-3.800 2-3.800', hand: 'M8 12V6a1.500 1.500 0 013 0v5m0-6a1.500 1.500 0 013 0v6m0-5a1.500 1.500 0 013 0v8a6 6 0 01-6 6c-3 0-4.500-1.500-6-4l-2-3.500a1.500 1.500 0 012.500-1.500L8 14',
    plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', home: 'M4 11l8-7 8 7M6 10v9h12v-9', all: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', grid: 'M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16',
    link: 'M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1', play: 'M7 4l13 8-13 8z', stop: 'M6 6h12v12H6z', copy: 'M8 8h11v12H8zM5 16V4h11', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6',
    full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', sound: 'M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11', mute: 'M4 10v4h4l5 4V6L8 10zM16 10l5 5M21 10l-5 5', again: 'M20 12a8 8 0 11-2.500-5.800M20 4v5h-5', close: 'M6 6l12 12M18 6L6 18',
    bot: 'M5 9h14v10H5zM12 9V5M9 13.500v1M15 13.500v1M2.500 12v4M21.500 12v4', time: 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z', heart: 'M12 20S4 15 4 9a4 4 0 018-1.500A4 4 0 0120 9c0 6-8 11-8 11z', two: 'M8 11a3 3 0 100-6 3 3 0 000 6M3 19c0-3 2-5 5-5s5 2 5 5M16.500 11a2.500 2.500 0 100-5M16 14c3 0 5 2 5 5', more: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  };
  const ic = (n, fill) => `<svg viewBox="0 0 24 24" aria-hidden="true"${fill ? ' class="f"' : ''}><path d="${I[n]}"/></svg>`;
  const TOOLS = [['pick', 'Выбрать и двигать', 'V'], ['paint', 'Рисовать блоками', 'B'], ['erase', 'Стереть', 'E'], ['rect', 'Прямоугольник', 'R'], ['fill', 'Залить', 'F'], ['hand', 'Двигать поле', 'H']];
  const KEYCOL = { red: '#e5484d', yellow: '#f0b429', green: '#3fae6a', blue: '#4a8cff' };

  // ═══ Проекты этого браузера ═══
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
  const projects = () => { const a = read(IDX, []); return Array.isArray(a) ? a.filter(p => p && /^[a-z0-9]{4,24}$/.test(String(p.id))) : []; };
  const newId = () => 'f' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const fileOf = id => { try { return localStorage.getItem(KEY(id)); } catch (e) { return null; } };
  function saveProject(id, meta, text){
    try {
      if (text != null) localStorage.setItem(KEY(id), text);
      const a = projects(), was = a.find(p => p.id === id) || { id };
      localStorage.setItem(IDX, JSON.stringify([{ ...was, ...meta, updated: Date.now() }, ...a.filter(p => p.id !== id)].slice(0, 100)));
      return true;
    } catch (e) { return false; }
  }
  function dropProject(id){ try { localStorage.removeItem(KEY(id)); localStorage.removeItem(PIC(id)); localStorage.setItem(IDX, JSON.stringify(projects().filter(p => p.id !== id))); } catch (e) {} }
  const picOf = id => { try { const p = localStorage.getItem(PIC(id)); return p && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p) ? p : ''; } catch (e) { return ''; } };

  // ═══ Игра в ссылке: файл сжат и лежит в самом адресе — друг открывает без входа и без нашего сервера ═══
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const LINK_MAX = 60000, FILE_MAX = 65536;
  async function pump(bytes, stream, max){
    const r = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) { r.cancel().catch(() => {}); throw new Error('big'); } parts.push(value); }
    const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
  }
  async function pack(file){
    const raw = new TextEncoder().encode(JSON.stringify(file));
    if (typeof CompressionStream !== 'function') return '0' + b64(raw);
    return '1' + b64(await pump(raw, new CompressionStream('deflate-raw'), 1e6));
  }
  async function unpack(s){
    s = String(s || '');
    if (!/^[01][A-Za-z0-9_-]{8,}$/.test(s) || s.length > LINK_MAX) throw new Error('bad');
    const u = un64(s.slice(1));
    const raw = s[0] === '1' ? await pump(u, new DecompressionStream('deflate-raw'), FILE_MAX * 2) : u;
    return new TextDecoder().decode(raw);
  }

  // Адрес без перехода и ссылка другу (js/ui/router.js). Игра — после решётки: ни сервер, ни роутер её не видят
  const setUrl = h => { try { if (window.D37Route?.setUrl) D37Route.setUrl(h); else history.replaceState(null, '', h); } catch (e) {} };
  const linkWith = s => { const R = window.D37Route; return R && R.mode === 'path' ? R.abs('#/games/studio/flat/g') + '#' + s : location.origin + '/#/games/studio/flat/g/' + s; };
  const inUrl = b => b || (/^#[01][A-Za-z0-9_-]{8,}$/.test(location.hash) ? location.hash.slice(1) : '');

  // ═══ Движок страницы ═══
  let lib = null;
  function css(){
    if (document.getElementById('studio-flat-css')) return;
    const l = document.createElement('link'); l.id = 'studio-flat-css'; l.rel = 'stylesheet'; l.href = 'css/studio-flat.css?v=' + ver(); document.head.appendChild(l);
  }
  function engine(){
    if (window.D37Flat) return Promise.resolve(window.D37Flat);
    if (!BASE) return Promise.reject(new Error('off'));
    return lib ||= new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = BASE + 'flat.js'; s.async = true;
      s.onload = () => (window.D37Flat ? ok(window.D37Flat) : no(new Error('flat.js')));
      s.onerror = () => { lib = null; s.remove(); no(new Error('net')); };
      document.head.appendChild(s);
    });
  }
  let S = null;
  function unmount(){
    if (!S) return;
    const st = S; S = null;
    st.save?.(); st.dead = true;
    for (const f of st.off) { try { f(); } catch (e) {} }
    st.F?.dispose(); st.el.remove();
    document.documentElement.classList.remove('s3-open');
  }

  // Общая оболочка: холст, цифры игры, надписи, кнопки для пальцев, конец игры
  function shell(root, o){
    unmount(); css();
    const st = S = { root, off: [], dead: false, F: null, mode: o.play ? 'play' : 'edit', ...o };
    document.documentElement.classList.add('s3-open');
    // поверх всей страницы: внутри #games-page свой слой, и шапка сайта закрывала бы кнопки редактора
    const box = document.createElement('div'); root.textContent = '';
    box.innerHTML = `<div class="fl${o.play ? ' fl-guest' : ''}" data-mode="load">
      <header class="fl-top"></header>
      <div class="fl-mid"><aside class="fl-shelf" aria-label="Что поставить"></aside>
        <main class="fl-view"><canvas class="fl-cv" aria-label="Поле игры"></canvas>
          <div class="fl-hud" aria-live="off"></div><div class="fl-say" role="status" aria-live="polite" data-no-i18n></div>
          <div class="fl-hands" hidden></div><div class="fl-demo-t">Бот показывает путь. Нажми любую кнопку движения — и дальше играешь ты.</div>
          <div class="fl-zoom"></div><div class="fl-tip" role="status" aria-live="polite" hidden></div>
          <div class="fl-end" hidden></div><div class="fl-load" role="status"><i></i><span>Загружаем движок…</span></div></main>
        <aside class="fl-side" aria-label="Настройки"></aside></div>
      <div class="fl-pop" hidden></div></div>`;
    st.el = box.firstElementChild; st.q = s => st.el.querySelector(s); document.body.appendChild(st.el);
    const on = (t, n, f, x) => { t.addEventListener(n, f, x); st.off.push(() => t.removeEventListener(n, f, x)); };
    st.on = on;
    st.alive = () => S === st && !st.dead;
    let tipT = 0;
    st.tip = (t, bad, ms) => { const e = st.q('.fl-tip'); if (!e) return; clearTimeout(tipT); e.textContent = t || ''; e.hidden = !t; e.classList.toggle('bad', !!bad); if (t) tipT = setTimeout(() => { e.hidden = true; }, ms || (bad ? 6000 : 3500)); };
    return st;
  }
  function fail(st, text, retry){
    const b = st.q('.fl-load'); if (!b) return;
    b.hidden = false; b.classList.add('bad'); b.innerHTML = `<b></b><span class="fl-row">${retry ? '<button type="button" class="fl-btn" data-r="1">Повторить</button>' : ''}<a class="fl-btn ghost" href="#/games/studio">В студию</a></span>`;
    b.firstChild.textContent = text; b.querySelector('[data-r]')?.addEventListener('click', () => { if (st.alive()) retry(); });
  }
  async function start(st, again){
    const box = st.q('.fl-load'); box.classList.remove('bad'); box.innerHTML = '<i></i><span>Загружаем движок…</span><small data-no-i18n></small>'; box.hidden = false;
    let F;
    try {
      const L = await engine(); if (!st.alive()) return null;
      F = await L.open(st.q('.fl-cv'), { url: BASE + 'flat.wasm', wait: s => { const e = box.querySelector('small'); if (e && s >= 1) e.textContent = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); } });
    } catch (e) {
      if (!st.alive()) return null;
      const m = String(e?.message || e);
      if (m === 'off') fail(st, 'Редактор 2D сейчас выключен.');
      else if (/webgl2/.test(m)) fail(st, 'Этот браузер не умеет нужную графику (WebGL2). Обнови браузер или открой в другом.');
      else { console.error('flat', e); fail(st, 'Движок не загрузился — проверь интернет.', () => { lib = null; again(); }); }
      return null;
    }
    if (!st.alive()) { F.dispose(); return null; }
    st.F = F; box.hidden = true;
    F.sound.on = read('d37_flat_sound', true) !== false;
    F.on.lost = l => { if (l) st.tip('Видеокарта отключилась, восстанавливаем картинку…', true); else st.tip(''); };
    F.controls(st.q('.fl-hands'), x => x);
    st.on(document, 'visibilitychange', () => { if (F.playing && !st.waiting) F.call({ do: 'pause', on: document.hidden }); });
    F.on.words = t => { const e = st.q('.fl-say'); e.textContent = t; e.classList.toggle('on', !!t); };
    return F;
  }

  // ── Цифры игры: пишем в разметку, только когда число сменилось ──
  function hud(st){
    const h = st.q('.fl-hud'); let was = '';
    h.innerHTML = `<span class="fl-h fl-h-coin"><i class="coin"></i><b></b></span><span class="fl-h fl-h-life">${ic('heart', 1)}<b></b></span><span class="fl-h fl-h-time">${ic('time')}<b></b></span><span class="fl-h fl-h-keys"></span>
      <span class="fl-h fl-h-back" title="Держи R — время идёт назад"><kbd>R</kbd><em>⟲</em><span>назад во времени</span><u><s></s></u></span>`;
    const p = s => h.querySelector(s), bar = p('s');
    return i => {
      const t = i[16] >= 0 ? Math.ceil(i[16]) : Math.floor(i[15]);
      const now = [i[12], i[13], i[14], i[26], i[27], i[28], t, i[18]].join();
      bar.style.transform = `scaleX(${i[17].toFixed(2)})`;
      if (now === was) return; was = now;
      p('.fl-h-coin b').textContent = i[13] > 0 ? `${i[12]} / ${i[13]}` : String(i[12]);
      p('.fl-h-coin').classList.toggle('ok', i[13] > 0 && i[12] >= i[13]);
      p('.fl-h-life').hidden = i[14] < 0; p('.fl-h-life b').textContent = [i[14], i[26], i[27], i[28]].filter(v => v >= 0).join(' · ');
      p('.fl-h-time b').textContent = clock(t); p('.fl-h-time').classList.toggle('low', i[16] >= 0 && i[16] < 10);
      const k = p('.fl-h-keys'); k.textContent = '';
      ['red', 'yellow', 'green', 'blue'].forEach((c, n) => { if (i[18] & (1 << n)) { const e = document.createElement('i'); e.className = 'key'; e.style.background = KEYCOL[c]; k.appendChild(e); } });
      k.hidden = !k.firstChild;
    };
  }
  const END_STILL = 1000;
  function ended(st, over, i, extra){
    const e = st.q('.fl-end'), win = over > 0;
    e.innerHTML = `<div class="fl-card"><h3>${win ? 'Победа!' : 'Не получилось'}</h3><p><span>Время</span> <b>${clock(i[15])}</b> · <span>Монеты</span> <b>${esc(i[12])}</b></p><div class="fl-row"><button type="button" class="fl-btn go" data-e="again">${ic('again')}<span>Ещё раз</span></button>${extra || ''}</div>${win || st.code ? '' : '<small>Держи <kbd>R</kbd> — время пойдёт назад, и ты исправишь ошибку.</small>'}</div>`;
    // победитель ещё держит прыжок, второй жмёт Enter: первую секунду клавиши карточку не закрывают
    const b = e.querySelector('[data-e=again]'); b.addEventListener('keydown', k => { if (k.repeat) k.preventDefault(); });
    e.hidden = false; st.endAt = performance.now(); setTimeout(() => { if (st.alive() && b.isConnected && !e.hidden) b.focus({ preventScroll: true }); }, END_STILL);
  }
  // Двое за одним компьютером: второй входит в идущую игру и выходит из неё одной кнопкой, играть заново не нужно
  const TWO = 'Вдвоём за одним компьютером';
  const twoBtn = () => touchy() ? '' : `<button type="button" class="fl-btn ghost fl-two" data-a="two" aria-pressed="false" title="${TWO}">${ic('two')}<span>Вдвоём</span></button>`;
  function two(st, on){
    st.F.beside(on ? 2 : 1); st.el.classList.remove('fl-demo');
    for (const b of st.el.querySelectorAll('.fl-two')) { b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }
    st.tip(on ? (st.F.call({ do: 'state' }).view === 'above' ? 'Первый: W A S D и пробел. Второй: стрелки и Enter.' : 'Первый: A, D и пробел. Второй: стрелки и Enter.') : '', false, 8000);
    st.F.canvas.focus({ preventScroll: true });
  }
  const soundBtn = F => `<button type="button" class="fl-ib" data-a="sound" aria-label="Звук" title="Звук">${ic(F?.sound.on === false ? 'mute' : 'sound')}</button>`;

  // ═══ Играть вместе: игра — комната движка ═══
  // Правила, вход в идущую игру, возвращение на своё место и новый хозяин — у движка (d37-room, d37-flat-room); соединяет страницы
  // js/features/join-p2p.js, общий для всех игр. Здесь только кнопка, ссылка и слова. Выключатель — ROOMS_ON.flat (js/core/config.js).
  const rooms = () => { try { return ROOMS_ON.flat !== false && !!window.D37JoinP2P?.on(); } catch (e) { return false; } };
  const roomUrl = c => { const h = '#/games/studio/flat/r/' + c, R = window.D37Route; return R?.abs ? R.abs(h) : location.origin + '/' + h; };
  const palBtn = () => rooms() ? `<button type="button" class="fl-btn ghost fl-pal" data-a="pal" hidden aria-label="Ссылка другу" title="Ссылка другу">${ic('two')}<b data-no-i18n>1</b><span>Ссылка другу</span></button>` : '';
  const NOT_IN = {
    missing: 'Этой комнаты уже нет: друг закрыл игру. Попроси новую ссылку.', full: 'В этой комнате уже восемь человек.',
    version: 'У друга другая версия игры: обновите страницу оба.', host_old: 'У друга другая версия игры: обновите страницу оба.', proto: 'У друга другая версия игры: обновите страницу оба.', rules: 'У друга другая версия игры: обновите страницу оба.',
    relay: 'Сейчас соединить вас не получается. Попробуй чуть позже.', nosig: 'Нет связи с сайтом. Проверь интернет.',
  };
  const notIn = c => NOT_IN[c] || 'Не получилось соединиться с другом. Попробуй ещё раз.';
  function connect(st, code, host, onFail){
    const P = window.D37JoinP2P, F = st.F;
    let band = 'u'; try { const g = window.D37Age?.group?.(); if (['child', 'teen', 'teen16', 'adult'].includes(g)) band = g; } catch (e) {}
    F.who = { realm: 'kids', band }; st.code = code;
    if (!st.roomOff) { st.roomOff = true; st.off.push(() => { if (st.code) P.leave(); }); }
    st.el.classList.add('fl-room'); const b = st.q('.fl-pal'); if (b) b.hidden = false;
    F.on.news = t => t && st.tip(t, true, 7000); F.on.again = () => { st.q('.fl-end').hidden = true; };
    return P.enter({ net: F.net }, { game: 'flat', code }, { host, build: (/flat-([0-9a-f]+)/.exec(BASE) || [])[1] || '', meta: { name: '', vis: 'code', max: 8, ages: 'all' }, toast: () => {}, onFail }).then(ok => { if (!ok && host && st.alive()) st.tip(notIn('nosig'), true, 9000); return ok; }).catch(e => { console.error('flat room', e); onFail?.(''); return false; });
  }
  function disconnect(st){ if (!st.code) return; st.code = ''; window.D37JoinP2P?.leave(); st.el.classList.remove('fl-room'); const b = st.q('.fl-pal'); if (b) b.hidden = true; }
  // сколько нас: число у кнопки, слово, когда кто-то пришёл или ушёл; страница-хозяин говорит это списку комнат
  function pals(st, i){
    if (!st.code || i[29] < 2) return;
    const n = i[30] | 0; if (n === st.pals) return;
    const was = st.pals || 1; st.pals = n; const b = st.q('.fl-pal b'); if (b) b.textContent = String(n);
    if (n > was) st.tip('Друг в игре!', false, 3000); else if (n < was) st.tip('Друг вышел. Игра идёт дальше.', false, 3500);
    try { window.D37JoinP2P.presence({ session: st.code, n, max: 8, vis: 'code' }); } catch (e) {}
  }
  // игра на экране становится комнатой: начинаем сразу, ссылка уже скопирована
  function together(st){
    const F = st.F; if (F.playing) F.stop();
    if (!F.room({}).ok) { st.tip(notIn('version'), true); return false; }
    st.waiting = false; st.pals = 1; connect(st, window.D37JoinP2P.newCode(), true); giveLink(st); return true;
  }
  const togBtn = () => rooms() ? `<button type="button" class="fl-btn ghost fl-tog" data-a="tog" aria-label="Играть вместе" title="Играть вместе">${ic('two')}<span>Играть вместе</span></button>` : '';
  async function giveLink(st){ const ok = await copyText(roomUrl(st.code)); if (st.alive()) st.tip(ok ? 'Ссылка скопирована — отправь её другу, и он окажется в этой игре.' : roomUrl(st.code), !ok, 9000); }

  // Пришёл по ссылке в комнату: игра приходит от друга, вход и нажатия «Играть» не нужны
  async function visit(root, code){
    const st = shell(root, { play: true });
    st.q('.fl-top').innerHTML = `<a class="fl-ib" href="#/games/studio" aria-label="В студию" title="В студию">${ic('back')}</a><b class="fl-title">Игра друга</b><span class="fl-mark"><small>игра от игрока, сайт её не проверял</small></span><span class="fl-gap"></span>${palBtn()}${soundBtn()}<button type="button" class="fl-ib" data-a="full" aria-label="На весь экран" title="На весь экран">${ic('all')}</button>`;
    if (!rooms()) { fail(st, 'Играть вместе по ссылке пока нельзя.'); return; }
    const F = await start(st, () => visit(root, code)); if (!F) return;
    const no = c => { if (st.alive()) { disconnect(st); fail(st, notIn(c), () => visit(root, code)); } };
    if (!F.room({ guest: true }).ok) { no('version'); return; }
    F.hands = false; st.el.dataset.mode = 'play'; st.q('.fl-load').hidden = false; st.q('.fl-load span').textContent = 'Заходим к другу…';
    const draw = hud(st); let inside = false;
    F.on.play = i => {
      if (!inside && i[29] === 3) { inside = true; st.pals = i[30] | 0; st.q('.fl-load').hidden = true; st.q('.fl-hands').hidden = !touchy(); const s = F.call({ do: 'file' }).file; st.q('.fl-title').textContent = String(s?.name || 'Игра друга').slice(0, 60); st.q('.fl-title').setAttribute('data-no-i18n', ''); const b = st.q('.fl-pal b'); if (b) b.textContent = String(st.pals); }
      if (inside) { draw(i); pals(st, i); }
    };
    F.on.over = (v, i) => ended(st, v, i, '<button type="button" class="fl-btn ghost" data-e="mine">Переделать по-своему</button>');
    st.on(st.el, 'click', ev => {
      const b = ev.target.closest('[data-e],[data-a]'); if (!b) return;
      if (b.dataset.e === 'mine') mine(root, st); else if (b.dataset.e === 'again') { F.again(); F.canvas.focus({ preventScroll: true }); } else common(st, b.dataset.a, b);
    });
    window.__flat = st;
    connect(st, code, false, no);
  }
  // копия — в этом браузере, игра друга остаётся его
  function mine(root, st){
    const F = st.F, f = F.call({ do: 'file' }).file, pid = newId(); if (F.playing) F.stop();
    if (saveProject(pid, { name: f.name, look: f.look, view: f.view }, JSON.stringify(f))) { setUrl('#/games/studio/flat/open/' + pid); editor(root, pid); } else st.tip('В браузере нет места для ещё одной игры.', true);
  }

  // ═══ Игра друга ═══
  async function guest(root, o){
    const st = shell(root, { play: true });
    const top = st.q('.fl-top');
    top.innerHTML = `<a class="fl-ib" href="#/games/studio" aria-label="В студию" title="В студию">${ic('back')}</a><b class="fl-title" data-no-i18n></b><span class="fl-mark"></span><span class="fl-gap"></span><span class="fl-acts"></span>${palBtn()}${togBtn()}${twoBtn()}${soundBtn()}<button type="button" class="fl-ib" data-a="full" aria-label="На весь экран" title="На весь экран">${ic('full')}</button>`;
    const F = await start(st, () => guest(root, o)); if (!F) return;
    let text, row = null;
    try { ({ text, row } = await o.load()); } catch (e) { if (st.alive()) fail(st, String(e?.say || 'Игра в ссылке испорчена: скопируй ссылку целиком.')); return; }
    if (!st.alive()) return;
    const r = F.call({ do: 'open', text });
    if (!r.ok) { fail(st, 'Движок не принял эту игру: ' + r.error); return; }
    const s = F.call({ do: 'state' });
    st.q('.fl-title').textContent = String(row?.title || s.name || 'Игра друга').slice(0, 60);
    const mark = st.q('.fl-mark');
    if (row?.age_rating != null) { const a = document.createElement('i'); a.className = 'fl-age'; a.textContent = (+row.age_rating || 0) + '+'; mark.appendChild(a); }
    { const u = document.createElement('small'); u.textContent = row && row.unchecked === false ? 'проверено модератором' : 'игра от игрока, сайт её не проверял'; mark.appendChild(u); }
    o.ready?.(st, row);
    const draw = hud(st);
    F.on.play = i => { draw(i); pals(st, i); }; F.hands = false; st.el.dataset.mode = 'play'; F.call({ do: 'look' });
    const go = mates => { st.q('.fl-end').hidden = true; if (st.code) F.again(); else if (mates) { if (!together(st)) return; } else { st.waiting = false; F.play({}); } F.canvas.focus({ preventScroll: true }); st.q('.fl-hands').hidden = !touchy(); if (!st.counted) { st.counted = true; o.played?.(); } };
    F.on.over = (v, i) => ended(st, v, i, o.remix ? '<button type="button" class="fl-btn ghost" data-e="mine">Переделать по-своему</button>' : '<a class="fl-btn ghost" href="#/games/studio">Сделать свою игру</a>');
    // первая картинка — сама игра; играть начинаем по нажатию (иначе браузер не даёт звук)
    F.play({}); F.call({ do: 'pause', on: true }); st.waiting = true;
    const e = st.q('.fl-end');
    e.innerHTML = `<div class="fl-card"><h3 data-no-i18n></h3><p class="fl-how"></p><div class="fl-row"><button type="button" class="fl-btn go big" data-e="go">${ic('play', 1)}<span>Играть</span></button>${rooms() ? `<button type="button" class="fl-btn ghost big" data-e="tog">${ic('two')}<span>Играть вместе</span></button>` : ''}</div><small>Это игра от игрока, сайт её не проверял. Никогда не вводи в играх пароли и личные данные.</small></div>`;
    e.querySelector('h3').textContent = st.q('.fl-title').textContent;
    e.querySelector('.fl-how').textContent = touchy() ? 'Слева — круг для бега, справа — прыжок.' : s.view === 'above' ? 'Ходи стрелками, пробел — рывок, R — назад во времени.' : 'Беги стрелками, прыгай пробелом, R — назад во времени.';
    e.hidden = false; e.querySelector('button').focus({ preventScroll: true });
    st.on(st.el, 'click', ev => {
      const b = ev.target.closest('[data-e],[data-a]'); if (!b) return;
      if (b.dataset.e === 'mine') mine(root, st); else if (b.dataset.a === 'tog' || b.dataset.e === 'tog') go(true); else if (b.dataset.e) go(); else common(st, b.dataset.a, b);
    });
    window.__flat = st;
  }
  function common(st, a, b){
    if (a === 'sound') { const on = !st.F.sound.on; st.F.sound.on = on; try { localStorage.setItem('d37_flat_sound', JSON.stringify(on)); } catch (e) {} b.innerHTML = ic(on ? 'sound' : 'mute'); return true; }
    if (a === 'two') { two(st, st.F.near < 2); return true; }
    if (a === 'pal') { giveLink(st); return true; }
    if (a === 'full') { if (document.fullscreenElement) document.exitFullscreen?.(); else st.el.requestFullscreen?.().catch(() => {}); return true; }
    return false;
  }

  // ═══ Редактор ═══
  // ready — заготовка движка: проект появляется сразу, со своим адресом
  async function editor(root, pid, ready){
    const st = shell(root, { pid });
    const text = ready ? '' : fileOf(pid);
    st.q('.fl-top').innerHTML = `<a class="fl-ib" href="#/games/studio" aria-label="В студию" title="В студию">${ic('back')}</a>
      <input class="fl-name" type="text" maxlength="40" aria-label="Название игры" data-no-i18n>
      <button type="button" class="fl-ib" data-a="undo" aria-label="Отменить" title="Отменить (Ctrl+Z)">${ic('undo')}</button><button type="button" class="fl-ib" data-a="redo" aria-label="Вернуть" title="Вернуть (Ctrl+Y)">${ic('redo')}</button>
      <span class="fl-sep"></span><span class="fl-tools" role="toolbar" aria-label="Инструменты">${TOOLS.map(([t, n, k]) => `<button type="button" class="fl-ib" data-tool="${t}" aria-label="${n}" title="${n} (${k})">${ic(t)}</button>`).join('')}<button type="button" class="fl-ib fl-side-b" data-a="side" aria-label="Настройки и правила" title="Настройки и правила">${ic('more')}</button></span>
      <span class="fl-gap"></span><span class="fl-saved" role="status"></span>${palBtn()}${twoBtn()}${soundBtn()}
      <button type="button" class="fl-btn ghost fl-share" data-a="share">${ic('link')}<span>Другу</span></button>
      <button type="button" class="fl-btn go fl-go" data-a="play">${ic('play', 1)}<span>Играть</span></button>`;
    st.q('.fl-zoom').innerHTML = `<button type="button" class="fl-ib" data-a="in" aria-label="Приблизить" title="Приблизить">${ic('plus')}</button><button type="button" class="fl-ib" data-a="out" aria-label="Отдалить" title="Отдалить">${ic('minus')}</button><button type="button" class="fl-ib" data-a="home" aria-label="К герою" title="К герою">${ic('home')}</button><button type="button" class="fl-ib" data-a="all" aria-label="Всё поле" title="Всё поле">${ic('all')}</button><button type="button" class="fl-ib" data-a="grid" aria-label="Сетка" title="Сетка">${ic('grid')}</button>`;
    if (!text && !ready) { fail(st, 'Этого проекта нет в этом браузере.'); return; }
    const F = await start(st, () => editor(root, pid, ready)); if (!F) return;
    const r = ready ? readyGame(F, ready) : F.call({ do: 'open', text });
    if (!r.ok) { fail(st, 'Движок не принял файл: ' + r.error); return; }
    if (r.say?.length) st.tip(r.say.join(' '), true, 9000);
    st.el.dataset.mode = 'edit'; st.tab = 'game'; st.rev = 0;
    window.__flat = st;

    // ── сохранение: само, через полсекунды после перемены ──
    // Готовая игра, в которой ещё ничего не меняли, проектом не становится: иначе «Мои игры» забиты нетронутыми копиями
    let saveT = 0, kept = !ready, saved = ready ? JSON.stringify(F.call({ do: 'file' }).file) : text;
    const saveNow = (quiet, keep) => {
      clearTimeout(saveT); saveT = 0;
      if (!st.F) return false;
      const f = F.call({ do: 'file' }); if (!f.ok) return false;
      const now = JSON.stringify(f.file); if (now === saved && (kept || !keep)) return true;
      const ok = saveProject(pid, { name: f.file.name, look: f.file.look, view: f.file.view }, now); if (ok) { saved = now; if (!kept) { kept = true; if (st.alive()) setUrl('#/games/studio/flat/open/' + pid); } }
      // картинка проекта — сама игра, без сетки
      if (ok && !F.playing) { const g = st.s ? st.s.grid : true; if (g) F.call({ do: 'tool', grid: false }); try { localStorage.setItem(PIC(pid), F.shot(320, 180)); } catch (e) {} if (g) { F.call({ do: 'tool', grid: true }); F._step(0); } }
      if (!quiet) { const s = st.q('.fl-saved'); if (s) { s.textContent = ok ? 'Сохранено' : 'Не сохранилось: в браузере нет места'; s.classList.toggle('bad', !ok); s.classList.add('on'); setTimeout(() => s.classList.remove('on'), 1600); } }
      return ok;
    };
    st.save = keep => saveNow(true, keep);
    const later = () => { clearTimeout(saveT); saveT = setTimeout(() => saveNow(false), 700); };
    st.on(window, 'pagehide', () => st.save());

    // ── действия ──
    let joinKey = '';
    const run = (ops, key) => {
      const r2 = F.call({ do: 'ops', ops, join: !!key && key === joinKey }); joinKey = key || '';
      if (!r2.ok) st.tip(r2.error, true); else if (r2.say?.length) st.tip(r2.say.join(' '));
      return r2;
    };
    st.run = run;
    const ids = () => st.s.sel.map(o => o.id);
    const tool = (t, more = {}) => F.call({ do: 'tool', tool: t, ...more });
    const removeSel = () => { if (st.s.many) { run([{ op: 'delete', ids: ids() }]); } };
    const copySel = () => { if (!st.s.many) return; const r2 = run([{ op: 'copy', ids: ids(), dx: 1.5, dy: 0 }]); if (r2.ok) F.call({ do: 'pick', ids: r2.made }); };

    // ── полка ──
    const sheet = () => {
      const c = F.icons(st.s.look, st.s.view, [0.137, 0.149, 0.184]); st.iconsOf = st.s.look + st.s.view;
      st.el.style.setProperty('--sheet', `url(${c.toDataURL('image/webp', 0.9)})`); st.el.style.setProperty('--rows', String(c.height / 96));
    };
    function shelf(){
      st.q('.fl-shelf').innerHTML = F.shelf.map(g => `<section><h4>${esc(g.ru)}</h4><div class="fl-items">${g.items.map(t => `<button type="button" class="fl-item" data-i="${esc(t.i)}" title="${esc(t.ru)}"><i class="fl-pic" style="background-position:${(t.i % 8) / 7 * 100}% calc(${Math.floor(t.i / 8)} / (var(--rows) - 1) * 100%)"></i><span>${esc(t.ru)}</span></button>`).join('')}</div></section>`).join('');
    }
    const items = F.shelf.flatMap(g => g.items);
    const take = i => {
      const t = items[i]; if (!t) return;
      if (t.tile) tool(['rect', 'fill'].includes(st.s.tool) ? st.s.tool : 'paint', { tile: t.tile });
      else tool('place', { place: t.b, with: t.what ? { what: t.what } : {} });
      st.item = i;
    };

    // ── правая панель ──
    const kindOf = (l, b) => F.kit[l].find(k => k.id === b);
    const nameOf = (id, b) => { const k = kindOf('kinds', b), n = /\d+$/.exec(id); return `${window.D37I18n?.tr ? window.D37I18n.tr(k?.ru || b) : k?.ru || b}${n ? ' ' + n[0] : ''}`; };
    // поле одного параметра; path — куда писать (data-f); значения меняет один обработчик ниже
    function field(p, v, path){
      const id = 'fl-' + path.replace(/[^a-z0-9]/gi, '-'), hint = p.hint ? `<small>${esc(p.hint)}</small>` : '';
      const d = `id="${esc(id)}" data-f="${esc(path)}" data-p="${esc(p.id)}"`;
      if (p.type === 'num') {
        const wide = p.max - p.min > 2000;
        return `<div class="fl-f"><label for="${esc(id)}">${esc(p.ru)}</label><span class="fl-num"><input type="number" ${d} min="${esc(p.min)}" max="${esc(p.max)}" step="${esc(p.step)}" value="${esc(v)}" inputmode="decimal"><em>${esc(p.unit)}</em></span>
          <input type="range" data-f="${esc(path)}" data-p="${esc(p.id)}" ${wide ? `data-log="1" min="0" max="1000" step="1" value="${Math.round(Math.log(v / p.min) / Math.log(p.max / p.min) * 1000)}"` : `min="${esc(p.min)}" max="${esc(p.max)}" step="${esc(p.step)}" value="${esc(v)}"`} aria-label="${esc(p.ru)}">${hint}</div>`;
      }
      if (p.type === 'yes') return `<div class="fl-f fl-yes"><label for="${esc(id)}">${esc(p.ru)}</label><input type="checkbox" role="switch" ${d}${v ? ' checked' : ''}>${hint}</div>`;
      if (p.type === 'text') return `<div class="fl-f"><label for="${esc(id)}">${esc(p.ru)}</label><textarea ${d} maxlength="${esc(p.max)}" rows="3">${esc(v)}</textarea>${hint}</div>`;
      if (p.type === 'color') return `<div class="fl-f fl-yes"><label for="${esc(id)}">${esc(p.ru)}</label><input type="color" ${d} value="${esc(v)}">${hint}</div>`;
      if (p.id === 'color') return `<div class="fl-f"><span class="fl-l">${esc(p.ru)}</span><span class="fl-dots" role="radiogroup" aria-label="${esc(p.ru)}">${p.of.map(([c, n]) => `<button type="button" role="radio" aria-checked="${c === v}" class="${c === v ? 'on' : ''}" style="--c:${KEYCOL[c] || '#888'}" data-f="${esc(path)}" data-p="color" data-v="${esc(c)}" aria-label="${esc(n)}" title="${esc(n)}"></button>`).join('')}</span>${hint}</div>`;
      const opt = p.type === 'ref' ? [['', 'выбери…'], ...st.s.names.filter(n => p.of.includes(n[1])).map(n => [n[0], nameOf(n[0], n[1])])] : p.of;
      return `<div class="fl-f"><label for="${esc(id)}">${esc(p.ru)}</label><select ${d}>${opt.map(([a, n]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>${p.type === 'ref' && opt.length < 2 ? '<small>Сначала поставь такой предмет на поле.</small>' : hint}</div>`;
    }
    function thing(o){
      const kg = o.kg >= 1000 ? `${num(o.kg / 1000)} т` : `${num(o.kg)} кг`;
      return `<div class="fl-fact"><b>${kg}</b><span class="${o.moves ? 'ok' : 'no'}">${o.moves ? 'герой сдвинет' : 'герой не сдвинет'}</span><span class="${o.floats ? 'ok' : 'no'}">${o.floats ? 'плавает' : 'тонет'}</span></div>`;
    }
    const oneIcon = (b, what) => items.findIndex(t => t.b === b && (!t.what || t.what === what));
    function sideThing(){
      const s = st.s, o = s.sel[0], k = kindOf('kinds', o.b);
      const many = s.many > 1;
      const at = many ? 0 : +(items[oneIcon(o.b, o.v.what)]?.i ?? 0);
      return `<div class="fl-head">${many ? '' : `<i class="fl-pic" style="background-position:${(at % 8) / 7 * 100}% calc(${Math.floor(at / 8)} / (var(--rows) - 1) * 100%)"></i>`}<b>${many ? `Выбрано: ${esc(s.many)}` : esc(nameOf(o.id, o.b))}</b><span class="fl-gap"></span><button type="button" class="fl-ib" data-a="copy" aria-label="Копия" title="Копия (Ctrl+D)">${ic('copy')}</button><button type="button" class="fl-ib" data-a="del" aria-label="Удалить" title="Удалить (Del)">${ic('trash')}</button></div>
        ${many ? '<p class="fl-note">Двигай их вместе мышкой или стрелками.</p>' : `${k.hint ? `<p class="fl-note">${esc(k.hint)}</p>` : ''}${o.kg != null ? thing(o) : ''}${k.params.map(p => field(p, o.v[p.id], 'o:' + o.id)).join('')}<button type="button" class="fl-btn ghost wide" data-a="here">${ic('play', 1)}<span>Играть отсюда</span></button>`}`;
    }
    // бот проходит игру теми же руками, что человек: можно ли дойти до финиша и как (движок: solve.rs)
    function checkHtml(){
      const c = st.check || {};
      if (c.on) return `<div class="fl-chk"><span>Бот ищет путь к финишу…</span><progress max="1" value="${c.part.toFixed(3)}"></progress><button type="button" class="fl-link" data-a="uncheck">Остановить</button></div>`;
      if (c.found === 'way') return `<div class="fl-chk ok"><b>Пройти можно</b><span>Боту хватило ${Math.round(c.sec)} с</span><button type="button" class="fl-btn" data-a="show">${ic('play', 1)}<span>Показать путь</span></button></div>`;
      if (c.found === 'no') return `<div class="fl-chk no"><b>Бот не нашёл пути</b><span>Дальше всего он дошёл туда, где красный круг. Посмотри, что там мешает.</span><button type="button" class="fl-btn ghost" data-a="check">Проверить ещё раз</button></div>`;
      return `<button type="button" class="fl-btn ghost wide" data-a="check">${ic('bot')}<span>Можно ли её пройти?</span></button>`;
    }
    const checkDraw = () => { const e = st.q('.fl-chkbox'); if (e) e.innerHTML = checkHtml(); };
    function check(){
      if (!F.call({ do: 'check' }).ok) return;
      const c = st.check = { on: true, part: 0, rev: F.info[22] }; checkDraw();
      let n = 6, drawn = 0;
      const go = () => {
        if (!st.alive() || st.check !== c || !c.on) return;
        if (F.playing || document.hidden) { requestAnimationFrame(go); return; }
        const t0 = performance.now(), r2 = F.call({ do: 'checking', n }), ms = performance.now() - t0;
        n = Math.max(1, Math.min(400, Math.round(n * Math.min(2, 11 / Math.max(1, ms)))));
        if (!r2.ok) { st.check = null; checkDraw(); return; }
        if (r2.found === 'looking') { c.part = r2.part; const p = st.q('.fl-chk progress'); if (p && t0 - drawn > 200) { p.value = c.part; drawn = t0; } requestAnimationFrame(go); return; }
        c.on = false; c.found = c.rev === F.info[22] ? r2.found : ''; c.sec = r2.sec; checkDraw();
        if (c.found) st.tip(c.found === 'way' ? 'Пройти можно. Жёлтый след — путь бота.' : 'Бот не нашёл пути к финишу.', c.found !== 'way');
      };
      requestAnimationFrame(go);
    }
    function sideGame(){
      const s = st.s, set = F.kit.settings, g = (l, t, open) => `<details${open ? ' open' : ''}><summary>${t}</summary>${l.map(id => set.find(p => p.id === id)).filter(p => p && (!p.view || p.view === s.view)).map(p => field(p, s.set[p.id], 'g:' + p.id)).join('')}</details>`;
      const known = ['speed', 'jump', 'air', 'wall', 'push', 'arms', 'legs', 'skin', 'suit', 'lives', 'limit', 'need', 'pull', 'show'], more = set.filter(p => !known.includes(p.id)).map(p => p.id);
      return `<span class="fl-l">Где это происходит</span><div class="fl-looks">${F.kit.looks.map(([id, ru]) => `<button type="button" class="fl-look${s.look === id ? ' on' : ''}" data-look="${esc(id)}"><i class="l-${esc(id)}"></i><span>${esc(ru)}</span></button>`).join('')}</div>
        <div class="fl-chkbox">${checkHtml()}</div>
        ${s.hints.length ? `<ul class="fl-hints">${s.hints.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
        ${g(['speed', 'jump', 'air', 'wall', 'push'], 'Как бегает герой', true)}${g(['lives', 'need', 'limit', 'pull', ...more], 'Правила', true)}${g(['skin', 'suit', 'arms', 'legs'], 'Как выглядит герой', false)}
        <details><summary>Поле</summary>${field({ id: 'w', ru: 'Ширина', type: 'num', min: F.kit.limits.w[0], max: F.kit.limits.w[1], step: 1, unit: 'бл' }, s.w, 'z:w')}${field({ id: 'h', ru: 'Высота', type: 'num', min: F.kit.limits.h[0], max: F.kit.limits.h[1], step: 1, unit: 'бл' }, s.h, 'z:h')}${field(set.find(p => p.id === 'show'), s.set.show, 'g:show')}</details>
        <details><summary>Файл</summary><div class="fl-row"><button type="button" class="fl-btn ghost" data-a="down">Скачать</button><button type="button" class="fl-btn ghost" data-a="up">Открыть файл</button></div></details>`;
    }
    function sideLaws(){
      const s = st.s;
      return `<p class="fl-note">Карточки «когда → то»: выбери событие и что тогда случится.</p>${s.laws.map((l, i) => {
        const w = kindOf('when', l.when.b);
        return `<div class="fl-law"><div class="fl-lr"><em>Когда</em><select data-f="l:${i}:when" data-p="b" aria-label="Когда">${F.kit.when.map(k => `<option value="${esc(k.id)}"${k.id === l.when.b ? ' selected' : ''}>${esc(k.ru)}</option>`).join('')}</select><button type="button" class="fl-ib" data-a="lawdel" data-n="${i}" aria-label="Убрать карточку" title="Убрать карточку">${ic('close')}</button></div>
          ${w.params.map(p => field(p, l.when.v[p.id], `l:${i}:when`)).join('')}
          ${l.do.map((a, j) => { const k = kindOf('do', a.b); return `<div class="fl-lr to"><em>Тогда</em><select data-f="l:${i}:do:${j}" data-p="b" aria-label="Что сделать">${F.kit.do.map(x => `<option value="${esc(x.id)}"${x.id === a.b ? ' selected' : ''}>${esc(x.ru)}</option>`).join('')}</select><button type="button" class="fl-ib" data-a="actdel" data-n="${i}" data-j="${j}" aria-label="Убрать действие" title="Убрать действие">${ic('close')}</button></div>${k.params.map(p => field(p, a.v[p.id], `l:${i}:do:${j}`)).join('')}`; }).join('')}
          ${l.do.length < F.kit.limits.do ? `<button type="button" class="fl-link" data-a="actadd" data-n="${i}">+ ещё действие</button>` : ''}</div>`;
      }).join('')}<button type="button" class="fl-btn ghost wide" data-a="lawadd">${ic('plus')}<span>Новая карточка</span></button>`;
    }
    function sideBot(){
      return `<p class="fl-note">Помощник-ИИ умеет строить здесь теми же действиями, что и ты. Скопируй задание, отдай его любому помощнику (DeepSeek, GigaChat, ChatGPT, Claude) и вставь ответ сюда.</p>
        <label class="fl-l" for="fl-ask">Что построить?</label><textarea id="fl-ask" rows="3" maxlength="600" placeholder="Например: добавь пещеру с ключом и дверью"></textarea>
        <button type="button" class="fl-btn ghost wide" data-a="ask">${ic('copy')}<span>Скопировать задание</span></button>
        <label class="fl-l" for="fl-ans">Ответ помощника</label><textarea id="fl-ans" rows="5" spellcheck="false" data-no-i18n placeholder="[ … ]"></textarea>
        <button type="button" class="fl-btn wide" data-a="answer">Построить</button><p class="fl-note">Не понравилось — одна «Отмена» уберёт всё сразу.</p>`;
    }
    const TABS = [['thing', 'Предмет'], ['game', 'Игра'], ['laws', 'Правила'], ['bot', 'ИИ']];
    function side(force){
      const s = st.s, box = st.q('.fl-side');
      const tab = st.tab === 'thing' && !s.many ? 'game' : st.tab;
      const sig = [tab, tab === 'thing' ? s.many + (s.many === 1 ? s.sel[0].id + s.sel[0].v.what : '') : '', tab === 'laws' ? s.laws.map(l => l.when.b + l.do.map(a => a.b)).join('|') + s.names.length : '', tab === 'game' ? s.look + s.hints.join() : ''].join('~');
      if (sig !== st.sig || force) {
        const y = st.sigTab === tab ? box.querySelector('.fl-body')?.scrollTop : 0, open = st.sigTab === tab ? [...box.querySelectorAll('details')].map(d => d.open) : [];
        st.sig = sig; st.sigTab = tab;
        box.innerHTML = `<nav class="fl-tabs" role="tablist">${TABS.map(([id, n]) => `<button type="button" role="tab" aria-selected="${id === tab}" class="${id === tab ? 'on' : ''}" data-tab="${id}"${id === 'thing' && !s.many ? ' disabled' : ''}>${n}</button>`).join('')}<button type="button" class="fl-ib fl-side-x" data-a="sidex" aria-label="Закрыть">${ic('close')}</button></nav><div class="fl-body">${tab === 'thing' ? sideThing() : tab === 'laws' ? sideLaws() : tab === 'bot' ? sideBot() : sideGame()}</div>`;
        const nb = box.querySelector('.fl-body'); if (y) nb.scrollTop = y;
        nb.querySelectorAll('details').forEach((d, i) => { if (open[i] != null) d.open = open[i]; });
        return;
      }
      // то же самое место: меняем только числа, которые человек сейчас не трогает
      box.querySelectorAll('[data-f]').forEach(e => {
        if (e === document.activeElement || e.tagName === 'BUTTON' && !e.dataset.v) return;
        const [k, a, b, c] = e.dataset.f.split(':'), p = e.dataset.p;
        const v = k === 'o' ? s.sel[0]?.v[p] : k === 'g' ? s.set[p] : k === 'z' ? s[p] : k === 'l' ? (p === 'b' ? (b === 'when' ? s.laws[a]?.when.b : s.laws[a]?.do[c]?.b) : (b === 'when' ? s.laws[a]?.when.v[p] : s.laws[a]?.do[c]?.v[p])) : undefined;
        if (v === undefined) return;
        if (e.tagName === 'BUTTON') { e.classList.toggle('on', e.dataset.v === v); e.setAttribute('aria-checked', String(e.dataset.v === v)); }
        else if (e.type === 'checkbox') e.checked = !!v; else if (e.dataset.log) { const d = range(e); e.value = Math.round(Math.log(v / d.min) / Math.log(d.max / d.min) * 1000); } else if (String(e.value) !== String(v)) e.value = v;
      });
      if (tab === 'thing' && s.many === 1 && s.sel[0].kg != null) { const f = box.querySelector('.fl-fact'); if (f) f.outerHTML = thing(s.sel[0]); }
    }
    const range = e => { const n = e.closest('.fl-f').querySelector('input[type=number]'); return { min: +n.min, max: +n.max, step: +n.step }; };

    // ── состояние → кнопки ──
    F.on.ui = () => {
      const s = st.s = F.call({ do: 'state' }); st.rev = F.info[22];
      if (st.check && st.check.rev !== st.rev) { st.check = null; checkDraw(); }   // игра изменилась — ответ бота устарел
      if (st.iconsOf !== s.look + s.view) sheet();
      const nm = st.q('.fl-name'); if (document.activeElement !== nm) nm.value = s.name;
      st.el.querySelectorAll('[data-tool]').forEach(b => { const on = b.dataset.tool === s.tool; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      st.q('[data-a=undo]').disabled = !s.undo; st.q('[data-a=redo]').disabled = !s.redo; st.q('[data-a=grid]').classList.toggle('on', s.grid);
      const cur = s.tool === 'place' ? (items[st.item]?.b === s.place ? st.item : items.findIndex(t => t.b === s.place)) : ['paint', 'rect', 'fill'].includes(s.tool) ? items.findIndex(t => t.tile === s.tile) : -1;
      st.el.querySelectorAll('.fl-item').forEach(b => b.classList.toggle('on', +b.dataset.i === cur));
      const key = s.sel.map(o => o.id).join();
      if (key !== st.selKey) { st.selKey = key; if (s.many) { st.tab = 'thing'; st.el.classList.add('fl-has'); } else { if (st.tab === 'thing') st.tab = 'game'; st.el.classList.remove('fl-has'); if (!st.sideOpen) st.el.classList.remove('fl-open'); } }
      side();
      if (st.rev !== st.seen) { if (st.seen != null) later(); st.seen = st.rev; }
    };
    F.on.ui(); shelf(); F.on.ui();

    // ── играть в том же окне ──
    const draw = hud(st);
    F.on.play = i => { draw(i); pals(st, i); if (!i[24] && st.el.classList.contains('fl-demo')) st.el.classList.remove('fl-demo'); };
    F.on.over = (v, i) => ended(st, v, i, '<button type="button" class="fl-btn ghost" data-a="play"><span>В редактор</span></button>');
    const play = at => {
      if (F.playing) {
        F.stop(); disconnect(st); st.el.dataset.mode = 'edit'; st.el.classList.remove('fl-demo'); st.q('.fl-end').hidden = true; st.q('.fl-hands').hidden = true; F.on.words('');
        const b = st.q('.fl-go'); b.classList.remove('stop'); b.innerHTML = `${ic('play', 1)}<span>Играть</span>`; b.blur();
        F.on.ui(); return;
      }
      st.save(); document.activeElement?.blur?.(); closePop();
      if (at?.show) { const r2 = F.play({ do: 'show' }); if (!r2.ok) { st.tip(r2.error, true); return; } st.el.classList.add('fl-demo'); }
      else if (at?.room) { if (!together(st)) return; }
      else F.play(at || {});
      st.el.dataset.mode = 'play'; st.q('.fl-end').hidden = true; st.q('.fl-hands').hidden = !touchy();
      const b = st.q('.fl-go'); b.classList.add('stop'); b.innerHTML = `${ic('stop', 1)}<span>Стоп</span>`;
    };
    st.play = play;

    // ── всплывающее окно ──
    const pop = st.q('.fl-pop');
    const openPop = html => { pop.innerHTML = `<div class="fl-dlg" role="dialog" aria-modal="true"><button type="button" class="fl-ib fl-x" data-a="popx" aria-label="Закрыть">${ic('close')}</button>${html}</div>`; pop.hidden = false; };
    const closePop = () => { pop.hidden = true; pop.innerHTML = ''; };
    st.openPop = openPop;

    // ── поля ──
    const setLaw = (i, f) => { const l = JSON.parse(JSON.stringify(st.s.laws[i])); f(l); const flat = c => ({ b: c.b, ...c.v }); return { op: 'law', i, when: flat(l.when), do: l.do.map(flat) }; };
    const fresh = (of, b) => ({ b, v: Object.fromEntries((kindOf(of, b)?.params || []).map(p => [p.id, p.type === 'ref' ? (st.s.names.find(n => p.of.includes(n[1]))?.[0] || '') : p.type === 'pick' ? p.of[0][0] : p.def])) });
    const change = (e, v, live) => {
      const [k, a, b, c] = e.dataset.f.split(':'), p = e.dataset.p, key = live ? e.dataset.f + p : '';
      if (k === 'o') return run([{ op: 'set', id: a, [p]: v }], key);
      if (k === 'g') return run([{ op: 'game', set: { [p]: v } }], key);
      if (k === 'z') return run([{ op: 'size', [p]: v }], key);
      if (k === 'l') return run([setLaw(+a, l => { if (p === 'b') { if (b === 'when') l.when = fresh('when', v); else l.do[c] = fresh('do', v); } else (b === 'when' ? l.when : l.do[c]).v[p] = v; })], key);
    };
    const valueOf = e => {
      if (e.type === 'checkbox') return e.checked;
      if (e.dataset.log) { const d = range(e), v = d.min * Math.pow(d.max / d.min, e.value / 1000), s = v > 1000 ? 100 : v > 100 ? 10 : 1; return Math.max(d.min, Math.round(v / s) * s); }
      if (e.type === 'number' || e.type === 'range') return e.value === '' ? null : Math.min(+e.max, Math.max(+e.min, +e.value));
      return e.value;
    };
    const sideBox = st.q('.fl-side');
    st.on(sideBox, 'input', e => {
      const f = e.target.closest('[data-f]'); if (!f || f.tagName === 'SELECT' || f.type === 'checkbox' || f.dataset.f[0] === 'z') return;
      const v = valueOf(f); if (v == null) return;
      change(f, v, true);
      const o = f.closest('.fl-f')?.querySelector(f.type === 'range' ? 'input[type=number]' : 'input[type=range]:not([data-log])'); if (o && (f.type === 'range' || f.type === 'number')) o.value = v;
    });
    st.on(sideBox, 'change', e => { const f = e.target.closest('[data-f]'); joinKey = ''; if (!f || !(f.tagName === 'SELECT' || f.type === 'checkbox' || f.dataset.f[0] === 'z')) return; const v = valueOf(f); if (v != null) { change(f, v); f.blur(); F.on.ui(); } });
    st.on(st.q('.fl-name'), 'input', e => run([{ op: 'game', name: e.target.value }], 'name'));
    st.on(st.q('.fl-name'), 'keydown', e => { if (e.key === 'Enter') e.target.blur(); });

    // ── нажатия ──
    const file = () => F.call({ do: 'file' }).file;
    const acts = {
      undo: () => F.call({ do: 'undo' }), redo: () => F.call({ do: 'redo' }), play: () => play(), share: () => share(st, file), popx: closePop,
      in: () => F.zoom(1.35), out: () => F.zoom(1 / 1.35), home: () => F.call({ do: 'look', at: 'home' }), all: () => F.call({ do: 'look', at: 'all' }), grid: () => F.call({ do: 'tool', grid: !st.s.grid }),
      check, uncheck: () => { st.check = null; checkDraw(); }, show: () => play({ show: true }),
      del: removeSel, copy: copySel, here: () => { const o = st.s.sel[0]; if (o) play({ x: o.x, y: o.y + 0.6 }); },
      lawadd: () => run([{ op: 'law', when: fresh('when', 'coins').v && { b: 'coins', ...fresh('when', 'coins').v }, do: [{ b: 'say', ...fresh('do', 'say').v }] }]),
      lawdel: b => run([{ op: 'law', i: +b.dataset.n, delete: true }]),
      actadd: b => run([setLaw(+b.dataset.n, l => l.do.push(fresh('do', 'say')))]), actdel: b => run([setLaw(+b.dataset.n, l => l.do.splice(+b.dataset.j, 1))]),
      sidex: () => { st.sideOpen = false; st.el.classList.remove('fl-open'); F.call({ do: 'pick', ids: [] }); },
      side: () => { st.sideOpen = !st.el.classList.contains('fl-open'); st.el.classList.toggle('fl-open', st.sideOpen); },
      down: () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(file(), null, 1)], { type: 'application/json' })); a.href = u; a.download = (st.s.name || 'game').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 40) + '.d37.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
      up: () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { const f = i.files?.[0]; if (!f || !st.alive()) return; if (f.size > 262144) { st.tip('Файл слишком большой', true); return; } let j = null; try { j = JSON.parse(await f.text()); } catch (e) {} const r2 = j ? run([{ op: 'file', file: j }]) : (st.tip('Это не файл игры', true), {}); if (r2.ok) { F.call({ do: 'look', at: 'home' }); st.tip('Игра открыта. «Отменить» вернёт прежнюю.'); } }; i.click(); },
      ask: async () => { await copyText(taskFor(st, F, st.q('#fl-ask').value)); st.tip('Задание скопировано — отдай его помощнику.'); },
      answer: () => { let t = st.q('#fl-ans').value.trim(); const m = /\[[\s\S]*\]/.exec(t); let j = null; try { j = JSON.parse(m ? m[0] : t); } catch (e) {} if (!Array.isArray(j)) { st.tip('В ответе нет списка действий [ … ] — попроси помощника прислать только его.', true); return; } const r2 = run(j); if (r2.ok) { st.q('#fl-ans').value = ''; st.tip(`Построено, действий: ${j.length}`); F.call({ do: 'look', at: 'all' }); } },
    };
    st.on(st.el, 'click', e => {
      const b = e.target.closest('button,[data-a]'); if (!b || b.disabled) { if (e.target === pop) closePop(); return; }
      if (b.dataset.tool) { tool(b.dataset.tool); return; }
      if (b.dataset.i != null) { take(+b.dataset.i); st.el.classList.remove('fl-open'); return; }
      if (b.dataset.tab) { st.tab = b.dataset.tab; side(true); return; }
      if (b.dataset.look) { run([{ op: 'game', look: b.dataset.look }]); return; }
      if (b.dataset.v != null && b.dataset.f) { change(b, b.dataset.v); return; }
      if (b.dataset.e === 'again') { st.q('.fl-end').hidden = true; F.again(); F.canvas.focus({ preventScroll: true }); return; }
      const a = b.dataset.a; if (!a || common(st, a, b)) return;
      acts[a]?.(b);
    });

    // ── клавиши ──
    st.on(window, 'keydown', e => {
      if (!st.alive()) return;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') && !['range', 'checkbox', 'color'].includes(e.target.type), mod = e.ctrlKey || e.metaKey;
      if (e.key === 'Escape') { if (!pop.hidden) closePop(); else if (F.playing) play(); else if (st.s.many) F.call({ do: 'pick', ids: [] }); else tool('pick'); e.preventDefault(); return; }
      if (F.playing) { if (e.code === 'KeyP' && !typing) { play(); e.preventDefault(); } if (e.key === 'Enter' && !e.repeat && !st.q('.fl-end').hidden && performance.now() - st.endAt > END_STILL && e.target.tagName !== 'BUTTON') { st.q('[data-e=again]')?.click(); e.preventDefault(); } return; }
      if (typing || !pop.hidden) return;
      const k = e.code;
      if (mod && k === 'KeyZ') { F.call({ do: e.shiftKey ? 'redo' : 'undo' }); e.preventDefault(); }
      else if (mod && k === 'KeyY') { F.call({ do: 'redo' }); e.preventDefault(); }
      else if (mod && k === 'KeyD') { copySel(); e.preventDefault(); }
      else if (mod && k === 'KeyA') { F.call({ do: 'pick', all: true }); e.preventDefault(); }
      else if (mod) return;
      else if (k === 'Delete' || k === 'Backspace') { removeSel(); e.preventDefault(); }
      else if (k === 'KeyP') { play(); e.preventDefault(); }
      else if (/^Arrow/.test(k) && st.s.many && e.target.type !== 'range') { const d = e.shiftKey ? 1 : 0.25; run([{ op: 'move', ids: ids(), dx: (k === 'ArrowRight') * d - (k === 'ArrowLeft') * d, dy: (k === 'ArrowUp') * d - (k === 'ArrowDown') * d }], 'nudge'); e.preventDefault(); }
      else { const t = TOOLS.find(x => k === 'Key' + x[2]); if (t) { tool(t[0]); e.preventDefault(); } }
    });
    if (!read('d37_flat_seen', false)) { try { localStorage.setItem('d37_flat_seen', '1'); } catch (e) {} st.tip(touchy() ? 'Выбери блок внизу и рисуй пальцем. Двумя пальцами двигай поле.' : 'Выбери блок слева и рисуй. Правая кнопка мыши двигает поле, колесо — ближе и дальше.', false, 9000); }
  }

  async function copyText(t){ try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (er) {} a.remove(); return ok; } }

  // Задание помощнику-ИИ: что есть, чем строить, как отвечать. Собрано из ответа движка (kit) — своего списка здесь нет
  function taskFor(st, F, wish){
    const f = F.call({ do: 'file' }).file, k = F.kit;
    const par = p => p.type === 'num' ? `${p.id}: ${p.min}…${p.max}` : p.type === 'pick' ? `${p.id}: ${p.of.map(x => x[0]).join('|')}` : p.type === 'yes' ? `${p.id}: true|false` : p.type === 'color' ? `${p.id}: "#rrggbb"` : p.type === 'ref' ? `${p.id}: id предмета` : `${p.id}: текст`;
    const kinds = l => l.map(x => `- ${x.id} (${x.ru})${x.params.length ? ': ' + x.params.map(par).join('; ') : ''}`).join('\n');
    return `Ты помогаешь собирать 2D-игру в «Студии» сайта dan4ik37.com. Задача: ${String(wish || '').trim().slice(0, 600) || 'сделай игру интереснее'}
Ответь ТОЛЬКО списком действий в JSON: [ {"op": …}, … ]. Без пояснений.
Поле ${f.tiles[0].length} на ${f.tiles.length} блоков. x — вправо от 0, y — ВВЕРХ от 0 (низ поля — y = 0). Один блок — 1 метр. Вид: ${f.view === 'above' ? 'сверху' : 'сбоку'}. Герой прыгает на ${st.s.set.jump} блока и ещё ${st.s.set.air} раз в воздухе, бегает ${st.s.set.speed} блоков в секунду, весит 60 кг.
Действия:
- {"op":"rect","tile":"soil","from":[x,y],"to":[x,y]} — залить прямоугольник; "hollow":true — только рамку; tile "none" — стереть
- {"op":"line","tile":"stone","from":[x,y],"to":[x,y],"size":1}
- {"op":"rows","at":[x,y],"rows":["#..#","####"]} — нарисовать знаками, at — левый ВЕРХНИЙ угол
- {"op":"add","b":"coin","x":5.5,"y":7.5} — поставить предмет (x, y — его середина), параметры — рядом
- {"op":"set","id":"coin1","x":6} · {"op":"delete","ids":["coin1"]}
- {"op":"game","name":"…","look":"${k.looks.map(x => x[0]).join('|')}","set":{${k.settings.slice(0, 4).map(p => `"${p.id}":…`).join(',')}}}
- {"op":"law","when":{"b":"coins","n":5},"do":[{"b":"open","color":"red"}]} — правило «когда → то»
Блоки (знак, имя): ${k.tiles.map(t => `${t.ch} ${t.id}`).join(', ')}
Предметы:
${kinds(k.kinds)}
Настройки игры: ${k.settings.map(par).join('; ')}
Когда:
${kinds(k.when)}
То:
${kinds(k.do)}
Сейчас в игре:
${JSON.stringify(f)}`;
  }

  // ═══ «Другу»: ссылка с игрой внутри — сразу; короткая ссылка и «Игры игроков» — через сайт (функции «Арены») ═══
  const linkOn = () => { try { return typeof STUDIO_FLAT_LINK === 'undefined' || !!STUDIO_FLAT_LINK; } catch (e) { return true; } };
  async function share(st, file){
    st.save(true);
    const A = window.D37StudioArena?.site, f = file(), p = projects().find(x => x.id === st.pid) || {};
    st.openPop(`<h3>Позови друга</h3>
      ${rooms() ? `<p class="fl-note">Друг откроет ссылку и сразу окажется в твоей игре. Играть можно хоть ввосьмером.</p><div class="fl-row"><button type="button" class="fl-btn go" data-s="room">${ic('two')}<span>Играть вместе сейчас</span></button></div><hr><b class="fl-l">Отправить саму игру</b>` : ''}
      ${linkOn() ? `<p class="fl-note">Игра лежит прямо в ссылке: друг откроет её без входа и сразу играет.</p><div class="fl-copy"><input type="text" readonly aria-label="Ссылка на игру" data-no-i18n value="…"><button type="button" class="fl-btn go" data-s="copy">Скопировать</button></div><p class="fl-note fl-long" hidden>Ссылка длинная, не в каждый чат поместится. Сохрани игру на сайте — ссылка станет короткой.</p>` : ''}
      <hr><b class="fl-l">На сайте</b><p class="fl-note">Короткая ссылка, игра открывается с любого устройства.</p>
      <div class="fl-row"><button type="button" class="fl-btn ghost" data-s="site">Сохранить и дать короткую ссылку</button></div>
      <details class="fl-pub"><summary>Показать всем в «Играх игроков»</summary><div class="fl-f"><label for="fl-age">Для какого возраста</label><select id="fl-age"><option value="">выбери…</option>${[0, 6, 12, 16].map(a => `<option value="${a}"${p.age === a ? ' selected' : ''}>${a}+</option>`).join('')}</select></div>
        <div class="fl-f"><label for="fl-descr">Описание</label><input type="text" id="fl-descr" maxlength="300" value="${esc(p.descr || '')}" placeholder="Коротко: что делать в игре"></div>
        <button type="button" class="fl-btn ghost" data-s="pub">Выложить за <b class="fl-price">${esc(A ? A.price() : 500)}</b> 🪙</button></details>
      <p class="fl-st" role="status" aria-live="polite"></p>`);
    const d = st.q('.fl-dlg'), say = (t, bad) => { const e = d.querySelector('.fl-st'); if (e) { e.textContent = t; e.classList.toggle('bad', !!bad); } };
    const inp = d.querySelector('.fl-copy input');
    if (inp) pack(f).then(s => { if (!inp.isConnected) return; if (s.length > LINK_MAX) { inp.value = ''; say('Игра слишком большая для ссылки. Сохрани её на сайте.', true); return; } inp.value = linkWith(s); d.querySelector('.fl-long').hidden = inp.value.length < 1900; }).catch(() => say('Ссылка не получилась — попробуй ещё раз.', true));
    A?.part19().then(on => { const e = d.querySelector('.fl-price'); if (e) e.textContent = String(A.price()); if (!on) say('Сохранить на сайте пока нельзя, а ссылка с игрой уже работает.'); });
    let busy = false;
    const put = async () => {
      if (!A) { say('Сайт сейчас не отвечает.', true); return null; }
      if (!A.me()) { if (window.D37Intent?.ON) window.D37Intent.need('flat_save', { id: st.pid }, { label: 'Войди, чтобы сохранить игру на сайте' }); say('Войди на сайт, чтобы сохранить игру.', true); return null; }
      if (!await A.part19()) { say('Сохранить на сайте пока нельзя.', true); return null; }
      const age = d.querySelector('#fl-age').value === '' ? null : +d.querySelector('#fl-age').value, descr = d.querySelector('#fl-descr').value;
      const r = await A.rpc('ugc_arena_save', { p_id: p.srv || '', p_title: f.name.length < 2 ? 'Моя игра' : f.name, p_descr: descr, p_icon: '🎮', p_data: f, p_age: age });
      if (!r?.ok) { say(A.why(r), true); return null; }
      p.srv = r.id; p.status = r.status; saveProject(st.pid, { srv: r.id, status: r.status, age, descr }); return r;
    };
    d.addEventListener('click', async e => {
      const b = e.target.closest('[data-s]'); if (!b || busy) return;
      if (b.dataset.s === 'room') { if (st.F.playing) st.play(); st.play({ room: true }); return; }
      if (b.dataset.s === 'copy') { if (!inp.value || inp.value === '…') return; const ok = await copyText(inp.value); say(ok ? 'Ссылка скопирована — отправь её другу.' : 'Сама не скопировалась. Ссылка выделена — скопируй её.', !ok); if (!ok) inp.select(); if (touchy() && navigator.share) navigator.share({ title: f.name, url: inp.value }).catch(() => {}); return; }
      busy = true; b.disabled = true;
      try {
        if (b.dataset.s === 'site') {
          const r = await put(); if (!r) return;
          if (r.status !== 'public' && r.status !== 'link') { const s2 = await A.rpc('ugc_status', { p_id: r.id, p_status: 'link' }); if (!s2?.ok) { say(A.why(s2), true); return; } saveProject(st.pid, { status: 'link' }); }
          const u = window.D37Route?.abs ? D37Route.abs('#/games/studio/arena/play/' + encodeURIComponent(r.id)) : `${location.origin}/#/games/studio/arena/play/${encodeURIComponent(r.id)}`; await copyText(u); say('Короткая ссылка скопирована: ' + u);
        } else {
          if (d.querySelector('#fl-age').value === '') { say('Выбери, для какого возраста игра.', true); return; }
          const paid = p.status === 'public' || p.paid;
          if (!paid && !confirm(`Выложить «${f.name}» в «Игры игроков» за ${A?.price() ?? 500} 🪙?\nМонеты списываются один раз; правки потом — бесплатно.`)) return;
          const r = await put(); if (!r) return;
          const x = await A.rpc('ugc_arena_publish', { p_id: r.id }); if (!x?.ok) { say(A.why(x), true); return; }
          saveProject(st.pid, { status: 'public', paid: true }); say('Выложено в «Игры игроков».'); try { window.D37Coins?.refresh?.(); } catch (er) {}
        }
      } finally { busy = false; b.disabled = false; }
    });
  }

  // ═══ Адреса ═══
  function mount(root, rest){
    const [a, b] = String(rest || '').split('/');
    if (a === 'new') editor(root, newId(), b || 'empty-side');
    else if (a === 'open' && /^[a-z0-9]{4,24}$/.test(b || '')) editor(root, b);
    else if (a === 'g' && linkOn()) {
      guest(root, { remix: true, load: async () => ({ text: await unpack(inUrl(b)) }) });
      if (S) S.on(window, 'hashchange', () => { if (S && inUrl('')) mount(root, 'g'); });   // в той же вкладке открыли другую ссылку
    }
    else if (a === 'r' && /^[A-HJKMNP-Z2-9]{6}$/.test(String(b || '').toUpperCase())) visit(root, b.toUpperCase());
    else if (a === 'play' && b) {
      const A = window.D37StudioArena?.site;
      guest(root, { load: async () => { const g = A && await A.loadRow(b); if (!g || g.data?.kind !== 'flat') throw { say: 'Игра не найдена, скрыта автором или ждёт модератора.' }; return row(g); }, ready: rowReady(root, b), played: () => A?.rpc('ugc_play', { p_id: b }) });
    } else { location.hash = '#/games/studio'; }
  }
  const row = g => ({ text: JSON.stringify(g.data || {}), row: g });
  // своя / чужая игра с сайта: возраст, ❤, жалоба, изменить — как у «Арены»
  function rowReady(root, id){
    return (st, g) => {
      const A = window.D37StudioArena?.site, mine = A.me() && g.author === A.me().id, box = st.q('.fl-acts');
      const btn = (t, l, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'fl-btn ghost'; b.textContent = t; b.setAttribute('aria-label', l); b.title = l; b.addEventListener('click', f); box.appendChild(b); };
      if (mine) { const a = document.createElement('a'); a.className = 'fl-btn ghost'; a.href = '#/games/studio/arena/edit/' + encodeURIComponent(id); a.textContent = 'Изменить'; box.appendChild(a); }
      btn('❤️', 'Нравится', async () => { if (!A.me() && window.D37Intent?.ON) { window.D37Intent.need('arena_like', { id }, { label: 'Войди — и ❤ игре поставится сам' }); return; } const r = await A.rpc('ugc_like', { p_id: id }); st.tip(r?.ok ? (r.liked ? 'Понравилось' : 'Лайк убран') : A.why(r), !r?.ok); });
      if (!mine) btn('⚠️', 'Пожаловаться', async () => { const w = prompt('Что не так с этой игрой?'); if (w == null) return; const r = await A.rpc('ugc_report', { p_id: id, p_reason: String(w).slice(0, 200) }); st.tip(r?.ok ? 'Жалоба отправлена — модератор посмотрит.' : A.why(r), !r?.ok); });
      const AU = window.D37Age?.ugc;
      if (!mine && AU && window.D37Age?.cover) { const c = document.createElement('div'); c.className = 'fl-agebox'; st.q('.fl-view').appendChild(c); if (!window.D37Age.cover(c, AU.age(g.age_rating), { why: AU.WHY, title: g.title, back: '#/games/studio', onOpen: () => c.remove() })) c.remove(); }
    };
  }
  // «Арена» получила строку с сайта, а это плоская игра
  const isFlat = d => !!d && d.kind === 'flat' && !!BASE;
  function editRow(root, g){
    const was = projects().find(p => p.srv === g.id), pid = was ? was.id : newId();
    saveProject(pid, { name: g.title, look: g.data.look, view: g.data.view, srv: g.id, status: g.status, age: g.age_ok === false ? null : g.age_rating ?? null, descr: g.descr || '', paid: g.status === 'public' }, JSON.stringify(g.data));
    setUrl('#/games/studio/flat/open/' + pid); editor(root, pid);
  }

  // вошёл по просьбе «сохранить на сайте» — окно «Другу» открывается само
  window.D37Intent?.on?.('flat_save', a => { const id = String(a?.id || ''); if (S?.pid === id) S.q('.fl-share')?.click(); else if (projects().some(p => p.id === id)) (window.D37Route ? window.D37Route.go('#/games/studio/flat/open/' + id) : (location.hash = '#/games/studio/flat/open/' + id)); });

  // Готовая игра — обычный файл. Её название и надписи написаны по-русски; человеку с другим языком она открывается уже на его языке,
  // и дальше это его собственные слова: он их правит, а мы больше не трогаем.
  function readyGame(F, id){
    const r = F.call({ do: 'ready', id: (F.ready.find(x => x.id === id) || F.ready[0]).id }), tr = window.D37I18n?.tr;
    if (!r.ok || !tr) return r;
    const f = F.call({ do: 'file' }).file; let n = 0;
    const put = (o, k) => { if (typeof o?.[k] !== 'string') return; const t = tr(o[k]); if (t && t !== o[k]) { o[k] = t.slice(0, k === 'name' ? 40 : 120); n++; } };
    put(f, 'name'); for (const o of f.objects || []) put(o, 'text'); for (const l of f.laws || []) for (const d of l.do || []) put(d, 'text');
    return n ? F.call({ do: 'open', file: f }) : r;
  }

  // Готовые игры для карточек главной студии: id — из движка (games/*.json), сверяет scripts/studio-flat-test.cjs
  const READY = [
    { id: 'winter', name: 'Снежная гора', line: 'Вид сбоку. Толкай ящик на кнопку, катайся на платформе, лети с ветром.' },
    { id: 'garden', name: 'Тайный сад', line: 'Вид сверху. Найди ключи, прикати валун на кнопку, берегись зверей.' },
    { id: 'moonjump', name: 'Прыжок на луне', line: 'Вид сбоку. Тяжесть втрое слабее: прыжки длинные, до платформ надо долететь.' },
    { id: 'pair', name: 'Вдвоём в пещере', line: 'Вид сбоку. Один держит кнопку, другой идёт дальше. Одному помогут ящики.' },
    { id: 'empty-side', name: 'Пустое поле, вид сбоку', line: 'Земля, старт и финиш. Остальное придумаешь сам.' },
    { id: 'empty-above', name: 'Пустое поле, вид сверху', line: 'Ровный луг. Построй дом, лабиринт или город.' },
  ];

  window.D37StudioFlat = { READY, mount, unmount, projects, picOf, dropProject, isFlat, editRow, on: () => !!BASE, _test: { pack, unpack, esc } };
})();
