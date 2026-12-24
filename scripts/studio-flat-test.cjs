// 2D-игры на нашем движке (js/games/studio-flat.js, STUDIO_FLAT) в node, без браузера:
//  1) программа HUB_FLAT на месте и небольшая; 2) карточки главной — ровно заготовки движка, картинки есть; 3) каждая заготовка
//  открывается, файл переживает «сохранить → открыть», упаковка в ссылку и обратно, влезает в 64 КБ сервера; 4) чужое: испорченная,
//  раздутая или не та ссылка и файл с разметкой в тексте не ломают страницу; 5) действия помощника-ИИ: всё или ничего, понятная ошибка;
//  6) все русские строки движка и страницы есть в словарях всех языков (js/i18n/<код>.js).
// Запуск из корня сайта: node scripts/studio-flat-test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const SITE = path.join(__dirname, '..'), src = f => fs.readFileSync(path.join(SITE, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (c) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra).slice(0, 500)); } };
(async () => {
  const conf = src('js/core/config.js'), dir = /const HUB_FLAT = STUDIO_FLAT \? '(\/d37-builds\/flat-[0-9a-f]+\/)'/.exec(conf)?.[1];
  ok(dir && fs.existsSync(path.join(SITE, dir, 'flat.wasm')) && fs.existsSync(path.join(SITE, dir, 'flat.js')), 'программа HUB_FLAT на месте', dir);
  const wasm = fs.readFileSync(path.join(SITE, dir, 'flat.wasm')), gz = zlib.gzipSync(wasm, { level: 9 }).length + zlib.gzipSync(src(dir + 'flat.js'), { level: 9 }).length;
  ok(gz < 360e3, 'программа с её страницей — не больше 360 КБ сжатыми (из них 120 — комната движка: играть вместе)', gz);
  // ── программа ──
  const W = (await WebAssembly.instantiate(wasm, {})).instance.exports, enc = new TextEncoder(), dec = new TextDecoder();
  const call = ask => { const b = enc.encode(JSON.stringify(ask)), p = W.fl_alloc(b.length); new Uint8Array(W.memory.buffer, p, b.length).set(b); const n = W.fl_call(p, b.length); return JSON.parse(dec.decode(new Uint8Array(W.memory.buffer, W.fl_ptr(3), n))); };
  const K = call({ do: 'kit' }); ok(K.ok && K.shelf.length >= 5 && K.kit.kinds.length >= 12, 'программа отвечает списком (kit)');
  // ── страница ──
  const box = { window: null, document: { head: { appendChild(){} }, getElementById: () => ({}) }, localStorage: { getItem: () => null, setItem(){} }, location: { hash: '', origin: 'https://www.dan4ik37.com' }, HUB_FLAT: dir, STUDIO_FLAT_LINK: true, GAMES_VER: '1', TextEncoder, TextDecoder, CompressionStream, DecompressionStream, Blob, btoa, atob, console, setTimeout, clearTimeout, Uint8Array };
  box.window = box; vm.createContext(box); vm.runInContext(src('js/games/studio-flat.js'), box, { filename: 'studio-flat.js' });
  const P = box.D37StudioFlat, { pack, unpack, esc } = P._test;
  ok(P.on(), 'страница видит программу');
  ok(JSON.stringify(P.READY.map(r => r.id)) === JSON.stringify(K.ready.map(r => r.id)), 'карточки — ровно заготовки движка', [P.READY.map(r => r.id), K.ready.map(r => r.id)]);
  ok(P.READY.every(r => fs.existsSync(path.join(SITE, 'img/studio/flat', r.id + '.webp')) && fs.statSync(path.join(SITE, 'img/studio/flat', r.id + '.webp')).size < 60e3), 'картинки карточек есть и небольшие');
  for (const r of K.ready) {
    ok(call({ do: 'ready', id: r.id }).ok, 'заготовка открывается: ' + r.id);
    const f = call({ do: 'file' }).file, s = JSON.stringify(f), link = await pack(f), back = await unpack(link);
    ok(back === s, 'ссылка → та же игра: ' + r.id); ok(link.length < 1900, 'ссылка заготовки короче 1900 знаков: ' + r.id, link.length);
    ok(Buffer.byteLength(s) <= 65536 && typeof f.format === 'number' && f.kind === 'flat', 'файл годится серверу (64 КБ, format, kind): ' + r.id, s.length);
    const o = call({ do: 'open', text: back }); ok(o.ok && JSON.stringify(call({ do: 'file' }).file) === s, 'файл переживает «сохранить → открыть»: ' + r.id, o);
  }
  // ── играть вместе: две отдельные программы, между ними только наша труба; друг получает изменённую игру ──
  {
    const page = async tag => { const w = (await WebAssembly.instantiate(wasm, {})).instance.exports, p = { w, tag, links: new Map(), mail: [] };
      p.call = a => { const b = enc.encode(JSON.stringify(a)), q = w.fl_alloc(b.length); new Uint8Array(w.memory.buffer, q, b.length).set(b); const n = w.fl_call(q, b.length); return JSON.parse(dec.decode(new Uint8Array(w.memory.buffer, w.fl_ptr(3), n))); };
      p.info = () => [...new Float32Array(w.memory.buffer, w.fl_ptr(2), 40)]; return p; };
    const [a, b] = [await page('host00000001'), await page('guest0000002')]; let now = 50;
    const run = s => { for (let i = 0; i < s * 60; i++) { now += 1 / 60; for (const p of [a, b]) {
      for (const [l, m] of p.mail.splice(0)) { const q = p.w.fl_alloc(m.length); new Uint8Array(p.w.memory.buffer, q, m.length).set(m); p.w.fl_deliver(q, m.length, l); }
      p.w.fl_now(now); p.w.fl_frame(1 / 60, 960, 540); p.w.fl_heard(); const n = p.w.fl_lines(); if (!n) continue;
      for (const s of dec.decode(new Uint8Array(p.w.memory.buffer, p.w.fl_ptr(3), n)).split('\n')) { const d = JSON.parse(s); if (d.ev !== 'send') continue; const m = Buffer.from(d.b, 'base64'); for (let o = 0; o + 4 <= m.length;) { const k = m.readUInt32LE(o); o += 4; p.links.get(d.link)?.mail.push([1, new Uint8Array(m.subarray(o, o + k))]); o += k; } } } } };
    a.call({ do: 'ready', id: 'garden' }); a.call({ do: 'ops', ops: [{ op: 'game', name: 'Моя <b>игра</b>' }] });
    ok(a.call({ do: 'room', ticket: '1'.repeat(32) }).ok && b.call({ do: 'room', guest: true, ticket: '2'.repeat(32) }).ok && !b.call({ do: 'room', ticket: 'нет' }).ok, 'комната открывается, без билета — нет');
    for (const p of [a, b]) p.call({ do: 'room', guest: p === b, ticket: (p === a ? '1' : '2').repeat(32) });
    a.call({ do: 'line', code: 'ABC234', tag: a.tag, realm: 'kids', band: 'u' }); b.call({ do: 'line', code: 'ABC234', tag: b.tag, host: a.tag, realm: 'kids', band: 'u' }); run(0.3);
    ok(b.info()[29] === 1 && a.info()[30] === 1, 'без соединения гость ждёт и ничего чужого не видит');
    a.links.set(1, b); b.links.set(1, a); a.call({ do: 'up', link: 1, tag: b.tag }); b.call({ do: 'up', link: 1, tag: a.tag }); run(4);
    const mb = new Map(b.call({ do: 'marks' }).marks), both = a.call({ do: 'marks' }).marks.filter(m => mb.has(m[0]));
    ok(a.info()[29] === 3 && b.info()[29] === 3 && a.info()[30] === 2 && b.info()[31] === 1, 'двое в одной игре', [a.info().slice(29, 32), b.info().slice(29, 32)]);
    ok(b.call({ do: 'file' }).file.name === a.call({ do: 'file' }).file.name, 'у гостя — изменённая игра хозяина'); ok(both.length > 2 && both.every(m => mb.get(m[0]) === m[1]), 'обе программы считают один и тот же мир', both.length);
    const cfgRooms = /const ROOMS_ON = \{[^}]*\bflat: (true|false)/.exec(conf); ok(cfgRooms, 'выключатель ROOMS_ON.flat на месте'); ok(/flat: 1|\['flat', 1\]/.test(src('js/features/join-p2p.js')), 'линия знает 2D-игры');
  }
  // ── чужое ──
  const no = async s => { try { await unpack(s); return false; } catch (e) { return true; } };
  ok(await no('') && await no('1') && await no('1!!!!!!!!!') && await no('1' + 'A'.repeat(40)) && await no('2abcdefghijk') && await no('0' + 'A'.repeat(70000)), 'испорченная ссылка — честный отказ');
  const bomb = '1' + zlib.deflateRawSync(Buffer.alloc(40e6)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  ok(await no(bomb), 'раздутая ссылка останавливается на пределе');
  for (const bad of ['', '{}', '[]', 'null', '{"kind":"flat"}', '{"kind":"arena","format":1}', '{"kind":"flat","format":99,"tiles":["....."]}', '{"kind":"flat","format":1,"tiles":' + '['.repeat(5000), '{"kind":"flat","format":1,"tiles":["' + '#'.repeat(9000) + '"]}']) { const r = call({ do: 'open', text: bad }); ok(r.ok === false && typeof r.error === 'string' && r.error.length > 5, 'не игра — отказ со словами', [bad.slice(0, 40), r]); }
  call({ do: 'ready', id: 'empty-side' });
  const evil = call({ do: 'file' }).file; evil.name = '<img src=x onerror=alert(1)>'; evil.objects.push({ b: 'sign', id: '"><script>', x: 5, y: 5, text: '<script>alert(1)</script>' });
  const ev = call({ do: 'open', text: JSON.stringify(evil) }), st = call({ do: 'state' });
  ok(ev.ok && st.names.every(n => /^[a-z0-9_-]+$/i.test(n[0])), 'id предметов из чужого файла — только буквы и цифры', st.names);
  ok(!/[<>"']/.test(esc('<img src=x onerror="a">\'').replace(/&(?:lt|gt|quot|#39|amp);/g, '')), 'esc() не пропускает разметку');
  // ── помощник-ИИ: те же действия ──
  call({ do: 'ready', id: 'empty-side' }); const before = JSON.stringify(call({ do: 'file' }).file);
  const bad = call({ do: 'ops', ops: [{ op: 'rect', tile: 'stone', from: [10, 6], to: [14, 6] }, { op: 'add', b: 'dragon', x: 1, y: 1 }] });
  ok(!bad.ok && /2/.test(bad.error) && JSON.stringify(call({ do: 'file' }).file) === before, 'ошибка в списке действий: сказано где, игра не тронута', bad);
  const good = call({ do: 'ops', ops: [{ op: 'rect', tile: 'stone', from: [10, 6], to: [14, 6] }, { op: 'add', b: 'coin', x: 12, y: 8 }] });
  ok(good.ok && good.made.length === 1, 'список действий выполнен'); call({ do: 'undo' }); ok(JSON.stringify(call({ do: 'file' }).file) === before, 'одна отмена убирает весь список');
  // ── языки ──
  const words = new Set(); const put = s => { if (typeof s === 'string' && /[а-яё]/i.test(s)) words.add(s.replace(/\s+/g, ' ').trim()); };
  const deep = v => { if (Array.isArray(v)) v.forEach(deep); else if (v && typeof v === 'object') Object.values(v).forEach(deep); else put(v); }; deep(K.kit); deep(K.shelf); P.READY.forEach(r => { put(r.name); put(r.line); });
  if (process.argv.includes('--words')) { console.log(JSON.stringify([...words], null, 1)); return; }
  for (const code of ['az', 'be', 'en', 'hy', 'ka', 'kk', 'ky', 'tg', 'uk', 'uz']) {
    const c = {}; c.window = c; vm.runInNewContext(src(`js/i18n/${code}.js`), c);
    const t = c.D37_I18N[code].texts, miss = [...words].filter(w => t[w] == null);
    ok(!miss.length, `строки 2D-редактора переведены: ${code}`, [miss.length, miss.slice(0, 5)]);
  }
  console.log(`studio-flat: ${pass} ok, ${fail} fail`); process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('STOP', e); process.exitCode = 1; });
