// ═══════════════════════════════════════
//  🏆 ИТОГИ РЕЖИМОВ ДВИЖКА — рекорды, победы, достижения и XP доходят до игрока («Fix first» 22.12.2026)
// ═══════════════════════════════════════
// Движок после каждой жизни и раунда шлёт странице { kind:'meta', mode, ev, … } (game/basics/session.rs meta): «сайт проверяет и
// платит». Раньше join.js onMode выбрасывал всё, кроме presence. Теперь (таблица DEFS — одна на все режимы, новый режим — строка):
//  • life { best } — личный рекорд сразу, даже если вышел до конца раунда;
//  • round { round, place, of, best, people, … } — партия, победа (место 1 из двух и больше), рекорд; вошёл — ещё и на сервер
//    game_result(ключ, победа, счёт): он сам режет счёт (game_score_cap) и решает XP (game_win_xp, дневные пределы economy.sql).
//    Поле xp из движка — только пожелание, на сервер не уходит и игроку не обещается;
//  • achievement { id } — только из таблицы; один раз; вошёл — на сервер партией-отметкой (победы и XP за неё нет), XP за достижение
//    платит claim_achievements (коды — economy.sql my_achievements и js/features/achievements.js).
// Гость: всё в этом браузере (localStorage 'd37_game_<режим>' — тот же вид, что у игр сайта, 'd37_mode_ach' — достижения).
// Числа из движка не доверенные (в комнате их считает хозяин): целые, в границах; текст — только свой, вывод — textContent.
// SQL для владельца: games-more.sql и economy.sql. Пока не выполнены, сервер отвечает reason 'game' — остаётся запись в браузере.
// Тест: node scripts/fix-first-test.cjs meta
(() => {
  const root = typeof window !== 'undefined' ? window : globalThis;
  if (root.D37ModeRecords) return;
  // server — ключ game_stats ('' — только в браузере); cap — как game_score_cap (сверяет тест); top — есть таблица рекордов на сервере
  const DEFS = {
    klet2: { server: 'klet2', cap: 50000, top: true, best: n => 'масса ' + fmt(n), ach: { klet2_boss_down: { icon: '👾', title: 'Гроза Пожирателя', desc: 'Добил Пожирателя в «Клеточках»' } } },
    hole2: { server: 'hole2', cap: 40000, top: true, best: n => 'масса ' + fmt(n), ach: { hole2_sun: { icon: '🌞', title: 'Проглотил солнце', desc: 'Съел солнце в «Чёрной дыре 2»' }, hole2_thief: { icon: '🛰️', title: 'Похититель', desc: 'Увёл чужой спутник в «Чёрной дыре 2»' } } },
    // R-LATE-1223-24: «Клеточки» в живой капле — другая игра с другой массой: свой рекорд, прежний (klet2) остаётся как был. Движок
    // пишет карту в событии ({ map: 'drop' }) — строка «<режим>_<карта>», если она тут есть (defOf ниже)
    klet2_drop: { server: 'klet2_drop', cap: 50000, top: true, best: n => 'масса ' + fmt(n) },
    // «Червячки 2»: длина; дневной предел побед общий со старыми «Червячками» (game_family: chervyachki2 → chervyachki)
    worms: { server: 'chervyachki2', cap: 50000, top: true, best: n => 'длина ' + fmt(n) },
    board: { server: 'board', cap: 1, wins: true },      // крестики-нолики движка: место 1 — победа, 0 — ничья, 2 — поражение
    umode: { server: '' },                               // арены игроков: правила пишет автор — на сервер (и XP) не идёт
    pzh: { server: '', plays: true },                    // движок говорит, какая команда выиграла, но не говорит, чья она, — победы не считаем
  };
  const fmt = n => Number(n).toLocaleString('ru-RU');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) { if (root.D37Ic && /\b(?:hub-btn|hub-pbtn|hub-sheet-h|jn-h|jn-lbl|jn-quick|jn-mk|hc-go|md-h2)\b/.test(cls || '')) root.D37Ic.label(e, text); else e.textContent = text; } return e; };   // «🔗 …» в заголовке и кнопке — линейный значок (js/core/ic.js)
  const int = (v, max) => { const n = Math.floor(+v); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0; };
  const def = m => (typeof m === 'string' && Object.hasOwn(DEFS, m) ? DEFS[m] : null);
  // какая строка таблицы отвечает за событие движка
  const keyOf = d => { const k = d && typeof d.mode === 'string' && typeof d.map === 'string' ? d.mode + '_' + d.map : ''; return k && def(k) ? k : d && d.mode; };
  const me = () => { try { return typeof currentUser !== 'undefined' && currentUser ? currentUser : null; } catch (e) { return null; } };
  const sb = () => { try { return typeof sbClient !== 'undefined' && sbClient ? sbClient : null; } catch (e) { return null; } };

  // ── в браузере: тот же вид, что у игр сайта (games.js gameLocalStats); нет games.js — сами ──
  const KEY = m => 'd37_game_' + m, ACH = 'd37_mode_ach';
  const readJson = k => { try { const v = JSON.parse(localStorage.getItem(k) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const local = m => { const s = readJson(KEY(m)); return { plays: int(s.plays, 1e9), wins: int(s.wins, 1e9), best: int(s.best, 1e9) }; };
  const save = (m, s) => { try { localStorage.setItem(KEY(m), JSON.stringify(s)); } catch (e) {} };
  const achs = () => readJson(ACH);

  const st = { lifeBest: {}, round: {}, said: {}, noKey: new Set(), hinted: false };

  // ── сервер ──
  async function send(mode, key, win, score){
    const c = sb(); if (!c || !me() || !key || st.noKey.has(key)) return null;
    try {
      const { data, error } = await c.rpc('game_result', { p_game: key, p_win: !!win, p_score: score });
      if (error || !data) return null;
      if (!data.ok) { if (data.reason === 'game') st.noKey.add(key); return null; }   // ключа на сервере ещё нет (SQL не выполнен) — больше не спрашиваем до перезагрузки
      return data;
    } catch (e) { return null; }
  }
  // те же следы, что у игр сайта (games.js gamesApi.report): ачивки, уровень, задания
  function after(data){
    try { if (data.xp > 0 && typeof xpLevelCache !== 'undefined') xpLevelCache.delete(me().id); } catch (e) {}
    try { if (typeof claimAchievements === 'function') setTimeout(claimAchievements, 800); } catch (e) {}
    try { if (typeof dailyQuestHint === 'function') dailyQuestHint(); } catch (e) {}
    try { if (typeof questAfterGame === 'function') questAfterGame(); } catch (e) {}
  }

  // ═══ событие движка ═══  say(текст) — плашка в самой игре (на весь экран плашки сайта не видно)
  async function onMeta(d, say){
    const mode = keyOf(d), D = d && typeof d === 'object' ? def(mode) : null; if (!D) return;
    const tell = t => { try { say && say(t); } catch (e) {} };
    if (d.ev === 'life' || d.ev === 'record') {
      const best = int(d.best, D.cap || 0); if (!best) return;
      st.lifeBest[mode] = Math.max(st.lifeBest[mode] || 0, best);
      const s = local(mode);
      if (best > s.best) { if (s.best > 0 && !st.said[mode]) { st.said[mode] = true; tell('🏆 Личный рекорд: ' + label(mode, best)); } s.best = best; save(mode, s); }
      return;
    }
    if (d.ev === 'achievement') { await achieve(mode, D, String(d.id || ''), tell); return; }
    if (d.ev !== 'round') return;
    // тот же раунд второй раз (повтор после выравнивания в комнате) — не считаем
    const no = int(d.round, 1e9), last = st.round[mode];
    if (last && last.no === no && Date.now() - last.t < 20000) return;
    st.round[mode] = { no, t: Date.now() };
    const win = !D.plays && d.place === 1 && int(d.of, 1000) >= 2;
    const best = D.wins ? (win ? 1 : 0) : Math.max(int(d.best, D.cap || 0), st.lifeBest[mode] || 0);
    const s = local(mode), record = !D.wins && best > s.best && s.best > 0 && !st.said[mode];
    st.lifeBest[mode] = 0; st.said[mode] = false;
    save(mode, { plays: s.plays + 1, wins: s.wins + (win ? 1 : 0), best: Math.max(s.best, best) });
    try { root.dispatchEvent(new CustomEvent('d37:game', { detail: { id: d.mode, key: D.server || mode, win, score: best } })); } catch (e) {}   // «сыграл» — задания дня и недели
    if (!me()) {
      if (D.server && !st.hinted) { st.hinted = true; tell('🔑 Войди — и за победы будут XP, а рекорд попадёт в таблицу'); } else if (record) tell('🏆 Личный рекорд: ' + label(mode, best));
      return;
    }
    // достижение, взятое гостем в этом браузере, уходит в аккаунт с первым раундом после входа
    const got = achs(); for (const id of Object.keys(D.ach || {})) if (got[id] && !got[id].sent) await achieve(mode, D, id, () => {});
    const r = await send(mode, D.server, win, best), parts = [];
    if (r && r.xp > 0) parts.push('+' + int(r.xp, 1000) + ' XP');
    if (record) parts.push('🏆 Личный рекорд: ' + label(mode, best));
    if (parts.length) tell(parts.join(' · '));
    if (r) after(r);
  }
  async function achieve(mode, D, id, tell){
    const a = D.ach && Object.hasOwn(D.ach, id) ? D.ach[id] : null; if (!a) return;
    const all = achs(), was = all[id] && typeof all[id] === 'object' ? all[id] : null, u = me(), uid = u ? String(u.id) : '';
    if (!was) tell('🏅 Достижение: ' + a.icon + ' ' + a.title);
    if (was && (!uid || was.sent === uid)) return;
    all[id] = { t: was && +was.t || Date.now(), sent: was && was.sent || '' };
    try { localStorage.setItem(ACH, JSON.stringify(all)); } catch (e) {}
    if (!uid) return;
    const r = await send(mode, id, false, 1);
    if (!r) return;
    const now = achs(); if (now[id]) { now[id].sent = uid; try { localStorage.setItem(ACH, JSON.stringify(now)); } catch (e) {} }
    after(r);
  }

  // ═══ показать ═══
  const label = (mode, n) => { const D = def(mode); return D && D.best ? D.best(int(n, 1e9)) : fmt(int(n, 1e9)); };
  const top = mode => { const D = def(mode); return D && D.top ? D.server : ''; };
  // знает ли сервер этот режим (SQL выполнен): пустая таблица «стань первым» без этого была бы неправдой
  async function known(mode){
    const D = def(mode), c = sb(); if (!D || !D.server || !c) return false;
    try { const { data, error } = await c.rpc('game_score_cap', { p_game: D.server }); return !error && +data > 0; } catch (e) { return false; }
  }
  // карточка «Твои итоги» на странице режима (js/features/modepage.js); ещё не играл — null
  function card(mode){
    const D = def(mode); if (!D) return null;
    const s = local(mode), got = achs(), ids = Object.keys(D.ach || {});
    if (!s.plays && !s.best && !ids.some(id => got[id])) return null;
    const box = el('section', 'md-card md-mine');
    box.append(el('h2', 'md-h2', '🎖 Твои итоги'));
    const line = [];
    if (D.best && s.best) line.push('рекорд — ' + label(mode, s.best));
    line.push('раундов — ' + fmt(s.plays));
    if (!D.plays) line.push('побед — ' + fmt(s.wins));
    box.append(el('p', 'md-dim', line.join(' · ')));
    if (ids.length) {
      const ul = el('ul', 'md-achs');
      for (const id of ids) { const a = D.ach[id], li = el('li', 'md-ach' + (got[id] ? ' on' : '')); li.append(el('b', '', a.icon + ' ' + a.title), el('span', 'md-dim', a.desc + (got[id] ? ' ✓' : ''))); ul.append(li); }
      box.append(ul);
    }
    return box;
  }

  root.D37ModeRecords = { DEFS, onMeta, local, label, top, known, card, _st: st };
})();
