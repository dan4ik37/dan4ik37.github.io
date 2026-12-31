// room-panel.js — люди комнаты прямо в игре: кто здесь, голосования, «убрать», «сдаться», жалоба, «скрыть», доступ в комнату (25.12).
// Одно на все режимы. Решает всё комната (движок, d37_room::votes), страница только спрашивает и показывает, что ответила комната.
// Лист «Комната» (join.js) и общее меню зовут отсюда: D37Room.fill(box) — готовый кусок; memberActs(номер) и roomActs() — списки того, что можно сейчас.
(() => {
  'use strict';
  const root = window, doc = document;
  const J = () => root.D37Join, S = () => { const s = J() && J().state; return s && s.last || null; };
  const V = () => { const s = S(); return s && s.votes || null; };
  const H = () => { const s = J() && J().state; return s && s.h || null; };
  const el = (t, c, x) => { const n = doc.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const btn = (c, x, f) => { const b = el('button', c, x); b.type = 'button'; b.addEventListener('click', f); return b; };
  const host = () => J() && J().state.gameBox;
  const say = t => root.D37Toast(host(), t, 3600);
  const sure = o => root.D37Sure(Object.assign({ host: host() }, o));

  // слово комнате: 'yes' | 'no' | 'kick 3' | 'giveup' | 'map 2' | 'again' | 'pause' | 'go'
  function word(w){
    const h = H(), s = S(); if (!h || !s || !V()) return false;
    if (typeof h.lobby.vote !== 'function') { say('Голосования появятся с новой версией игры'); return false; }
    h.lobby.vote(s.game, w); return true;
  }
  const me = () => { const v = V(); return v && v.men.find(m => m.me) || null; };
  // ═══ Что этому игроку можно прямо сейчас ═══ [{ id, label, title, sure, yes, no, bad, run }]. Панель меню и лист «Комната» берут одно и то же.
  // sure — текст для «Точно?», пусто — без вопроса; run() делает сразу, act(a) сначала спрашивает. Права всё равно проверяет комната.
  const VOTE = 'Начнётся голосование: нужно больше половины голосов.';
  const act = async a => a.sure && !(await sure({ title: a.title, text: a.sure, yes: a.yes, no: a.no || 'Отмена', bad: a.bad })) ? false : a.run();
  function memberActs(id){
    const v = V(), m = v && v.men.find(x => x.id === +id), my = me(); if (!m || m.me) return [];
    const own = !!(my && my.owner), l = [
      { id: 'report', label: '🚩 Жалоба', sure: '', run: () => report(m) },   // у жалобы своё окно: причина, потом «Точно?»
      { id: 'hide', label: '🚫 Скрыть', title: `Скрыть игрока ${m.n}?`, sure: 'Ты не увидишь его сообщений, в комнаты друг друга вы больше не попадёте. Вернуть можно в настройках чата.', yes: 'Скрыть', bad: true, run: () => hide(m) }];
    if (!m.owner && !v.now && (own || v.men.length > 2)) l.push({ id: 'kick', label: '🚪 Убрать', title: `Убрать из матча: ${m.n}?`,
      sure: (own ? 'Это твоя комната, поэтому решаешь ты.' : VOTE + ' Сам он не голосует.') + ' В этот матч он не вернётся, в следующий сможет.', yes: own ? 'Убрать' : 'Голосовать', bad: true, run: () => word('kick ' + m.id) });
    return l;
  }
  function roomActs(){
    const v = V(); if (!v || !me()) return [];
    if (v.now) return v.now.can ? [{ id: 'yes', label: 'За', sure: '', run: () => word('yes') }, { id: 'no', label: 'Против', sure: '', run: () => word('no') }] : [];
    const l = [], solo = v.men.length < 2, put = (id, label, title, yes, w) => l.push({ id, label, title, sure: solo ? 'Ты здесь один, это случится сразу.' : VOTE, yes: solo ? yes : 'Предложить', run: () => word(w) });
    if (v.giveup) l.push({ id: 'giveup', label: '🏳️ Сдаться', title: 'Сдаться?', sure: v.men.length < 3 ? 'Матч закончится твоим поражением, счёт запишется.' : 'Решает твоя команда: если больше половины «за», матч закончится поражением.', yes: 'Сдаться', no: 'Играть дальше', bad: true, run: () => word('giveup') });
    put('again', '🔁 Заново', 'Начать матч заново?', 'Начать', 'again');
    if (v.paused) put('go', '▶ Дальше', 'Играть дальше?', 'Дальше', 'go'); else put('pause', '⏸ Пауза', 'Поставить игру на паузу?', 'Пауза', 'pause');
    if (v.picks.length > 1) for (const [n, t] of v.picks) if (n !== v.pick) put('map ' + n, '🗺️ ' + t, 'Карта «' + t + '»?', 'Сменить', 'map ' + n);
    return l;
  }
  async function uid(m){ const p = root.D37JoinP2P; return m.tag && p && p.whoIs ? p.whoIs(m.tag) : ''; }
  async function hide(m){
    if (root.D37GameChat) root.D37GameChat.mute(m.tag || 'p' + m.id);   // слова и облачка — сразу, до конца игры
    const u = await uid(m);
    if (!u) { say('Его слова скрыты до конца игры. Он играет без входа на сайт: скрыть его навсегда не выйдет'); return false; }
    try { if (root.D37Phone && root.D37Phone.need) await root.D37Phone.need('mv'); } catch (e) {}
    const f = root.MsgView && root.MsgView.block; if (!f) { say('Не загрузилось — попробуй ещё раз'); return false; }
    const r = await f(u, true); say(r.ok ? `🚫 ${m.n} скрыт` : r.err || 'Не получилось'); return !!r.ok;
  }
  // последние слова чата игры: только текст и ник, чтобы модератор понял, о чём жалоба (ввод чата держит движок; нет чата — нет и строки)
  const chatTail = () => { const s = S(), l = s && Array.isArray(s.chat) ? s.chat.slice(-3) : []; return l.map(x => String(x).slice(0, 60)).join(' / '); };
  async function report(m){
    const u = await uid(m), c = J().state.cur || {};
    if (!u) { say('Он играет без входа на сайт: пожаловаться не на кого. Его можно убрать голосованием'); return false; }
    try { if (root.D37Phone && root.D37Phone.need) await root.D37Phone.need('ds'); } catch (e) {}
    const M = root.D37Mod; if (!M || !M.reportUser) { say('Не загрузилось — попробуй ещё раз'); return false; }
    const tail = chatTail(), sent = await M.reportUser(u, m.n, 'game ' + (c.game || '') + ' ' + (c.session || ''), { kind: 'game', chips: ['Мат и оскорбления', 'Мешает играть', 'Нечестная игра', 'Бездействует', 'Плохой ник', 'Другое'], tail, sure });
    if (sent) await sure({ title: `Скрыть игрока ${m.n}?`, text: 'Жалоба ушла. Скрыть его сейчас, чтобы больше не видеть?', yes: 'Скрыть', no: 'Не надо' }) && await hide(m);
    return sent;
  }

  function fill(box){
    let was = '';
    const wrap = el('div', 'rp'); box.appendChild(wrap);
    const paint = () => {
      const v = V(), sig = JSON.stringify([v && [v.men, v.giveup, v.pick, v.paused > 0, !!v.now, v.picks]]);
      if (sig === was) return; was = sig;
      wrap.textContent = '';
      if (!v) return;
      wrap.appendChild(el('b', 'jn-lbl', 'Кто здесь'));
      const list = el('div', 'jn-list');
      for (const m of v.men) {
        const r = el('div', 'jn-row rp-man');
        r.append(el('b', 'jn-name', (m.owner ? '👑 ' : '') + (m.me ? 'Ты' : m.n)));
        if (m.away) r.append(el('small', 'jn-muted', m.me ? 'за тебя играет бот — нажми любую кнопку' : 'отошёл, за него бот'));
        for (const a of memberActs(m.id)) r.append(btn('jn-chip', a.label, () => act(a)));
        list.appendChild(r);
      }
      wrap.appendChild(list);
      if (v.now) { wrap.appendChild(el('small', 'jn-muted', 'Идёт голосование')); return; }
      const acts = el('div', 'jn-acts');
      for (const a of roomActs()) acts.append(btn('hub-btn hub-btn3', a.label, () => act(a)));
      wrap.appendChild(acts);
    };
    paint();
    const t = setInterval(() => { if (!wrap.isConnected) clearInterval(t); else paint(); }, 500);
  }

  // полоса голосования поверх игры. Указатель в игре часто захвачен, поэтому ещё Y и N; голос до конца можно поменять
  let bar = null, round = null;
  function tick(){
    const v = V(), box = host(), now = v && v.now;
    if (v && round !== null && v.round !== round && root.D37JoinP2P) root.D37JoinP2P.newMatch();
    round = v ? v.round : null;
    if (!now || !box) { if (bar) { bar.remove(); bar = null; } return; }
    if (!bar || !bar.isConnected) {
      bar = el('div', 'rp-vote'); bar.setAttribute('role', 'status');
      bar.t = el('b', ''); bar.n = el('small', '');
      bar.y = btn('rp-y', '', () => word('yes')); bar.x = btn('rp-x', '', () => word('no'));
      bar.append(bar.t, bar.n, bar.y, bar.x); box.appendChild(bar);
    }
    const by = v.men.find(m => m.id === now.by);
    bar.t.textContent = `${by ? by.me ? 'Ты' : by.n : 'Голосование'}: ${now.text.toLowerCase()}?`;
    bar.n.textContent = `за ${now.yes} из ${now.need}, против ${now.no} · ${now.left} с`;
    bar.y.hidden = bar.x.hidden = !now.can;
    bar.y.textContent = (now.mine > 0 ? '✓ ' : '') + 'За · Y'; bar.x.textContent = (now.mine < 0 ? '✓ ' : '') + 'Против · N';
  }
  addEventListener('keydown', e => {
    const v = V(); if (!bar || !v || !v.now || !v.now.can || e.repeat || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName || '')) return;
    const w = e.code === 'KeyY' ? 'yes' : e.code === 'KeyN' ? 'no' : ''; if (!w) return;
    e.stopImmediatePropagation(); e.preventDefault(); word(w);
  }, true);

  root.D37Room = { fill, tick, word, act, memberActs, roomActs, get votes(){ return V(); } };
})();
