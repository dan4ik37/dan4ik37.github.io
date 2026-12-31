// ═══════════════════════════════════════
//  🔗 КОМНАТЫ БЕЗ СЕРВЕРА ИГР — ПРЯМОЕ СОЕДИНЕНИЕ БРАУЗЕРОВ (T-175, владелец 20.11; движок — d37-core/spec/NET_JOIN.md §6)
// ═══════════════════════════════════════
// «Можно ли свободнее — через браузер, как торрент…»: комнату держит браузер ХОЗЯИНА, остальные соединяются с ним напрямую (WebRTC,
// канал данных: по порядку, без потерь). Свой сервер игр не нужен. Движок сам считает комнату у хозяина (d37_net::p2p::Hub) и
// идёт за ним у остальных; страница только возит байты (engine-host.js handle.net: host / join / peerJoined / peerLeft / deliver /
// onSend / onEvent) — сам движок WebRTC не трогает.
// Знакомство (предложение / ответ / ICE) — канал Supabase Realtime 'p2p-<КОД>' (broadcast, без базы); список комнат — присутствие
// в канале 'p2plobby' (запись комнаты ставит страница хозяина: код, игра, название, кто может войти, n / max, тег хозяина, сборка).
// Без таблиц и без SQL. Хозяин ушёл — комнату подхватывает следующий по порядку входа (у всех полный мир: lockstep), запись в
// списке переезжает к нему (событие движка role: host), остальные соединяются с ним сами (событие connect).
// АДРЕС (правило владельца, p2pPolicy): прямое соединение показывает IP друг другу — напрямую ТОЛЬКО взаимные друзья, оба 18+ и ни у
// кого не включено «Скрыть мой адрес»; иначе — только через сервер-посредник (TURN, iceTransportPolicy 'relay'). Админ сайта — скрыт
// по умолчанию. TURN и «Скрыть мой адрес» — из calls.js (D37Calls.iceFor / hideIp / relayOk), здесь адресов и паролей нет.
// Всё чужое (название комнаты, ники, теги) — только textContent (рисует join.js). Откат — JOIN_P2P = false (js/core/config.js).
// Тест: node scripts/t175-e2e.cjs (три страницы, свой «канал» вместо Supabase, настоящий WebRTC на 127.0.0.1).
(() => {
  const root = typeof window !== 'undefined' ? window : globalThis;
  if (root.D37JoinP2P) return;
  // localhost: тест комнат на сервере игр (t174-e2e) выключает этот путь сам — d37_join_p2p = '0'
  const ON = () => { try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem('d37_join_p2p') === '0') return false; } catch (e) {} try { return typeof JOIN_P2P === 'undefined' ? true : !!JOIN_P2P; } catch (e) { return true; } };
  // игры с комнатами и их имена в сети — из списка, который пишет движок (js/core/engine-games.js); world — общий мир планеты (хозяин держит мир)
  const LIST = Array.isArray(root.D37_ENGINE_GAMES) ? root.D37_ENGINE_GAMES : [];
  const GAMES = Object.fromEntries(LIST.map(g => [g.id, 1]).concat([['world', 1], ['flat', 1]]));
  const NET_GAME = Object.fromEntries(LIST.map(g => [g.id, g.game]));   // игра сайта → имя сессии движка (game arena session …)
  const netGame = g => NET_GAME[g] || g;
  try { for (const g of Object.keys(GAMES)) if (ROOMS_ON[g] === false) delete GAMES[g]; } catch (e) { /* без config.js — все игры */ }   // выключатель на игру (js/core/config.js)
  const gameOk = g => Object.prototype.hasOwnProperty.call(GAMES, g);
  // комнаты игры — и для чужих? (js/core/config.js ROOMS_OPEN; нет строки — нет: новая игра начинает с приглашений)
  const openOk = g => { try { return ROOMS_OPEN[g] === true; } catch (e) { return true; } };
  const visOk = (g, v) => v === 'open' && !openOk(g) ? 'code' : v;
  const CODE_RE = /^[A-HJKMNP-Z2-9]{6}$/;
  const TAG_RE = /^[a-z0-9]{8,16}$/;
  const BUILD_RE = /^[0-9a-f]{6,16}$/;
  const RELAY_NOTE = 'Нужен сервер-посредник — пока играть можно только с друзьями';
  const CONNECT_MS = 12000, KNOCK_MS = 20000, KNOCK_AGAIN = 4000, DIALS = 3, DIALS_CROWD = 8, HOST_MS = 40000;   // HOST_MS: сколько хозяин держит место тому, чья страница стоит
  // срок, который идёт только по живой странице (24.12, «Колесобой» вдвоём): пока собирается мир, страница стоит до 10 с, а письма от
  // хозяина ждут в очереди. Обычный setTimeout за это время кончался, и друг оставался с ботами, хотя хозяин ответил сразу. Стоянка любой
  // длины стоит здесь не больше секунды, и до следующего шага пришедшее успевает прочитаться. Возвращает «отменить».
  function patience(ms, f){
    let left = ms, was = Date.now();
    const t = setInterval(() => { const now = Date.now(); left -= Math.min(Math.max(now - was, 0), 1000); was = now; if (left <= 0) { clearInterval(t); f(); } }, 250);
    return () => clearInterval(t);
  }
  const rnd = (n, abc) => { const b = new Uint8Array(n); try { crypto.getRandomValues(b); } catch (e) { for (let i = 0; i < n; i++) b[i] = Math.random() * 256 | 0; } return Array.from(b, x => abc[x % abc.length]).join(''); };
  // тег этой вкладки (не номер аккаунта): переживает перезагрузку вкладки — так хозяин узнаёт вернувшегося
  const tag = (() => { let t = ''; try { t = sessionStorage.getItem('d37p2p_tag') || ''; } catch (e) {} if (!TAG_RE.test(t)) { t = rnd(12, 'abcdefghijkmnpqrstuvwxyz23456789'); try { sessionStorage.setItem('d37p2p_tag', t); } catch (e) {} } return t; })();
  const newCode = () => rnd(6, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789');
  const report = (where, msg) => { try { root.d37Err && root.d37Err('p2p:' + where, new Error(String(msg || '').slice(0, 200))); } catch (e) {} };

  // ═══ lane N (N0, ENGINE_SITE_INTEGRATION §1.2): одна запись диагностики на каждую попытку — настоящая причина игроку и в errlog ═══
  // Без номеров аккаунтов, тегов и IP: только виды (политика, TURN, типы ICE-кандидатов, сборки, время). Откат — JOIN_DIAG = false.
  const JOIN_DIAG = true;
  // код причины → текст игроку (одна таблица; t175-e2e проверяет каждый код)
  const CAUSE_TEXT = {
    nosig: 'Нет связи с сервером входа (сайт не на связи) — комнаты не работают, играешь с ботами',
    missing: 'Комната не найдена — может, она уже закрылась. Пока играешь с ботами',
    version: 'У хозяина другая версия игры — обновите страницу оба',
    host_old: 'У хозяина старая версия игры — пусть он обновит страницу',
    full: 'Комната полная',
    relay: RELAY_NOTE + ': сервер-посредник сейчас недоступен (без него соединяются дети, гости и не-друзья)',
    ice: 'Сеть не пропустила соединение (нет пути через интернет и нет сервера-посредника) — играешь с ботами',
    crowd: 'Сервер-посредник сейчас занят: свободных мест нет — играешь с ботами, зайди по ссылке ещё раз через пару минут',
    timeout: 'Хозяин не ответил за 20 секунд — играешь с ботами',
    engine: 'Комнаты без сервера появятся с новой версией игры — пока играешь с ботами',
    desync: 'Твоя игра всё время расходилась с комнатой (3 выравнивания за минуту не помогли) — тебя отключили',
    rules: 'У хозяина другие правила мира — обновите страницу оба',
    proto: 'У хозяина другая версия сетевой части — обновите страницу оба',
    age: 'Хозяин ограничил комнату по возрасту',
    blocked: 'Хозяин этой комнаты у тебя в чёрном списке — выбери другую комнату',
    kicked: 'Хозяин убрал тебя из комнаты',
    out: 'Тебя убрали из этого матча. В следующий можно вернуться',
    friends: 'В эту комнату входят только друзья хозяина',
    shut: 'Хозяин закрыл комнату — новых игроков она не пускает',
    hostgone: 'Хозяин вышел — комната закрылась',
    hostleft: 'Хозяин вышел — общая планета на паузе. Её копия у тебя: «Сохранение» → «Вернуть прошлое сохранение»',
    closed: 'Комната закрылась',
  };
  // причина из текста отказа движка (d37-net p2p.rs Refuse / closed)
  const causeOf = why => { const w = String(why || ''); return /^desync|hash/.test(w) ? 'desync' : /took you out/.test(w) ? 'kicked' : /full/.test(w) ? 'full' : /by age/.test(w) ? 'age' : /правила мира|rules/i.test(w) ? 'rules' : /protocol/.test(w) ? 'proto' : /host gone/.test(w) ? 'hostgone' : /host left/.test(w) ? 'hostleft' : 'closed'; };
  function newDiag(r){
    return { at: Date.now(), game: r.game, role: r.host ? 'host' : 'member', carrier: 'p2p', policy: '', turn: '', turnOk: false, sig: false,
      cands: { host: 0, srflx: 0, prflx: 0, relay: 0 }, buildMe: r.build || '', buildHost: '', firstMs: -1, net: '', cause: '', resyncs: 0, migrations: 0, saved: 0 };
  }
  // откуда TURN: свой сервер (RT) / Cloudflare / нет (адресов и паролей не храним)
  const turnSrc = l => { const u = (Array.isArray(l) ? l : []).flatMap(x => [].concat(x && x.urls || [])).map(String).filter(x => /^turns?:/i.test(x)); return !u.length ? 'none' : u.some(x => /cloudflare/i.test(x)) ? 'cf' : 'rt'; };
  function diagLine(d){
    if (!d) return '';
    const c = d.cands;
    return 'p2p ' + d.role + ' · ' + (d.policy || '-') + ' · turn ' + (d.turn || '-') + ' · ice h' + c.host + ' s' + c.srflx + ' r' + c.relay + ' · sig ' + (d.sig ? 1 : 0) +
      ' · сборка ' + (d.buildMe || '?') + (d.buildHost && d.buildHost !== d.buildMe ? '≠' + d.buildHost : '') + ' · 1-й байт ' + (d.firstMs < 0 ? '-' : d.firstMs + ' мс') +
      (d.resyncs ? ' · выравниваний ' + d.resyncs : '') + (d.crowd ? ' · мест нет ' + d.crowd : '') + (d.saved ? ' · спасла 2-я линия ' + d.saved : '') + (d.net ? ' · ' + d.net : '') + (d.cause ? ' · причина ' + d.cause : '');
  }
  // одна причина на попытку: игроку — понятный текст, в errlog — p2p:<код> с записью без личных данных
  function setCause(r, cause, quiet){
    const d = r && r.diag; if (!d || d.cause) return;
    d.cause = cause;
    const txt = CAUSE_TEXT[cause] || CAUSE_TEXT.closed;
    if (!quiet) say(r, r.game === 'world' ? txt.replace(/(?: — |\. Пока | — пока )играешь с ботами$/, '') : txt);   // fix-first 22.12: на планете ботов нет
    if (JOIN_DIAG) report(cause, diagLine(d));
    if (r.onFail && !r.host && d.firstMs < 0) { try { r.onFail(cause); } catch (e) {} }   // ни байта от хозяина — в общем мире не были (hub.js откроет свой)
  }
  const num = (v, max) => { const n = Math.floor(+v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
  const cleanName = t => { const s0 = String(t == null ? '' : t).replace(/_/g, ' ').replace(/[\u0000-\u001f\u007f]/g, ''); /* T-177: ник из смайликов — режем по символам, не по половинкам */ const s = Array.from(s0).slice(0, 32).join(''); try { return root.D37Phone?.clean ? root.D37Phone.clean(s) : s; } catch (e) { return s; } };

  // ═══ Правило адреса: 'direct' | 'relay' (одна чистая функция; таблица всех сочетаний — в t175-e2e) ═══
  // me / peer: { adult, hide, admin, hideSet ('on' | 'off' | 'auto'), friend } — friend у peer: он мой взаимный друг (мой список друзей).
  // Каждая сторона решает за себя: «relay» у меня — мои адреса не уходят никому, что бы ни прислала другая сторона.
  function p2pPolicy(me, peer){
    if (!me || !peer) return 'relay';
    const hidden = x => x.hide === true || (x.admin === true && x.hideSet !== 'off');
    return peer.friend === true && me.adult === true && peer.adult === true && !hidden(me) && !hidden(peer) ? 'direct' : 'relay';
  }
  const C = () => root.D37Calls || null;
  function meInfo(){
    const A = root.D37Age, P = root.D37Phone;
    let admin = false; try { admin = typeof currentRole !== 'undefined' && currentRole === 'admin'; } catch (e) {}
    let uid = ''; try { uid = typeof currentUser !== 'undefined' && currentUser && currentUser.id || (root.__d37P2PUid ? String(root.__d37P2PUid()) : ''); } catch (e) {}   // __d37P2PUid — тест (без входа)
    if (uid && root.D37Streamer && D37Streamer.on()) uid = D37Streamer.alias();   // режим стримера: чужим — номер-подмена (js/core/streamer.js)
    const hideSet = P && P.set && P.set.hide || 'auto';
    // «Скрыть мой адрес» — как в звонках (T-141: 'auto' — скрыт всем, кроме 18+); без calls.js — скрыт
    let hide = true; try { hide = C() && C().hideIp ? !!C().hideIp() : (hideSet === 'on' || (hideSet === 'auto' && !(A && A.group && A.group() === 'adult'))); } catch (e) {}
    return { adult: !!(A && A.group && A.group() === 'adult'), hide, admin, hideSet, uid: /^[0-9a-f-]{36}$/.test(uid) ? uid : '' };
  }
  let frCache = { at: 0, ids: null };
  async function friendOf(uid){
    if (!uid) return false;
    const P = root.D37Phone; if (!P || !P.friends) return false;
    if (!frCache.ids || Date.now() - frCache.at > 60000) {
      try { const f = await P.friends(false); frCache = { at: Date.now(), ids: new Set((f && f.list) || []) }; } catch (e) { frCache = { at: Date.now(), ids: new Set() }; }
    }
    if (frCache.ids.has(uid) || !frCache.ids.size || !P.friendStatus) return frCache.ids.has(uid);
    try { for (const s of (await P.friendStatus([...frCache.ids])).values()) if (s && s.a && s.a.m === uid) return true; } catch (e) {}   // друг в режиме стримера: свою подмену он сказал друзьям через сервер
    return false;
  }
  // 🚫 Чёрный список (25.12): кого я заблокировал, в мою комнату не войдёт, и к нему в комнату я не попаду. Свой список каждая страница
  // спрашивает у сайта сама; кто пришёл, страница другого говорит о себе сама (pubInfo), поэтому гостя без входа и подделанную страницу
  // это не узнает: для них нужна подпись сервера. Список не пришёл за 3 с — судим по тому, что есть в браузере
  const barred = new Set();   // комнаты заблокированных: «Быстрая игра» туда больше не ведёт
  const uidOf = i => { const u = String(i && typeof i === 'object' && i.uid || ''); return /^[0-9a-f-]{36}$/.test(u) ? u : ''; };
  async function blockedBy(info){
    const uid = uidOf(info), P = root.D37Phone; if (!uid || !P || !P.blocks) return false;
    const local = () => { try { return new Set(JSON.parse(localStorage.getItem('d37_blocks_local') || '[]')); } catch (e) { return new Set(); } };
    let stop = null;
    const l = await Promise.race([P.blocks().catch(local), new Promise(res => { stop = patience(3000, () => res(local())); })]);
    stop();
    return l.has(uid);
  }
  // ═══ Кого пускает комната ═══ Решает страница хозяина, не гостя. Кто уже был внутри, входит снова при любом доступе (обрыв, перезагрузка):
  // его узнаём по странице и по следу учётной записи (сам номер другим не показываем). Кого убрали из матча, ждёт следующего.
  // Кто гость, говорит его страница: от подделанной страницы это не спасёт, для них нужна подпись сервера
  const mark = (r, uid) => { if (!uid) return ''; let a = 0x811c9dc5, b = 0x1b873593; for (const ch of r.code + uid) { a = Math.imul(a ^ ch.charCodeAt(0), 16777619) >>> 0; b = Math.imul(b ^ a, 2654435761) >>> 0; } return 'u' + a.toString(36) + b.toString(36); };
  const names = (r, from, info) => [from, mark(r, uidOf(info))].filter(Boolean);
  // то же для группы, которая собирается (join.js): ведущий решает, кого пускать. '' — можно; иначе код из CAUSE_TEXT
  async function judge(info, vis, known){
    if (await blockedBy(info)) return 'busy';
    if (known || (vis !== 'closed' && vis !== 'friends')) return '';
    if (vis === 'closed') return 'shut';
    const uid = uidOf(info); if (!uid) return 'friends';
    if (!(await friendOf(uid))) frCache.at = Math.min(frCache.at, Date.now() - 55000);   // подружились только что — через 5 с спросим сайт снова
    return await friendOf(uid) ? '' : 'friends';
  }
  const visNow = r => r.meta && r.meta.vis || lob.mine && lob.mine.vis || 'open';
  async function gate(r, from, info){
    const who = names(r, from, info), now = Date.now(), no = await judge(info, visNow(r), who.some(k => r.known.has(k)));
    return no === 'busy' ? no : who.some(k => (r.out.get(k) || 0) > now) ? 'out' : no;
  }
  // следующий хозяин должен знать то же: кто был внутри, кого убрали и какой доступ. Слушаем только нынешнего хозяина
  function tellHouse(r){ if (r.host) sigSend(r, '*', 'house', { known: [...r.known].slice(-64), out: [...r.out].slice(-32), vis: visNow(r) }); }
  function hearHouse(r, d){
    if (r.host || !d || typeof d !== 'object') return;
    const key = k => typeof k === 'string' && /^[A-Za-z0-9_-]{4,40}$/.test(k), top = Date.now() + OUT_MS;
    r.known = new Set((Array.isArray(d.known) ? d.known : []).filter(key).slice(0, 64));
    r.out = new Map((Array.isArray(d.out) ? d.out : []).filter(x => Array.isArray(x) && key(x[0])).slice(0, 32).map(x => [x[0], Math.min(+x[1] || 0, top)]));
    if (VISES.includes(d.vis)) r.house = d.vis;
  }
  const OUT_MS = 20 * 60000, VISES = ['open', 'friends', 'code', 'closed'];
  // движок: голосованием или словом хозяина этого убрали из матча
  function putOut(t){
    const r = room; if (!r || !r.host || !TAG_RE.test(String(t || '')) || t === tag) return;
    const c = r.conns.get(t);
    for (const k of [t, c && c.who].filter(Boolean)) { r.out.set(k, Date.now() + OUT_MS); r.known.delete(k); }
    sigSend(r, t, 'nope', 'out');
    tellHouse(r);
    if (c) patience(400, () => closeConn(r, c, ''));   // сначала он прочитает, почему
  }
  // новый матч — убранные могут вернуться
  function newMatch(){ const r = room; if (r && r.out.size) { r.out.clear(); tellHouse(r); } }
  // кто это (для жалобы и чёрного списка): страница отвечает о себе сама; '' — гость без входа или не ответил
  function whoIs(t){
    const r = room; if (!r || !TAG_RE.test(String(t || ''))) return Promise.resolve('');
    return new Promise(res => { const stop = patience(4000, () => { r.whois.delete(t); res(''); }); r.whois.set(t, uid => { stop(); r.whois.delete(t); res(uid); }); sigSend(r, t, 'knock', null, { info: pubInfo() }); });
  }
  async function needCalls(){ try { if (!C() && root.D37Phone && root.D37Phone.need) await root.D37Phone.need('calls'); } catch (e) {} }
  async function iceFor(relay){
    if (root.__d37P2PIce) return root.__d37P2PIce(relay);   // тест: свои настройки (без внешних STUN / TURN)
    await needCalls();
    // пароль посредника ещё в пути (страница занята загрузкой игры): ждём его живым временем и спрашиваем снова, а не говорим «посредника нет»
    for (let i = 0; relay && !relayOk() && i < 60; i++) { if (i % 20 === 0) try { root.D37RT && root.D37RT.prefetchTurn && root.D37RT.prefetchTurn(true); root.D37RT.ice(); } catch (e) {} await new Promise(ok => setTimeout(ok, 250)); }
    try { if (C() && C().iceFor) return await C().iceFor(relay); } catch (e) { report('ice', e && e.message); }
    return { iceServers: [], iceTransportPolicy: relay ? 'relay' : 'all', relay, ok: !relay };
  }
  // есть ли TURN: calls.js (если загружен) или то, что уже выдал свой сервер (D37RT, window.D37_TURN) — без calls.js тоже честно
  const hasTurn = l => Array.isArray(l) && l.some(x => [].concat(x && x.urls || []).some(u => /^turns?:/i.test(String(u))));
  const relayOk = () => { try { if (root.__d37P2PRelayOk) return !!root.__d37P2PRelayOk(); if (C() && C().relayOk && C().relayOk()) return true; return hasTurn(root.D37_TURN) || hasTurn(root.D37RT && root.D37RT.ice ? root.D37RT.ice() : null); } catch (e) { return false; } };

  // ═══ Каналы Realtime (тест подставляет свой: __d37P2PChannel) ═══
  function channel(name, key){
    if (root.__d37P2PChannel) return root.__d37P2PChannel(name, key);
    if (typeof sbClient === 'undefined' || !sbClient) return null;
    return sbClient.channel(name, { config: { presence: { key }, broadcast: { self: false } } });
  }
  function unsub(ch){ try { if (!root.__d37P2PChannel && typeof sbClient !== 'undefined' && sbClient && sbClient.removeChannel) sbClient.removeChannel(ch); else ch.unsubscribe && ch.unsubscribe(); } catch (e) {} }

  // ═══ Список комнат: присутствие в 'p2plobby' (запись ставит хозяин; ≤ 1 раза в 7 с — предел Supabase 5 за 30 с) ═══
  const lob = { ch: null, ok: false, rows: new Map(), waits: new Map(), wait: null, mine: null, trackAt: 0, trackT: 0, at: [], waiters: new Set() };
  function lobbyOpen(){
    if (lob.ch) return lob.ch;
    const ch = channel('p2plobby', tag); if (!ch) return null;
    lob.ch = ch; try { root.D37RT && root.D37RT.prefetchTurn && root.D37RT.prefetchTurn(); } catch (e) {}   // пароль посредника — пока страница ещё свободна
    ch.on('presence', { event: 'sync' }, lobSync);
    ch.subscribe(s => { if (s === 'SUBSCRIBED') { lob.ok = true; if (lob.mine || lob.wait) lobTrack(true); lobSync(); } });
    return ch;
  }
  // запись комнаты от чужой страницы — не доверяем ни одному полю
  function entry(m){
    if (!m || typeof m !== 'object') return null;
    const code = String(m.code || ''), game = String(m.game || ''), host = String(m.host || '');
    if (!CODE_RE.test(code) || !gameOk(game) || !TAG_RE.test(host)) return null;
    const max = num(m.max, 16) || 16;
    return { code, game, host, name: cleanName(m.name || ''), vis: m.shut === true ? 'closed' : ['open', 'friends', 'code', 'closed'].includes(m.vis) ? m.vis : 'open', n: num(m.n, 99), max,
      ages: ['all', 'kids', 'adults'].includes(m.ages) ? m.ages : 'all', v: BUILD_RE.test(String(m.v || '')) ? String(m.v) : '', ch: m.ch === 'preview' ? 'preview' : 'stable', at: num(m.at, 9e15), map: mapStr(m.map) };
  }
  // прошлая версия сайта не знает «закрыта» и прочла бы её как «для всех»: ей говорим «по коду», новым — ещё и shut
  const wireEntry = e => e.vis === 'closed' ? Object.assign({}, e, { vis: 'code', shut: true }) : e;
  const mapStr = v => /^[a-z0-9_-]{1,16}$/.test(String(v == null ? '' : v)) ? String(v) : '';
  // группа, которая ещё собирается и пускает всех: её пишет страница ведущего вместо комнаты
  function waitEntry(m){
    if (!m || typeof m !== 'object' || !/^[a-z0-9]{8}$/.test(String(m.party || '')) || !gameOk(String(m.game || '')) || !openOk(m.game)) return null;
    return { wait: true, party: String(m.party), game: String(m.game), map: mapStr(m.map), name: cleanName(m.name || ''), n: num(m.n, 99) || 1, max: num(m.max, 16) || 16, ages: m.ages === 'kids' ? 'kids' : 'all', ch: m.ch === 'preview' ? 'preview' : 'stable' };
  }
  function wait(row){ if (!row && !lob.wait) return; lob.wait = row ? waitEntry(Object.assign({ ch: 'stable' }, row)) : null; if (lobbyOpen()) lobTrack(false); }
  function lobSync(){
    let s = {}; try { s = lob.ch.presenceState() || {}; } catch (e) {}
    const rows = new Map(), waits = new Map();
    for (const metas of Object.values(s)) {
      for (const m of (metas || []).slice(-1)) {
        const w = waitEntry(m); if (w) { waits.set(w.party, w); continue; }
        const e = entry(m); if (!e || !openOk(e.game)) continue;   // комнаты по приглашению здесь не живут: такая запись — от старой или чужой страницы
        const old = rows.get(e.code);
        if (!old || e.at >= old.at) rows.set(e.code, e);   // во время переезда хозяина — самая свежая запись
      }
    }
    lob.rows = rows; lob.waits = waits;
    for (const w of [...lob.waiters]) w();
  }
  function lobTrack(now){
    if (!lob.ch || !lob.ok) return;
    clearTimeout(lob.trackT);
    lob.at = lob.at.filter(t => Date.now() - t < 30000);
    const wait = now && lob.at.length < 4 ? 0 : Math.max(0, 7000 - (Date.now() - lob.trackAt));
    lob.trackT = setTimeout(() => {
      lob.trackAt = Date.now(); lob.at.push(lob.trackAt);
      try { const r = lob.mine && lob.mine.vis === 'open' && openOk(lob.mine.game) ? lob.ch.track(lob.mine) : !lob.mine && lob.wait ? lob.ch.track(lob.wait) : lob.ch.untrack(); r && r.catch && r.catch(() => {}); } catch (e) {}
    }, wait);
  }
  const waitFor = (test, ms) => new Promise(res => {
    const v0 = test(); if (v0) { res(v0); return; }
    const w = () => { const v = test(); if (v) { lob.waiters.delete(w); stop(); res(v); } };
    const stop = patience(ms, () => { lob.waiters.delete(w); res(test() || null); });
    lob.waiters.add(w);
  });
  // список: строки как у сервера игр (join.js row()); null — канал не на связи
  async function list(game){
    if (!lobbyOpen()) return null;
    if (!lob.ok) await waitFor(() => lob.ok, 4000);
    if (!lob.ok) return null;
    await new Promise(r => setTimeout(r, 300));   // первый снимок присутствия
    // lane N (N3): комнаты предпросмотра (/d37-preview/) — отдельным списком: в общий не попадают, и наоборот
    let chan = 'stable'; try { const g = game && root.D37Hub && root.D37Hub.resolveGame ? await root.D37Hub.resolveGame(game) : null; if (g && g.channel === 'preview') chan = 'preview'; } catch (e) {}
    return [...lob.rows.values()].filter(e => e.vis === 'open' && (!game || e.game === game) && e.ch === chan).slice(0, 200)
      .map(e => ({ game: e.game, id: '', code: e.code, vis: e.vis, players: e.n, max: e.max, mode: '', map: e.map, name: e.name, ages: e.ages, region: '', full: e.n >= e.max, p2p: true }))
      .concat([...lob.waits.values()].filter(e => (!game || e.game === game) && e.ch === chan).slice(0, 50).map(e => ({ wait: true, party: e.party, game: e.game, id: '', code: '', vis: 'open', players: e.n, max: e.max, mode: '', map: e.map, name: e.name, ages: e.ages, region: '', full: e.n >= e.max, p2p: true })));
  }
  async function find(code, ms){
    if (!lobbyOpen()) return null;
    return waitFor(() => lob.rows.get(code) || null, ms || 8000);
  }
  // комната «по коду» и «для друзей»: в общем списке её (и её кода) нет ни у кого, поэтому спрашиваем в её собственном канале — его имя знает
  // только тот, у кого код
  async function askHost(r, ms){
    r.here = null;
    let again = null;
    const ask = () => { if (room !== r || r.here) return; sigSend(r, '*', 'who', null); again = patience(2000, ask); };
    ask();
    const e = await waitFor(() => r.here || null, ms);
    if (again) again();
    return e;
  }
  // код без игры (поле в меню): какая игра в этой комнате — из списка или от хозяина в её собственном канале; '' — никто не ответил
  async function gameOf(code){
    const l = lob.rows.get(code); if (l) return { game: l.game, map: l.map };
    if (!CODE_RE.test(code)) return null;
    const ch = channel('p2p-' + code, tag); if (!ch) return null;
    let again = null, stop = null;
    const g = await new Promise(res => {
      const ask = () => { try { const x = ch.send({ type: 'broadcast', event: 'sig', payload: { t: 'who', from: tag, to: '*', d: null } }); x && x.catch && x.catch(() => {}); } catch (e) {} again = patience(2000, ask); };
      ch.on('broadcast', { event: 'sig' }, msg => { const d = msg && (msg.payload || msg); if (!d || d.t !== 'here' || d.to !== tag) return; const e = entry(d.d); if (e && e.code === code && e.host === String(d.from)) res({ game: e.game, map: e.map }); });
      ch.subscribe(s => { if (s === 'SUBSCRIBED' && !again) ask(); });
      stop = patience(8000, () => res(null));
    });
    stop(); if (again) again();
    unsub(ch);
    return g;
  }
  async function quick(game){
    const l = await list(game);
    if (!l) return null;
    const best = l.filter(r => !r.wait && !r.full && !barred.has(r.code)).sort((a, b) => b.players - a.players)[0];
    if (best) return { code: best.code, fresh: false, players: best.players };
    const w = l.filter(r => r.wait && !r.full).sort((a, b) => b.players - a.players)[0];   // играющих комнат нет — к тем, кто собирается
    return w ? { party: w.party, fresh: false, players: w.players } : { code: newCode(), fresh: true, players: 0 };
  }

  // ═══ Комната: соединения WebRTC (канал данных 'room') ═══
  let last = null;   // lane N0: диагностика последней попытки (остаётся после выхода — для F3 и e2e)
  let room = null;   // { h, game, code, host, sig, conns: Map(tag → c), links: Map(link → c), next, build, meta, toast }
  function sigOpen(r){
    const ch = channel('p2p-' + r.code, tag); if (!ch) return null;
    ch.on('broadcast', { event: 'sig' }, msg => { const d = msg && (msg.payload || msg); if (room === r) onSig(r, d).catch(e => report('sig', e && e.message)); });
    ch.subscribe(s => { if (s === 'SUBSCRIBED') { r.sigOk = true; if (r.diag) r.diag.sig = true; for (const f of r.sigQ.splice(0)) f(); } });
    return ch;
  }
  function sigSend(r, to, t, d, extra){
    const payload = Object.assign({ t, from: tag, to, d }, extra || {});
    const go = () => { try { const x = r.sig.send({ type: 'broadcast', event: 'sig', payload }); x && x.catch && x.catch(() => {}); } catch (e) {} };
    if (r.sigOk) go(); else r.sigQ.push(go);
  }
  const pubInfo = () => { const m = meInfo(); return { uid: m.uid, adult: m.adult, hide: m.hide || (m.admin && m.hideSet !== 'off') }; };
  async function policyFor(info){
    const i = info && typeof info === 'object' ? info : {};
    const uid = /^[0-9a-f-]{36}$/.test(String(i.uid || '')) ? String(i.uid) : '';
    return p2pPolicy(meInfo(), { adult: i.adult === true, hide: i.hide === true, friend: await friendOf(uid) });
  }
  function closeConn(r, c, why){
    if (c.dead) return;
    c.dead = true; for (const k of ['timer', 'dropT', 'again']) if (c[k]) c[k]();
    if (r.conns.get(c.tag) === c) r.conns.delete(c.tag);
    if (c.link) { r.links.delete(c.link); try { r.h.net.peerLeft(c.link); } catch (e) {} }
    if (c.lines) { if (r.diag) r.diag.saved += c.lines.saved; c.lines.stop(); }
    try { c.quick && c.quick.close(); } catch (e) {}
    try { c.dc && c.dc.close(); } catch (e) {}
    try { c.pc && c.pc.close(); } catch (e) {}
    if (why && !c.link && c.migr) { try { r.h.net.failed(c.tag); } catch (e) {} }
    if (why && !c.link && !c.migr && !r.host) fail(r, c, why);
  }
  // не соединились с хозяином при входе: настоящая причина (lane N0) — нет TURN / хозяин молчит / сеть не пропустила
  function fail(r, c, why){
    if (CAUSE_TEXT[why] && ['out', 'friends', 'shut'].includes(why)) { r.failed = why; setCause(r, why); return; }   // комната ответила, почему не пускает: повторять незачем
    // c.knock: хозяин так и не ответил на «тук-тук» (правило адреса ещё не знали — посредник тут ни при чём)
    const cause = why === 'relay' ? 'relay' : c.knock ? 'timeout' : c.relay && !relayOk() ? 'relay' : c.crowd ? 'crowd' : 'ice';
    // хозяин ответил, а соединение не сложилось (стояла его страница, потерялось письмо): звоним ещё, движок всё это время ждёт
    // у посредника нет мест: они освобождаются, поэтому звоним дольше и реже
    if ((cause === 'ice' || cause === 'crowd') && why !== 'nope' && r.dials < (cause === 'crowd' ? r.hop ? 1 : DIALS_CROWD : DIALS)) {   // r.hop: есть куда идти дальше — у занятой двери не стоим
      if (r.dials === 1) say(r, '🔁 Соединение не сложилось — пробую ещё раз…');
      if (cause === 'ice') r.wide = true;
      patience(cause === 'crowd' ? 8000 : 700, () => { if (room === r && !r.links.size) connect(r, c.tag, false).catch(e => report('connect', e && e.message)); });
      return;
    }
    r.failed = cause === 'relay' ? 'relay' : 'connect';
    setCause(r, cause);
  }
  function say(r, t){ try { r.toast && r.toast(t); } catch (e) {} }
  // ═══ Вторая линия (24.12). Замер: дорога сама по себе матч не тормозит (до 200 мс в одну сторону — полный ход), тормозит потерянный
  // пакет: надёжный канал досылает его через 0,3–0,5 с и всё это время держит то, что пришло следом, — матч у всех стоит. При 3 % потерь
  // выходило 51 шаг в секунду вместо 60. Поэтому рядом идёт канал без досылки, и в каждом его пакете — все короткие кадры последней
  // половины секунды: пропал один пакет, следующий привёз то же самое. Надёжный канал остаётся как был (в нём каждый кадр, номер кадра —
  // его счёт), кто привёз первым, того и берём; движку кадры отдаём строго по порядку и по одному разу. Старая страница второй линии не
  // знает (нет `q` в письмах) — с ней всё как раньше. Откат — JOIN_QUICK = false.
  const QUICK = () => { try { return typeof JOIN_QUICK === 'undefined' ? true : !!JOIN_QUICK; } catch (e) { return true; } };
  const QUICK_ID = 100, QUICK_FRAME = 240, QUICK_PACKET = 1100, QUICK_MS = 500, QUICK_AGAIN = 50, QUICK_AHEAD = 256;
  // out: пакет во вторую линию (false — не ушёл); give: кадр по порядку → движку; ready: движок уже ждёт кадры
  function twoLines(out, give, ready){
    let sent = 0, came = 0, got = 0, again = 0, due = false;
    const kept = [], ahead = new Map(), early = new Map(), L = { saved: 0, dead: false };   // saved — сколько кадров надёжный канал привёз на 100 мс позже второй линии и дольше
    function flush(){
      due = false;
      if (L.dead || !kept.length) return;
      const now = Date.now();
      while (kept.length && now - kept[0].at > QUICK_MS) kept.shift();
      let i = kept.length, size = 6;
      while (i > 0 && size + 2 + kept[i - 1].b.length <= QUICK_PACKET && (i === kept.length || kept[i - 1].n === kept[i].n - 1)) size += 2 + kept[--i].b.length;
      if (i === kept.length) return;
      const p = new Uint8Array(size), v = new DataView(p.buffer);
      v.setUint8(0, 1); v.setUint32(1, kept[i].n, true); v.setUint8(5, kept.length - i);
      let o = 6;
      for (; i < kept.length; i++) { const b = kept[i].b; v.setUint16(o, b.length, true); p.set(b, o + 2); o += 2 + b.length; }
      out(p);
    }
    const pump = () => { while (!L.dead && ready() && ahead.has(got)) { const b = ahead.get(got); ahead.delete(got++); give(b); } };
    const take = (n, b) => { if (n < got || n >= got + QUICK_AHEAD || ahead.has(n)) return false; ahead.set(n, b); return true; };
    return Object.assign(L, {
      // кадр ушёл в надёжный канал: у него номер sent; короткий едет и во вторую линию (одним пакетом с другими этого же мига), и ещё раз через 50 мс
      sent(bytes){
        const n = sent++;
        if (bytes.length > QUICK_FRAME) return;
        kept.push({ n, b: bytes.slice(), at: Date.now() }); if (kept.length > 250) kept.shift();
        if (!due) { due = true; Promise.resolve().then(flush); }
        clearTimeout(again); again = setTimeout(flush, QUICK_AGAIN);
      },
      // кадр из надёжного канала (они идут по порядку и все: до него дошло всё, что раньше)
      sure(b){ const n = came++, at = early.get(n); early.delete(n); if (at && Date.now() - at >= 100) L.saved++; if (n < got) return; if (!ahead.has(n)) ahead.set(n, b); pump(); },
      // пакет второй линии: номер первого кадра, сколько их, у каждого — длина и сам кадр. Чужое и битое — мимо
      fast(p){
        if (p.length < 6 || p[0] !== 1) return;
        const v = new DataView(p.buffer, p.byteOffset, p.byteLength), n0 = v.getUint32(1, true);
        for (let k = 0, o = 6; k < p[5] && o + 2 <= p.length; k++) { const l = v.getUint16(o, true); if (o + 2 + l > p.length) break; if (take(n0 + k, p.slice(o + 2, o + 2 + l))) early.set(n0 + k, Date.now()); o += 2 + l; }
        pump();
      },
      pump, stop(){ L.dead = true; clearTimeout(again); kept.length = 0; ahead.clear(); early.clear(); },
    });
  }
  // Сборка движка, чья комната сама умеет терять кадры (d37-core/spec/NET_ENGINE.md §5, d37-net party.rs): она говорит о каждом кадре,
  // можно ли его потерять (третье слово onSend), и такой кадр едет только второй линией, пакетом [2][кадр], без очереди и без досылки.
  // Движок узнаёт о линии (net.quickUp) с первого пакета другой стороны: до этого линия ещё не доказала, что проходит.
  const LOOSE = r => typeof r.h.net.quickUp === 'function';
  const qMine = r => QUICK() ? (LOOSE(r) ? 2 : 1) : undefined, qOf = x => x === 1 || x === 2 ? x : 0;   // в письмах: 1 — знаю вторую линию, 2 — и кадры, которые можно терять
  const isLoose = (r, c) => c.q === 2 && LOOSE(r);
  function quickUp(r, c){
    if (c.told || !c.passes || !c.link || c.dead || !isLoose(r, c)) return;
    c.told = true;
    try { r.h.net.quickUp(c.link); } catch (e) {}
  }
  function secondLine(r, c, pc){
    if (!QUICK()) return;
    try {
      const q = pc.createDataChannel('quick', { negotiated: true, id: QUICK_ID, ordered: false, maxRetransmits: 0 });
      q.binaryType = 'arraybuffer';
      q.onopen = () => { if (isLoose(r, c)) { try { q.send(Uint8Array.of(2)); } catch (e) {} } };   // «слышно?»: пропадёт — его заменит любой пакет
      q.onmessage = e => {
        if (c.dead || room !== r || !c.lines) return;
        const p = new Uint8Array(e.data);
        if (p[0] !== 1 && !(p[0] === 2 && isLoose(r, c))) return;   // чужое; и кадр «можно терять», о котором не договаривались
        c.passes = true; quickUp(r, c);
        if (p[0] === 1) c.lines.fast(p);
        else if (p.length > 1 && c.link) { try { r.h.net.deliver(c.link, p.slice(1)); } catch (er) {} }
      };
      c.quick = q;
    } catch (e) {}
  }
  function sendTo(c, bytes, loose){
    const q = c.quick;
    if (loose && c.told && q && q.readyState === 'open') {
      if (q.bufferedAmount > 65536) return;   // забитой линии старый кадр не нужен
      const p = new Uint8Array(bytes.length + 1); p[0] = 2; p.set(bytes, 1);
      try { q.send(p); } catch (e) {}
      return;
    }
    if (!c.dc || c.dc.readyState !== 'open') return;
    try { c.dc.send(bytes); } catch (e) { return; }
    c.lines.sent(bytes);
  }
  function wire(r, c, dc){
    c.dc = dc;
    dc.binaryType = 'arraybuffer';
    c.lines = twoLines(p => { const q = c.quick; if (!c.q || !q || q.readyState !== 'open' || q.bufferedAmount > 16384) return; try { q.send(p); } catch (e) {} },
      b => { if (r.diag && r.diag.firstMs < 0) r.diag.firstMs = Date.now() - r.diag.at; try { r.h.net.deliver(c.link, b); } catch (er) {} }, () => !!c.link && !c.dead && room === r);
    dc.onopen = () => {
      if (c.dead || room !== r) return;
      if (c.timer) c.timer();
      c.link = r.next++;
      r.links.set(c.link, c);
      if (r.host) { r.known.add(c.tag); if (c.who) r.known.add(c.who); tellHouse(r); }
      try { r.h.net.peerJoined(c.link, c.tag); } catch (e) {}
      c.lines.pump();   // вторая линия могла привезти кадры раньше, чем открылась первая
      quickUp(r, c);
    };
    dc.onmessage = e => { if (!c.dead && room === r) c.lines.sure(new Uint8Array(e.data)); };
    dc.onclose = () => closeConn(r, c, 'closed');
    dc.onerror = () => closeConn(r, c, 'error');
  }
  // место на посреднике берёт каждая его дорога (udp и tcp), а мест на одно имя 12. Сначала просим одну, udp; не сложилось — обе
  function oneWay(list){
    const l = (Array.isArray(list) ? list : []).map(x => { const u = [].concat(x && x.urls || []), k = u.filter(y => !/^turns?:.*transport=tcp/i.test(String(y)) && !/^turns:/i.test(String(y))); return Object.assign({}, x, { urls: k }); }).filter(x => x.urls.length);
    return hasTurn(l) ? l : list;
  }
  // Дорога до посредника (31.12, замер): она зависит от номера порта, с которого страница вышла, и бывает вдвое длиннее соседней — 95 мс и
  // 200 мс с одного компьютера, а между двумя чужими их две. Порт выбирает браузер, внутри одного соединения он один, поэтому начинаем
  // несколько соединений разом: первое, у кого есть место на посреднике, и есть быстрое. Остальные тут же отдают свои места.
  // prep(pc) — свой конец (предложение или ответ) для каждого; письма с адресами копятся, пока его описание не ушло (c.flush)
  const ROADS = 4, ROADS_MS = 3000;
  async function makePc(r, c, prep){
    const cfg = Object.assign({}, await iceFor(c.relay));
    if (c.relay && !c.wide) cfg.iceServers = oneWay(cfg.iceServers);
    if (r.diag) { r.diag.policy = c.relay ? 'relay' : 'direct'; r.diag.turn = turnSrc(cfg.iceServers); r.diag.turnOk = !!cfg.ok; }
    if (c.relay && !cfg.ok) { closeConn(r, c, 'relay'); return null; }
    const n = c.relay && !c.wide ? ROADS : 1, tries = [];
    let won = null, first = null; const race = new Promise(res => { first = res; });
    for (let i = 0; i < n; i++) { const t = road(r, c, cfg, no => { if (n > 1 && (!no || tries.length === n && tries.every(x => x.crowd))) first(no ? null : t); }); tries.push(t); }
    const ready = tries.map(t => Promise.resolve(prep(t.pc)).then(x => { t.made = x; }, e => { t.bad = e; }));
    if (n > 1) {
      let stop = null; const late = new Promise(res => { stop = patience(ROADS_MS, res); });
      won = await Promise.race([race, late]) || null; stop();
    }
    if (!won) won = tries[0];
    c.pc = won.pc; await ready[tries.indexOf(won)];
    for (const t of tries) if (t !== won) { t.off = true; try { t.pc.close(); } catch (e) {} }
    if (won.bad) throw won.bad;
    if (c.dead) { try { won.pc.close(); } catch (e) {} return null; }
    if (won.crowd) won.full();
    c.flush = won.flush;
    return won.pc;
  }
  // одна дорога: соединение, его письма и отказы. found — у него есть место на посреднике
  function road(r, c, cfg, found){
    const pc = new RTCPeerConnection({ iceServers: cfg.iceServers || [], iceTransportPolicy: c.relay ? 'relay' : 'all' });
    const t = { pc, off: false, crowd: false, wait: [], made: null, bad: null };
    const post = x => { if (t.wait) t.wait.push(x); else sigSend(r, c.tag, 'ice', x); };
    t.flush = () => { const l = t.wait || []; t.wait = null; l.forEach(post); };
    t.full = () => { c.crowd = true; if (r.diag) r.diag.crowd = (r.diag.crowd || 0) + 1; if (r.host && !c.link) sigSend(r, c.tag, 'crowd', null, { n: c.no }); };
    pc.onicecandidate = ev => {
      if (t.off) return;
      if (!ev.candidate) return;
      const ty = / typ (host|srflx|prflx|relay)/.exec(ev.candidate.candidate || '');
      if (ty && r.diag) r.diag.cands[ty[1]]++;
      if (c.relay && !/ typ relay/.test(ev.candidate.candidate || '')) return;   // как в звонках: свой адрес не отдаём никогда
      post(ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate);
      found();
    };
    // посредник отказал в месте (486 — кончились на этом пропуске, 508 — на всём посреднике): это не «сеть не пропустила»
    pc.onicecandidateerror = ev => { if (t.off || !ev || ev.errorCode !== 486 && ev.errorCode !== 508) return; t.crowd = true; if (c.pc === pc) t.full(); else found(true); };
    // оборвалось (вкладку закрыли, пропала сеть): ждём 5 с — вернулось ли, иначе соединение закрыто (движок узнаёт peerLeft)
    pc.onconnectionstatechange = () => { const cs = pc.connectionState; if (t.off || c.pc !== pc) return; if (c.dropT) c.dropT(); if (cs === 'failed' || cs === 'closed') closeConn(r, c, cs); else if (cs === 'disconnected') c.dropT = patience(5000, () => { if (pc.connectionState === 'disconnected') closeConn(r, c, 'lost'); }); };
    return t;
  }
  // к хозяину (вход; или к новому хозяину после переезда — migr)
  async function connect(r, to, migr){
    if (!TAG_RE.test(to) || to === tag) return;
    const old = r.conns.get(to); if (old && !old.dead) return;
    const c = { tag: to, migr: !!migr, relay: true, link: 0, cands: [], knock: true, n: r.dials = (r.dials || 0) + 1 };
    c.wide = r.wide === true || !!migr && r.wideSeen === true;   // к новому хозяину второй раз не звонят: кому раньше нужны были обе дороги, просит обе сразу
    r.conns.set(to, c);
    c.timer = patience(migr ? CONNECT_MS : KNOCK_MS, () => closeConn(r, c, 'timeout'));
    // сначала «тук-тук»: правило адреса нужно до соединения, а данные другой стороны (друг? 18+? скрыт?) приходят в ответе
    const knock = () => { if (c.dead || !c.knock) return; sigSend(r, to, 'knock', null, { info: pubInfo() }); c.again = patience(KNOCK_AGAIN, knock); };   // письма канала могут теряться
    knock();
  }
  async function offer(r, c, info){
    c.knock = false;
    if (c.timer) c.timer();
    c.timer = patience(CONNECT_MS, () => closeConn(r, c, 'timeout'));   // на само соединение — свой полный срок
    c.relay = (await policyFor(info)) === 'relay';
    if (c.dead) return;
    const lines = new Map();
    const pc = await makePc(r, c, async pc => { lines.set(pc, pc.createDataChannel('room', { ordered: true })); const o = await pc.createOffer(); await pc.setLocalDescription(o); }); if (!pc || c.dead) return;
    wire(r, c, lines.get(pc));
    secondLine(r, c, pc);
    const o = pc.localDescription;
    sigSend(r, c.tag, 'offer', { type: o.type, sdp: o.sdp }, { info: pubInfo(), n: c.n, q: qMine(r), wide: c.wide || undefined });
    c.flush();
  }
  async function onSig(r, d){
    if (d && d.t === 'who' && d.to === '*' && r.host && lob.mine && lob.mine.code === r.code && TAG_RE.test(String(d.from || '')) && d.from !== tag) { sigSend(r, String(d.from), 'here', wireEntry(lob.mine)); return; }
    if (d && d.t === 'house' && d.to === '*' && String(d.from || '') === r.hostTag) { hearHouse(r, d.d); return; }
    if (!d || typeof d !== 'object' || d.to !== tag || !TAG_RE.test(String(d.from || '')) || d.from === tag) return;
    const from = String(d.from);
    if (d.t === 'here') { const e = entry(d.d); if (e && r.host && r.onTwin && e.code === r.code && e.game === r.game && e.host === from) { r.onTwin(e); return; } if (e && !r.host && !r.here && e.code === r.code && e.game === r.game && e.host === from) { r.here = e; for (const w of [...lob.waiters]) w(); } return; }
    if (d.t === 'knock') { sigSend(r, from, 'info', null, { info: pubInfo() }); return; }
    if (d.t === 'info') {
      const asks = r.whois.get(from); if (asks) asks(uidOf(d.info));
      const c = r.conns.get(from); if (!c || !c.knock || c.dead || c.asked) return;
      c.asked = true;   // «тук-тук» мог уйти дважды, ответов тогда два
      if (await blockedBy(d.info)) { if (c.dead || room !== r) return; barred.add(r.code); if (!c.migr) { r.failed = 'blocked'; setCause(r, 'blocked'); } closeConn(r, c, c.migr ? 'blocked' : ''); return; }
      if (!c.dead && room === r) await offer(r, c, d.info);
      return;
    }
    if (d.t === 'offer' && d.d && d.d.type === 'offer' && typeof d.d.sdp === 'string' && d.d.sdp.length < 20000) {
      // принимаем всегда (во время переезда хозяина нас могут позвать раньше, чем движок решил, что хозяин теперь мы)
      // заблокированному отказ без причины: что его заблокировали, ему не говорим
      const early = []; r.asking.set(from, early);   // его адреса приходят, пока мы смотрим список: сохраняем
      const no = r.host ? await gate(r, from, d.info) : await blockedBy(d.info) ? 'busy' : '';
      if (room !== r) return;
      if (no) { r.asking.delete(from); sigSend(r, from, 'nope', no); return; }
      const old = r.conns.get(from); if (old) closeConn(r, old, '');
      if (r.links.size >= 15) return;
      const c = { tag: from, relay: (await policyFor(d.info)) === 'relay', link: 0, cands: early, q: qOf(d.q), who: mark(r, uidOf(d.info)), wide: d.wide === true, no: d.n };
      if (c.wide) r.wideSeen = true;
      if (r.asking.get(from) === early) r.asking.delete(from);
      r.conns.set(from, c);
      c.timer = patience(HOST_MS, () => closeConn(r, c, 'timeout'));
      const pc = await makePc(r, c, async pc => { await pc.setRemoteDescription({ type: 'offer', sdp: d.d.sdp }); await pc.setLocalDescription(await pc.createAnswer()); });
      if (!pc || c.dead) { sigSend(r, from, 'nope', c.relay ? 'relay' : 'busy'); return; }
      pc.ondatachannel = ev => { if (ev.channel && ev.channel.label === 'room') wire(r, c, ev.channel); };
      if (c.q) secondLine(r, c, pc);
      for (const x of c.cands.splice(0)) { if (c.relay && x.candidate && !/ typ relay/.test(x.candidate)) continue; try { await pc.addIceCandidate(x); } catch (e) {} }
      const ans = pc.localDescription;
      sigSend(r, from, 'answer', { type: ans.type, sdp: ans.sdp }, { info: pubInfo(), n: d.n, q: c.q ? qMine(r) : undefined });
      c.flush();
    } else if (d.t === 'answer' && d.d && d.d.type === 'answer' && typeof d.d.sdp === 'string' && d.d.sdp.length < 20000) {
      const c = r.conns.get(from); if (!c || !c.pc || c.dead) return;
      if (d.n !== undefined && d.n !== c.n) return;   // ответ на прошлый звонок (старая страница хозяина номера не шлёт)
      if (c.timer && !c.link) { c.timer(); c.timer = patience(CONNECT_MS, () => closeConn(r, c, 'timeout')); }   // ответ пришёл — срок на само соединение сначала
      c.q = qOf(d.q);   // хозяин знает вторую линию
      await c.pc.setRemoteDescription({ type: 'answer', sdp: d.d.sdp });
      for (const x of c.cands.splice(0)) { try { await c.pc.addIceCandidate(x); } catch (e) {} }
    } else if (d.t === 'ice' && d.d && typeof d.d === 'object') {
      const early = r.asking.get(from), c = r.conns.get(from); if (!early && (!c || c.dead)) return;
      const cand = { candidate: String(d.d.candidate || '').slice(0, 600), sdpMid: d.d.sdpMid == null ? null : String(d.d.sdpMid).slice(0, 16), sdpMLineIndex: d.d.sdpMLineIndex == null ? null : num(d.d.sdpMLineIndex, 16) };
      if (early) { if (early.length < 64) early.push(cand); return; }
      if (c.relay && cand.candidate && !/ typ relay/.test(cand.candidate)) return;
      if (c.pc && c.pc.remoteDescription) { try { await c.pc.addIceCandidate(cand); } catch (e) {} } else c.cands.push(cand);
    } else if (d.t === 'crowd') {   // мест на посреднике не хватило хозяину: гость скажет это своими словами и позвонит ещё
      const c = r.conns.get(from); if (c && !c.link && d.n === c.n) c.crowd = true;
    } else if (d.t === 'nope') {
      const c = r.conns.get(from);
      if (c && c.link && d.d === 'out' && from === r.hostTag) { setCause(r, 'out'); closeConn(r, c, ''); return; }
      if (c && !c.link) { if (d.d === 'relay') c.relay = true; closeConn(r, c, ['out', 'friends', 'shut'].includes(d.d) ? d.d : 'nope'); }
    }
  }
  function myEntry(r, patch){
    const m = Object.assign({}, lob.mine || {}, r.meta || {}, patch || {});
    return { code: r.code, game: r.game, host: tag, name: cleanName(m.name || ''), vis: visOk(r.game, VISES.includes(r.meta && r.meta.vis) ? r.meta.vis : VISES.includes(m.vis) ? m.vis : 'open'), n: num(m.n, 99) || 1, max: num(m.max, 16) || 16, ages: m.ages === 'kids' ? 'kids' : 'all', v: r.build || '', ch: r.chan === 'preview' ? 'preview' : 'stable', at: Date.now(), map: mapStr(m.map) };
  }
  function becameHost(r){
    if (r.host) return;
    r.host = true;
    const old = lob.rows.get(r.code) || r.here;
    r.hostTag = tag; r.known.add(tag);
    if (r.house) r.meta = Object.assign({}, r.meta || {}, { vis: r.house });
    lob.mine = myEntry(r, old ? { name: old.name, vis: old.vis, max: old.max, ages: old.ages, n: Math.max(1, old.n - 1) } : {});
    lobTrack(true);
  }

  // Движок отдал комнату другому (мой компьютер не успевает или хозяин выбрал его сам). Раньше страница и дальше звала себя хозяином:
  // на «кто хозяин» отвечали двое, и третий игрок попадал к прежнему, у которого комнаты уже нет (27.12)
  function stoppedHosting(r){
    if (!r.host) return;
    const mine = lob.mine && lob.mine.code === r.code ? lob.mine : null;
    r.house = visNow(r); r.host = false;
    if (mine) { r.here = mine; lob.mine = null; lobTrack(true); }
  }

  // ═══ Наружу (join.js зовёт, когда нет сервера игр) ═══
  // t: { game, code }; o: { host, meta: { name, vis, max, ages }, toast(text) }
  // lane N (N3): сборка, которая выложена СЕЙЧАС (build.json без кэша) — открытая вкладка могла остаться на старой после выкладки
  async function liveBuild(base){
    if (root.__d37P2PLiveBuild) return root.__d37P2PLiveBuild();   // тест: «выложенная» сборка
    try { const x = await fetch(String(base || '/d37/') + 'build.json', { cache: 'no-store' }); const b = x.ok ? await x.json() : null; return b && BUILD_RE.test(String(b.id || '')) ? String(b.id) : ''; } catch (e) { return ''; }
  }
  // перезагрузка к сборке хозяина — не чаще раза на комнату и сборку за 2 минуты (никаких петель)
  const RELOAD_KEY = 'd37p2p_reload';
  function reloadOnce(code, v){
    try {
      const o = JSON.parse(sessionStorage.getItem(RELOAD_KEY) || 'null');
      if (o && o.code === code && o.v === v && Date.now() - o.at < 120000) return false;
      sessionStorage.setItem(RELOAD_KEY, JSON.stringify({ code, v, at: Date.now() }));
      return true;
    } catch (e) { return false; }
  }
  const doReload = () => { try { if (root.__d37P2PReload) root.__d37P2PReload(); else location.reload(); } catch (e) {} };
  async function enter(h, t, o){
    o = o || {};
    if (!h || !h.net || typeof h.net.ok !== 'function' || !h.net.ok()) { o.toast && o.toast(CAUSE_TEXT.engine); last = Object.assign(newDiag({ game: t && t.game, host: !!o.host }), { cause: 'engine' }); if (JOIN_DIAG) report('engine', diagLine(last)); return false; }
    if (!gameOk(t.game) || !CODE_RE.test(t.code)) return false;
    leave();
    let build = '', base = '', chan = 'stable';
    // 31.12: сборка — та, что уже запущена (hub.js), а не спрошенная заново: на занятом компьютере второй ответ не успевал, страница называла себя
    // старой сборкой, и человек оставался во дворе один
    const ran = root.D37Hub && root.D37Hub._st || {};
    if (BUILD_RE.test(String(ran.ranId || '')) && !o.build) { build = ran.ranId; base = ran.ranAt || ''; chan = ran.ranPreview ? 'preview' : 'stable'; }
    else try { const g = root.D37Hub && root.D37Hub.resolveGame ? await root.D37Hub.resolveGame(t.game) : null; build = String(g && g.build && g.build.id || ''); base = String(g && g.base || ''); chan = g && g.channel === 'preview' ? 'preview' : 'stable'; if (o.build) build = String(o.build); /* flat: своя маленькая программа */ } catch (e) {}
    const r = { h, game: t.game, code: t.code, host: !!o.host, conns: new Map(), links: new Map(), asking: new Map(), known: new Set(), out: new Map(), whois: new Map(), house: '', hostTag: o.host ? tag : '', next: 1, build: BUILD_RE.test(build) ? build : '', base, chan, meta: o.meta || null, toast: o.toast, hop: !!o.hop, onFail: o.onFail, sigOk: false, sigQ: [], failed: '' };
    r.diag = newDiag(r);
    last = r.diag;
    room = r;
    lobbyOpen();
    r.sig = sigOpen(r);
    if (root.D37Phone && root.D37Phone.blocks) root.D37Phone.blocks().catch(() => {});   // к первому гостю список уже здесь
    if (!r.sig || !lob.ch) { r.failed = 'nosig'; setCause(r, 'nosig'); room = null; return false; }
    h.net.onSend((link, bytes, loose) => { const c = r.links.get(link); if (c) sendTo(c, bytes, loose === true); });
    h.net.onEvent(ev => {
      if (room !== r || !ev) return;
      if (r.diag && ev.ev && ev.ev !== 'send') r.diag.net = String(ev.ev).slice(0, 16);
      if (ev.ev === 'connect' && TAG_RE.test(String(ev.tag || ''))) { if (r.diag) r.diag.migrations++; r.hostTag = String(ev.tag); connect(r, String(ev.tag), true).catch(e => report('connect', e && e.message)); }
      else if (ev.ev === 'role' && ev.role === 'host') becameHost(r);
      else if (ev.ev === 'role' && ev.role === 'member') stoppedHosting(r);
      // lane N (N2): мир разошёлся — движок хозяина прислал свежий снимок, игра идёт дальше (никого не выкидываем)
      else if (ev.ev === 'resynced') { if (r.diag) r.diag.resyncs++; say(r, '🔄 Мир выровнен по хозяину'); }
      else if (ev.ev === 'resync') { if (r.diag) r.diag.resyncs++; }
      else if (ev.ev === 'closed') { const k = causeOf(ev.why); if (r.diag && r.diag.cause) r.diag.cause = ''; setCause(r, k); }
    });
    // lane N (N4): общий мир (o.world) — мир считает движок хозяина (хозяин-авторитет), друзья — обычные клиенты
    const hostNow = () => {
      if (o.world) {
        if (!(h.net.worldOk && h.net.worldOk())) { r.failed = 'engine'; setCause(r, 'engine'); room = null; return false; }
        h.net.hostWorld(netGame(t.game), t.code, '', tag);
      } else h.net.host(netGame(t.game), t.code, '', tag);
      lob.mine = myEntry(r, Object.assign({ n: 1 }, o.world ? { vis: 'code', max: 4 } : {}, r.meta || {}));
      if (lob.ok) lobTrack(true);
      return true;
    };
    if (r.host) return hostNow();
    // открытая — в списке, остальные отвечают сами; кто раньше (хозяин со старой страницей отвечать не умеет, но его комната в списке)
    const ms = o.world ? 5000 : o.ask || 8000, ways = [askHost(r, ms)].concat(openOk(t.game) ? find(t.code, ms) : []);
    const e = await new Promise(res => { let n = ways.length; for (const w of ways) w.then(v => { if (v || !--n) res(v || null); }); });
    if (room !== r) return false;
    // общий мир по ссылке, а хозяина ещё нет: этот игрок и есть хозяин (тот, кто позвал, открывает ссылку первым)
    if (!e && o.world) { r.host = true; r.diag.role = 'host'; return hostNow(); }
    if (!e) { r.failed = 'missing'; setCause(r, 'missing'); return false; }
    r.diag.buildHost = e.v || '';
    if (e.v && r.build && e.v !== r.build) {
      // lane N (N3): у кого старая сборка? Выложенная сейчас = хозяйская → старая у меня: перезагружаюсь к ней (комнаты не сохраняют
      // мир — сохранять нечего; адрес /hub/play/<игра>/<КОД> вернёт в эту же комнату). Выложенная = моя → старая у хозяина.
      const live = await liveBuild(r.base);
      if (room !== r) return false;
      if (live && live === e.v && reloadOnce(t.code, e.v)) {
        r.failed = 'reload'; r.diag.cause = 'reload';
        say(r, '⬆ Обновляем игру до версии хозяина…');
        if (JOIN_DIAG) report('reload', diagLine(r.diag));
        setTimeout(doReload, 600);
        return false;
      }
      r.failed = 'version';
      setCause(r, live && live === r.build ? 'host_old' : 'version');
      return false;
    }
    if (e.n >= e.max) { r.failed = 'full'; setCause(r, 'full'); return false; }
    r.hostTag = e.host; r.house = e.vis;
    h.net.join(netGame(t.game), t.code, '', tag, e.host);
    await connect(r, e.host, false);
    return true;
  }
  // presence движка (игроков, кто может войти) → запись в списке, если я хозяин
  function presence(cur){
    const r = room; if (!r || !r.host || !cur || cur.session !== r.code) return;
    const next = myEntry(r, { n: cur.n, max: cur.max, vis: cur.vis });
    const was = lob.mine;
    lob.mine = next;
    if (!was || was.n !== next.n || was.max !== next.max || was.vis !== next.vis || was.name !== next.name) lobTrack(false);
  }
  function meta(m){
    const r = room; if (!r) return;
    const was = visNow(r);
    r.meta = Object.assign({}, r.meta || {}, m || {});
    if (r.host) { lob.mine = myEntry(r); lobTrack(visNow(r) !== was); tellHouse(r); }   // кто может войти — в списке сразу
  }
  // 31.12: я только что открыл комнату, а с тем же кодом её мог открыть и другой (двое пришли к полной комнате разом). Спрашиваем ещё полминуты;
  // нашёлся — fn(его запись, чья метка раньше: true — его)
  function twin(fn){
    const r = room; if (!r || !r.host) return;
    r.onTwin = e => fn(e, e.host < tag);
    let n = 0; const ask = () => { if (room !== r || !r.host || n++ > 5) { r.onTwin = null; return; } sigSend(r, '*', 'who', null); patience(5000, ask); };
    ask();
  }
  function leave(){
    const r = room; if (!r) return;
    room = null;
    for (const c of [...r.conns.values()]) closeConn(r, c, '');
    if (r.sig) unsub(r.sig);
    if (lob.mine) { lob.mine = null; lobTrack(true); }
  }
  function state(){
    const r = room;
    return r ? { code: r.code, host: r.host, here: r.here || null, failed: r.failed, links: r.links.size, conns: [...r.conns.values()].map(c => ({ tag: c.tag, open: !!c.link, relay: !!c.relay, two: !!(c.q && c.quick && c.quick.readyState === 'open'), saved: c.lines ? c.lines.saved : 0 })), diag: r.diag } : null;
  }

  root.D37JoinP2P = { putOut, newMatch, whoIs, wait, judge, pubInfo, vis: () => room ? room.host ? visNow(room) : room.house || '' : '', on: ON, tag, openOk, p2pPolicy, meInfo, list, find, gameOf, quick, enter, presence, meta, leave, state, twin, newCode, relayOk, RELAY_NOTE, CAUSE_TEXT, causeOf, diag: () => last, diagLine: () => diagLine(last), get lobby(){ return lob; } };
})();
