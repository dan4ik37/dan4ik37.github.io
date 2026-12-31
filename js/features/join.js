// ═══════════════════════════════════════
//  👥 ПРИСОЕДИНЕНИЕ К ИГРЕ «КАК В РОБЛОКСЕ» И СПИСОК КОМНАТ (T-174, владелец 20.11; движок — d37-core/spec/NET_JOIN.md)
// ═══════════════════════════════════════
// Комнаты игр движка живут на сервере игр (d37-server): он один знает, какие комнаты есть, сколько в них людей, кто хозяин, коды.
// Сайт: список (GET /sessions?game=), «Быстрая игра» (GET /quick?game=), «Создать комнату» (хозяин шлёт движку lobby meta / limit), вход
// по 6-значному коду и по ссылке /hub/play/<игра>/<КОД> (или /hub/play/<игра>/s-<id> — комната из списка). Сам вход — движок
// (engine-host.js handle.lobby: join / joinCode / rejoinKey / state / leave), после того как мир загрузился.
// «Где играет друг»: движок шлёт {t:'mode', data:{kind:'presence', game, session, vis, n, max, joinable}} → часть «d:» в коде занятия
// телефона (phone.js P.activity / actCode / actParse / actText / actJoin — обёртки ниже). Код занятия уже едет по двум путям: общее
// «кто онлайн» сайта (chat.js; туда «d:» — только когда к игроку можно всем) и друзьям через comm_ping / friends_online (сервер, только
// друзья). Новых таблиц нет. Настройка «Кто может ко мне присоединиться» (все / друзья / только по приглашению) — D37Settings 'joinWho'
// (едет в аккаунт с настройками игр). Возраст: присоединиться к игре — не общение (владелец), разделение по возрасту остаётся в чате,
// звонках и личке; хозяин может сам ограничить комнату по возрасту (сервер проверяет).
// Группа «Идём вместе»: канал Supabase Realtime 'party-<id>' (только presence, без базы): ведущий заходит в комнату — у остальных
// с «Идём вместе» игра открывается в той же комнате. «Вернуться в игру»: ключ возврата движка — sessionStorage 'd37join_rj'.
// Всё чужое (названия комнат, ники, коды, поля сервера) — только textContent. Откат — JOIN_ON = false (js/core/config.js).
// Тест: node scripts/t174-e2e.cjs (две страницы, свой сервер игр на 127.0.0.1).
(() => {
  const root = typeof window !== 'undefined' ? window : globalThis;
  if (root.D37Join) return;
  const doc = root.document;
  const ON = () => { try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem('d37_join_on') === '1') return true; } catch (e) {} try { return typeof JOIN_ON !== 'undefined' && !!JOIN_ON; } catch (e) { return false; } };   // localhost: тест включает сам (d37_join_on)
  const DEV = (() => { try { return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); } catch (e) { return false; } })();
  const URL_RE = /^wss?:\/\/[a-z0-9.\-]+(?::\d{1,5})?(?:\/[a-z0-9_\-/]*)?$/i;
  // адрес сервера игр: JOIN_SERVER из config.js; на своём компьютере (localhost) тест может подставить свой — localStorage d37_join_server
  function server(){
    let s = '';
    try { s = typeof JOIN_SERVER === 'string' ? JOIN_SERVER : ''; } catch (e) {}
    if (DEV) { try { const o = localStorage.getItem('d37_join_server'); if (o !== null) s = o; } catch (e) {} }
    s = String(s || '').trim().replace(/\/+$/, '');
    return URL_RE.test(s) ? s : '';
  }
  const httpOf = s => s.replace(/^ws(s?):\/\//i, 'http$1://');
  // T-175: нет сервера игр — комнаты прямым соединением браузеров (js/features/join-p2p.js, флаг JOIN_P2P); сервер задан — на нём
  const P2P = () => { try { return !server() && root.D37JoinP2P && root.D37JoinP2P.on() ? root.D37JoinP2P : null; } catch (e) { return null; } };
  const avail = () => !!server() || !!P2P();
  // игры с комнатами: список пишет движок (js/core/engine-games.js, делает scripts/make-engine-games.mjs) — здесь новую игру не дописывают
  const LIST = Array.isArray(root.D37_ENGINE_GAMES) ? root.D37_ENGINE_GAMES : [];
  const GAMES = Object.fromEntries(LIST.map(g => [g.id, { title: g.title, icon: g.icon, max: g.people }]));
  const FROM_ENGINE = Object.fromEntries(LIST.map(g => [g.game, g.id]));   // имя игры в сети → игра сайта («Колесобой» в движке — arena)
  try { for (const g of Object.keys(GAMES)) if (ROOMS_ON[g] === false) delete GAMES[g]; } catch (e) { /* без config.js — все игры */ }   // выключатель на игру (js/core/config.js)
  const gameOk = g => Object.prototype.hasOwnProperty.call(GAMES, g);
  // комнаты игры — и для чужих? (js/core/config.js ROOMS_OPEN; нет строки — нет: новая игра начинает с приглашений)
  const openOk = g => { try { return ROOMS_OPEN[g] === true; } catch (e) { return true; } };
  // игра не выбрана («Быстрая игра» в меню, «Создать сервер»): «Клеточки», нет их — первая, куда пускают всех (иначе «Быстрая игра» прятала бы игрока в комнате по приглашению)
  const FIRST = () => gameOk('klet2') ? 'klet2' : Object.keys(GAMES).find(openOk) || Object.keys(GAMES)[0] || '';
  const visOk = (g, v) => v === 'open' && !openOk(g) ? 'code' : v;
  const INVITE = [['code', '🔒 По ссылке или коду'], ['friends', '👥 Друзья']];   // «кто может войти» там, где комнаты только по приглашению
  const CODE_RE = /^[A-HJKMNP-Z2-9]{6}$/;          // как CODE_ALPHABET сервера: без I, L, O, 0, 1
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
  const VIS = { open: 'Все', friends: 'Друзья', code: 'По коду', closed: 'Никто' };
  const P = () => root.D37Phone || null;
  const S = () => root.D37Settings || null;
  const me = () => { try { return typeof currentUser !== 'undefined' && currentUser ? currentUser : null; } catch (e) { return null; } };
  const mask = () => root.D37Streamer && D37Streamer.on() ? D37Streamer : null;   // режим стримера: отсюда уходит другой ник (js/core/streamer.js)
  const prof = () => { try { const p = typeof currentProfile !== 'undefined' && currentProfile ? currentProfile : null, m = mask(); return m && p ? Object.assign({}, p, { nick: m.nick() }) : p; } catch (e) { return null; } };
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) { if (root.D37Ic && /\b(?:hub-btn|hub-pbtn|hub-sheet-h|jn-h|jn-lbl|jn-quick|jn-mk|hc-go|md-h2)\b/.test(cls || '')) root.D37Ic.label(e, text); else e.textContent = text; } return e; };   // «🔗 …» в заголовке и кнопке — линейный значок (js/core/ic.js)
  const btn = (cls, text, on) => { const b = el('button', cls, text); b.type = 'button'; if (on) b.addEventListener('click', on); return b; };
  const ss = { get(k){ try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }, set(k, v){ try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const go = href => { try { if (root.D37Route) D37Route.go(href); else location.href = href; } catch (e) { location.href = href; } };
  const abs = href => { try { return root.D37Route ? D37Route.abs(href) : location.origin + href; } catch (e) { return href; } };
  const clean = t => { const s = String(t == null ? '' : t).replace(/_/g, ' ').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 40); try { return P()?.clean ? P().clean(s) : s; } catch (e) { return s; } };
  const num = (v, max) => { const n = Math.floor(+v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
  const report = (where, msg) => { try { root.d37Err && root.d37Err('join:' + where, new Error(String(msg || '').slice(0, 200))); } catch (e) {} };

  async function getJson(url, ms){
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const to = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) {} }, ms || 4000);
    try { const r = await fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }); if (!r.ok) return null; return await r.json(); } catch (e) { return null; } finally { clearTimeout(to); }
  }
  // строка списка сервера → проверенный объект (сервер свой, но поля всё равно не доверяем)
  function row(x){
    if (!x || typeof x !== 'object' || !gameOk(String(x.game)) || !(ID_RE.test(String(x.id || '')) || (x.p2p && CODE_RE.test(String(x.code || ''))) || (x.wait && PARTY_RE.test(String(x.party || ''))))) return null;
    const code = String(x.code || '').toUpperCase();
    const max = num(x.max, 64) || GAMES[x.game].max;
    return { wait: !!x.wait, party: x.wait ? String(x.party) : '', game: String(x.game), id: ID_RE.test(String(x.id || '')) ? String(x.id) : '', code: CODE_RE.test(code) ? code : '', vis: VIS[x.vis] ? String(x.vis) : 'open', players: num(x.players, 999), max,
      mode: String(x.mode || '').replace(/[^a-z0-9_]/gi, '').slice(0, 16), map: String(x.map || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 16),
      name: clean(x.name || '').slice(0, 24), ages: ['all', 'kids', 'adults'].includes(x.ages) ? x.ages : 'all', region: String(x.region || '').replace(/[^a-z0-9-]/gi, '').slice(0, 16), full: !!x.full || num(x.players, 999) >= max };
  }
  // список комнат: null — сервер недоступен
  async function list(game){
    const seen = r => r && !(r.vis === 'open' && !openOk(r.game));
    if (P2P()) { const l = await P2P().list(game); return l ? l.map(row).filter(seen) : null; }
    const s = server(); if (!s) return null;
    const d = await getJson(httpOf(s) + '/sessions' + (game ? '?game=' + encodeURIComponent(game) : ''));
    if (!Array.isArray(d)) return null;
    return d.slice(0, 200).map(row).filter(seen);
  }
  async function quick(game){
    if (P2P() && gameOk(game)) return P2P().quick(game);
    const s = server(); if (!s || !gameOk(game)) return null;
    const d = await getJson(httpOf(s) + '/quick?game=' + encodeURIComponent(game));
    return d && ID_RE.test(String(d.id || '')) ? { id: String(d.id), fresh: !!d.new, players: num(d.players, 999) } : null;
  }

  // ═══ Есть ли у движка комнаты ═══ Об этом говорит список: в нём только игры сборок, которые умеют комнаты. Пуст — всё прячется
  function bridge(){ st.bridge = ON() && LIST.length > 0; return Promise.resolve(st.bridge); }

  // ═══ Настройка «Кто может ко мне присоединиться» ═══
  const WHO = [['all', '🌍 Все'], ['friends', '👥 Друзья'], ['invite', '✉️ По приглашению']];
  const who = () => { const v = S() ? S().get('joinWho') : 'friends'; return WHO.some(w => w[0] === v) ? v : 'friends'; };
  function settingsInit(){
    const s = S(); if (!s || !s.define) return;
    s.define('joinWho', { def: 'friends', list: WHO.map(w => w[0]) });
    try { const K = s._sync && s._sync.KEYS; if (Array.isArray(K) && !K.includes('joinWho')) K.push('joinWho'); } catch (e) {}
    const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const hint = { all: 'Кнопка «Присоединиться» у тебя — у всех на сайте, если комната открытая.', friends: 'Только друзья видят, где ты играешь, и могут зайти к тебе.', invite: 'Никто не видит, в какой ты комнате: зайти можно только по твоей ссылке или коду.' };
    s.addMain && s.addMain({ id: 'joinWho', order: 58, ctx: ['site', 'engine', 'game'], when: () => ON(), html: () => {
      const cur = who();
      return `<div class="gs-row" data-words="присоединиться зайти ко мне комната друзья приглашение лобби игра"><div class="gs-lbl"><b>Кто может ко мне присоединиться</b><small>${esc(hint[cur])}</small></div><div class="gs-ctl"><div class="gs-seg" role="radiogroup" aria-label="Кто может ко мне присоединиться">${WHO.map(([v, t]) => `<button type="button" role="radio" aria-checked="${cur === v}" class="${cur === v ? 'on' : ''}" data-set="joinWho" data-v="${v}">${t}</button>`).join('')}</div></div></div>`;
    } });
    s.on && s.on(ev => { if (ev && (ev.key === 'joinWho' || ev.key === '*')) actChanged(true); });
  }

  // ═══ Состояние ═══
  const st = { cur: null, bridge: null, h: null, target: null, gen: 0, entered: -1, poll: 0, online: false, offAt: 0, idByCode: new Map(), gameBox: null, party: null, sigAt: 0, sig: '' };

  // ═══ Где я играю (presence движка) → код занятия телефона ═══
  function myVis(){
    const c = st.cur;
    if (!c || !c.session || !c.joinable || c.n >= c.max) return '';
    const w = who();
    if (w === 'invite' || c.vis === 'code' || c.vis === 'closed') return '';
    return c.vis === 'friends' || w === 'friends' ? 'f' : 'o';
  }
  function onPresence(d){
    const g = FROM_ENGINE[String(d.game || '')] || String(d.game || '');   // «Колесобой»: движок зовёт комнату «arena»
    if (!g || !gameOk(g)) { if (st.cur) { st.cur = null; actChanged(true); partyTrack(); } return; }
    const code = String(d.session || '').toUpperCase();
    const max = num(d.max, 64) || GAMES[g].max;
    const next = { game: g, session: CODE_RE.test(code) ? code : '', vis: visOk(g, VIS[d.vis] ? String(d.vis) : 'open'), n: num(d.n, 999), max, joinable: !!d.joinable };
    const own = P2P() && next.session && P2P().vis && P2P().vis(); if (own) next.vis = own;   // точный доступ знает линия: движок «закрытой» не различает
    const was = st.cur;
    st.cur = next;
    const big = !was || was.session !== next.session || was.vis !== next.vis || was.joinable !== next.joinable || was.game !== next.game;
    actChanged(big);
    if (!was || was.session !== next.session) partyTrack();
    try { if (P2P()) P2P().presence(next); } catch (e) {}
    paintGame();
  }
  // занятие сменилось — телефону (он сам решает, когда отправить в «кто онлайн» и друзьям); только число игроков — не чаще раза в 30 с
  function actChanged(big){
    const p = P(); if (!p || !p.setActivity) return;
    if (!big && Date.now() - st.sigAt < 30000) return;
    st.sigAt = Date.now();
    try { p.setActivity({}); } catch (e) {}
  }
  const D_RE = /^([a-z0-9]{2,16})\.([A-HJKMNP-Z2-9]{6})\.([of])\.(\d{1,3})\.(\d{1,3})$/;
  function wrapPhone(){
    const p = P(); if (!p || p._joinWrap || !p.activity || !p.actCode) return false;
    p._joinWrap = 1;
    const oa = p.activity, oc = p.actCode, op = p.actParse, ot = p.actText, oj = p.actJoin, og = p.goJoin;
    p.activity = () => {
      const a = oa();
      const c = st.cur, v = ON() ? myVis() : '';
      if (c && v) { a.d = { g: c.game, c: c.session, v, n: c.n, m: c.max }; delete a.v; delete a.ch; }
      if (c && !a.g && !a.w && !a.s) a.g = 'hub';
      return a;
    };
    // pub — общее «кто онлайн» (видят все): туда «d:» только у открытой для всех комнаты
    p.actCode = (a, pub) => {
      const m = mask(); if (m && pub) return '';   // всем — ничего, друзьям — номер-подмена, чтобы узнали в комнате
      let s = m && !m.where() ? '' : oc(a);
      if (m) s = (s ? s + '|' : '') + 'm:' + m.alias();
      const d = a && (!m || m.where()) && a.d;
      if (d && gameOk(d.g) && CODE_RE.test(d.c) && (d.v === 'o' || (d.v === 'f' && !pub))) s = (s ? s + '|' : '') + 'd:' + [d.g, d.c, d.v, num(d.n, 999), num(d.m, 999)].join('.');
      return s;
    };
    if (op) p.actParse = code => {
      const a = op(code);
      for (const part of String(code || '').slice(0, 200).split('|')) {
        if (/^m:[0-9a-f-]{36}$/.test(part)) a.m = part.slice(2);
        if (part.slice(0, 2) !== 'd:') continue;
        const m = D_RE.exec(part.slice(2));
        if (m && gameOk(m[1])) a.d = { g: m[1], c: m[2], v: m[3], n: +m[4], m: +m[5] };
      }
      return a;
    };
    if (ot) p.actText = a => {
      if (a && a.d && gameOk(a.d.g)) { const G = GAMES[a.d.g]; return G.icon + ' Играет в «' + G.title + '» (' + a.d.n + ' / ' + a.d.m + ')' + (a.c ? ' · 📞 в звонке' : ''); }
      return ot(a);
    };
    if (oj) p.actJoin = a => {
      const t = joinTarget(a);
      return t || oj(a);
    };
    if (og) p.goJoin = (uid, a) => {
      const t = joinTarget(a);
      if (!t) return og(uid, a);
      try { if (p.isOpen && p.isOpen() && p.close) p.close(); } catch (e) {}
      go(t.href);
    };
    return true;
  }
  // можно ли зайти к человеку с таким занятием (для смотрящего): включено, есть сервер и мост, комната не полная
  function joinTarget(a){
    const d = a && a.d;
    if (!ON() || !d || !gameOk(d.g) || !CODE_RE.test(d.c) || !(d.n < d.m) || !avail() || st.bridge === false) return null;
    if (d.v === 'o' && !openOk(d.g)) return null;   // комнаты этой игры только по приглашению: занятие «для всех» — от старой страницы или написано руками
    const href = '/hub/play/' + d.g + '/' + d.c;
    return { d37: true, href, hash: href.slice(1), label: '▶ Присоединиться', game: d.g, code: d.c };
  }

  // ═══ Вход в комнату (hub.js зовёт: target при открытии /hub/play/<игра>/<…>, loaded — мир готов) ═══
  // /hub/play/klet2/K7M2QX — по коду; /hub/play/klet2/s-<id> — комната из списка (или новая: создаётся первым вошедшим)
  function parseTarget(game, sub){
    if (!gameOk(game)) return null;
    const s = String(sub || '');
    if (CODE_RE.test(s.toUpperCase()) && s.length === 6) return { game, code: s.toUpperCase() };
    if (s.slice(0, 2) === 's-' && ID_RE.test(s.slice(2))) return { game, id: s.slice(2) };
    return null;
  }
  function setTarget(game, sub){
    st.gen++;
    st.target = ON() ? parseTarget(game, sub) : null; st.over = null;
    if (st.target && st.target.code && st.target.code === commonCode(game)) st.over = { n: 0, tried: 1, first: true, common: true, max: SEATS[game] || GAMES[game].max, ages: 'all', name: words(game).common, vis: 'open' };
    st.online = false; st.offAt = 0; st.h = null; st.waitAt = 0;
    return st.target;
  }
  function loaded(h){
    if (!h || st.entered === st.gen) return;
    st.h = h;
    const t = st.target;
    if (!t) return;
    st.entered = st.gen;
    const url = server();
    if (!url && P2P()) { p2pEnter(h, t); return; }
    if (!url) { gameToast('Сервер игр недоступен — попробуй позже. Пока играешь с ботами'); return; }
    if (!h.lobby || typeof h.lobby.join !== 'function') { gameToast('Комнаты появятся с новой версией игры — пока играешь с ботами'); return; }
    const rj = ss.get('d37join_rj');
    try {
      if (rj && rj.key && ((t.id && rj.id === t.id) || (t.code && rj.code === t.code))) h.lobby.rejoinKey(rj.key >>> 0); else h.lobby.rejoinKey(freshKey());
      if (t.id) h.lobby.join(url, t.game, t.id, ''); else h.lobby.joinCode(url, t.code, '');
    } catch (e) { report('join', e && e.message); gameToast('Не получилось войти в комнату — играешь с ботами'); return; }
    clearInterval(st.poll);
    st.poll = setInterval(pollState, 500);
  }
  // T-175: вход без сервера игр — хозяин (создал эту комнату в этой вкладке) или к хозяину по коду
  function p2pEnter(h, t){
    const pend = ss.get('d37join_host'), rj = ss.get('d37join_rj');
    const host = !!(pend && t.code && pend.code === t.code), own = !host && nextOk(t.game) && rj && rj.own && rj.code === t.code && Date.now() - rj.t < 15 * 60000 ? rj : null;   // own — я держал эту комнату и перезагрузил страницу
    try { if (rj && rj.key && t.code && rj.code === t.code) h.lobby.rejoinKey(rj.key >>> 0); else h.lobby.rejoinKey(freshKey()); } catch (e) {}
    if (pend) pend.vis = visOk(t.game, pend.vis);
    const meta = host ? { name: pend.name || defName(), vis: pend.vis, max: pend.max, ages: pend.ages, map: mapOk(pend.map) } : null;
    // выбранное до начала: карта и настройки — до того, как в комнате кто-то есть; моя команда и герой — как только войду
    try {
      const map = host && /^\d+$/.test(pend.map || '') ? +pend.map : null, mine = st.party && st.party.me;
      // 27.12: устройства машин «Колесобоя» в игре ещё не смотрели — пока выключены (в одиночном матче — строка сцены); снять, когда посмотрит владелец
      const opts = host && t.game === 'kolesoboy' ? { ...(pend.opts || {}), devices: 0 } : pend && pend.opts;
      if (host && h.lobby.open && (map != null || Object.keys(opts || {}).length)) h.lobby.open(wire(t.game), { map, opts });
      if (mine && h.lobby.wish) h.lobby.wish(wire(t.game), { team: mine.team == null ? '' : mine.team, look: mine.look });
    } catch (e) { report('wish', e && e.message); }
    // друг читает словами, что идёт соединение; не вышло — причина остаётся на экране, с кнопкой (24.12: раньше игра молча шла с ботами)
    const tell = x => { const d = P2P() && P2P().diag(); if (!host && !st.online && d && nextRoom(h, t, d.cause, own)) return; if (host || st.online) gameToast(x); else waitBanner(x, d && d.cause); };
    st.waitAt = host ? 0 : Date.now(); waitBanner(host ? '' : st.over && !st.over.first ? words(t.game).move : st.over ? words(t.game).go : WAIT[0]);
    P2P().enter(h, { game: t.game, code: t.code }, { host, meta, toast: tell, ask: st.over ? (st.over.first ? 6000 : 3500) : own && own.n < 2 ? 2500 : 0, hop: !!(st.over && st.over.common) }).catch(e => { report('p2p', e && e.message); st.waitAt = 0; waitBanner(''); gameToast('Не получилось войти в комнату — играешь с ботами'); });
    clearInterval(st.poll);
    st.poll = setInterval(pollState, 500);
  }
  // ═══ Полная комната ведёт в соседнюю (31.12, новогодний двор; потом все открытые игры) ═══
  // Комнаты по ссылке в списках не стоят, поэтому соседнюю находим по самому коду: у каждого кода один и тот же следующий. Все, кому не хватило
  // места по одной ссылке, приходят в один соседний двор; никого там нет — двор открывает первый, кто пришёл. Сервер и база не нужны.
  const HOPS = 6, SEATS = { board: 2 };   // SEATS: в комнату пускают и зрителей, а играют меньше — в общую зовём только играть
  const WORDS = { newyear: { common: 'Общий двор', go: '🎄 Идём в общий двор…', move: '🎄 Здесь уже нет мест — идём в соседний двор…', first: '🎄 Ты во дворе первый: остальные придут сюда же', next: '🎄 Открыли соседний двор: здесь салюты запускаешь ты' } };
  const TALK = { common: 'Общая комната', go: '👥 Идём к людям… Пока ты с ботами', move: '👥 Здесь не вышло — идём в соседнюю комнату…', first: '👥 Ты здесь первый: остальные придут сюда же', next: '👥 Открыли соседнюю комнату: люди придут сюда' }, words = g => WORDS[g] || TALK;
  // Общая комната есть у каждой игры, открытой для всех (ROOMS_OPEN), новую сюда не дописывают: код выводится из имени игры. Он один на всех,
  // поэтому двое, пришедшие разом к пустому списку, не расходятся по двум комнатам. Никого нет — её открывает первый, кто пришёл, и она
  // сразу стоит в общем списке. Не бывает её у «Арены игрока» (у каждой своя сборка блоков) и у мира (своя дверь)
  const COMMON = { newyear: 'DVXR27' }, NO_COMMON = { umode: 1, world: 1, flat: 1 };
  const commonCode = g => gameOk(g) && openOk(g) && !NO_COMMON[g] ? COMMON[g] || nextCode('common ' + g) : '', nextOk = g => g === 'newyear' || !!commonCode(g);
  // общая комната принадлежит не гостю, а всем: что бы с ней ни случилось (хозяин со старой страницей, уснул, закрыл дверь), дверь для
  // остальных не запирается — идём дальше
  const GO_ON = { version: 1, host_old: 1, timeout: 1, ice: 1, shut: 1, friends: 1, blocked: 1, out: 1 };
  function nextCode(code){
    const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let h = 2166136261, out = '';
    for (const c of 'next ' + code) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    for (let i = 0; i < 6; i++) { h = Math.imul(h ^ (h >>> 15), 2246822507) ^ i; h ^= h >>> 13; out += A[(h >>> 0) % A.length]; }
    return out;
  }
  // true — причина разобрана здесь, человеку об ошибке не говорим
  function nextRoom(h, t, cause, own){
    if (!nextOk(t.game) || st.target !== t || st.h !== h) return false;
    const seen = P2P().state() && P2P().state().here, later = (f, ms, in_) => { const gen = st.gen; setTimeout(() => { if (st.gen === gen && st.h === h && st.target === t && (in_ || !st.online)) f(); }, ms || 0); };
    const all = st.over && st.over.common;
    // у посредника нет мест и в третьей комнате подряд (или его нет вовсе): открываем свою, она в общем списке и ждёт людей. Раньше — нельзя:
    // не ответил один хозяин, а каждый гость открывал свой двор, и чужие расходились
    if (all && (cause === 'relay' || cause === 'crowd') && st.over.n >= 2) {
      const to = { game: t.game, code: P2P().newCode() }, o = st.over; o.first = false;
      later(() => { P2P().leave(); moveTo(to); hostHere(h, to, { vis: 'open', max: o.max, ages: o.ages, name: o.name }, (f, ms, in_) => { const gen = st.gen; setTimeout(() => { if (st.gen === gen && st.h === h && st.target === to && (in_ || !st.online)) f(); }, ms || 0); }, true); });
      return true;
    }
    // связь не успела (страница хозяина сама ещё грузится) — это не отказ: зовём ту же комнату ещё дважды, иначе двое, вошедшие разом, расходятся
    if (all && (cause === 'timeout' || cause === 'ice' || cause === 'relay') && (st.over.link = (st.over.link || 0) + 1) <= 2) {
      waitBanner(words(t.game).go);
      later(() => { P2P().leave(); p2pEnter(h, t); }, 1000 + Math.random() * 2000);
      return true;
    }
    if (cause === 'full' || cause === 'crowd' || all && (GO_ON[cause] || cause === 'relay')) {
      if (!all && seen && seen.vis !== 'code' && seen.vis !== 'open') return false;   // «друзья»: чужих вместе не собираем
      const o = st.over = Object.assign({ n: 0, max: seen && seen.max || GAMES[t.game].max, ages: seen && seen.ages || 'all', name: seen && seen.name || '', vis: seen && seen.vis === 'open' ? 'open' : 'code' }, st.over);
      o.n++; o.tried = 0; o.link = 0; o.first = false; o.crowd = cause === 'crowd';
      waitBanner(words(t.game).move);
      later(() => {
        const to = { game: t.game, code: o.n > HOPS ? P2P().newCode() : nextCode(t.code) };
        P2P().leave(); moveTo(to); p2pEnter(h, to);
      });
      return true;
    }
    if (cause !== 'missing') return false;
    if (own) { hostHere(h, t, { vis: own.vis, max: own.max, ages: own.ages, name: own.name }, later); return true; }
    const o = st.over; if (!o) return false;
    // пусто: чуть ждём (рядом могут идти другие), спрашиваем ещё раз и только тогда открываем сами
    if (!o.tried++) { later(() => { P2P().leave(); p2pEnter(h, t); }, Math.random() * 3000); return true; }
    hostHere(h, t, { vis: o.vis, max: o.max, ages: o.ages, name: o.vis === 'open' ? words(t.game).common : '' }, later, true, o.first);
    return true;
  }
  function hostHere(h, t, m, later, fresh, first){
    later(() => {
      ss.set('d37join_host', { code: t.code, vis: visOk(t.game, VIS[m.vis] ? m.vis : 'code'), max: Math.max(2, Math.min(GAMES[t.game].max, num(m.max, 64) || 12)), ages: m.ages === 'kids' ? 'kids' : 'all', name: m.name || defName(), map: '', opts: {}, t: Date.now() });
      P2P().leave(); p2pEnter(h, t);
      if (!fresh) return;
      gameToast(first ? words(t.game).first : words(t.game).next);
      // тот же двор в тот же миг открыл другой: пока у меня пусто, иду к нему
      later(() => P2P().twin((e, his) => { if (!his || st.target !== t || st.h !== h || !(st.last && st.last.host === st.last.me) || (st.cur && st.cur.n > 1)) return; st.online = false; P2P().leave(); p2pEnter(h, t); }), 1500, true);
    });
  }
  // адрес страницы — той комнаты, где человек теперь
  function moveTo(to){
    st.target = to;
    try { history.replaceState(history.state, '', location.pathname.replace(/[^/]*$/, to.code) + location.search); if (root.D37Hub) root.D37Hub._st.sub = to.code; } catch (e) {}
  }
  // свой ключ возврата у каждой вкладки (у движка он из зерна мира — у всех страниц одинаковый: вернувшийся занимал чужое место)
  function freshKey(){ const b = new Uint32Array(1); try { crypto.getRandomValues(b); } catch (e) { b[0] = Math.random() * 4294967295; } return (b[0] | 1) >>> 0; }
  function pollState(){
    const h = st.h;
    if (!h || !h.lobby) { clearInterval(st.poll); st.poll = 0; return; }
    let s = null; try { s = h.lobby.state(); } catch (e) {}
    const t = st.target;
    if (s && s.online) {
      st.online = true; st.offAt = 0; dropBanner(false);
      if (st.waitAt) { st.waitAt = 0; waitBanner(''); gameToast('✅ Ты в комнате — играем вместе'); }
      const code = String(s.code || '').toUpperCase();
      if (t && (s.key >>> 0)) ss.set('d37join_rj', { g: t.game, id: t.id || st.idByCode.get(code) || '', code: CODE_RE.test(code) ? code : (t.code || ''), key: s.key >>> 0, t: Date.now(), ...(nextOk(t.game) && s.host === s.me ? { own: true, n: st.cur ? st.cur.n : 1, max: st.cur && st.cur.max, vis: st.cur && st.cur.vis, ages: st.meta && st.meta.ages, name: st.meta && st.meta.name } : {}) });
      hostApply(s);
      st.last = s;
      paintGame();
      if (root.D37Room) root.D37Room.tick();
    } else if (st.online) {
      if (!st.offAt) st.offAt = Date.now();
      else if (Date.now() - st.offAt > 4000) dropBanner(true);
    } else if (st.waitAt && Date.now() - st.waitAt > 8000 && !st.over) { st.waitAt = Infinity; waitBanner(WAIT[1]); }
  }
  // создатель комнаты: название, кто может войти, сколько людей — когда сервер сделал его хозяином
  function hostApply(s){
    const t = st.target, pend = ss.get('d37join_host');
    if (!t || !pend || !((t.id && pend.id === t.id) || (t.code && pend.code === t.code)) || s.host !== s.me || !st.h) return;
    ss.set('d37join_host', null);
    pend.vis = visOk(t.game, pend.vis);
    try {
      st.h.lobby.meta(wire(t.game), pend.vis, t.game, mapOk(pend.map) || '-', pend.ages, pend.name);
      if (pend.max) st.h.lobby.limit(wire(t.game), pend.max);
      st.meta = { vis: pend.vis, ages: pend.ages, name: pend.name, map: mapOk(pend.map) };
      if (P2P()) P2P().meta({ vis: pend.vis, ages: pend.ages, name: pend.name, max: pend.max });
    } catch (e) { report('meta', e && e.message); }
  }
  function rejoinNow(){
    const h = st.h, t = st.target, url = server(), rj = ss.get('d37join_rj');
    if (h && t && !url && P2P() && t.code) { P2P().leave(); p2pEnter(h, t); st.offAt = Date.now(); gameToast('Возвращаемся в комнату…'); return; }
    if (!h || !t || !url) return;
    try {
      if (rj && rj.key) h.lobby.rejoinKey(rj.key >>> 0);
      if (rj && rj.id) h.lobby.join(url, t.game, rj.id, ''); else if (t.id) h.lobby.join(url, t.game, t.id, ''); else h.lobby.joinCode(url, (rj && rj.code) || t.code, '');
      st.offAt = Date.now();
      gameToast('Возвращаемся в комнату…');
    } catch (e) { gameToast('Не получилось — попробуй позже'); }
  }
  function closed(){
    clearInterval(st.poll); st.poll = 0;
    // вышел сам («← На сайт», другой раздел) — из комнаты насовсем, «Вернуться в игру» не предлагаем; перезагрузка и обрыв сюда не попадают
    if (st.h && st.target) { try { st.h.lobby && st.h.lobby.leave(st.target.game); } catch (e) {} ss.set('d37join_rj', null); }
    try { root.D37JoinP2P && root.D37JoinP2P.leave(); } catch (e) {}
    st.waitAt = 0; waitBanner('');
    st.h = null; st.target = null; st.online = false; st.gameBox = null; st.last = null;
    if (st.cur) { st.cur = null; actChanged(true); partyTrack(); }
  }
  function onMode(d){
    if (!d || typeof d !== 'object') return;
    if (d.kind === 'presence') onPresence(d);
    else if (d.kind === 'talk') { if (root.D37GameChat) root.D37GameChat.on(d); }   // чат в игре
    // fix-first 22.12: итоги раундов, рекорды и достижения режимов движка (раньше терялись здесь) — js/features/mode-records.js
    else if (d.kind === 'putout') { if (P2P() && P2P().putOut) P2P().putOut(d.tag); }   // комната убрала этого из матча: закрыть линию и не пускать до следующего
    else if (d.kind === 'meta' && root.D37ModeRecords) root.D37ModeRecords.onMeta(d, gameToast);
  }
  function joinError(){ if (st.target) gameToast('Не получилось войти в комнату — играешь с ботами'); }

  // ═══ В игре: кнопка 👥 у ⏸ — комната, код, «Пригласить», хозяину — кто может войти и сколько людей ═══
  function mountGame(box){
    if (!ON() || !box) return;
    st.gameBox = box;
    const b = btn('jn-gbtn', '👥', () => roomSheet());
    b.title = 'Комната и приглашение'; b.setAttribute('aria-label', 'Комната и приглашение');
    b.hidden = true;
    box.appendChild(b);
  }
  function paintGame(){
    const box = st.gameBox; if (!box) return;
    const b = box.querySelector('.jn-gbtn'); if (b) b.hidden = !(st.online && st.cur && st.cur.session);
    const sh = box.querySelector('.jn-room'); if (sh && sh.fill) sh.fill();
  }
  // 31.12: на новогоднем дворе ботов нет — эти слова из сообщений о комнате убираем
  const plain = t => st.target && st.target.game === 'newyear' ? String(t).replace(/(…|\.) Пока ты с ботами$/, '$1').replace(/(?: — (?:пока )?|\. Пока )играешь с ботами/, '') : t;
  function gameToast(t){
    const box = st.gameBox; if (!box) return;
    root.D37Toast(box, plain(t), 3600);
  }
  // полоса «заходим в комнату» у друга. cause — уже не вышло: причина словами и «Ещё раз» там, где повтор может помочь; через 20 с уходит сама
  const WAIT = ['🔗 Заходим к другу… Пока ты с ботами', '🔗 Ждём ответа друга: у него, наверное, ещё собирается мир. Пока ты с ботами'];
  const AGAIN = { missing: 1, ice: 1, timeout: 1, relay: 1, nosig: 1, full: 1 };
  function waitBanner(text, cause){
    const box = st.gameBox; if (!box) return;
    clearTimeout(st.waitT);
    let d = box.querySelector('.jn-wait');
    if (!text) { if (d) d.remove(); return; }
    if (!d) { d = el('div', 'jn-drop jn-wait'); d.setAttribute('role', 'status'); d.append(el('span', '')); box.appendChild(d); }
    d.firstChild.textContent = plain(text);
    const b = d.querySelector('button'); if (b) b.remove();
    if (!cause) return;
    st.waitAt = 0;
    if (AGAIN[cause]) d.append(btn('jn-dropb', 'Ещё раз', () => rejoinNow()));
    st.waitT = setTimeout(() => d.remove(), 20000);
  }
  function dropBanner(on){
    const box = st.gameBox; if (!box) return;
    let d = box.querySelector('.jn-drop:not(.jn-wait)');
    if (!on) { if (d) d.remove(); return; }
    if (d) return;
    d = el('div', 'jn-drop');
    d.append(el('span', '', '📡 Связь с комнатой пропала'), btn('jn-dropb', 'Вернуться', () => rejoinNow()));
    box.appendChild(d);
  }
  // лист поверх игры или страницы (те же стили, что листы платформы)
  function sheet(host, title, build, cls){
    const page = host || doc.getElementById('hub-page') || doc.body;
    page.querySelector('.hub-sheet-bg.jn-bg')?.remove();
    const bg = el('div', 'hub-sheet-bg jn-bg'), box = el('div', 'hub-sheet' + (cls ? ' ' + cls : ''));
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', title);
    const close = () => { bg.remove(); doc.removeEventListener('keydown', esc, true); };
    const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };
    const x = btn('hub-sheet-x', '✕', close); x.setAttribute('aria-label', 'Закрыть');
    bg.addEventListener('click', e => { if (e.target === bg) close(); });
    doc.addEventListener('keydown', esc, true);
    box.append(x, el('h2', 'hub-sheet-h', title));
    build(box, close);
    bg.appendChild(box); page.appendChild(bg);
    return box;
  }
  function seg(name, opts, cur, on){
    const g = el('div', 'jn-seg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', name);
    for (const [v, t] of opts) {
      const b = btn(v === cur ? 'on' : '', t, () => { g.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); }); on(v); });
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(v === cur)); b.dataset.v = v;
      g.appendChild(b);
    }
    return g;
  }
  function roomSheet(){
    if (root.D37Entry && root.D37Entry.ON()) return root.D37Entry.room();   // общее меню перед игрой рисует и комнату
    const c = st.cur, t = st.target; if (!c || !t) return;
    const G = GAMES[c.game];
    sheet(st.gameBox, G.icon + ' Комната', (box) => {
      box.classList.add('jn-room');
      const info = el('p', 'hub-sheet-p jn-rinfo');
      const codeRow = el('div', 'jn-code');
      const code = el('b', 'jn-codev', c.session || '—');
      const cp = btn('hub-btn hub-btn3', '📋 Код', () => copy(st.cur && st.cur.session, 'Код скопирован'));
      codeRow.append(el('span', 'jn-codel', 'Код комнаты'), code, cp);
      box.append(info, codeRow);
      box.appendChild(btn('hub-btn', '📨 Пригласить', () => inviteSheet()));
      const hostBox = el('div', 'jn-hostbox');
      box.appendChild(hostBox);
      if (root.D37Room) root.D37Room.fill(box);
      box.appendChild(btn('hub-btn hub-btn3', '🚪 Выйти из комнаты', async () => {
        if (!(await root.D37Sure({ host: st.gameBox, title: 'Выйти из комнаты?', text: 'Матч пойдёт дальше без тебя, за тебя доиграет бот.', yes: 'Выйти', no: 'Остаться', bad: true }))) return;
        ss.set('d37join_rj', null); go('/hub/lobby/' + c.game);
      }));
      box.fill = () => {
        const cc = st.cur || c, s = st.last;
        info.textContent = 'Игроков: ' + cc.n + ' / ' + cc.max + ' · войти могут: ' + (VIS[cc.vis] || 'все').toLowerCase() + (who() === 'invite' ? ' · ты скрыт(а) — только по приглашению' : '');
        code.textContent = cc.session || '—';
        const host = s && s.host === s.me;
        if (host && !hostBox.childElementCount) {
          hostBox.append(el('b', 'jn-lbl', 'Ты хозяин комнаты'));
          hostBox.append(el('small', 'jn-muted', 'Кто может войти'), seg('Кто может войти', access().choices, cc.vis, v => setVis(v)));
          hostBox.append(el('small', 'jn-muted', 'Сколько игроков'), seg('Сколько игроков', access().seats.map(n => [String(n), String(n)]), String(cc.max), v => setMax(v)));
        }
        hostBox.hidden = !host;
      };
      box.fill();
    });
  }
  // ═══ Кто может войти — прямо во время игры (25.12) ═══ Меняет только хозяин; кто уже внутри, остаётся; список комнат обновляется сразу.
  // access() → { host, vis, max, seats: [числа], choices: [[значение, надпись, пояснение]] } или null (не в комнате)
  const amHost = () => !!(st.last && st.last.host && st.last.host === st.last.me);
  function access(){
    const c = st.cur; if (!c || !c.session) return null;
    return { host: amHost(), vis: c.vis, max: c.max, seats: sizes(GAMES[c.game].max).map(x => +x[0]).filter(n => n >= c.n), choices: visChoices(c.game).concat([['closed', '⛔ Закрыта', VIS_HINT.closed]]) };
  }
  function setVis(vis){
    const a = access(); if (!a || !a.host || !a.choices.some(x => x[0] === vis)) return false;
    hostMeta({ vis }); st.cur.vis = vis; actChanged(true); paintGame();
    gameToast('Войти могут: ' + VIS[vis].toLowerCase());
    return true;
  }
  function setMax(n){
    const a = access(); if (!a || !a.host || !a.seats.includes(+n)) return false;
    try { st.h.lobby.limit(wire(st.cur.game), +n); if (P2P()) P2P().meta({ max: +n }); } catch (e) { return false; }
    return true;
  }
  const wire = g => (LIST.find(x => x.id === g) || {}).game || g;   // имя игры в движке («Колесобой» там — arena): по другому имени он слово не примет
  function hostMeta(patch){
    const t = st.target; if (!t || !st.h) return;
    const m = Object.assign({ vis: (st.cur && st.cur.vis) || 'open', ages: 'all', name: '' }, st.meta || {}, patch);
    m.vis = visOk(t.game, m.vis);
    st.meta = m;
    try { st.h.lobby.meta(wire(t.game), m.vis === 'closed' ? 'code' : m.vis, t.game, mapOk(m.map) || '-', m.ages, m.name || defName()); if (P2P()) P2P().meta({ vis: m.vis, ages: m.ages, name: m.name || defName() }); } catch (e) {}
  }
  const defName = () => 'Комната ' + String(prof() && prof().nick || 'игрока').slice(0, 20);
  const nameFor = x => (x && x.srv ? 'Сервер ' + String(prof() && prof().nick || 'игрока').slice(0, 20) : defName());   // HUB_V2: «сервер»
  async function copy(text, ok){
    if (!text) return;
    try { await navigator.clipboard.writeText(text); toast(ok); } catch (e) { toast(text); }
  }
  function toast(t){
    if (st.gameBox && st.gameBox.isConnected) return gameToast(t);
    const page = doc.getElementById('hub-page') || doc.body;
    const x = el('div', 'hub-toast', t); page.appendChild(x); setTimeout(() => x.remove(), 3500);
  }
  // «Пригласить»: ссылка (скопировать / поделиться), другу в личку, в открытый чат — своим путём сообщений сайта (человек сам жмёт «Отправить»)
  function inviteLink(){ const c = st.cur; return c && c.session ? abs('/hub/play/' + c.game + '/' + c.session) : ''; }
  function inviteText(){ const c = st.cur; return c ? '🎮 Заходи ко мне в «' + GAMES[c.game].title + '»! ' + inviteLink() : ''; }
  function inviteSheet(){
    const link = inviteLink(); if (!link) return;
    sheet(st.gameBox, '📨 Пригласить', box => {
      box.appendChild(el('p', 'hub-sheet-p', 'По ссылке игра откроется сразу в твоей комнате. Код можно назвать голосом.'));
      const l = el('div', 'jn-link', link); box.appendChild(l);
      const row1 = el('div', 'jn-acts');
      row1.appendChild(btn('hub-btn', '📋 Скопировать ссылку', () => copy(link, 'Ссылка скопирована — отправь другу')));
      if (navigator.share) row1.appendChild(btn('hub-btn hub-btn3', '📤 Поделиться', async () => { try { await navigator.share({ title: 'Играем вместе', text: inviteText(), url: link }); } catch (e) {} }));
      box.appendChild(row1);
      const row2 = el('div', 'jn-acts');
      if (me() && P() && P().friends) row2.appendChild(btn('hub-btn hub-btn3', '✉️ Другу в личку', () => friendPick()));
      if (composer()) row2.appendChild(btn('hub-btn hub-btn3', '💬 В открытый чат', () => { putDraft(composer(), inviteText()); toast('Приглашение в поле сообщения — нажми «Отправить»'); }));
      if (row2.childElementCount) box.appendChild(row2);
    });
  }
  // поле сообщения ленты (msgview: личка в телефоне или канал чата), видимое на странице
  function composer(){
    const list = [...doc.querySelectorAll('textarea.mv-in')].filter(t => t.offsetParent !== null && !t.disabled);
    return list[list.length - 1] || null;
  }
  function putDraft(t, text){
    if (!t) return;
    t.value = (t.value ? t.value.trimEnd() + ' ' : '') + text;
    t.dispatchEvent(new Event('input', { bubbles: true }));
    try { t.focus({ preventScroll: true }); } catch (e) {}
  }
  async function friendPick(){
    const p = P(); if (!p) return;
    const f = await p.friends(false).catch(() => null);
    const ids = (f && f.list || []).slice(0, 60);
    sheet(st.gameBox, '✉️ Кому?', (box, close) => {
      if (!ids.length) { box.appendChild(el('p', 'hub-sheet-p', 'Друзей пока нет — скопируй ссылку и отправь как удобно.')); return; }
      const lst = el('div', 'jn-list');
      for (const id of ids) {
        const pr = p.prof(id) || {};
        const r = btn('jn-row jn-rowb', '', async () => {
          close();
          const text = inviteText();
          try { if (p.open) p.open('msgs/' + id); } catch (e) {}
          for (let i = 0; i < 30; i++) { await new Promise(res => setTimeout(res, 100)); const t = composer(); if (t) { putDraft(t, text); toast('Приглашение в поле сообщения — нажми «Отправить»'); return; } }
          copy(inviteLink(), 'Ссылка скопирована — вставь её в сообщение');
        });
        r.append(el('span', 'jn-ic', '👤'), el('b', 'jn-name', String(pr.nick || 'друг').slice(0, 24)));
        lst.appendChild(r);
      }
      box.appendChild(lst);
    });
  }

  // ═══ Список комнат: в меню /hub (коротко) и /hub/lobby[/игра] (целиком) ═══
  // o: { game, full, map (только комнаты этой карты — арена), codeOnly (черновик / по ссылке: только по коду), before() — перед переходом в комнату,
  //      slim (HUB_V2, меню /hub: одна строка «Быстрая игра + код», список комнат — на страницах игр и в «Комнаты →»),
  //      srv (HUB_V2, страница игры: слова владельца — «сервер», «Создать сервер») }
  const mapOk = m => (typeof m === 'string' && /^[a-z0-9_-]{1,16}$/.test(m)) ? m : '';
  function lobby(host, o){
    o = o || {};
    const sec = el('section', 'jn' + (o.full ? ' jn-full' : '') + (o.slim ? ' jn-slim' : ''));
    sec.setAttribute('aria-label', 'Комнаты');
    sec.hidden = true;   // покажем, когда узнаем, что мост движка есть
    host.appendChild(sec);
    bridge().then(ok => { if (!ok || !sec.isConnected) { sec.remove(); return; } sec.hidden = false; build(sec, o); });
    return sec;
  }
  function build(sec, o){
    const f = { game: gameOk(o.game) ? o.game : '', room: false, friends: false };
    const srv = !!(o.srv || o.slim);   // HUB_V2: одно слово везде — «сервер»
    const x = { map: mapOk(o.map), codeOnly: !!o.codeOnly, before: typeof o.before === 'function' ? o.before : null, srv };
    const pre = () => { try { x.before && x.before(); } catch (e) {} };
    const head = el('div', 'jn-head');
    head.append(el('h2', 'jn-h', o.full ? (srv ? '🟢 Открытые серверы' : '🟢 Открытые комнаты') : o.slim ? '👥 С людьми' : '👥 Играть с людьми'));
    const reg = el('span', 'jn-reg', '');
    head.appendChild(reg);
    let allLink = null;
    if (!o.full) { const a = allLink = el('a', 'jn-all', srv ? 'Все серверы →' : 'Все комнаты →'); a.href = '/hub/lobby' + (f.game ? '/' + f.game : ''); head.appendChild(a); }
    sec.appendChild(head);
    const back = el('div', 'jn-back'); back.hidden = true; sec.appendChild(back);
    const acts = el('div', 'jn-acts');
    // игра не выбрана — «Быстрая игра» ведёт туда, где сейчас больше людей и есть место (никого нет — «Клеточки»)
    const busiest = () => { const n = {}; for (const r of rows || []) if (!r.full && gameOk(r.game) && r.game !== 'umode') n[r.game] = (n[r.game] || 0) + (+r.players || 0); return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || FIRST(); };
    const qb = btn('hub-btn jn-quick', '⚡ Быстрая игра', () => { pre(); quickPlay(f.game || busiest(), qb, x); });
    const cb = btn('hub-btn hub-btn3 jn-create', srv ? '＋ Создать сервер' : '＋ Создать комнату', () => createSheet(f.game || FIRST(), x));
    if (x.codeOnly) qb.hidden = true;   // черновик / по ссылке: в общие комнаты не попадает
    const form = el('form', 'jn-codef');
    const inp = el('input', 'jn-codei'); inp.type = 'text'; inp.maxLength = 6; inp.placeholder = srv ? 'Код сервера' : 'Код комнаты'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('aria-label', srv ? 'Код сервера из 6 знаков' : 'Код комнаты из 6 знаков'); inp.setAttribute('autocapitalize', 'characters');
    const ib = el('button', 'hub-btn hub-btn3', 'Войти'); ib.type = 'submit';
    form.append(inp, ib);
    inp.addEventListener('input', () => { const v = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (v !== inp.value) inp.value = v; });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const v = inp.value.trim().toUpperCase();
      if (!CODE_RE.test(v)) { toast('Код — 6 знаков: буквы и цифры (без O, I, L, 0, 1)'); inp.focus(); return; }
      if (!avail()) { toast('Сервер игр недоступен — попробуй позже'); return; }
      // игра не выбрана: чья это комната, знают список, друзья и её хозяин. Раньше код вёл в первую игру списка — и друг оставался там один с ботами
      let g = f.game || ((rows || []).find(r => r.code === v) || {}).game || (fr.get(v) || {}).g || '';
      if (!g && P2P()) {
        ib.disabled = true; toast('Ищем сервер ' + v + '…');
        g = ((await P2P().gameOf(v)) || {}).game || '';
        ib.disabled = false;
        if (!sec.isConnected) return;
        if (!g) { toast('Сервер ' + v + ' не отвечает: проверь код или попроси друга открыть игру'); return; }
      }
      pre(); go('/hub/play/' + (g || FIRST()) + '/' + v);
    });
    const so = el('a', 'hub-btn hub-btn3 jn-solo', '🤖 Один, с ботами');   // страница «Серверы» одной игры: одному можно и без связи с сайтом
    acts.append(qb, cb, so, form);
    sec.appendChild(acts);
    if (o.slim) inp.placeholder = 'Код';
    if (o.slim) qb.title = 'Сразу на сервер, где есть люди и место. Никого нет — создастся твой сервер, поиграют боты';
    // T-175: прямое соединение без сервера-посредника — только с друзьями (правило адреса), говорим честно
    const relayNote = el('div', 'jn-note'); relayNote.hidden = true; sec.appendChild(relayNote);
    const filt = el('div', 'jn-filt');
    const gsel = el('select', 'jn-gsel'); gsel.setAttribute('aria-label', 'Игра');
    gsel.appendChild(new Option('Все игры', ''));
    for (const [id, G] of Object.entries(GAMES)) gsel.appendChild(new Option(G.icon + ' ' + G.title, id));
    gsel.value = f.game;
    gsel.addEventListener('change', () => { f.game = gsel.value; dress(); refresh(); });
    const chip = (text, key) => {
      const b = btn('jn-chip', text, () => { f[key] = !f[key]; b.classList.toggle('on', f[key]); b.setAttribute('aria-pressed', String(f[key])); paint(); });
      b.setAttribute('aria-pressed', 'false'); b.dataset.f = key; return b;
    };
    const rf = btn('jn-chip jn-rf', '↻', () => refresh()); rf.title = 'Обновить'; rf.setAttribute('aria-label', 'Обновить список');
    filt.append(gsel, chip('Есть место', 'room'), chip('👥 Друзья внутри', 'friends'), rf);
    sec.appendChild(filt);
    // игра, куда только по приглашению (ROOMS_OPEN): нет ни быстрой игры, ни отбора, а вместо пустого списка сказано, что делать
    const invOnly = () => !!f.game && !openOk(f.game);
    const dress = () => { so.hidden = !o.full || !f.game; so.href = '/hub/play/' + f.game + '/v-solo'; qb.hidden = x.codeOnly || invOnly(); filt.hidden = invOnly() && !o.full; };
    dress();
    const box = el('div', 'jn-list'); box.setAttribute('aria-live', 'polite');
    sec.appendChild(box);
    if (o.full) sec.appendChild(partyBox());
    let rows = null, fr = new Map(), busy = false, timer = 0, asked = false;
    const state = (t, cls) => { box.textContent = ''; box.appendChild(el('div', 'jn-empty' + (cls ? ' ' + cls : ''), t)); };
    state(srv ? 'Ищем серверы…' : 'Ищем комнаты…');
    async function refresh(){
      if (!sec.isConnected) { clearInterval(timer); return; }
      if (busy) return; busy = true;
      try {
        if (!avail()) { rows = null; offline(true); state('Сервер игр недоступен — попробуй позже.', 'jn-off'); return; }
        const p2p = P2P();
        relayNote.hidden = !p2p || p2p.relayOk() || !asked; if (!asked) { asked = true; setTimeout(refresh, 4000); }   // 24.12 (живой сайт): первый вопрос только запускает запрос за посредником (rt.js ice), 10 с гость читал «нужен сервер-посредник», хотя тот работает
        relayNote.textContent = p2p ? '🕶 ' + p2p.RELAY_NOTE + ' (взаимные друзья 18+, у которых не скрыт адрес).' : '';
        const [l, friends] = await Promise.all([list(f.game), friendsIn()]);
        if (!sec.isConnected) return;
        fr = friends;
        if (!l) { rows = null; offline(true); state(p2p ? 'Нет связи с сайтом — комнаты не видны. Попробуй позже.' : 'Сервер игр недоступен — попробуй позже.', 'jn-off'); return; }
        offline(false);
        rows = l;
        l.forEach(r => { if (r.code) st.idByCode.set(r.code, r.id); });
        const rg = [...new Set(l.map(r => r.region).filter(Boolean))];
        reg.textContent = rg.length ? '📍 ' + rg.slice(0, 2).join(', ') : '';
        paint();
        backOffer(back, l);
      } finally { busy = false; }
    }
    function offline(on){ qb.disabled = on; cb.disabled = on; ib.disabled = on; sec.classList.toggle('jn-isoff', on); }
    function paint(){
      if (!rows) return;
      // комнаты друзей, которых нет в общем списке (только для друзей / открытые, но ещё не попали) — с замком
      const all = rows.slice();
      for (const [code, x] of fr) if (!all.some(r => r.code === code) && (!f.game || x.g === f.game) && !(x.v === 'o' && !openOk(x.g))) all.push({ game: x.g, id: '', code, vis: x.v === 'o' ? 'open' : 'friends', players: x.n, max: x.m, mode: '', map: '', name: 'Комната ' + x.nicks[0], region: '', full: x.n >= x.m, friendsOnly: x.v !== 'o' });
      let show = all.filter(r => (!f.room || !r.full) && (!f.friends || fr.has(r.code)) && (!x.map || !r.map || r.map === '-' || r.map === x.map));
      if (x.codeOnly) show = [];   // черновик / по ссылке: списка нет, только код
      show.sort((a, b) => (fr.has(b.code) ? 1 : 0) - (fr.has(a.code) ? 1 : 0) || b.players - a.players);
      const limit = o.full ? 100 : 5;
      if (o.slim && allLink) allLink.textContent = show.length ? 'Серверы: ' + show.length + ' →' : 'Все серверы →';
      box.textContent = '';
      if (!show.length) {
        state(x.codeOnly ? 'Арена ещё не выложена — комнаты только по коду: создай комнату и дай другу код.' : invOnly() ? 'Позови друга ссылкой или кодом: «' + (srv ? 'Создать сервер' : 'Создать комнату') + '», а в игре — кнопка 👥 и «Пригласить». Есть код от друга — впиши его выше.' : all.length ? 'Под фильтр ничего не подошло — сними галочки.' : srv ? 'Серверов пока нет. Нажми «Играть с людьми» или «Создать сервер» — твой сервер сразу появится в этом списке, а боты поиграют с тобой, пока не придут люди.' : 'Пока никто не играет. Нажми «Быстрая игра» — комната создастся сама, а боты поиграют с тобой, пока не придут люди.');
        return;
      }
      for (const r of show.slice(0, limit)) box.appendChild(rowEl(r, fr.get(r.code), pre));
      if (!o.full && show.length > limit) { const a = el('a', 'jn-more', 'Ещё ' + (show.length - limit) + ' →'); a.href = '/hub/lobby' + (f.game ? '/' + f.game : ''); box.appendChild(a); }
    }
    refresh();
    timer = setInterval(() => { if (!sec.isConnected) { clearInterval(timer); return; } if (!doc.hidden) refresh(); }, 10000);
    sec._refresh = refresh;
  }
  function rowEl(r, friend, pre){
    const G = GAMES[r.game];
    const d = el('div', 'jn-row' + (r.full ? ' jn-fullrow' : ''));
    d.dataset.code = r.code; d.dataset.id = r.id;
    d.appendChild(el('span', 'jn-ic', G.icon));
    const m = el('span', 'jn-main');
    const nm = el('b', 'jn-name', (r.vis !== 'open' || r.friendsOnly ? '🔒 ' : '') + (r.name || 'Комната'));
    const sub = el('small', 'jn-sub', [G.title, r.wait ? 'собираются' : '', r.mode && r.mode !== r.game ? r.mode : '', r.map && r.map !== '-' ? 'карта ' + r.map : '', r.ages === 'kids' ? 'до 18' : r.ages === 'adults' ? '18+' : '', r.region ? '📍 ' + r.region : ''].filter(Boolean).join(' · '));
    m.append(nm, sub);
    if (friend) m.appendChild(el('small', 'jn-fr', '👥 ' + friend.nicks.slice(0, 2).join(', ') + (friend.nicks.length > 2 ? ' и ещё ' + (friend.nicks.length - 2) : '') + ' внутри'));
    d.appendChild(m);
    d.appendChild(el('span', 'jn-n', r.players + ' / ' + r.max));
    const b = btn('hub-btn jn-go', r.full ? 'Полная' : 'Войти', () => { if (pre) pre(); go(r.wait ? '/hub/party/' + r.party : '/hub/play/' + r.game + '/' + (r.id ? 's-' + r.id : r.code)); });
    b.disabled = r.full;
    if (!r.id && !r.code && !r.wait) b.disabled = true;
    d.appendChild(b);
    return d;
  }
  // друзья в комнатах (из их занятия: «d:» — только то, что они разрешили) → код комнаты → { g, v, n, m, nicks }
  async function friendsIn(){
    const out = new Map(), p = P();
    if (!me() || !p || !p.friends || !p.friendStatus) return out;
    try {
      const f = await p.friends(false); const ids = (f && f.list || []).slice(0, 200);
      if (!ids.length) return out;
      const sts = await p.friendStatus(ids);
      for (const [id, s] of sts) {
        const d = s && s.a && s.a.d; if (!d || !gameOk(d.g) || !CODE_RE.test(d.c)) continue;
        const nick = String((p.prof(id) || {}).nick || 'друг').slice(0, 24);
        const x = out.get(d.c) || { g: d.g, v: d.v, n: d.n, m: d.m, nicks: [] };
        x.nicks.push(nick); out.set(d.c, x);
      }
    } catch (e) {}
    return out;
  }
  async function quickPlay(game, b, x){
    if (!avail()) { toast('Сервер игр недоступен — попробуй позже'); return; }
    if (!openOk(game)) { createSheet(game, x); return; }   // только по приглашению: чужих серверов в списке нет, а свой никто не увидит — сразу спрашиваем, кого пускать
    if (b) b.disabled = true;
    const q = await quick(game);
    if (b) b.disabled = false;
    if (!q) { toast(P2P() ? 'Нет связи с сайтом — попробуй позже' : 'Сервер игр недоступен — попробуй позже'); return; }
    if (q.party) { go('/hub/party/' + q.party); return; }   // люди ещё собираются — к ним
    if (q.code) {   // T-175: без сервера — в комнату по коду; новой комнаты хозяин — я
      if (q.fresh) { createSheet(game, Object.assign({}, x, { alone: true })); return; }   // никого нет — комната будет своя: сначала сказано, кто в неё войдёт, и дан выбор (25.12)
      go('/hub/play/' + game + '/' + q.code); return;
    }
    go('/hub/play/' + game + '/s-' + q.id);
  }
  const newId = () => { const A = 'abcdefghijkmnpqrstuvwxyz23456789', b = new Uint8Array(8); try { crypto.getRandomValues(b); } catch (e) { for (let i = 0; i < 8; i++) b[i] = Math.random() * 256 | 0; } return Array.from(b, x => A[x % A.length]).join(''); };
  const sizes = max => [...new Set([4, 8, 12, 16].filter(n => n < max).concat(max))].map(n => [String(n), String(n)]);   // сколько человек: не больше, чем пускает игра
  // кто может войти — словами, под самим выбором
  const VIS_HINT = {
    open: '🌍 Войти сможет любой игрок сайта, и незнакомый тоже: комната видна в общем списке.',
    friends: '👥 Войдут только твои друзья. Другого комната не пустит, даже если у него есть код.',
    code: '🔒 В списках её нет: войдут только те, кому ты дашь код или ссылку.',
    closed: '⛔ Новых игроков она не пускает. Кто уже внутри, играет дальше и после обрыва вернётся.' };
  // выбор «кто может войти» для этой игры: [[значение, надпись, что это значит]] — первое стоит само
  // «друзья» — настоящее правило: комната сама не пускает чужого, даже с кодом. Без входа на сайт друзей нет — и выбора такого нет
  const visChoices = (game, codeOnly) => (codeOnly ? [['code', '🔒 По коду']] : !openOk(game) ? INVITE : [['open', '🌍 Все'], ['friends', '👥 Друзья'], ['code', '🔒 По коду']]).filter(x => x[0] !== 'friends' || me()).map(([v, t]) => [v, t, VIS_HINT[v]]);
  // своя комната без всяких окон: лист ниже и общее меню перед игрой зовут одно и то же. o: { vis, max, ages: 'all' | 'kids', name, map, srv }.
  // Открывает игру в этой вкладке (хозяин — я); возвращает адрес комнаты, '' — не вышло (игры нет или нет связи)
  // o.map — номер карты из списка игры (picks), o.opts — настройки из него же: { bots: 4 }; их принимает сам движок и лишнего не возьмёт
  const optsOk = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^\w{1,24}$/.test(k) && Number.isFinite(+v)).slice(0, 16).map(([k, v]) => [k, +v]));
  function createRoom(game, o){
    if (!gameOk(game) || !avail()) return '';
    o = o || {};
    // название — свободный текст (24 знака) через тот же фильтр слов, что и сообщения чата (D37Phone.clean)
    const name = clean(String(o.name || '').replace(/[\u0000-\u001f\u007f;]/g, ' ').trim() || nameFor(o)).slice(0, 24), top = GAMES[game].max;
    const room = { vis: visOk(game, VIS[o.vis] ? o.vis : visChoices(game)[0][0]), max: Math.max(2, Math.min(top, Math.floor(+o.max) || Math.min(8, top))), ages: o.ages === 'kids' ? 'kids' : 'all', name, map: mapOk(String(o.map == null ? '' : o.map)), opts: optsOk(o.opts), t: Date.now() };
    // T-175: без сервера игр — комната с кодом в этой вкладке
    const key = P2P() ? { code: P2P().newCode() } : { id: newId() }, to = '/hub/play/' + game + '/' + (key.code || 's-' + key.id);
    ss.set('d37join_host', Object.assign(key, room));
    go(to);
    return to;
  }
  function createSheet(game, x){
    if (!avail()) { toast('Сервер игр недоступен — попробуй позже'); return; }
    const G = GAMES[game];
    x = x || {};
    const o = { vis: x.codeOnly ? 'code' : visOk(game, 'open'), max: Math.min(8, G.max), ages: 'all' };
    sheet(null, x.srv ? '＋ Новый сервер' : '＋ Новая комната', (box, close) => {
      box.appendChild(el('p', 'hub-sheet-p jn-muted', G.icon + ' ' + G.title + ' · пока людей мало, с тобой играют боты'));
      if (x.alone) box.appendChild(el('p', 'hub-sheet-p jn-alone', 'Свободных открытых комнат сейчас нет — создай свою. Выбери, кто сможет войти.'));
      const nl = el('label', 'jn-field'); nl.appendChild(el('small', 'jn-muted', 'Название'));
      const name = el('input', 'jn-name-in'); name.type = 'text'; name.maxLength = 24; name.placeholder = nameFor(x); name.autocomplete = 'off';
      nl.appendChild(name); box.appendChild(nl);
      const hint = el('small', 'jn-muted jn-vis-hint', VIS_HINT[o.vis]); hint.setAttribute('aria-live', 'polite');
      box.append(el('small', 'jn-muted', 'Кто может войти'), seg('Кто может войти', visChoices(game, x.codeOnly), o.vis, v => { o.vis = v; hint.textContent = VIS_HINT[v] || ''; }), hint);
      box.append(el('small', 'jn-muted', 'Сколько игроков'), seg('Сколько игроков', sizes(G.max), String(o.max), v => { o.max = +v; }));
      box.append(el('small', 'jn-muted', 'Возраст'), seg('Возраст', [['all', 'Для всех'], ['kids', 'Только до 18']], o.ages, v => { o.ages = v; }));
      const go1 = btn('hub-btn jn-mk', '▶ Создать и играть', () => {
        close();
        if (x.before) { try { x.before(); } catch (e) {} }
        createRoom(game, { vis: o.vis, max: o.max, ages: o.ages, name: name.value, srv: x.srv, map: x.map });
      });
      box.appendChild(go1);
    });
  }
  // «Вернуться в игру»: была комната в этой вкладке (обрыв, перезагрузка) и она ещё есть
  function backOffer(back, rows){
    const rj = ss.get('d37join_rj');
    back.textContent = ''; back.hidden = true;
    if (!rj || !gameOk(rj.g) || Date.now() - (+rj.t || 0) > 15 * 60000 || st.target) return;
    const alive = rows.some(r => (rj.id && r.id === rj.id) || (rj.code && r.code === rj.code)) || Date.now() - rj.t < 3 * 60000;
    if (!alive) return;
    back.hidden = false;
    back.append(el('span', '', '🔁 Ты играл(а) в комнате ' + (rj.code || '') + ' — место ещё держится'));
    back.appendChild(btn('hub-btn jn-backb', 'Вернуться в игру', () => go('/hub/play/' + rj.g + '/' + (rj.id ? 's-' + rj.id : rj.code))));
    const x = btn('jn-chip', '✕', () => { ss.set('d37join_rj', null); back.hidden = true; }); x.setAttribute('aria-label', 'Не возвращаться');
    back.appendChild(x);
  }

  // ═══ Группа «Идём вместе» (presence-канал party-<id>, без базы) ═══
  // Ведущий — тот, кто собрал группу (lead). Он вошёл в комнату — у остальных с «Идём вместе» игра открывается в той же комнате.
  // Отметку шлём не чаще раза в 7 с (предел Supabase: 5 presence за 30 с).
  const PARTY_RE = /^[a-z0-9]{8}$/;
  const pkey = (() => { let k = ''; try { k = sessionStorage.getItem('d37join_pk') || ''; if (!k) { k = newId(); sessionStorage.setItem('d37join_pk', k); } } catch (e) { k = newId(); } return k; })();
  function partyChannel(id){
    if (root.__d37PartyChannel) return root.__d37PartyChannel(id, pkey);   // тест: свой канал
    if (typeof sbClient === 'undefined' || !sbClient) return null;
    return sbClient.channel('party-' + id, { config: { presence: { key: pkey } } });
  }
  function partyJoin(id, lead){
    if (!ON() || !PARTY_RE.test(id)) return false;
    if (st.party && st.party.id === id) return true;
    partyLeave();
    const ch = partyChannel(id); if (!ch) { toast('Группы работают, когда сайт на связи'); return false; }
    const kept = ss.get('d37join_party'), again = kept && kept.id === id ? kept : {};   // страница перезагрузилась — выбранное не теряется
    const P0 = { id, key: pkey, lead: !!lead, ch, follow: true, members: [], lastS: '', trackAt: 0, trackT: 0, me: meOk(again.me), plan: planOk(again.plan), said: new Map(), no: new Map(), known: new Set(), at: Date.now() };
    st.party = P0;
    partyKeep();
    ch.on('presence', { event: 'sync' }, () => partySync());
    ch.on('broadcast', { event: 'p' }, m => { if (st.party === P0) partyHear(P0, m && (m.payload || m)); });
    ch.subscribe(status => { if (status === 'SUBSCRIBED') { P0.ok = true; partyTrack(true); partySay({ t: 'ask' }); partyMe(); } });
    partyPaint();
    return true;
  }
  // собрать свою группу: возвращает её номер ('' — сайт не на связи); звать по ссылке /hub/party/<номер>
  function partyNew(){ const id = newId(); return partyJoin(id, true) ? id : ''; }
  function partyLeave(){
    const p = st.party; if (!p) return;
    st.party = null; ss.set('d37join_party', null);
    clearTimeout(p.trackT); clearTimeout(p.meT); clearTimeout(p.planT);
    if (P2P() && P2P().wait) P2P().wait(null);
    try { p.ch.untrack && p.ch.untrack(); } catch (e) {}
    try { if (typeof sbClient !== 'undefined' && sbClient && sbClient.removeChannel && !root.__d37PartyChannel) sbClient.removeChannel(p.ch); else p.ch.unsubscribe && p.ch.unsubscribe(); } catch (e) {}
    partyPaint();
  }
  function partyMeta(){
    const p = st.party, c = st.cur;
    return { k: pkey, nick: String(prof() && prof().nick || 'Гость').slice(0, 24), lead: !!(p && p.lead), s: c && c.session ? c.game + '.' + c.session : '', me: p && p.me, plan: p && p.lead ? p.plan : null };
  }
  // ── Комната ожидания: «готов», команда, герой; план ведущего (игра, карта, название, кто войдёт, мест, настройки) ──
  // Сразу — письмом в канал группы; отметка присутствия несёт то же для тех, кто письмо пропустил. Новее то, где at больше
  const meOk = m => { m = m && typeof m === 'object' ? m : {}; const t = m.team == null || m.team === '' ? null : Math.floor(+m.team); return { ready: m.ready === true, team: t >= 0 && t < 16 ? t : null, look: /^\w{1,24}$/.test(String(m.look || '')) ? String(m.look) : '', at: num(m.at, 9e15) }; };
  const planOk = m => m && typeof m === 'object' && gameOk(String(m.game || '')) ? { game: String(m.game), map: mapOk(String(m.map == null ? '' : m.map)), name: clean(String(m.name || '')).slice(0, 24), vis: VIS[m.vis] ? visOk(String(m.game), String(m.vis)) : visOk(String(m.game), 'open'),
    max: Math.max(2, Math.min(GAMES[m.game].max, num(m.max, 64) || 8)), ages: m.ages === 'kids' ? 'kids' : 'all', opts: optsOk(m.opts), at: num(m.at, 9e15) } : null;
  const partyHooks = new Set();
  // fn зовётся при каждой перемене (state.party: key, lead, members[{ k, nick, lead, ready, team, look, g, c }], plan, refused); возвращает «отписаться»
  function partyOn(fn){ partyHooks.add(fn); return () => partyHooks.delete(fn); }
  function partyKeep(){ const p = st.party; if (p) ss.set('d37join_party', { id: p.id, lead: p.lead, me: p.me, plan: p.plan }); }
  function partySay(m){ const p = st.party; if (!p || !p.ok || !p.ch.send) return; try { const r = p.ch.send({ type: 'broadcast', event: 'p', payload: Object.assign({ k: pkey }, m) }); r && r.catch && r.catch(() => {}); } catch (e) {} }
  function partyMe(){ const p = st.party; if (!p) return; clearTimeout(p.meT); p.meT = setTimeout(() => partySay({ t: 'me', me: p.me, info: p.lead || !P2P() || !P2P().pubInfo ? null : P2P().pubInfo() }), 150); }
  // о себе — { ready, team, look }; план — только ведущий: { plan: { game, map, name, vis, max, ages, opts } } (можно часть)
  function partySet(o){
    const p = st.party; if (!p || !o) return false;
    const at = Math.max(Date.now(), p.me.at + 1);
    if ('ready' in o || 'team' in o || 'look' in o) { p.me = meOk(Object.assign({}, p.me, 'ready' in o ? { ready: !!o.ready } : {}, 'team' in o ? { team: o.team } : {}, 'look' in o ? { look: o.look } : {}, { at })); partyMe(); }
    if (o.plan) {
      const next = p.lead ? planOk(Object.assign({}, p.plan || {}, o.plan, { at: Math.max(Date.now(), (p.plan ? p.plan.at : 0) + 1) })) : null; if (!next) return false;
      planTake(p, next); clearTimeout(p.planT); p.planT = setTimeout(() => partySay({ t: 'plan', plan: p.plan }), 150);
    }
    partyKeep(); partyTrack(); partySync();
    return true;
  }
  // другая игра или карта — «готов» нажимают заново
  function planTake(p, next){
    if (!next || p.plan && p.plan.at >= next.at) return false;
    const other = p.plan && (p.plan.game !== next.game || p.plan.map !== next.map); p.plan = next;
    if (other) { p.me = Object.assign({}, p.me, { ready: false, at: Math.max(Date.now(), p.me.at + 1) }, p.me.team != null || p.me.look ? { team: null, look: '' } : {}); partyMe(); }
    return true;
  }
  async function partyHear(p, m){
    if (!m || typeof m !== 'object' || typeof m.k !== 'string' || m.k === pkey) return;
    const k = m.k.slice(0, 16), L = p.members.find(x => x.lead);
    if (m.t === 'ask') { setTimeout(() => { if (st.party !== p) return; partyMe(); if (p.lead && p.plan) partySay({ t: 'plan', plan: p.plan }); }, Math.random() * 400); return; }
    if (m.t === 'plan' && !p.lead && (!L || L.k === k)) { if (planTake(p, planOk(m.plan))) { partyKeep(); partySync(); } return; }
    if (m.t === 'no' && m.to === pkey && !p.lead && (!L || L.k === k)) { partyOut(p, String(m.why || '')); return; }
    if (m.t !== 'me') return;
    const me = meOk(m.me), old = p.said.get(k);
    if (!old || me.at >= old.at) p.said.set(k, me);
    if (p.lead && P2P() && P2P().judge) {   // те же правила, что у комнаты: чёрный список, «друзья», «закрыта», места
      const inside = p.members.filter(x => x.k !== k).length;
      const why = await P2P().judge(m.info, p.plan ? p.plan.vis : 'code', p.known.has(k)) || (!p.known.has(k) && p.plan && inside >= p.plan.max ? 'full' : '');
      if (st.party !== p) return;
      if (why) { p.no.set(k, why); partySay({ t: 'no', to: k, why }); } else { p.no.delete(k); p.known.add(k); }
    }
    partySync();
  }
  function partyOut(p, why){
    const text = (P2P() && P2P().CAUSE_TEXT || {})[why] || 'Группа не принимает новых людей';
    partyLeave(); toast(text);
    for (const f of [...partyHooks]) { try { f(null, why); } catch (e) {} }
  }
  function partyTrack(now){
    const p = st.party; if (!p || !p.ok) return;
    clearTimeout(p.trackT);
    const wait = now ? 0 : Math.max(0, 7000 - (Date.now() - p.trackAt));
    p.trackT = setTimeout(() => { if (st.party !== p) return; p.trackAt = Date.now(); try { const r = p.ch.track(partyMeta()); r && r.catch && r.catch(() => {}); } catch (e) {} }, wait);
  }
  function partySync(){
    const p = st.party; if (!p) return;
    let s = {}; try { s = p.ch.presenceState() || {}; } catch (e) {}
    const mem = [];
    for (const [key, metas] of Object.entries(s)) {
      const m = (metas || [])[metas.length - 1]; if (!m) continue;
      const k = String(key).slice(0, 16), a = meOk(m.me), b = k === pkey ? p.me : p.said.get(k), x = b && b.at >= a.at ? b : a;
      if (m.lead && !p.lead && planTake(p, planOk(m.plan))) partyKeep();
      if (p.no.has(k)) continue;   // ведущий его не пустил
      const sp = String(m.s || '').split('.');
      mem.push({ k, ready: x.ready, team: x.team, look: x.look, nick: clean(m.nick || 'игрок').slice(0, 24), lead: !!m.lead, g: gameOk(sp[0]) ? sp[0] : '', c: CODE_RE.test(sp[1] || '') ? sp[1] : '' });
    }
    p.members = mem;
    partyWait(p);
    partyPaint();
    // за ведущим: он в комнате, я — нет (или в другой)
    const L = mem.find(m => m.lead && m.k !== pkey);
    if (!L || !L.c || !p.follow || p.lead) return;
    const sig = L.g + '.' + L.c;
    if (sig === p.lastS) return;
    p.lastS = sig;
    if (st.cur && st.cur.session === L.c) return;
    toast('👥 Идём за ведущим в комнату ' + L.c);
    go('/hub/play/' + L.g + '/' + L.c);
  }
  // собирающуюся группу «для всех» видно в списке комнат, пока ведущий не вошёл в игру
  function partyWait(p){
    if (!p.lead || !P2P() || !P2P().wait) return;
    const o = p.plan, row = o && o.vis === 'open' && !(st.cur && st.cur.session) && p.members.length ? { party: p.id, game: o.game, map: o.map, name: o.name || defName(), n: p.members.length, max: o.max, ages: o.ages } : null;
    const sig = JSON.stringify(row); if (sig === p.waitSig) return; p.waitSig = sig;
    P2P().wait(row);
  }
  function partyBox(){
    const b = el('div', 'jn-party');
    b.dataset.party = '1';
    setTimeout(partyPaint, 0);
    return b;
  }
  function partyPaint(){
    for (const f of [...partyHooks]) { try { f(st.party, ''); } catch (e) { report('party', e && e.message); } }
    for (const b of doc.querySelectorAll('[data-party]')) {
      b.textContent = '';
      const p = st.party;
      b.appendChild(el('b', 'jn-lbl', '👥 Группа'));
      if (!p) {
        b.appendChild(el('small', 'jn-muted', 'Соберитесь вместе: ведущий заходит в комнату — остальные попадают туда же, в любой игре.'));
        b.appendChild(btn('hub-btn hub-btn3 jn-pmk', 'Собрать группу', () => { const id = partyNew(); if (id) go('/hub/party/' + id); }));
        continue;
      }
      const lst = el('div', 'jn-pmem');
      for (const m of p.members) lst.appendChild(el('span', 'jn-pm' + (m.lead ? ' lead' : ''), (m.lead ? '⭐ ' : '') + m.nick + (m.c ? ' · в комнате' : '')));
      if (!p.members.length) lst.appendChild(el('small', 'jn-muted', 'Подключаемся…'));
      b.appendChild(lst);
      const row = el('div', 'jn-acts');
      row.appendChild(btn('hub-btn hub-btn3', '📋 Позвать в группу', () => copy(abs('/hub/party/' + p.id), 'Ссылка на группу скопирована')));
      if (!p.lead) {
        const f = btn('jn-chip' + (p.follow ? ' on' : ''), 'Идём вместе', () => { p.follow = !p.follow; p.lastS = ''; partyPaint(); if (p.follow) partySync(); });
        f.setAttribute('aria-pressed', String(p.follow)); f.dataset.follow = '1';
        row.appendChild(f);
      }
      row.appendChild(btn('jn-chip', 'Выйти', () => partyLeave()));
      b.appendChild(row);
    }
  }

  // ═══ «▶ Присоединиться» в списках сайта: друзья (friends.js), голосовой канал (calls.js) — [data-juid] / ник со [data-mini-uid] ═══
  // плитки голосового перерисовываются часто: известное за последние 20 с ставим сразу (без мигания), свежее — через 250 мс
  const decQ = new Set(), decCache = new Map(); let decT = 0;
  const decNodes = r => r && r.isConnected ? [...r.querySelectorAll('[data-juid], .role-result-nick[data-mini-uid]')] : [];
  const decId = n => { const id = n.dataset.juid || n.dataset.miniUid; return /^[0-9a-f-]{36}$/.test(id || '') ? id : ''; };
  function decApply(n, c){
    const host = n.closest('.role-result-row, .vc-tile, .jn-juser') || n.parentElement; if (!host) return;
    const old = host.querySelector(':scope > .jn-jbtn');
    if (!c || !c.t) { if (old) old.remove(); return; }
    if (old && old.dataset.to === c.t.href) return;
    if (old) old.remove();
    const b = btn('jn-jbtn', '▶ Присоединиться', ev => { ev.stopPropagation(); ev.preventDefault(); go(c.t.href); });
    b.dataset.to = c.t.href; b.title = c.text || '';
    host.appendChild(b);
  }
  function decorate(rootEl){
    if (!ON() || !rootEl || !avail() || st.bridge === false) return;
    let stale = false;
    for (const n of decNodes(rootEl)) { const id = decId(n); if (!id) continue; const c = decCache.get(id); if (c) decApply(n, c); if (!c || Date.now() - c.at > 20000) stale = true; }
    if (!stale) return;
    decQ.add(rootEl);
    clearTimeout(decT);
    decT = setTimeout(decorateNow, 250);
  }
  async function decorateNow(){
    const roots = [...decQ]; decQ.clear();
    const p = P(); if (!p || !p.friendStatus || !p.actJoin) return;
    if (!(await bridge())) return;
    const nodes = []; for (const r of roots) nodes.push(...decNodes(r));
    const ids = [...new Set(nodes.map(decId).filter(Boolean))];
    if (!ids.length) return;
    const sts = await p.friendStatus(ids).catch(() => null); if (!sts) return;
    for (const id of ids) { const s = sts.get(id), t = s && s.a ? joinTarget(s.a) : null; decCache.set(id, { at: Date.now(), t, text: t && p.actText ? p.actText(s.a) : '' }); }
    if (decCache.size > 300) decCache.delete(decCache.keys().next().value);
    for (const r of roots) for (const n of decNodes(r)) { const id = decId(n); if (id) decApply(n, decCache.get(id)); }
  }
  // чужой профиль: «Играет в … (n / max)» и «Присоединиться» (profile.js не трогаем — вставка по переходу, как карточка платформы)
  async function profileJoin(){
    if (!ON() || typeof currentRoute !== 'function' || currentRoute() !== 'profile') return;
    const host = doc.getElementById('profileContent'); if (!host) return;
    host.querySelector('.jn-pjoin')?.remove();
    const param = typeof currentRouteParam === 'function' ? currentRouteParam() : null, u = me();
    if (!param || !/^[0-9a-f-]{36}$/.test(param) || (u && u.id === param) || !avail()) return;
    const p = P(); if (!p || !p.friendStatus) return;
    if (!(await bridge())) return;
    const sts = await p.friendStatus([param]).catch(() => null);
    const s = sts && sts.get(param), t = s && s.a ? joinTarget(s.a) : null;
    if (!t || currentRoute() !== 'profile' || currentRouteParam() !== param || host.querySelector('.jn-pjoin')) return;
    const card = el('div', 'jn-pjoin');
    card.appendChild(el('span', 'jn-ic', GAMES[t.game].icon));
    card.appendChild(el('span', 'jn-main', p.actText ? p.actText(s.a) : 'Играет'));
    card.appendChild(btn('hub-btn', '▶ Присоединиться', () => go(t.href)));
    host.prepend(card);
  }

  // ═══ Старт ═══
  function init(){
    settingsInit();
    if (!wrapPhone()) setTimeout(wrapPhone, 1500);
    const pp = ss.get('d37join_party');
    if (pp && PARTY_RE.test(pp.id || '')) setTimeout(() => partyJoin(pp.id, !!pp.lead), 1200);
    if (ON() && avail()) setTimeout(() => bridge(), 4000);   // для кнопок «Присоединиться» (без адреса сервера — ничего не качаем)
    root.addEventListener('d37:route', () => setTimeout(profileJoin, 900));
    root.addEventListener('load', () => setTimeout(profileJoin, 1800));
  }
  if (doc) { if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init(); }

  root.D37Join = { ON, GAMES, server, avail, list, quick, commonCode, bridge, lobby, setTarget, loaded, closed, onMode, joinError, mountGame, decorate, profileJoin, partyJoin, partyLeave, partySet, partyOn,
    parseTarget, joinTarget, who, inviteLink, roomSheet, inviteSheet, createSheet, quickPlay, createRoom, access, setVis, setMax, memberActs: id => root.D37Room ? root.D37Room.memberActs(id) : [], roomActs: () => root.D37Room ? root.D37Room.roomActs() : [], visChoices, friendsIn, partyNew, get state(){ return st; } };
})();
