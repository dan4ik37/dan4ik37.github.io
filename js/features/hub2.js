// ═══════════════════════════════════════
//  🎮 МЕНЮ ИГР /hub «КАК В РОБЛОКСЕ» (R-LATE-1203-09, владелец 03.12: «слишком громадный интерфейс… всё подряд напихали; у режима
//  должна быть подкладка — не сразу играть, а как в РБ зайти; „Играть с людьми“ переделать»)
// ═══════════════════════════════════════
// Вызывает js/features/hub.js (renderMenu, когда HUB_V2 включён). Что на странице, сверху вниз:
//   • узкая шапка: «Игры», кто ты (ник, персонаж — в гардероб), друзья онлайн, «Войти» гостю;
//   • строка мелких кнопок: Гардероб, Графика, Как играть, Сохранение, Снимки, Позвать друга (те же действия, что были плитками);
//   • «С людьми» одной строкой: «⚡ Быстрая игра» + код комнаты (js/features/join.js, slim) — списки комнат живут на страницах игр;
//   • ряды одинаковых карточек: «Продолжить» (твой мир + недавние), «Наш мир», «Режимы», «Мини-игры», «Творчество», «Игры игроков».
// Карточка открывает СТРАНИЦУ игры /hub/mode/<id> (js/features/modepage.js): картинка, «Играть», настройки режима, комнаты, кто играет.
// Картинки: img/games/<id>.png — открытки для соцсетей 1200×630 (слева название и нарисованная кнопка, справа рисунок) — в карточке и на
// странице игры виден только рисунок: где он на открытке, записано в таблице ART (границы найдены по каждой картинке). У главного и
// творческого мира — чистые кадры игры без интерфейса (img/hub). Все картинки грузятся лениво. Чужого текста здесь нет (ники друзей рисует hub-catalog.js через textContent).
// Откат — HUB_V2 = false (js/core/config.js): меню плитками, как раньше.
(() => {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  if (root.D37Hub2) return;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const H = () => root.D37Hub || null;
  const me = () => { try { return typeof currentUser !== 'undefined' && currentUser ? currentUser : null; } catch (e) { return null; } };
  const prof = () => { try { return typeof currentProfile !== 'undefined' && currentProfile ? currentProfile : null; } catch (e) { return null; } };
  const KOL_ROOMS = !(typeof ROOMS_ON !== 'undefined' && ROOMS_ON.kolesoboy === false);   // комнаты «Колесобоя» (js/core/config.js)
  const games = () => { try { return typeof GAMES !== 'undefined' && Array.isArray(GAMES) ? GAMES : []; } catch (e) { return []; } };
  const ID_RE = /^[a-z0-9][a-z0-9_-]{1,39}$/i;
  const page = id => '/hub/mode/' + encodeURIComponent(id);

  // ═══ Режимы движка: свои названия, кадры и коды комнат (страницы — modepage.js ENGINE) ═══
  // pic — картинка страницы режима (modepage.js): кадр игры или открытка (из неё берётся рисунок); без pic — цвет g и значок
  const ENGINE = {
    'e-play': { tile: 'play', title: 'Твой мир', icon: '🌍', tag: 'Планета D37: от клетки до космоса', shot: 'img/hub/world.webp', pic: 'img/hub/world.webp', g: 'linear-gradient(135deg,#14532d,#22c55e)' },
    'e-creative': { tile: 'creative', title: 'Творческий режим', icon: '🪐', tag: 'Строй без материалов, летай', shot: 'img/hub/creative.webp', pic: 'img/hub/creative.webp', g: 'linear-gradient(135deg,#0b1030,#1e3a8a 60%,#60a5fa)' },
    'e-klet': { tile: 'klet', title: 'Клеточки', icon: '🟢', tag: 'Ешь и расти · с людьми и ботами', desc: 'Ешь, расти, делись — на движке D37: в комнате с людьми и друзьями (комната живёт, пока её хозяин в игре), а пока людей мало — с ботами.', art: 'kletochki', pic: 'img/games/kletochki.png', g: 'linear-gradient(135deg,#065f46,#10b981)' },
    'e-hole2': { tile: 'hole2', title: 'Чёрная дыра 2', icon: '🕳️', tag: 'Глотай всё вокруг · с людьми и ботами', desc: 'Глотай всё вокруг и расти — на движке D37: в комнате с людьми и друзьями (комната живёт, пока её хозяин в игре), а пока людей мало — с ботами.', g: 'radial-gradient(circle at 50% 55%,#fde68a 0 18%,#f97316 34%,#7c3aed 62%,#1e1b4b 100%)' },   // открытка «Чёрной дыры» — тёмный овал на тёмном: вместо неё яркий фон и значок
    // 19.12 пре-демо (владелец: «выложить, но написать пре-демо»): один против ботов, без комнат
    'e-kolesoboy': { tile: 'kolesoboy', title: 'Колесобой — пре-демо', icon: '🚗', tag: 'Пре-демо · машины и мяч, с ботами' + (KOL_ROOMS ? ' и в комнате' : ''), desc: 'Пре-демо: машины и мяч на настоящей планете — с ботами' + (KOL_ROOMS ? ', а в комнате — с друзьями' : '') + '. Это ранняя версия: многое ещё поменяется.', g: 'linear-gradient(135deg,#7c2d12,#f97316 60%,#fde68a)' },
    'e-pzh': { tile: 'pzh', title: 'Пж Зарегай 2 — пре-демо', icon: '💣', tag: 'Пре-демо · заложи или обезвредь, против ботов', desc: 'Пре-демо: раунды «заложи / обезвредь» с оружием — один против ботов. Это ранняя версия: многое ещё поменяется.', g: 'linear-gradient(135deg,#1f2937,#b91c1c 60%,#fca5a5)' },
  };
  // Остальные игры движка, в которые играют вместе (список пишет движок — js/core/engine-games.js): карточка и страница делаются сами из слов
  // движка. Свои слова, кадр и цвет — строкой выше, если захочется.
  const LIST = Array.isArray(root.D37_ENGINE_GAMES) ? root.D37_ENGINE_GAMES : [], AUTO = LIST.filter(g => g.menu && !ENGINE[g.page]).map(g => g.page);
  for (const g of LIST) if (AUTO.includes(g.page)) ENGINE[g.page] = { tile: g.id, title: g.title, icon: g.icon, tag: g.about, desc: g.about, auto: 1 };
  // Рисунки игр: img/hub/art/<id>.webp — рисунок, вырезанный из открытки img/games/<id>.png (без фона, названия и нарисованной кнопки;
  // до 220 px, 2–12 КБ — вместо открытки в 100 КБ на каждую карточку). Таблица: [тон рисунка 0–360, 1 — рисунок-картинка с углами
  // (поле игры), 0 — значок]. Фон карточки — яркий цвет рядом с тоном рисунка: одинаково в тёмной и светлой теме.
  const ART = {'2048':[74,0],arena:[49,0],balda:[44,1],blocks:[238,1],bricks:[18,0],bubbles:[270,0],cannon:[8,0],catch:[33,0],checkers:[309,0],chervyachki:[234,1],chess:[250,0],cities:[179,0],colorjump:[34,0],cuberun:[18,0],darts:[350,0],descent:[0,0],domino:[43,0],drone:[28,0],durak:[250,0],emoji:[33,0],evolve:[133,0],fifteen:[197,0],fillword:[71,1],flip:[231,0],freecell:[250,0],gates:[30,0],guess:[263,0],hole:[276,0],horde:[192,0],jumper:[28,0],kletochki:[168,1],kosynka:[1,0],krokodil:[77,0],kubomir:[126,0],lights:[47,0],lock:[41,0],ludo:[274,0],mahjong:[320,0],memory:[301,0],miner:[303,0],nardy:[350,0],parking:[343,0],pauk:[250,0],pegs:[300,0],pet:[250,0],planet:[31,0],planets:[31,0],podzem:[179,1],pool:[250,0],popit:[265,0],pour:[212,0],raid:[274,0],reaction:[24,0],repeat:[277,0],riddles:[323,0],road:[26,0],sea:[286,0],shield:[212,0],slice:[42,0],sling:[2,0],snake:[146,0],spinner:[221,0],studio3d:[18,0],sudoku:[225,1],td:[333,0],terra:[104,0],tiles:[300,0],tower:[24,0],ttt:[345,0],twolanes:[353,0],unity:[313,0],uno:[301,0],watersort:[1,0],words:[197,0],world:[179,0],zigzag:[24,0]};
  // короткая подпись под названием (без неё — начало описания игры, одной строкой)
  const TAGS = { world: 'Онлайн-город с играми', planet: 'Круглая планета в 3D', terra: 'Копай, насыпай, летай', kubomir: 'Свой мир из кубиков', horde: 'Выживи 10 минут: вдвоём или наперегонки',
    chess: 'Онлайн и с ботом', words: 'Слово дня', durak: 'До 4 игроков', studio3d: 'Свой 3D-мир со скриптами', unity: 'Игры игроков на Unity', photo: 'Обрежь, поправь, подпиши' };
  // настоящий кадр игры вместо рисунка с открытки: у этих игр открытка — плоский значок (пешка, пика, трефа) или её нет вовсе (инструменты).
  // img/hub/shot/<id>.webp — кадр самой игры на сайте (тёмная тема, 1280×800), 4:3 под карточку; страница игры кадрирует его в 16:9
  const SHOT = new Set(['chess', 'durak', 'checkers', 'freecell', 'studio', 'photo']);
  // без картинки-открытки (значок на цвете)
  const NO_ART = new Set(['studio', 'wardrobe', 'clicker', 'quiz', 'wheel', 'random', 'typing', 'photo', 'cps', 'fonts', 'sprites']);
  const ROWS = [
    { id: 'world', title: 'Наш мир', items: ['e-play', 'e-creative', 'world', 'kubomir', 'planet', 'terra', 'podzem'] },
    { id: 'modes', title: 'Режимы', items: ['e-klet', 'e-hole2', 'e-kolesoboy', 'e-pzh', ...AUTO, 'horde', 'arena', 'raid', 'chervyachki', 'td', 'krokodil'], all: '/play', allText: 'Все →' },
    { id: 'mini', title: 'Мини-игры', items: ['chess', 'words', 'durak', '2048', 'uno', 'sudoku', 'domino', 'sea', 'snake', 'ludo', 'mahjong', 'kosynka'], all: '/play' },
  ];


  // ═══ Что за игра (режим движка или игра сайта) → данные карточки ═══
  function item(id){
    if (!ID_RE.test(String(id))) return null;
    if (ENGINE[id]) {
      const t = (H() && H().TILES || []).find(t => t.id === ENGINE[id].tile); if (!t && ENGINE[id].auto) return null;   // плитка выключена (ENGINE_BOARD)
      return Object.assign({ id, href: page(id), play: (t || {}).href || page(id), join: (LIST.find(g => g.page === id) || {}).id || '' }, ENGINE[id]);
    }
    const g = games().find(x => x.id === id); if (!g) return null;
    const play = g.href ? (root.D37Route && D37Route.href ? D37Route.href(g.href) : g.href) : '/play/' + g.id;
    return { id, href: page(id), play, title: g.title, icon: g.icon, tag: TAGS[id] || String(g.desc || ''), age: g.age && g.age !== '0+' ? g.age : '', art: NO_ART.has(id) ? '' : id, shot: SHOT.has(id) ? 'img/hub/shot/' + id + '.webp' : '', color: g.color || '', actG: g.id };
  }
  // сколько играют сейчас (общее «кто онлайн»: только те, кто сам показывает, чем занят) — то же правило, что на странице игры
  function nowCount(it){
    try { const M = root.D37Mode; return M && M._playing ? M._playing({ id: it.id, join: it.join || '', actG: it.actG || '', kind: it.join ? 'engine' : 'site' }).length : 0; } catch (e) { return 0; }
  }
  // Рисунок игры в рамку (карточка 4:3 или картинка страницы 16:9): цветной фон и рисунок целиком по центру. Нет записи в ART — false.
  const artBg = hue => 'radial-gradient(120% 90% at 80% 0%,rgba(255,255,255,.22),transparent 55%),linear-gradient(135deg,hsl(' + ((hue + 40) % 360) + ' 62% 38%),hsl(' + ((hue + 72) % 360) + ' 64% 20%))';
  function art(box, id, aspect, lazy){
    const a = Object.hasOwn(ART, id) ? ART[id] : null; if (!a) return false;
    box.style.background = artBg(a[0]);
    const im = el('img', 'hv-art' + (a[1] ? ' hv-art-sc' : '')); im.alt = ''; im.decoding = 'async'; if (lazy !== false) im.loading = 'lazy';
    im.addEventListener('load', () => box.classList.add('has')); im.addEventListener('error', () => im.remove());
    im.src = 'img/hub/art/' + id + '.webp';
    box.appendChild(im);
    return true;
  }
  function cover(it){
    const cov = el('span', 'hv-cov');
    // свой цвет режима; у игры без рисунка (инструменты) — яркий фон по её id, значок сверху
    if (it.g) cov.style.background = it.g; else if (!it.art || !Object.hasOwn(ART, it.art)) { let h = 0; for (const ch of String(it.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; cov.style.background = artBg(h % 360); }
    cov.appendChild(el('span', 'hv-emo', it.icon));
    if (it.shot) {
      const im = el('img', 'hv-shot'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      im.addEventListener('load', () => cov.classList.add('has')); im.addEventListener('error', () => im.remove());
      im.src = it.shot; cov.appendChild(im);
    } else if (it.art) art(cov, it.art, 4 / 3);
    if (it.age) cov.appendChild(el('i', 'hv-age', it.age));
    const on = el('i', 'hv-on'); on.hidden = true; cov.appendChild(on);
    return cov;
  }
  function card(it){
    const a = el('a', 'hv-card'); a.href = it.href; a.dataset.game = it.id;
    a.append(cover(it), el('b', 'hv-tt', it.title), el('span', 'hv-tag', it.tag || ''));
    a._it = it;
    return a;
  }
  // карточка-ссылка без страницы игры (инструменты: студия, гардероб, «все игры»)
  function tool(id, icon, title, tag, href, g){
    const a = el('a', 'hv-card hv-tool'); a.href = href; a.dataset.game = id;
    const cov = el('span', 'hv-cov'); cov.style.background = g; cov.appendChild(el('span', 'hv-emo', icon));
    a.append(cov, el('b', 'hv-tt', title), el('span', 'hv-tag', tag));
    return a;
  }
  function section(id, title, all, allText){
    const sec = el('section', 'hv-sec'); sec.dataset.row = id;
    const head = el('div', 'hv-sh'); head.appendChild(el('h2', 'hv-h', title));
    if (all) { const a = el('a', 'hv-all', allText || 'Все →'); a.href = all; head.appendChild(a); }
    const strip = el('div', 'hv-strip');
    sec.append(head, strip);
    return { sec, strip };
  }

  // ═══ Недавние: что человек открывал (страницы игр пишут сюда; только id из нашего списка) ═══
  const RECENT = 'd37_hub_recent';
  function recent(){ try { const l = JSON.parse(localStorage.getItem(RECENT) || '[]'); return Array.isArray(l) ? l.filter(x => typeof x === 'string' && ID_RE.test(x)).slice(0, 8) : []; } catch (e) { return []; } }
  function seen(id){
    if (!ID_RE.test(String(id)) || /^(ugc|unity)-/.test(id)) return;
    try { localStorage.setItem(RECENT, JSON.stringify([id, ...recent().filter(x => x !== id)].slice(0, 8))); } catch (e) {}
  }

  // ═══ «Продолжить»: твой мир (сколько наиграно, где ты на пути; ▶ — сразу в игру) и недавние игры ═══
  function contCard(it, line, playHref, playLabel){
    const box = el('div', 'hv-cont'); box.dataset.game = it.id;
    const a = el('a', 'hv-cont-main'); a.href = it.href;
    const tx = el('span', 'hv-cont-tx');
    tx.append(el('b', 'hv-tt', it.title), el('span', 'hv-tag', line));
    a.append(cover(it), tx);
    const go = el('a', 'hv-go', '▶'); go.href = playHref; go.title = playLabel; go.setAttribute('aria-label', playLabel + ': ' + it.title);
    box.append(a, go);
    return box;
  }
  async function contRow(wrap){
    const h = H(), U = h && h._ui; if (!h || !U) return;
    const { sec, strip } = section('continue', 'Продолжить');
    strip.classList.add('hv-strip-cont');
    wrap.appendChild(sec);
    const get = k => h._idb.get(k).catch(() => null);
    const [rec, cre] = await Promise.all([get(U.WORLD), get('creative')]);
    if (!sec.isConnected) return;
    const has = r => !!(r && r.bytes && r.bytes.length);
    const step = has(rec) ? h.pathStep(rec) : -1, stepName = step >= 0 && h.PATH[step] ? h.PATH[step][0] + ' ' + h.PATH[step][1] : '';
    strip.appendChild(contCard(item('e-play'), has(rec) ? h.fmtMin(rec.gt) + ' в игре' + (stepName ? ' · ' + stepName : '') : 'Ещё не начат — начнёшь клеткой в луже',
      has(rec) ? '/hub/play' : '/hub/play/new', has(rec) ? 'Продолжить' : 'Начать'));
    if (has(cre)) strip.appendChild(contCard(item('e-creative'), h.fmtMin(cre.gt) + ' в игре', '/hub/creative', 'Продолжить'));
    for (const id of recent()) {
      if (id === 'e-play' || (id === 'e-creative' && has(cre))) continue;
      const it = item(id); if (!it) continue;
      strip.appendChild(contCard(it, it.tag || '', /^(\/|#\/)[A-Za-z0-9/_.%?=&#-]*$/.test(it.play) ? it.play : it.href, 'Играть'));
      if (strip.childElementCount >= 6) break;
    }
    paintNow(wrap); fit(wrap);
  }

  // ═══ Строка мелких кнопок (бывшие плитки): те же действия; data-tile — прежние имена ═══
  function bar(wrap){
    const h = H(), U = h && h._ui; if (!U) return;
    const nav = el('nav', 'hv-bar'); nav.setAttribute('aria-label', 'Настройки и помощь');
    const b = (id, icon, text, fn, href, short) => {
      const x = el(href ? 'a' : 'button', 'hv-util'); if (href) x.href = href; else x.type = 'button';
      x.dataset.tile = id;
      x.append(el('span', 'hv-util-ic', icon), el('span', 'hv-util-t', text));
      if (short) { x.lastChild.dataset.short = short; x.title = text; x.setAttribute('aria-label', text); }
      if (fn) x.addEventListener('click', fn);
      nav.appendChild(x); return x;
    };
    b('wardrobe', '👕', 'Гардероб', null, '/hub/wardrobe');
    const g = b('gfx', '✨', 'Графика', () => { U.gfxPick(null); gs.textContent = U.gfxNow().label; g.title = 'Графика: ' + U.gfxNow().label + ' — ' + U.gfxNow().sub + '. Нажми — следующий вариант'; });
    const gs = el('span', 'hv-util-v', U.gfxNow().label); g.appendChild(gs);
    g.title = 'Графика: ' + U.gfxNow().label + ' — ' + U.gfxNow().sub + '. Нажми — следующий вариант';
    b('howto', '🎓', 'Как играть', U.howto);
    b('save', '💾', 'Сохранение', U.saveSheet);
    b('shots', '📸', 'Снимки', () => U.shotsSheet());
    b('invite', '📍', 'Позвать друга', e => h.invite(e), null, 'Позвать');
    wrap.appendChild(nav);
  }

  // ═══ Кто ты: ник, персонаж (в гардероб), друзья онлайн, «Войти» ═══
  const BODY = { girl: '👧', boy: '👦', mannequin: '🧍' };
  function who(head){
    const h = H(), u = me(), p = prof();
    const box = el('div', 'hv-me');
    const look = h ? h.lookNow() : { body: 'girl' };
    const av = el('a', 'hv-me-av', BODY[look.body] || BODY.girl); av.href = '/hub/wardrobe'; av.title = 'Гардероб'; av.setAttribute('aria-label', 'Гардероб');
    const tx = el('span', 'hv-me-tx');
    tx.appendChild(el('b', '', String(u ? (p && p.nick || 'игрок') : 'Гость').slice(0, 40)));
    const fr = el('span', 'hv-me-fr'); tx.appendChild(fr);
    box.append(av, tx);
    if (u) { try { root.D37HubCat && D37HubCat.friends && D37HubCat.friends(fr); } catch (e) {} }
    else {
      fr.textContent = 'всё сохранится в этом браузере';
      const b = el('button', 'hv-login', 'Войти'); b.type = 'button'; b.title = 'Войди — мир и образ будут на любом устройстве';
      b.addEventListener('click', () => { try { root.openGlobalAuth && root.openGlobalAuth(); } catch (e) {} });
      box.appendChild(b);
    }
    head.appendChild(box);
  }

  // ═══ Друзья: кто во что играет, «Присоединиться» (владелец 04.12: «и кто из друзей во что играет») ═══
  // Данные — те же, что у телефона сайта и кнопки «Присоединиться» в списке друзей: D37Phone.friends / friendStatus (занятие друг
  // показывает сам; комнату — только если разрешил), куда войти — D37Join.joinTarget (комната игры движка) или D37Phone.actJoin (мир,
  // комната игры сайта). Ники — только textContent. o: { game, actG — сначала те, кто в этой игре; full — писать и про пустой список }
  // Возвращает число друзей онлайн (для меню: нет никого — блок не показываем).
  async function friendsPanel(box, o){
    o = o || {};
    const P = root.D37Phone, J = root.D37Join;
    const say = t => { box.textContent = ''; if (o.full) box.appendChild(el('p', 'md-dim', t)); };
    if (!me()) { say('Войди в аккаунт — увидишь, во что играют друзья, и сможешь зайти к ним.'); return 0; }
    if (!P || !P.friends || !P.friendStatus) { say('Список друзей сейчас недоступен.'); return 0; }
    let ids = [], sts = new Map();
    try { ids = ((await P.friends(false)) || {}).list || []; ids = ids.slice(0, 200); if (ids.length) sts = await P.friendStatus(ids); } catch (e) {}
    if (!box.isConnected) return 0;
    if (!ids.length) { say('Друзей пока нет. Позови кого-нибудь ссылкой — играть вместе веселее.'); return 0; }
    const rows = [];
    for (const [id, s] of sts) {
      if (!s || !s.online) continue;
      const a = s.a || {}, d = a.d || null;
      const here = !!((o.game && d && d.g === o.game) || (o.actG && a.g === o.actG));
      const busy = !!(a.g || a.w || a.s || a.j || d);
      let t = null; try { t = J && J.ON() && J.joinTarget ? J.joinTarget(a) : null; } catch (e) {}
      let alt = null; try { alt = !t && P.actJoin ? P.actJoin(a) : null; } catch (e) {}
      rows.push({ id, a, here, busy, t, alt, nick: String((P.prof && P.prof(id) || {}).nick || 'друг').slice(0, 24), text: P.actText ? P.actText(a) : '' });
    }
    rows.sort((x, y) => (y.here - x.here) || (y.busy - x.busy) || x.nick.localeCompare(y.nick));
    box.textContent = '';
    if (!rows.length) { say('Сейчас никто из друзей не на сайте (друзей: ' + ids.length + ').'); return 0; }
    const cap = box.dataset.all ? 200 : o.full ? 12 : 8;
    for (const r of rows.slice(0, cap)) {
      const row = el('div', 'hv-fr' + (r.here ? ' here' : ''));
      const nick = el('button', 'hv-fr-n', r.nick); nick.type = 'button'; nick.dataset.miniUid = r.id; nick.dataset.miniNick = r.nick; nick.title = 'Открыть карточку';
      const tx = el('span', 'hv-fr-tx'); tx.append(nick, el('span', 'hv-fr-a', r.here ? 'играет здесь' : r.text));
      row.append(tx);
      if (r.t && /^\/hub\/play\/[a-z0-9]+\/[A-Za-z0-9-]+$/.test(r.t.href)) { const b = el('button', 'hv-fr-j', '▶ Войти'); b.title = 'Присоединиться к игре друга'; b.type = 'button'; b.addEventListener('click', () => { if (root.D37Route && D37Route.go) D37Route.go(r.t.href); else location.href = r.t.href; }); row.appendChild(b); }
      else if (r.alt && P.goJoin) { const b = el('button', 'hv-fr-j', '▶ К другу'); b.type = 'button'; b.title = String(r.alt.label || '').slice(0, 60); b.addEventListener('click', () => { try { P.goJoin(r.id, r.a); } catch (e) {} }); row.appendChild(b); }
      box.appendChild(row);
    }
    if (rows.length > cap) { const more = el('button', 'hv-fr-more', 'все ' + rows.length); more.type = 'button'; more.addEventListener('click', () => { box.dataset.all = '1'; friendsPanel(box, o).catch(() => {}); }); box.appendChild(more); }
    return rows.length;
  }
  // меню: ряд «Друзья играют» — только когда кто-то из друзей онлайн; обновляется раз в 20 с
  function friendsRow(wrap, before){
    if (!me()) return;
    const sec = el('section', 'hv-sec hv-friends'); sec.dataset.row = 'friends'; sec.hidden = true;
    const head = el('div', 'hv-sh'); head.appendChild(el('h2', 'hv-h', 'Друзья играют'));
    const box = el('div', 'hv-frs');
    sec.append(head, box);
    wrap.insertBefore(sec, before || null);
    const tick = async () => { if (!sec.isConnected) { clearInterval(t); return; } if (document.hidden) return; const n = await friendsPanel(box, {}).catch(() => 0); sec.hidden = !n; };
    const t = setInterval(tick, 20000);
    tick();
  }

  // «● N» на карточках: сколько играют сейчас
  function paintNow(wrap){
    for (const c of wrap.querySelectorAll('.hv-card, .hv-cont-main')) {
      const it = c._it || (c.parentElement && c.parentElement.dataset.game && item(c.parentElement.dataset.game)); if (!it) continue;
      const on = c.querySelector('.hv-on'); if (!on) continue;
      const n = nowCount(it);
      on.hidden = !n; on.textContent = n ? '● ' + n : ''; if (n) on.title = 'Играют сейчас: ' + n;
    }
  }

  // ПК (ряды сеткой): в каждом ряду — ровно одна полная строка карточек, без одиноких хвостов; что не влезло, открывается по «Все →»
  // (на телефоне ряды листаются вбок — там видно всё)
  const WIDE = () => { try { return matchMedia('(min-width:900px)').matches; } catch (e) { return false; } };
  function fit(wrap){
    for (const strip of wrap.querySelectorAll('.hv-strip')) {
      let cols = 0; if (WIDE()) { try { cols = getComputedStyle(strip).gridTemplateColumns.split(' ').filter(Boolean).length; } catch (e) {} }
      [...strip.children].forEach((c, i) => c.classList.toggle('hv-x', cols > 0 && i >= cols));
    }
  }

  // ═══ Меню ═══
  function menu(host){
    if (!host) return;
    const h = H(), U = h && h._ui;
    host.textContent = '';
    const wrap = el('div', 'hub wrap hv');
    const head = el('div', 'hv-head');
    head.appendChild(el('h1', 'hv-h1', 'Игры'));
    who(head);
    wrap.appendChild(head);
    bar(wrap);
    try { const J = U && U.join(); if (J) J.lobby(wrap, { slim: true }); } catch (e) {}   // «С людьми»: быстрая игра + код (прячется сам без моста движка)
    host.appendChild(wrap);
    friendsRow(wrap);
    contRow(wrap).catch(() => {});
    for (const r of ROWS) {
      const list = r.items.map(item).filter(Boolean); if (!list.length) continue;
      const total = r.id === 'mini' ? games().length : 0;
      const { sec, strip } = section(r.id, r.title, r.all, total ? 'Все ' + total + ' →' : r.allText || '');
      for (const it of list) strip.appendChild(card(it));
      if (r.id === 'mini') strip.appendChild(tool('all', '🎲', 'Все игры', total ? total + ' игр в каталоге' : 'Каталог игр', r.all, 'linear-gradient(135deg,#334155,#6d28d9)'));
      wrap.appendChild(sec);
    }
    // Творчество: студия (главная студии — инструмент, без страницы-подкладки), 3D-мир, Unity, фото
    {
      const { sec, strip } = section('make', 'Творчество');
      const st = (h && h.TILES || []).find(t => t.id === 'studio');
      if (st) strip.appendChild(tool('studio', st.icon, st.title, st.sub, st.href, 'linear-gradient(135deg,#9a3412,#f59e0b)'));
      for (const id of ['studio3d', 'unity', 'photo', 'sprites', 'fonts']) { const it = item(id); if (it && !(st && st.href === '/play/' + id)) strip.appendChild(card(it)); }
      strip.appendChild(tool('wardrobe', '👕', 'Гардероб', 'Девочка, мальчик или манекен', '/hub/wardrobe', 'linear-gradient(135deg,#be185d,#f472b6)'));
      wrap.appendChild(sec);
    }
    try { root.D37HubCat && D37HubCat.row(wrap, { slim: true }); } catch (e) {}   // «Игры игроков» (hub-catalog.js)
    const note = el('details', 'hv-note');
    note.appendChild(el('summary', '', 'Что уже есть в новом движке'));
    note.appendChild(el('p', '', 'Один мир на планете: новый мир начинается клеткой в приливной луже, дальше — существо, племя, посёлок; рубка, ремесло, стройка, ' +
      'карта (M), дневник пути (J) и компас; можно прилететь в свой мир с орбиты. Творческий режим — свободный полёт. Это первая версия: если что-то сломалось — напиши в чат.'));
    wrap.appendChild(note);
    paintNow(wrap);
    // «кто онлайн» слушаем, пока меню на странице: ушли со страницы (или меню перерисовано) — слушатели снимаются сразу
    const onOnline = () => { if (!wrap.isConnected) { off(); return; } paintNow(wrap); };
    const onRoute = () => setTimeout(() => { if (!wrap.isConnected) off(); }, 0);
    let rt = 0; const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (wrap.isConnected) fit(wrap); else off(); }, 150); };
    const off = () => { root.removeEventListener('d37:online', onOnline); root.removeEventListener('d37:route', onRoute); root.removeEventListener('resize', onSize); };
    root.addEventListener('resize', onSize);
    fit(wrap);
    root.addEventListener('d37:online', onOnline);
    root.addEventListener('d37:route', onRoute);
  }

  root.D37Hub2 = { menu, item, seen, recent, friendsPanel, art, artBg, ENGINE, ROWS, ART, SHOT };
})();
