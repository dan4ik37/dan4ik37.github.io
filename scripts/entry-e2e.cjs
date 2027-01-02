// 🚪 Общее меню перед игрой (js/features/entry.js): страница игры, своя комната, ожидание. Настоящий Chrome (headless, без npm, загрузки
// запрещены), ПК 1440×810 и телефон 390×844. Наружу страница не ходит, комнаты, друзья и группа — подставные, движок не грузится.
//   node scripts/entry-e2e.cjs            (SHOTS=<папка> — картинки)
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), { spawn } = require('child_process');
const SITE = path.resolve(process.env.SITE_DIR || path.join(__dirname, '..'));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TMP = process.env.D37_TMP || (fs.existsSync('M:/d37/claude-tmp') ? 'M:/d37/claude-tmp/entry' : os.tmpdir());
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, n = 0;
const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++; };
const freePort = () => new Promise(res => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
// подставной Realtime: window.__rooms — комнаты в списке, window.__hosts — { код: игра } хозяев, которые отвечают только в своём канале
const RT = `localStorage.setItem('d37_age_ask', String(Date.now() + 864e6)); localStorage.setItem('d37_app', '{"x":1,"v":1}'); localStorage.setItem('d37_ds_tip', '1');
  if (!sessionStorage.getItem('off')) { window.__rooms = []; window.__hosts = {}; window.__d37P2PChannel = name => { const cb = [], ch = {
    on(t, f, c) { cb.push([t, c]); if (t === 'presence' && name === 'p2plobby') (window.__syncs = window.__syncs || []).push(c); return ch; }, subscribe(f) { setTimeout(() => { f && f('SUBSCRIBED'); cb.forEach(([t, c]) => t === 'presence' && c()); }, 20); return ch; }, unsubscribe() {}, track() { return Promise.resolve(); }, untrack() { return Promise.resolve(); },
    presenceState() { return name === 'p2plobby' ? Object.fromEntries(window.__rooms.map((r, i) => ['k' + i, [r]])) : {}; },
    send(m) { const p = m.payload || {}, code = name.slice(4), game = window.__hosts[code]; if (p.t === 'who' && game) setTimeout(() => cb.forEach(([t, c]) => t === 'broadcast' && c({ payload: { t: 'here', from: 'hosttag00001', to: p.from, d: { code, game, host: 'hosttag00001', name: 'Комната', vis: 'code', n: 1, max: 8, ages: 'all', at: 1 } } })), 20); return Promise.resolve(); } }; return ch; }; }
  window.__mates = []; window.__d37PartyChannel = (id, key) => { let sync = null, hear = null, mine = null; const ch = window.__party = { id, on(t, f, c) { if (t === 'presence') sync = c; else hear = c; return ch; }, send(m) { (window.__said = window.__said || []).push(m.payload); return Promise.resolve(); }, hear(p) { hear && hear({ payload: p }); }, subscribe(f) { setTimeout(() => f('SUBSCRIBED'), 20); return ch; }, unsubscribe() {},
    track(m) { mine = m; setTimeout(sync, 10); return Promise.resolve(); }, untrack() { return Promise.resolve(); }, sync() { sync(); }, presenceState() { const o = {}; if (mine) o[key] = [mine]; window.__mates.forEach((m, i) => { o['m' + i] = [m]; }); return o; } }; return ch; };`;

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
    const left = []; let id = 0, board = false, stub = null;   // stub — настройка планеты: движок, который умеет её с такими этапами
     const cb = new Map();
    const send = (method, params = {}) => new Promise((a, b) => { const i = ++id; cb.set(i, [a, b]); ws.send(JSON.stringify({ id: i, method, params })); });
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.id && cb.has(d.id)) { const [a, b] = cb.get(d.id); cb.delete(d.id); d.error ? b(new Error(d.error.message)) : a(d.result); return; }
      if (d.method === 'Page.frameRequestedNavigation') left.push(d.params.url);
      if (d.method !== 'Fetch.requestPaused') return;
      const { requestId, request } = d.params, js = (t) => send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/javascript; charset=utf-8' }], body: Buffer.from(t).toString('base64') }).catch(() => {});
      if (/js\/core\/config\.js/.test(request.url)) { const t = fs.readFileSync(path.join(SITE, 'js/core/config.js'), 'utf8'); js(board ? t.replace('const ENGINE_BOARD = false', 'const ENGINE_BOARD = true') : t); }
      else if (stub !== null && /build\.json/.test(request.url)) send('Fetch.continueRequest', { requestId }).catch(() => {});
      else if (stub !== null && /engine-host\.js/.test(request.url)) js(`export const PLANET_KINDS = ['any', 'ocean', 'temperate', 'cold', 'arid']${stub}; export async function start(o) { window.__start = { planet: o.planet || null, tribe: o.skipTribe, fresh: o.newWorld }; throw new Error('stub'); }`);
      else if (/engine-host\.js/.test(request.url)) send('Fetch.failRequest', { requestId, errorReason: 'Aborted' }).catch(() => {});
      else js('export default async () => {}; export const blocks_check = () => \'{"ok":true,"laws":1,"zones":1,"pickups":1}\'; export const last_panic = () => "";');   // программа движка — для проверки файла арены
    };
    const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const until = async (e, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(e)) return true; } catch (x) {} await sleep(100); } return false; };
    const shot = async name => { if (!process.env.SHOTS) return; fs.mkdirSync(process.env.SHOTS, { recursive: true }); fs.writeFileSync(path.join(process.env.SHOTS, name + '.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
    const load = async p => { await send('Page.navigate', { url: base + p }); return until(`document.readyState === 'complete' && !!window.D37Hub && !!window.D37Join && !!window.D37Mode && !!window.D37Phone && !!window.D37Entry`, 90000); };
    const go = p => ev(`(D37Route.go(${JSON.stringify(p)}), true)`), at = p => until(`location.pathname === ${JSON.stringify(p)}`, 6000), where = () => ev('location.pathname + " " + D37Hub._st.active');
    const click = s => ev(`(document.querySelector(${JSON.stringify(s)}).click(), true)`);
    // обе кнопки: «с людьми» первой и «один»
    const both = `(() => { const b = [...document.querySelectorAll('.md-acts')][0]; return !!b && !D37Hub._st.active && /Играть с людьми/.test(b.children[0].textContent) && !b.children[0].disabled && !!b.querySelector('a.md-solo'); })()`;
    await send('Page.enable'); await send('Runtime.enable'); await send('Page.setDownloadBehavior', { behavior: 'deny' });
    await send('Fetch.enable', { patterns: [{ urlPattern: '*/js/core/config.js*' }, { urlPattern: '*/engine-host.js*' }, { urlPattern: '*/d37-builds/*.js*' }, { urlPattern: '*/d37/*.js*' }] });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { ${RT} } catch (e) {}` });
    // вошёл, шесть друзей: двое играют в Колесобой, один в Клеточки, один просто на сайте
    const login = `(() => { currentUser = { id: '00000000-0000-4000-8000-000000000001' }; currentProfile = { id: currentUser.id, nick: 'Денчик' };
      const F = [['Тимур', 'd:kolesoboy.HKQMNP.f.5.8'], ['Алина', 'd:kolesoboy.HKQMNP.f.5.8'], ['Санжар', 'd:klet2.ABCDEF.o.4.16'], ['Мира', 'site'], ['Костя', ''], ['<b>Злой</b>', '']], id = i => '00000000-0000-4000-8000-00000000010' + i, p = D37Phone;
      window.__sent = []; p.me = () => currentUser.id; p.friends = async () => ({ list: F.map((x, i) => id(i)), incoming: [] }); p.prof = u => { const i = F.findIndex((x, i) => id(i) === u); return i < 0 ? null : { id: u, nick: F[i][0] }; };
      p.friendStatus = async ids => new Map(F.map((x, i) => [id(i), { online: true, a: p.actParse(x[1]) }]).filter((x, i) => F[i][1])); p.sendDm = async (u, t) => { __sent.push([u, t]); return true; }; if (window.D37Age) D37Age.contact = async () => null;
      window.dispatchEvent(new Event('d37:auth')); return true; })()`;
    const ROOMS = `(window.__rooms = [['HQRSTU', 'Вечерние клеточки', 9, 16], ['ABCDEF', 'Комната Санжара', 4, 16], ['WXYZ23', 'Полная', 8, 8]].map(([code, name, n, max], i) => ({ code, game: 'klet2', host: 'hosttag0000' + i, name, vis: 'open', n, max, ages: 'all', at: 5 })), (window.__syncs || []).forEach(f => f()), true)`;
    const txt = s => ev(`document.querySelector(${JSON.stringify(s)})?.innerText || ''`), has = (s, re, ms) => until(`${re}.test(document.querySelector(${JSON.stringify(s)})?.innerText || '')`, ms);
    const press = (s, re) => ev(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(s)})].find(x => ${re}.test(x.innerText)); if (!b) return false; b.click(); return true; })()`);
    const fits = name => ev('document.documentElement.scrollWidth <= innerWidth + 1').then(x => ok(x, name + ': страница не шире экрана'));

    for (let i = 0; i < 6 && !(await load('/hub/mode/e-klet') && await until(`!!document.querySelector('.ent')`, 8000)); i++) console.log('    занятый ПК: сайт ещё открывается');   // первый заход без кэша
    for (const [name, w, h, mobile] of [['ПК', 1440, 810, false], ['телефон', 390, 844, true]]) {
      console.log('— ' + name);
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
      // гость, комнат нет
      ok(await load('/hub/mode/e-klet') && await has('.ent-row', '/Открытых комнат сейчас нет/'), 'Клеточки: комнат нет, есть «Открыть свою»', await txt('.ent'));
      ok(await has('.ent-frs', '/Войди/') && await ev(`document.querySelectorAll('.ent-frs button').length === 1`), 'гость: друзья просят войти, одна кнопка');
      await shot(name + '-0-пусто'); await fits('страница игры');
      ok(await ev(`(() => { const r = document.querySelector('.ent-mp').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; })()`), '«Играть с людьми» видно сразу');
      await click('.ent-mp'); ok(await until(`location.pathname === '/hub/play/klet2/' + D37Join.commonCode('klet2')`, 20000), 'никого нет: сразу в общую комнату игры', await where());
      // вошёл, есть комнаты и друзья
      await load('/hub/mode/e-klet'); await ev(ROOMS); await ev(login);
      ok(await has('.ent-frs', '/Санжар[^]*Играет здесь, 4 из 16[^]*Войти/') && await ev('location.pathname === "/hub/mode/e-klet" && !!document.querySelector(".ent-game")'), 'вход в аккаунт не сбрасывает страницу, друг виден с «Войти»', await txt('.ent-frs'));
      ok(await ev(`!document.querySelector('.ent-frs b') && /<b>Злой/.test(document.querySelector('.ent-frs').innerText)`), 'чужой ник показан текстом');
      ok(await has('.ent-row', '/Здесь Санжар[^]*Вечерние клеточки[^]*Мест нет/', 30000), 'комнаты: где друг, та первая; полная без входа', await txt('.ent-row'));
      ok(await has('.ent-mp', '/2 комнаты, места есть/', 14000) && await has('.ent-live', '/21 играет сейчас/'), 'сколько комнат и людей', await txt('.ent-meta'));
      await sleep(900); await shot(name + '-1-клеточки');
      await click('.ent-mp'); ok(await until(`/^\\/hub\\/play\\/klet2\\/(HQRSTU|ABCDEF)$/.test(location.pathname)`), 'есть люди: сразу к ним', await where());
      // по приглашению: Колесобой
      await load('/hub/mode/e-kolesoboy'); await ev(login);
      ok(await has('.ent-frs', '/Тимур[^]*Войти[^]*Санжар/') && await has('.ent-row', '/Комната/'), 'Колесобой: друзья и их комната', await txt('.ent-row'));
      await sleep(900); await shot(name + '-2-колесобой'); await fits('Колесобой');
      ok(await ev(`document.querySelector('.ent-acts a[href$="/v-solo"]') !== null`), '«Один, с ботами» на месте');
      await click('.ent-mp'); ok(await at('/hub/mode/e-kolesoboy/new') && await ev(`!document.querySelector('.ent-seg [data-v="open"]') && document.querySelectorAll('.ent-seg button').length === 2`), 'своя комната: «Все» нет, только ссылка и друзья', await txt('.ent-form'));
      await ev(`(() => { const i = document.querySelector('.ent-inp'); i.value = 'Вечерний матч'; i.dispatchEvent(new Event('input')); return true; })()`); await click('.ent-seg [data-v="friends"]');
      await sleep(400); await shot(name + '-3-своя'); await fits('своя комната');
      await press('.ent-stick button', '/Собрать друзей/');
      ok(await until(`/^\\/hub\\/party\\/[a-z0-9]{8}\\/kolesoboy$/.test(location.pathname)`) && await has('.ent-wait h1', '/Вечерний матч/') && await has('.ent-slots', '/Денчик/'), 'ожидание: название и я хозяин', await where());
      await ev(`(window.__mates = [{ k: 'aaaa', nick: 'Тимур', lead: false, s: '', me: { ready: true, at: 5 } }, { k: 'bbbb', nick: 'Алина', lead: false, s: '' }], __party.sync(), true)`);
      ok(await has('.ent-slots', '/Тимур[^]*Алина/') && await has('.ent-foot', '/Готовы 1 из 2/'), 'пришедшие видны', await txt('.ent-slots'));
      ok(await press('.ent-fr:last-of-type button, .ent-fr button', '/Позвать/') && await has('.ent-inv', '/Позван/') && await ev(`__sent.length === 1 && __sent[0][1].includes(location.pathname)`), 'позвать: сообщение со ссылкой сюда');
      await sleep(300); await shot(name + '-4-ожидание'); await fits('ожидание');
      const wait = await ev('location.pathname');
      await press('.ent-foot button', '/Начать/');
      ok(await until(`/^\\/hub\\/play\\/kolesoboy\\/[A-Z2-9]{6}$/.test(location.pathname)`) && await ev(`(() => { const p = JSON.parse(sessionStorage.getItem('d37join_host')); return p.vis === 'friends' && p.name === 'Вечерний матч' && p.max === 8; })()`), '«Начать»: комната с моими настройками', await where());
      // панель «Комната»: Esc в сетевой игре — она, а не пауза движка (движок здесь подставной)
      await ev('(sessionStorage.clear(), true)'); await load('/hub/mode/e-kolesoboy'); await ev(login);
      await ev(`(() => { const g = document.createElement('div'); g.className = 'hub-play fake'; g.style.cssText = 'position:fixed;inset:0;z-index:9000;background:url(/img/hub/more/kolesoboy-2.webp) center/cover'; document.body.append(g);
        const s = D37Join.state; window.__gp = false; s.gameBox = g; s.online = true; s.h = { perf: () => ({ gamePaused: __gp }), pauseMenu(v) { __gp = v; }, lobby: { state: () => null } };
        s.cur = { game: 'kolesoboy', session: 'HKQMNP', vis: 'code', n: 3, max: 8, joinable: true }; s.last = { me: 1, host: 1, members: [1, 2, 3], names: ['Тимур', '<i>Арсен</i>'] }; D37Join.setVis = v => { window.__vis = v; s.cur.vis = v; };
        __gp = true; window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; })()`);
      ok(await has('.ent-side', '/Денчик[^]*хозяин комнаты[^]*Тимур[^]*<i>Арсен/') && await ev('__gp === false'), 'в игре: Esc открывает «Комнату», пауза движка снята', await txt('.ent-side'));
      ok(await has('.ent-side .ent-frs', '/Тимур[^]*Здесь[^]*Мира[^]*Позвать/'), 'в игре: кто уже здесь, кого позвать', await txt('.ent-side .ent-frs'));
      await click('.ent-side [data-v="friends"]'); ok(await ev(`window.__vis === 'friends'`), 'в игре: хозяин меняет, кто может войти'); await shot(name + '-8-в-игре');
      await ev(`(document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), true)`); ok(await until(`!document.querySelector('.ent-side')`), 'в игре: Esc закрывает панель');
      await ev(`(document.querySelector('.fake').remove(), D37Join.state.online = false, true)`);
      // друг пришёл по ссылке
      await ev('(sessionStorage.clear(), true)'); await load(wait);
      ok(await has('.ent-slots', '/Гость/') && await ev(`!/Начать/.test(document.querySelector('.ent-foot').innerText.replace('«Начать»', ''))`), 'друг по ссылке: в ожидании, без «Начать»', await txt('.ent-foot'));
      await ev(`(window.__mates = [{ k: 'lead', nick: 'Денчик', lead: true, s: '' }], __party.sync(), true)`);
      ok(await has('.ent-wait h1', '/Комната Денчик/') && await has('.ent-foot', '/откроется сама/'), 'видно, чью игру ждём', await txt('.ent-foot')); await shot(name + '-5-гость');
      await press('.ent-foot button', '/Я готов/'); ok(await has('.ent-slots', '/Готов/') && await until(`(window.__said || []).some(x => x.t === 'me' && x.me.ready)`) && await has('.ent-foot', '/Не готов/'), 'гость: «Я готов» видно ему и уходит друзьям', await txt('.ent-foot'));
      await ev(`(window.__mates = [{ k: 'lead', nick: 'Денчик', lead: true, s: 'kolesoboy.HKQMNP' }], __party.sync(), true)`);
      ok(await at('/hub/play/kolesoboy/HKQMNP'), 'хозяин начал: друг попал в ту же комнату', await where());
      // другие режимы получают то же сами
      await ev('(sessionStorage.clear(), true)');
      for (const [pg, re] of [['e-hole2', '/Играть с людьми/'], ['e-worms', '/Играть с людьми/'], ['e-pzh', '/Один, с ботами/']]) { ok(await load('/hub/mode/' + pg) && await has('.ent-acts', re), pg + ': та же страница', await txt('.ent')); await fits(pg); }
      await shot(name + '-6-пж');
      // свои миры: сохранения нет — «Новая планета», и сначала экран выбора, а не запуск
      const tw = Date.now(); await load('/hub/mode/e-play'); ok(await has('.ent-l h1', '/./'), 'свой мир: страница не пустая, пока ищутся сохранения', await txt('.ent')); await until(`!!document.querySelector('.ent-acts')`, 60000); console.log('    сохранения прочитаны за ' + (Date.now() - tw) + ' мс');
      ok(await has('.ent-acts', '/Новая планета/') && !await has('.ent-r', '/Большая|Случайная/', 300), 'свой мир: начать новую можно только с выбором планеты', await txt('.ent'));
      await sleep(900); await shot(name + '-9-миры'); await fits('свой мир'); await click('.ent-acts .ent-pri');
      ok(await at('/hub/mode/e-play/new') && await press('.ent-seg button', '/племени/') && await has('.ent-form', '/сразу люди/'), 'новая планета: выбор, с чего начать'); await click('.ent-stick button');
      ok(await at('/hub/play/tribe'), 'новая планета: запуск только по «Создать мир»', await where());
      // одна настройка планеты у клетки и у племени; сборка, которая не умеет начать племя на выбранной, выбора не показывает
      for (const [can, says] of [[", PLANET_FROM = ['new', 'tribe']", true], ['', false]]) {
        stub = can; await load('/hub/mode/e-play/new'); ok(await has('.ent-planet', '/Холодная/'), 'клетка: планету можно выбрать');
        await press('.ent-seg button', '/племени/'); ok(await until(`document.querySelector('.ent-planet').hidden === ${!says}`, 3000), says ? 'племя: та же настройка планеты' : 'прежняя сборка: у племени выбора нет');
        if (says) { await press('.ent-planet button', '/Холодная/'); await sleep(1500); await shot(name + '-10-племя-планета'); await fits('племя с планетой'); }
        await click('.ent-stick button'); ok(await until('!!window.__start', 15000) && await ev(`(s => s.tribe && !s.fresh && ${says ? "s.planet.kind === 'cold' && s.planet.seed > 0" : '!s.planet'})(window.__start)`), says ? 'племя: движку ушла выбранная планета' : 'прежняя сборка: племя как раньше', await ev('JSON.stringify(window.__start || null)'));
      }
      stub = null;
      await ev(`(sessionStorage.setItem('off', '1'), true)`); await load('/hub/mode/e-klet');
      ok(await has('.ent-row', '/не загрузился/', 15000) && await ev(`document.querySelector('.ent-mp').disabled && document.querySelectorAll('.ent-row button').length === 1`), 'нет связи: сказано, одна кнопка', await txt('.ent-row'));
      await shot(name + '-7-нет-связи'); await ev('(sessionStorage.clear(), true)');
      if (!mobile) continue;
      // из лаунчера: «С людьми» нажали там — страницы игры нет, экран ложится на время игры, после выхода — назад в лаунчер
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      const turns = (await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__turn = []; ScreenOrientation.prototype.lock = async k => { __turn.push(k); }; ScreenOrientation.prototype.unlock = () => { __turn.push('free'); };` })).identifier;
      await load('/hub/play/newyear?go=own'); ok(await at('/hub/mode/e-newyear/new') && await ev('__turn.length === 0'), 'лаунчер, своя комната: сразу её страница, экран не повёрнут', await where());
      await load('/hub/play/newyear'); ok(await at('/hub/mode/e-newyear') && await has('.ent-acts', '/Играть с людьми/') && await ev('__turn.length === 0'), 'без выбора: страница игры, экран не повёрнут', await where());
      await send('Emulation.setDeviceMetricsOverride', { width: h, height: w, deviceScaleFactor: 1, mobile }); await sleep(600); await shot(name + '-11-набок');
      ok(await ev(`(b => b.bottom >= document.querySelector('.ent').getBoundingClientRect().bottom - 1)(document.querySelector('.ent-bg').getBoundingClientRect())`), 'телефон набок: картинка под всем текстом');
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
      await load('/hub/play/newyear?go=people&from=launcher'); ok(await until(`/^\\/hub\\/play\\/newyear\\/./.test(location.pathname) && __turn[0] === 'landscape'`, 15000), 'лаунчер, с людьми: сразу в общий двор, экран лёг', [await where(), await ev('__turn')]);
      left.length = 0; await go('/hub'); ok(await until(`__turn.includes('free')`, 8000) && (await sleep(1500), left.some(u => u.startsWith('intent://back'))), 'вышел из игры: экран отпущен, дорога назад в лаунчер', left);
      await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: turns });
    }
  } finally {
    try { ws && ws.close(); } catch (e) {} try { proc.kill(); } catch (e) {} try { py.kill(); } catch (e) {}
    await sleep(500); try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  }
  console.log(`entry-e2e: ${n - fails} из ${n}`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
