// ═══════════════════════════════════════
//  📄 СТРАНИЦА РЕЖИМА / ИГРЫ, как в Roblox (T-171, владелец 19.11: «страница-комната каждого режима: описание, картинки и видео,
//  кнопка „Играть“, автор, сколько играют, рекорды…»)
// ═══════════════════════════════════════
// Адрес: /hub/mode/<id> (раздел /hub уже открывается оболочкой сайта — новых правил адресов не нужно).
//   <id> — игра сайта (id из GAMES, js/features/games.js): chess, kletochki, world…
//          e-play / e-creative / e-klet — режимы нового движка (плитки /hub)
//          ugc-<id> / unity-<id> — игра игрока (каталоги ugc_games / unity_games, только опубликованные)
// На странице: картинка и описание, метка возраста, «▶ Играть», кто играет сейчас (общее «кто онлайн» — только те, кто сам показывает,
// чем занят; ник открывает общую мини-карточку — «Присоединиться» там по тем же правилам возраста), комнаты (T-174 — список лобби
// движка прямо на странице и ссылка «Все комнаты»), рекорды (game_top — у игр с таблицей рекордов), для игр игроков — автор и
// «🔔 Следить» (T-170). Видео — когда оно есть в MEDIA (пока пусто: роликов по режимам нет).
// Куда ведут ссылки сюда: «ⓘ» на карточке игры в каталоге и на плитках /hub (.md-dot[data-md]), «Игры игроков».
// Чужой текст (ники, названия и описания игр игроков) — только textContent. Откат — MODE_PAGE = false (js/core/config.js).
// HUB_V2 (R-LATE-1203-09, владелец 03.12: «у режима должна быть подкладка — не сразу играть, а как в РБ зайти»): карточки меню /hub ведут
// сюда; страница плотнее (класс md2), под названием — «сейчас играют», у главного мира — «Где появиться», «Твой путь», сохранение,
// графика и «Как играть» (то, что было в большой плитке «Играть»), комнаты стоят первыми. Откат — HUB_V2 = false: страница как раньше.
(() => {
  'use strict';
  const ON = () => { try { return typeof MODE_PAGE === 'undefined' || !!MODE_PAGE; } catch (e) { return true; } };
  if (window.D37Mode) return;
  const M = window.D37Mode = {};
  // подпись «🏆 Рекорды» в заголовках и кнопках страницы — линейный значок и слово (js/core/ic.js); чужой текст (ники, названия) — как есть
  const lab = (e, text) => { if (window.D37Ic) window.D37Ic.label(e, text); else e.textContent = text; return e; };
  const ICONED = /\bmd-(?:h2|play|btn|mini|stat|mk|solo|video)\b/;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) { if (ICONED.test(cls || '')) lab(e, text); else e.textContent = text; } return e; };
  const sb = () => (typeof sbClient !== 'undefined' && sbClient) || null;
  const go = href => { if (window.D37Route?.go) D37Route.go(href); else location.href = href; };
  const ID_RE = /^[a-z0-9][a-z0-9_-]{1,39}$/i;
  const V2 = () => { try { return !!(window.D37Hub && D37Hub.v2 && D37Hub.v2() && window.D37Hub2); } catch (e) { return false; } };
  // адрес кнопки — только свой раздел сайта («/…» или «#/…»), без пробелов, кавычек и схем
  const safeHref = h => (/^(\/|#\/)[A-Za-z0-9/_.%?=&#-]*$/.test(String(h || '')) && !String(h).startsWith('//') ? String(h) : '/play');
  // ролики и дополнительные картинки по режимам: { '<id>': { video: '<id ролика YouTube>', shots: ['img/…'] } } — заполняется по мере появления
  // (кадры режимов движка — js/features/hub2.js ENGINE more)
  const MEDIA = {};
  const ENGINE = {
    'e-play': { tile: 'play', rules: '' },
    'e-creative': { tile: 'creative', rules: '' },
    'e-klet': { tile: 'klet', rec: 'klet2', rules: '/games/kletochki' },
    'e-hole2': { tile: 'hole2', rec: 'hole2', rules: '/games/hole', img: 'img/games/hole.png' },
    'e-worms': { tile: 'worms', rec: 'worms', rules: '/games/chervyachki' },   // R-LATE-1223-24
    'e-kolesoboy': { tile: 'kolesoboy', rules: '' },   // 19.12 пре-демо: с ботами и комнатами (co-op движка)
    'e-pzh': { tile: 'pzh', rec: 'pzh', rules: '' },
    'e-board': { tile: 'board', rec: 'board', rules: '/games/ttt', img: 'img/games/ttt.png' },   // R-LATE-1204-01 тип 1: настольные на движке (sys/board), первая — «Крестики-нолики»; плитка — только при ENGINE_BOARD   // T-176 S3: «Чёрная дыра 2» движка, комнаты — как у klet2
  };
  // игры движка, в которые играют вместе: список пишет движок (js/core/engine-games.js). У новой — своя страница сразу; «играть с людьми» — по нему же
  const LIST = Array.isArray(window.D37_ENGINE_GAMES) ? window.D37_ENGINE_GAMES : [], joinOf = id => (LIST.find(g => g.page === id) || {}).id || '';
  for (const g of LIST) if (g.menu && !ENGINE[g.page]) ENGINE[g.page] = { tile: g.id, rec: g.id, rules: '' };
  M.href = id => '/hub/mode/' + encodeURIComponent(id);
  const ageMax = () => { let g = 'unknown'; try { g = window.D37Age ? window.D37Age.group() : 'unknown'; } catch (e) {} return g === 'teen16' || g === 'adult' ? 16 : 12; };

  // ═══ Что за режим ═══
  async function resolve(id){
    id = String(id || '');
    if (!ID_RE.test(id)) return null;
    if (ENGINE[id]) {
      const t = (window.D37Hub?.TILES || []).find(x => x.id === ENGINE[id].tile); if (!t) return null;
      const v2 = V2(), t2 = v2 && window.D37Hub2.ENGINE[id] || null;
      // HUB_V2: название, картинка страницы (pic: чистый кадр игры или открытка — из неё берётся только рисунок) и цвет без картинки — js/features/hub2.js ENGINE
      return { id, kind: 'engine', title: t2 ? t2.title : t.title, icon: t.icon, desc: (t2 && t2.desc) || t.sub, play: joinOf(id) ? t.href + '/v-solo' : t.href, base: t.href, join: joinOf(id), rules: ENGINE[id].rules, rec: ENGINE[id].rec || '', more: t2 && t2.more || [], ic: t2 && t2.ic || '', top: (window.D37ModeRecords && ENGINE[id].rec && D37ModeRecords.top(ENGINE[id].rec)) || '', topLabel: '', age: t.age || '', img: t2 ? (t2.pic || '') : (ENGINE[id].img || ''), cover: t2 && !t2.pic ? t2.g : '', lead: 'Режим нового движка D37' };
    }
    const ug = /^(ugc|unity)-(.{1,36})$/.exec(id);
    if (ug) {
      if (!sb()) return null;
      const table = ug[1] === 'ugc' ? 'ugc_games' : 'unity_games', gid = ug[2];
      try {
        const cols = 'id,title,icon,descr,author,plays,likes,updated_at,status' + (table === 'ugc_games' ? ',kind' : '');
        // метка возраста игры игрока — то же правило, что в каталоге «Игры игроков» (hub-catalog.js): до 16 лет и без возраста — до 12+
        let res = await sb().from(table).select(cols + ',age_rating').eq('id', gid).eq('status', 'public').limit(1);
        if (res.error) res = await sb().from(table).select(cols).eq('id', gid).eq('status', 'public').limit(1);   // старая база без колонки метки
        const g = res.data && res.data[0]; if (!g) return null;
        const rate = g.age_rating == null ? null : +g.age_rating;
        if (rate != null && rate > ageMax()) return { id, kind: 'age', age: rate + '+' };   // не по возрасту: ни названия, ни описания
        let nick = 'игрок';
        try { if (typeof sbProfiles === 'function') { const r = await (await sbProfiles()).select('nick').eq('id', g.author).limit(1); nick = (r.data && r.data[0] && r.data[0].nick) || nick; } } catch (e) {}
        const play = table === 'unity_games' ? '#/games/unity/play/' + encodeURIComponent(g.id) : (g.kind === 'place' ? '#/games/studio3d/play/' : g.kind === 'arena' ? '#/games/studio/arena/play/' : '#/games/studio/play/') + encodeURIComponent(g.id);
        return { id, kind: 'player', title: String(g.title || 'Игра').slice(0, 60), icon: String(g.icon || '🎮').slice(0, 16), desc: String(g.descr || '').slice(0, 300), play, join: '', rules: '',
          age: rate != null && rate >= 0 ? rate + '+' : '', img: '', lead: g.kind === 'arena' ? '⚡ Арена игрока · не проверено модератором' : 'Игра игрока', author: g.author, nick: String(nick).slice(0, 40), plays: +g.plays || 0, likes: +g.likes || 0, at: g.updated_at };
      } catch (e) { return null; }
    }
    const g = typeof GAMES !== 'undefined' ? GAMES.find(x => x.id === id) : null;
    if (!g) return null;
    return { id, kind: 'site', title: g.title, icon: g.icon, desc: g.desc, play: g.href ? (window.D37Route?.href ? D37Route.href(g.href) : g.href) : '/play/' + g.id, join: '', rules: g.href ? '' : '/games/' + g.id,
      age: g.age || '', ageWhy: g.ageWhy || '', img: 'img/games/' + g.id + '.png', color: g.color || '', top: g.top || '', topLabel: g.topLabel || '', actG: g.id, lead: 'Игра сайта' };
  }
  M._resolve = resolve;

  // ═══ Кто играет сейчас: общее «кто онлайн» (профиль «видят все» и человек сам показывает, чем занят) ═══
  function playing(m){
    const P = window.D37Phone, on = window.D37Chat?.online?.() || { users: [] };
    if (!P?.actParse) return [];
    const out = [], seen = new Set();
    for (const u of on.users || []) {
      if (!u || !u.id || seen.has(u.id)) continue;
      const a = P.actParse(u.a);
      const hit = m.join ? !!(a.d && a.d.g === m.join) : m.actG ? a.g === m.actG : m.kind === 'player' ? (typeof a.j === 'string' && a.j.endsWith('/' + m.id.replace(/^(ugc|unity)-/, ''))) : false;
      if (hit) { seen.add(u.id); out.push({ id: u.id, nick: String(u.nick || 'игрок').slice(0, 24) }); }
    }
    return out;
  }
  M._playing = playing;
  const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c);

  // ═══ Страница ═══
  let seq = 0;
  M.page = async (host, id) => {
    if (!host) return;
    const my = ++seq;
    host.textContent = '';
    const v2 = V2();
    const wrap = el('div', 'hub wrap md' + (v2 ? ' md2' : ''));
    const back = el('a', 'hub-chip hub-chip-x md-back', v2 ? '← Игры' : '← Все игры'); back.href = '/hub';
    wrap.append(back);
    host.appendChild(wrap);
    if (!ON()) { wrap.append(el('p', 'hub-soon', 'Страницы игр появятся позже. А пока — раздел «Игры».')); return; }
    const load = el('p', 'md-dim', 'Загружаем…'); wrap.append(load);
    const m = await resolve(id);
    if (my !== seq || !wrap.isConnected) return;
    load.remove();
    if (!m) {
      wrap.append(el('h1', 'hub-h1', 'Такой игры нет'), el('p', 'hub-lead', 'Возможно, её убрали или ссылка с ошибкой.'));
      const a = el('a', 'md-play', '🎮 Все игры'); a.href = '/play'; wrap.append(a);
      return;
    }
    if (m.kind === 'age') {   // игра игрока с меткой старше, чем можно этому человеку: без названия и описания
      wrap.append(el('h1', 'hub-h1', 'Эта игра — для тех, кто старше'), el('p', 'hub-lead', `У игры метка ${m.age}. Тебе доступны игры с меткой помладше — их много в каталоге.`));
      const a = el('a', 'md-play', '🎮 Все игры'); a.href = '/play'; wrap.append(a);
      return;
    }
    try { document.title = m.title + ' — играть онлайн | Dan4ik37'; } catch (e) {}
    if (v2) { try { window.D37Hub2.seen(m.id); } catch (e) {} }   // «Продолжить» в меню: недавние
    // ── верх: картинка + название, возраст, описание, «Играть» ──
    const hero = el('section', 'md-hero');
    // картинка — та же ссылка, что и «▶ Играть» (на картинке игры сайта кнопка «Играть» нарисована — нажатие по ней должно работать)
    const pic = el('a', 'md-pic'); pic.href = safeHref(m.play); pic.dataset.nomini = '1'; pic.setAttribute('aria-label', 'Играть: ' + m.title);
    if (m.color) pic.style.setProperty('--gc', m.color);
    const big = el('span', 'md-pic-ic'); if (m.kind === 'player') big.textContent = m.icon; else if (window.D37Ic) big.append(window.D37Ic(m.ic || 'gamepad'));   // виден, только пока у игры нет картинки
    pic.append(big);
    // игра сайта: её кадр (js/features/hub2.js shotOf) вместо открытки для соцсетей; у режима без картинки — свой цвет
    const shot = v2 && m.kind !== 'player' && window.D37Hub2.shotOf ? window.D37Hub2.shotOf((/^img\/games\/([a-z0-9]+)\.png$/.exec(m.img || '') || [])[1] || (m.kind === 'engine' ? '' : m.id)) : '';
    if (v2 && m.cover) pic.style.background = m.cover;
    if (shot) { const im = new Image(); im.alt = 'Кадр игры «' + m.title + '»'; im.decoding = 'async'; im.loading = 'eager'; im.onload = () => { pic.classList.add('has'); }; im.onerror = () => im.remove(); im.width = 640; im.height = 480; im.src = shot; pic.append(im); }
    else if (m.img) { const im = new Image(); im.alt = 'Картинка игры «' + m.title + '»'; im.decoding = 'async'; im.loading = 'eager'; im.onload = () => { pic.classList.add('has'); }; im.onerror = () => im.remove(); im.src = m.img; pic.append(im); if (m.kind === 'engine') { im.width = 960; im.height = 540; im.fetchPriority = 'high'; scene(m.img); } }
    const info = el('div', 'md-info');
    const kick = el('div', 'md-kick', m.lead);
    const h1 = el('h1', 'md-h1'); h1.append(document.createTextNode(m.title));
    if (m.age) { const b = el('i', 'md-age', m.age); if (m.ageWhy) b.title = m.ageWhy; h1.append(' ', b); }
    const desc = el('p', 'md-desc', m.desc || 'Описания пока нет.');
    const acts = el('div', 'md-acts');
    const play = el('a', 'md-play', '▶ Играть'); play.href = safeHref(m.play); play.dataset.nomini = '1';
    const share = el('button', 'md-btn', '🔗 Поделиться'); share.type = 'button';
    share.onclick = async () => { const url = (window.D37Ref?.wrap || (u => u))(location.origin + M.href(m.id)); let okc = false; try { await navigator.clipboard.writeText(url); okc = true; } catch (e) {} lab(share, okc ? '✅ Ссылка скопирована' : '⚠️ Не скопировалось'); setTimeout(() => lab(share, '🔗 Поделиться'), 1800); };
    // сколько человек играет: GAMES[].players (js/features/games.js) у игр сайта, таблица комнат движка — у режимов
    const pl = m.kind === 'site' && typeof GAMES !== 'undefined' ? ((GAMES.find(x => x.id === m.id) || {}).players || null) : null;
    const SR = v2 && pl && (pl.via === 'room' || pl.via === 'table') && window.D37SiteRooms && window.D37Hub?._ui ? window.D37SiteRooms : null;
    const JN = v2 && m.join && window.D37Join && D37Join.ON() && D37Join.quickPlay && D37Join.GAMES[m.join] ? window.D37Join : null;
    let soloLink = null;
    const stats = el('div', 'md-stats'), statNow = el('span', 'md-stat md-stat-now', '');
    if (!v2) {
      acts.append(play);
      if (m.join && window.D37Join) { const r = el('a', 'md-btn', '👥 Комнаты'); r.href = '/hub/lobby/' + m.join; acts.append(r); }
      if (m.rules) { const r = el('a', 'md-btn', '📖 Правила и советы'); r.href = safeHref(m.rules); acts.append(r); }
      acts.append(share);
      info.append(kick, h1, desc, acts);
    } else {
      // HUB_V2 (владелец 04.12: «при заходе преимущественно кидало в мультиплеер или был выбор сразу; игрок создаёт сервер… с ботами»).
      // Главная кнопка там, где есть серверы, — «Играть с людьми»; рядом «Создать сервер» и игра одному. Кнопки стоят сразу (пока мост
      // движка проверяется — неактивные, без подмены одной кнопки другой).
      const mpBtn = (title) => { const b = el('button', 'md-play md-play-mp', '👥 Играть с людьми'); b.type = 'button'; b.title = title; return b; };
      const mkBtn = () => { const b = el('button', 'md-btn md-mk', '＋ Создать сервер'); b.type = 'button'; return b; };
      if (JN) {   // режим движка с комнатами
        const mp = mpBtn('Зайдёшь на сервер, где есть люди и место. Никого нет — создастся твой сервер, боты поиграют с тобой'), mk = mkBtn();
        mp.disabled = mk.disabled = true; mp.classList.add('md-wait');
        const quick = ev => { ev.preventDefault(); if (!mp.disabled && mp.isConnected) JN.quickPlay(m.join, mp, { srv: true }); };
        mp.addEventListener('click', quick); pic.addEventListener('click', quick);   // картинка — то же, что главная кнопка
        mk.addEventListener('click', () => JN.createSheet(m.join, { srv: true }));
        play.className = 'md-btn md-solo'; lab(play, '🤖 Один, с ботами'); soloLink = play;
        acts.append(mp, mk, play);
        JN.bridge().then(ok => { if (!acts.isConnected) return; mp.classList.remove('md-wait'); if (ok && JN.avail()) { mp.disabled = mk.disabled = false; return; } mp.remove(); mk.remove(); play.className = 'md-play'; lab(play, '▶ Играть'); soloLink = null; });
      } else if (SR) {   // игра сайта с комнатой или столом
        const mp = mpBtn('Есть открытый сервер — зайдёшь на него. Нет — создастся твой, он сразу виден в списке'), mk = mkBtn();
        const quick = ev => { ev.preventDefault(); if (!SR.avail()) { window.D37Hub._ui.toast('Нет связи с сайтом — попробуй позже'); return; } SR.quick(m.id); };
        mp.addEventListener('click', quick); pic.addEventListener('click', quick);
        mk.addEventListener('click', () => siteServerSheet(m, pl));
        play.className = 'md-btn md-solo'; lab(play, pl.bots ? '🤖 Один, с ботом' : '▶ Открыть игру');
        acts.append(mp, mk, play);
      } else if (m.id === 'e-play') {   // главный мир: свой мир и рядом — «Играть с людьми» (сервер для друзей или для всех)
        acts.append(play);
        if (sharedWorld()) {   // общий мир сейчас работает (js/core/config.js ROOMS_ON.world); нет — кнопки нет, а не «нажал и вылетел»
          const mp = mpBtn('Создай сервер из своего мира или войди к другу по коду'); mp.classList.add('md-play-2');
          mp.addEventListener('click', worldSheet);
          acts.append(mp);
        }
      } else if (pl && pl.via === 'duel' && window.D37SiteRooms) {   // игра на одного, но можно соревноваться с другом
        const du = el('button', 'md-btn md-duel', '⚔️ Соревнование с другом'); du.type = 'button'; du.title = 'Одна и та же партия у обоих — у кого больше очков. Ссылку для друга покажет игра';
        du.addEventListener('click', () => go('#/games/' + m.id + '/' + window.D37SiteRooms.newCode()));
        acts.append(play, du);
      } else acts.append(play);
      // мелкие ссылки под кнопками: правила, поделиться
      const minis = el('div', 'md-minis');
      if (m.rules) { const r = el('a', 'md-mini', '📖 Правила и советы'); r.href = safeHref(m.rules); minis.append(r); }
      share.className = 'md-mini'; minis.append(share);
      // строка под названием: сколько играют сейчас (обновляется) и сколько человек в игре (владелец 04.12: «где один — писать, что режим для одного игрока»)
      stats.appendChild(statNow);
      const pill = (cls, t) => stats.appendChild(el('span', 'md-stat ' + cls, t));
      if (JN) { const mx = (D37Join.GAMES[m.join] || {}).max || 8; pill('md-stat-mp', '👥 ' + (mx > 8 ? '8 игроков (можно до ' + mx + ')' : 'До ' + mx + ' игроков') + ' · с ботами'); }   // «Играть с людьми» и «Создать сервер» ставят 8 (join.js); больше — только если хозяин выберет сам
      else if (SR) pill('md-stat-mp', '👥 До ' + (pl.max || 2) + ' игроков' + (pl.bots ? ' · есть бот' : ''));
      else if (m.id === 'e-play') { if (sharedWorld()) pill('md-stat-mp', '👥 Один или с людьми (до 4)'); else pill('md-stat-solo', '👤 Пока для одного игрока'); }
      else if (m.id === 'e-creative' || (pl && pl.via === 'solo')) pill('md-stat-solo', '👤 Для одного игрока');
      else if (pl && pl.via === 'duel') { pill('md-stat-solo', '👤 Для одного игрока'); pill('md-stat-duel', '⚔️ Можно соревноваться с другом'); }
      else if (pl && pl.via === 'own') pill('md-stat-mp', '👥 ' + (pl.note || 'Можно играть вместе'));
      if (m.kind === 'player') stats.append(el('span', 'md-stat', '▶ ' + m.plays), el('span', 'md-stat', '👍 ' + m.likes));
      if (m.kind === 'site') { let n = 0; try { n = +(typeof gameLocalStats === 'function' && gameLocalStats(m.id).plays) || 0; } catch (e) {} if (n) stats.appendChild(el('span', 'md-stat', 'Ты играл: ' + n + ' ' + plural(n, 'раз', 'раза', 'раз'))); }
      info.append(kick, h1, stats, desc, acts, minis);
    }
    if (m.ageWhy) info.append(el('p', 'md-why', m.age + ': ' + m.ageWhy));
    if (m.more && m.more.length) { const left = el('div', 'md-left'); left.append(pic, thumbs(pic, [m.img, ...m.more])); hero.append(left, info); } else hero.append(pic, info);
    wrap.append(hero);

    if (m.join) {
      const choices = el('section', 'md-card md-variants');
      choices.append(el('h2', 'md-h2', 'Режимы игры'));
      const row = el('div', 'md-acts');
      choices.append(row);
      wrap.append(choices);
      window.D37Hub.resolveGame(m.join).then(game => {
        if (!row.isConnected) return;
        for (const variant of game.variants) {
          if (v2 && variant.id === 'practice' && soloLink) { soloLink.href = safeHref(m.base + '/v-practice'); continue; }   // это и есть «Один, с ботами» наверху
          const link = el('a', 'md-btn', variant.title);
          link.href = safeHref(m.base + '/v-' + variant.id);
          row.append(link);
        }
        if (m.join === 'klet2') {
          const old = el('a', 'md-btn', 'Старая версия «Клеточек»');
          old.href = '/hub/play/klet';
          row.append(old);
        }
      }).catch(() => { if (row.isConnected) choices.remove(); });
    }

    const grid = el('div', 'md-grid');
    wrap.append(grid);
    if (v2 && (m.id === 'e-play' || m.id === 'e-creative')) worldOpts(wrap, m, play, pic, grid, info.querySelector('.md-minis'));
    // ── кто играет сейчас ──
    const now = el('section', 'md-card md-now');
    const nowH = el('h2', 'md-h2', '🟢 Сейчас играют'), nowB = el('div', 'md-people');
    now.append(nowH, nowB);
    grid.append(now);
    let srvN = 0;   // сколько серверов ждёт игроков (игры сайта; список — ниже)
    const paintNow = () => {
      if (!now.isConnected) { window.removeEventListener('d37:online', paintNow); return; }
      const L = playing(m);
      lab(nowH, L.length ? `🟢 Сейчас играют: ${L.length}` : '🟢 Сейчас играют');
      lab(statNow, L.length ? '🟢 Сейчас играют: ' + L.length : srvN ? '🖥 Ждут игроков: ' + srvN + ' ' + plural(srvN, 'сервер', 'сервера', 'серверов') : '⚪ Сейчас никого не видно');
      if (v2) now.hidden = !L.length;   // пустую карточку не показываем: об этом уже говорит строка под названием
      nowB.textContent = '';
      if (!L.length) { nowB.append(el('p', 'md-dim', 'Прямо сейчас никого не видно — зайди первым. Здесь видно только тех, кто сам показывает, чем занят.')); return; }
      const cap = v2 && now.dataset.all ? 200 : 24;
      for (const u of L.slice(0, cap)) {
        const a = el('button', 'md-user', u.nick); a.type = 'button'; a.dataset.miniUid = u.id; a.dataset.miniNick = u.nick; a.title = 'Открыть карточку игрока';
        nowB.append(a);
      }
      if (L.length > cap) { if (v2) { const more = el('button', 'md-user md-more', 'все ' + L.length); more.type = 'button'; more.addEventListener('click', () => { now.dataset.all = '1'; paintNow(); }); nowB.append(more); } else nowB.append(el('span', 'md-dim', `и ещё ${L.length - 24}`)); }
      // «Присоединиться» прямо в этом списке не ставим: рядом с ником нет проверки возраста. Ник открывает карточку — там кнопка есть
      // только тем, кому можно (правило: адресное «Присоединиться» между детьми и взрослыми скрыто).
    };
    window.addEventListener('d37:online', paintNow);
    paintNow();
    // ── комнаты (T-174): список лобби движка прямо здесь; у игр сайта комнаты создаются внутри игры ──
    if (m.join && window.D37Join?.lobby && D37Join.GAMES[m.join]) {   // комнаты игры выключены (js/core/config.js ROOMS_ON) — блока и поля для кода нет
      const rooms = el('section', 'md-card md-rooms');
      rooms.append(el('h2', 'md-h2', v2 ? '🖥 Серверы' : '👥 Комнаты'));
      const box = el('div', 'md-lobby'); rooms.append(box);
      try { window.D37Join.lobby(box, { game: m.join, srv: v2 }); } catch (e) {}
      const all = el('a', 'md-link', v2 ? 'Все серверы и «Идём вместе» →' : 'Все комнаты →'); all.href = '/hub/lobby/' + m.join; rooms.append(all);
      grid.append(rooms);
    } else if (v2) {
      // игры сайта с комнатой или столом — свой список серверов; главный мир — открытые миры; остальным блок не нужен (метка под названием)
      if (SR) siteServers(grid, m, pl, n => { srvN = n; paintNow(); });
    } else if (m.kind === 'site') {
      const rooms = el('section', 'md-card md-rooms');
      rooms.append(el('h2', 'md-h2', '👥 Играть с людьми'), el('p', 'md-dim', 'Комната создаётся в самой игре: нажми «▶ Играть», потом «Позвать» — и скинь ссылку другу. Комнаты игр нового движка — в общем списке.'));
      const all = el('a', 'md-link', 'Список комнат →'); all.href = '/hub/lobby'; rooms.append(all);
      grid.append(rooms);
    }
    // ── друзья: кто во что играет, «Присоединиться» (HUB_V2, владелец 04.12) ──
    if (v2 && window.D37Hub2.friendsPanel) {
      const fr = el('section', 'md-card md-friends');
      fr.append(el('h2', 'md-h2', '👥 Друзья'));
      const fb = el('div', 'hv-frs'); fr.append(fb);
      grid.append(fr);
      fr.hidden = true;   // показываем, только когда есть кто-то из друзей онлайн
      const frTick = () => { if (!fb.isConnected) { clearInterval(frT); return; } if (!document.hidden) window.D37Hub2.friendsPanel(fb, { game: m.join || '', actG: m.actG || '', full: true }).then(n => { fr.hidden = !n; }).catch(() => {}); };
      const frT = setInterval(frTick, 20000); frTick();
    }
    // ── автор (игры игроков): ник, «Следить», сколько сыграли ──
    if (m.kind === 'player') {
      const au = el('section', 'md-card md-author');
      au.append(el('h2', 'md-h2', '👤 Автор'));
      const row = el('div', 'md-acts');
      const nick = el('a', 'md-btn', m.nick); nick.href = '#/profile/' + m.author;
      row.append(nick);
      const F = window.D37Follow;
      if (F && typeof currentUser !== 'undefined' && currentUser && currentUser.id !== m.author) {
        const fb = el('button', 'md-btn', '🔔 Следить'); fb.type = 'button'; fb.hidden = true; row.append(fb);
        let st = null;
        const paint = () => { fb.hidden = !st || (!!st.why && !st.on); lab(fb, st && st.on ? '✓ Слежу за автором' : '🔔 Следить за автором'); fb.setAttribute('aria-pressed', String(!!(st && st.on))); };
        F.info(m.author).then(v => { st = v; if (fb.isConnected) paint(); });
        fb.onclick = async () => { if (!st) return; fb.disabled = true; const r = await F.set(m.author, !st.on); fb.disabled = false; if (r.ok) { st.on = r.on; paint(); } else if (!r.intent && typeof xpToast === 'function') xpToast('⚠️ ' + r.msg); };
      }
      au.append(row, el('p', 'md-dim', `▶ ${m.plays} ${plural(m.plays, 'раз сыграли', 'раза сыграли', 'раз сыграли')} · 👍 ${m.likes}`));
      grid.append(au);
    }
    // ── свои итоги в режиме движка: рекорд, раунды, победы, достижения (js/features/mode-records.js, fix-first 22.12) ──
    const mine = m.rec && window.D37ModeRecords && D37ModeRecords.card(m.rec); if (mine) grid.append(mine);
    // ── рекорды (у игр с таблицей рекордов) ──
    if (m.top && sb()) {
      const rec = el('section', 'md-card md-top');
      rec.append(el('h2', 'md-h2', '🏆 Рекорды'));
      const ol = el('ol', 'md-toplist'); ol.append(el('li', 'md-dim', 'Загружаем…')); rec.append(ol);
      grid.append(rec);
      (async () => {
        let data = null;
        try { const r = await sb().rpc('game_top', { p_game: m.top, lim: 10 }); data = r.error ? null : r.data; } catch (e) {}
        if (!ol.isConnected) return;
        ol.textContent = '';
        if (!Array.isArray(data)) { rec.remove(); return; }
        if (!data.length && m.rec && !await D37ModeRecords.known(m.rec)) { rec.remove(); return; }   // сервер ещё не знает режим (SQL не выполнен) — «стань первым» было бы неправдой
        if (!data.length) { ol.append(el('li', 'md-dim', 'Пока никто не сыграл — стань первым!')); return; }
        data.slice(0, 10).forEach((r, i) => {
          const li = el('li', 'md-topi');
          const a = el('a', 'md-topn', String(r.nick || 'игрок').slice(0, 40)); a.href = '#/profile/' + r.user_id;
          let label = String(r.best_score);
          try { if (m.rec) label = D37ModeRecords.label(m.rec, r.best_score); else if (typeof gameBestLabel === 'function') label = gameBestLabel(m.id, r.best_score); } catch (e) {}
          li.append(el('span', 'md-topp', ['🥇', '🥈', '🥉'][i] || String(i + 1)), a, el('span', 'md-tops', label));
          ol.append(li);
        });
        if (m.topLabel) rec.append(el('p', 'md-dim', m.topLabel));
      })();
    }
    // ── картинки и видео ──
    const media = MEDIA[m.id];
    if (media && (media.video || (media.shots && media.shots.length))) {
      const sec = el('section', 'md-card md-media');
      sec.append(el('h2', 'md-h2', '🎬 Картинки и видео'));
      const row = el('div', 'md-shots');
      if (media.video && /^[A-Za-z0-9_-]{11}$/.test(media.video)) {   // ролик грузится только по нажатию (до этого — картинка-обложка)
        const v = el('button', 'md-video', '▶ Смотреть ролик'); v.type = 'button';
        v.style.backgroundImage = `url("https://i.ytimg.com/vi/${media.video}/hqdefault.jpg")`;
        v.onclick = () => { const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + media.video + '?autoplay=1'; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.title = 'Ролик об игре'; f.className = 'md-frame'; v.replaceWith(f); };
        row.append(v);
      }
      for (const s of (media.shots || []).slice(0, 8)) { if (!/^img\/[a-z0-9/_.-]+$/i.test(s)) continue; const im = new Image(); im.loading = 'lazy'; im.alt = 'Снимок игры'; im.src = s; im.className = 'md-shot'; row.append(im); }
      sec.append(row);
      wrap.append(sec);
    }
  };

  // ═══ Кадр режима — ещё и фон за страницей (сцена, css/site/parts.css .n-scene.is-pic); ушли со страницы — снова хребты ═══
  function scene(src){
    const s = document.querySelector('.n-scene'); if (!s) return;
    const im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = src.replace(/(img\/hub\/face\/[a-z0-9]+)\.webp$/, '$1-s.webp');
    let gone = false;
    const back = () => { gone = true; im.remove(); if (!s.querySelector('img')) s.classList.remove('is-pic'); window.removeEventListener('d37:route', back); };
    im.addEventListener('load', () => { if (gone) return; s.querySelectorAll('img').forEach(x => x.remove()); s.prepend(im); s.classList.add('is-pic'); });
    window.addEventListener('d37:route', back);
  }
  // Кадры под картинкой: нажал — он сверху (сама картинка по-прежнему открывает игру)
  function thumbs(pic, list){
    const row = el('div', 'md-thumbs'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Кадры игры');
    list.forEach((src, i) => {
      const b = el('button', 'md-thumb' + (i ? '' : ' on')); b.type = 'button'; b.setAttribute('aria-label', 'Кадр ' + (i + 1)); b.setAttribute('aria-pressed', String(!i));
      const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.width = 160; im.height = 90; im.src = src.replace(/(img\/hub\/face\/[a-z0-9]+)\.webp$/, '$1-s.webp'); b.append(im);
      b.addEventListener('click', () => {
        const top = pic.querySelector('img'); if (top) top.src = src;
        for (const x of row.children) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }
      });
      row.append(b);
    });
    return row;
  }

  // ═══ HUB_V2: настройки главного мира на его странице — то, что было в большой плитке «Играть» меню: «Где появиться» (и другие
  // планеты), «Твой путь», сохранение; плюс графика, «Как играть», снимки, «Позвать друга». Творческий мир — своё сохранение и те же кнопки.
  // настройки мира на его странице: сохранение, «Где появиться», «Твой путь», графика / как играть / снимки (плотный блок)
  async function worldOpts(wrap, m, play, pic, before, minis){
    const h = window.D37Hub, U = h && h._ui; if (!U) return;
    const main = m.id === 'e-play';
    const sec = el('section', 'md-card md-opts');
    wrap.insertBefore(sec, before || null);
    let rec = null;
    try { rec = await h._idb.get(main ? U.WORLD : 'creative'); } catch (e) {}
    if (!sec.isConnected) return;
    const has = !!(rec && rec.bytes && rec.bytes.length);
    if (main && !has) { play.href = '/hub/play/new'; pic.href = '/hub/play/new'; lab(play, '▶ Новый мир'); }
    else if (has) lab(play, '▶ Продолжить');
    sec.append(el('p', 'md-saved', has ? '💾 ' + h.fmtMin(rec.gt) + ' в игре · ' + (rec.cloud && rec.cloud.on && !rec.cloud.dirty ? 'в облаке ☁️' : 'в этом браузере')
      : main ? 'Новый мир начнётся клеткой в приливной луже. Всё сохраняется само.' : 'Мир ещё не начат. Всё сохраняется само — отдельно от главного мира.'));
    const b = (id, text, fn) => { const x = el('button', 'md-mini', text); x.type = 'button'; x.dataset.tile = id; x.addEventListener('click', fn); minis.appendChild(x); return x; };
    if (main) b('save', '💾 Сохранение', U.saveSheet);
    const g = b('gfx', '✨ Графика: ', () => { U.gfxPick(null); g.querySelector('.md-gfx').textContent = U.gfxNow().label; }); g.appendChild(el('span', 'md-gfx', U.gfxNow().label));
    b('howto', '🎓 Как играть', U.howto);
    b('shots', '📸 Снимки', () => U.shotsSheet());
    if (main) {
      const sp = el('div', 'hub-spawn'); U.fillSpawn(sp, has ? rec : null);
      sec.append(sp, U.pathPanel(h.pathStep(has ? rec : null)));
    }
  }

  // ═══ HUB_V2: кнопки страницы — сначала мультиплеер (владелец 04.12) ═══
  const seg = (label, opts, cur, on) => {   // выбор одного из вариантов (вид — как у листа сервера в join.js)
    const box = el('div', 'jn-seg'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', label);
    for (const [v, t] of opts) { const x = el('button', v === cur ? 'on' : '', t); x.type = 'button'; x.setAttribute('aria-pressed', String(v === cur)); x.addEventListener('click', () => { for (const y of box.children) { y.classList.toggle('on', y === x); y.setAttribute('aria-pressed', String(y === x)); } on(v); }); box.appendChild(x); }
    return box;
  };
  const copyBtn = (cls, url) => { const cp = el('button', cls, '🔗 Скопировать ссылку'); cp.type = 'button'; cp.addEventListener('click', async () => { let okc = false; try { await navigator.clipboard.writeText(url); okc = true; } catch (e) {} cp.textContent = okc ? '✅ Скопировано' : '⚠️ Не скопировалось'; setTimeout(() => { cp.textContent = '🔗 Скопировать ссылку'; }, 1800); }); return cp; };
  const codeForm = (cls, re, upper, placeholder, onCode, bad) => {
    const form = el('form', cls);
    const inp = el('input', 'jn-codei'); inp.type = 'text'; inp.maxLength = 12; inp.placeholder = placeholder; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('aria-label', placeholder);
    if (upper) inp.setAttribute('autocapitalize', 'characters');
    const ib = el('button', 'hub-btn hub-btn3', 'Войти'); ib.type = 'submit';
    const norm = v => { v = String(v || '').trim(); return upper ? v.toUpperCase() : v.toLowerCase(); };
    form.addEventListener('submit', e => { e.preventDefault(); const v = norm(inp.value); if (!re.test(v)) { bad(); inp.focus(); return; } onCode(v); });
    form.append(inp, ib);
    return form;
  };
  // игра сайта с комнатой или столом: лист «Новый сервер» — виден всем или только по ссылке
  function siteServerSheet(m, pl){
    const U = window.D37Hub._ui, SR = window.D37SiteRooms; let pub = true;
    U.sheet('＋ Новый сервер', (box, close) => {
      box.appendChild(el('p', 'hub-sheet-p jn-muted', m.icon + ' ' + m.title + ' · до ' + (pl.max || 2) + ' игроков'));
      box.append(el('small', 'jn-muted', 'Кто может войти'), seg('Кто может войти', [['pub', '🌍 Все — виден в списке, пока ждёт игроков'], ['link', '🔒 Только по ссылке']], 'pub', v => { pub = v === 'pub'; }));
      box.appendChild(el('p', 'hub-sheet-p jn-muted', pl.via === 'table' ? 'Ты — хозяин стола: когда все зашли, нажми «▶ Начать»' + (pl.bots ? ' (пустые места можно занять ботами)' : '') + '. Ссылку для друга покажет сама игра.' : (m.id === 'krokodil' ? 'Когда соберётесь (хотя бы двое), нажми «▶ Начать игру»' : 'Игра начнётся, когда зайдёт второй игрок') + '. Ссылку для друга покажет сама игра.'));
      const goB = el('button', 'hub-btn jn-mk', '▶ Создать и играть'); goB.type = 'button';
      goB.addEventListener('click', () => { close(); SR.create(m.id, pub); });
      box.appendChild(goB);
    });
  }
  // главный мир: лист «Играть с людьми» — свой сервер (код и ссылка, по ссылке или виден всем) или вход по коду друга
  const WORLD_CODE = /^[A-HJKMNP-Z2-9]{6}$/;
  const sharedWorld = () => { try { return !!window.D37Hub.sharedOn(); } catch (e) { return false; } };
  // «Все — виден в списке» у мира НЕ предлагаем: у хозяина общего мира пока нет способа убрать или заблокировать зашедшего (в движке
  // для мира этого нет) и нет выбора возраста — чужой человек мог бы зайти в мир ребёнка и менять его. Поэтому только по коду и ссылке.
  function worldSheet(){
    const h = window.D37Hub, U = h._ui, code = h.worldCode ? h.worldCode() : h.newJoinCode(), path = '/hub/play?join=' + code;   // fix-first 22.12: тот же код, что у «Позвать друга»
    U.sheet('👥 Играть с людьми', (box, close) => {
      box.appendChild(el('p', 'hub-sheet-p', 'Общая планета — до 4 человек. Дай другу код или ссылку и запусти сервер. Твой собственный мир не меняется — он ждёт по кнопке «Продолжить».'));
      const cr = el('div', 'jn-code'); cr.append(el('span', 'jn-codel', 'Код сервера'), el('b', 'jn-codev md-wcode', code), copyBtn('hub-btn hub-btn3', location.origin + path));
      box.appendChild(cr);
      box.appendChild(el('p', 'hub-sheet-p jn-muted md-wnote', '🔒 Войдут только те, кому ты дал код или ссылку. Открытого для всех сервера мира пока нет: хозяин ещё не может убрать зашедшего игрока — сначала это появится в игре.'));
      const goB = el('button', 'hub-btn jn-mk md-wgo', '▶ Запустить сервер'); goB.type = 'button';
      goB.addEventListener('click', () => { close(); go(path); });
      box.appendChild(goB);
      box.append(el('small', 'jn-muted', 'Или войди к другу'), codeForm('jn-codef md-wjoin', WORLD_CODE, true, 'Код друга', v => { close(); go('/hub/play?join=' + v); }, () => U.toast('Код — 6 знаков: буквы и цифры (без O, I, L, 0, 1)')));
    });
  }
  // строка сервера в списке (вид — как у комнат движка: .jn-row)
  function serverRow(icon, name, sub, count, onJoin){
    const d = el('div', 'jn-row');
    const main = el('span', 'jn-main'); main.append(el('b', 'jn-name', name), el('small', 'jn-sub', sub));
    const b = el('button', 'hub-btn jn-go', 'Войти'); b.type = 'button'; b.addEventListener('click', onJoin);
    d.append(el('span', 'jn-ic', icon), main, el('span', 'jn-n', count), b);
    return d;
  }
  // «Серверы» игры сайта: вход по коду и открытые серверы (js/features/hub-rooms.js)
  function siteServers(grid, m, pl, onCount){
    const SR = window.D37SiteRooms, U = window.D37Hub._ui;
    const sec = el('section', 'md-card md-rooms md-srv');
    sec.append(el('h2', 'md-h2', '🖥 Серверы'));
    sec.append(codeForm('jn-codef', SR.CODE_RE, false, 'Код сервера', v => SR.join(m.id, v), () => U.toast('Код — от 4 до 12 знаков: латинские буквы и цифры')));
    const box = el('div', 'jn-list'); box.setAttribute('aria-live', 'polite'); sec.append(box);
    grid.append(sec);
    const stop = () => { off(); window.removeEventListener('d37:route', onRoute); };
    const onRoute = () => setTimeout(() => { if (!sec.isConnected) stop(); }, 0);   // ушли со страницы — канал списка не держим
    const paint = () => {
      if (!sec.isConnected) { stop(); return; }
      const rows = SR.list(m.id);
      box.textContent = '';
      try { onCount && onCount(rows.length); } catch (e) {}
      if (!rows.length) { box.appendChild(el('div', 'jn-empty', SR.avail() ? 'Серверов пока нет. Нажми «Играть с людьми» или «Создать сервер» — твой сервер сразу появится в этом списке.' : 'Нет связи с сайтом — список серверов не виден. Попробуй позже.')); return; }
      // ник — только найденный в профилях сайта по номеру аккаунта хозяина; без аккаунта — «гость» (hub-rooms.js)
      for (const r of rows.slice(0, 30)) { const nick = SR.nickOf(r); box.appendChild(serverRow(m.icon, (nick ? 'Сервер ' + nick : 'Сервер гостя') + (r.mine ? ' (твой)' : ''), m.title + ' · ждёт игроков', r.n + ' / ' + r.max, () => SR.join(m.id, r.code))); }
    };
    const off = SR.watch(paint);
    window.addEventListener('d37:route', onRoute);
    paint();
  }

  // ═══ Ссылки «ⓘ» на карточках игр и плитках (внутри ссылки на игру — поэтому не <a>, а .md-dot[data-md] + обработчик; имя data-md своё: data-mode уже есть у чата) ═══
  M.dot = id => { const s = el('span', 'md-dot', 'ⓘ'); s.dataset.md = id; s.setAttribute('role', 'link'); s.tabIndex = 0; s.title = 'Страница игры: описание, кто играет, рекорды'; s.setAttribute('aria-label', 'Страница игры'); return s; };
  M.dotHtml = id => (ON() && ID_RE.test(String(id)) ? `<span class="md-dot" data-md="${String(id)}" role="link" tabindex="0" title="Страница игры: описание, кто играет, рекорды" aria-label="Страница игры">ⓘ</span>` : '');
  M.on = ON;
  const onDot = ev => {
    const d = ev.target?.closest?.('.md-dot[data-md]'); if (!d || !ON()) return;
    if (ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return;
    const id = d.dataset.md; if (!ID_RE.test(id)) return;
    ev.preventDefault(); ev.stopPropagation();
    go(M.href(id));
  };
  document.addEventListener('click', onDot, true);
  document.addEventListener('keydown', onDot, true);
})();
