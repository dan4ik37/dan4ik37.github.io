// ═══════════════════════════════════════
//  🔎 КАТАЛОГ ИГР /hub: ПОИСК, КАТЕГОРИИ, ОТБОР, ОТКРЫТЫЕ СЕРВЕРЫ (владелец 26.12: «как в РБ, только лучше: интересные режимы с фильтрами
//  могли все видеть по категориям, а не только мои режимы, и чтобы удобно было выбирать и подключаться»)
// ═══════════════════════════════════════
// Один список на всё: режимы движка (js/core/engine-games.js, D37Hub2.ENGINE), игры сайта (GAMES) и игры игроков (D37HubCat.load — только
// опубликованные и по возрасту). Своего перечня игр здесь нет: новая игра появляется в каталоге сама.
//   • bar(host, feed, ui) — строка поиска, категории, «С кем» и порядок. Ничего не выбрано — видны ряды меню (feed), выбрано — сетка.
//     Выбор лежит в адресе (/hub?c=action&w=people&q=…): им можно поделиться, «Назад» его возвращает.
//     «На сколько» — и время партии (TIME), и число игроков. «Удиви меня» — случайная игра из того, что сейчас отобрано.
//   • shelves(host, ui) — полки «под настроение»: «Популярные» (только настоящие запуски и кто играет сейчас), «Новые от игроков», «Поиграть
//     вместе», «Минут на пять», «Надолго»… Режимы движка, игры сайта и игры игроков стоят на них на равных: через одну, в случайном порядке
//     (mix), поэтому новый проект виден и с нулём запусков. Нечего показать — полки нет. Игра не повторяется на двух полках.
//   • spot(host, ui) — витрина: проект игрока, который ещё мало кто видел; её же показывает «Удиви меня».
//   • played / plays — во что играл этот браузер, когда и сколько минут (localStorage d37_played); на сервер не уходит.
//   • hit / loadWeek — счётчик людей по дням (game-stats.sql); базы с ним нет — каталог работает как раньше.
//   • live(host, ui)  — «Заходи сейчас»: открытые серверы всех игр, вход одним нажатием. Никого нет — ряда нет.
//   • roomFor(it)     — сервер этой игры, куда можно войти: кнопка карточки становится «Войти 3/8».
//   • author(host, ui) — «Сделай свою игру»: путь до каталога и свои проекты с запусками.
// Комнаты движка — D37Join.list, игр сайта — D37SiteRooms: своих правил входа здесь нет. Чужой текст (названия, ники) — только textContent.
// Карточку рисует js/features/hub2.js (ui.tile). Откат — HUB_V2 = false.
(() => {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  if (root.D37HubFind) return;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const ic = (name, cls) => (root.D37Ic ? root.D37Ic(name, cls) : el('span', cls));
  const LIST = Array.isArray(root.D37_ENGINE_GAMES) ? root.D37_ENGINE_GAMES : [];
  const games = () => { try { return typeof GAMES !== 'undefined' && Array.isArray(GAMES) ? GAMES : []; } catch (e) { return []; } };
  const tags = id => { try { return String(GAME_TAGS[id] || '').split(' '); } catch (e) { return []; } };

  // ═══ Категории ═══
  const CATS = [['all', 'gamepad', 'Все'], ['players', 'users', 'От игроков'], ['action', 'swords', 'Экшен'], ['worlds', 'planet', 'Миры и песочницы'],
    ['cards', 'dice', 'Настольные'], ['brain', 'puzzle', 'Головоломки'], ['mini', 'bolt', 'Мини-игры'], ['make', 'tools', 'Творчество']];
  const WHO = [['any', 'Игроки'], ['solo', 'Одному'], ['two', 'Вдвоём'], ['many', 'От троих']];
  const TIMES = [['any', 'Время'], ['5', '5 минут'], ['30', 'Полчаса'], ['long', 'Надолго']];
  // сколько длится партия: редакторская оценка, не измерение. Мини-игры — 5 минут; у игр игроков время знает только автор, поэтому его там нет (кроме аркад)
  const TIME = { 'e-klet': '5', 'e-hole2': '5', 'e-worms': '5', 'e-board': '5', arena: '5', '2048': '5', words: '5', blocks: '5', snake: '5', catch: '5', reaction: '5', memory: '5', emoji: '5', guess: '5', miner: '5', ttt: '5', cps: '5', typing: '5', clicker: '5', kletochki: '5', chervyachki: '5', fillword: '5',
    'e-play': 'long', 'e-creative': 'long', world: 'long', kubomir: 'long', podzem: 'long', raid: 'long' };
  const timeOf = it => (it.ugc ? (it.ugc === 'tpl' ? '5' : '') : TIME[it.id] || (catsOf(it).includes('make') ? '' : tags(it.id).includes('mini') ? '5' : '30'));
  const SORT = [['live', 'Где люди'], ['top', 'Популярные'], ['new', 'Новые'], ['abc', 'По названию']]   /* «Новые» — свежие игры игроков, дальше остальные */;
  const WORLDS = new Set(['e-newyear', 'e-play', 'e-creative', 'world', 'kubomir', 'planet', 'terra', 'podzem', 'raid']), BOARD = new Set(['e-board']);
  const MAKE = new Set(['studio', 'studio3d', 'unity', 'wardrobe']);
  const KIND = { tpl: 'Аркада', html: 'Своя игра', place: '3D-мир', arena: 'Арена', unity: 'Unity' };
  function catsOf(it){
    if (it.ugc) return ['players', it.ugc === 'place' ? 'worlds' : it.ugc === 'arena' || it.ugc === 'tpl' ? 'action' : ''];
    if (WORLDS.has(it.id)) return tags(it.id).includes('action') ? ['worlds', 'action'] : ['worlds'];
    if (!it.actG) return [BOARD.has(it.id) ? 'cards' : 'action'];   // режимы движка
    const t = tags(it.id);
    if (MAKE.has(it.id) || t.includes('tools')) return ['make'];
    return t;
  }
  // сколько людей пускает одна игра: 1 — только один; у своего онлайна (мир, набеги) числа нет — «много»
  function maxOf(it){
    if (it.ugc) return it.ugc === 'arena' ? (LIST.find(g => g.id === 'umode') || {}).people || 2 : 1;
    if (!it.actG) return (it.join && (LIST.find(g => g.page === it.id) || {}).people) || 1;
    const p = (games().find(g => g.id === it.id) || {}).players; return !p ? 1 : p.via === 'own' ? 99 : p.via === 'room' || p.via === 'table' ? p.max || 2 : 1;
  }
  const meta = it => { const m = maxOf(it); return [{ 5: '~5 минут', 30: '~полчаса', long: 'Надолго' }[timeOf(it)], it.ugc && it.ugc !== 'arena' ? '' : m > 90 ? 'онлайн' : m > 1 ? 'до ' + m + ' игроков' : 'для одного'].filter(Boolean).join(' · '); };
  function soloOf(it){
    if (it.ugc || !it.actG) return true;   // у режимов движка есть боты, у арен — пробный забег
    const p = (games().find(g => g.id === it.id) || {}).players; return !p || p.via === 'solo' || p.via === 'duel' || !!p.bots || it.id === 'kubomir';
  }

  // ═══ Игры игроков → такие же карточки ═══
  let ugc = [], ugcState = 'wait';   // wait | ok | fail
  function ugcItem(g){
    const id = (g.kind === 'unity' ? 'unity-' : 'ugc-') + g.id;
    return { id, ugc: g.kind, raw: g.id, href: '/hub/mode/' + encodeURIComponent(id), play: g.href, title: g.title, emo: g.icon, by: g.by, tag: (KIND[g.kind] || 'Игра') + ' · ' + g.by, desc: g.descr || '',
      age: g.age ? g.age + '+' : '', plays: g.plays, likes: g.likes, at: g.at, shot: '' };
  }
  async function loadUgc(){
    const C = root.D37HubCat; if (!C) { ugcState = 'fail'; return; }
    try { const l = await C.load(); ugc = l.map(ugcItem); ugcState = l.failed && !l.length ? 'fail' : 'ok'; } catch (e) { ugcState = 'fail'; }
  }
  // игра, которую уже заменила новая на движке (название то же), — в каталоге только новая; старая страница и её рекорды живут на /play
  const NEWER = { kletochki: 'e-klet', chervyachki: 'e-worms', hole: 'e-hole2', ttt: 'e-board' };
  function all(ui){
    const own = [...Object.keys(ui.ENGINE), ...games().map(g => g.id).filter(id => !(NEWER[id] && ui.item(NEWER[id])))].map(ui.item).filter(Boolean);
    return own.concat(ugc);
  }

  // ═══ Открытые серверы: движок и игры сайта одним списком ═══
  let engine = [], siteList = [];
  const pageOf = r => { const u = r.map && ugc.find(x => String(x.raw).slice(0, 16) === r.map); return u ? u.id : (LIST.find(g => g.id === r.game) || {}).page || ''; };
  function merge(){
    const e = engine.filter(r => !r.full && (r.wait ? r.party : r.id || r.code)).map(r => ({ page: pageOf(r), game: r.game, n: r.players, max: r.max, name: r.name, kids: r.ages === 'kids', wait: !!r.wait,
      href: r.wait ? '/hub/party/' + r.party : '/hub/play/' + r.game + '/' + (r.id ? 's-' + r.id : r.code) }));
    const SR = root.D37SiteRooms, s = siteList.filter(r => !r.mine).map(r => { const nick = SR.nickOf(r); return { page: r.game, game: r.game, n: r.n, max: r.max, name: nick ? 'Сервер ' + nick : 'Сервер гостя', wait: true, go: () => SR.join(r.game, r.code) }; });
    return e.concat(s).sort((a, b) => b.n - a.n);
  }
  let rooms = [], again = () => {};   // again — перерисовать серверы (игры игроков пришли позже: у их арен свои комнаты)
  const roomFor = it => rooms.find(r => r.page === it.id) || null;
  const inRooms = it => rooms.reduce((n, r) => n + (r.page === it.id ? r.n : 0), 0);
  const enter = r => { if (r.go) r.go(); else if (root.D37Route && D37Route.go) D37Route.go(r.href); else location.href = r.href; };

  function live(host, ui){
    const sec = el('section', 'hv-sec hv-live'); sec.dataset.row = 'live'; sec.hidden = true;
    const head = el('div', 'hv-sh'); head.append(el('h2', 'hv-h', 'Заходи сейчас'));
    const allA = el('a', 'hv-all', 'Все серверы →'); allA.href = '/hub/lobby'; head.append(allA);
    const strip = el('div', 'hv-rooms'); sec.append(head, strip); host.appendChild(sec);
    const none = el('div', 'hv-none hv-alone'); none.hidden = true; none.append(el('p', '', 'Открытых серверов сейчас нет. Позови друга или создай свой: его увидят все.'));
    { const r = el('div', 'hv-none-a'), inv = el('button', 'n-chip'), mk = el('a', 'n-chip'); inv.type = 'button'; inv.append(ic('users'), el('span', '', 'Позвать друга')); inv.addEventListener('click', ev => root.D37Hub.invite(ev)); mk.href = '/hub/lobby'; mk.append(ic('plus'), el('span', '', 'Создать сервер')); r.append(inv, mk); none.append(r); }
    host.appendChild(none);
    let was = 'нет', asked = false;
    const paint = () => {
      rooms = merge();
      const sig = JSON.stringify(rooms.map(r => [r.page, r.href, r.n, r.max, r.name]));
      if (sig === was) return; was = sig;
      strip.textContent = '';
      for (const r of rooms.slice(0, 12)) {
        const G = LIST.find(g => g.id === r.game), it = ui.item(r.page) || ugc.find(x => x.id === r.page) || { id: r.game, title: G ? G.title : 'Игра', emo: G && G.icon, shot: '' };
        const b = el('button', 'hv-room'); b.type = 'button';
        const tx = el('span', 'hv-room-tx');
        tx.append(el('b', '', it.title), el('small', '', [r.name, r.kids ? 'до 18' : '', r.wait ? 'ждут игроков' : ''].filter(Boolean).join(' · ')));
        const go = el('span', 'hv-room-go'); go.append(el('i', '', r.n + ' из ' + r.max), el('span', '', 'Войти'));
        b.append(ui.cover(it), tx, go); b.addEventListener('click', () => enter(r));
        strip.appendChild(b);
      }
      sec.hidden = !rooms.length;
      none.hidden = !asked || !!rooms.length;   // пусто — честно сказать и сразу дать, что сделать
      ui.changed();
    };
    const J = root.D37Join, SR = root.D37SiteRooms;
    let busy = false;
    const ask = async () => {
      if (busy || document.hidden || !J || !J.ON() || !J.avail()) return; busy = true;
      try { const l = await J.list(''); engine = l || []; if (l && !asked) { asked = true; was = 'нет'; } } catch (e) { engine = []; }
      busy = false; if (sec.isConnected) paint();
    };
    const off = SR && SR.avail() ? SR.watch(() => { if (!sec.isConnected) return; siteList = SR.list(); paint(); }) : null;
    const t = setInterval(ask, 10000);
    ask();
    again = paint;
    return { off(){ clearInterval(t); if (off) off(); if (again === paint) again = () => {}; } };
  }

  // ═══ Во что играл: { игра: { t: когда последний раз, m: минут } } — только в этом браузере ═══
  const KEEP = 'd37_played', ID_RE = /^[a-z0-9][a-z0-9_-]{1,39}$/i;
  function plays(){
    const out = new Map();
    try { for (const [id, x] of Object.entries(JSON.parse(localStorage.getItem(KEEP) || '{}'))) if (ID_RE.test(id) && x && x.t > 0) out.set(id, { t: +x.t, m: Math.max(0, +x.m || 0) }); } catch (e) {}
    return new Map([...out].sort((a, b) => b[1].t - a[1].t));
  }
  function played(id, min){
    const l = plays(), x = l.get(id) || { t: 0, m: 0 }; l.set(id, { t: Date.now(), m: x.m + (min || 0) });
    try { localStorage.setItem(KEEP, JSON.stringify(Object.fromEntries([...l].sort((a, b) => b[1].t - a[1].t).slice(0, 60)))); } catch (e) {}
  }
  // адрес → игра, в которую сейчас играют ('' — не в игре: страница игры и студия не считаются)
  function gameAt(path){
    const p = String(path || '').split(/[/?#]/).filter(Boolean); if (/^[a-z]{2}$/.test(p[0] || '')) p.shift();
    if (p[0] === 'hub') { if (p[1] === 'creative') return 'e-creative'; if (p[1] !== 'play') return ''; const g = LIST.find(x => x.id === p[2]); return g ? (p[3] ? g.page : '') : p[2] === 'pzh' ? 'e-pzh' : 'e-play'; }
    if (p[0] !== 'play' || !p[1]) return '';
    if (/^(studio|studio3d|unity)$/.test(p[1])) { const i = p.indexOf('play', 2); return i > 0 && ID_RE.test(p[i + 1] || '') ? (p[1] === 'unity' ? 'unity-' : 'ugc-') + p[i + 1] : ''; }
    return games().some(g => g.id === p[1]) && !MAKE.has(p[1]) ? p[1] : '';
  }
  const pageAt = path => { const m = /^(?:\/[a-z]{2})?\/hub\/mode\/([^/?#]+)/.exec(String(path || '')); let id = ''; try { id = m ? decodeURIComponent(m[1]) : ''; } catch (e) {} return ID_RE.test(id) ? id : ''; };

  // ═══ Счётчик на сервере (game-stats.sql): сколько человек зашли и играли. Считает людей за день, поэтому шлём игру один раз в день ═══
  let noStats = false, week = null;   // week: Map(игра → сколько играли за 7 дней); null — ещё не знаем или базы со счётчиком нет
  async function ask(fn, args){
    const c = (() => { try { return typeof sbClient !== 'undefined' && sbClient; } catch (e) { return null; } })(); if (!c || noStats) return null;
    try { const { data, error } = await c.rpc(fn, args); if (error) { if (error.code === 'PGRST202') noStats = true; return null; } return data; } catch (e) { return null; }
  }
  async function hit(id, kind){
    const day = new Date().toISOString().slice(0, 10), key = id + '|' + kind; let l = {};
    try { l = JSON.parse(localStorage.getItem('d37_hits') || '{}'); } catch (e) {}
    if (!l || l.d !== day || !Array.isArray(l.k)) l = { d: day, k: [] };
    if (l.k.includes(key)) return;
    const a = await ask('game_hit', { p_game: id, p_kind: kind }); if (!a || !a.ok) return;
    l.k.push(key); try { localStorage.setItem('d37_hits', JSON.stringify(l)); } catch (e) {}
  }
  async function loadWeek(){
    let l = null; try { const x = JSON.parse(sessionStorage.getItem('d37_week') || 'null'); if (x && Date.now() - x.t < 600000) l = x.l; } catch (e) {}
    if (!l) { l = await ask('game_top', { p_days: 7 }); if (!Array.isArray(l)) return; try { sessionStorage.setItem('d37_week', JSON.stringify({ t: Date.now(), l })); } catch (e) {} }
    week = new Map(l.map(x => [String(x.game), +x.plays || 0]));
  }
  const weekOf = it => (week && week.get(it.id)) || 0;
  // популярность: кто играет прямо сейчас важнее, дальше — сколько играли за неделю; счётчика нет — запуски игр игроков
  const hotOf = (it, ui) => ui.nowCount(it) * 20 + inRooms(it) * 20 + (week && week.size ? weekOf(it) : it.plays || 0);
  if (root.addEventListener) {
    let cur = '', wait = 0;
    const look = () => {
      const g = gameAt(location.pathname), v = g || pageAt(location.pathname); if (g && g !== cur) played(g); cur = g;
      clearTimeout(wait); if (v) wait = setTimeout(() => { if (!document.hidden) hit(v, g ? 'play' : 'view'); }, g ? 10000 : 2000);   // открыл и сразу ушёл — не считается
    };
    root.addEventListener('d37:route', () => setTimeout(look, 0)); root.addEventListener('load', look);
    setInterval(() => { if (cur && !document.hidden) played(cur, 1); }, 60000);
  }

  // ═══ Полки ═══
  // порядок свой у каждого захода, но в одном заходе не скачет («Назад» возвращает те же полки)
  const seed = (() => { let n = 0; try { n = +sessionStorage.getItem('d37_shelf') || 0; if (!n) sessionStorage.setItem('d37_shelf', String(n = 1 + Math.random() * 1e9 | 0)); } catch (e) { n = 7; } return n; })();
  const rnd = id => { let h = seed; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; return Math.imul(h, 2246822519) >>> 0; };
  const shuffle = l => l.slice().sort((a, b) => rnd(a.id) - rnd(b.id));
  // на равных: чужая — наша — чужая…, пока чужие есть
  function mix(l){ const a = shuffle(l.filter(x => x.ugc)), b = shuffle(l.filter(x => !x.ugc)), out = []; while (a.length || b.length) { if (a.length) out.push(a.shift()); if (b.length) out.push(b.shift()); } return out; }
  // 31.12: новогодний двор стоит первым — и наверху, и на полке «Поиграть вместе» (выключатель ENGINE_NEWYEAR, js/core/config.js)
  const FIRST = 'e-newyear', first = l => l.filter(it => it.id === FIRST).concat(l.filter(it => it.id !== FIRST));
  function shelves(host, ui){
    const box = el('div'); host.appendChild(box);
    const draw = () => {
      box.textContent = '';
      const pool = all(ui).filter(it => !catsOf(it).includes('make')), used = new Set();
      const hot = it => hotOf(it, ui);
      const top = pool.filter(it => hot(it) > 0).sort((a, b) => hot(b) - hot(a)), has = (it, c) => catsOf(it).includes(c);
      const shelf = (id, title, list, to, n) => {
        const l = list.filter(it => id === 'people' || !used.has(it.id)).slice(0, n || 10); if (!l.length) return;
        const { sec, strip } = ui.section(id, title, to && '/hub', 'Все →');
        if (to) sec.querySelector('.hv-all').addEventListener('click', ev => { if (ev.ctrlKey || ev.metaKey) return; ev.preventDefault(); ui.show(to); });
        for (const it of l) { used.add(it.id); strip.appendChild(ui.tile(it)); }
        if (n) strip.classList.add('hv-strip-many');   // последняя полка — не строка, а сетка
        box.appendChild(sec);
      };
      if (top.length >= 3) shelf('popular', 'Популярные', top, { s: 'top' });
      shelf('people', 'Новые от игроков', ugc.slice().sort((a, b) => b.at - a.at), { c: 'players', s: 'new' });
      shelf('together', 'Поиграть вместе', first(mix(pool.filter(it => maxOf(it) > 1))), { w: 'two' });
      author(box, ui);
      shelf('five', 'Минут на пять', mix(pool.filter(it => timeOf(it) === '5')), { t: '5' });
      shelf('worlds', 'Миры и песочницы', mix(pool.filter(it => has(it, 'worlds'))), { c: 'worlds' });
      shelf('think', 'Подумать', mix(pool.filter(it => has(it, 'brain') || has(it, 'cards'))), { c: 'brain' });
      shelf('any', 'Просто игры', mix(pool), { s: 'abc' }, 18);
      ui.changed();
    };
    draw();
    return draw;
  }

  // ═══ Витрина: малоизвестный проект игрока; «Удиви меня» показывает здесь случайную игру ═══
  function spot(host, ui){
    const box = el('section', 'hv-spot'); box.hidden = true; box.setAttribute('aria-live', 'polite'); host.appendChild(box);
    let last = '';
    const show = (it, why, list) => {
      last = it.id; box.textContent = ''; box.hidden = false;
      const tx = el('div', 'hv-spot-tx'), t = ui.tile(it), acts = t.querySelector('.hv-acts');
      const again = el('button', 'hv-more', 'Другая'); again.type = 'button'; again.addEventListener('click', () => next(list, true)); acts.append(again);
      tx.append(el('small', 'hv-spot-w', why), el('b', 'hv-spot-t', it.title), el('span', 'hv-tag', it.tag || ''), el('p', '', it.desc && it.desc !== it.tag ? it.desc : ''), el('span', 'hv-meta', meta(it)), acts);
      const a = el('a', 'hv-spot-a'); a.href = it.href; a.setAttribute('aria-label', 'Об игре «' + it.title + '»'); a.append(ui.cover(it));
      box.append(a, tx);
    };
    function next(list, stay){
      const was = plays(), l = (list && list.length ? list : all(ui).filter(it => !catsOf(it).includes('make'))).filter((it, i, x) => it.id !== last || x.length === 1); if (!l.length) return;
      const w = l.map(it => (it.ugc ? 3 : 1) * (was.has(it.id) ? 1 : 2)); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while (i < l.length - 1 && (r -= w[i]) > 0) i++;   // чаще — чужое и то, во что ещё не играл
      show(l[i], 'Попробуй это', list); if (!stay) box.scrollIntoView({ block: 'center' });
    }
    const fresh = () => { if (last || !ugc.length) return; const l = shuffle(ugc).sort((a, b) => (a.plays > 20) - (b.plays > 20)); show(l[0], 'Новое от игроков', l); };   // сначала те, кого запускали меньше 20 раз
    const top = ui.item(FIRST); if (top) show(top, 'Встречаем вместе');
    return { next, fresh };
  }

  // ═══ Автору: путь до каталога и свои проекты ═══
  const STATUS = { draft: 'черновик', link: 'по ссылке', review: 'на проверке', public: 'в каталоге', hidden: 'скрыта', banned: 'заблокирована' };
  let mine = null;
  async function loadMine(){
    const C = root.D37HubCat; const m = C && C.mine ? await C.mine().catch(() => []) : [];
    const l = m.length ? await ask('game_mine') : null, by = Array.isArray(l) && new Map(l.map(x => [String(x.game), x]));
    if (by) for (const g of m) { const x = by.get(decodeURIComponent(g.page)); g.week = { views: x ? +x.views7 || 0 : 0, plays: x ? +x.plays7 || 0 : 0 }; }
    mine = m;
  }
  function author(host, ui){
    const { sec, strip } = ui.section('author', 'Сделай свою игру'); strip.remove();
    const box = el('div', 'hv-author'), ol = el('ol');
    for (const [b, t] of [['Возьми заготовку', 'Готовая игра или 3D-мир: поменяй под себя, код не нужен.'], ['Позови друзей', 'Игра сразу открывается по ссылке.'], ['Отправь в каталог', 'После проверки она встанет в «Новые от игроков», и её увидят все.']]) { const li = el('li'); li.append(el('b', '', b), el('span', '', t)); ol.append(li); }
    const go = el('a', 'hv-play'); go.href = '/play/studio'; go.append(ic('plus'), el('span', '', 'Создать игру'));
    const tools = el('button', 'hv-more', 'Все инструменты'); tools.type = 'button'; tools.addEventListener('click', () => ui.show({ c: 'make' }));
    const a = el('div', 'hv-acts'); a.append(go, tools); box.append(ol, a); sec.append(box);
    if (mine && mine.length) {
      const l = el('div', 'hv-mine'), sum = mine.reduce((n, g) => n + g.plays, 0); l.append(el('b', '', 'Твои проекты · запусков: ' + sum));
      for (const g of mine.slice(0, 6)) { const r = el('a', 'hv-mine-r'); r.href = g.status === 'public' ? '/hub/mode/' + g.page : g.page.startsWith('unity-') ? '/play/unity' : '/play/studio'; r.append(el('span', '', g.icon + ' ' + g.title), el('small', '', (STATUS[g.status] || '') + (g.status === 'draft' ? '' : (g.week ? ' · за неделю зашли ' + g.week.views + ', играли ' + g.week.plays : ' · запусков ' + g.plays) + ' · ♥ ' + g.likes))); l.append(r); }
      sec.append(l);
    }
    host.appendChild(sec);
  }
  function emptyPlayers(){
    const box = el('div', 'hv-none');
    if (ugcState === 'fail') { box.append(el('p', '', 'Игры игроков сейчас не загрузились. Обнови страницу чуть позже.')); return box; }
    box.append(el('p', '', 'Игроки ещё не выложили ни одной игры. Сделай первую: она появится здесь, и в неё смогут зайти все.'));
    const r = el('div', 'hv-none-a');
    for (const [t, h, i] of [['Сделать игру', '/play/studio', 'gamepad'], ['Построить 3D-мир', '/play/studio3d', 'blocks']]) { const a = el('a', 'n-chip'); a.href = h; a.append(ic(i), el('span', '', t)); r.append(a); }
    box.append(r); return box;
  }

  // ═══ Поиск и отбор ═══
  const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е');
  const pick = (list, v, d) => (list.some(x => x[0] === v) ? v : d);
  function read(preset){
    let q = new URLSearchParams(); try { q = new URLSearchParams(location.search); } catch (e) {}
    return { c: pick(CATS, q.get('c'), preset || 'all'), w: pick(WHO, q.get('w'), 'any'), t: pick(TIMES, q.get('t'), 'any'), s: pick(SORT, q.get('s'), 'live'), q: String(q.get('q') || '').slice(0, 40) };
  }
  function write(f, preset){
    try {
      const u = new URL(location.href);
      for (const [k, d] of [['c', preset || 'all'], ['w', 'any'], ['t', 'any'], ['s', 'live'], ['q', '']]) if (f[k] === d) u.searchParams.delete(k); else u.searchParams.set(k, f[k]);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  function find(f, ui){
    const words = norm(f.q).split(/\s+/).filter(Boolean), out = [];
    all(ui).forEach((it, i) => {
      const cats = catsOf(it);
      if (f.c === 'all' ? cats.includes('make') && !words.length : !cats.includes(f.c)) return;   // студии и инструменты — в «Творчестве» и в поиске
      if (f.w === 'two' && maxOf(it) < 2 || f.w === 'many' && maxOf(it) < 3 || f.w === 'solo' && !soloOf(it) || f.t !== 'any' && timeOf(it) !== f.t) return;
      const t = norm(it.title), rest = norm([it.tag, it.desc, it.by].join(' '));
      if (!words.every(w => t.includes(w) || rest.includes(w))) return;
      const hit = !words.length ? 0 : t.startsWith(words[0]) ? 3 : words.every(w => t.includes(w)) ? 2 : 1;
      out.push({ it, i, hit, on: Math.max(ui.nowCount(it), inRooms(it)) });
    });
    const by = { live: (a, b) => b.on - a.on || a.i - b.i, top: (a, b) => hotOf(b.it, ui) - hotOf(a.it, ui) || a.i - b.i, new: (a, b) => (b.it.at || 0) - (a.it.at || 0) || a.i - b.i, abc: (a, b) => a.it.title.localeCompare(b.it.title, 'ru') }[f.s];
    return out.sort((a, b) => b.hit - a.hit || by(a, b)).map(x => x.it);
  }
  function bar(host, feed, ui, preset){
    const f = read(preset), box = el('div', 'hv-find'), cats = el('div', 'hv-cats'), sel = el('div', 'hv-sels');
    const line = el('div', 'hv-find-l'), lab = el('label', 'hv-q'), inp = el('input'); inp.type = 'search'; inp.placeholder = 'Найти игру'; inp.setAttribute('aria-label', 'Найти игру или автора'); inp.maxLength = 40; inp.autocomplete = 'off'; inp.value = f.q;
    lab.append(ic('search'), inp);
    const select = (key, list, name) => { const s = el('select', 'hv-sel'); s.setAttribute('aria-label', name); for (const [v, t] of list) s.appendChild(new Option(t, v)); s.value = f[key]; s.addEventListener('change', () => { f[key] = s.value; draw(); }); sel.appendChild(s); return s; };
    const st = select('t', TIMES, 'На сколько времени'), sw = select('w', WHO, 'На сколько человек'), ss = select('s', SORT, 'Порядок');
    const dice = el('button', 'hv-dice'); dice.type = 'button'; dice.append(ic('dice'), el('span', '', 'Удиви меня'));
    dice.addEventListener('click', () => ui.spot.next(on() ? find(f, ui) : null));
    line.append(lab, dice);
    cats.setAttribute('role', 'group'); cats.setAttribute('aria-label', 'Категории');
    for (const [v, i, t] of CATS) { const b = el('button', 'n-chip hv-cat'); b.type = 'button'; b.dataset.cat = v; b.append(ic(i), el('span', '', t)); b.addEventListener('click', () => { f.c = v; draw(); }); cats.appendChild(b); }
    box.append(line, sel, cats);
    const res = el('section', 'hv-sec hv-res'); res.hidden = true; res.dataset.row = 'found';
    const h = el('h2', 'hv-h'), clear = el('button', 'hv-clear', 'Сбросить'); clear.type = 'button'; h.setAttribute('aria-live', 'polite');
    clear.addEventListener('click', () => { set({}); });
    const head = el('div', 'hv-sh'); head.append(h, clear);
    const grid = el('div', 'hv-grid'); res.append(head, grid);
    host.append(box); feed.before(res);
    let shown = '', t = 0;
    const on = () => f.c !== 'all' || f.w !== 'any' || f.t !== 'any' || f.s !== 'live' || !!f.q.trim();
    const set = x => { Object.assign(f, { c: 'all', w: 'any', t: 'any', s: 'live', q: '' }, x); inp.value = f.q; draw(); };
    function draw(){
      write(f, preset);
      sw.value = f.w; st.value = f.t; ss.value = f.s;
      for (const b of cats.children) {
        const cur = b.dataset.cat === f.c; b.setAttribute('aria-pressed', String(cur));
        if (cur && cats.scrollWidth > cats.clientWidth) cats.scrollLeft = b.offsetLeft - cats.offsetLeft - (cats.clientWidth - b.offsetWidth) / 2;   // телефон: выбранная категория на виду
      }
      feed.hidden = on(); res.hidden = !on();
      if (!on()) { shown = ''; grid.textContent = ''; ui.fit(); return; }
      const l = find(f, ui), sig = JSON.stringify([f, l.map(x => x.id), ugcState]);
      if (sig === shown) return; shown = sig;
      h.textContent = (f.q.trim() ? 'Нашлось' : CATS.find(c => c[0] === f.c)[2] === 'Все' ? 'Все игры' : CATS.find(c => c[0] === f.c)[2]) + ': ' + l.length;
      grid.textContent = '';
      for (const it of l) grid.appendChild(ui.tile(it));
      if (f.c === 'players' && !ugc.length) grid.append(ugcState === 'wait' ? el('p', 'hv-say', 'Загружаем…') : emptyPlayers());
      else if (!l.length) grid.append(el('p', 'hv-say', 'Ничего не нашлось. Попробуй другое слово или нажми «Сбросить».'));
    }
    inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { f.q = inp.value; draw(); }, 150); });
    draw();
    return { draw, set };
  }

  root.D37HubFind = { CATS, NEWER, bar, live, shelves, spot, plays, gameAt, load: () => Promise.all([loadUgc(), loadMine(), loadWeek()]).then(() => again()), ugcOf: id => ugc.find(x => x.id === id) || null, meta, roomFor, enter, find, catsOf, maxOf, timeOf, soloOf, weekOf, pageAt, get rooms(){ return rooms; } };
})();
