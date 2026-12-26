// 🎥 Режим стримера на САМОМ сайте: к стримеру по коду входит незнакомый через настоящий посредник (TURN). Входа в аккаунт нет: ник и номер
// подставлены в странице. В базу ничего не уходит: её адреса закрыты, открыты только каналы комнат (Realtime) и выдача паролей посредника.
//   node scripts/streamer-site-check.cjs     BASE=https://www.dan4ik37.com  SHOTS=<папка>
const fs = require('fs'), path = require('path'), { chrome, READY, ST, LOADED, UIDS, sleep } = require('./t175-e2e.cjs');
const BASE = (process.env.BASE || 'https://www.dan4ik37.com').replace(/\/+$/, ''), SHOTS = process.env.SHOTS || '', REAL = 'Настоящников', G = 'kolesoboy';
const AZ = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE = Array.from({ length: 6 }, () => AZ[Math.floor(Math.random() * AZ.length)]).join('');
let fails = 0, n = 0; const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (!c) fails++; };
const CLOSED = ['*supabase.co/rest/*', '*supabase.co/auth/*', '*supabase.co/functions/*', '*supabase.co/storage/*', '*googlesyndication*', '*yandex*', '*discord*'];
const TAP = `(() => { window.__out = []; window.__in = []; window.__ws = []; window.__pcs = []; const s = d => { const u = typeof d === 'string' ? new TextEncoder().encode(d) : d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(0); let r = ''; for (let i = 0; i < u.length; i += 8192) r += String.fromCharCode(...u.subarray(i, i + 8192)); return r; };
  const W = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { try { __ws.push(s(d)); } catch (e) {} return W.call(this, d); };
  const F = window.fetch; window.fetch = function (u, o) { try { if (o && typeof o.body === 'string' && /realtime|\\/rt/.test(String(u && u.url || u))) __ws.push(s(o.body)); } catch (e) {} return F.apply(this, arguments); };
  const P = RTCDataChannel.prototype, send = P.send; P.send = function (d) { try { __out.push(s(d)); } catch (e) {} return send.call(this, d); };
  const D = Object.getOwnPropertyDescriptor(P, 'onmessage'); Object.defineProperty(P, 'onmessage', { configurable: true, get(){ return D.get.call(this); }, set(f){ D.set.call(this, f && (e => { try { __in.push(s(e.data)); } catch (x) {} return f.call(this, e); })); } });
  const PC = RTCPeerConnection; window.RTCPeerConnection = function (...a) { const p = new PC(...a); __pcs.push(p); return p; }; window.RTCPeerConnection.prototype = PC.prototype;
  window.__find = (l, t) => l.join('').includes(s(t));
  window.__pair = async () => { const r = []; for (const p of __pcs) { if (p.connectionState === 'closed') continue; const st = await p.getStats(), m = new Map(); st.forEach(x => m.set(x.id, x)); st.forEach(x => { const c = x.type === 'transport' && m.get(x.selectedCandidatePairId); if (c) r.push([(m.get(c.localCandidateId) || {}).candidateType, (m.get(c.remoteCandidateId) || {}).candidateType]); }); } return r; }; })();`;
const LOGIN = (uid, nick) => `(() => { const P = D37Phone; currentUser = { id: '${uid}' }; currentProfile = { id: '${uid}', nick: ${JSON.stringify(nick)}, role: 'user' }; P.me = () => '${uid}'; P.friends = async () => ({ list: [], incoming: [] }); P.blocks = async () => new Set(); window.__d37P2PUid = () => '${uid}'; return 1; })()`;
const CAUSE = `JSON.stringify(D37JoinP2P.diag() || {})`, NAMES = `((D37Join.state.last || {}).names || [])`;
(async () => {
  const pages = [];
  const open = async (uid, nick) => {
    const p = await chrome({ adult: true, theme: 'dark', uid, inject: false, block: false }); pages.push(p);
    await p.send('Network.setBlockedURLs', { urls: CLOSED }); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: TAP });
    p.go = async at => { await p.send('Page.navigate', { url: 'about:blank' }); await p.send('Page.navigate', { url: BASE + at }); if (!await p.until(READY, 120000)) throw new Error(nick + ': сайт не открылся'); await p.ev(LOGIN(uid, nick)); };
    p.inside = async () => await p.until(LOADED, 300000) && await p.until(`(() => { const s = ${ST}; return !!(s.last && s.last.online && s.cur && s.cur.session); })()`, 60000);
    await p.go('/hub/mode/e-' + G); return p;
  };
  const shot = async (p, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, 'сайт-' + name + '.png'), Buffer.from((await p.send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); } };
  try {
    const S = await open(UIDS[0], REAL); await S.ev(`(D37Streamer.set({ on: true }), 1)`); const mask = await S.ev('D37Streamer.nick()'), alias = await S.ev('D37Streamer.alias()'), soft = x => String(x).replace(/_/g, ' ');
    await S.ev(`(sessionStorage.setItem('d37join_host', JSON.stringify({ code: '${CODE}', vis: 'code', max: 8, ages: 'all', name: '', map: '', t: Date.now() })), 1)`);
    await S.go('/hub/play/' + G + '/' + CODE); ok(await S.inside(), 'стример открыл комнату на сайте', await S.ev(CAUSE));
    const X = await open(UIDS[2], 'Незнакомый'); await X.go('/hub/play/' + G + '/' + CODE); ok(await X.inside(), 'незнакомый вошёл по коду', await X.ev(CAUSE));
    ok(await S.until(`((D37Join.state.cur || {}).n || 0) === 2`, 40000), 'в комнате двое'); await sleep(8000);
    for (const [p, who] of [[S, 'стример'], [X, 'незнакомый']]) { const l = await p.ev('__pair()'); console.log('    ' + who + ': путь связи ' + JSON.stringify(l)); ok(l.length > 0 && l.every(x => x[0] === 'relay' && x[1] === 'relay'), who + ': связь только через посредника', l); }
    const l = await X.ev(NAMES); ok(l.some(x => soft(x).length > 7 && soft(mask).startsWith(soft(x))) && !l.includes(REAL), 'незнакомый видит ник-подмену', l);
    ok(await X.ev(`__in.length > 50 && !__find(__in, '${REAL}') && !__find(__in, '${UIDS[0]}') && __find(__in, ${JSON.stringify(mask)})`), 'незнакомому настоящее не пришло');
    ok(await S.ev(`__out.length > 50 && !__find(__out, '${REAL}') && !__find(__out, '${UIDS[0]}')`), 'в сообщениях игры настоящего нет');
    const real = [REAL, UIDS[0]].map(t => `__ws.filter(x => __find([x], '${t}')).map(x => x.slice(0, 400))`), [rn, ru, ra, all] = await S.ev(`[${real.join(',')}, __ws.filter(x => __find([x], '${alias}')).length, __ws.map(x => x.slice(0, 90))]`);
    console.log('    письма: ' + JSON.stringify({ rn, ru, alias: ra, all }).slice(0, 6000));
    ok(await S.ev(`__ws.length > 0 && !__find(__ws, '${REAL}') && !__find(__ws, '${UIDS[0]}') && __find(__ws, '${alias}')`), 'в письмах комнаты настоящего нет, номер-подмена есть', await S.ev('__ws.length'));
    // список «В сети», как его видит незнакомый: стримера по номеру и нику нет, а сам канал работает (незнакомый себя в нём видит); чужих людей не печатаем
    const net = await X.ev(`(() => { const t = JSON.stringify(onlineChannel.presenceState()), l = chatOnline(); return { me: t.includes('${UIDS[2]}'), uid: t.includes('${UIDS[0]}'), nick: t.includes('${REAL}'), alias: t.includes('${alias}'), mask: t.includes(${JSON.stringify(mask)}), list: l.users.some(u => u.id === '${UIDS[0]}' || u.nick === '${REAL}'), guests: l.guests }; })()`);
    console.log('    «В сети» у незнакомого: ' + JSON.stringify(net)); ok(net.me && net.guests > 0 && !net.uid && !net.nick && !net.alias && !net.mask && !net.list, 'в списке «В сети» стример только гость', net);
    ok(!(await X.ev('document.documentElement.innerText')).includes(REAL), 'на странице незнакомого настоящего ника нет');
    await shot(X, 'незнакомый'); await shot(S, 'стример');
    for (const p of pages) ok(!p.errs.length, 'без ошибок страницы', p.errs.slice(0, 3));
  } catch (e) { ok(false, 'прогон дошёл до конца', String(e && e.stack || e)); }
  finally { for (const p of pages) await p.close(); }
  console.log(`streamer-site-check: ${n - fails} из ${n}`); process.exit(fails ? 1 : 0);
})();
