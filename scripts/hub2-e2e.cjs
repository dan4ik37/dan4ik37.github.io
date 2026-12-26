// 🎮 Меню игр /hub: строка кнопок и «С людьми»; страница игры САЙТА (js/features/modepage.js) — «Играть с людьми», «Создать сервер», список
// серверов, метки «сколько игроков», друзья; откат (localhost d37_hub_v2 = 0) — меню плитками. Полки, поиск и фильтры — hub-find-e2e.cjs,
// страницы игр движка — entry-e2e.cjs, все входы в них — people-first-e2e.cjs. Настоящий Chrome (headless, без npm, загрузки запрещены),
// телефон 390×844 и ПК 1920×1080, тёмная и светлая тема. Список серверов идёт через подставной канал в памяти страницы, друзья подставные.
//   node scripts/hub2-e2e.cjs            (картинки — SHOTS, по умолчанию M:/d37/claude-tmp/site-hub/e2e)
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), { spawn } = require('child_process');
const SITE = path.resolve(process.env.SITE_DIR || path.join(__dirname, '..'));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TMP = process.env.D37_TMP || (fs.existsSync('M:/d37/claude-tmp') ? 'M:/d37/claude-tmp/site-hub/e2e' : os.tmpdir());
const SHOTS = process.env.SHOTS || TMP;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (c, m, x) => { console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++; };
const freePort = () => new Promise(res => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });

async function startSite(){
  if (process.env.BASE) return { base: process.env.BASE.replace(/\/$/, ''), stop(){} };
  const port = await freePort();
  const py = spawn(process.env.PYTHON || 'python', [path.join(SITE, 'scripts/serve.py'), String(port)], { cwd: SITE, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/`); if (r.ok) break; } catch (e) {} await sleep(150); }
  return { base: `http://127.0.0.1:${port}`, stop(){ try { py.kill(); } catch (e) {} } };
}
async function chrome(){
  fs.mkdirSync(TMP, { recursive: true });
  const port = 9300 + Math.floor(Math.random() * 600), profile = fs.mkdtempSync(path.join(TMP, 'chr-'));
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio',
    '--disable-background-timer-throttling', '--window-size=1366,800', 'about:blank'], { stdio: 'ignore', env: { ...process.env, TMP, TEMP: TMP } });
  let page = null;
  for (let i = 0; i < 80 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) {} if (!page) await sleep(250); }
  if (!page) { proc.kill(); throw new Error('Chrome не запустился'); }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const cb = new Map(), errs = [];
  const send = (method, params = {}) => new Promise((a, b) => { const i = ++id; cb.set(i, [a, b]); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && cb.has(d.id)) { const [a, b] = cb.get(d.id); cb.delete(d.id); d.error ? b(new Error(d.error.message)) : a(d.result); return; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails?.exception?.description || d.params.exceptionDetails?.text || '').slice(0, 300));
    if (d.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: false }).catch(() => {});
  };
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.setDownloadBehavior', { behavior: 'deny' });
  const L = { d37_join_on: '1', d37_age_ask: String(Date.now() + 864e6), d37_app: JSON.stringify({ x: 1, v: 1 }), d37_ds_tip: '1' };
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `try{${Object.entries(L).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)});`).join('')}}catch(e){}` });
  const until = async (expr, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(expr)) return true; } catch (e) {} await sleep(200); } return false; };
  const view = (w, h, mobile) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile: !!mobile });
  const shot = async (name) => { fs.mkdirSync(SHOTS, { recursive: true }); const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); console.log('    картинка ' + path.join(SHOTS, name)); };
  const close = async () => { try { ws.close(); } catch (e) {} try { proc.kill(); } catch (e) {} await sleep(500); try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} };
  return { send, ev, until, view, shot, close, errs };
}
const READY = `!!window.D37Route && !!window.D37Hub && !!window.D37Hub2 && !!window.D37SiteRooms && document.readyState === 'complete' && !!document.querySelector('#hub-page .hv [data-row="together"] .hv-card')`;
const GO = p => `(window.D37Route.go(${JSON.stringify(p)}), true)`;
// подставной канал Realtime для списка серверов игр сайта: присутствие в памяти страницы + один «чужой» сервер шахмат
const FAKE_RT = `(() => { if (window.__rt) return true; const st = { 'tother000': [{ g: 'chess', c: 'abc234', n: 1, u: '' }], 'tbad00000': [{ g: 'nosuchgame', c: 'zzzz', n: 1 }], 'tfull0000': [{ g: 'chess', c: 'full99', n: 99 }] };
  const subs = []; const ch = { on(t, f, cb) { if (t === 'presence' && window.__rtName === 'site-rooms-1') subs.push(cb); return ch; }, send() { return Promise.resolve(); }, unsubscribe() {}, subscribe(cb) { setTimeout(() => { cb('SUBSCRIBED'); }, 30); return ch; },
    track(m) { st[window.__rtKey] = [m]; setTimeout(() => subs.forEach(f => f()), 10); return Promise.resolve(); }, untrack() { delete st[window.__rtKey]; setTimeout(() => subs.forEach(f => f()), 10); return Promise.resolve(); }, presenceState() { return st; } };
  window.__rt = { st, fire: () => subs.forEach(f => f()), client: { channel(name, o) { if (name !== 'site-rooms-1') { const x = { on() { return x; }, subscribe() { return x; }, track() { return Promise.resolve(); }, untrack() { return Promise.resolve(); }, send() { return Promise.resolve(); }, presenceState() { return {}; }, unsubscribe() {} }; return x; } window.__rtName = name; window.__rtKey = o.config.presence.key; return ch; }, removeChannel() {} } };
  let rt = window.D37RT; const fake = v => (v ? Object.assign(v, { client: () => window.__rt.client }) : v); fake(rt); Object.defineProperty(window, 'D37RT', { configurable: true, get: () => rt, set: v => { rt = fake(v); } }); return true; })()`;   // до скриптов страницы: каталог подписывается на список сразу
const noOverflow = `document.documentElement.scrollWidth <= innerWidth + 1`;
const HERE = re => `new RegExp(${JSON.stringify(re)}).test(location.pathname + location.search + location.hash)`;

(async () => {
  const site = await startSite(), C = await chrome();
  await C.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { ${FAKE_RT} } catch (e) {}` });
  try {
    for (const theme of ['dark', 'light']) for (const [name, w, h, mobile] of [['телефон 390×844', 390, 844, true], ['ПК 1920×1080', 1920, 1080, false]]) {
      const tag = (mobile ? 'ph' : 'pc') + '-' + theme;
      console.log('— ' + name + ', ' + (theme === 'dark' ? 'тёмная' : 'светлая'));
      await C.view(w, h, mobile);
      await C.send('Page.navigate', { url: site.base + '/hub' });
      await C.until(`!!window.D37Hub`);
      await C.ev(`(${theme === 'light' ? `localStorage.setItem('d37_theme','light')` : `localStorage.removeItem('d37_theme')`}, localStorage.removeItem('d37_hub_recent'), localStorage.removeItem('d37_hub_gfx'), true)`);
      await C.send('Page.navigate', { url: site.base + '/hub?t=' + tag });
      ok(await C.until(READY), 'меню рядами нарисовано');
      await C.ev(`D37Hub._idb.put('planet', null).then(() => D37Hub._idb.put('creative', null)).then(() => { D37Hub.render(''); return true; })`);
      await C.until(READY);
      ok(await C.ev(`(document.documentElement.getAttribute('data-theme') === 'light') === ${theme === 'light'}`), 'тема та, что нужна');
      const m = await C.ev(`(() => { const q = s => [...document.querySelectorAll(s)]; return { utils: q('.hv-bar [data-tile]').map(b => b.dataset.tile),
        utilCut: q('.hv-bar .hv-util').filter(b => { const r = b.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).length, h1top: document.querySelector('.hv-h1').getBoundingClientRect().top }; })()`);
      ok(['wardrobe', 'gfx', 'howto', 'save', 'shots', 'invite'].every(t => m.utils.includes(t)) && m.utilCut === 0, 'строка кнопок: все шесть, ни одна не обрезана краем экрана', [m.utils, m.utilCut]);
      ok((!mobile || m.h1top >= 108) && await C.ev(noOverflow), 'заголовок «Игры» ниже плавающей плашки сайта, страница не шире экрана', Math.round(m.h1top));
      ok(await C.until(`!!document.querySelector('.jn-slim:not([hidden]) .jn-quick') && !!document.querySelector('.jn-slim .jn-codei') && getComputedStyle(document.querySelector('.jn-slim .jn-list')).display === 'none' || !!document.querySelector('.jn-slim.jn-isoff')`, 8000), '«С людьми»: быстрая игра и код одной строкой, без списка');
      ok(await C.ev(`/Все серверы|Серверы:/.test(document.querySelector('.jn-slim .jn-all').textContent) && document.querySelector('.jn-slim').getBoundingClientRect().height <= ${mobile ? 160 : 80} + (document.querySelector('.jn-slim.jn-isoff') ? 30 : 0)`), '«С людьми» — невысокая строка без длинной подсказки, слово «серверы»', await C.ev(`Math.round(document.querySelector('.jn-slim').getBoundingClientRect().height)`));
      ok(await C.ev(`(document.querySelector('.hv-bar [data-tile="howto"]').click(), !!document.querySelector('.hub-sheet .hub-sheet-row'))`), '«Как играть» открывает лист');
      await C.ev(`document.querySelector('.hub-sheet-x').click(), true`);
      await C.ev(`document.querySelector('.hv-bar [data-tile="gfx"]').click(), true`);
      ok(await C.until(`[...document.querySelectorAll('.hub-toast')].some(t => /^Графика: /.test(t.textContent))`, 4000), '«Графика» переключает вариант');
      await C.ev(`document.querySelector('.hv-bar [data-tile="save"]').click(), true`);
      ok(await C.until(`!!document.querySelector('.hub-sheet')`, 4000), '«Сохранение» открывает лист');
      await C.ev(`document.querySelector('.hub-sheet-x').click(), true`);
      await C.shot(`hub2-${tag}-menu.png`);

      // ── игра сайта со столом: «Шахматы» — сначала мультиплеер, свой список серверов ──
      await C.ev(GO('/hub/mode/chess'));
      ok(await C.until(`/Шахматы/.test(document.querySelector('.md2 .md-h1')?.textContent || '') && !!document.querySelector('.md-srv')`, 8000), 'страница «Шахматы»');
      const c = await C.ev(`(() => ({ mp: document.querySelector('.md-acts .md-play')?.textContent || '', mk: !!document.querySelector('.md-acts .md-mk'), solo: document.querySelector('a.md-solo')?.textContent || '', soloHref: document.querySelector('a.md-solo')?.getAttribute('href') || '', pill: document.querySelector('.md-stat-mp')?.textContent || '', art: (document.querySelector('.md-pic img')?.getAttribute('src') || '') === 'img/hub/shot/chess.webp' && document.querySelectorAll('.md-pic img').length === 1, full: !!document.querySelector('.md-pic img[src^="img/games/"]'), stat: document.querySelector('.md-stat-now').textContent }))()`);
      ok(/Играть с людьми/.test(c.mp) && c.mk && /Один, с ботом/.test(c.solo) && /chess/.test(c.soloHref) && /До 2 игроков/.test(c.pill), 'главная «Играть с людьми», «Создать сервер», «Один, с ботом», метка «до 2 игроков»', c);
      ok(c.art && !c.full, 'картинка — настоящий кадр игры (доска), не открытка с нарисованной кнопкой и не плоский значок');
      ok(await C.until(`(() => { const i = document.querySelector('.md-pic img'); return !!i && i.complete && i.naturalWidth >= 400 && document.querySelector('.md-pic').classList.contains('has'); })()`), 'кадр «Шахмат» загрузился (img/hub/shot/chess.webp)');
      ok(await C.until(`document.querySelectorAll('.md-srv .jn-row').length === 2 && document.querySelector('.md-srv .jn-row .jn-name').textContent === 'Сервер гостя'`, 8000), 'в списке серверов — чужие серверы шахмат; мусорная запись отброшена; ник из записи не берётся («Сервер гостя»)', await C.ev(`[...document.querySelectorAll('.md-srv .jn-row')].map(r => r.textContent).join(' | ')`));
      ok(await C.ev(`[...document.querySelectorAll('.md-srv .jn-row .jn-n')].every(x => x.textContent === '1 / 2') && /Ждут игроков: 2 сервера/.test(document.querySelector('.md-stat-now').textContent)`), 'число игроков из записи обрезано по правилам игры (99 → «1 / 2»); под названием — «Ждут игроков: 2 сервера», а не «никого»', await C.ev(`document.querySelector('.md-stat-now').textContent`));
      await C.ev(`(window.__rt.st['thijack00'] = [{ g: 'chess', c: 'abc234', n: 1, u: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9', t: 1 }], window.__rt.fire(), true)`);
      await C.shot(`hub2-${tag}-chess.png`);
      await C.ev(`document.querySelector('.md-acts .md-mk').click(), true`);
      ok(await C.until(`/Новый сервер/.test(document.querySelector('.hub-sheet .hub-sheet-h')?.textContent || '') && document.querySelectorAll('.hub-sheet .jn-seg button').length === 2`, 4000), 'нажатие «Создать сервер»: лист «Новый сервер» — все или по ссылке');
      await C.ev(`document.querySelector('.hub-sheet .jn-mk').click(), true`);
      ok(await C.until(HERE('chess/[a-z0-9]{6}$'), 6000), '«Создать и играть» открывает игру в новой комнате', await C.ev(`location.pathname + location.hash`));
      ok(await C.until(`(() => { const m = D37SiteRooms.mine; return !!m && m.g === 'chess' && Object.values(window.__rt.st).some(x => x[0] && x[0].c === m.c); })()`, 5000), 'сервер сразу стоит в списке серверов (запись присутствия)');
      await C.ev(`history.back(), true`);
      ok(await C.until(`location.pathname === '/hub/mode/chess' && !!document.querySelector('.md-srv')`, 10000) && await C.until(`!D37SiteRooms.mine`, 5000), '«Назад» — страница игры; ушёл из комнаты — запись сервера снята');
      await C.until(`document.querySelectorAll('.md-srv .jn-row').length === 2`, 5000);
      ok(await C.ev(`D37SiteRooms.list('chess').filter(r => r.code === 'abc234').length === 1 && D37SiteRooms.list('chess').find(r => r.code === 'abc234').uid === ''`), 'та же комната от другого ключа (со «старым» временем и чужим номером) не заменила первую запись');
      await C.ev(`document.querySelector('.md-acts .md-play-mp').click(), true`);
      ok(await C.until(HERE('chess/(abc234|full99)$'), 6000), 'нажатие «Играть с людьми»: есть открытый сервер — вход на него', await C.ev(`location.pathname + location.hash`));
      await C.ev(`history.back(), true`);
      await C.until(`location.pathname === '/hub/mode/chess'`, 10000);
      // ── метки «сколько игроков» ──
      const pills = {};
      for (const id of ['durak', 'snake', 'tower', 'planet', 'world', 'kubomir', 'raid']) {
        await C.ev(GO('/hub/mode/' + id));
        await C.until(`location.pathname === '/hub/mode/${id}' && !!document.querySelector('.md2 .md-stats .md-stat-now') && !!document.querySelector('.md2 .md-play, .md2 a.md-solo')`, 8000);
        await sleep(300);
        pills[id] = await C.ev(`[...document.querySelectorAll('.md-stats .md-stat:not(.md-stat-now)')].map(x => x.textContent).join(' | ') + ' || ' + [...document.querySelectorAll('.md-acts > *')].map(x => x.textContent).join(' | ') + (document.querySelector('.md-rooms') ? ' || серверы' : '')`);
      }
      ok(/До 4 игроков/.test(pills.durak) && /Играть с людьми/.test(pills.durak) && /серверы/.test(pills.durak), '«Дурак»: до 4 игроков, «Играть с людьми», список серверов', pills.durak);
      ok(/Для одного игрока/.test(pills.snake) && /соревноваться/.test(pills.snake) && /Соревнование с другом/.test(pills.snake) && !/серверы/.test(pills.snake), '«Змейка»: для одного игрока, можно соревноваться с другом', pills.snake);
      ok(/Для одного игрока/.test(pills.tower) && /Для одного игрока/.test(pills.planet) && !/Играть с людьми/.test(pills.planet), 'мини-игра, «Планета»: «Для одного игрока»', [pills.tower, pills.planet]);
      ok(/сервер выбирается в игре/.test(pills.world) && /Играть вместе/.test(pills.kubomir), '«Мир Денчика» и «Кубомир»: честная метка, как играть вместе', [pills.world, pills.kubomir]);
      ok(/базы других игроков/.test(pills.raid) && !/Для одного игрока/.test(pills.raid), '«Набеги»: честная метка — нападаешь на базы других игроков (не «для одного»)', pills.raid);
      await C.ev(`D37Hub._idb.put('planet', null).then(() => true)`);
    }
    // друзья: кто во что играет (список друзей и их занятие подставлены — входа в аккаунт в тесте нет)
    console.log('— друзья');
    await C.view(390, 844, true);
    await C.ev(GO('/hub/mode/chess'));
    await C.until(`!!document.querySelector('.md-friends')`, 8000);
    await C.ev(`(() => { const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', B = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', X = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
      currentUser = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa0' };
      const P = window.D37Phone; P.friends = async () => ({ list: [A, B, X], incoming: [] });
      P.friendStatus = async () => new Map([[A, { online: true, a: { d: { g: 'klet2', c: 'ABCDEF', v: 'o', n: 2, m: 8 } } }], [B, { online: true, a: { g: 'chess' } }], [X, { online: true, a: {} }]]);
      const nick = { [A]: 'Лисичка-сестричка<b>', [B]: 'Барсук', [X]: 'Сова' }; P.prof = id => ({ nick: nick[id] });
      D37Hub.render('mode/chess'); return true; })()`);
    ok(await C.until(`document.querySelectorAll('.md-friends .hv-fr').length === 3`, 8000), 'блок «Друзья» на странице игры: три друга онлайн');
    const f = await C.ev(`(() => { const r = [...document.querySelectorAll('.md-friends .hv-fr')], k = r.find(x => x.querySelector('.hv-fr-j')), n = k && k.querySelector('.hv-fr-n'); return { first: r[0].querySelector('.hv-fr-n').textContent, here: r[0].classList.contains('here'), other: n && n.textContent, cut: !!n && n.scrollWidth > n.clientWidth + 1, html: !!document.querySelector('.md-friends b'), join: k ? k.querySelector('.hv-fr-j').textContent : '' }; })()`);
    ok(f.first === 'Барсук' && f.here && /Лисичка-сестричка<b>/.test(f.other) && !f.html && !f.cut && /Войти/.test(f.join), 'друг в этой игре — первым; ник текстом и целиком (телефон); у того, к кому можно, короткая кнопка «Войти»', f);
    await C.ev(`document.querySelector('.md-friends .hv-fr-j').click(), true`);
    ok(await C.until(`location.pathname === '/hub/play/klet2/ABCDEF'`, 5000), '«Войти» ведёт на сервер друга');
    await C.ev(GO('/hub'));
    ok(await C.until(`!!document.querySelector('.hv-friends') && !document.querySelector('.hv-friends').hidden && document.querySelectorAll('.hv-friends .hv-fr').length === 3`, 10000), 'меню: ряд «Друзья играют»');
    ok(await C.ev(`document.querySelector('.hv-friends .hv-h').getBoundingClientRect().top >= 108`), '«Друзья играют» не под плашкой сайта', await C.ev(`Math.round(document.querySelector('.hv-friends .hv-h').getBoundingClientRect().top)`));
    await sleep(400);
    await C.shot('hub2-ph-friends.png');
    await C.ev(`(currentUser = null, true)`);
    // откат: старое меню плитками и прежняя страница игры
    console.log('— откат (d37_hub_v2 = 0)');
    await C.view(1366, 800, false);
    await C.ev(`(localStorage.setItem('d37_hub_v2', '0'), localStorage.removeItem('d37_theme'), true)`);
    await C.send('Page.navigate', { url: site.base + '/hub' });
    ok(await C.until(`!!document.querySelector('#hub-page .hub-menu .hub-grid [data-tile="play"] .hub-path') && !document.querySelector('.hv')`, 15000), 'старое меню плитками, нового нет');
    ok(await C.until(`document.querySelectorAll('[data-row="people"] .hc-card').length >= 3`, 15000) && await C.ev(`(() => { const t = D37Hub.TILES.map(x => x.id); return ['play', 'wardrobe', 'creative', 'world', 'studio', 'klet', 'hole2', 'mini', 'invite', 'howto', 'gfx', 'save', 'shots'].every(i => t.includes(i)) && document.querySelectorAll('.hub-grid .hub-tile').length === t.length; })()`),
      'все 13 прежних плиток, плитки новых игр движка и строка «Игры игроков» с витриной', await C.ev(`[D37Hub.TILES.length, document.querySelectorAll('.hub-grid .hub-tile').length]`));
    ok(await C.until(`!!document.querySelector('.jn:not(.jn-slim) .jn-create')`, 8000) && await C.ev(`/Создать комнату/.test(document.querySelector('.jn .jn-create').textContent) && /Все комнаты/.test(document.querySelector('.jn .jn-all').textContent) && document.querySelector('.jn .jn-codei').placeholder === 'Код комнаты'`), 'старый блок «Играть с людьми» — прежние слова');
    await C.ev(GO('/hub/mode/chess'));
    ok(await C.until(`/Шахматы/.test(document.querySelector('.md .md-h1')?.textContent || '') && !!document.querySelector('.md-rooms')`, 8000) && await C.ev(`!!document.querySelector('.md-pic > img') && /Комната создаётся в самой игре/.test(document.querySelector('.md-rooms').textContent) && [...document.querySelectorAll('.md-acts > *')].map(x => x.textContent).join('|') === 'Играть|Правила и советы|Поделиться'`), 'страница «Шахматы» — прежняя (открытка целиком, те же кнопки)');
    ok(!C.errs.length, 'ошибок JavaScript нет', C.errs.slice(0, 5));
  } finally { await C.close(); site.stop(); }
  console.log(fails ? `\nhub2-e2e: упало ${fails}` : '\nhub2-e2e: всё прошло');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
