// Общее меню и комнаты на НАСТОЯЩЕМ движке сайта: ПК, телефон, посторонний и человек с прежней страницей сайта (OLD_REF, по умолчанию
// origin/main) в одной комнате. Стенд — scripts/t175-e2e.cjs: свой «Realtime» на 127.0.0.1, база и внешние серверы закрыты, наружу ничего.
//   node scripts/entry-live-e2e.cjs     SHOTS=<папка> — картинки. Только «Колесобой»; открытые «Клеточки» здесь не проверяются
const path = require('path'), http = require('http'), fs = require('fs'), { execFile } = require('child_process');
process.env.D37_BLOCK = [process.env.D37_BLOCK, '*supabase.co*', '*discord*', '*googlesyndication*', '*yandex*'].filter(Boolean).join(',');
const T = require('./t175-e2e.cjs'), { rtHub, startSite, chrome, READY, ST, LOADED, UIDS, sleep } = T;
const SITE = path.join(__dirname, '..'), OLD = process.env.OLD_REF || 'origin/main', SHOTS = process.env.SHOTS || '', PAGE = '/hub/mode/e-kolesoboy', G = 'kolesoboy';
let fails = 0, n = 0;
const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (!c) fails++; };
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// прежний сайт прямо из git: та же папка движка, старые страницы
async function oldSite(rt){
  const have = new Map(), get = p => { if (!have.has(p)) have.set(p, new Promise(res => execFile('git', ['show', OLD + ':' + p], { cwd: SITE, encoding: 'buffer', maxBuffer: 2 ** 28 }, (e, out) => res(e ? null : out)))); return have.get(p); };
  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1'); if (url.pathname.startsWith('/__rt/')) return rt.handle(req, res, url);
    let p = decodeURIComponent(url.pathname).slice(1); if (!path.extname(p)) p = 'index.html';
    const b = await get(p); if (!b) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(b);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { base: 'http://127.0.0.1:' + srv.address().port, stop: () => srv.close() };
}
// вошедший человек: друзья — f, чёрный список — b; база закрыта, поэтому всё в странице
const LOGIN = (uid, nick, f, b = []) => `(() => { const P = window.D37Phone; currentUser = { id: '${uid}' }; currentProfile = { id: '${uid}', nick: ${JSON.stringify(nick)} }; P.me = () => '${uid}'; window.__d37P2PUid = () => '${uid}'; window.__t175Turn = true; P.friends = async () => ({ list: ${JSON.stringify(f)}, incoming: [] });
  P.friendStatus = async () => new Map(); P.blocks = async () => new Set(${JSON.stringify(b)}); if (P.set) P.set.hide = 'off'; window.__errs = []; window.d37Err = (w, e) => __errs.push(w + ': ' + (e && e.message)); window.dispatchEvent(new Event('d37:auth')); return true; })()`;
// __t175Turn: посредника на стенде нет, но страница считает, что есть, — иначе чужого останавливает его же страница и до хозяина он не доходит
const OLDUID = 'eeeeeeee-0000-4000-8000-00000000000e';
const CAUSE = `((D37JoinP2P.diag() || {}).cause || '')`, HOSTN = `((D37Join.state.cur || {}).n || 0)`;

(async () => {
  const rt = rtHub(), nopes = [], hub = rt.handle;
  // что на самом деле ответил хозяин: письма «нет» прямо из канала
  rt.handle = (req, res, url) => { if (url.pathname === '/__rt/send') { let b = ''; req.on('data', d => { b += d; }); req.on('end', () => { try { const m = JSON.parse(b).payload; if (m && m.t === 'nope') nopes.push(m); } catch (e) {} }); } return hub(req, res, url); };
  const now = await startSite(rt), old = await oldSite(rt), pages = [], tagOf = p => p.ev('D37JoinP2P.tag');
  const saidNo = async (from, to, why) => { const a = await tagOf(from), b = await tagOf(to), t = Date.now(); let l = []; while (Date.now() - t < 5000) { l = nopes.filter(m => m.from === a && m.to === b); if (l.length && l[l.length - 1].d === why) return true; await sleep(250); } console.log('    ответы хозяина: ' + JSON.stringify(l.map(m => m.d))); return false; };
  const shot = async (p, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); const r = await p.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, 'live-' + name + '.png'), Buffer.from(r.data, 'base64')); } };
  // люди в панели «Комната»: кто под «Это ты», а кто рядом (число людей ошибку в именах не показывает)
  const people = async (p, me, other, m) => { const l = await p.ev(`[...document.querySelectorAll('.ent-side .ent-in .ent-slot')].map(x => x.innerText.replace(/\\s+/g, ' '))`); ok(l.length === 2 && l.some(x => x.includes(me) && x.includes('Это ты')) && l.some(x => x.includes(other) && !x.includes('Это ты')), m + ': имена в панели верные', l); };
  const open = async (site, o, nick, friends, blocks, at = PAGE) => {
    const p = await chrome(Object.assign({ adult: true, theme: 'dark' }, o)); pages.push(p);
    p.login = LOGIN(o.uid, nick, friends, blocks);
    await p.send('Page.navigate', { url: site.base + at }); if (!await p.until(READY, 120000)) throw new Error(nick + ': сайт не открылся');
    await p.ev(p.login); await sleep(800);
    p.click = async sel => { const r = await p.until(`!!document.querySelector(${JSON.stringify(sel)})`, 15000); if (r) await p.ev(`(document.querySelector(${JSON.stringify(sel)}).click(), 1)`); return r; };
    p.press = async (sel, re) => { const f = `[...document.querySelectorAll(${JSON.stringify(sel)})].find(b => ${re}.test(b.textContent) && !b.disabled)`; const r = await p.until('!!' + f, 15000); if (r) await p.ev(`(${f}.click(), 1)`); return r; };
    // после прошлой игры вход идёт через перезагрузку страницы (hub.js open): подставного человека ставим заново
    p.go = async u => { await p.ev(`(D37Route.go(${JSON.stringify(u)}), 1)`); await sleep(1500); if (!await p.ev('!!window.__errs').catch(() => false)) { await p.until(READY, 120000); await p.ev(p.login); } };
    p.fresh = async (at, login, clean) => { if (clean) await p.ev(`(sessionStorage.clear(), 1)`); await p.send('Page.navigate', { url: 'about:blank' }); await p.send('Page.navigate', { url: site.base + at }); await p.until(READY, 120000); await p.ev(login || p.login); await sleep(800); };   // страница с нуля: прежней причины отказа и (clean) прежнего номера страницы нет
    p.esc = () => p.ev(`(D37Hub._st.h.pauseMenu(true), window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), 1)`);
    p.inside = async () => await p.until(LOADED, 240000) && await p.until(`(() => { const s = ${ST}; return !!(s.last && s.last.online && s.cur && s.cur.session); })()`, 60000);
    return p;
  };
  const refused = async (host, p, code, cause, say, who) => {
    await p.fresh('/hub/mode/e-klet'); await p.go('/hub/play/' + G + '/' + code);   // с нуля: прошлая причина не засчитается, и вторая загрузка игры в той же вкладке не стоит минутами в драйвере
    ok(await p.until(`${CAUSE} === '${cause}'`, 240000), who + ': не вошёл, причина ' + cause, await p.ev(CAUSE)); ok(await saidNo(host, p, cause), who + ': отказал сам хозяин');
    if (say) ok(await p.until(`${say}.test(document.body.innerText)`, 8000), who + ': понятные слова на экране', await p.ev(`[...document.querySelectorAll('.hub-gtoast,.hub-toast,.jn-err')].map(x => x.textContent).join(' | ')`));
  };
  try {
    const A = await open(now, { uid: UIDS[0] }, 'Хозяин', [UIDS[1], OLDUID], []);
    ok(await A.until(`!!document.querySelector('.ent-game .ent-acts')`), 'ПК: страница игры'); await shot(A, '1-страница-пк');
    const X = await open(now, { uid: UIDS[2], phone: true }, 'Чужой', [], []);
    ok(await X.until(`!!document.querySelector('.ent-game .ent-acts')`), 'телефон: страница игры'); await shot(X, '2-страница-телефон');
    ok(await A.click('.ent-mp') && await A.until(`location.pathname === '${PAGE}/new' && !!document.querySelector('.ent-form')`), 'открытых комнат в «Колесобое» нет: «Играть с людьми» ведёт к своей комнате');
    ok(await A.ev(`!document.querySelector('.ent-seg [data-v="open"]')`), 'своя комната: «Все» не предлагается'); await shot(A, '3-своя');
    await A.press('.ent-stick button', '/Начать сразу/');
    ok(await A.until(`/^\\/hub\\/play\\/${G}\\/[A-Z2-9]{6}$/.test(location.pathname)`), 'комната создана');
    const code = (await A.ev('location.pathname')).split('/').pop();
    ok(await A.inside(), 'хозяин в игре', await A.ev(ST)); await sleep(3000); await shot(A, '4-игра-пк');
    // чужой не видит её и не попадает
    await sleep(3000);
    ok(await X.ev(`(async () => { const l = await D37Join.list('${G}'); return !!l && !l.length && !(await D37Join.friendsIn()).size; })()`), 'чужой: комнаты по коду в списке нет');
    ok(await X.click('.ent-mp') && await X.until(`location.pathname === '${PAGE}/new'`) , 'чужой: «Играть с людьми» не ведёт в чужую комнату', await X.ev('location.pathname'));
    await X.ev(`(D37Route.go('/hub/mode/e-klet'), 1)`);
    // друг по коду с телефона
    const B = await open(now, { uid: UIDS[1], phone: true }, 'Друг', [UIDS[0], OLDUID], []);
    await B.until(`!!document.querySelector('.ent-code input')`);
    await B.ev(`(() => { const i = document.querySelector('.ent-code input'); i.value = '${code.toLowerCase()}'; i.dispatchEvent(new Event('input')); document.querySelector('.ent-code button').click(); return 1; })()`);
    ok(await B.inside(), 'друг вошёл по коду с телефона', await B.ev(CAUSE)); ok(await A.until(HOSTN + ' === 2', 20000), 'у хозяина двое', await A.ev(HOSTN));
    await sleep(2500); await B.esc();
    ok(await B.until(`!!document.querySelector('.ent-side')`, 8000) && await B.ev(`document.querySelectorAll('.ent-side .ent-in .ent-slot').length === 2 && !document.querySelector('.ent-side .ent-vis')`), 'телефон: панель «Комната», двое, доступ меняет не он'); await people(B, 'Друг', 'Хозяин', 'у хозяина'); await shot(B, '5-комната-телефон');
    const t0 = await B.ev(`D37Hub._st.h.perf().gamePaused`); ok(!t0, 'матч под панелью идёт', t0);
    ok(await B.ev(`!document.querySelector('.ent-side .ent-can, .ent-side .ent-roomacts button')`), 'кика и голосований нет: нынешний движок их не умеет');
    // только друзья
    await A.esc(); ok(await A.click('.ent-side [data-v="friends"]') && await A.until(`D37Join.state.cur.vis === 'friends'`), 'хозяин: только друзья'); await shot(A, '6-комната-пк');
    await refused(A, X, code, 'friends', '/только друзья/', 'чужой');
    // закрыта
    await A.click('.ent-side [data-v="closed"]'); await sleep(1500); await refused(A, X, code, 'shut', '/закрыл комнату/', 'чужой');
    // выход и возврат: кто уже был внутри, входит и в закрытую
    await B.press('.ent-side .ent-btn', '/Выйти из комнаты/'); await sleep(900); await B.click('.sure-yes');
    ok(await B.until(`location.pathname === '${PAGE}' && !D37Hub._st.active`, 20000), 'друг вышел на страницу игры', await B.ev('location.pathname')); ok(await A.until(HOSTN + ' === 1', 40000), 'хозяин остался один', await A.ev(HOSTN));
    await B.go('/hub/play/' + G + '/' + code); ok(await B.inside(), 'друг вернулся', await B.ev(CAUSE)); ok(await A.until(HOSTN + ' === 2', 20000), 'у хозяина снова двое');
    await B.fresh('/hub/play/' + G + '/' + code); ok(await B.inside(), 'друг вернулся после перезагрузки страницы, комната закрыта', await B.ev(CAUSE)); ok(await A.until(HOSTN + ' === 2', 30000), 'у хозяина по-прежнему двое', await A.ev(HOSTN));
    // заблокированный
    await A.click('.ent-side [data-v="code"]'); await A.ev(`(D37Phone.blocks = async () => new Set(['${UIDS[2]}']), 1)`);
    await X.fresh('/hub/mode/e-klet', '', true); ok(await X.ev(`!${CAUSE}`), 'страница заблокированного открыта заново'); await X.go('/hub/play/' + G + '/' + code);
    ok(await X.until(`!!${CAUSE}`, 240000) && !await X.ev(`!!(D37Join.state.last && D37Join.state.last.online)`) && await A.ev(HOSTN) === 2, 'заблокированный не вошёл', await X.ev(CAUSE)); ok(await saidNo(A, X, 'busy'), 'заблокированному отказал сам хозяин, причину не назвал');
    await A.ev(`(D37Phone.blocks = async () => new Set(), 1)`); await B.go(PAGE); await A.until(HOSTN + ' === 1', 40000); await X.close(); pages.splice(pages.indexOf(X), 1);

    // ═══ старая страница сайта и новая ═══
    const O = await open(old, { uid: OLDUID }, 'Старый', [UIDS[0], UIDS[1]], []);
    ok(await O.ev(`!window.D37Entry`), 'это правда прежняя страница');
    await O.go('/hub/play/' + G + '/' + code); ok(await O.inside(), 'старая страница входит к новому хозяину', await O.ev(CAUSE)); ok(await A.until(HOSTN + ' === 2', 20000), 'у нового хозяина двое');
    await sleep(6000); ok(await O.ev(`!!(D37Join.state.last && D37Join.state.last.online) && !['desync', 'engine'].includes(${CAUSE})`), 'старая и новая вместе играют', await O.ev(ST)); await shot(O, '7-старая-страница');
    await O.go('/hub'); await A.until(HOSTN + ' === 1', 40000); await A.click('.ent-side [data-v="friends"]'); await sleep(1500);
    await O.fresh('/hub/mode/e-kolesoboy', O.login.split(OLDUID).join('dddddddd-0000-4000-8000-00000000000d'), true);
    await O.go('/hub/play/' + G + '/' + code);
    const said = await O.until(`!!${CAUSE}`, 240000), why = await O.ev(CAUSE); console.log('    старой странице отказали так: ' + why + ' | ' + await O.ev(`[...document.querySelectorAll('.hub-gtoast,.hub-toast')].map(x => x.textContent).join(' | ')`));
    ok(said && await O.ev(`!(D37Join.state.last && D37Join.state.last.online) && !!(D37Hub._st.active && D37Hub._st.h)`), 'старую страницу, которой нельзя, не пустили, и игра у неё не сломалась', why); ok(await saidNo(A, O, 'friends'), 'старой странице отказал сам хозяин'); await shot(O, '8-старой-отказ');
    // хозяин уходит, комната «только друзья» остаётся человеку со старой страницей: открытой для всех она стать не должна
    await A.click('.ent-side [data-v="code"]'); await sleep(1500); await O.fresh('/hub/play/' + G + '/' + code, '', true); ok(await O.inside(), 'старая страница снова внутри', await O.ev(CAUSE));
    await A.click('.ent-side [data-v="friends"]'); await sleep(2000); await A.go(PAGE);
    const row = c => `((D37JoinP2P.lobby.rows.get('${c}') || {}).vis || 'нет в списке')`, ROLE = `(((D37Hub._st.h.lobby.state() || {}).p2p || {}).role || '')`;
    ok(await O.until(ROLE + ` === 'host'`, 60000), 'хозяин ушёл: комнату держит старая страница', await O.ev(ROLE)); await sleep(9000);
    ok(await A.ev(row(code) + ` !== 'open'`), 'у старой страницы комната не стала открытой', await A.ev(row(code)));
    // наоборот: хозяин на старой странице
    const code2 = 'HKQMNP';
    await O.go('/hub'); await sleep(1500); await O.ev(`(sessionStorage.setItem('d37join_host', JSON.stringify({ code: '${code2}', vis: 'code', max: 8, ages: 'all', name: 'Старая', map: '', t: Date.now() })), 1)`);
    await O.go('/hub/play/' + G + '/' + code2); ok(await O.inside(), 'хозяин на старой странице', await O.ev(CAUSE));
    await B.go('/hub/play/' + G + '/' + code2); ok(await B.inside(), 'новая страница входит к старому хозяину', await B.ev(CAUSE)); ok(await O.until(HOSTN + ' === 2', 20000), 'у старого хозяина двое');
    await sleep(1500); await B.esc(); ok(await B.until(`document.querySelectorAll('.ent-side .ent-in .ent-slot').length === 2`, 8000), 'панель «Комната» в комнате старого хозяина'); await people(B, 'Друг', 'Старый', 'у старого хозяина'); await shot(B, '9-у-старого');
    await O.go('/hub'); ok(await B.until(ROLE + ` === 'host'`, 60000), 'старый хозяин ушёл: комнату держит новая страница', await B.ev(ROLE)); await sleep(9000);
    ok(await A.ev(row(code2) + ` !== 'open'`) && await B.ev(`D37Join.state.cur.vis === 'code'`), 'у новой страницы доступ прежний, по коду', [await A.ev(row(code2)), await B.ev(`D37Join.state.cur.vis`)]);
    for (const p of pages) ok(!p.errs.length, 'без ошибок страницы', p.errs.slice(0, 3));
  } catch (e) { ok(false, 'прогон дошёл до конца', String(e && e.stack || e)); for (const [i, p] of pages.entries()) { try { await shot(p, 'сбой-' + i); } catch (er) {} } }
  finally { for (const p of pages) await p.close(); now.stop(); old.stop(); }
  console.log(`entry-live-e2e: ${n - fails} из ${n} прошло`); process.exit(fails ? 1 : 0);
})();
