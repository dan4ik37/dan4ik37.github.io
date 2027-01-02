// ═══════════════════════════════════════
//  🚪 ОБЩЕЕ МЕНЮ ПЕРЕД ИГРОЙ (владелец 25.12: «не очень удобно, что сразу везде начинает — нужно сделать одно общее меню красивое
//  перед созданием мира, а не просто запуск»). Одно на все режимы движка.
// ═══════════════════════════════════════
// Экраны (адреса раздаёт js/features/hub.js render → D37Entry.takes):
//   /hub/mode/<страница>             — страница игры: кадр, «Играть с людьми», «Своя комната», «Один, с ботами», друзья, открытые комнаты
//   /hub/mode/<страница>/new         — своя комната: название, кто войдёт, сколько мест
//   /hub/mode/e-play[/new], e-creative — свои миры: продолжить любой, новая планета
//   /hub/party/<группа>/<игра>       — ожидание: кто пришёл, позвать ещё, «Начать»; по этой же ссылке приходят друзья
//   в самой игре — панель «Комната» (Esc, ⏸, 👥): кто внутри, позвать, хозяину — кто может войти. Матч в сети она не останавливает.
// Про игру здесь ничего не написано: название, слова, кадры — D37Hub2.ENGINE, список режимов движка — js/core/engine-games.js, кого можно
// впускать и сколько мест — D37Join. Новый режим движка получает эти экраны сам. Чего режим или движок не умеет, того на экране нет.
// Комнаты, вход, группа «Идём вместе» — js/features/join.js (второй копии здесь нет); друзья и приглашения — телефон (phone.js).
// Комната живёт в браузере хозяина и появляется, когда у него открылась игра, поэтому ждут в группе: «Начать» открывает комнату,
// остальные попадают в неё сами. Чужой текст (ники, названия) — только textContent. Откат — ENTRY_MENU = false (js/core/config.js).
// Проверка: node scripts/entry-e2e.cjs
(() => {
  'use strict';
  const root = window, doc = document;
  if (root.D37Entry) return;
  const LIST = Array.isArray(root.D37_ENGINE_GAMES) ? root.D37_ENGINE_GAMES : [];
  const ON = () => { try { return typeof ENTRY_MENU !== 'undefined' && !!ENTRY_MENU && !!(root.D37Hub2 && root.D37Mode && root.D37Join); } catch (e) { return false; } };
  const J = () => root.D37Join, P = () => root.D37Phone || null;
  const me = () => { try { return typeof currentUser !== 'undefined' && currentUser ? currentUser : null; } catch (e) { return null; } };
  const mask = () => root.D37Streamer && D37Streamer.on();
  const myNick = () => { try { return String(mask() && D37Streamer.nick() || (currentProfile && currentProfile.nick) || '').slice(0, 20); } catch (e) { return ''; } };
  const go = (href, o) => { if (root.D37Route) D37Route.go(href, o); else location.href = href; };
  const abs = href => { try { return D37Route.abs(href); } catch (e) { return location.origin + href; } };
  const toast = t => { try { root.D37Hub._ui.toast(t); } catch (e) {} };
  const ss = { get(k){ try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set(k, v){ try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c);
  // el('div', 'класс', дети…): строка — всегда текст
  const el = (tag, cls, ...kids) => { const e = doc.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k != null && k !== false) e.append(k); return e; };
  const ic = name => (root.D37Ic ? root.D37Ic(name) : '');
  const btn = (cls, icon, text, on, sub) => {
    const b = el('button', 'ent-btn' + (cls ? ' ' + cls : ''), icon ? ic(icon) : null, el('span', '', text, sub ? el('small', '', sub) : null));
    b.type = 'button'; if (on) b.addEventListener('click', on); return b;
  };
  const link = (cls, icon, text, href, sub) => { const a = el('a', 'ent-btn' + (cls ? ' ' + cls : ''), icon ? ic(icon) : null, el('span', '', text, sub ? el('small', '', sub) : null)); a.href = href; a.dataset.nomini = '1'; return a; };
  const sub = (b, t) => { const s = b.querySelector('small'); if (s && s.textContent !== t) s.textContent = t; };
  // пустое место: что случилось и ОДНА кнопка, что делать
  const empty = (text, label, on) => el('div', 'ent-empty', el('p', '', text), btn('ent-s', '', label, on));

  // ═══ Паспорт режима: всё, что экранам нужно знать об игре ═══
  function passport(page){
    const t = root.D37Hub2.ENGINE[page], it = t && root.D37Hub2.item(page);
    if (!it) return null;
    const g = LIST.find(x => x.page === page) || null, join = g && J().ON() && J().GAMES[g.id] ? g.id : '';
    const [title, tag] = String(t.title).split(' — ');
    const vis = join ? J().visChoices(join).map(([v, label, hint]) => ({ v, label: label.replace(/^[^\p{L}]+/u, ''), hint: hint.replace(/^[^\p{L}]+/u, '') })) : [];
    return { page, game: g ? g.id : '', join, title, tag: tag || '', desc: (g && !t.desc ? g.about : t.desc || t.tag) || '', pics: [t.pic || t.shot, ...(t.more || [])].filter(p => p && !p.startsWith('img/games/')) /* там открытки с надписями для соцсетей, а не кадры */, g: t.g || '',
      solo: it.play + (g ? '/v-solo' : ''), base: it.play, max: join ? J().GAMES[join].max : 1, vis, open: vis.some(x => x.v === 'open'), rec: g ? g.id : '',
      picks: (g && g.picks || []).filter(p => p[2]), teams: g && g.teams || [], alone: t.alone || '', seats: t.seats || 8, looks: g && g.looks || [], opts: g && g.opts || [] };   // описание самого режима (games.json сборки); карта без сцены странице не по силам
  }
  const byGame = game => { const g = LIST.find(x => x.id === game); return g ? passport(g.page) : null; };
  // свои миры (главный и творческий): страница та же, вместо комнат — миры. Общая планета (ROOMS_ON.world) выключена: включат — её вход
  // пока на прежней странице, поэтому тогда экран не берём
  const WORLDS = new Set(['e-play', 'e-creative']), shared = () => { try { return !!root.D37Hub.sharedOn(); } catch (e) { return false; } };
  function takes(parts){
    if (!ON()) return false;
    if (parts[0] === 'mode') return !(parts[1] === 'e-play' && shared()) && !!passport(parts[1]);
    if (parts[0] === 'party') return /^[a-z0-9]{8}$/.test(parts[1] || '') && (!parts[2] || !!(byGame(parts[2]) || {}).join);
    return false;
  }

  // ═══ Общее для экранов ═══
  let run = 0;   // номер открытого экрана: старые таймеры и ответы сами сдаются
  function every(ms, screen, fn){ const t = setInterval(() => { if (!screen.isConnected) { clearInterval(t); return; } if (!doc.hidden) fn(); }, ms); }
  function frame(host, m, cls, back, backText){
    host.textContent = '';
    const pic = el('div', 'ent-bg'), s = el('main', 'ent ' + cls, pic);
    if (m.g) pic.style.background = m.g;
    m.pics.slice(0, cls.includes('ent-game') ? 4 : 1).forEach((src, i) => {
      const im = new Image(); im.alt = ''; im.decoding = 'async'; if (i) im.loading = 'lazy';
      im.onload = () => { if (!i) im.classList.add('on'); }; im.onerror = () => im.remove(); im.src = '/' + src; pic.append(im);
    });
    const b = el('a', 'ent-back', '← ' + backText); b.href = back;
    s.append(b); host.append(s);
    return s;
  }
  const VIS_IC = { open: 'globe', friends: 'users', code: 'lock' };
  // «кто может войти» — один и тот же выбор до игры, в ожидании и в самой игре
  function visPick(m, cur, on){
    const box = el('div', 'ent-vis'), row = el('div', 'ent-seg'), hint = el('p', 'ent-dim', '');
    row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', 'Кто может войти'); hint.setAttribute('aria-live', 'polite');
    const paint = v => { for (const b of row.children) { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-checked', String(b.dataset.v === v)); } hint.textContent = (m.vis.find(x => x.v === v) || {}).hint || ''; };
    for (const x of m.vis) { const b = btn('', VIS_IC[x.v], x.label, () => { paint(x.v); on(x.v); }); b.setAttribute('role', 'radio'); b.dataset.v = x.v; row.append(b); }
    paint(cur); box.append(row, hint); box.set = paint;
    return box;
  }

  // ═══ Друзья: кто где, «Войти» к нему или «Позвать» ═══
  async function friends(game){
    const p = P();
    if (!me()) return { why: 'guest', rows: [] };
    if (!p || !p.friends || !p.friendStatus) return { why: 'off', rows: [] };
    let ids = [], st = new Map();
    try { ids = ((await p.friends(false)) || {}).list || []; ids = ids.slice(0, 200); if (ids.length) st = await p.friendStatus(ids); } catch (e) { return { why: 'off', rows: [] }; }
    if (!ids.length) return { why: 'none', rows: [] };
    const rows = ids.map(id => {
      const s = st.get(id), a = (s && s.online && s.a) || null, d = a && a.d;
      let to = null; try { to = a && J().joinTarget(a); } catch (e) {}
      const here = !!(d && d.g === game);
      const text = !a ? 'Не в сети' : here ? 'Играет здесь, ' + d.n + ' из ' + d.m : String(p.actText ? p.actText(a) : 'На сайте').replace(/^[^\p{L}]+/u, '') || 'На сайте';
      return { id, prof: p.prof(id) || {}, nick: String((p.prof(id) || {}).nick || 'друг').slice(0, 24), on: !!a, here, code: d ? d.c : '', to: to && to.href, text };
    });
    const was = root.D37People ? root.D37People.mates() : new Map(), min = r => (was.get(r.id) || { min: 0 }).min;   // при прочих равных — с кем чаще играешь
    rows.sort((x, y) => (y.here - x.here) || (!!y.to - !!x.to) || (y.on - x.on) || (min(y) - min(x)) || x.nick.localeCompare(y.nick));
    return { why: '', rows };
  }
  function face(nick, prof, on, size){
    const a = el('span', 'ent-av' + (on ? ' on' : ''));
    if (P() && P().avatar) a.innerHTML = P().avatar(prof || null, nick, size || 40); else a.textContent = nick.slice(0, 1);   // avatar сам экранирует ник
    a.setAttribute('aria-hidden', 'true');
    return a;
  }
  const asked = new Set();   // кого уже позвали в эту группу: «группа:человек»
  // o: { game, join: показывать «Войти», call(человек) — позвать, key — группа, room — код комнаты, где мы уже играем }
  function friendsBox(o){
    const box = el('div', 'ent-frs'); let all = false;
    const paint = r => {
      if (r.why === 'guest') { box.replaceChildren(empty('Войди, и здесь будут твои друзья: кто во что играет и к кому можно зайти.', 'Войти', () => root.openGlobalAuth && openGlobalAuth())); return; }
      if (r.why === 'none') { box.replaceChildren(empty('Друзей пока нет.', 'Найти друзей', () => { try { P().open('friends'); } catch (e) {} })); return; }
      if (r.why) { box.replaceChildren(empty('Список друзей сейчас не загрузился.', 'Повторить', load)); return; }
      const list = all ? r.rows : r.rows.slice(0, 6);
      box.replaceChildren(...list.map(f => {
        const nick = el('button', 'ent-nick', f.nick); nick.type = 'button'; nick.dataset.miniUid = f.id; nick.dataset.miniNick = f.nick;
        const row = el('div', 'ent-fr' + (f.here ? ' here' : ''), face(f.nick, f.prof, f.on), el('div', '', nick, el('small', '', f.text)));
        if (o.join && f.to) row.append(link('ent-s' + (f.here ? ' ent-pri' : ''), '', 'Войти', f.to));
        else if (o.room && f.code === o.room) row.append(el('span', 'ent-asked', 'Здесь'));
        else if (o.call) {
          const k = o.key + ':' + f.id;
          if (asked.has(k)) row.append(el('span', 'ent-asked', 'Позван'));
          else { const b = btn('ent-s', '', 'Позвать', async () => { b.disabled = true; if (await o.call(f)) { asked.add((o.key || '') + ':' + f.id); if (b.isConnected) b.replaceWith(el('span', 'ent-asked', 'Позван')); } else b.disabled = false; }); row.append(b); }
        }
        return row;
      }));
      if (r.rows.length > list.length) box.append(btn('ent-s ent-more', '', 'Все друзья: ' + r.rows.length, () => { all = true; paint(r); }));
    };
    const load = async () => { const r = await friends(o.game); if (box.isConnected) paint(r); };
    box.load = load;
    return box;
  }
  const partyHref = (id, game) => '/hub/party/' + id + '/' + game;
  // позвать друга в группу: сообщение со ссылкой в личку (тот же путь и те же правила возраста, что у «Позвать» в телефоне)
  async function call(m, url, f){
    const p = P(), text = '🎮 Заходи ко мне в «' + m.title + '»! ' + url;
    try { const no = root.D37Age && D37Age.contact ? await D37Age.contact(f.id) : null; if (no) { toast(D37Age.kidMsg ? D37Age.kidMsg(no) : 'Этому игроку написать нельзя'); return false; } } catch (e) {}
    if (p && p.sendDm) return !!(await p.sendDm(f.id, text));
    await copy(url, 'Ссылка скопирована, отправь её сообщением'); try { p.open('msgs/' + f.id); } catch (e) {}
    return true;
  }
  async function copy(text, okText){ try { await navigator.clipboard.writeText(text); toast(okText); } catch (e) { toast(text); } }

  // ═══ Комнаты этой игры: общий список и комнаты друзей, которых в нём нет ═══
  async function rooms(m){
    const [l, fr] = await Promise.all([J().list(m.join).catch(() => null), J().friendsIn().catch(() => new Map())]);
    if (!l) return null;
    const out = l.map(r => Object.assign({}, r, { mates: (fr.get(r.code) || {}).nicks || [] }));
    for (const [code, x] of fr) if (x.g === m.join && !out.some(r => r.code === code) && !(x.v === 'o' && !m.open)) out.push({ game: x.g, id: '', code, vis: x.v === 'o' ? 'open' : 'friends', players: x.n, max: x.m, name: 'Комната ' + x.nicks[0], full: x.n >= x.m, mates: x.nicks });
    return out.sort((a, b) => (b.mates.length - a.mates.length) || (a.full - b.full) || (b.players - a.players));
  }
  function seats(n, max){ const s = el('span', 'ent-seats' + (max > 8 ? ' many' : '')); for (let i = 0; i < Math.min(max, 16); i++) s.append(el('i', i < n ? 'f' : '')); s.setAttribute('aria-hidden', 'true'); return s; }
  function roomRow(m, r){
    const who = r.mates.length ? 'Здесь ' + r.mates.slice(0, 2).join(', ') + (r.mates.length > 2 ? ' и ещё ' + (r.mates.length - 2) : '') : r.wait ? 'Собираются, матч ещё не начался' : r.ages === 'kids' ? 'Только до 18' : r.vis === 'friends' ? 'Для друзей' : 'Войти могут все';
    const d = el('div', 'ent-room' + (r.mates.length ? ' here' : ''), el('div', '', el('b', '', r.name || 'Комната'), el('small', '', who), el('span', 'ent-cnt', seats(r.players, r.max), r.players + ' из ' + r.max)));
    if (r.wait && !r.full) d.append(link('ent-s', '', 'Войти', partyHref(r.party, r.game)));
    else if (r.full || !(r.id || r.code)) { const b = btn('ent-s', '', 'Мест нет'); b.disabled = true; d.append(b); }
    else d.append(link('ent-s', '', 'Войти', '/hub/play/' + r.game + '/' + (r.id ? 's-' + r.id : r.code)));
    return d;
  }

  // ═══ 1. Страница игры ═══
  function gamePage(host, m){
    const my = ++run, s = frame(host, m, 'ent-game', '/hub', 'Игры'), newHref = '/hub/mode/' + m.page + '/new';
    try { doc.title = m.title + ' — играть онлайн | Dan4ik37'; } catch (e) {}
    const live = el('span', 'ent-live'); live.hidden = true;
    const meta = el('div', 'ent-meta', live, el('span', '', m.join ? 'до ' + m.max + ' ' + plural(m.max, 'игрока', 'игроков', 'игроков') + ' в комнате' : 'для одного игрока, против ботов'));
    const acts = el('div', 'ent-acts'), left = el('section', 'ent-l', el('h1', '', m.title, m.tag ? el('i', 'ent-tag', m.tag) : null), meta, el('p', 'ent-desc', m.desc), acts);
    s.append(left);
    const solo = link('', m.alone ? 'user' : 'robot', m.alone || 'Один, с ботами', m.solo);
    let paintRooms = null;
    if (!m.join) { solo.className = 'ent-btn ent-pri ent-big'; solo.replaceChildren(ic('play'), el('span', '', 'Играть', el('small', '', 'Один, с ботами'))); acts.append(solo); }
    else {
      const people = async () => {
        if (!m.open) { go(newHref); return; }   // комнаты по приглашению: чужих нет, сразу своя
        mp.disabled = true; const q = await J().quick(m.join).catch(() => null); mp.disabled = false;
        if (my !== run || !s.isConnected) return;
        if (!q) { toast('Нет связи с комнатами. Попробуй ещё раз'); paintRooms(); return; }
        const all = J().commonCode(m.join);   // общий двор: без окон и вопросов; свободных нет — по общему коду
        if (q.party) go(partyHref(q.party, m.join)); else if (q.fresh && all) go('/hub/play/' + m.join + '/' + all); else if (q.code && q.fresh) go(newHref + '/first'); else go('/hub/play/' + m.join + '/' + (q.code || 's-' + q.id));
      };
      const mp = btn('ent-pri ent-big ent-mp', 'users', 'Играть с людьми', people, m.open ? 'Ищем комнаты…' : 'Позови друзей по ссылке');
      const own = link('', 'plus', 'Своя комната', newHref);
      const inp = el('input'); inp.type = 'text'; inp.maxLength = 6; inp.placeholder = 'Код от друга'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('aria-label', 'Код комнаты из 6 знаков'); inp.setAttribute('autocapitalize', 'characters');
      inp.addEventListener('input', () => { const v = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v !== inp.value) inp.value = v; });
      const enter = btn('', '', 'Войти'); enter.type = 'submit';
      const code = el('form', 'ent-code', inp, enter);
      code.addEventListener('submit', e => { e.preventDefault(); if (J().parseTarget(m.join, inp.value)) go('/hub/play/' + m.join + '/' + inp.value); else { toast('В коде 6 знаков: буквы и цифры, без O, I, L, 0 и 1'); inp.focus(); } });
      acts.append(mp, el('div', 'ent-two', own, solo), code);

      const fb = friendsBox({ game: m.join, join: true, key: '', call: async f => { const id = J().partyNew(); if (!id) return false; const ok = await call(m, abs(partyHref(id, m.join)), f); if (!ok) { J().partyLeave(); return false; } asked.add(id + ':' + f.id); savePlan(m, {}); go(partyHref(id, m.join)); return true; } });
      s.append(el('aside', 'ent-r ent-panel', el('h2', '', 'Друзья'), fb, root.D37People ? link('ent-s ent-more', 'users', 'Все друзья и режим стримера', '/hub/people') : null));
      const list = el('div', 'ent-row'), sec = el('section', 'ent-rooms', el('h2', '', m.open ? 'Открытые комнаты' : 'Комнаты друзей'), list);
      s.append(sec);
      paintRooms = async () => {
        const l = J().avail() ? await rooms(m) : null;
        if (my !== run || !s.isConnected) return;
        const free = (l || []).filter(r => !r.full), n = Math.max((l || []).reduce((a, r) => a + r.players, 0), playing(m));
        live.hidden = !n; live.replaceChildren(ic('users'), n + ' ' + plural(n, 'играет', 'играют', 'играют') + ' сейчас');
        mp.disabled = !l; own.classList.toggle('off', !l); own.toggleAttribute('inert', !l);
        if (!l) { sub(mp, 'Нет связи с комнатами'); list.replaceChildren(empty(m.alone ? 'Список комнат не загрузился. Зайти одному можно и без связи.' : 'Список комнат не загрузился. Одному с ботами играть можно и без связи.', 'Повторить', () => paintRooms())); return; }
        if (m.open) sub(mp, free.length ? free.length + ' ' + plural(free.length, 'комната', 'комнаты', 'комнат') + ', места есть' : J().commonCode(m.join) ? 'Заходи первым, остальные придут сюда же' : 'Сейчас никого, открой первую комнату');
        if (!l.length) { list.replaceChildren(empty(m.open ? 'Открытых комнат сейчас нет.' : 'Сюда заходят по приглашению. Друзья пока не играют.', 'Открыть свою', () => go(newHref))); return; }
        list.replaceChildren(...l.slice(0, 12).map(r => roomRow(m, r)));
      };
      const auth = () => { if (!s.isConnected) root.removeEventListener('d37:auth', auth); else { fb.load(); paintRooms(); } };
      root.addEventListener('d37:auth', auth);
      // «С людьми» нажали ещё в лаунчере (hub.js, ?go=people): связь с комнатами поднимается не сразу, ждём её до 8 с
      if (root.D37Entry.hurry === m.join) { root.D37Entry.hurry = ''; (async () => { for (let i = 0; i < 16 && !J().avail(); i++) await new Promise(r => setTimeout(r, 500)); if (my === run && s.isConnected) people(); })(); }
      fb.load(); paintRooms(); every(10000, s, paintRooms); every(20000, s, fb.load);
    }
    // другие правила этой игры (d37-config/variants) — готовые сцены движка
    if (m.game) root.D37Hub.resolveGame(m.game).then(g => {
      if (my !== run || !s.isConnected) return;
      const more = [];
      for (const v of g.variants) if (v.id === 'practice') solo.href = m.base + '/v-practice'; else more.push(link('ent-s', '', v.title, m.base + '/v-' + v.id));
      if (more.length) left.append(el('div', 'ent-vars', el('span', 'ent-dim', 'Другие правила, с ботами:'), ...more));
    }).catch(() => {});
    const rec = m.rec && root.D37ModeRecords && D37ModeRecords.card(m.rec); if (rec) s.append(el('section', 'ent-rec', rec));
    slides(s);
  }
  const playing = m => { try { return root.D37Mode._playing({ id: m.page, join: m.join, kind: 'engine' }).length; } catch (e) { return 0; } };
  // кадры игры сменяют друг друга; без движения — стоит первый
  function slides(s){
    let i = 0;
    every(9000, s, () => {
      if (!doc.documentElement.classList.contains('n-can-move')) return;
      const l = [...s.querySelectorAll('.ent-bg img')].filter(x => x.complete && x.naturalWidth); if (l.length < 2) return;
      i = (i + 1) % l.length; l.forEach((x, k) => x.classList.toggle('on', k === i));
    });
  }

  // Какая будет планета: вид, шар из генератора движка (entry-planet.js) и «Другая». Только если сборка умеет открыть именно её (PLANET_KINDS
  // у engine-host.js): иначе шар показывал бы не ту планету, в которую человек попадёт, и блока нет
  const KINDS = { any: 'Любая', ocean: 'Океан', temperate: 'Как Земля', cold: 'Холодная', arid: 'Пустынная' };
  let chosen = null, made = false;   // made — нажали «Создать мир» (одно нажатие — один новый мир)
  async function planets(page, box, begin, alive){
    const g = await root.D37Hub.resolveGame('valley'); if (!/^[0-9a-f]{6,16}$/.test(String(g.build && g.build.id || ''))) return;
    const host = await import(g.base + 'engine-host.js?v=' + g.build.id + '&k=3'), can = host.PLANET_KINDS;
    if (!Array.isArray(can) || !alive()) return;
    const from = host.PLANET_FROM || ['new'];   // с какого этапа сборка умеет начать на выбранной планете
    const kinds = can.filter(k => KINDS[k]), row = el('div', 'ent-seg'), fact = el('p', 'ent-dim'), cv = el('canvas', 'ent-ball');
    cv.width = cv.height = 720; cv.setAttribute('aria-hidden', 'true');
    let kind = 'any', seed = 0, ball = null; const fresh = () => { seed = crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff; };
    const paint = () => {
      if (box.hidden) return;
      chosen = { kind, seed }; for (const b of row.children) { b.classList.toggle('on', b.dataset.v === kind); b.setAttribute('aria-pressed', String(b.dataset.v === kind)); }
      if (ball) { const c = ball.show(kind, seed), t = Math.round(c.temp); fact.textContent = 'В среднем ' + (t > 0 ? '+' : t < 0 ? '−' : '') + Math.abs(t) + '°, притяжение ' + c.gravity.toFixed(2).replace('.', ',') + ' земного, сутки ' + Math.round(c.day_s / 60) + ' мин.'; }
    };
    for (const k of kinds) { const b = btn('', '', KINDS[k], () => { kind = k; paint(); }); b.dataset.v = k; row.append(b); }
    fresh(); box.append(el('b', '', 'Какая планета'), row, fact, btn('ent-s', 'dice', 'Другая планета', () => { fresh(); paint(); })); box.again = v => { box.hidden = !from.includes(v); if (box.hidden) chosen = null; else paint(); }; box.again(begin());
    page.append(cv);
    try { ball = await root.D37PlanetBall(cv); if (alive()) paint(); else ball.stop(); } catch (e) { cv.remove(); }   // нет WebGL — выбор остаётся, без шара
  }

  // ═══ 1б. Свои миры: у каждого своё сохранение в этом браузере (hub.js WORLD, EXTRA_WORLDS) ═══
  async function worldPage(host, m, fresh){
    const my = ++run, h = root.D37Hub, U = h._ui, main = m.page === 'e-play', s = frame(host, m, fresh ? 'ent-own' : 'ent-game', fresh ? '/hub/mode/' + m.page : '/hub', fresh ? m.title : 'Игры');
    try { doc.title = (fresh ? 'Новая планета' : m.title) + ' | Dan4ik37'; } catch (e) {}
    const get = async slot => { try { const r = await h._idb.get(slot); return r && r.bytes && r.bytes.length ? r : null; } catch (e) { return null; } };
    const worlds = main ? [[U.WORLD, 'Твоя планета', '/hub/play', '/hub/play/new'], ...Object.entries(U.EXTRA_WORLDS).map(([route, w]) => [w.slot, w.label, '/hub/play/' + route])] : [['creative', m.title, '/hub/creative', '/hub/creative']];
    // сохранения браузер иногда отдаёт долго (занятый диск): пока ждём — название и строка, а не пустая страница; начать новое до ответа нельзя
    const wait = el('section', 'ent-l', el('h1', '', fresh ? 'Новая планета' : m.title), el('p', 'ent-dim', 'Ищу твои сохранения…')); s.append(wait);
    const late = setTimeout(() => wait.append(el('p', 'ent-dim', 'Браузер отдаёт их дольше обычного. Можно подождать или обновить страницу.'), btn('ent-s', '', 'Обновить', () => location.reload())), 8000);
    const recs = await Promise.all(worlds.map(w => get(w[0])));
    clearTimeout(late);
    if (my !== run || !s.isConnected) return;
    wait.remove();
    const rec = recs[0], step = main ? h.pathStep(rec) : -1, stage = step >= 0 ? (h.PATH[step] || [])[1] : '';
    if (fresh && main) {   // новая планета вместо прежней: прежняя уходит в «Сохранения» (hub.js спросит перед запуском)
      let from = 'new';
      const row = el('div', 'ent-seg'), hint = el('p', 'ent-dim'), look = el('div', 'ent-planet');
      const pick = v => { from = v; if (look.again) look.again(v); for (const b of row.children) b.classList.toggle('on', b.dataset.v === v); hint.textContent = v === 'new' ? 'Весь путь: клетка в приливной луже, потом существо, племя и дальше.' : 'Без клетки и существа: сразу люди, костёр и лагерь.'; };
      for (const [v, icon, t] of [['new', 'globe', 'С клетки'], ['tribe', 'flame', 'Сразу с племени']]) { const b = btn('', icon, t, () => pick(v)); b.dataset.v = v; row.append(b); }
      pick('new');
      s.append(el('section', 'ent-l ent-form', el('h1', '', 'Новая планета'), el('div', 'ent-fld', el('b', '', 'С чего начать'), row, hint),
        look, rec ? el('p', 'ent-dim', 'Прежняя планета (' + h.fmtMin(rec.gt) + ' в игре) уйдёт в «Сохранения», её можно вернуть.') : null,
        el('div', 'ent-stick', btn('ent-pri ent-big', 'play', 'Создать мир', () => { made = true; go('/hub/play/' + from); }, 'Всё сохраняется само'))));
      planets(s, look, () => from, () => my === run && s.isConnected).catch(() => {});
      return;
    }
    const newHref = '/hub/mode/' + m.page + '/new', acts = el('div', 'ent-acts');
    const time = r => h.fmtMin(r.gt) + ' в игре';
    acts.append(link('ent-pri ent-big', 'play', rec ? 'Продолжить' : main ? 'Новая планета' : 'Начать', rec ? worlds[0][2] : main ? newHref : worlds[0][3], rec ? time(rec) + (stage ? ', ' + stage.toLowerCase() : '') : 'Всё сохраняется само'));
    if (main) acts.append(rec ? el('div', 'ent-two', link('', 'plus', 'Новая планета', newHref), btn('', 'save', 'Сохранения', U.saveSheet)) : btn('', 'save', 'Сохранения', U.saveSheet));
    if (main && rec) acts.append(el('div', 'ent-vars', el('span', 'ent-dim', 'Где появиться:'), link('ent-s', '', 'Дома в лагере', '/hub/play/home'), link('ent-s', '', 'На орбите', '/hub/play/orbit')));
    s.append(el('section', 'ent-l', el('h1', '', m.title), el('div', 'ent-meta', el('span', '', 'для одного игрока')), el('p', 'ent-desc', m.desc), acts));
    const side = el('aside', 'ent-r ent-panel', el('h2', '', main ? 'Твои миры' : 'Для игры'));
    // прежние отдельные планеты («Большая», «Случайная») остаются тем, у кого они начаты: новая начинается только с общего выбора
    if (main) worlds.forEach((w, i) => { if (i && !recs[i]) return; side.append(el('div', 'ent-fr', el('div', '', el('b', '', w[1]), el('small', '', recs[i] ? time(recs[i]) : 'Ещё не начата')), link('ent-s' + (i === 0 && recs[i] ? ' ent-pri' : ''), '', recs[i] ? 'Продолжить' : 'Начать', recs[i] ? w[2] : newHref))); });
    const gfx = btn('ent-s', 'gear', 'Графика: ' + U.gfxNow().label, () => { U.gfxPick(null); gfx.lastChild.textContent = 'Графика: ' + U.gfxNow().label; });
    side.append(el('div', 'ent-vars', gfx, btn('ent-s', 'help', 'Как играть', U.howto), btn('ent-s', 'camera', 'Снимки', () => U.shotsSheet())));
    s.append(side);
    if (main) s.append(el('section', 'ent-rec', U.pathPanel(step)));
    slides(s);
  }

  // ═══ 2. Своя комната ═══
  const plan = (m, o) => Object.assign({ game: m.join, name: '', vis: m.vis[0].v, max: Math.min(m.seats, m.max), ages: 'all', map: m.picks.length > 1 ? String(m.picks[0][0]) : '', opts: {} }, o);
  const savePlan = (m, o) => J().partySet({ plan: plan(m, o) });   // план ведущего хранит и рассылает группа (join.js)
  // ряд «одно из»: [[значение, надпись]]; off(значение) — занято
  function oneOf(label, list, cur, on){
    const row = el('div', 'ent-seg ent-pick'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', label);
    const paint = (v, off) => { for (const b of row.children) { const me = b.dataset.v === String(v); b.classList.toggle('on', me); b.setAttribute('aria-pressed', String(me)); b.disabled = !me && !!off && off(b.dataset.v); } };
    for (const [v, t] of list) { const b = btn('', '', t, () => { paint(v); on(v); }); b.dataset.v = String(v); row.append(b); }
    paint(cur); row.set = paint; return row;
  }
  // карта и настройки матча — из описания режима, своих у меню нет. o — план, on() — «изменилось»
  function setup(m, o, on){
    const out = [], fld = (t, ...k) => out.push(el('div', 'ent-fld', el('b', '', t), ...k)), put = (id, v) => { o.opts = Object.assign({}, o.opts, { [id]: +v }); on(); };
    if (m.picks.length > 1) { const say = el('p', 'ent-dim'), hint = () => { say.textContent = (m.picks.find(p => String(p[0]) === String(o.map)) || [])[3] || ''; }; hint(); fld('Карта', oneOf('Карта', m.picks.map(p => [String(p[0]), p[1]]), o.map, v => { o.map = v; hint(); on(); }), say); }
    for (const x of m.opts) {
      const now = o.opts && x.id in o.opts ? o.opts[x.id] : +x.def;
      if (x.kind === 'bool') { const c = el('input'); c.type = 'checkbox'; c.checked = !!now; c.addEventListener('change', () => put(x.id, c.checked ? 1 : 0)); out.push(el('label', 'ent-sw', c, el('i'), el('span', '', x.title))); }
      else if (x.kind === 'one') fld(x.title, oneOf(x.title, x.of, now, v => put(x.id, v)));
      else fld(x.title, stepper(x.title, now, x.min, x.max, x.step, v => put(x.id, v)));
    }
    return out;
  }
  function stepper(label, v, min, max, by, on){
    const val = el('b', '', ''), less = btn('', '', '−', () => step(-by)), more = btn('', '', '+', () => step(by));
    less.setAttribute('aria-label', label + ': меньше'); more.setAttribute('aria-label', label + ': больше'); val.setAttribute('aria-live', 'polite');
    const show = () => { val.textContent = String(v).replace('.', ','); less.disabled = v <= min; more.disabled = v >= max; };
    const step = d => { v = Math.max(min, Math.min(max, +(v + d).toFixed(3))); show(); on(v); };
    show(); return el('div', 'ent-step', less, val, more);
  }
  const roomName = o => o.name || 'Комната ' + (myNick() || 'игрока');
  function start(m, o){ if (!J().createRoom(m.join, { vis: o.vis, max: o.max, ages: o.ages, name: o.name, map: o.map, opts: o.opts })) toast('Нет связи с комнатами. Попробуй ещё раз'); }
  function gather(m, o){ const id = J().partyNew(); if (!id) return; savePlan(m, o); go(partyHref(id, m.join)); }
  function ownPage(host, m, first){
    ++run;
    try { doc.title = 'Своя комната: ' + m.title + ' | Dan4ik37'; } catch (e) {}
    const s = frame(host, m, 'ent-own', '/hub/mode/' + m.page, m.title), o = plan(m, {});
    const name = el('input', 'ent-inp'); name.type = 'text'; name.maxLength = 24; name.placeholder = roomName(o); name.autocomplete = 'off'; name.addEventListener('input', () => { o.name = name.value.trim(); });
    const go1 = btn('ent-pri ent-big', '', '', () => (o.vis === 'open' ? start : gather)(m, o), ' '), go2 = btn('', '', '', () => (o.vis === 'open' ? gather : start)(m, o));
    const paint = () => {
      const open = o.vis === 'open';
      go1.replaceChildren(ic(open ? 'play' : 'users'), el('span', '', open ? 'Открыть и играть' : 'Собрать друзей', el('small', '', open ? 'Люди зайдут по ходу игры' : 'Начнёте вместе, когда все придут')));
      go2.replaceChildren(ic(open ? 'users' : 'play'), el('span', '', open ? 'Сначала собрать друзей' : 'Начать сразу'));
    };
    const kids = el('input'); kids.type = 'checkbox'; kids.addEventListener('change', () => { o.ages = kids.checked ? 'kids' : 'all'; });
    const fld = (t, ...k) => el('div', 'ent-fld', el('b', '', t), ...k);
    s.append(el('section', 'ent-l ent-form', el('h1', '', 'Своя комната'),
      first ? el('p', 'ent-desc', 'Свободных комнат сейчас нет. Открой первую, остальные зайдут к тебе.') : null,
      el('label', 'ent-fld', el('b', '', 'Название'), name),
      fld('Кто может войти', visPick(m, o.vis, v => { o.vis = v; paint(); })),
      el('div', 'ent-two', fld('Мест', stepper('Мест', o.max, 2, m.max, 1, v => { o.max = v; })), el('label', 'ent-sw', kids, el('i'), el('span', '', 'Только до 18 лет'))),
      ...setup(m, o, () => {}),
      m.alone ? null : el('p', 'ent-dim', 'Пока людей мало, с вами играют боты.'),
      el('div', 'ent-stick', go1, go2)));
    paint();
  }

  // ссылка на группу без игры: какая игра, скажет план ведущего
  function partyDoor(host, id){
    const my = ++run, at = Date.now(), s = el('main', 'ent ent-own'), say = el('p', 'ent-desc', 'Узнаём, во что собираются играть…'), box = el('section', 'ent-l ent-form', el('h1', '', 'Собираемся'), say);
    host.textContent = ''; s.append(box); host.append(s);
    if (!J().partyJoin(id, false)) { say.textContent = 'Нет связи с сайтом. Обнови страницу чуть позже.'; return; }
    const look = () => { const p = J().state.party, g = p && p.id === id && p.plan && p.plan.game; if (my === run && g && byGame(g)) go(partyHref(id, g)); else if (Date.now() - at > 12000 && !box.querySelector('a')) { say.textContent = 'Того, кто позвал, сейчас нет.'; box.append(link('ent-pri', '', 'К играм', '/hub')); } };
    look(); every(400, s, look);
  }

  // ═══ 3. Ожидание ═══
  function waitPage(host, m, id){
    const my = ++run, s = frame(host, m, 'ent-wait', '/hub/mode/' + m.page, m.title);
    const was = ss.get('d37join_party'), lead = !!(was && was.id === id && was.lead);
    J().partyJoin(id, lead);
    try { doc.title = 'Собираемся: ' + m.title + ' | Dan4ik37'; } catch (e) {}
    const party = () => { const p = J().state.party; return p && p.id === id ? p : null; };
    let o = Object.assign({}, party() && party().plan);
    if (o.game !== m.join) { o = plan(m, {}); if (lead) savePlan(m, o); }
    const keep = () => J().partySet({ plan: o }), mine = () => (party() || {}).me || {};
    const at = Date.now(), url = abs(partyHref(id, m.join));
    const h1 = el('h1', '', lead ? roomName(o) : 'Собираемся'), meta = el('div', 'ent-meta'), list = el('div', 'ent-slots');
    const main = el('section', 'ent-panel ent-who', el('h2', '', 'Кто здесь'), list);
    if (lead) main.append(el('div', 'ent-fld', el('b', '', 'Кто может войти'), visPick(m, o.vis, v => { o.vis = v; keep(); paint(true); })), ...setup(m, o, keep));
    const team = m.teams.length > 1 ? oneOf('Команда', m.teams.map((t, i) => [i, t.title]), mine().team, v => J().partySet({ team: v })) : null;
    const look = m.looks.length > 1 ? oneOf('За кого играешь', m.looks.map(l => [l.id, l.title]), mine().look, v => J().partySet({ look: v })) : null;
    if (team) main.append(el('div', 'ent-fld', el('b', '', 'Твоя команда'), team));
    if (look) main.append(el('div', 'ent-fld', el('b', '', 'За кого играешь'), look));
    const fb = friendsBox({ game: m.join, key: id, call: f => call(m, url, f) });
    const share = el('div', 'ent-share', btn('', 'link', 'Скопировать ссылку', () => copy(url, 'Ссылка скопирована, отправь другу')));
    if (navigator.share) share.append(btn('', 'share', 'Поделиться', () => navigator.share({ title: m.title, text: 'Заходи ко мне в «' + m.title + '»', url }).catch(() => {})));
    const load = el('p', 'ent-dim ent-load'); load.setAttribute('role', 'status');
    const leave = btn('', '', 'Уйти', () => { J().partyLeave(); go('/hub/mode/' + m.page); });
    const begin = lead ? btn('ent-pri ent-big', 'play', 'Начать', () => start(m, o), ' ') : null;
    const ready = lead ? null : btn('ent-pri ent-big', 'check', 'Я готов', () => J().partySet({ ready: !mine().ready }), ' ');
    const foot = el('div', 'ent-stick ent-foot', el('div', '', load), leave, begin || ready);
    s.append(el('header', 'ent-wh', h1, meta), main, el('aside', 'ent-panel ent-inv', el('h2', '', 'Позвать'), share, fb), foot);
    let sig = '';
    const paint = force => {
      if (my !== run) return;
      const p = J().state.party, mem = p && p.id === id ? p.members : [], L = mem.find(x => x.lead), lost = !lead && !L && Date.now() - at > 9000;
      if (p && p.id === id && p.plan && !lead) { if (p.plan.game !== m.join && byGame(p.plan.game)) { go(partyHref(id, p.plan.game)); return; } o = p.plan; }
      const now = JSON.stringify([mem, lost, !!p, o, mine()]); if (now === sig && !force) return; sig = now;
      if (!p) { list.replaceChildren(empty('Нет связи с сайтом, друзья тебя пока не видят.', 'Повторить', () => { J().partyJoin(id, lead); paint(true); })); return; }
      if (!lead) h1.textContent = o.name || (L ? 'Комната ' + L.nick : 'Собираемся');
      meta.replaceChildren(el('span', '', m.title), ...(lead || p.plan ? [el('span', '', 'до ' + o.max + ' ' + plural(o.max, 'игрока', 'игроков', 'игроков')), el('span', '', ic(VIS_IC[o.vis]), (m.vis.find(x => x.v === o.vis) || {}).label || '')] : []));
      const rows = mem.slice().sort((a, b) => b.lead - a.lead).map(x => el('div', 'ent-slot', face(x.nick, null, true), el('div', '', el('b', '', x.nick), el('small', !x.c && x.ready ? 'ent-ok' : '', [x.c ? 'Уже в игре' : x.lead ? 'Хозяин комнаты' : x.ready ? 'Готов' : 'Ещё не готов', (m.teams[x.team] || {}).title, (m.looks.find(l => l.id === x.look) || {}).title].filter(Boolean).join(', ')))));
      if (team) team.set(mine().team, v => { const t = m.teams[v]; return !!t.seats && mem.filter(x => x.team === +v).length >= t.seats; });
      if (look) look.set(mine().look);
      if (!rows.length) rows.push(el('div', 'ent-slot e', 'Подключаемся…'));
      else if (lost) rows.push(empty('Того, кто позвал, сейчас нет. Можно подождать или открыть игру.', 'К игре', () => { J().partyLeave(); go('/hub/mode/' + m.page); }));
      else if (lead && mem.length < o.max) rows.push(el('div', 'ent-slot e', mem.length < 2 ? 'Позови друзей, они появятся здесь' : 'Ещё ' + (o.max - mem.length) + ' ' + plural(o.max - mem.length, 'место', 'места', 'мест')));
      list.replaceChildren(...rows);
      if (begin) { const others = mem.filter(x => !x.lead), ok = others.filter(x => x.ready).length; sub(begin, !others.length ? 'Пока ты один, поиграешь с ботами' : ok === others.length ? 'Все готовы, зайдёте вместе' : 'Готовы ' + ok + ' из ' + others.length + ', можно и сейчас'); }
      else if (L && !L.c) load.dataset.wait = 'Игра откроется сама, когда ' + L.nick + ' нажмёт «Начать».';
      if (ready) { const on = !!mine().ready; ready.classList.toggle('ent-pri', !on); ready.setAttribute('aria-pressed', String(on)); ready.lastChild.firstChild.textContent = on ? 'Не готов' : 'Я готов'; sub(ready, on ? 'Ты отмечен, ждём остальных' : 'Друзья увидят отметку'); }
      say();
    };
    let state = '';
    const say = () => { load.textContent = [state, lead ? '' : load.dataset.wait || ''].filter(Boolean).join(' '); };
    preload(m, t => { if (s.isConnected) { state = t; say(); } });
    const off = J().partyOn((p, why) => { if (my !== run || !s.isConnected) { off(); return; } if (!p && why) { off(); go('/hub/mode/' + m.page); return; } paint(); });   // не пустили — причину уже сказал join.js
    paint(true); every(700, s, () => paint(false)); fb.load(); every(20000, s, fb.load);
    root.addEventListener('d37:auth', function auth(){ if (!s.isConnected) root.removeEventListener('d37:auth', auth); else fb.load(); });
  }
  // пока ждут — программа игры уже качается: та же сборка и тот же адрес, что откроет hub.js (потом браузер берёт её из памяти)
  async function preload(m, say){
    if (navigator.connection && navigator.connection.saveData) return;
    try {
      const g = await root.D37Hub.resolveGame(m.game);
      if (!g.build || !/^[0-9a-f]{6,16}$/.test(String(g.build.id || ''))) return;
      const host = await import(g.base + 'engine-host.js?v=' + g.build.id + '&k=3');
      if (typeof host.warm !== 'function') return;
      say('Игра уже загружается.');
      const r = await host.warm({ shaders: false }).done;
      say(r && r.fetchedMs != null ? 'Игра загружена.' : '');
    } catch (e) { say(''); }
  }

  // ═══ 4. Панель «Комната» в игре: одна на все режимы. Правила (кто войдёт, кик, голосование, сдача) — join.js: что он умеет, то и видно ═══
  let panel = null;
  const inRoom = () => { const s = J() && J().state; return !!(s && s.online && s.h && s.cur && s.cur.session && s.gameBox && s.gameBox.isConnected); };
  // действие join.js { label, sure, run }: с вопросом — вторым нажатием на ту же кнопку
  const plain = t => String(t).replace(/^[^\p{L}\p{N}]+/u, '');   // значки у нас рисованные, смайлик из подписи убираем
  const act = a => btn('ent-s', '', (/^map /.test(a.id) ? 'Карта: ' : '') + plain(a.label), () => root.D37Room.act(a));   // «Точно?» спросит сама (js/core/sure.js), решает комната
  function room(){
    if (!ON() || !inRoom()) return false;
    if (panel) return true;
    const st = J().state, m = byGame(st.cur.game); if (!m) return false;
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
    const url = J().inviteLink(), bg = el('div', 'ent-over'), box = el('div', 'ent-panel ent-side'), title = el('h2', '', 'Комната'), meta = el('div', 'ent-meta'), list = el('div', 'ent-in'), acts = el('div', 'ent-roomacts'), door = el('div', 'ent-fld');
    const close = () => { if (!panel) return; panel = null; bg.remove(); doc.removeEventListener('keydown', esc, true); };
    const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } else if (box.contains(e.target)) e.stopPropagation(); };   // набор и Tab в панели не уходят в игру
    const play = btn('ent-pri', 'play', 'Продолжить', close);
    const set = btn('', 'gear', 'Настройки', () => { close(); engineMenu = true; try { st.h.pauseMenu(true); } catch (e) {} });
    const out = btn('', '', 'Выйти из комнаты', async () => {
      if (await root.D37Sure({ host: st.gameBox, title: 'Выйти из комнаты?', text: 'Матч пойдёт дальше без тебя, за тебя доиграет бот.', yes: 'Выйти', no: 'Остаться', bad: true })) { close(); go('/hub/mode/' + m.page); }
    });
    const fb = friendsBox({ game: m.join, key: url, room: st.cur.session, call: f => call(m, url, f) });
    const code = btn('', 'link', 'Скопировать ссылку', () => copy(url, 'Ссылка скопирована, отправь другу'), mask() ? 'Код скрыт: режим стримера' : 'Код комнаты: ' + st.cur.session);
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Комната');
    box.append(title, meta, el('p', 'ent-dim', 'Игра идёт, пока открыта эта панель.'), el('div', 'ent-two', play, set), list, acts, door, el('div', 'ent-fld', el('b', '', 'Позвать'), code, fb), out);
    bg.addEventListener('click', e => { if (e.target === bg) close(); });
    let pick = null, seats = null, picked = 0, sig = '';
    const paint = () => {
      if (!inRoom()) { close(); return; }
      const c = st.cur, s = st.last || {}, a = J().access() || { host: false, choices: [], seats: [] }, names = Array.isArray(s.names) ? s.names : [], v = s.votes;
      // люди: у новых сборок — из голосований комнаты (кто хозяин, кто отошёл), у прежних — из состава
      // (движок шлёт имена без моего: номеров на один больше; не сходится — без имени, чужим именем не подписываем)
      const ids = Array.isArray(s.members) ? s.members : [], named = names.length === ids.length ? ids : ids.filter(id => id !== s.me);
      const nameOf = id => names.length === named.length && names[named.indexOf(id)] || '';
      const men = v && Array.isArray(v.men) ? v.men : ids.map(id => ({ id, n: nameOf(id), me: id === s.me, owner: id === s.host }));
      const now = JSON.stringify([c.n, c.max, c.vis, a.host, a.seats, men, v && [v.now && [v.now.can, v.now.by], v.giveup, v.pick, v.paused > 0, v.picks]]); if (now === sig) return; sig = now;
      meta.replaceChildren(el('span', '', m.title), el('span', '', c.n + ' из ' + c.max));
      list.replaceChildren(...men.map(x => {
        const nick = String(x.n || x.me && myNick() || 'Игрок').slice(0, 24), can = J().memberActs(x.id);
        return el('div', 'ent-slot', face(nick, null, !x.away), el('div', '', el('b', '', nick), el('small', '', x.me ? (x.owner ? 'Это ты, хозяин комнаты' : 'Это ты') : x.away ? 'Отошёл, за него бот' : x.owner ? 'Хозяин комнаты' : 'В игре')),
          can.length ? el('div', 'ent-can', ...can.map(act)) : null);
      }));
      acts.replaceChildren(...J().roomActs().map(act));
      const vis = a.choices.map(([v, t, hint]) => ({ v, label: plain(t), hint: plain(hint || '') })), label = (vis.find(x => x.v === c.vis) || {}).label || 'Все';
      if (a.host) {
        if (!pick) {
          pick = visPick({ vis }, c.vis, v => { picked = Date.now(); J().setVis(v); }); seats = el('div', 'ent-seg');
          door.replaceChildren(el('b', '', 'Кто может войти'), pick, el('b', '', 'Сколько мест'), seats);
        } else if (Date.now() - picked > 3000) pick.set(c.vis);
        seats.replaceChildren(...a.seats.map(n => { const b = btn(n === c.max ? 'on' : '', '', String(n), () => J().setMax(n)); b.setAttribute('aria-pressed', String(n === c.max)); return b; }));
      } else { pick = null; door.replaceChildren(el('b', '', 'Кто может войти'), el('p', 'ent-dim', label)); }
    };
    panel = { close }; bg.append(box); st.gameBox.append(bg); doc.addEventListener('keydown', esc, true);
    paint(); every(500, bg, paint); fb.load(); every(20000, bg, fb.load); play.focus({ preventScroll: true });
    return true;
  }
  // Esc и ⏸ открывают паузу движка; в комнате вместо неё — панель «Комната» (матч в сети не встаёт). «Настройки игры» — та же пауза, по кнопке
  let engineMenu = false;
  function pauseCheck(){
    if (!ON() || !inRoom()) { engineMenu = false; return; }
    const h = J().state.h; let on = false; try { on = !!h.perf().gamePaused; } catch (e) { return; }
    if (!on) { engineMenu = false; return; }
    if (engineMenu || panel) return;
    try { h.pauseMenu(false); } catch (e) {}
    room();
  }
  const soon = () => setTimeout(pauseCheck, 60);
  doc.addEventListener('pointerlockchange', () => { if (!doc.pointerLockElement) soon(); });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') soon(); });
  doc.addEventListener('keydown', e => { if (e.key === 'Escape') soon(); }, true);
  doc.addEventListener('click', e => { if (e.target.closest && e.target.closest('.hub-pausebtn')) soon(); });

  function page(host, parts){
    if (!host) return;
    chosen = null;
    if (parts[0] === 'party' && !parts[2]) { partyDoor(host, parts[1]); return; }
    if (parts[0] === 'party') { waitPage(host, byGame(parts[2]), parts[1]); return; }
    const m = passport(parts[1]);
    if (WORLDS.has(m.page)) { worldPage(host, m, parts[2] === 'new').catch(() => {}); return; }
    if (parts[2] === 'new' && m.join && J().avail()) ownPage(host, m, parts[3] === 'first'); else gamePage(host, m);
  }
  root.D37Entry = { ON, takes, page, passport, room, planet: () => chosen, made: () => { const m = made; made = false; return m; }, ui: { el, btn, link, ic, face, plural, empty } };   // ui — те же кнопки и строки у списка друзей (people.js)
})();
