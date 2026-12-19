// sw-game-test.cjs — ORACLE шаг 1: sw.js берёт wasm движка с game.dan4ik37.com только при той же сборке, иначе — с этого сайта.
// node, без браузера: sw.js в vm с поддельными self / fetch / Response. Запуск из корня сайта: node scripts/sw-game-test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = process.argv[2] || path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (c) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } };
const ORIGIN = 'https://www.dan4ik37.com', GAME = 'https://game.dan4ik37.com';

function load(net) {
  const calls = [];
  const self = { location: { origin: ORIGIN }, addEventListener() {}, registration: {}, clients: {}, skipWaiting() {}, __d37GameWait: 150 };
  const fetch = (u, init = {}) => { const url = typeof u === 'string' ? (u.startsWith('/') ? ORIGIN + u : u) : u.url; calls.push(url); return net(url, init); };
  const ctx = { self, fetch, Response, Request, URL, Headers, setTimeout, clearTimeout, Promise, caches: { open: async () => ({}) }, console };
  vm.createContext(ctx);
  // 19.12 (R-LATE-1219-12): the route is switched off on the site (GAME_HOST = ''); its logic is still tested with the host put back
  vm.runInContext(fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8').replace("const GAME_HOST = '';", `const GAME_HOST = '${GAME}';`), ctx);
  return { sw: self.__d37sw, calls };
}
const txt = (t) => Promise.resolve(new Response(t, { status: 200 }));
const ev = (p) => ({ request: new Request(ORIGIN + p) });

(async () => {
  // маршруты
  const { sw } = load(() => txt('x'));
  ok(sw.GAME_HOST === GAME, 'GAME_HOST = game.dan4ik37.com (in the test)');
  ok(/^const GAME_HOST = '';/m.test(fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8')), 'on the site the route is off (19.12, R-LATE-1219-12)');
  ok(sw.route(new Request(ORIGIN + '/d37/d37_web_bg.wasm')) === 'game', '/d37/ wasm → game');
  ok(sw.route(new Request(ORIGIN + '/d37-preview/d37_web_bg.wasm')) === 'game', '/d37-preview/ wasm → game');
  ok(sw.route(new Request(ORIGIN + '/d37/engine-host.js')) === 'pass', 'остальное в /d37/ — мимо, как раньше');
  ok(sw.route(new Request(ORIGIN + '/d37/d37_web_bg.wasm', { method: 'HEAD' })) === 'pass', 'не GET — мимо');
  ok(sw.route(new Request(ORIGIN + '/d37/d37_web_bg.wasm', { headers: { range: 'bytes=0-9' } })) === 'pass', 'Range — мимо');

  const cases = [
    ['та же сборка → с сервера', (u) => u.endsWith('build-id.txt') ? txt('4e7131d256\n') : u.startsWith(GAME) ? txt('REMOTE') : txt('LOCAL'), 'REMOTE'],
    ['другая сборка на сервере → здесь', (u) => u === GAME + '/d37/build-id.txt' ? txt('0000000000') : u.endsWith('build-id.txt') ? txt('4e7131d256') : u.startsWith(GAME) ? txt('REMOTE') : txt('LOCAL'), 'LOCAL'],
    ['сервер не отвечает (ошибка сети) → здесь', (u) => u.startsWith(GAME) ? Promise.reject(new TypeError('Failed to fetch')) : u.endsWith('build-id.txt') ? txt('4e7131d256') : txt('LOCAL'), 'LOCAL'],
    ['сервер молчит → здесь после ожидания', (u) => u.startsWith(GAME) ? new Promise(() => {}) : u.endsWith('build-id.txt') ? txt('4e7131d256') : txt('LOCAL'), 'LOCAL'],
    ['сервер: 404 на wasm → здесь', (u) => u.endsWith('build-id.txt') ? txt('4e7131d256') : u.startsWith(GAME) ? Promise.resolve(new Response('no', { status: 404 })) : txt('LOCAL'), 'LOCAL'],
    ['здесь нет build-id.txt → здесь', (u) => u === ORIGIN + '/d37/build-id.txt' ? Promise.resolve(new Response('', { status: 404 })) : u.endsWith('build-id.txt') ? txt('4e7131d256') : u.startsWith(GAME) ? txt('REMOTE') : txt('LOCAL'), 'LOCAL'],
  ];
  for (const [name, net, want] of cases) {
    const { sw, calls } = load(net);
    const t0 = Date.now();
    const r = await sw.game(ev('/d37/d37_web_bg.wasm'));
    const body = await r.text();
    ok(body === want, name, { body, calls });
    if (want === 'REMOTE') ok(r.headers.get('content-type') === 'application/wasm', name + ': тип application/wasm');
    ok(Date.now() - t0 < 2000, name + ': быстро', Date.now() - t0);
  }
  console.log(`sw-game-test: ${pass} ok, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})();
