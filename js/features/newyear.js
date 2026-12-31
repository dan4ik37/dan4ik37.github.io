// newyear.js — страница новогоднего двора /hub/play/newyear поверх движка (31.12.2026): точное время, кнопки, пульт хозяина, фото.
// Зовёт hub.js: mount(ctx) — экран игры построен, on(m) — сообщение движка, close() — игру закрыли. Другие игры сюда не попадают.
//   ctx = { box — экран игры, h() — ручка движка (engine-host.js) или null, weak() — слабая видеокарта, keep(снимок) — в «Снимки» }
// Слова движку — «game newyear …» той же дорогой, что у Студии (state.app.admin), от него — {t:'mode', data:{kind:'newyear', ev}}:
//   host (эта вкладка — хозяин: запускать может только она), photo (все встали в ряды, камера держит кадр 8 секунд), left, came.
// Выключатель — ENGINE_NEWYEAR (js/core/config.js).
(() => {
  'use strict';
  const root = window, doc = document;
  if (root.D37NewYear) return;
  const KINDS = [['peony', 'Пион'], ['chrysanthemum', 'Хризантема'], ['willow', 'Ива'], ['palm', 'Пальма'], ['ring', 'Кольцо'], ['heart', 'Сердце'], ['crossette', 'Звёзды'], ['crackle', 'Треск'], ['fountain', 'Фонтаны'], ['roman', 'Римская свеча'], ['year', '2027']];
  // цвета движка по номерам 0..8
  const HUES = [['Красный', '#ff4a3d'], ['Оранжевый', '#ff8a2a'], ['Золотой', '#ffc94a'], ['Зелёный', '#3ee06a'], ['Голубой', '#3fd8ff'], ['Синий', '#4b6bff'], ['Фиолетовый', '#a45bff'], ['Розовый', '#ff6fb5'], ['Белый', '#ffffff']];
  const OWN = [['rocket', 'Ракета'], ['battery', 'Батарея'], ['fountain', 'Фонтан'], ['candle', 'Римская свеча']];
  const DANCES = [['round', 'Хоровод'], ['waltz', 'Вальс'], ['swing', 'За руки'], ['squat', 'Вприсядку'], ['groove', 'Просто танцевать'], ['stop', 'Хватит танцевать']];
  const SPARKS_PHONE = 900, CLOCK_EVERY = 3 * 60000, GAP = 250;   // салюты — не чаще четырёх в секунду
  const el = (t, c, x) => { const n = doc.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const btn = (c, x, f) => root.D37GameBar.btn(c, x, f);   // общие кнопки режимов (game-bar.js)
  const J = () => root.D37Join || null;
  let s = null;   // открытый двор: { ctx, ui, host, hue, timers }

  // ═══ Слово движку ═══ '' — движка ещё нет
  function run(words){
    const h = s && s.ctx.h(), app = h && h.state && !h.state.dead && h.state.app;
    if (!app) return '';
    try { return String(app.admin('game newyear ' + words)); } catch (e) { return 'отказ: ' + (e && e.message || e); }
  }
  const say = t => s && root.D37Toast && root.D37Toast(s.ctx.box, t, 3200);

  // ═══ Точное время ═══ Часам гостя не верим: время говорит сервер сайта (заголовок Date). В нём только целые секунды, поэтому спрашиваем
  // несколько раз: каждый ответ говорит «сдвиг где-то между a и b» (дорога туда и обратно уже внутри), общая часть ответов — точнее секунды.
  const clock = { lo: -Infinity, hi: Infinity, known: false };
  const local = () => performance.timeOrigin + performance.now();
  const utc = () => clock.known ? local() + (clock.lo + clock.hi) / 2 : Date.now();
  async function askTime(){
    const t0 = local();
    // HEAD мимо кэша: сервис-воркер его не трогает
    const r = await fetch('/d37-config/engine.json?t=' + Math.round(t0), { method: 'HEAD', cache: 'no-store' });
    const t1 = local(), d = Date.parse(r.headers.get('date') || '');
    if (!Number.isFinite(d) || t1 - t0 > 8000) return;
    let lo = d - t1, hi = d + 1000 - t0;
    if (clock.known) { const a = Math.max(lo, clock.lo), b = Math.min(hi, clock.hi); if (a <= b) { lo = a; hi = b; } }   // не сошлось — компьютер спал: верим новому ответу
    Object.assign(clock, { lo, hi, known: true });
  }
  async function setClock(my, times){
    for (let i = 0; i < times && s === my; i++) {
      try { await askTime(); } catch (e) { /* нет связи — время этого устройства */ }
      if (s !== my) return;
      run('clock ' + Math.round(utc()));
      if (i + 1 < times) await new Promise(r => setTimeout(r, 370));
    }
  }

  // ═══ Кнопки ═══
  const free = () => { try { if (doc.pointerLockElement) doc.exitPointerLock(); } catch (e) {} };
  // пока заходим в чужую комнату, движок держит свой двор и зовёт меня хозяином: пульт тогда не показываем
  const amHost = () => { const j = J() && J().state; return !!(s && s.host && !(j && j.target && !j.online)); };
  // показ хозяина сайта во всех комнатах сразу (newyear-show.js): пока он идёт, пульт только у него, в какой бы комнате он ни был
  const Show = () => root.D37NewYearShow || {};
  // хозяин сайта (его ключ в этом браузере) запускает из любого двора: с первым салютом показ во всех дворах включается сам
  const mayFire = () => !!Show().sending || !!Show().owner || (amHost() && !Show().live);
  let lastAt = 0;
  function shoot(words){
    const now = performance.now(); if (now - lastAt < GAP) return false;
    if (Show().owner && !Show().sending && !amHost() && words !== 'photo' && !Show().show(true)) { say('Нет связи с сайтом, попробуй ещё раз'); return false; }
    if (words === 'photo' && !amHost()) { say('Общее фото собирает тот, кто открыл двор'); return false; }
    lastAt = now;
    if (Show().sending && words !== 'photo') {
      const sent = Show().send(words), guest = !amHost(), my = s;
      if (guest) say('Отправляю салют во все дворы…');
      sent.then(n => n ? guest && Show().answered(n).then(k => { if (s === my) say(k ? 'Запущено, дворов: ' + k : 'Дворы молчат. Открой свой двор: там салют пускаешь прямо ты'); }) : s === my && say('Салют не ушёл: нет связи с сайтом, попробуй ещё раз'));
      if (guest) return true;
    }   // в чужой комнате салют запустит вкладка её хозяина
    const r = run(words);
    if (/^отказ/.test(r)) { say('Не получилось, попробуй ещё раз'); return false; }
    return true;
  }
  function build(){
    const g = root.D37GameBar.make(s.ctx.box, { icon: '🎄', text: 'Праздник', cls: 'nyd-fab' }), one = g.add;
    const u = s.ui = { g, panel: el('div', 'nyd-fire') };
    u.show = one('🎆', 'Салюты', 'U', () => toggle());
    u.show.hidden = true;
    u.own = one('🚀', 'Мой фейерверк', '', () => sheet(u.mine));
    u.pop = one('🎉', 'Хлопушка', '', () => run('pop'));
    u.wand = one('✨', 'Бенгальский огонь', '', () => run('wand'));
    u.photo = one('📷', 'Фото с ёлкой', 'P', () => solo());
    u.dance = one('💃', 'Танцы', '', () => dances());
    u.tune = one(muted() ? '🔇' : '🎵', 'Громкость музыки', '', () => sheet(u.sound));
    // танцевать может каждый: кто позвал первым, к тому встают остальные
    const dp = u.dances = el('div'); dp.setAttribute('role', 'group'); dp.setAttribute('aria-label', 'Танцы');
    const dh = el('div', 'gb-head'), dx = btn('gb-x', '✕', () => dances(false)), dg = el('div', 'gb-grid'); dx.setAttribute('aria-label', 'Свернуть');
    dh.append(el('b', '', 'Танцы'), dx);
    for (const [id, name] of DANCES) { const b = btn('gb-k', name, () => { s.danced = performance.now(); if (/^отказ/.test(run('dance ' + id))) say('Не получилось, попробуй ещё раз'); dances(false); }); b.dataset.k = id; dg.append(b); }
    dp.append(dh, dg);
    // громкость музыки: ползунок и выключатель
    const sp = u.sound = el('div'); sp.setAttribute('role', 'group'); sp.setAttribute('aria-label', 'Музыка');
    const sh = el('div', 'gb-head'), sx = btn('gb-x', '✕', () => sheet(sp, false)), r = el('input', 'nyd-vol'); sx.setAttribute('aria-label', 'Свернуть');
    r.type = 'range'; r.min = 0; r.max = 100; r.step = 5; r.value = muted() ? 0 : root.D37ModeMusic.volume(); r.setAttribute('aria-label', 'Громкость музыки');
    r.addEventListener('input', () => { const v = +r.value; if (v) root.D37ModeMusic.setVolume(v); if (muted() === !!v) mute(); else s.music.check(); });
    u.off = btn('gb-k gb-big', '', () => { mute(); r.value = muted() ? 0 : root.D37ModeMusic.volume(); });
    sh.append(el('b', '', 'Громкость музыки'), sx); sp.append(sh, r, u.off);
    // свой небольшой фейерверк есть у каждого: поставить в снег и поджечь или пустить из руки
    const mp = u.mine = el('div'); mp.setAttribute('role', 'group'); mp.setAttribute('aria-label', 'Мой фейерверк');
    const mh = el('div', 'gb-head'), mx = btn('gb-x', '✕', () => sheet(mp, false)), mg = el('div', 'gb-grid'); mx.setAttribute('aria-label', 'Свернуть');
    mh.append(el('b', '', 'Мой фейерверк'), mx);
    for (const [id, name] of OWN) { const b = btn('gb-k', name, () => { if (/^отказ/.test(run('own ' + id))) say('Не получилось, попробуй ещё раз'); sheet(mp, false); }); b.dataset.k = id; mg.append(b); }
    mp.append(mh, mg);
    // пульт хозяина
    const p = u.panel; p.setAttribute('role', 'group'); p.setAttribute('aria-label', 'Салюты');
    const head = el('div', 'gb-head'), x = btn('gb-x', '✕', () => toggle(false)); x.setAttribute('aria-label', 'Свернуть');
    head.append(el('b', '', 'Салюты'), x);
    const hues = el('div', 'nyd-hues'); hues.setAttribute('role', 'radiogroup'); hues.setAttribute('aria-label', 'Цвет');
    const hue = (n, name, color) => {
      const b = btn('nyd-hue', n < 0 ? 'Разные' : '', () => { s.hue = n; hues.querySelectorAll('button').forEach(o => o.setAttribute('aria-checked', String(o === b))); });
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(n < 0)); b.setAttribute('aria-label', name); b.title = name;
      if (color) b.style.setProperty('--c', color);
      hues.append(b);
    };
    hue(-1, 'Разные'); HUES.forEach((h, n) => hue(n, h[0], h[1]));
    const grid = el('div', 'gb-grid');
    for (const [id, name] of KINDS) { const b = btn('gb-k', name, () => shoot('fire ' + id + (s.hue >= 0 ? ' ' + s.hue : ''))); b.dataset.k = id; grid.append(b); }
    const all = btn('gb-k gb-big', 'Батарея', () => shoot('volley')); all.dataset.k = 'volley'; grid.append(all);
    const more = el('div', 'gb-more'), big = (id, name, f) => { const b = btn('gb-k gb-big', name, f); b.dataset.k = id; more.append(b); };
    big('finale', 'Финал', () => shoot('finale'));
    big('count', 'Отсчёт 10 секунд', async () => {
      const my = s, yes = !root.D37Sure || await root.D37Sure({ host: my.ctx.box, title: 'Начать отсчёт?', text: 'Через десять секунд у всех начнётся финал.', yes: 'Начать', no: 'Не сейчас' });
      if (yes && s === my) shoot('count');
    });
    big('arrive', 'Дед Мороз прилетает', () => { if (shoot('arrive')) toggle(false); });
    big('photo', 'Общее фото', () => { if (shoot('photo')) toggle(false); });
    p.append(head, hues, grid, more);
    if (Show().ui) Show().ui(p);
    g.sheet(p, u.show); g.sheet(dp, u.dance); g.sheet(mp, u.own); g.sheet(sp, u.tune); face();
  }
  // набор кнопок над картинкой: открыть, закрыть
  function sheet(e, on){
    const u = s && s.ui; if (!u) return;
    on = on === undefined ? e.hidden : on;
    if (on) free();
    if (on || !e.hidden) u.g.open(on ? e : null);
  }
  function dances(on){ if (s && s.ui) sheet(s.ui.dances, on); }
  function toggle(on){
    const u = s && s.ui; if (!u) return;
    on = on === undefined ? u.panel.hidden : on;
    if (on && !mayFire()) return;
    if (on) free();
    if (on || !u.panel.hidden) u.g.open(on ? u.panel : null);
  }
  function paint(){
    const u = s && s.ui; if (!u) return;
    const host = mayFire();
    if (u.show.hidden === host) { u.show.hidden = !host; if (!host) toggle(false); }
  }
  // мышь в игре захвачена, до кнопок не дотянуться: U — отпустить её (у хозяина ещё и открыть пульт), P — фото
  function key(e){
    if (!s || !s.ready || e.repeat || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName || '')) return;
    if (e.code !== 'KeyU' && e.code !== 'KeyP') return;
    if (s.ctx.box.querySelector('.d37h-menuopen,.hub-sheet-bg,.ent-over')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'KeyP') solo(); else if (mayFire()) toggle(); else free();
  }

  // ═══ Музыка ═══ Записи и их список — d37-config/newyear (music.json, LICENSES.md), играет их общий mode-music.js. Какое настроение и где танец,
  // говорит движок: {ev:'tune', name, at, t, from, round} при смене и каждые 5 секунд; {ev:'boom'} — рядом грохнул салют
  const MUTE = 'd37_newyear_mute';
  const muted = () => { try { return localStorage.getItem(MUTE) === '1'; } catch (e) { return false; } };
  const face = () => { const off = muted(), u = s.ui; u.tune.querySelector('.gb-i').textContent = off ? '🔇' : '🎵'; u.off.textContent = off ? '🔇 Музыка выключена' : '🔊 Выключить музыку'; };
  function mute(){
    try { localStorage.setItem(MUTE, muted() ? '0' : '1'); } catch (e) {}
    face();
    s.music.check();
  }

  // ═══ Фото ═══ Картинку WebGPU можно прочесть только в том же кадре, в котором она нарисована: наш вызов стоит в очереди кадра сразу за движком
  // (так же делает его собственный снимок по F2). Надписи игры на этот кадр убираем
  function picture(){
    const my = s, h = my && my.ctx.h(), canvas = my && my.ctx.box.querySelector('.d37h-canvas') || my && my.ctx.box.querySelector('.hub-stage canvas');
    if (!h || !canvas) return Promise.resolve(null);
    const hud = on => { try { h.state.app.set_game_hud(on); } catch (e) { /* движок без этого слова */ } };
    hud(false);
    return new Promise(res => {
      const end = b => { clearTimeout(t); hud(true); res(b && b.size ? { blob: b, w: canvas.width, h: canvas.height } : null); };
      const t = setTimeout(() => end(null), 6000);   // вкладка спрятана — кадров нет
      requestAnimationFrame(() => requestAnimationFrame(() => { try { canvas.toBlob(end, 'image/png'); hud(true); } catch (e) { end(null); } }));
    });
  }
  function save(blob){
    const a = el('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = 'novyi-god-2027.png'; a.hidden = true;
    doc.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  const hide = on => { if (s) s.ctx.box.classList.toggle('nyd-shot', on); };
  const keep = p => { try { s.ctx.keep && s.ctx.keep(p); } catch (e) {} };
  async function solo(){
    const my = s; if (!my || my.shooting) return;
    my.shooting = true; hide(true);
    const p = await picture();
    if (s !== my) return;
    my.shooting = false; hide(false);
    if (!p) { say('Снимок не получился, попробуй ещё раз'); return; }
    save(p.blob); keep(p); say('📷 Фото сохранено');
  }
  // общее фото: 3, 2, 1 — и кадр через четыре секунды после слова движка, пока камера ещё стоит
  async function together(){
    const my = s; if (!my || my.shooting) return;
    my.shooting = true; hide(true);
    my.ctx.box.querySelector('.nyd-card')?.remove();
    const t0 = performance.now(), till = ms => new Promise(r => setTimeout(r, Math.max(0, t0 + ms - performance.now())));
    const n = el('div', 'nyd-count', 'Общее фото!'); n.setAttribute('role', 'status'); my.ctx.box.append(n);
    for (const k of [3, 2, 1]) { await till((4 - k) * 1000); if (s !== my) { n.remove(); return; } n.textContent = String(k); n.classList.add('is-n'); }
    await till(3900); n.remove();
    const p = s === my ? await picture() : null;
    if (s !== my) return;
    my.shooting = false; hide(false);
    if (!p) { say('Общее фото не получилось'); return; }
    keep(p);
    const c = el('div', 'nyd-card'), img = new Image(), url = URL.createObjectURL(p.blob), row = el('div', 'nyd-row');
    const bye = () => { c.remove(); URL.revokeObjectURL(url); };
    img.src = url; img.alt = 'Общее фото у ёлки';
    row.append(btn('gb-k gb-big', 'Сохранить фото', () => { save(p.blob); bye(); }), btn('gb-k', 'Закрыть', bye));
    toggle(false);
    c.append(img, row); my.ctx.box.append(c); free();
    my.timers.push(setTimeout(bye, 60000));
  }

  // ═══ Полночь ═══ Отсчёт говорит движок: {ev:'left', n} каждую секунду, {ev:'came'} — новый год. Крупно у всех, где бы человек ни стоял
  function big(text, ms){
    const my = s; if (!my) return;
    const n = my.big || (my.big = el('div', 'nyd-count nyd-big')); n.setAttribute('role', 'status');
    n.textContent = text; n.classList.toggle('is-n', text.length < 3); my.ctx.box.append(n);
    n.style.animation = 'none'; void n.offsetWidth; n.style.animation = '';
    clearTimeout(my.bigEnd); my.bigEnd = setTimeout(() => n.remove(), ms);
  }
  function left(n){ if (n >= 1 && n <= 10) big(String(n), 1500); }
  function came(){
    const my = s; big('С Новым 2027 годом!', 7000);
    // через сорок секунд, когда финал отгремел, хозяин комнаты может собрать всех на фото: сами никого не двигаем
    my.timers.push(setTimeout(() => {
      if (s !== my || !amHost() || my.shooting) return;
      const c = el('div', 'nyd-ask'), bye = () => c.remove();
      c.append(btn('gb-k gb-big', 'Общее фото', () => { bye(); if (/^отказ/.test(run('photo'))) say('Не получилось, попробуй ещё раз'); }), btn('gb-k', 'Не сейчас', bye));
      my.ctx.box.append(c); my.ask = c; my.timers.push(setTimeout(bye, 30000));
    }, 40000));
  }
  // чья полночь: сначала у хозяина сайта, через два часа в Москве
  const NIGHTS = [[1798743600000, 'До Нового года у Dan4ik37'], [1798750800000, 'До Нового года в Москве']];
  // ═══ Каждый час ═══ (31.12, владелец: «каждый час, пока новый год у всех идёт»). Новый год обходит землю за сутки, и в начале каждого часа
  // он где-то наступает: двор салютует сам, по часам, без хозяина сайта и его компьютера. Запускает вкладка хозяина двора, раз в час. Две
  // полночи движка (NIGHTS) не трогаем: там его отсчёт и финал. Пришедший в первую минуту часа в новый двор тоже видит салют
  const DAY1 = 1798761600000, HOUR = 3600000;   // 1 января 2027, 00:00 UTC
  const LANDS = ['в Лондоне и Лиссабоне', 'на Азорских островах', 'в Нууке', 'в Бразилии и Аргентине', 'в Венесуэле и Боливии', 'в Нью-Йорке и Торонто', 'в Чикаго и Мехико', 'в Денвере и Финиксе', 'в Лос-Анджелесе и Ванкувере', 'на Аляске', 'на Гавайях', 'на Самоа', 'на последнем острове Земли'];
  const EAST = { 1: 'в Берлине, Париже и Варшаве', 2: 'в Калининграде, Киеве и Кишинёве', 4: 'в Самаре, Баку и Тбилиси', 6: 'в Омске и Бишкеке', 7: 'в Новосибирске и Красноярске', 8: 'в Иркутске и Пекине', 9: 'в Якутске и Токио', 10: 'во Владивостоке', 11: 'в Магадане', 12: 'на Камчатке' };
  const land = at => { const h = Math.round((at - DAY1) / HOUR); return h >= 0 ? LANDS[h] || '' : EAST[-h] || ''; };
  let rung = 0, told = 0;
  function hourly(now){
    if (!clock.known) return;
    const at = Math.floor(now / HOUR) * HOUR, soon = at + HOUR;
    if (soon - now < 60000 && told !== soon && land(soon)) { told = soon; say('Через минуту салют: Новый год придёт ' + land(soon)); }
    if (now - at > 60000 || rung === at || !land(at)) return;
    const j = J() && J().state; if (j && j.target && !j.online) return;   // ещё входим в чужой двор
    rung = at; say('Салют от Dan4ik37! Новый год пришёл ' + land(at));
    if (!amHost()) return;
    const my = s, go = (words, ms) => my.timers.push(setTimeout(() => { if (s === my && amHost()) run(words); }, ms));
    go('volley', 1500); go('fire year', 9000); go('finale', 14000);
  }
  function when(){
    const my = s; if (!my || !my.ready) return;
    const now = utc(); hourly(now);
    const hour = (Math.floor(now / HOUR) + 1) * HOUR, next = NIGHTS.find(n => n[0] > now) || (land(hour) ? [hour, 'Салют: Новый год придёт ' + land(hour)] : null);
    if (!next || next[0] - now > 86400000 || next[0] - now < 10500) { if (my.when) my.when.hidden = true; return; }
    if (!my.when) { my.when = el('div', 'nyd-when'); my.when.append(el('span'), el('b')); my.ctx.box.append(my.when); }
    const t = Math.floor((next[0] - now) / 1000), two = v => String(v).padStart(2, '0'), [w, b] = my.when.children;
    my.when.hidden = false;
    if (my.whenAt !== next[0]) { my.whenAt = next[0]; w.textContent = next[1]; }
    b.textContent = two(Math.floor(t / 3600)) + ':' + two(Math.floor(t / 60) % 60) + ':' + two(t % 60);
  }

  // ═══ Наружу ═══
  function mount(ctx){
    close();
    s = { ctx, ui: null, host: false, hue: -1, ready: false, timers: [], shooting: false }; const my0 = s;
    build(); s.ui.g.show(false);
    root.addEventListener('keydown', key, true);   // раньше движка: он забирает клавиши себе
    s.music = root.D37ModeMusic.make({ list: '/d37-config/newyear/music.json', off: muted, mine: () => performance.now() - (my0.danced || -1e9) < 6000 });
    s.timers.push(setInterval(paint, 500), setInterval(when, 1000));
  }
  function start(){
    const my = s; if (!my || my.ready) return;
    if (!run('sparks ' + (few(my) ? SPARKS_PHONE : 5200))) { my.timers.push(setTimeout(start, 200)); return; }   // мир готов раньше, чем hub.js получил ручку движка
    my.ready = true; my.ui.g.show(true);
    setClock(my, 4);
    my.timers.push(setInterval(() => setClock(my, 2), CLOCK_EVERY));
  }
  // телефон, видеокарта без WebGPU или слабое устройство: меры те же, что у лёгкого вида сайта (performance-mode.js autoDetectPerf), но без «меньше движения» в Windows — это вкус, а не слабость
  const few = my => { try { return matchMedia('(pointer: coarse)').matches || !!my.ctx.weak() || (navigator.hardwareConcurrency || 4) < 4 || (navigator.deviceMemory || 4) < 4; } catch (e) { return false; } };
  function on(m){
    if (!s || !m) return;
    if (m.t === 'loaded') start();
    const d = m.t === 'mode' && m.data; if (!d || d.kind !== 'newyear') return;
    if (d.ev === 'host') { s.host = d.on === true; paint(); } else if (d.ev === 'photo') together(); else if (d.ev === 'tune') s.music.set(d.name, d); else if (d.ev === 'ear') s.music.heard(d.l, d.r, d.hz); else if (d.ev === 'boom') s.music.quiet(); else if (d.ev === 'left') left(+d.n); else if (d.ev === 'came') came();
  }
  function close(){
    if (!s) return;
    const my = s; s = null;
    root.removeEventListener('keydown', key, true);
    for (const t of my.timers) { clearInterval(t); clearTimeout(t); }
    my.music.close();
    clearTimeout(my.bigEnd); for (const e of [my.big, my.when, my.ask]) if (e) e.remove();
    my.ui.g.remove(); my.ctx.box.classList.remove('nyd-shot');
  }
  root.D37NewYear = { mount, on, close, utc, run, host: amHost, KINDS: KINDS.map(k => k[0]), get state(){ return s; }, get clock(){ return clock; } };
})();
