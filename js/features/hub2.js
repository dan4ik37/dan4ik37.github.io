// ═══════════════════════════════════════
//  🎮 МЕНЮ ИГР /hub «КАК В РОБЛОКСЕ» (R-LATE-1203-09, владелец 03.12: «слишком громадный интерфейс… всё подряд напихали; у режима
//  должна быть подкладка — не сразу играть, а как в РБ зайти; „Играть с людьми“ переделать»)
// ═══════════════════════════════════════
// Вызывает js/features/hub.js (renderMenu, когда HUB_V2 включён). Что на странице, сверху вниз:
//   • узкая шапка: «Игры», «Друзья» (/hub/people), кто ты (ник, персонаж — в гардероб), друзья онлайн, «Войти» гостю;
//   • поиск, категории, отбор по времени и числу игроков, «Удиви меня», открытые серверы, полки — js/features/hub-find.js;
//   • «Недавние» и «С друзьями недавно» — здесь;
//   • внизу мелкие кнопки: Гардероб, Графика, Как играть, Сохранение, Снимки, Позвать друга.
// Карточка открывает СТРАНИЦУ игры /hub/mode/<id> (js/features/modepage.js): картинка, «Играть», настройки режима, комнаты, кто играет.
// Картинки: у режимов движка — настоящие кадры img/hub/face (большие) и img/hub/more (ещё кадры), у игр сайта — img/hub/shot/<id>.webp.
// Все грузятся лениво. Чужого текста здесь нет (ники друзей рисует hub-catalog.js через textContent).
// Откат — HUB_V2 = false (js/core/config.js): меню плитками, как раньше.
(() => {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  if (root.D37Hub2) return;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const ic = (name, cls) => (root.D37Ic ? root.D37Ic(name, cls) : el('span', cls));   // линейный значок сайта (js/core/ic.js)
  const H = () => root.D37Hub || null;
  const me = () => { try { return typeof currentUser !== 'undefined' && currentUser ? currentUser : null; } catch (e) { return null; } };
  const prof = () => { try { return typeof currentProfile !== 'undefined' && currentProfile ? currentProfile : null; } catch (e) { return null; } };
  const KOL_ROOMS = !(typeof ROOMS_ON !== 'undefined' && ROOMS_ON.kolesoboy === false);   // комнаты «Колесобоя» (js/core/config.js)
  const games = () => { try { return typeof GAMES !== 'undefined' && Array.isArray(GAMES) ? GAMES : []; } catch (e) { return []; } };
  const ID_RE = /^[a-z0-9][a-z0-9_-]{1,39}$/i;
  const PEOPLE = () => { try { return typeof ENTRY_MENU !== 'undefined' && !!ENTRY_MENU; } catch (e) { return false; } };   // страница /hub/people (js/features/people.js)
  const page = id => '/hub/mode/' + encodeURIComponent(id);

  // ═══ Режимы движка: свои названия, кадры и коды комнат (страницы — modepage.js ENGINE) ═══
  // shot — кадр игры на карточке, pic — он же крупно на странице режима, clip — три секунды игры без звука: идут, пока мышь на карточке;
  // more — другие кадры для страницы режима. Кадры — настоящие (img/hub/face, more, clip), g — цвет, пока картинка грузится; ic — значок.
  // seats — сколько мест стоит в новой комнате сразу; alone — слова кнопки «один» там, где ботов нет (js/features/entry.js)
  const NEWYEAR = (Array.isArray(root.D37_ENGINE_GAMES) ? root.D37_ENGINE_GAMES : []).some(g => g.id === 'newyear');   // 31.12: выключатель ENGINE_NEWYEAR
  const ENGINE = {
    ...(NEWYEAR ? { 'e-newyear': { tile: 'newyear', title: 'Новый год с dan4ik37', icon: '🎄', ic: 'spark', shot: 'img/hub/face/newyear-s.webp', pic: 'img/hub/face/newyear.webp', tag: 'Ёлка, сцена и салют · вместе', desc: 'Снежный двор под ночным небом: наряженная ёлка, сцена, гирлянды и люди вокруг. Катайся на ватрушке, играй в снежки и тир, води хоровод, пускай свои ракеты. Заходи по ссылке и встречай Новый год вместе со всеми. Большой салют запускает хозяин комнаты.', join: 'newyear', seats: 12, alone: 'Погулять одному', g: 'radial-gradient(circle at 50% 78%,#fde68a 0 5%,#166534 24%,transparent 46%),linear-gradient(180deg,#050a1e,#1e3a8a 70%,#dbeafe)' } } : {}),
    'e-play': { tile: 'play', title: 'Твой мир', icon: '🌍', ic: 'planet', tag: 'Планета D37: от клетки до космоса', shot: 'img/hub/face/planet-s.webp', pic: 'img/hub/face/planet.webp', more: ['img/hub/more/planet-1.webp', 'img/hub/more/planet-2.webp', 'img/hub/more/planet-3.webp'], g: 'linear-gradient(135deg,#14532d,#22c55e)' },
    'e-creative': { tile: 'creative', title: 'Творческий режим', icon: '🪐', ic: 'blocks', tag: 'Строй без материалов, летай', shot: 'img/hub/face/creative-26-s.webp', pic: 'img/hub/face/creative-26.webp', g: 'linear-gradient(135deg,#0b1030,#1e3a8a 60%,#60a5fa)' },
    'e-klet': { tile: 'klet', title: 'Клеточки', icon: '🟢', ic: 'gamepad', tag: 'Ешь и расти · с людьми и ботами', desc: 'Ешь, расти, делись — на движке D37: в комнате с людьми и друзьями (комната живёт, пока её хозяин в игре), а пока людей мало — с ботами.', shot: 'img/hub/face/klet-26-s.webp', pic: 'img/hub/face/klet-26.webp', join: 'klet2', g: 'linear-gradient(135deg,#065f46,#10b981)' },
    'e-hole2': { tile: 'hole2', title: 'Чёрная дыра 2', icon: '🕳️', ic: 'planet', shot: 'img/hub/face/hole2-26-s.webp', pic: 'img/hub/face/hole2-26.webp', tag: 'Глотай всё вокруг · с людьми и ботами', desc: 'Глотай всё вокруг и расти — на движке D37: в комнате с людьми и друзьями (комната живёт, пока её хозяин в игре), а пока людей мало — с ботами.', join: 'hole2', g: 'radial-gradient(circle at 50% 55%,#fde68a 0 18%,#f97316 34%,#7c3aed 62%,#1e1b4b 100%)' },
    'e-worms': { tile: 'worms', title: 'Червячки 2', icon: '🐛', ic: 'gamepad', tag: 'Под землёй · с людьми и ботами', desc: 'Ешь, расти и рой ходы. Закрыли дорогу — ныряй под чужой хвост. Прицепись к другу — и поедете поездом. В комнате — с людьми, а пока их мало — с ботами.', shot: 'img/hub/worms.webp', pic: 'img/hub/worms.webp', join: 'worms', g: 'linear-gradient(135deg,#3b1f0e,#92400e 60%,#d97706)' },   // R-LATE-1223-24
    // 19.12 пре-демо (владелец: «выложить, но написать пре-демо»): один против ботов, без комнат
    'e-kolesoboy': { tile: 'kolesoboy', title: 'Колесобой — пре-демо', icon: '🚗', ic: 'car', shot: 'img/hub/face/kolesoboy-26-s.webp', pic: 'img/hub/face/kolesoboy-26.webp', clip: 'img/hub/clip/kolesoboy.mp4', more: ['img/hub/more/kolesoboy-26-1.webp', 'img/hub/more/kolesoboy-26-2.webp'], tag: 'Пре-демо · машины и мяч, с ботами' + (KOL_ROOMS ? ' и в комнате' : ''), desc: 'Пре-демо: машины и мяч на настоящей планете — с ботами' + (KOL_ROOMS ? ', а в комнате — с друзьями' : '') + '. Это ранняя версия: многое ещё поменяется.', g: 'linear-gradient(135deg,#7c2d12,#f97316 60%,#fde68a)' },
    'e-pzh': { tile: 'pzh', title: 'Пж Зарегай 2 — пре-демо', icon: '💣', ic: 'bomb', shot: 'img/hub/face/pzh-26-s.webp', pic: 'img/hub/face/pzh-26.webp', more: ['img/hub/more/pzh-26-1.webp', 'img/hub/more/pzh-26-2.webp', 'img/hub/more/pzh-26-3.webp'], tag: 'Пре-демо · заложи или обезвредь, против ботов', desc: 'Пре-демо: раунды «заложи / обезвредь» с оружием — с ботами' + (typeof ROOMS_ON !== 'undefined' && ROOMS_ON.pzh === false ? '' : ', а в комнате — с друзьями') + '. Это ранняя версия: многое ещё поменяется.', g: 'linear-gradient(135deg,#1f2937,#b91c1c 60%,#fca5a5)' },
  };
  // Остальные игры движка, в которые играют вместе (список пишет движок — js/core/engine-games.js): карточка и страница делаются сами из слов
  // движка. Свои слова, кадр и цвет — строкой выше, если захочется.
  const LIST = Array.isArray(root.D37_ENGINE_GAMES) ? root.D37_ENGINE_GAMES : [], AUTO = LIST.filter(g => g.menu && !ENGINE[g.page]).map(g => g.page);
  for (const g of LIST) if (AUTO.includes(g.page)) ENGINE[g.page] = { tile: g.id, title: g.title, icon: g.icon, tag: g.about, desc: g.about, auto: 1 };
  // короткая подпись под названием (без неё — начало описания игры, одной строкой)
  const TAGS = { world: 'Онлайн-город с играми', planet: 'Круглая планета в 3D', terra: 'Копай, насыпай, летай', kubomir: 'Свой мир из кубиков', horde: 'Выживи 10 минут: вдвоём или наперегонки',
    chess: 'Онлайн и с ботом', words: 'Слово дня', durak: 'До 4 игроков', studio3d: 'Свой 3D-мир со скриптами', unity: 'Игры игроков на Unity', photo: 'Обрежь, поправь, подпиши' };
  // Кадр игры сайта: img/hub/shot/<id>.webp, 4:3 (снимает его робот на копии сайта; тот же кадр — на /play и /games). Новая игра — новый
  // файл здесь, без записи в коде; без кадра только инструменты — у них линейный значок
  const NO_SHOT = new Set(['wardrobe', 'clicker', 'quiz', 'wheel', 'random', 'typing', 'cps', 'fonts', 'sprites']);
  const shotOf = id => (ID_RE.test(String(id)) && !NO_SHOT.has(id) ? 'img/hub/shot/' + id + '.webp' : '');
  // значок игры или инструмента без рисунка
  const TOOL_IC = { studio: 'blocks', studio3d: 'blocks', unity: 'gamepad', photo: 'image', sprites: 'image', fonts: 'text', wheel: 'wheel', random: 'dice', typing: 'keyboard', cps: 'cursor', clicker: 'cursor', quiz: 'puzzle', wardrobe: 'shirt' };
  // ═══ Что за игра (режим движка или игра сайта) → данные карточки ═══
  function item(id){
    if (!ID_RE.test(String(id))) return null;
    if (ENGINE[id]) {
      const t = (H() && H().TILES || []).find(t => t.id === ENGINE[id].tile); if (!t && ENGINE[id].auto) return null;   // плитка выключена (ENGINE_BOARD)
      return Object.assign({ id, href: page(id), play: (t || {}).href || page(id), join: (LIST.find(g => g.page === id) || {}).id || '' }, ENGINE[id]);
    }
    const g = games().find(x => x.id === id); if (!g) return null;
    const play = g.href ? (root.D37Route && D37Route.href ? D37Route.href(g.href) : g.href) : '/play/' + g.id;
    return { id, href: page(id), play, title: g.title, icon: g.icon, tag: TAGS[id] || String(g.desc || ''), age: g.age && g.age !== '0+' ? g.age : '', shot: shotOf(id), color: g.color || '', actG: g.id };
  }
  // сколько играют сейчас (общее «кто онлайн»: только те, кто сам показывает, чем занят) — то же правило, что на странице игры
  function nowCount(it){
    try { const M = root.D37Mode; return M && M._playing ? M._playing({ id: it.id, join: it.join || '', actG: it.actG || '', kind: it.ugc ? 'player' : it.join ? 'engine' : 'site' }).length : 0; } catch (e) { return 0; }
  }
  // цвет под значком инструмента (по его id)
  const artBg = hue => 'radial-gradient(120% 90% at 80% 0%,rgba(255,255,255,.22),transparent 55%),linear-gradient(135deg,hsl(' + ((hue + 40) % 360) + ' 62% 38%),hsl(' + ((hue + 72) % 360) + ' 64% 20%))';
  function cover(it){
    const cov = el('span', 'hv-cov');
    if (it.g) cov.style.background = it.g; else if (!it.shot) { let h = 0; for (const ch of String(it.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; cov.style.background = artBg(h % 360); }
    if (!it.shot) cov.appendChild(it.emo ? el('span', 'hv-emo', it.emo) : ic(it.ic || TOOL_IC[it.id] || 'gamepad', 'hv-ic'));   // emo — значок, который выбрал автор игры
    if (it.shot) {
      const im = el('img', 'hv-shot'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      im.addEventListener('load', () => cov.classList.add('has')); im.addEventListener('error', () => im.remove());
      im.src = it.shot; cov.appendChild(im);
    }
    if (it.age) cov.appendChild(el('i', 'hv-age', it.age));
    const on = el('i', 'hv-on'); on.hidden = true; cov.appendChild(on);
    return cov;
  }
  // Мышь на карточке — в ней идут три секунды самой игры, без звука (файл грузится только тогда). Не играет: на телефоне, в «Слабом»
  // режиме, без движения и при экономии трафика.
  function live(a, it){
    if (!it.clip) return;
    let v = null, t = 0;
    const can = () => { try { return document.documentElement.classList.contains('n-can-move') && matchMedia('(hover:hover) and (pointer:fine)').matches && !(navigator.connection && navigator.connection.saveData); } catch (e) { return false; } };
    a.addEventListener('pointerenter', () => {
      if (v || !can()) return;
      t = setTimeout(() => {
        v = el('video', 'hv-clip'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('aria-hidden', 'true'); v.src = it.clip;
        v.addEventListener('playing', () => v && v.classList.add('on'));
        a.querySelector('.hv-cov').appendChild(v); v.play().catch(() => {});
      }, 160);
    });
    a.addEventListener('pointerleave', () => { clearTimeout(t); if (!v) return; const x = v; v = null; x.classList.remove('on'); setTimeout(() => { x.pause(); x.removeAttribute('src'); x.load(); x.remove(); }, 220); });
  }
  function card(it){
    const a = el('a', 'hv-card'); a.href = it.href; a.dataset.game = it.id;
    a.append(cover(it), el('b', 'hv-tt', it.title), el('span', 'hv-tag', it.tag || ''));
    a._it = it;
    live(a, it);
    return a;
  }
  // карточка каталога: сама карточка — страница игры, под ней «Играть» и «Об игре» (владелец 26.12: «не видел, чтобы на страницу можно было
  // перейти»). Есть открытый сервер — «Войти 3/8», сразу к людям. Режим движка с людьми: «Играть» ищет сервер, нет никого — предлагает свой
  function paintPlay(b, it){
    const r = root.D37HubFind ? D37HubFind.roomFor(it) : null;
    b.classList.toggle('live', !!r); b._room = r;
    b.lastChild.textContent = r ? 'Войти ' + r.n + '/' + r.max : 'Играть';
    b.href = r && r.href || (it.join ? it.href : it.play);
  }
  function tile(it, note){
    const box = el('div', 'hv-item'), acts = el('div', 'hv-acts');
    const b = el('a', 'hv-play'); b.append(ic('play'), el('span')); b._it = it; paintPlay(b, it);
    b.addEventListener('click', ev => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      if (b._room) { ev.preventDefault(); D37HubFind.enter(b._room); }
      else if (it.join && !it.alone && root.D37Join && D37Join.ON() && D37Join.avail()) { ev.preventDefault(); D37Join.quickPlay(it.join, null, { srv: true }); }
    });
    const m = el('a', 'hv-more', 'Об игре'); m.href = it.href; m.setAttribute('aria-label', 'Об игре «' + it.title + '»');
    acts.append(b, m);
    const c = card(it);
    if (note) c.appendChild(el('span', 'hv-num', note));
    if (root.D37HubFind) c.appendChild(el('span', 'hv-meta', D37HubFind.meta(it)));
    if (it.ugc) c.appendChild(el('span', 'hv-num', 'Запусков: ' + it.plays + (it.likes ? ' · ♥ ' + it.likes : '')));
    else if (root.D37HubFind && D37HubFind.weekOf(it) >= 5) c.appendChild(el('span', 'hv-num', 'Играли за неделю: ' + D37HubFind.weekOf(it)));
    box.append(c, acts);
    return box;
  }
  // карточка-ссылка без страницы игры (инструменты: студия, гардероб, «все игры»)
  function tool(id, name, title, tag, href, g){
    const a = el('a', 'hv-card hv-tool'); a.href = href; a.dataset.game = id;
    const cov = el('span', 'hv-cov'); cov.style.background = g; cov.appendChild(ic(name, 'hv-ic'));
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

  // ═══ «Недавние»: во что играл (hub-find.js plays; ▶ — сразу в игру), мир — со временем и шагом пути. Ещё ни во что — полки нет ═══
  function contCard(it, line, playHref, playLabel){
    const box = el('div', 'hv-cont'); box.dataset.game = it.id;
    const a = el('a', 'hv-cont-main'); a.href = it.href;
    const tx = el('span', 'hv-cont-tx');
    tx.append(el('b', 'hv-tt', it.title), el('span', 'hv-tag', line));
    a.append(cover(it), tx);
    const go = el('a', 'hv-go'); go.appendChild(ic('play')); go.href = playHref; go.title = playLabel; go.setAttribute('aria-label', playLabel + ': ' + it.title);
    box.append(a, go);
    return box;
  }
  const ago = t => { const d = Math.floor((new Date().setHours(24, 0, 0, 0) - t) / 864e5); return d <= 0 ? 'сегодня' : d === 1 ? 'вчера' : d < 7 ? d + ' дн. назад' : new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }); };
  async function contRow(wrap){
    const h = H(), U = h && h._ui, F = root.D37HubFind; if (!h || !U || !F) return () => {};
    const { sec, strip } = section('continue', 'Недавние');
    strip.classList.add('hv-strip-cont'); sec.hidden = true;
    wrap.appendChild(sec);
    const get = k => h._idb.get(k).catch(() => null);
    const [rec, cre] = await Promise.all([get(U.WORLD), get('creative')]);
    const has = r => !!(r && r.bytes && r.bytes.length);
    const step = has(rec) ? h.pathStep(rec) : -1, stepName = step >= 0 && h.PATH[step] ? h.PATH[step][0] + ' ' + h.PATH[step][1] : '';
    const draw = () => {
      if (!sec.isConnected) return;
      strip.textContent = '';
      const log = F.plays(), at = (id, r) => Math.max(log.has(id) ? log.get(id).t : 0, has(r) ? +r.at || 1 : 0), all = new Map([...log].map(([id, x]) => [id, x.t]));
      if (has(rec)) all.set('e-play', at('e-play', rec)); if (has(cre)) all.set('e-creative', at('e-creative', cre));
      for (const [id, t] of [...all].sort((a, b) => b[1] - a[1])) {
        const it = item(id) || F.ugcOf(id); if (!it) continue;
        const r = id === 'e-play' ? rec : id === 'e-creative' ? cre : null, m = (log.get(id) || { m: 0 }).m;
        const line = has(r) ? h.fmtMin(r.gt) + ' в игре' + (id === 'e-play' && stepName ? ' · ' + stepName : '') : [m ? h.fmtMin(m * 60) : '', t > 1 ? ago(t) : ''].filter(Boolean).join(' · ');
        strip.appendChild(contCard(it, line, /^(\/|#\/)[A-Za-z0-9/_.%?=&#-]*$/.test(it.play) ? it.play : it.href, has(r) ? 'Продолжить' : 'Играть'));
        if (strip.childElementCount >= 8) break;
      }
      sec.hidden = !strip.childElementCount;
      paintNow(wrap); fit(wrap);
    };
    draw(); return draw;
  }
  // ═══ «С друзьями недавно»: счёт общих минут ведёт people.js (только в этом браузере) ═══
  async function matesRow(wrap){
    const { sec, strip } = section('mates', 'С друзьями недавно', '/hub/people', 'Все друзья'); sec.hidden = true; wrap.appendChild(sec);
    const P = root.D37Phone, M = root.D37People && D37People.mates ? D37People.mates() : new Map(); if (!me() || !P || !M.size) return;
    try { await P.friends(false); } catch (e) { return; }
    const g = new Map();
    for (const [uid, x] of [...M].sort((a, b) => b[1].t - a[1].t)) for (const id of Object.keys(x.g)) { const n = (P.prof(uid) || {}).nick; if (!n) continue; if (!g.has(id)) g.set(id, []); g.get(id).push(String(n).slice(0, 24)); }
    for (const [id, who] of g) { const it = item((LIST.find(x => x.id === id) || {}).page || id); if (it) strip.appendChild(tile(it, 'Играли: ' + who.slice(0, 2).join(', ') + (who.length > 2 ? ' и ещё ' + (who.length - 2) : ''))); }
    sec.hidden = !strip.childElementCount; paintNow(wrap); fit(wrap);
  }

  // ═══ Строка мелких кнопок (бывшие плитки): те же действия; data-tile — прежние имена ═══
  function bar(wrap){
    const h = H(), U = h && h._ui; if (!U) return;
    const nav = el('nav', 'hv-bar'); nav.setAttribute('aria-label', 'Настройки и помощь');
    const b = (id, icon, text, fn, href, short) => {
      const x = el(href ? 'a' : 'button', 'hv-util'); if (href) x.href = href; else x.type = 'button';
      x.dataset.tile = id;
      x.append(ic(icon, 'hv-util-ic'), el('span', 'hv-util-t', text));
      if (short) { x.lastChild.dataset.short = short; x.title = text; x.setAttribute('aria-label', text); }
      if (fn) x.addEventListener('click', fn);
      nav.appendChild(x); return x;
    };
    b('wardrobe', 'shirt', 'Гардероб', null, '/hub/wardrobe');
    const g = b('gfx', 'spark', 'Графика', () => { U.gfxPick(null); gs.textContent = U.gfxNow().label; g.title = 'Графика: ' + U.gfxNow().label + ' — ' + U.gfxNow().sub + '. Нажми — следующий вариант'; });
    const gs = el('span', 'hv-util-v', U.gfxNow().label); g.appendChild(gs);
    g.title = 'Графика: ' + U.gfxNow().label + ' — ' + U.gfxNow().sub + '. Нажми — следующий вариант';
    b('howto', 'help', 'Как играть', U.howto);
    b('save', 'save', 'Сохранение', U.saveSheet);
    b('shots', 'camera', 'Снимки', () => U.shotsSheet());
    b('invite', 'users', 'Позвать друга', e => h.invite(e), null, 'Позвать');
    b('all', 'trophy', 'Рекорды и задания', null, '/play', 'Рекорды');
    wrap.appendChild(nav);
  }

  // ═══ Кто ты: ник, персонаж (в гардероб), друзья онлайн, «Войти» ═══
  // Портрет: своя картинка профиля, нет её — первая буква ника на цвете части сайта. Старого 2D-персонажа здесь нет: портреты новых
  // существ встанут сюда же (место — .hv-me-av)
  function who(head){
    const u = me(), p = prof();
    const box = el('div', 'hv-me');
    const nick = String(u ? (p && p.nick || 'игрок') : 'Гость').slice(0, 40), face = u && p && /^https:\/\/[^\s"'<>\\]+$/.test(p.avatar_url || '') ? p.avatar_url : '';
    const av = el('a', 'hv-me-av'); if (u) av.textContent = nick.trim().slice(0, 1).toUpperCase(); else av.appendChild(ic('user'));
    if (face) { const im = el('img'); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.addEventListener('error', () => im.remove()); im.src = face; av.appendChild(im); }
    av.href = '/hub/wardrobe'; av.title = 'Гардероб'; av.setAttribute('aria-label', 'Гардероб');
    const tx = el('span', 'hv-me-tx');
    tx.appendChild(el('b', '', nick));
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
      if (r.t && /^\/hub\/play\/[a-z0-9]+\/[A-Za-z0-9-]+$/.test(r.t.href)) { const b = el('button', 'hv-fr-j', 'Войти'); b.title = 'Присоединиться к игре друга'; b.type = 'button'; b.addEventListener('click', () => { if (root.D37Route && D37Route.go) D37Route.go(r.t.href); else location.href = r.t.href; }); row.appendChild(b); }
      else if (r.alt && P.goJoin) { const b = el('button', 'hv-fr-j', 'К другу'); b.type = 'button'; b.title = String(r.alt.label || '').slice(0, 60); b.addEventListener('click', () => { try { P.goJoin(r.id, r.a); } catch (e) {} }); row.appendChild(b); }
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
    if (root.D37People && D37People.ON()) { const a = el('a', 'hv-all', 'Все друзья'); a.href = '/hub/people'; head.appendChild(a); }
    const box = el('div', 'hv-frs');
    sec.append(head, box);
    wrap.insertBefore(sec, before || null);
    const tick = async () => { if (!sec.isConnected) { clearInterval(t); return; } if (document.hidden) return; const n = await friendsPanel(box, {}).catch(() => 0); sec.hidden = !n; };
    const t = setInterval(tick, 20000);
    tick();
  }

  // «● N» на карточках: сколько играют сейчас
  function paintNow(wrap){
    for (const b of wrap.querySelectorAll('.hv-play')) if (b._it) paintPlay(b, b._it);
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
    for (const strip of wrap.querySelectorAll('.hv-strip:not(.hv-strip-many)')) {
      let cols = 0; if (WIDE()) { try { cols = getComputedStyle(strip).gridTemplateColumns.split(' ').filter(Boolean).length; } catch (e) {} }
      [...strip.children].forEach((c, i) => c.classList.toggle('hv-x', cols > 0 && i >= cols));
    }
  }

  // ═══ Меню ═══  (o.cat — открыть сразу на категории: /hub/games — «От игроков»)
  function menu(host, o){
    if (!host) return;
    const h = H(), U = h && h._ui, F = root.D37HubFind;
    host.textContent = '';
    const wrap = el('div', 'hub wrap hv');
    const head = el('div', 'hv-head');
    head.appendChild(el('h1', 'hv-h1', 'Игры'));
    if (PEOPLE()) {   // друзья и кто играет — всегда на виду (ряд «Друзья играют» есть, только когда кто-то онлайн)
      const f = el('a', 'hv-ppl'); f.href = '/hub/people'; f.append(ic('users'), el('span', '', 'Друзья')); head.appendChild(f);
    }
    who(head);
    wrap.appendChild(head);
    const top = el('div'), feed = el('div', 'hv-feed');   // feed — ряды меню; выбран поиск или категория — вместо них сетка (hub-find.js)
    wrap.append(top, feed);
    host.appendChild(wrap);
    let found = null, live = null;
    const ui = { item, ENGINE, tile, cover, section, nowCount, show: f => { found.set(f); top.scrollIntoView({ block: 'start' }); }, fit: () => fit(wrap), changed: () => { if (found) found.draw(); fit(wrap); paintNow(wrap); } };
    // кто сейчас играет → своё недавнее → полки (hub-find.js); свои режимы — такие же карточки, как чужие
    try { const J = U && U.join(); if (J) J.lobby(feed, { slim: true }); } catch (e) {}   // «С людьми»: быстрая игра + код (прячется сам без моста движка)
    if (F) {
      const showcase = el('div'); live = F.live(feed, ui);
      friendsRow(feed);
      const cont = contRow(feed); matesRow(feed).catch(() => {});
      const shelves = F.shelves(feed, ui);
      found = F.bar(top, feed, ui, o && o.cat);
      top.append(showcase); ui.spot = F.spot(showcase, ui);
      F.load().then(async () => { if (!wrap.isConnected) return; shelves(); ui.spot.fresh(); (await cont)(); }).catch(() => {});   // игры игроков и свои проекты пришли
    }
    {   // настройки и помощь — внизу: сверху место играм
      const sec = el('section', 'hv-sec hv-help'); sec.dataset.row = 'help'; sec.appendChild(el('h2', 'hv-h', 'Настройки и помощь')); bar(sec); wrap.appendChild(sec);
    }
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
    const off = () => { if (live) live.off(); live = null; root.removeEventListener('d37:online', onOnline); root.removeEventListener('d37:route', onRoute); root.removeEventListener('resize', onSize); };
    root.addEventListener('resize', onSize);
    fit(wrap);
    root.addEventListener('d37:online', onOnline);
    root.addEventListener('d37:route', onRoute);
  }

  root.D37Hub2 = { menu, item, friendsPanel, shotOf, ENGINE };
})();
