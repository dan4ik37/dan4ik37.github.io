// 👥 «Сначала — играть с людьми или выбор» (владелец 25.12): все входы в игры движка с комнатами. Настоящий Chrome (headless, без npm,
// загрузки запрещены), телефон 390×844 и ПК 1366×800. Наружу страница не ходит вовсе (адреса не находятся), список комнат — подставной,
// движок не грузится: проверяется только, куда человек попадает. Последний проход — «Крестики-нолики» с ENGINE_BOARD = true (подмена ответа).
//   node scripts/people-first-e2e.cjs            (SHOTS=<папка> — картинки)
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), { spawn } = require('child_process');
const SITE = path.resolve(process.env.SITE_DIR || path.join(__dirname, '..'));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TMP = process.env.D37_TMP || (fs.existsSync('M:/d37/claude-tmp') ? 'M:/d37/claude-tmp/people-first' : os.tmpdir());
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, n = 0;
const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++; };
const freePort = () => new Promise(res => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
// подставной Realtime: window.__rooms — комнаты в списке, window.__hosts — { код: игра } хозяев, которые отвечают только в своём канале
const RT = `localStorage.setItem('d37_age_ask', String(Date.now() + 864e6)); localStorage.setItem('d37_app', '{"x":1,"v":1}'); localStorage.setItem('d37_ds_tip', '1');
  if (!sessionStorage.getItem('off')) { window.__rooms = JSON.parse(sessionStorage.getItem('rooms') || '[]'); window.__hosts = {}; window.__d37P2PChannel = name => { const cb = [], ch = {
    on(t, f, c) { cb.push([t, c]); return ch; }, subscribe(f) { setTimeout(() => { f && f('SUBSCRIBED'); cb.forEach(([t, c]) => t === 'presence' && c()); }, 20); return ch; }, unsubscribe() {}, track() { return Promise.resolve(); }, untrack() { return Promise.resolve(); },
    presenceState() { return name === 'p2plobby' ? Object.fromEntries(window.__rooms.map((r, i) => ['k' + i, [r]])) : {}; },
    send(m) { const p = m.payload || {}, code = name.slice(4), game = window.__hosts[code]; if (p.t === 'who' && game) setTimeout(() => cb.forEach(([t, c]) => t === 'broadcast' && c({ payload: { t: 'here', from: 'hosttag00001', to: p.from, d: { code, game, host: 'hosttag00001', name: 'Комната', vis: 'code', n: 1, max: 8, ages: 'all', at: 1 } } })), 20); return Promise.resolve(); } }; return ch; }; }`;

(async () => {
  const port = await freePort(), base = 'http://127.0.0.1:' + port;
  const py = spawn(process.env.PYTHON || 'python', [path.join(SITE, 'scripts/serve.py'), String(port)], { cwd: SITE, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(base + '/')).ok) break; } catch (e) {} await sleep(150); }
  fs.mkdirSync(TMP, { recursive: true });
  const dbg = await freePort(), profile = fs.mkdtempSync(path.join(TMP, 'chr-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + dbg, '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', 'about:blank'], { stdio: 'ignore', env: { ...process.env, TMP, TEMP: TMP } });
  let ws = null;
  try {
    let page = null;
    for (let i = 0; i < 80 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) {} if (!page) await sleep(250); }
    if (!page) throw new Error('Chrome не запустился');
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0, board = false; const cb = new Map();
    const send = (method, params = {}) => new Promise((a, b) => { const i = ++id; cb.set(i, [a, b]); ws.send(JSON.stringify({ id: i, method, params })); });
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.id && cb.has(d.id)) { const [a, b] = cb.get(d.id); cb.delete(d.id); d.error ? b(new Error(d.error.message)) : a(d.result); return; }
      if (d.method !== 'Fetch.requestPaused') return;
      const { requestId, request } = d.params, js = (t) => send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/javascript; charset=utf-8' }], body: Buffer.from(t).toString('base64') }).catch(() => {});
      if (/js\/core\/config\.js/.test(request.url)) { const t = fs.readFileSync(path.join(SITE, 'js/core/config.js'), 'utf8'); js(board ? t.replace('const ENGINE_BOARD = false', 'const ENGINE_BOARD = true') : t); }
      else if (/engine-host\.js/.test(request.url)) send('Fetch.failRequest', { requestId, errorReason: 'Aborted' }).catch(() => {});
      else js('export default async () => {}; export const blocks_check = () => \'{"ok":true,"laws":1,"zones":1,"pickups":1}\'; export const last_panic = () => "";');   // программа движка — для проверки файла арены
    };
    const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const until = async (e, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(e)) return true; } catch (x) {} await sleep(100); } return false; };
    const shot = async name => { if (!process.env.SHOTS) return; fs.mkdirSync(process.env.SHOTS, { recursive: true }); fs.writeFileSync(path.join(process.env.SHOTS, name + '.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
    const load = async p => { await send('Page.navigate', { url: base + p }); return until(`document.readyState === 'complete' && !!window.D37Hub && !!window.D37Join && !!window.D37Mode`, 30000); };
    const go = p => ev(`(D37Route.go(${JSON.stringify(p)}), true)`), at = p => until(`location.pathname === ${JSON.stringify(p)}`, 6000), where = () => ev('location.pathname + " " + D37Hub._st.active');
    const click = s => ev(`(document.querySelector(${JSON.stringify(s)}).click(), true)`);
    // обе кнопки общего меню перед игрой (js/features/entry.js): «с людьми» первой и «один»
    const both = `(() => { const b = document.querySelector('.ent-acts'); return !!b && !D37Hub._st.active && /Играть с людьми/.test(b.querySelector('.ent-mp')?.textContent || '') && !b.querySelector('.ent-mp').disabled && !!b.querySelector('a[href*="/v-"]'); })()`;
    await send('Page.enable'); await send('Runtime.enable'); await send('Page.setDownloadBehavior', { behavior: 'deny' });
    await send('Fetch.enable', { patterns: [{ urlPattern: '*/js/core/config.js*' }, { urlPattern: '*/engine-host.js*' }, { urlPattern: '*/d37-builds/*.js*' }, { urlPattern: '*/d37/*.js*' }] });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { ${RT} } catch (e) {}` });
    const GAMES = [['kolesoboy', 'e-kolesoboy'], ['klet2', 'e-klet'], ['hole2', 'e-hole2'], ['worms', 'e-worms']];

    for (const [name, w, h, mobile] of [['телефон', 390, 844, true], ['ПК', 1366, 800, false]]) {
      console.log('— ' + name);
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
      for (const [g, pg] of GAMES) {
        ok(await load('/hub/play/' + g) && await at('/hub/mode/' + pg) && await until(both), g + ': прямая ссылка → страница с выбором', await where());
        ok(await ev(`(() => { const r = document.querySelector('.ent-mp').getBoundingClientRect(); return r.width > 0 && r.top < innerHeight * 1.2; })()`), g + ': «Играть с людьми» видно почти сразу');
      }
      await shot(name + '-worms');
      await ev(`(localStorage.setItem('d37_played', JSON.stringify(Object.fromEntries(${JSON.stringify(GAMES)}.map(g => [g[1], { t: Date.now(), m: 5 }])))), true)`);   // «Недавние» — во что играл
      await go('/hub'); await until(`!!document.querySelector('[data-row="continue"] [data-game="e-klet"] .hv-go')`);
      for (const [g, pg] of GAMES) {
        ok(await ev(`document.querySelector('[data-row="continue"] [data-game="${pg}"] .hv-cont-main').getAttribute('href') === '/hub/mode/${pg}'`), g + ': карточка меню → страница');
        await click(`[data-row="continue"] [data-game="${pg}"] .hv-go`);
        ok(await at('/hub/mode/' + pg) && await until(both), g + ': «Продолжить» ▶ → страница с выбором', await where());
        await ev('(history.back(), true)'); await until(`location.pathname === '/hub' && !!document.querySelector('[data-row="continue"] .hv-go')`);
      }
      // «Быстрая игра» в меню: никого — лист «кто может войти» со словами про незнакомых, потом своя комната; есть люди — к ним
      const code = `location.pathname.split('/').pop()`;
      const quick = `!!document.querySelector('.jn-slim .jn-quick') && !document.querySelector('.jn-slim .jn-quick').disabled && !/Ищем/.test(document.querySelector('.jn-slim .jn-list').textContent)`;
      await until(quick); await click('.jn-slim .jn-quick');
      const hint = re => until(`${re}.test(document.querySelector('.hub-sheet .jn-vis-hint')?.textContent || '')`);
      ok(await hint('/незнакомый/') && await ev(`location.pathname === '/hub'`), 'быстрая игра, никого нет: сначала сказано, что войти сможет любой');
      await shot(name + '-open-room');
      await click('.hub-sheet [data-v="code"]'); ok(await hint('/код или ссылку/'), '… выбор «по коду» меняет слова');
      await click('.hub-sheet [data-v="open"]'); await click('.hub-sheet .jn-mk');
      ok(await until(`/^\\/hub\\/play\\/klet2\\/[A-Z2-9]{6}$/.test(location.pathname)`) && await ev(`(() => { const p = JSON.parse(sessionStorage.getItem('d37join_host')); return p.vis === 'open' && p.code === ${code}; })()`), '… создал: своя открытая комната', await where());
      // каталог подписывается на список сразу, поэтому комната должна быть в нём ещё до загрузки
      await ev(`(sessionStorage.removeItem('d37join_host'), sessionStorage.setItem('rooms', JSON.stringify([{ code: 'HQRSTU', game: 'hole2', host: 'hosttag00002', name: 'Люди', vis: 'open', n: 3, max: 8, ages: 'all', at: 5 }])), true)`);
      await load('/hub'); await ev(`(window.__hosts = { WKMNPQ: 'worms' }, true)`);
      await until(`document.querySelector('.jn-slim .jn-all')?.textContent.includes('1')`, 14000);
      await click('.jn-slim .jn-quick'); ok(await at('/hub/play/hole2/HQRSTU'), 'быстрая игра: есть люди — к ним', await where());
      // код без игры
      const type = c => ev(`(() => { const i = document.querySelector('.jn-slim .jn-codei'); i.value = '${c}'; i.dispatchEvent(new Event('input')); document.querySelector('.jn-slim .jn-codef').requestSubmit(); return true; })()`);
      await go('/hub'); await until(quick); await type('WKMNPQ');
      ok(await at('/hub/play/worms/WKMNPQ'), 'код друга в меню → его игра (комната по приглашению)', await where());
      await go('/hub'); await until(quick); await type('ZZZZ22');
      ok(await until(`/не отвечает/.test(document.querySelector('.hub-toast:last-of-type')?.textContent || '')`, 14000) && await ev(`location.pathname === '/hub'`), 'код, которого нет: сказано, в игру не бросает', await where());
      // по приглашению: «Играть с людьми» спрашивает, кого пускать
      await go('/hub/mode/e-kolesoboy'); await until(both); await click('.ent-mp');
      ok(await at('/hub/mode/e-kolesoboy/new') && await until(`document.querySelectorAll('.ent-seg button').length >= 1 && !document.querySelector('.ent-seg [data-v="open"]')`), 'Колесобой: «Играть с людьми» → своя комната, кого пускать', await where());
      await shot(name + '-kolesoboy');
      // выбор уже сделан — сразу в игру
      await go('/hub/mode/e-klet'); await until(`document.querySelector('.ent-acts a[href*="/v-"]')?.getAttribute('href') === '/hub/play/klet2/v-practice'`); await click('.ent-acts a[href*="/v-"]');
      ok(await at('/hub/play/klet2/v-practice') && await until('D37Hub._st.active'), 'Клеточки: «Один, с ботами» открывает игру', await where());
      await go('/hub/mode/e-kolesoboy'); await until(both); await click('.ent-acts a[href*="/v-"]');
      ok(await at('/hub/play/kolesoboy/v-solo') && await until(`D37Hub._st.active && D37Hub._st.opt === 'kolesoboy'`), 'Колесобой: «Один, с ботами» открывает игру', await where());
      ok(await load('/hub/play/hole2/KMNPQR') && await until(`D37Hub._st.active && D37Hub._st.sub === 'KMNPQR'`), 'ссылка-приглашение → сразу в комнату', await where());
      // перезагрузка посреди игры — та же игра; «Назад» не ходит по кругу
      ok(await load('/hub/play/hole2/KMNPQR') && await until(`D37Hub._st.active && D37Hub._st.sub === 'KMNPQR'`), 'перезагрузка в комнате: та же комната', await where());
      ok(await load('/hub/play/kolesoboy/v-solo') && await until(`D37Hub._st.active && D37Hub._st.opt === 'kolesoboy'`), 'перезагрузка в игре с ботами: та же игра', await where());
      await load('/hub'); await go('/hub/play/hole2'); await at('/hub/mode/e-hole2'); await until(both); await go('/hub/play/hole2/KMNPQR'); await until('D37Hub._st.active');
      await ev('(history.back(), true)'); ok(await at('/hub/mode/e-hole2') && await until(both), '«Назад» из комнаты → страница игры, игра закрыта', await where());
      await ev('(history.back(), true)'); ok(await at('/hub') && (await sleep(700), await ev(`location.pathname === '/hub'`)), '«Назад» ещё раз → меню, без круга', await where());
      ok(await load('/hub/play/hole2/KMN') && await at('/hub/mode/e-hole2'), 'обрезанная ссылка → страница с выбором', await where());
      ok(await load('/hub/play/umode') && await at('/hub/lobby/umode') && await until(`!!document.querySelector('.jn-full .jn-quick') && document.querySelector('.jn-solo').getBoundingClientRect().width > 0`), 'Арена игрока: прямая ссылка → серверы и «Один, с ботами»', await where());
      // страница арены
      await ev(`(window.sbClient0 = 1, sbClient = { from() { const q = { select: () => q, eq: () => q, in: () => q, order: () => q, limit: () => q, maybeSingle: async () => ({ data: { id: 'abcd1234', title: 'Проба', icon: 'x', descr: '', kind: 'arena', data: {}, status: 'public', plays: 0, likes: 0, author: 'a', age_rating: 6, unchecked: true } }), then: r => r({ data: [] }) }; return q; }, rpc: async () => ({ data: null }), channel() { const c = { on: () => c, subscribe: () => c, track: async () => {}, untrack: async () => {}, presenceState: () => ({}), send: async () => {} }; return c; }, removeChannel() {}, auth: { getSession: async () => ({ data: {} }), onAuthStateChange() {} } }, true)`);
      await go('#/games/studio/arena/play/abcd1234');
      ok(await until(`!!document.querySelector('.sa-pp-mp') && document.querySelector('.sa-pp-mp').nextElementSibling.classList.contains('sa-pp-go')`, 20000), 'Арена игрока: на обложке «Играть с людьми» и «Играть одному»', await ev(`document.querySelector('.sa-pp')?.innerText.slice(0, 300) || ''`));
      await shot(name + '-arena');
      if (await ev(`!!document.querySelector('.sa-pp-mp')`)) { await click('.sa-pp-mp'); ok(await until(`(() => { const r = document.querySelector('.sa-rooms .jn').getBoundingClientRect(); return r.height > 0 && r.top < innerHeight && r.bottom > 0; })()`), 'Арена игрока: кнопка показывает комнаты'); }
      // нет связи с сервером комнат
      await ev(`(sessionStorage.setItem('off', '1'), true)`);
      await load('/hub/play/klet2'); await at('/hub/mode/e-klet');
      ok(await until(`document.querySelector('.ent-mp')?.disabled && /не загрузился/.test(document.querySelector('.ent-row')?.textContent || '') && !!document.querySelector('.ent-acts a[href*="/v-"]')`), 'нет связи: сказано, «Один, с ботами» на месте', await where());
      await load('/hub/lobby/klet2');
      ok(await until(`/Нет связи/.test(document.querySelector('.jn-full .jn-list')?.textContent || '')`) && await ev(`document.querySelector('.jn-solo').getBoundingClientRect().width > 0`), 'нет связи, список серверов: сказано и можно одному');
      await shot(name + '-off');
      await ev(`(sessionStorage.clear(), true)`);
      ok(await ev('document.documentElement.scrollWidth <= innerWidth + 1'), 'страница не шире экрана');
    }
    console.log('— «Крестики-нолики» с ENGINE_BOARD = true');
    board = true; await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); await send('Network.setBypassServiceWorker', { bypass: true });
    ok(await load('/hub/play/board') && await at('/hub/mode/e-board') && await until(both), 'прямая ссылка → страница с выбором', await where());
    await go('/hub'); ok(await until(`D37Hub2.item('e-board')?.href === '/hub/mode/e-board'`), 'карточка меню → страница');
  } finally {
    try { ws && ws.close(); } catch (e) {} try { proc.kill(); } catch (e) {} try { py.kill(); } catch (e) {}
    await sleep(500); try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  }
  console.log(`people-first-e2e: ${n - fails} из ${n}`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
