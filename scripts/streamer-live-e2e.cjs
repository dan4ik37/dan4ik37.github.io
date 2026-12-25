// 🎥 Режим стримера на НАСТОЯЩЕМ движке втроём: стример (хозяин), друг, чужой. Настоящий ник и номер аккаунта стримера ищем во всём, что уходит
// с его страницы: каналы комнат (Realtime) и каналы игры (WebRTC), и во всём, что пришло чужому. Потом стример идёт гостем к другу в «только друзья».
//   node scripts/streamer-live-e2e.cjs     SHOTS=<папка> — картинки. Стенд — scripts/t175-e2e.cjs, наружу ничего
process.env.D37_BLOCK = [process.env.D37_BLOCK, '*supabase.co*', '*discord*', '*googlesyndication*', '*yandex*'].filter(Boolean).join(',');
const fs = require('fs'), path = require('path'), { rtHub, startSite, chrome, READY, ST, LOADED, UIDS, sleep } = require('./t175-e2e.cjs');
const SHOTS = process.env.SHOTS || '', PAGE = '/hub/mode/e-kolesoboy', G = 'kolesoboy', REAL = 'Настоящников', CODE = 'HKQMNP', CODE2 = 'HKQMNR';
let fails = 0, n = 0; const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (!c) fails++; };
const CAUSE = `((D37JoinP2P.diag() || {}).cause || '')`, HOSTN = `((D37Join.state.cur || {}).n || 0)`;
// всё, что ушло и пришло по каналам игры: байты как latin1, искать — той же записью
const TAP = `(() => { window.__out = []; window.__in = []; const s = d => { const u = typeof d === 'string' ? new TextEncoder().encode(d) : d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(); let t = ''; for (let i = 0; i < u.length; i += 4096) t += String.fromCharCode(...u.subarray(i, i + 4096)); return t; };
  const P = RTCDataChannel.prototype, send = P.send; P.send = function (d) { try { __out.push(s(d)); } catch (e) {} return send.call(this, d); };
  const D = Object.getOwnPropertyDescriptor(P, 'onmessage'); Object.defineProperty(P, 'onmessage', { configurable: true, get(){ return D.get.call(this); }, set(f){ D.set.call(this, f && (e => { try { __in.push(s(e.data)); } catch (er) {} return f.call(this, e); })); } });
  const PC = window.RTCPeerConnection; window.RTCPeerConnection = function (cfg) { if (!cfg || cfg.iceTransportPolicy !== 'relay') return new PC(cfg);
    const p = new PC(Object.assign({}, cfg, { iceTransportPolicy: 'all' })); let f = null; const re = c => { const j = c.toJSON(); j.candidate = j.candidate.replace(/ typ (host|srflx)/, ' typ relay'); return { candidate: j.candidate, toJSON: () => j }; };
    p.addEventListener('icecandidate', e => { if (f) f({ candidate: e.candidate && e.candidate.candidate ? re(e.candidate) : null }); }); Object.defineProperty(p, 'onicecandidate', { get: () => f, set: x => { f = x; } }); return p; };
  window.__find = (l, t) => { const q = s(t), all = l.join(''); return all.includes(q); }; })();`;
// посредника (TURN) на стенде нет, а чужих сайт соединяет только через него: здесь «через посредника» идёт по 127.0.0.1, решение сайта то же
const LOGIN = (uid, nick, f) => `(() => { const P = window.D37Phone; currentUser = { id: '${uid}' }; currentProfile = { id: '${uid}', nick: ${JSON.stringify(nick)}, role: 'user' }; P.me = () => '${uid}'; window.__d37P2PUid = () => '${uid}'; window.__t175Turn = true; window.__d37P2PIce = relay => ({ iceServers: [], iceTransportPolicy: 'all', relay, ok: true }); P.friends = async () => ({ list: ${JSON.stringify(f)}, incoming: [] });
  window.__st = window.__st || []; P.friendStatus = async () => new Map(__st.map(([u, c]) => [u, { online: true, a: P.actParse(c) }])); P.blocks = async () => new Set(); if (P.set) P.set.hide = 'off'; window.__in1 = 1; window.dispatchEvent(new Event('d37:auth')); return true; })()`;
(async () => {
  const rt = rtHub(), hub = rt.handle, wire = [];
  rt.handle = (req, res, url) => { if (req.method === 'POST') { let b = ''; req.on('data', d => { b += d; }); req.on('end', () => wire.push(b)); } return hub(req, res, url); };
  const site = await startSite(rt), pages = [];
  const shot = async (p, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, 'streamer-' + name + '.png'), Buffer.from((await p.send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); } };
  const open = async (uid, nick, friends) => {
    const p = await chrome({ adult: true, theme: 'dark', uid }); pages.push(p); p.login = LOGIN(uid, nick, friends);
    await p.send('Page.addScriptToEvaluateOnNewDocument', { source: TAP });
    await p.send('Page.navigate', { url: site.base + PAGE }); if (!await p.until(READY, 120000)) throw new Error(nick + ': сайт не открылся'); await p.ev(p.login); await sleep(800);
    p.fresh = async at => { await p.send('Page.navigate', { url: 'about:blank' }); await p.send('Page.navigate', { url: site.base + at }); await p.until(READY, 120000); await p.ev(p.login); await sleep(800); };
    p.inside = async () => await p.until(LOADED, 240000) && await p.until(`(() => { const s = ${ST}; return !!(s.last && s.last.online && s.cur && s.cur.session); })()`, 60000);
    p.plan = (code, vis) => p.ev(`(sessionStorage.setItem('d37join_host', JSON.stringify({ code: '${code}', vis: '${vis}', max: 8, ages: 'all', name: '', map: '', t: Date.now() })), 1)`);
    return p;
  };
  const NAMES = `((D37Join.state.last || {}).names || [])`;
  // ни ника, ни номера: в письмах комнат и во всём, что ушло по каналам игры
  const clean = async (S, who) => {
    const mask = await S.ev('D37Streamer.nick()'), all = wire.join('\n'), esc = JSON.stringify(REAL).slice(1, -1);
    ok(!all.includes(esc) && !all.includes(UIDS[0]), who + ': в письмах комнат нет настоящего ника и номера', wire.filter(x => x.includes(esc) || x.includes(UIDS[0])).slice(0, 2));
    ok(await S.ev(`__out.length > 50 && !__find(__out, '${REAL}') && !__find(__out, '${UIDS[0]}')`), who + ': в сообщениях игры их нет', await S.ev('__out.length')); ok(await S.ev(`__find(__out, ${JSON.stringify(mask)})`), who + ': ник-подмена в сообщениях игры найден, значит поиск видит ники');
  };
  try {
    const S = await open(UIDS[0], REAL, [UIDS[1]]); await S.ev(`(D37Streamer.set({ on: true }), 1)`); wire.length = 0;
    const mask = await S.ev('D37Streamer.nick()'), alias = await S.ev('D37Streamer.alias()');
    await S.plan(CODE, 'code'); await S.fresh('/hub/play/' + G + '/' + CODE); ok(await S.inside(), 'стример: хозяин в игре', await S.ev(CAUSE));
    const F = await open(UIDS[1], 'Друг', [UIDS[0]]); F.login = `window.__st = [['${UIDS[0]}', ${JSON.stringify(await S.ev(`D37Phone.actCode(D37Phone.activity())`))}]]; ` + F.login;
    await F.fresh('/hub/play/' + G + '/' + CODE); ok(await F.inside(), 'друг вошёл', await F.ev(CAUSE));
    const X = await open(UIDS[2], 'Чужой', []); await X.fresh('/hub/play/' + G + '/' + CODE); ok(await X.inside(), 'чужой вошёл по коду', await X.ev(CAUSE));
    ok(await S.until(HOSTN + ' === 3', 40000), 'в комнате трое', await S.ev(HOSTN)); await sleep(8000);
    for (const [p, who] of [[X, 'чужой'], [F, 'друг']]) { const l = await p.ev(NAMES); ok(l.map(x => x.replace(/_/g, ' ')).includes(mask.replace(/_/g, ' ')) && !l.includes(REAL), who + ': в списке игроков ник-подмена', l); }
    ok(await X.ev(`__in.length > 50 && !__find(__in, '${REAL}') && !__find(__in, '${UIDS[0]}') && __find(__in, ${JSON.stringify(mask)})`), 'чужому по каналам игры настоящее не пришло');
    ok(!(await X.ev('document.documentElement.innerText')).includes(REAL), 'на странице чужого настоящего ника нет');
    const known = await X.ev(`Promise.all(D37JoinP2P.state().conns.map(c => D37JoinP2P.whoIs(c.tag)))`); ok(known.includes(alias) && !known.includes(UIDS[0]), 'чужой спросил, кто хозяин: номер-подмена', known);
    await clean(S, 'стример-хозяин');
    await X.ev(`(D37Hub._st.h.pauseMenu(true), window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), 1)`); await sleep(1500); await shot(X, 'чужой-панель'); await S.ev(`(D37Hub._st.h.pauseMenu(true), window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), 1)`); await sleep(1500); const slots = await S.ev(`[...document.querySelectorAll('.ent-side .ent-in .ent-slot')].map(x => x.innerText.replace(/\\s+/g, ' '))`); ok(slots.length === 3 && slots.some(x => x.includes(mask) && x.includes('Это ты')) && slots.some(x => x.includes('Друг') && !x.includes('Это ты')) && slots.some(x => x.includes('Чужой')), 'панель «Комната»: каждый подписан своим именем', slots); ok(!(await S.ev(`(document.querySelector('.ent-side') || {}).innerText || ''`)).includes(CODE), 'у стримера на экране кода комнаты нет'); await shot(S, 'сам-панель');
    // чат: есть ли он в матче этой сборки
    const chat = await X.ev(`JSON.stringify((D37Join.state.last || {}).chat || null)`); console.log('    чат матча у чужого: ' + chat); ok(!String(chat).includes(REAL), 'в чате матча настоящего ника нет');
    // стример гостем: комната друга «только друзья»; друг узнаёт его по строке «где я», чужой с той же подменой без дружбы не проходит (people-e2e)
    await X.close(); pages.splice(pages.indexOf(X), 1); await S.ev(`(sessionStorage.removeItem('d37join_host'), 1)`); await S.fresh(PAGE); wire.length = 0;
    const place = await S.ev(`D37Phone.actCode(D37Phone.activity())`); await F.fresh(PAGE); await F.plan(CODE2, 'friends'); await F.fresh('/hub/play/' + G + '/' + CODE2); await F.ev(`(__st = [['${UIDS[0]}', ${JSON.stringify(place)}]], 1)`); ok(await F.inside(), 'друг открыл комнату «только друзья»', await F.ev(CAUSE));
    await S.fresh('/hub/play/' + G + '/' + CODE2); ok(await S.inside(), 'стример вошёл к другу', await S.ev(CAUSE)); await sleep(6000); await clean(S, 'стример-гость');
    for (const p of pages) ok(!p.errs.length, 'без ошибок страницы', p.errs.slice(0, 3));
  } catch (e) { ok(false, 'прогон дошёл до конца', String(e && e.stack || e)); }
  finally { for (const p of pages) await p.close(); site.stop(); }
  console.log(`streamer-live-e2e: ${n - fails} из ${n}`); process.exit(fails ? 1 : 0);
})();
