// ═══════════════════════════════════════
//  🎥 РЕЖИМ СТРИМЕРА (владелец 25.12: «прям хороший, чтобы была защита от стрим-снайпера, не показывала ник и меняла на другой»)
// ═══════════════════════════════════════
// Чужим в комнатах уходит другой ник и другой номер вместо номера аккаунта: подмена до отправки, а не надпись поверх у себя на экране.
//   hub.js sessionMsg (ник движку, он же у всех в матче) · join.js prof (комната, группа) и actCode (для всех — «чем занят» не говорим)
//   join-p2p.js meInfo (номер в письмах комнаты) · entry.js (код комнаты на экране)
// Друзья узнают через сервер: строка «где я» с номером-подменой (m:) уходит только друзьям (comm_ping → friends_online), поэтому комната
// «только друзья» друга впустит, а кто подслушал канал комнаты, настоящего номера там не найдёт.
// Подмена живёт сутки: не на каждый вход, иначе убранный из комнаты возвращался бы сразу. Полная защита от обхода чёрного списка — подпись
// сервера, её ещё нет. Чат сайта и звонки идут под своим ником: это сказано в самом окне.
// Ранг (владелец 25.12: «ранг тоже можно подмену сделать»): в комнатах и матчах ранга пока нет, чужим его никто не шлёт. Появится — отправлять
// только rank(настоящий): в режиме стримера вернёт подмену, а не выбрана — пусто. Поле выбора в окне добавить тогда же (set({ rank })).
// D37Streamer = { on(), nick(), alias(), rank(r), where(), set({ on, nick, where }), box() }. Настройка — в этом браузере.
(() => {
  'use strict';
  const root = window; if (root.D37Streamer) return;
  const KEY = 'd37_streamer', DAY = 864e5;
  const read = () => { try { const x = JSON.parse(localStorage.getItem(KEY) || '{}'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } };
  let st = read();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const A = ['Тихий', 'Рыжий', 'Быстрый', 'Лунный', 'Северный', 'Смелый', 'Сонный', 'Дикий'], B = ['Барсук', 'Филин', 'Лось', 'Енот', 'Сом', 'Кабан', 'Ёж', 'Волк'];
  const newNick = () => A[rnd(A.length)] + ' ' + B[rnd(B.length)] + ' ' + (10 + rnd(90));
  const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join(''); };
  function fresh(){ if (!st.nick) st.nick = newNick(); if (!/^[0-9a-f-]{36}$/.test(st.alias || '') || !(Date.now() - st.at < DAY)) { st.alias = uuid(); st.at = Date.now(); } }
  if (st.on) { fresh(); save(); }
  const on = () => st.on === true;
  function set(p){
    st = Object.assign(read(), p); if (st.on) fresh(); save();
    try { root.D37Phone && D37Phone.setActivity && D37Phone.setActivity({}); } catch (e) {}   // «чем занят» — сразу по-новому
    root.dispatchEvent(new Event('d37:streamer'));
  }
  addEventListener('storage', e => { if (e.key === KEY) { st = read(); root.dispatchEvent(new Event('d37:streamer')); } });

  // блок настроек: один и тот же на странице друзей и где понадобится ещё
  function box(){
    const U = root.D37Entry.ui, el = U.el, w = el('div', 'str');
    const tick = (label, v, fn) => { const c = el('input'); c.type = 'checkbox'; c.checked = v; c.addEventListener('change', () => fn(c.checked)); return el('label', 'ent-sw', c, el('i'), el('span', '', label)); };
    const paint = () => {
      w.replaceChildren(tick('Режим стримера', on(), v => set({ on: v })), el('p', 'ent-dim', on() ? 'Чужие видят ник ниже, друзья узнают тебя как обычно. Ник сменится со следующей комнаты.' : 'Чужие игроки увидят другой ник и не узнают, что это ты.'));
      if (!on()) return;
      const inp = el('input', 'ent-inp'), say = el('p', 'ent-dim'); inp.type = 'text'; inp.maxLength = 20; inp.value = st.nick; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Ник для чужих'); say.setAttribute('role', 'status');
      const keep = () => { const n = root.D37Nick ? root.D37Nick.check(inp.value) : { ok: !!inp.value.trim(), nick: inp.value.trim(), err: 'Нужен ник' }; if (!n.ok) { say.textContent = n.err; return; } if (n.nick !== st.nick) set({ nick: n.nick }); else say.textContent = ''; };
      inp.addEventListener('change', keep);
      w.append(el('div', 'str-n', inp, U.btn('ent-s', 'dice', 'Другой', () => set({ nick: newNick() }))), say,
        tick('Друзья видят, где я играю', st.where !== false, v => set({ where: v })),
        el('p', 'ent-dim', 'Код комнаты в игре скрыт, но он есть в адресе страницы: показывай игру на весь экран. В чате сайта, в звонках и в старом «Мире» ник остаётся твой.'));
    };
    const f = () => { if (w.isConnected) paint(); else root.removeEventListener('d37:streamer', f); };
    root.addEventListener('d37:streamer', f); paint(); return w;
  }
  root.D37Streamer = { on, nick: () => (on() ? st.nick : ''), alias: () => (on() ? st.alias : ''), rank: r => (on() ? st.rank || '' : r), where: () => !on() || st.where !== false, set, box };
})();
