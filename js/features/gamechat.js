// gamechat.js — чат в игре, один на все режимы движка с комнатами (31.12.2026). Слова идут от страницы к странице вместе с игрой
// (движок: d37_room::talk), на сервере сайта ничего не лежит. Вид — .gc* в css/hub.css. Откат — ENGINE_CHAT = false (js/core/config.js).
// Зовут: hub.js — mount(ctx) и close(), join.js — on(d) на каждое {kind:'talk'} движка, room-panel.js — mute(tag) по «Скрыть».
// КТО ПИШЕТ (правила сайта не меняются): свободный текст — кто вошёл на сайт и не ребёнок (до 13). Ребёнок и гость без входа — готовые
//   фразы и смайлы; фраза едет номером, каждый видит её на своём языке. Читать могут все.
// ФИЛЬТР — у отправителя и ещё раз у получателя: чужая страница может прислать что угодно. Мат — D37Words, ссылки, телефоны, соцсети и
//   «где живёшь» — D37Age.kidText, для всех возрастов. Любой чужой текст — только textContent.
// ГОЛОС В ТЕКСТ — распознавание самого браузера, только по кнопке; текст попадает в строку, отправляет его человек сам.
(() => {
  'use strict';
  const root = window, doc = document;
  if (root.D37GameChat) return;
  const ON = () => typeof ENGINE_CHAT === 'undefined' || !!ENGINE_CHAT;
  // Номера менять нельзя: их понимают страницы друзей. Новые — в конец
  const PHRASES = ['Привет!', 'С Новым годом!', 'Идём за мной', 'Подожди меня', 'Помоги, пожалуйста', 'Спасибо!', 'Круто!', 'Давай ещё раз', 'Идём к ёлке', 'Давай в снежки', 'Пойдём танцевать', 'Смотри, салют!', 'Да', 'Нет', 'Я сейчас вернусь', 'Пока!'];
  const YARD = [1, 8, 9, 10, 11];   // эти — только в новогоднем дворе
  const EMOJI = ['👋', '👍', '❤️', '😂', '😮', '😢', '🎉', '🎄', '⛄', '🎆'];
  const LONG = 120, KEEP = 40, SEEN = 14000, SHOWN = 5;
  const LANG = { ru: 'ru-RU', en: 'en-US', uk: 'uk-UA', kk: 'kk-KZ', be: 'be-BY', uz: 'uz-UZ', ky: 'ky-KG', tg: 'tg-TJ', az: 'az-AZ', hy: 'hy-AM', ka: 'ka-GE' };
  const el = (t, c, x) => { const n = doc.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const btn = (c, x, f) => root.D37GameBar ? root.D37GameBar.btn(c, x, f) : Object.assign(el('button', c, x), { type: 'button', onclick: f });
  const J = () => root.D37Join && root.D37Join.state || null;
  let s = null;   // открытая игра: { box, h(), opt, ui, lines, muted, … }

  // ═══ Фильтр ═══
  function clean(text){
    let t = String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f\u00ad\u200b\u200c\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
    t = [...t].slice(0, LONG).join('');
    t = t.replace(/(?:https?:\/\/|www\.|t\.me\/|discord\.(?:gg|com)\/?)\S*/giu, '[ссылка]').replace(/\S+\.(?:ru|com|net|org|io|me|gg|su|рф|kz|tv|by|ua|info|site|online|link|xyz)(?![\p{L}\p{N}])\S*/giu, '[ссылка]');
    // фильтра нет (файл не загрузился) — свободный текст не показываем совсем
    if (!root.D37Words || !root.D37Age || !root.D37Age.kidText) return '';
    // «х у й»: буквы через пробел читаем как слово; слово из строгого списка (он же для имён, с латиницей) закрываем целиком
    const W = root.D37Words, star = w => '*'.repeat(Math.min(6, [...w].length));
    t = t.replace(/(?<![\p{L}\p{N}])\p{L}(?:[\s._*-]+\p{L}(?![\p{L}\p{N}])){2,}/gu, m => W.hasBad(m.replace(/[^\p{L}]/gu, '')) ? star(m) : m);
    t = W.mask(t).replace(/\S+/gu, w => W.hasBad(w) ? star(w) : w);
    return root.D37Age.kidText(t);
  }
  // «/p 3» — готовая фраза; смайл из набора едет как есть
  const phrase = t => { const m = /^\/p (\d{1,2})$/.exec(t), p = m && PHRASES[+m[1]]; return p || ''; };
  const authed = () => typeof currentUser !== 'undefined' && !!currentUser;
  // '' — можно писать; иначе почему только готовые фразы
  function onlyPhrases(){
    const A = root.D37Age;
    if (!A || !root.D37Words || (A.chatRO && A.chatRO()) || A.kid()) return 'Здесь можно говорить готовыми фразами и смайлами';
    return authed() ? '' : 'Войди на сайт, чтобы писать своими словами';
  }

  // ═══ Отправить ═══
  function send(text){
    const st = J(), h = s && s.h(), c = st && st.last; if (!h || !c || !h.lobby || typeof h.lobby.talk !== 'function') return false;
    const now = performance.now(); s.sent = s.sent.filter(t => now - t < 6000);
    if (s.sent.length >= 4) { say('Не так быстро: подожди немного'); return false; }
    s.sent.push(now);
    return !/^отказ/.test(String(h.lobby.talk(c.game, text)));
  }
  const say = t => { if (root.D37Toast) root.D37Toast(s.box, t, 2600); };
  function submit(){
    const u = s.ui, raw = u.input.value;
    if (!raw.trim()) { open(false); return; }
    if (onlyPhrases()) return;
    const t = clean(raw); if (!t) return;
    if (send(t)) { u.input.value = ''; hush(); if (!touch()) open(false); }
  }

  // ═══ Пришло от движка ═══ { n, id, tag, nick, me, ago, text }
  const keyOf = d => d.tag || 'p' + d.id;
  function on(d){
    if (!s || !ON() || !d || typeof d.text !== 'string') return;
    const p = phrase(d.text), em = EMOJI.includes(d.text) ? d.text : '', text = p || em || clean(d.text);
    if (!text) return;
    const l = { n: +d.n || 0, id: +d.id, key: keyOf(d), me: d.me === true, nick: String(d.nick || 'Игрок').replace(/_/g, ' ').slice(0, 24), text, own: !!(p || em), at: performance.now() - (+d.ago || 0) * 1000 };
    if (!l.me && s.muted.has(l.key)) return;
    s.lines.push(l); if (s.lines.length > KEEP) s.lines.shift();
    paint();
    if (performance.now() - l.at < 5000) { bubble(l); if (!l.me && !s.open) { s.fresh = true; s.ui.b.classList.add('is-new'); } }
  }
  // готовые слова переводит словарь сайта (js/core/i18n.js), чужие — никогда
  const words = (c, l) => { const n = el('span', c, l.text); if (!l.own) { n.translate = false; n.setAttribute('data-no-i18n', ''); } return n; };
  function row(l, full){
    const r = el('div', 'gc-l' + (l.me ? ' is-me' : '')), n = full && !l.me ? btn('gc-n', l.nick, () => who(l)) : el('b', 'gc-n', l.me ? 'Ты' : l.nick);
    if (!l.me) { n.translate = false; n.setAttribute('data-no-i18n', ''); }
    r.append(n, words('gc-t', l)); return r;
  }
  function paint(){
    const u = s.ui, now = performance.now(), last = s.lines.filter(l => now - l.at < SEEN).slice(-SHOWN);
    u.feed.replaceChildren(...last.map(l => row(l, false))); u.feed.hidden = s.open || !last.length;
    if (s.open) { const down = u.log.scrollHeight - u.log.scrollTop - u.log.clientHeight < 40; u.log.replaceChildren(...(s.lines.length ? s.lines.map(l => row(l, true)) : [el('small', 'gc-none', 'Пока тихо. Скажи что-нибудь первым')])); if (down) u.log.scrollTop = u.log.scrollHeight; }
    clearTimeout(s.fade); if (last.length) s.fade = setTimeout(() => s && paint(), Math.max(200, last[0].at + SEEN - now + 50));
  }
  // нажали на имя: скрыть его слова сразу, пожаловаться — общее окно комнаты
  function who(l){
    const u = s.ui, acts = [], R = root.D37Room;
    acts.push(btn('gc-k', '🙈 Не показывать его слова', () => { mute(l.key); u.who.hidden = true; say('Его слова больше не видны'); }));
    const rep = R && R.memberActs(l.id).find(a => a.id === 'report');
    if (rep) acts.push(btn('gc-k', '🚩 Пожаловаться', () => { u.who.hidden = true; R.act(rep); }));
    const n = el('b', 'gc-n', l.nick); n.translate = false; n.setAttribute('data-no-i18n', '');
    u.who.replaceChildren(n, ...acts, btn('gc-k', 'Отмена', () => { u.who.hidden = true; })); u.who.hidden = false;
  }
  function mute(key){
    if (!s || !key) return; s.muted.add(key);
    s.lines = s.lines.filter(l => l.me || l.key !== key);
    for (const [id, b] of s.bubbles) if (b.key === key) { b.el.remove(); s.bubbles.delete(id); }
    paint();
  }

  // ═══ Облачко над головой ═══ Где чья голова на картинке, движок говорит каждый кадр; спрашиваем, только пока есть облачка
  function bubble(l){
    const was = s.bubbles.get(l.id); if (was) was.el.remove();
    const e = el('div', 'gc-b' + (EMOJI.includes(l.text) ? ' is-em' : '')); e.append(words('', l)); e.style.visibility = 'hidden'; s.ui.air.append(e);
    s.bubbles.set(l.id, { el: e, key: l.key, till: performance.now() + 3500 + Math.min(5500, l.text.length * 70) });
    if (!s.raf) s.raf = requestAnimationFrame(fly);
  }
  function fly(){
    if (!s) return; s.raf = 0;
    const now = performance.now(), h = s.h(), v = h && h.lobby && h.lobby.heads ? h.lobby.heads() : null, at = new Map();
    if (v) for (let i = 0; i + 3 < v.length; i += 4) if (!at.has(v[i])) at.set(v[i], [v[i + 1], v[i + 2], v[i + 3]]);
    if (!s.rect || now - s.rectAt > 400) {
      const c = s.box.querySelector('.d37h-canvas') || s.box.querySelector('.hub-stage canvas'), a = s.box.getBoundingClientRect(), b = c && c.getBoundingClientRect();
      s.rect = b ? [b.left - a.left, b.top - a.top, b.width, b.height] : null; s.rectAt = now;
    }
    for (const [id, b] of s.bubbles) {
      if (now > b.till) { b.el.remove(); s.bubbles.delete(id); continue; }
      const p = at.get(id), r = s.rect;
      if (!p || !r || p[2] > 45) { b.el.style.visibility = 'hidden'; continue; }
      const k = Math.max(0.7, Math.min(1, 9 / p[2])), x = Math.max(70, Math.min(r[2] - 70, p[0] * r[2])), y = Math.max(64, p[1] * r[3] - 24);
      b.el.style.visibility = ''; b.el.style.transform = `translate(${(r[0] + x).toFixed(1)}px,${(r[1] + y).toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`;
    }
    if (s.bubbles.size) s.raf = requestAnimationFrame(fly);
  }

  // ═══ Голос в текст ═══
  const Rec = () => root.SpeechRecognition || root.webkitSpeechRecognition;
  const OK = 'd37_chat_voice';
  const agreed = () => { try { return localStorage.getItem(OK) === '1'; } catch (e) { return false; } };
  function hush(){ const r = s && s.rec; if (!r) return; s.rec = null; try { r.stop(); } catch (e) {} s.ui.mic.setAttribute('aria-pressed', 'false'); }
  async function listen(){
    const my = s, u = my.ui, R = Rec(); if (!R || onlyPhrases()) return;
    if (my.rec) { hush(); return; }
    if (!agreed()) {
      if (doc.pointerLockElement) { try { doc.exitPointerLock(); } catch (e) {} }
      const yes = root.D37Sure && await root.D37Sure({ host: my.box, title: 'Говорить вместо набора?', text: 'Речь в текст превращает твой браузер. Для этого он может отправить запись голоса своему создателю, например Google, Apple или Microsoft. Наш сайт голос не получает и не хранит. Микрофон работает, только пока кнопка красная.', yes: 'Говорить', no: 'Не надо' });
      if (!yes || s !== my) return;
      try { localStorage.setItem(OK, '1'); } catch (e) {}
    }
    const r = new R(), lang = LANG[root.D37I18n && root.D37I18n.code] || 'ru-RU', before = u.input.value ? u.input.value.trim() + ' ' : '';
    r.lang = lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    // браузер умеет разбирать речь прямо на устройстве — просим так, тогда запись никуда не уходит
    try { if (R.available && await R.available({ langs: [lang], processLocally: true }) === 'available') r.processLocally = true; } catch (e) {}
    if (s !== my || my.rec) return;
    r.onresult = e => { if (my.rec !== r) return; u.input.value = (before + [...e.results].map(x => x[0].transcript).join(' ')).replace(/\s+/g, ' ').slice(0, LONG); };
    r.onerror = e => {
      if (s !== my) return; const c = e.error;
      if (c !== 'aborted') say(c === 'not-allowed' || c === 'service-not-allowed' ? 'Браузер не дал микрофон: разреши его в настройках страницы' : c === 'no-speech' ? 'Ничего не слышно, попробуй ещё раз' : c === 'language-not-supported' ? 'Этот браузер не понимает речь на твоём языке' : 'Голос сейчас не распознаётся, набери текстом');
    };
    r.onend = () => { if (s === my && my.rec === r) { my.rec = null; u.mic.setAttribute('aria-pressed', 'false'); u.input.focus({ preventScroll: true }); } };
    try { r.start(); my.rec = r; u.mic.setAttribute('aria-pressed', 'true'); } catch (e) { say('Голос сейчас не распознаётся, набери текстом'); }
  }

  // ═══ Окно ═══
  const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
  function build(){
    const u = s.ui = { air: el('div', 'gc-air'), feed: el('div', 'gc-feed'), b: btn('gc-fab', '💬', () => open(!s.open)), win: el('div', 'gc'), log: el('div', 'gc-log'), who: el('div', 'gc-who'), quick: el('div', 'gc-q'), form: el('form', 'gc-f'), input: el('input', 'gc-i'), mic: btn('gc-m', '🎤', listen), why: el('small', 'gc-why') };
    u.b.title = 'Чат · Enter'; u.b.setAttribute('aria-label', 'Чат'); u.b.setAttribute('aria-expanded', 'false');
    u.feed.setAttribute('role', 'log'); u.feed.setAttribute('aria-label', 'Чат'); u.feed.hidden = u.win.hidden = u.who.hidden = u.b.hidden = true;
    u.win.setAttribute('role', 'group'); u.win.setAttribute('aria-label', 'Чат');
    const head = el('div', 'gc-h'), x = btn('gc-x', '✕', () => open(false)); x.setAttribute('aria-label', 'Свернуть'); head.append(el('b', '', 'Чат комнаты'), x);
    const em = el('div', 'gc-em'), ph = el('div', 'gc-ph');
    for (const e of EMOJI) { const b = btn('gc-e', e, () => { if (send(e) && !touch()) open(false); }); b.setAttribute('aria-label', e); em.append(b); }
    PHRASES.forEach((p, n) => { if (YARD.includes(n) && s.opt !== 'newyear') return; ph.append(btn('gc-k', p, () => { if (send('/p ' + n)) open(false); })); });
    u.quick.append(em, ph);
    Object.assign(u.input, { type: 'text', maxLength: LONG, placeholder: 'Написать всем…', autocomplete: 'off', enterKeyHint: 'send' }); u.input.setAttribute('aria-label', 'Написать всем…');
    u.mic.title = 'Сказать голосом · Tab'; u.mic.setAttribute('aria-label', 'Сказать голосом'); u.mic.setAttribute('aria-pressed', 'false');
    const go = el('button', 'gc-go', '➤'); go.type = 'submit'; go.setAttribute('aria-label', 'Отправить');
    u.form.append(u.input, u.mic, go); u.form.addEventListener('submit', e => { e.preventDefault(); submit(); });
    u.win.append(head, u.log, u.who, u.quick, u.why, u.form);
    s.box.append(u.air, u.feed, u.b, u.win);
  }
  function open(yes){
    if (!s) return; const u = s.ui; yes = !!yes && !u.b.hidden;
    s.open = yes; u.win.hidden = !yes; u.who.hidden = true; u.b.setAttribute('aria-expanded', String(yes)); u.b.textContent = yes ? '✕' : '💬';
    s.box.classList.toggle('gc-open', yes);
    if (yes) {
      s.fresh = false; u.b.classList.remove('is-new');
      const why = onlyPhrases(); u.why.textContent = why; u.why.hidden = !why; u.form.hidden = !!why; u.mic.hidden = !Rec();
      paint(); u.log.scrollTop = u.log.scrollHeight;
      if (!why && !touch()) u.input.focus({ preventScroll: true });
    } else { hush(); if (s.box.contains(doc.activeElement) && u.win.contains(doc.activeElement)) doc.activeElement.blur(); paint(); }
  }
  // Enter открывает чат, даже когда мышь у игры; пока пишут, клавиши игре не достаются (отпускания — достаются, чтобы никто не бежал сам)
  function key(e){
    if (!s || e.isComposing) return;
    const mine = e.target instanceof Node && s.ui.win.contains(e.target);
    if (mine) {
      e.stopImmediatePropagation();
      if (e.code === 'Escape') { e.preventDefault(); open(false); }
      else if (e.code === 'Tab' && e.target === s.ui.input && !e.shiftKey && Rec()) { e.preventDefault(); if (!e.repeat) listen(); }
      return;
    }
    if (e.code !== 'Enter' && e.code !== 'NumpadEnter' || e.repeat || e.ctrlKey || e.altKey || e.metaKey || s.ui.b.hidden || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(e.target && e.target.tagName || '')) return;
    if (s.box.querySelector('.d37h-menuopen,.hub-sheet-bg,.sure-bg,.ent-over')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (s.open && onlyPhrases()) open(false); else { open(true); if (onlyPhrases() && doc.pointerLockElement) { try { doc.exitPointerLock(); } catch (er) {} } }
  }
  // чат есть, только пока есть комната и её движок умеет говорить
  function tick(){
    const st = J(), l = st && st.last, yes = !!(ON() && st && st.online && !st.offAt && l && Array.isArray(l.chat));
    if (s.ui.b.hidden === yes) { s.ui.b.hidden = !yes; if (!yes) open(false); }
  }
  function mount(ctx){
    close(); if (!ON()) return;
    s = { box: ctx.box, h: ctx.h, opt: ctx.opt, lines: [], muted: new Set(), bubbles: new Map(), sent: [], open: false, rec: null, raf: 0, fade: 0, t: 0 };
    build(); root.addEventListener('keydown', key, true); s.t = setInterval(tick, 500);
  }
  function close(){
    if (!s) return; hush(); const my = s; s = null;
    root.removeEventListener('keydown', key, true); clearInterval(my.t); clearTimeout(my.fade); cancelAnimationFrame(my.raf);
    for (const e of [my.ui.air, my.ui.feed, my.ui.b, my.ui.win]) e.remove(); my.box.classList.remove('gc-open');
  }
  root.D37GameChat = { mount, on, close, mute, open, _test: { clean, phrase, PHRASES, EMOJI, get s(){ return s; } } };
})();
