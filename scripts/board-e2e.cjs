// R-LATE-1204-01 (lane M, 04.12): НАСТОЛЬНЫЕ ИГРЫ НА ДВИЖКЕ — тип 1, первая «Крестики-нолики» (движок sys/board) — проверка в настоящем
// Chrome (headless, без npm, загрузки запрещены, база и аналитика закрыты; «Realtime» — свой, из t175-e2e). Сервера игр нет: комнату
// держит браузер хозяина (P2P), как у klet2.
//  1. A (ПК, тёмная): /hub/play/board/v-solo — стол открыт сразу, без планеты (движок: is_bare, нет планеты), за вторым местом бот; ход тапом
//     по клетке; бот отвечает; снимок.
//  2. A создаёт комнату → /hub/play/board/<КОД>; B (телефон 390×844, светлая) видит её в списке и садится за стол (место бота) —
//     у обоих 2 человека, одна общая камера: один и тот же стол, метки хэша стола совпадают; снимки A и B.
//  3. B: /hub/play/board/v-duo — вдвоём на одном экране; снимок.
//  4. Старая JS-игра на месте: меню «Крестиков-ноликов» с кнопкой «На движке D37» (флаг ENGINE_BOARD).
// Запуск из корня сайта: PACK=<dist\web движка с game board> node scripts/board-e2e.cjs
const fs = require('fs'), path = require('path');
const T = require('./t175-e2e.cjs');
const { rtHub, startSite, chrome, READY, LOADED, ST, UIDS, FRIENDS, sleep, PACK } = T;
let fails = 0, n = 0;
const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? ' ' + JSON.stringify(x).slice(0, 500) : '')); if (!c) fails++; };
const MS = `(() => { try { return JSON.parse(D37Hub._st.h.state.app.mode_state() || '{}'); } catch (e) { return { err: String(e) }; } })()`;
const ENG = `(() => { const a = D37Hub._st.h.state.app; return { bare: !!(a.is_bare && a.is_bare()), planet: a.is_planet(), mode: a.game_mode(), log: D37Hub._st.h.state.log.slice(-6) }; })()`;
const CELL = i => `String(D37Hub._st.h.state.app.admin('game board cell ${i}'))`;
const NOSCROLL = `document.documentElement.scrollWidth <= window.innerWidth + 1`;

(async () => {
  if (!fs.existsSync(path.join(PACK, 'engine-host.js'))) { console.log('нет пакета движка: ' + PACK + ' (PACK=…)'); process.exit(1); }
  const rt = rtHub();
  const site = await startSite(rt);
  const pages = [];
  try {
    console.log('сайт ' + site.base + ', пакет ' + PACK);
    const A = await chrome({ phone: false, theme: 'dark', adult: true, uid: UIDS[0] }); pages.push(A);
    const B = await chrome({ phone: true, theme: 'light', adult: true, uid: UIDS[1] }); pages.push(B);

    // ═══ 1. A: стол сразу, без планеты, бот на втором месте ═══
    await A.send('Page.navigate', { url: site.base + '/hub/play/board/v-solo' });
    ok(await A.until(READY, 90000), 'A: сайт загрузился');
    ok(await A.until(LOADED, 300000), 'A: стол загрузился', await A.ev(`({ err: D37Hub._st.errors })`));
    const eng = await A.ev(ENG);
    ok(eng.bare === true && eng.planet === false, 'A: режим без мира — ни планеты, ни персонажа (is_bare, не планета)', eng);
    ok(await A.until(`(${MS}).game === 'board'`, 10000), 'A: состояние стола (mode_state game=board)', await A.ev(MS));
    const h0 = (await A.ev(MS)).hash;
    const said = await A.ev(CELL(4));
    ok(!/^отказ|error/i.test(said), 'A: тап по центру принят', said);
    ok(await A.until(`(${MS}).hash !== ${JSON.stringify(h0)}`, 8000), 'A: стол изменился (ход + ответ бота)');
    await sleep(1500);
    await A.shot('board_solo_pc_dark.png');
    // the site's three bot levels, ported (engine rules::Level): a solo table takes «hard» (the unbeatable minimax)
    const lv = await A.ev(`String(D37Hub._st.h.state.app.admin('game board level hard'))`).catch(e => 'throw ' + e.message);
    ok(!/^отказ|error|throw|unknown/i.test(lv), 'A: уровень ботов «Непобедимый» на столе одного (game board level hard)', lv);
    // a round to its end: tap free cells until the round number grows (the bot answers each move)
    const r0 = (await A.ev(MS)).round | 0;
    // one tap per engine step at most is kept (the last one wins), so tap one cell, wait a few steps, then the next
    for (let k = 0; k < 6 && ((await A.ev(MS)).round | 0) === r0; k++) for (const i of [0, 2, 6, 8, 1, 3, 5, 7]) { await A.ev(CELL(i)); await sleep(450); }
    ok(((await A.ev(MS)).round | 0) > r0, 'A: раунд доигран, начался следующий (боты и ходы по очереди)', await A.ev(MS));

    // ═══ 2. комната: A хозяин, B садится за стол из списка; одна общая камера ═══
    await A.ev(FRIENDS(UIDS[0]));
    await A.send('Page.navigate', { url: site.base + '/hub/lobby/board' });
    ok(await A.until(READY, 90000) && await A.until(`!!document.querySelector('.jn:not([hidden])')`, 40000), 'A: раздел комнат «Крестики-нолики»', await A.ev(`document.querySelector('.jn')?.innerText.slice(0, 200) || 'нет'`));
    await A.ev(FRIENDS(UIDS[0]));
    await A.ev(`document.querySelector('.jn-create').click(), 1`);
    ok(await A.until(`!!document.querySelector('.jn-bg .jn-mk')`, 5000), 'A: лист «Новая комната»');
    await A.ev(`document.querySelector('.jn-bg .jn-mk').click(), 1`);
    ok(await A.until(`/^\\/hub\\/play\\/board\\/[A-HJKMNP-Z2-9]{6}$/.test(location.pathname)`, 5000), 'A: «Создать и играть» → /hub/play/board/<КОД>', await A.ev('location.pathname'));
    const CODE = (await A.ev('location.pathname')).split('/').pop();
    ok(await A.until(LOADED, 300000), 'A: стол комнаты загрузился');
    ok(await A.until(`(() => { const s = ${ST}; return s.online && s.last && s.last.code === ${JSON.stringify(CODE)} && s.last.p2p && s.last.p2p.role === 'host'; })()`, 60000), 'A: хозяин стола в своём браузере', await A.ev(ST));
    await B.send('Page.navigate', { url: site.base + '/hub/lobby/board' });
    ok(await B.until(READY, 90000), 'B: сайт загрузился');
    await B.ev(FRIENDS(UIDS[1]));
    const tList = Date.now(), listed = await B.until(`[...document.querySelectorAll('.jn-row')].some(r => r.dataset.code === ${JSON.stringify(CODE)})`, 40000);
    ok(listed, 'B: стол A в списке через ' + (Date.now() - tList) + ' мс после загрузки страницы списка', await B.ev(`document.querySelector('.jn')?.innerText.slice(0, 300)`));
    ok(await B.ev(NOSCROLL), 'B: телефон 390 — без прокрутки вбок');
    await B.ev(`[...document.querySelectorAll('.jn-row')].find(r => r.dataset.code === ${JSON.stringify(CODE)}).querySelector('.jn-go').click(), 1`);
    ok(await B.until(`location.pathname === ${JSON.stringify('/hub/play/board/' + CODE)}`, 5000), 'B: «Войти» → этот стол');
    ok(await B.until(LOADED, 300000), 'B: стол загрузился');
    const nP = k => `(() => { const s = ${ST}; return s.online && s.last && s.last.people === ${k} && s.last.phase === 'playing'; })()`;
    ok(await B.until(nP(2), 60000) && await A.until(nP(2), 20000), 'A и B за одним столом: по 2 человека', { a: (await A.ev(ST)).last, b: (await B.ev(ST)).last });
    // B takes the bot's seat at once (drop-in, engine rules::Table::add_peer 04.12): its slot in the state line
    ok(await B.until(`(${MS}).slot >= 0`, 40000), 'B: сел за стол (место бота)', await B.ev(MS));
    // moves from both pages: whoever's turn it is taps a free cell; the tables' hash marks agree
    for (let k = 0; k < 3; k++) for (const i of [4, 0, 8, 2, 6, 1, 3, 5, 7]) { for (const p of [A, B]) await p.ev(CELL(i)); await sleep(450); }
    const marks = async p => { const s = await p.ev(MS); return new Map((s.marks || []).map(m => [m[0], m[1]])); };
    let same = 0, diff = 0;
    for (let k = 0; k < 6 && same < 3; k++) { await sleep(1000); const ma = await marks(A), mb = await marks(B); same = 0; diff = 0; for (const [st, h] of ma) if (mb.has(st)) { if (mb.get(st) === h) same++; else diff++; } }
    ok(same >= 3 && diff === 0, 'A и B: один и тот же стол (метки хэша совпадают: ' + same + ', различий ' + diff + ')', { a: await A.ev(MS), b: await B.ev(MS) });
    await sleep(800);
    await A.shot('board_room_host_pc_dark.png');
    await B.shot('board_room_guest_phone_light.png');

    // ═══ 3. вдвоём на одном экране ═══
    await B.send('Page.navigate', { url: site.base + '/hub/play/board/v-duo' });
    ok(await B.until(READY, 90000) && await B.until(LOADED, 300000), 'B: стол «вдвоём на одном экране» загрузился');
    for (const i of [4, 0, 8]) { await B.ev(CELL(i)); await sleep(300); }
    await sleep(1200);
    await B.shot('board_duo_phone_light.png');
    ok(await B.ev(NOSCROLL), 'B: вдвоём — без прокрутки вбок');

    // ═══ 4. старая игра — на месте, с кнопкой нового стола ═══
    await A.send('Page.navigate', { url: site.base + '/#/games/ttt' });   // the hash route (serve.py has no /games/<id> page: Vercel renders it)
    ok(await A.until(`!!document.querySelector('#tStart') && !!document.querySelector('#tEngine')`, 40000), 'старые «Крестики-нолики»: меню на месте, кнопка «На движке D37» (ENGINE_BOARD)');
    // the hub lane's words (R-LATE-1204-01): «Играть с людьми» (the servers), «Один, с ботами», and the shared screen
    const words = await A.ev(`[...document.querySelectorAll('#tEngineRooms, #tEngine, #tEngineDuo')].map(a => a.textContent.trim() + ' → ' + a.getAttribute('href'))`);
    ok(words.length === 3 && /Играть с людьми/.test(words[0]) && /Один, с ботами/.test(words[1]) && /Вдвоём на одном экране/.test(words[2]), 'меню: слова хаба — «Играть с людьми», «Один, с ботами», «Вдвоём на одном экране»', words);
    // the reference: the old JS game's own board (the engine table is judged next to it)
    await A.ev(`document.querySelector('#tStart').click(), 1`);
    await sleep(1500);
    await A.ev(`(() => { const b = document.querySelectorAll('.tt-cell'); if (b[4]) b[4].click(); return b.length; })()`);
    await sleep(1500);
    await A.shot('board_ref_old_js_pc_dark.png');
    await A.send('Page.navigate', { url: site.base + '/hub/mode/e-board' });
    ok(await A.until(`/Крестики-нолики/.test(document.body.innerText) && /Играть с людьми/.test(document.body.innerText)`, 40000), 'страница режима /hub/mode/e-board: название и «Играть с людьми»', await A.ev(`document.body.innerText.slice(0, 300)`));
    await A.shot('board_mode_page_pc_dark.png');
    for (const [p, who] of [[A, 'A'], [B, 'B']]) ok(p.errs.filter(e => !/WebSocket|realtime|supabase|Failed to fetch|net::|AbortError/i.test(e)).length === 0, who + ': нет ошибок страницы', p.errs.slice(0, 3));
  } catch (e) {
    ok(false, 'прогон дошёл до конца', String(e && e.stack || e).slice(0, 600));
  } finally {
    for (const p of pages) await p.close().catch(() => {});
    site.stop();
    console.log(`\nboard-e2e: ${n - fails} из ${n} прошло${fails ? ', упало ' + fails : ''}`);
    process.exit(fails ? 1 : 0);
  }
})();
