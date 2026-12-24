// lane N (ENGINE_SITE_INTEGRATION §1.2 N0 + N3): комнаты без сервера игр — НАСТОЯЩАЯ причина отказа игроку и в errlog, две сборки →
// старая вкладка сама перезагружается к сборке хозяина и входит. Настоящий Chrome (headless, без npm, загрузки запрещены), канал
// Realtime и сайт — из scripts/t175-e2e.cjs (свой «Supabase» на 127.0.0.1, наружу ничего, TURN и STUN закрыты).
//  A (ПК) создаёт комнату; B (телефон): «нет такой комнаты» → «полная» → старая сборка → перезагрузка → вход (2 игрока, метки мира
//  совпадают, F3-строка диагностики) → «у хозяина старая версия»; C (не друг, без TURN): «нет посредника» → «хозяин молчит» → «нет связи
//  с сервером входа»; таблица причин движка; в errlog — p2p:<код> без тегов, номеров и IP.
// Запуск из корня сайта: node scripts/n-e2e.cjs   (PACK=папка пакета движка, по умолчанию d37/ сайта; CHROME=…, PYTHON=…)
const path = require('path');
process.env.PACK = process.env.PACK || path.join(__dirname, '..', 'd37');
const T = require('./t175-e2e.cjs');
const { rtHub, startSite, chrome, READY, GO, ST, LOADED, UIDS, FRIENDS, sleep } = T;
let fails = 0, n = 0;
const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? ' ' + JSON.stringify(x).slice(0, 500) : '')); if (!c) fails++; };
// errlog этой страницы — в window.__errs (настоящий d37Err наружу не зовём)
const ERRS = `(() => { const cap = () => { const f = (w, e) => { (window.__errs = window.__errs || []).push(String(w) + ' | ' + String(e && e.message || '')); }; f.__w = 1; return f; }; window.d37Err = cap(); setInterval(() => { if (window.d37Err && !window.d37Err.__w) { const f = (w, e) => { (window.__errs = window.__errs || []).push(String(w) + ' | ' + String(e && e.message || '')); }; f.__w = 1; window.d37Err = f; } }, 20); })();`;
const DIAG = `(D37JoinP2P.diag() || {})`;
const toastHas = re => `[...document.querySelectorAll('.hub-gtoast, .jn-wait')].some(t => ${re}.test(t.textContent))`;
const nP = k => `(() => { const s = ${ST}; return s.online && s.last && s.last.people === ${k} && s.last.phase === 'playing'; })()`;
const marksOf = s => new Map(((s && s.last && s.last.marks) || []).map(m => [m[0], m[1]]));

(async () => {
  const rt = rtHub();
  const site = await startSite(rt);
  const pages = [];
  try {
    console.log('сайт ' + site.base + ', пакет ' + process.env.PACK);
    const A = await chrome({ phone: false, theme: 'dark', adult: true, uid: UIDS[0] }); pages.push(A);
    const B = await chrome({ phone: true, theme: 'light', adult: true, uid: UIDS[1] }); pages.push(B);
    const C = await chrome({ phone: true, theme: 'dark', adult: false, uid: UIDS[2] }); pages.push(C);
    for (const p of pages) await p.send('Page.addScriptToEvaluateOnNewDocument', { source: ERRS });
    // A и B — друзья 18+ и после перезагрузки (B перезагружается сам в шаге 4)
    for (const [p, u] of [[A, UIDS[0]], [B, UIDS[1]]]) await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `setInterval(() => { if (window.D37Phone && !window.D37Phone.__f) { try { ${FRIENDS(u)}; window.D37Phone.__f = 1; } catch (e) {} } }, 20);` });

    // ═══ 0. Таблица: каждый код причины — свой текст; отказы движка → код ═══
    await A.send('Page.navigate', { url: site.base + '/hub/lobby/klet2' });
    ok(await A.until(READY, 90000), 'A: сайт загрузился');
    const tab = await A.ev(`(() => { const J = D37JoinP2P, T = J.CAUSE_TEXT; const eng = {
        'desync: your world kept going out of step with the host\\'s (3 resyncs in a minute did not help)': 'desync',
        'your world went out of step with the room (hash)': 'desync', 'the host took you out of this session': 'kicked', 'the session is full': 'full',
        'the host limited this session by age': 'age', 'правила мира не совпадают с сервером (у тебя 1, у сервера 2)': 'rules', 'protocol 3, the host speaks 4': 'proto', 'host gone': 'hostgone', 'another room': 'closed', 'host left': 'hostleft' };
      const bad = Object.entries(eng).filter(([w, k]) => J.causeOf(w) !== k);
      const codes = ['nosig', 'missing', 'version', 'host_old', 'full', 'relay', 'ice', 'timeout', 'engine', 'desync', 'rules', 'proto', 'age', 'kicked', 'hostgone', 'hostleft', 'closed'];
      return { bad, missing: codes.filter(c => !(typeof T[c] === 'string' && T[c].length > 10)) }; })()`);
    ok(tab.bad.length === 0 && tab.missing.length === 0, 'причины: 17 кодов с текстом, 10 отказов движка → свой код', tab);

    // ═══ 1. A создаёт комнату ═══
    await A.ev(FRIENDS(UIDS[0]));
    ok(await A.until(`!!document.querySelector('.jn-create')`, 20000), 'A: кнопка «Создать комнату» на странице');   // блок комнат приходит после ответа о мосте лобби, позже самой страницы
    await A.ev(`document.querySelector('.jn-create').click(), 1`);
    ok(await A.until(`!!document.querySelector('.jn-bg .jn-mk')`, 8000), 'A: лист «Новая комната»');
    await A.ev(`document.querySelector('.jn-bg .jn-mk').click(), 1`);
    ok(await A.until(`/^\\/hub\\/play\\/klet2\\/[A-HJKMNP-Z2-9]{6}$/.test(location.pathname)`, 5000), 'A: комната создана');
    const CODE = (await A.ev('location.pathname')).split('/').pop();
    ok(await A.until(LOADED, 180000), 'A: игра загрузилась');
    ok(await A.until(`(() => { const s = ${ST}; return s.last && s.last.p2p && s.last.p2p.role === 'host'; })()`, 60000), 'A: хозяин (движок role host)');
    ok(await A.until(`!!D37JoinP2P.lobby.rows.get(${JSON.stringify(CODE)})`, 20000), 'A: запись в списке');
    const realBuild = await A.ev(`${DIAG}.buildMe`);
    ok(/^[0-9a-f]{6,16}$/.test(realBuild), 'A: сборка в диагностике', realBuild);

    // ═══ 2. B: нет такой комнаты → понятная причина ═══
    await B.send('Page.navigate', { url: site.base + '/hub/lobby/klet2' });
    ok(await B.until(READY, 90000), 'B: сайт загрузился');
    await B.ev(FRIENDS(UIDS[1]));
    await B.ev(GO('/hub/play/klet2/ZZZZ22'));
    ok(await B.until(`${DIAG}.cause === 'missing'`, 180000), 'B: нет комнаты → причина missing', await B.ev(DIAG));
    ok(await B.until(toastHas('/Комната не найдена/'), 5000), 'B: текст «Комната не найдена»');

    // ═══ 3. B: комната полная ═══
    await A.ev(`(D37Hub._st.h.lobby.limit('klet2', 1), D37JoinP2P.meta({ max: 1 }), 1)`);
    ok(await B.until(`(D37JoinP2P.lobby.rows.get(${JSON.stringify(CODE)}) || {}).max === 1`, 20000), 'B: в списке 1 место из 1');
    await B.ev(GO('/hub/lobby/klet2'));
    await sleep(1500);
    await B.ev(GO('/hub/play/klet2/' + CODE));
    ok(await B.until(`${DIAG}.cause === 'full' && ${DIAG}.game === 'klet2'`, 60000), 'B: полная → причина full', await B.ev(DIAG));
    ok(await B.until(toastHas('/Комната полная/'), 5000), 'B: текст «Комната полная»');
    await A.ev(`(D37Hub._st.h.lobby.limit('klet2', 8), D37JoinP2P.meta({ max: 8 }), 1)`);
    ok(await B.until(`(D37JoinP2P.lobby.rows.get(${JSON.stringify(CODE)}) || {}).max === 8`, 20000), 'B: снова 8 мест');

    // ═══ 4. N3: у B старая сборка (вкладка открыта до выкладки) → B сам перезагружается к сборке хозяина и входит ═══
    await B.ev(GO('/hub/lobby/klet2'));
    await sleep(1500);
    await B.ev(`(() => { const H = D37Hub, f = H.resolveGame; H.resolveGame = async id => { const g = await f(id); return Object.assign({}, g, { build: Object.assign({}, g.build, { id: 'abcdef1234' }) }); }; window.__oldTab = 1; return 1; })()`);
    await B.ev(GO('/hub/play/klet2/' + CODE));
    ok(await B.until(`!window.__oldTab && !!sessionStorage.getItem('d37p2p_reload')`, 60000), 'B: старая сборка → вкладка перезагрузилась сама (метка перезагрузки есть)', await B.ev(`sessionStorage.getItem('d37p2p_reload')`).catch(() => ''));
    ok(await B.until(READY, 90000) && await B.until(LOADED, 180000), 'B: после перезагрузки игра загрузилась');
    await B.ev(FRIENDS(UIDS[1]));
    ok(await B.until(nP(2), 90000) && await A.until(nP(2), 20000), 'A и B в одном мире: по 2 человека', { a: (await A.ev(ST)).last, b: (await B.ev(ST)).last });
    const d = await B.ev(DIAG);
    ok(d.role === 'member' && d.policy === 'direct' && d.sig && d.firstMs >= 0 && d.buildHost === d.buildMe && d.buildMe === realBuild && !d.cause, 'B: диагностика входа — участник, напрямую (друзья 18+), сигнал есть, первый байт, сборки равны', d);
    ok(d.cands.host > 0, 'B: ICE-кандидаты посчитаны по видам', d.cands);
    ok(/p2p member · direct/.test(await B.ev('D37Hub.debugLine()')), 'B: строка F3 с диагностикой', await B.ev('D37Hub.debugLine()'));
    await sleep(8000);
    const sa = await A.ev(ST), sb = await B.ev(ST);
    const ma = marksOf(sa), mb = marksOf(sb);
    let same = 0, diff = 0; for (const [k, v] of ma) if (mb.has(k)) { if (mb.get(k) === v) same++; else diff++; }
    ok(same >= 3 && diff === 0, 'A и B: метки мира совпадают (один мир)', { same, diff });
    ok(await B.until(nP(2), 1000), 'B: всё ещё в комнате');

    // ═══ 5. N3: старая сборка у ХОЗЯИНА (выложена моя) → «пусть хозяин обновит», без перезагрузки ═══
    await B.ev(GO('/hub/lobby/klet2'));
    await sleep(2000);
    await B.ev(`(() => { const H = D37Hub, f = H.resolveGame; H.resolveGame = async id => { const g = await f(id); return Object.assign({}, g, { build: Object.assign({}, g.build, { id: 'fedcba9876' }) }); }; window.__d37P2PLiveBuild = () => 'fedcba9876'; window.__d37P2PReload = () => { window.__reloaded = 1; }; return 1; })()`);
    await B.ev(GO('/hub/play/klet2/' + CODE));
    ok(await B.until(`${DIAG}.cause === 'host_old'`, 60000), 'B: у хозяина старая сборка → причина host_old', await B.ev(DIAG));
    ok(await B.until(toastHas('/старая версия игры — пусть он обновит/'), 5000) && !await B.ev('!!window.__reloaded'), 'B: текст «пусть он обновит», сам не перезагружается');

    // ═══ 6. C (подросток, не друг, TURN нет): нет сервера-посредника ═══
    await C.send('Page.navigate', { url: site.base + '/hub/lobby/klet2' });
    ok(await C.until(READY, 90000), 'C: сайт загрузился');
    await C.ev(GO('/hub/play/klet2/' + CODE));
    ok(await C.until(`${DIAG}.cause === 'relay'`, 180000), 'C: без TURN → причина relay', await C.ev(DIAG));
    const dc = await C.ev(DIAG);
    ok(dc.policy === 'relay' && dc.turn === 'none' && !dc.turnOk, 'C: политика relay, TURN none', dc);
    ok(await C.until(toastHas('/Нужен сервер-посредник/'), 5000), 'C: текст про сервер-посредник');

    // ═══ 7. C: хозяин не отвечает (запись в списке есть, страницы нет) → timeout ═══
    await C.ev(GO('/hub/lobby/klet2'));
    await sleep(1000);
    // «призрак»: запись комнаты QQQQ22 от хозяина-тега, которого нет — ставит страница B (не хозяин сейчас)
    await B.ev(`D37JoinP2P.lobby.ch.track({ code: 'QQQQ22', game: 'klet2', host: 'zzzzzzzzzzzz', name: 'призрак', vis: 'code', n: 1, max: 8, ages: 'all', v: '', ch: 'stable', at: Date.now() }), 1`);
    ok(await C.until(`!!D37JoinP2P.lobby.rows.get('QQQQ22')`, 20000), 'C: запись-призрак видна');
    await C.ev(GO('/hub/play/klet2/QQQQ22'));
    ok(await C.until(`${DIAG}.cause === 'timeout'`, 60000), 'C: хозяин молчит 12 с → причина timeout', await C.ev(DIAG));
    ok(await C.until(toastHas('/не ответил за 20 секунд/'), 15000), 'C: текст «не ответил»');

    // ═══ 8. C: нет связи с сервером входа (Supabase Realtime не на связи) → nosig ═══
    await C.ev(GO('/hub/lobby/klet2'));
    await sleep(1000);
    await C.ev(`window.__d37P2PChannel = () => null, 1`);
    await C.ev(GO('/hub/play/klet2/' + CODE));
    ok(await C.until(`${DIAG}.cause === 'nosig'`, 60000), 'C: без канала входа → причина nosig', await C.ev(DIAG));
    ok(await C.until(toastHas('/Нет связи с сервером входа/'), 5000), 'C: текст «нет связи с сервером входа»');

    // ═══ 8b. N4: общий мир по ссылке /hub/play?join=<КОД> — на движке без хозяина-авторитета честная причина «engine», а движок с
    // ним (h.net.worldOk) становится хозяином мира (нет записи с этим кодом) ═══
    await A.ev(GO('/hub/lobby/klet2'));
    await sleep(1500);
    await A.ev(GO('/hub/play?join=WWWW22'));
    ok(await A.until(LOADED, 180000), 'A: мир по ссылке загрузился');
    // 24.12: комнаты планеты выключены (ROOMS_ON.world = false, с v24): хозяина и комнаты нет, а человек читает, почему он один; включат — ниже прежние проверки
    if (await A.ev('ROOMS_ON.world === false')) {
      ok(await A.until(toastHas('/Общая планета сейчас чинится/'), 20000), 'A: по ссылке на общую планету читает, что пока это свой мир');
      ok(await A.ev(`(() => { const s = D37JoinP2P.state(), d = ${DIAG}; return !(s && s.host) && d.game !== 'world'; })()`), 'A: комнаты планеты никто не открыл', await A.ev(DIAG));
    } else {
    const worldOk = await A.ev('!!(D37Hub._st.h && D37Hub._st.h.net && D37Hub._st.h.net.worldOk && D37Hub._st.h.net.worldOk())');
    if (worldOk) ok(await A.until(`(() => { const s = D37JoinP2P.state(); return s && s.host && ${DIAG}.role === 'host' && !${DIAG}.cause; })()`, 30000), 'A: хозяин общего мира (движок считает мир)', await A.ev(DIAG));
    else ok(await A.until(`${DIAG}.cause === 'engine' && ${DIAG}.game === 'world'`, 30000), 'A: движок без хозяина-авторитета → причина engine (пакет ещё старый)', await A.ev(DIAG));
    }

    // ═══ 9. errlog: p2p:<код> на каждую причину, без тегов, номеров аккаунтов и IP ═══
    const errC = await C.ev('window.__errs || []'), errB = await B.ev('window.__errs || []');
    const tags = [await A.ev('D37JoinP2P.tag'), await B.ev('D37JoinP2P.tag'), await C.ev('D37JoinP2P.tag')];
    const all = errC.concat(errB).filter(e => /^p2p:/.test(e));
    ok(['relay', 'timeout', 'nosig'].every(k => errC.some(e => e.startsWith('p2p:' + k + ' '))) && errB.some(e => e.startsWith('p2p:host_old ')), 'errlog: p2p:relay, p2p:timeout, p2p:nosig (C), p2p:host_old (B)', all);
    ok(all.every(e => !tags.some(t => e.includes(t)) && !UIDS.some(u => e.includes(u)) && !/\b\d{1,3}(\.\d{1,3}){3}\b/.test(e) && !/QQQQ22|ZZZZ22/.test(e) && !e.includes(CODE)), 'errlog: без тегов, номеров, кодов комнат и IP', all.slice(0, 3));
    for (const p of pages) ok(p.errs.length === 0, 'нет ошибок страницы', p.errs.slice(0, 3));
  } catch (e) {
    ok(false, 'прогон дошёл до конца', String(e && e.stack || e).slice(0, 600));
  } finally {
    for (const p of pages) await p.close();
    site.stop();
    console.log(`\nn-e2e: ${n - fails} из ${n} прошло${fails ? ', упало ' + fails : ''}`);
    process.exit(fails ? 1 : 0);
  }
})();
