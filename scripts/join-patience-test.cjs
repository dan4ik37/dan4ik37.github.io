// join-patience-test.cjs — 24.12: вход друга в комнату (js/features/join-p2p.js), когда страница стоит (мир собирается, ПК занят).
// Две страницы с этим файлом, общий ненастоящий канал и ненастоящий WebRTC; часы — свои, поэтому секунда, без браузера и всегда одинаково.
// После стоянки сначала срабатывают сроки, потом читаются письма, которые пришли за это время: худший порядок, так Chrome и делал.
// Запуск из корня сайта: node scripts/join-patience-test.cjs [файл вместо js/features/join-p2p.js]
const fs = require('fs'), path = require('path'), vm = require('vm');
// список игр с комнатами — тот же, что грузит страница (его пишет движок: scripts/make-engine-games.mjs)
const src = fs.readFileSync(path.join(__dirname, '..', 'js/core/engine-games.js'), 'utf8') + '\n' + fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'js/features/join-p2p.js'), 'utf8');
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || !x ? '' : '  ' + JSON.stringify(x))); };
const idle = () => new Promise(r => setImmediate(r));

function world(shut) {   // shut: комнаты «Колесобоя» только по приглашению (ROOMS_OPEN)
  const W = { now: 1000, pages: [], chans: new Map(), rtc: { fail: 0, made: 0 } };
  W.post = (p, f, ms = 20) => p.mail.push({ at: W.now + ms, f });
  W.page = name => {
    const p = { name, mail: [], timers: new Map(), n: 1, until: 0, log: [], toasts: [], joined: 0 };
    const add = (f, ms, every) => { const id = p.n++; p.timers.set(id, { at: W.now + (+ms || 0), f, every: every ? Math.max(1, +ms || 0) : 0 }); return id; };
    class RTC {
      constructor() { this.connectionState = 'new'; this.other = null; W.rtc.made++; p.pcs = (p.pcs || []).concat(this); }
      createDataChannel() { this.dc = { readyState: 'connecting', label: 'room', send() {}, close() {} }; return this.dc; }
      async createOffer() { return { type: 'offer', sdp: 'o' + (RTC.id = (RTC.id || 0) + 1) + name }; }
      async createAnswer() { return { type: 'answer', sdp: 'a' + this.remoteDescription.sdp }; }
      async setLocalDescription(d) { this.localDescription = d; W.sdp = W.sdp || {}; W.sdp[d.sdp] = this; }
      async setRemoteDescription(d) {
        if (d.type === 'answer' && d.sdp !== 'a' + this.localDescription.sdp) throw new Error('answer of another offer');
        this.remoteDescription = d;
        if (d.type !== 'answer') { this.p = p; return; }
        if (W.rtc.fail > 0) { W.rtc.fail--; return; }   // путь не сложился: ни «connected», ни «failed»
        const host = W.sdp[d.sdp]; if (host.connectionState === 'closed') return;   // хозяин уже положил трубку
        const me = this, dc = { readyState: 'open', label: 'room', send() {}, close() {} };
        W.post(host.p, () => { host.connectionState = 'connected'; host.ondatachannel({ channel: dc }); dc.onopen(); }, 60);
        W.post(p, () => { me.connectionState = 'connected'; me.dc.readyState = 'open'; me.dc.onopen(); }, 60);
      }
      async addIceCandidate() {} close() { this.connectionState = 'closed'; }
    }
    const g = { console, Uint8Array, DataView, URL, Promise, JSON, Math, Object, Array, Map, Set, String, Number, Error,
      setTimeout: (f, ms) => add(f, ms), setInterval: (f, ms) => add(f, ms, true), clearTimeout: id => p.timers.delete(id), clearInterval: id => p.timers.delete(id),
      Date: class extends Date { static now() { return W.now; } }, performance: { now: () => W.now }, location: { hostname: 'x' }, localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null, setItem() {} },
      crypto: require('crypto').webcrypto, RTCPeerConnection: RTC, RTCSessionDescription: Object, JOIN_P2P: true, ...(shut !== undefined && { ROOMS_OPEN: { klet2: true, kolesoboy: !shut } }), d37Err: (w, e) => p.log.push(w + ' ' + (e && e.message)),
      __d37P2PRelayOk: () => true, __d37P2PIce: relay => ({ iceServers: [], relay, ok: true }),
      __d37P2PChannel: (ch, key) => { const c = { state: {}, on: { presence: [], broadcast: [] }, p, key, meta: null, open: false }, all = () => W.chans.get(ch) || (W.chans.set(ch, []), W.chans.get(ch));
        const sync = () => { const s = {}; for (const x of all()) if (x.meta) s[x.key] = [x.meta]; for (const x of all()) W.post(x.p, () => { x.state = s; x.on.presence.forEach(f => f()); }); };
        const api = { on(t, f, cb) { c.on[t].push(cb); return api; }, subscribe(cb) { W.post(p, () => { all().push(c); cb('SUBSCRIBED'); sync(); }, 40); return api; }, presenceState: () => c.state,
          async track(m) { c.meta = m; sync(); }, async untrack() { c.meta = null; sync(); }, unsubscribe() { W.chans.set(ch, all().filter(x => x !== c)); sync(); },
          async send(m) { for (const x of all()) if (x !== c && !(W.lose && W.lose(m.payload))) W.post(x.p, () => x.on.broadcast.forEach(f => f({ payload: JSON.parse(JSON.stringify(m.payload)) }))); } };
        return api; } };
    g.window = g; g.globalThis = g; vm.createContext(g); vm.runInContext(src, g);
    p.g = g; p.P = g.D37JoinP2P;
    p.h = { net: { ok: () => true, host() {}, join() { p.joined++; }, peerJoined() {}, peerLeft() {}, deliver() {}, failed() {}, onSend() {}, onEvent() {} } };
    p.enter = (host, vis = 'open', game = 'kolesoboy') => { p.P.enter(p.h, { game, code: 'ABCDEF' }, { host, toast: t => p.toasts.push(t), meta: host ? { name: 'x', vis, max: 8 } : null }); };
    p.list = async game => { let l; p.P.list(game).then(x => { l = x; }); await W.run(1000); return l; };
    p.stand = ms => { p.until = W.now + ms; };   // страница стоит: ни сроков, ни писем
    p.see = () => { const s = p.P.state() || {}, d = p.P.diag() || {}; return { links: s.links | 0, cause: d.cause || '' }; };
    W.pages.push(p); return p;
  };
  // время идёт шагами 10 мс; у стоящей страницы письма и сроки копятся, потом сроки — первыми
  W.run = async (ms, each) => { for (const end = W.now + ms; W.now < end;) { W.now += 10; if (each) each();
    for (const p of W.pages) { if (W.now < p.until) continue;
      for (const [id, t] of [...p.timers]) if (t.at <= W.now && p.timers.has(id)) { if (t.every) t.at = W.now + t.every; else p.timers.delete(id); t.f(); }
      for (const m of p.mail.splice(0).sort((a, b) => a.at - b.at)) if (m.at <= W.now) { m.f(); await idle(); } else p.mail.push(m); }
    await idle(); } };
  return W;
}
const both = (host, friend) => host.see().links === 1 && friend.see().links === 1 && !friend.see().cause;
(async () => {
  { const W = world(), A = W.page('A'), B = W.page('B'); A.enter(true); await W.run(500); B.enter(false); await W.run(3000);
    ok(both(A, B) && W.rtc.made === 2, 'обе страницы идут: друг в комнате с первого раза', [A.see(), B.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); A.enter(true); await W.run(500); B.enter(false); await W.run(30); B.stand(10000); await W.run(16000);
    ok(both(A, B), 'друг искал комнату и простоял 10 с: список, который пришёл за это время, прочитан', [A.see(), B.see()]); }
  for (const who of ['друга', 'хозяина']) for (const from of ['knock', 'info', 'offer', 'answer']) { const W = world(), A = W.page('A'), B = W.page('B'); A.enter(true); await W.run(500); let stood = false;
    W.lose = d => { if (d.t === from && !stood) { stood = true; (who === 'друга' ? B : A).stand(14000); } return false; };
    B.enter(false); await W.run(24000); ok(both(A, B), 'страница ' + who + ' простояла 14 с на «' + from + '»: друг в комнате', [A.see(), B.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); A.enter(true); await W.run(500); W.lose = d => { if (d.t === 'offer' && !W.once) { W.once = 1; A.stand(11950); } return false; }; B.enter(false); await W.run(20000);
    ok(both(A, B) && W.rtc.made === 2, 'ответ хозяина пришёл на последней секунде: тот же звонок доведён до конца, без второго', [A.see(), B.see(), W.rtc.made]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); W.rtc.fail = 1; A.enter(true); await W.run(500); B.enter(false); await W.run(30000);
    ok(both(A, B) && B.joined === 1, 'первое соединение не сложилось: страница пробует ещё раз сама', [A.see(), B.see(), W.rtc.made]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); let k = 0; W.lose = d => d.t === 'knock' && k++ === 0; A.enter(true); await W.run(500); B.enter(false); await W.run(14000);
    ok(both(A, B), 'первый «тук-тук» потерялся в канале: стучимся ещё', [A.see(), B.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); W.rtc.fail = 99; A.enter(true); await W.run(500); B.enter(false); await W.run(90000);
    const t = B.toasts.join(' | '); ok(B.see().cause === 'ice' && W.rtc.made <= 6 && /Сеть не пропустила/.test(t), 'пути нет совсем: не больше трёх попыток, потом честная причина', [B.see(), W.rtc.made, t]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); W.lose = d => d.t === 'knock'; A.enter(true); await W.run(500); B.enter(false); await W.run(18000); const early = B.see().cause; await W.run(5000);
    ok(!early && B.see().cause === 'timeout', 'хозяин молчит: через 20 с так и сказано', [early, B.see()]); }
  { const W = world(), B = W.page('B'); B.enter(false); await W.run(7000); const early = B.see().cause; await W.run(3000);
    ok(!early && B.see().cause === 'missing' && !B.joined && B.toasts.length === 1, 'комнаты нет: через 8 с так и сказано', [early, B.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); W.rtc.fail = 99; A.enter(true); await W.run(500); B.enter(false); await W.run(3000); B.P.leave(); const made = W.rtc.made; await W.run(40000);
    ok(W.rtc.made === made && !B.see().cause, 'вышел сам, пока соединялись: больше никто не звонит', [made, W.rtc.made, B.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); A.enter(true); await W.run(500); B.enter(false); await W.run(3000); B.P.leave(); await W.run(9000); B.enter(false); await W.run(3000);
    ok(both(A, B), 'вышел и вернулся: снова в комнате', [A.see(), B.see()]); }
  // ── комнаты только по приглашению ──
  const public_ = W => JSON.stringify((W.chans.get('p2plobby') || []).map(x => [x.meta, x.state]));
  for (const vis of ['open', 'friends', 'code']) { const W = world(true), A = W.page('A'), B = W.page('B'), C = W.page('C'); A.enter(true, vis); await W.run(500); const l = await C.list('kolesoboy'), all = await C.list(''); B.enter(false); await W.run(3000);
    ok(both(A, B) && l.length === 0 && all.length === 0 && !/ABCDEF/.test(public_(W)), 'по приглашению, создана как «' + vis + '»: друг с кодом внутри, чужой её не видит, кода в общем канале нет', [A.see(), B.see(), l, public_(W)]);
    if (vis === 'open') ok(A.P.lobby.mine.vis === 'code' && B.see().links === 1, '«для всех» у хозяина стало «по коду»', A.P.lobby.mine); }
  { const W = world(true), B = W.page('B'); const l0 = await B.list('kolesoboy'); W.chans.get('p2plobby').push({ p: B, key: 'old', state: {}, on: { presence: [], broadcast: [] }, meta: { code: 'ABCDEF', game: 'kolesoboy', host: 'oldpage12345', name: 'чужой', vis: 'open', n: 1, max: 8, ages: 'all', v: '', ch: 'stable', at: 5 } });
    B.P.lobby.ch.track(null); await W.run(200); const l = await B.list('kolesoboy'), seen = /oldpage12345/.test(public_(W)); B.enter(false); await W.run(9000);
    ok(seen && l0.length === 0 && l.length === 0 && B.see().cause === 'missing', 'запись «для всех» от старой или чужой страницы: не в списке, и по коду к ней не войти', [seen, l, B.see()]); }
  { const W = world(true), A = W.page('A'), B = W.page('B'), C = W.page('C'); A.enter(true, 'open', 'klet2'); await W.run(500); const l = await C.list('klet2'); B.enter(false, 'open', 'klet2'); await W.run(3000);
    ok(both(A, B) && l.length === 1 && l[0].code === 'ABCDEF' && l[0].vis === 'open', '«Клеточки» рядом — как раньше: в списке и открыты всем', [l, B.see()]); }
  for (const who of ['друга', 'хозяина']) for (const from of ['who', 'here']) { const W = world(true), A = W.page('A'), B = W.page('B'); A.enter(true); await W.run(500); let stood = false;
    W.lose = d => { if (d.t === from && !stood) { stood = true; (who === 'друга' ? B : A).stand(who === 'друга' ? 14000 : 6000); } return false; };
    B.enter(false); await W.run(24000); ok(both(A, B), 'по приглашению, страница ' + who + ' стояла на «' + from + '»: друг в комнате', [A.see(), B.see()]); }
  { const W = world(true), A = W.page('A'), B = W.page('B'); let k = 0; W.lose = d => d.t === 'who' && k++ < 2; A.enter(true); await W.run(500); B.enter(false); await W.run(9000); ok(both(A, B), 'по приглашению, два вопроса «кто хозяин» потерялись: спрошено ещё', [A.see(), B.see()]); }
  { const W = world(true), B = W.page('B'); B.enter(false); await W.run(7000); const early = B.see().cause; await W.run(3000); ok(!early && B.see().cause === 'missing', 'по приглашению, хозяина нет: через 8 с так и сказано', [early, B.see()]); }
  console.log(bad ? 'join-patience-test: ' + bad + ' плохо' : 'join-patience-test: всё хорошо'); process.exit(bad ? 1 : 0);
})();
