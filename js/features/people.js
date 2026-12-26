// ═══════════════════════════════════════
//  👥 ДРУЗЬЯ И КТО ИГРАЕТ (владелец 25.12: «чтобы видно было, кто играет, удобнее, сам профиль; список друзей: с кем часто играешь, по играм,
//  по алфавиту, недавние»). Один список на весь сайт: страница /hub/people, свой профиль; карточка «играет сейчас» — чужой профиль.
// ═══════════════════════════════════════
// Кто где — D37Phone.friendStatus (что человек разрешил показывать), вход — D37Join.joinTarget и P.goJoin: своих правил здесь нет.
// «Недавние» и «часто» — счёт в этом браузере: раз в минуту, пока идёт матч в комнате, отмечаем друзей, которые в той же комнате. На сервер не
// уходит, людей не из друзей не записываем. Чужой текст (ники) — только textContent. Откат — ENTRY_MENU = false (js/core/config.js).
(() => {
  'use strict';
  const root = window, doc = document, E = root.D37Entry;
  if (root.D37People || !E || !E.ui) return;
  const { el, btn, link, ic, face, plural, empty } = E.ui, ON = E.ON;
  const P = () => root.D37Phone || null, J = () => root.D37Join;
  const me = () => { try { return typeof currentUser !== 'undefined' && currentUser ? currentUser : null; } catch (e) { return null; } };
  const prof = () => { try { return typeof currentProfile !== 'undefined' && currentProfile || null; } catch (e) { return null; } };

  // ═══ С кем играл: { человек: { t: когда последний раз, min: минут вместе, g: { игра: минут } } } ═══
  const KEEP = 300, key = () => 'd37_mates_' + (me() ? me().id : '');
  function mates(){
    const out = new Map(); if (!me()) return out;
    try { for (const [id, x] of Object.entries(JSON.parse(localStorage.getItem(key()) || '{}'))) if (/^[0-9a-f-]{36}$/.test(id) && x && x.t > 0 && x.min > 0) out.set(id, { t: +x.t, min: +x.min, g: x.g && typeof x.g === 'object' ? x.g : {} }); } catch (e) {}
    return out;
  }
  function played(ids, game, min){
    if (!me() || !ids.length) return;
    const all = mates(), now = Date.now();
    for (const id of ids) { const x = all.get(id) || { t: 0, min: 0, g: {} }; x.t = now; x.min += min; x.g[game] = (+x.g[game] || 0) + min; all.set(id, x); }
    try { localStorage.setItem(key(), JSON.stringify(Object.fromEntries([...all].sort((a, b) => b[1].t - a[1].t).slice(0, KEEP)))); } catch (e) {}
  }
  const who = new Map();   // собеседник в комнате → человек: спрашиваем один раз
  async function count(){
    const c = ON() && J().state && J().state.cur; if (!c || !c.session || c.n < 2 || doc.hidden || !me() || !P()) return;
    const L = root.D37JoinP2P, here = new Set(), list = new Set(((await P().friends(false)) || {}).list || []); if (!list.size) return;
    const room = L && L.state && L.state();
    for (const x of room && room.conns || []) if (x.open) { if (!who.get(x.tag)) who.set(x.tag, await L.whoIs(x.tag).catch(() => '')); if (who.get(x.tag)) here.add(who.get(x.tag)); }
    for (const [id, s] of await P().friendStatus([...list])) if (s && s.a && s.a.d && s.a.d.c === c.session) here.add(id);
    played([...here].filter(id => list.has(id)), c.game, 1);
  }
  setInterval(() => { count().catch(() => {}); }, 60000);

  // ═══ Во что играет: игра движка в комнате, игра движка одному, игра сайта, мир ═══
  const LIST = Array.isArray(root.D37_ENGINE_GAMES) ? root.D37_ENGINE_GAMES : [];
  function gameOf(id){
    const g = LIST.find(x => x.id === id), m = g && root.D37Hub2 && root.D37Hub2.ENGINE[g.page];
    if (m) return { title: String(m.title).split(' — ')[0], pic: m.shot || m.pic || '', g: m.g || '', page: g.page };
    const s = typeof GAMES !== 'undefined' ? GAMES.find(x => x.id === id) : null;
    return s ? { title: s.title, pic: '', g: '', page: '' } : null;
  }
  function playing(a){
    if (!a) return null;
    const d = a.d, id = d ? d.g : a.g || '', g = id && gameOf(id);
    let to = null; try { to = J().joinTarget(a) || P().actJoin(a); } catch (e) {}
    if (g) return Object.assign({ id, n: d ? d.n : 0, max: d ? d.m : 0, to }, g);
    if (a.g || a.w || a.s) return { id: a.w ? 'world' : 'game', title: String(P().actText(a)).split(' · ')[0].replace(/^[^\p{L}]+/u, '').replace(/^Играет в «(.+)»$/, '$1'), pic: '', g: '', page: '', n: 0, max: 0, to };
    return null;
  }
  async function load(){
    const p = P();
    if (!me()) return { why: 'guest', rows: [] };
    if (!p || !p.friends || !p.friendStatus) return { why: 'off', rows: [] };
    try {
      const f = await p.friends(false), ids = ((f && f.list) || []).slice(0, 500), st = ids.length ? await p.friendStatus(ids) : new Map(), was = mates();
      const kids = root.D37Age && D37Age.contacts ? await D37Age.contacts(ids).catch(() => new Map()) : new Map();   // кому нельзя писать и к кому нельзя зайти: правила возраста
      return { why: ids.length ? '' : 'none', ask: (f && f.incoming || []).length, rows: ids.map(id => {
        const s = st.get(id), a = s && s.online && s.a || null, pr = p.prof(id) || {}, w = was.get(id) || null;
        const top = w && Object.entries(w.g).sort((x, y) => y[1] - x[1])[0];
        return { id, prof: pr, nick: String(pr.nick || 'друг').slice(0, 24), on: !!(s && s.online), a, play: playing(a), was: w, top: top ? top[0] : '', no: kids.get(id) || '' };
      }) };
    } catch (e) { return { why: 'off', rows: [] }; }
  }

  // ═══ Порядок ═══
  const SORTS = [['recent', 'Недавние'], ['often', 'Чаще вместе'], ['games', 'По играм'], ['abc', 'По алфавиту']];
  const abc = (x, y) => x.nick.localeCompare(y.nick, 'ru'), live = (x, y) => (!!y.play - !!x.play) || (y.on - x.on);
  const SORT = {
    recent: (x, y) => ((y.was ? y.was.t : 0) - (x.was ? x.was.t : 0)) || live(x, y) || abc(x, y),
    often: (x, y) => ((y.was ? y.was.min : 0) - (x.was ? x.was.min : 0)) || live(x, y) || abc(x, y),
    abc,
  };
  // [[заголовок, строки]]
  function arrange(rows, sort){
    if (sort !== 'games') return [['', rows.slice().sort(SORT[sort] || abc)]];
    const by = new Map();
    for (const r of rows) { const id = r.play ? r.play.id : r.top, t = r.play ? r.play.title : (gameOf(r.top) || {}).title || ''; const k = t || '~'; if (!by.has(k)) by.set(k, { t: t || 'Ещё не играли вместе', id, l: [] }); by.get(k).l.push(r); }
    return [...by.entries()].sort((a, b) => (a[0] === '~') - (b[0] === '~') || b[1].l.filter(r => r.play).length - a[1].l.filter(r => r.play).length || a[1].t.localeCompare(b[1].t, 'ru')).map(([, x]) => [x.t, x.l.sort((p, q) => live(p, q) || abc(p, q))]);
  }
  const hours = m => (m < 60 ? m + ' мин' : Math.floor(m / 60) + ' ч' + (m % 60 && m < 600 ? ' ' + (m % 60) + ' мин' : ''));
  function ago(t){
    const day = x => { const d = new Date(x); d.setHours(0, 0, 0, 0); return d.getTime(); }, n = Math.round((day(Date.now()) - day(t)) / 864e5);
    return Date.now() - t < 36e5 ? 'только что' : n <= 0 ? 'сегодня' : n === 1 ? 'вчера' : n < 7 ? n + ' ' + plural(n, 'день', 'дня', 'дней') + ' назад' : new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  }
  const seatsText = p => (p.max ? p.n + ' из ' + p.max : '');
  function door(r, cls){
    const to = r.play && r.no !== 'age' && r.play.to; if (!to) return null;
    if (to.d37) return link(cls, '', 'Войти', to.href);
    return btn(cls, '', 'К другу', () => { try { P().goJoin(r.id, r.a); } catch (e) {} });
  }
  const write = (r, cls) => { const b = btn(cls, 'chat', 'Написать', () => { try { P().open('msgs/' + r.id); } catch (e) {} }); return b; };
  const drop = r => { const b = btn('ent-s pl-x', 'close', '', () => { if (typeof removeFriendship === 'function') removeFriendship(r.id); }); b.title = 'Убрать из друзей'; b.setAttribute('aria-label', 'Убрать из друзей: ' + r.nick); return b; };   // спросит сама
  const nickBtn = r => { const b = el('button', 'ent-nick', r.nick); b.type = 'button'; b.dataset.miniUid = r.id; b.dataset.miniNick = r.nick; return b; };
  function pic(p){ const x = el('div', 'pl-pic'); if (p.g) x.style.background = p.g; if (p.pic) { const i = new Image(); i.alt = ''; i.loading = 'lazy'; i.onerror = () => i.remove(); i.src = '/' + p.pic; x.append(i); } else x.append(ic('gamepad')); return x; }

  // карточка «играет сейчас»: кадр игры, кто, сколько мест, одна кнопка
  function card(r){
    const p = r.play, d = door(r, 'ent-s ent-pri');
    const act = d || (p.max && p.n >= p.max ? el('span', 'ent-asked', 'Мест нет') : null);
    return el('article', 'pl-card', pic(p), el('div', 'pl-in', face(r.nick, r.prof, true), el('div', '', nickBtn(r), el('small', '', p.title + (p.max ? ', ' + seatsText(p) : ''))), act));
  }
  function row(r, sort, edit){
    const now = r.play ? r.play.title + (r.play.max ? ', ' + seatsText(r.play) : '') : r.on ? 'На сайте' : 'Не в сети';
    const past = !r.was || r.play && sort === 'recent' ? '' : sort === 'often' ? hours(r.was.min) + ' вместе' : sort === 'recent' ? 'играли ' + ago(r.was.t) : '';
    return el('div', 'ent-fr' + (r.play ? ' here' : ''), face(r.nick, r.prof, r.on), el('div', '', nickBtn(r), el('small', '', [now, past].filter(Boolean).join(' · '))), door(r, 'ent-s'), r.no ? null : write(r, 'ent-s pl-dm'), edit ? drop(r) : null);
  }

  // ═══ Список: сейчас играют, порядок, поиск ═══  o.short — столько строк сразу
  const sortNow = () => { try { const v = localStorage.getItem('d37_people_sort'); return SORTS.some(s => s[0] === v) ? v : 'recent'; } catch (e) { return 'recent'; } };
  function people(o){
    o = o || {};
    const box = el('div', 'pl'); let data = null, sort = sortNow(), find = '', all = !o.short, sig = '';
    const nowBox = el('section', 'pl-now'), tabs = el('div', 'pl-tabs'), inp = el('input', 'ent-inp pl-find'), list = el('div', 'pl-list');
    tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Порядок списка');
    for (const [v, t] of SORTS) { const b = btn('ent-s', '', t, () => { sort = v; try { localStorage.setItem('d37_people_sort', v); } catch (e) {} paint(true); }); b.dataset.v = v; tabs.append(b); }
    inp.type = 'search'; inp.placeholder = 'Найти друга'; inp.maxLength = 24; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Найти друга по нику'); inp.addEventListener('input', () => { find = inp.value.trim().toLowerCase(); paint(true); });
    const paint = force => {
      if (!data) return;
      const s = JSON.stringify([data.why, data.ask, data.rows.map(r => [r.id, r.nick, r.on, r.a, r.was && r.was.min])]); if (s === sig && !force) return; sig = s;   // ничего не изменилось — не перерисовываем под пальцем
      if (data.why === 'guest') { box.replaceChildren(o.guest ? o.guest() : empty('Войди, и здесь будут твои друзья: кто во что играет и к кому можно зайти.', 'Войти в аккаунт', () => root.openGlobalAuth && openGlobalAuth())); return; }
      if (data.why === 'none') { box.replaceChildren(empty('Друзей пока нет.', 'Найти друзей', () => { try { P().open('friends'); } catch (e) {} })); return; }
      if (data.why) { box.replaceChildren(empty('Список друзей сейчас не загрузился.', 'Повторить', () => refresh())); return; }
      const play = data.rows.filter(r => r.play).sort((x, y) => (!!(y.play.to) - !!(x.play.to)) || SORT.often(x, y));
      nowBox.replaceChildren(el('h2', '', 'Сейчас играют'), play.length ? el('div', 'pl-cards', ...play.slice(0, 8).map(card)) : el('div', 'pl-idle', el('p', 'ent-dim', 'Сейчас никто из друзей не играет. Когда кто-то начнёт, здесь появится кнопка «Войти».'), link('ent-s', 'gamepad', 'Выбрать игру и позвать друзей', '/hub')));
      for (const b of tabs.children) { b.classList.toggle('on', b.dataset.v === sort); b.setAttribute('aria-pressed', String(b.dataset.v === sort)); }
      const hit = find ? data.rows.filter(r => r.nick.toLowerCase().includes(find)) : data.rows;
      let left = all || find ? Infinity : o.short; const out = [];
      if ((sort === 'recent' || sort === 'often') && !data.rows.some(r => r.was)) out.push(el('p', 'ent-dim', 'Сыграйте вместе, и здесь появится, с кем и сколько ты играл. Считаем с этого дня, на этом устройстве.'));
      for (const [t, l] of arrange(hit, sort)) { if (left <= 0) break; const part = l.slice(0, left); left -= part.length; if (t) out.push(el('h3', 'pl-g', t)); out.push(...part.map(r => row(r, sort, o.edit))); }
      if (!hit.length) out.push(el('p', 'ent-dim', 'Такого друга нет.'));
      if (!all && !find && hit.length > o.short) out.push(btn('ent-s ent-more', '', 'Все друзья: ' + hit.length, () => { all = true; paint(true); }));
      list.replaceChildren(...out);
      const on = data.rows.filter(r => r.on).length;
      if (!box.contains(list)) box.replaceChildren(nowBox, el('section', 'pl-all', el('div', 'pl-head', el('h2', '', 'Друзья'), el('span', 'ent-dim pl-n')), el('div', 'pl-bar', tabs, inp), list));
      box.querySelector('.pl-n').textContent = data.rows.length + ', в сети ' + on;
    };
    const refresh = async () => { const d = await load(); if (box.isConnected) { data = d; paint(); if (o.on && !(o.busy && o.busy())) o.on(d); } };
    box.refresh = refresh;
    const t = setInterval(() => { if (!box.isConnected) { clearInterval(t); root.removeEventListener('d37:auth', refresh); return; } if (!doc.hidden) refresh(); }, 20000);
    root.addEventListener('d37:auth', refresh);
    setTimeout(refresh, 0);
    return box;
  }

  // гость на странице друзей: что здесь есть и одна главная кнопка. Режим стримера назван сразу, иначе до входа о нём не узнать
  function guest(){
    const what = (icon, t, s) => el('li', '', ic(icon), el('div', '', el('b', '', t), el('span', '', s)));
    return el('section', 'pl-guest', el('h1', '', 'Друзья'), el('p', 'ent-dim', 'Чтобы видеть друзей, нужен аккаунт.'),
      el('div', 'pl-go', btn('ent-pri', 'user', 'Войти в аккаунт', () => root.openGlobalAuth && openGlobalAuth()), link('', 'gamepad', 'Играть без входа', '/hub')),
      el('ul', 'pl-what', what('users', 'Кто сейчас играет', 'Видно игру и сколько мест в комнате.'), what('gamepad', 'К другу одной кнопкой', 'Нажми «Войти» на его карточке, и окажешься в той же комнате.'), what('eye', 'Режим стримера', 'Чужие видят другой ник. Включается здесь же после входа.')));
  }

  // ═══ Страница /hub/people ═══
  function page(host){
    try { doc.title = 'Друзья и кто играет | Dan4ik37'; } catch (e) {}
    const back = el('a', 'ent-back', '← Игры'); back.href = '/hub';
    const mine = el('aside', 'ent-panel pl-me'), more = el('aside', 'ent-panel pl-me pl-more'), s = el('main', 'ent ent-ppl', back, mine), box = people({ guest, on: d => side(d), busy: () => more.contains(doc.activeElement) && doc.activeElement.tagName === 'INPUT' && doc.activeElement.type === 'text' });
    const mode = root.D37Streamer ? D37Streamer.box() : null;
    // настройки стоят ниже (на телефоне под списком): кнопка у ника ведёт к ним
    const toMode = () => btn('ent-s pl-tomode', 'eye', 'Режим стримера: ' + (D37Streamer.on() ? 'включён' : 'выключен'), () => { mode.scrollIntoView({ block: 'center' }); const c = mode.querySelector('input'); if (c) c.focus({ preventScroll: true }); });
    const side = d => {
      const p = prof(), nick = String(root.D37Streamer && D37Streamer.nick() || p && p.nick || 'Гость').slice(0, 24), best = d.rows.filter(r => r.was).sort(SORT.often).slice(0, 3), sum = d.rows.reduce((a, r) => a + (r.was ? r.was.min : 0), 0);
      mine.hidden = more.hidden = !me(); if (!me()) return;
      const a = P() && P().activity ? P().activity() : null, now = playing(a);
      mine.replaceChildren(el('div', 'pl-who', face(nick, root.D37Streamer && D37Streamer.on() ? null : p, true, 88), el('h1', '', nick), el('p', 'ent-dim', now ? 'Играешь в «' + now.title + '»' : 'На сайте')), mode ? toMode() : null,
        el('div', 'pl-nums', el('div', '', el('b', '', String(d.rows.length)), el('small', '', plural(d.rows.length, 'друг', 'друга', 'друзей'))), el('div', '', el('b', '', String(d.rows.filter(r => r.play).length)), el('small', '', 'играют сейчас')), el('div', '', el('b', '', sum ? hours(sum) : '0'), el('small', '', 'вместе'))));
      more.replaceChildren(
        ...(best.length ? [el('h2', '', 'Чаще всего вместе'), el('div', '', ...best.map(r => el('div', 'ent-fr', face(r.nick, r.prof, r.on), el('div', '', nickBtn(r), el('small', '', hours(r.was.min) + (gameOf(r.top) ? ', больше всего «' + gameOf(r.top).title + '»' : ''))))))] : []),
        el('div', 'pl-links', link('', 'user', 'Мой профиль', '/profile'), btn('', 'plus', d.ask ? 'Заявки в друзья: ' + d.ask : 'Найти друзей', () => { try { P().open('friends'); } catch (e) {} })), ...(mode ? [mode] : []));
    };
    const again = () => { if (s.isConnected) box.refresh(); else root.removeEventListener('d37:streamer', again); }; root.addEventListener('d37:streamer', again);
    more.hidden = true; s.append(box, more); host.textContent = ''; host.append(s);
  }

  // чужой профиль: играет сейчас и сколько играли вместе (profile.js pfwActivity). null — показать нечего
  function nowCard(uid, st, no){
    const p = P(), w = mates().get(uid), a = st && st.online && st.a || null, play = playing(a), pr = p.prof(uid) || {};
    const r = { id: uid, prof: pr, nick: String(pr.nick || 'друг').slice(0, 24), on: !!a, a, play };
    const box = el('div', 'pl pl-one');
    if (play) box.append(el('div', 'pl-big', pic(play), el('div', '', el('small', '', 'Играет сейчас'), el('b', '', play.title), play.max ? el('span', '', seatsText(play) + ' в комнате') : null, no ? null : door(r, 'ent-pri'))));
    if (w) { const top = Object.entries(w.g).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([g, m]) => ((gameOf(g) || {}).title || 'Игра') + ' ' + hours(m)); box.append(el('p', 'pl-past', el('b', '', 'Вместе ' + hours(w.min)), ' · последний раз ' + ago(w.t) + (top.length ? ' · ' + top.join(', ') : ''))); }
    return box.firstChild ? box : null;
  }

  root.D37People = { ON, page, people, nowCard, playing, mates, _t: { arrange, SORT, hours, ago, played, count } };
})();
