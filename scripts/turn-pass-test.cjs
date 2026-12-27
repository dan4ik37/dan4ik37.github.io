// turn-pass-test.cjs — 27.12: /api/turn раздаёт страницам разные пропуска к посреднику (api/_lib/routes/ds2.js). Посредник здесь ненастоящий, сеть не нужна.
// Запуск из корня сайта: node scripts/turn-pass-test.cjs
const path = require('path'), { pathToFileURL } = require('url');
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : '  ' + JSON.stringify(x))); };
(async () => {
  let made = 0, left = 10, now = 1.8e12; Date.now = () => now;
  globalThis.fetch = async () => left-- > 0
    ? new Response(JSON.stringify({ iceServers: [{ urls: ['stun:t:1'] }, { urls: ['turn:t:1?transport=udp'], username: 'pass' + ++made, credential: 'c' + made }], ttl: 3600, TURN_SECRET: 'never' }), { status: 200 })
    : new Response('{}', { status: 429 });
  const { rtTurn } = await import(pathToFileURL(path.join(__dirname, '..', 'api/_lib/routes/ds2.js')).href);
  const ask = async ip => { const o = { code: 0 }; await rtTurn({ headers: { 'x-real-ip': ip } }, { setHeader() {}, status(c) { o.code = c; return this; }, json(b) { o.body = b; } }); return o; };
  const name = o => o.body.iceServers[1].username, l = [];
  for (let i = 0; i < 24; i++) { l.push(await ask('ip' + i)); now += 100; }
  const of = {}; l.forEach(o => { of[name(o)] = (of[name(o)] || 0) + 1; });
  ok(l.every(o => o.code === 200) && name(l[0]) !== name(l[1]) && Object.keys(of).length === 8 && Object.values(of).every(n => n === 3), '24 страницы: восемь разных пропусков, поровну', of);
  ok(l.every(o => Object.keys(o.body).sort().join() === 'iceServers,ttl') && !/never|SECRET/i.test(JSON.stringify(l)), 'в ответе только пропуск и его срок', l[0].body);
  now += 46 * 60e3; const a = await ask('b'), b = await ask('b'); left = 0; const c = await ask('b'), d = await ask('b');
  ok(name(a) === 'pass9' && name(b) === 'pass10' && c.code === 200 && d.code === 200 && a.body.ttl === 3600, 'старые кончились: новые; посредник нового не дал: раздаём те, что есть', [a, b, c, d]);
  now += 46 * 60e3; ok((await ask('c')).code === 503, 'пропусков нет совсем: так и сказано');
  let k = 0; for (let i = 0; i < 21; i++) k = (await ask('many')).code; ok(k === 429, 'с одного адреса больше 20 раз в минуту нельзя', k);
  console.log(bad ? 'turn-pass-test: ошибок ' + bad : 'turn-pass-test: всё хорошо'); process.exit(bad ? 1 : 0);
})();
