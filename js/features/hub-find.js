// ═══════════════════════════════════════
//  🔎 КАТАЛОГ ИГР /hub: ПОИСК, КАТЕГОРИИ, ОТБОР, ОТКРЫТЫЕ СЕРВЕРЫ (владелец 26.12: «как в РБ, только лучше: интересные режимы с фильтрами
//  могли все видеть по категориям, а не только мои режимы, и чтобы удобно было выбирать и подключаться»)
// ═══════════════════════════════════════
// Один список на всё: режимы движка (js/core/engine-games.js, D37Hub2.ENGINE), игры сайта (GAMES) и игры игроков (D37HubCat.load — только
// опубликованные и по возрасту). Своего перечня игр здесь нет: новая игра появляется в каталоге сама.
//   • bar(host, feed, ui) — строка поиска, категории, «С кем» и порядок. Ничего не выбрано — видны ряды меню (feed), выбрано — сетка.
//     Выбор лежит в адресе (/hub?c=action&w=people&q=…): им можно поделиться, «Назад» его возвращает.
//   • live(host, ui)  — «Заходи сейчас»: открытые серверы всех игр, вход одним нажатием. Никого нет — ряда нет.
//   • roomFor(it)     — сервер этой игры, куда можно войти: кнопка карточки становится «Войти 3/8».
//   • players(host, ui) — ряд «Игры игроков».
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
  const WHO = [['any', 'С кем угодно'], ['people', 'С людьми'], ['solo', 'Одному']];
  const SORT = [['live', 'Где играют'], ['new', 'Новые'], ['abc', 'По названию']]   /* «Новые» — свежие игры игроков, дальше остальные */;
  const WORLDS = new Set(['e-play', 'e-creative', 'world', 'kubomir', 'planet', 'terra', 'podzem', 'raid']), BOARD = new Set(['e-board']);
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
  function peopleOf(it){
    if (it.ugc) return it.ugc === 'arena';
    if (!it.actG) return !!it.join;
    const p = (games().find(g => g.id === it.id) || {}).players; return !!p && ['room', 'table', 'own'].includes(p.via);
  }
  function soloOf(it){
    if (it.ugc || !it.actG) return true;   // у режимов движка есть боты, у арен — пробный забег
    const p = (games().find(g => g.id === it.id) || {}).players; return !p || p.via === 'solo' || p.via === 'duel' || !!p.bots || it.id === 'kubomir';
  }

  // ═══ Игры игроков → такие же карточки ═══
  let ugc = [], ugcState = 'wait';   // wait | ok | fail
  function ugcItem(g){
    const id = (g.kind === 'unity' ? 'unity-' : 'ugc-') + g.id;
    return { id, ugc: g.kind, raw: g.id, href: '/hub/mode/' + encodeURIComponent(id), play: g.href, title: g.title, emo: g.icon, by: g.by, tag: (KIND[g.kind] || 'Игра') + ' · ' + g.by,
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
    let was = '';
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
      ui.changed();
    };
    const J = root.D37Join, SR = root.D37SiteRooms;
    let busy = false;
    const ask = async () => {
      if (busy || document.hidden || !J || !J.ON() || !J.avail()) return; busy = true;
      try { engine = (await J.list('')) || []; } catch (e) { engine = []; }
      busy = false; if (sec.isConnected) paint();
    };
    const off = SR && SR.avail() ? SR.watch(() => { if (!sec.isConnected) return; siteList = SR.list(); paint(); }) : null;
    const t = setInterval(ask, 10000);
    ask();
    again = paint;
    return { off(){ clearInterval(t); if (off) off(); if (again === paint) again = () => {}; } };
  }

  // ═══ Ряд «Игры игроков» ═══
  async function players(host, ui){
    const { sec, strip } = ui.section('people', 'Игры игроков', '/hub/games', 'Все →');
    const say = el('p', 'hv-say', 'Загружаем…'); strip.before(say); host.appendChild(sec);
    await loadUgc();
    if (!sec.isConnected) return;
    sec.dataset.count = String(ugc.length); say.remove();
    if (ugc.length) for (const it of ugc.slice(0, 14)) strip.appendChild(ui.tile(it));
    else { strip.remove(); sec.append(emptyPlayers()); }
    again(); ui.changed();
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
    return { c: pick(CATS, q.get('c'), preset || 'all'), w: pick(WHO, q.get('w'), 'any'), s: pick(SORT, q.get('s'), 'live'), q: String(q.get('q') || '').slice(0, 40) };
  }
  function write(f, preset){
    try {
      const u = new URL(location.href);
      for (const [k, d] of [['c', preset || 'all'], ['w', 'any'], ['s', 'live'], ['q', '']]) if (f[k] === d) u.searchParams.delete(k); else u.searchParams.set(k, f[k]);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  function find(f, ui){
    const words = norm(f.q).split(/\s+/).filter(Boolean), out = [];
    all(ui).forEach((it, i) => {
      const cats = catsOf(it);
      if (f.c === 'all' ? cats.includes('make') && !words.length : !cats.includes(f.c)) return;   // студии и инструменты — в «Творчестве» и в поиске
      if (f.w === 'people' && !peopleOf(it) || f.w === 'solo' && !soloOf(it)) return;
      const t = norm(it.title), rest = norm([it.tag, it.desc, it.by].join(' '));
      if (!words.every(w => t.includes(w) || rest.includes(w))) return;
      const hit = !words.length ? 0 : t.startsWith(words[0]) ? 3 : words.every(w => t.includes(w)) ? 2 : 1;
      out.push({ it, i, hit, on: Math.max(ui.nowCount(it), inRooms(it)) });
    });
    const by = { live: (a, b) => b.on - a.on || a.i - b.i, new: (a, b) => (b.it.at || 0) - (a.it.at || 0) || a.i - b.i, abc: (a, b) => a.it.title.localeCompare(b.it.title, 'ru') }[f.s];
    return out.sort((a, b) => b.hit - a.hit || by(a, b)).map(x => x.it);
  }
  function bar(host, feed, ui, preset){
    const f = read(preset), box = el('div', 'hv-find'), cats = el('div', 'hv-cats'), sel = el('div', 'hv-sels');
    const line = el('div', 'hv-find-l'), lab = el('label', 'hv-q'), inp = el('input'); inp.type = 'search'; inp.placeholder = 'Найти игру или автора'; inp.setAttribute('aria-label', 'Найти игру или автора'); inp.maxLength = 40; inp.autocomplete = 'off'; inp.value = f.q;
    lab.append(ic('search'), inp);
    const select = (key, list, name) => { const s = el('select', 'hv-sel'); s.setAttribute('aria-label', name); for (const [v, t] of list) s.appendChild(new Option(t, v)); s.value = f[key]; s.addEventListener('change', () => { f[key] = s.value; draw(); }); sel.appendChild(s); return s; };
    const sw = select('w', WHO, 'С кем играть'), ss = select('s', SORT, 'Порядок');
    line.append(lab, sel);
    cats.setAttribute('role', 'group'); cats.setAttribute('aria-label', 'Категории');
    for (const [v, i, t] of CATS) { const b = el('button', 'n-chip hv-cat'); b.type = 'button'; b.dataset.cat = v; b.append(ic(i), el('span', '', t)); b.addEventListener('click', () => { f.c = v; draw(); }); cats.appendChild(b); }
    box.append(line, cats);
    const res = el('section', 'hv-sec hv-res'); res.hidden = true; res.dataset.row = 'found';
    const h = el('h2', 'hv-h'), clear = el('button', 'hv-clear', 'Сбросить'); clear.type = 'button'; h.setAttribute('aria-live', 'polite');
    clear.addEventListener('click', () => { Object.assign(f, { c: 'all', w: 'any', s: 'live', q: '' }); inp.value = ''; draw(); });
    const head = el('div', 'hv-sh'); head.append(h, clear);
    const grid = el('div', 'hv-grid'); res.append(head, grid);
    host.append(box); feed.before(res);
    let shown = '', t = 0;
    function draw(){
      write(f, preset);
      sw.value = f.w; ss.value = f.s;
      for (const b of cats.children) {
        const cur = b.dataset.cat === f.c; b.setAttribute('aria-pressed', String(cur));
        if (cur && cats.scrollWidth > cats.clientWidth) cats.scrollLeft = b.offsetLeft - cats.offsetLeft - (cats.clientWidth - b.offsetWidth) / 2;   // телефон: выбранная категория на виду
      }
      const on = f.c !== 'all' || f.w !== 'any' || f.s !== 'live' || !!f.q.trim();
      feed.hidden = on; res.hidden = !on;
      if (!on) { shown = ''; grid.textContent = ''; ui.fit(); return; }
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
    return { draw };
  }

  root.D37HubFind = { CATS, NEWER, bar, live, players, roomFor, enter, find, catsOf, peopleOf, soloOf, get rooms(){ return rooms; } };
})();
