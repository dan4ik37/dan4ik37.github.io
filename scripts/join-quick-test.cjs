// join-quick-test.cjs — 24.12: быстрый канал комнаты рядом с главным (js/features/join-p2p.js, d37-core/spec/NET_ENGINE.md §5).
// Две страницы, ненастоящие каналы: по какому уходит кадр, что бывает со старой страницей, старой сборкой, потерянным приветствием.
// Запуск из корня сайта: node scripts/join-quick-test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/features/join-p2p.js'), 'utf8');
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : '  ' + JSON.stringify(x))); };

function world(o = {}) {
  const W = { now: 1000, q: [], n: 0, sent: [], chans: [] };
  const post = (f, ms = 20) => W.q.push({ at: W.now + ms, n: W.n++, f });
  const pages = {};
  for (const name of ['A', 'B']) {
    const p = pages[name] = { name, got: [], quick: [], joined: [] };
    class RTC {
      constructor() { this.connectionState = 'new'; this.mine = []; }
      createDataChannel(label, opt) { const d = { readyState: 'connecting', label, opt, bufferedAmount: 0, close() {} }; this.mine.push(d); return d; }
      async createOffer() { return { type: 'offer', sdp: 'o' }; }
      async createAnswer() { return { type: 'answer', sdp: 'ao' }; }
      async setLocalDescription(d) { this.localDescription = d; if (d.type === 'offer') W.caller = this; else W.callee = this; }
      async setRemoteDescription(d) {
        this.remoteDescription = d; if (d.type !== 'answer') return;
        // каналы звонящего встают у обоих; главный может открыться вторым
        for (const a of this.mine) { const lossy = a.opt.maxRetransmits === 0, b = { readyState: 'open', label: a.label, bufferedAmount: 0, close() {} }, first = o.quickFirst ? !lossy : lossy;
          const pipe = (from, to, who) => { from.send = x => { const u = Uint8Array.from(x); W.sent.push([who, a.label, u.length]); if (lossy && o.lose && o.lose-- > 0) return; post(() => to.onmessage && to.onmessage({ data: u.buffer }), 50); }; };
          pipe(a, b, 'caller'); pipe(b, a, 'host'); W[a.label] = [a, b];
          post(() => { W.callee.connectionState = 'connected'; W.callee.ondatachannel({ channel: b }); b.onopen && b.onopen(); }, first ? 90 : 60);
          post(() => { this.connectionState = 'connected'; a.readyState = 'open'; a.onopen && a.onopen(); }, first ? 90 : 60); }
      }
      async addIceCandidate() {} close() { this.connectionState = 'closed'; }
    }
    const g = { console, Uint8Array, DataView, URL, Promise, JSON, Math, Object, Array, Map, Set, String, Number, Error, Date: class extends Date { static now() { return W.now; } },
      setTimeout: (f, ms) => { const t = { on: true }; post(() => t.on && f(), +ms || 0); return t; }, clearTimeout: t => { if (t) t.on = false; }, setInterval: () => 0, clearInterval() {}, performance: { now: () => W.now },
      location: { hostname: 'x' }, localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null, setItem() {} }, crypto: require('crypto').webcrypto, RTCPeerConnection: RTC, RTCSessionDescription: Object, JOIN_P2P: true, d37Err() {},
      __d37P2PRelayOk: () => true, __d37P2PIce: relay => ({ iceServers: [], relay, ok: true }),
      __d37P2PChannel: (ch, key) => { const c = { ch, key, on: { presence: [], broadcast: [] }, state: {}, meta: null };
        const all = () => W.chans.filter(x => x.ch === ch), sync = () => { const s = {}; for (const x of all()) if (x.meta) s[x.key] = [x.meta]; for (const x of all()) post(() => { x.state = s; x.on.presence.forEach(f => f()); }); };
        const api = { on(t, f, cb) { c.on[t].push(cb); return api; }, subscribe(cb) { post(() => { W.chans.push(c); cb('SUBSCRIBED'); sync(); }); return api; }, presenceState: () => c.state, async track(m) { c.meta = m; sync(); }, async untrack() { c.meta = null; sync(); }, unsubscribe() {},
          async send(m) { for (const x of all()) if (x !== c) post(() => x.on.broadcast.forEach(f => f({ payload: JSON.parse(JSON.stringify(m.payload)) }))); } };
        return api; } };
    g.window = g; g.globalThis = g; vm.createContext(g);
    vm.runInContext(o.oldPage === name ? o.old : src, g);
    const net = { ok: () => true, host() {}, join() {}, peerJoined(l) { p.joined.push(l); p.order = (p.order || '') + 'j'; }, peerLeft() {}, deliver(l, b) { p.got.push(b.length); }, failed() {}, onSend(f) { p.send = f; }, onEvent() {} };
    if (o.oldBuild !== name) net.quickUp = l => { p.quick.push(l); p.order = (p.order || '') + 'q'; };
    p.enter = host => g.D37JoinP2P.enter({ net }, { game: 'kolesoboy', code: 'ABCDEF' }, { host, toast() {}, meta: host ? { name: 'x', vis: 'open', max: 8 } : null });
  }
  W.run = async ms => { for (const end = W.now + ms; W.now < end;) { W.now += 10; W.q.sort((a, b) => a.at - b.at || a.n - b.n);
    while (W.q.length && W.q[0].at <= W.now) { W.q.shift().f(); await new Promise(r => setImmediate(r)); } await new Promise(r => setImmediate(r)); } };
  W.open = async () => { pages.A.enter(true); await W.run(500); pages.B.enter(false); await W.run(3000); W.sent.length = 0; };
  return Object.assign(W, pages);
}
const old = src.replace("else if (ev.channel && ev.channel.label === 'quick' && canQuick(r)) quick(r, c, ev.channel, false);", '');   // страница, которая быстрого канала не знает
(async () => {
  if (old === src) throw new Error('the old page is not made');
  const say = async W => { for (const [p, n] of [[W.A, 100], [W.B, 200]]) { p.got = []; p.send(p.joined[0], new Uint8Array(n), true); p.send(p.joined[0], new Uint8Array(n + 1), false); } await W.run(300); return W.sent.filter(s => s[2] > 1).map(s => s[1] + s[2]).sort().join(' '); };
  for (const quickFirst of [false, true]) { const W = world({ quickFirst }); await W.open();
    ok(W.quick && W.quick[0].opt.ordered === false && W.quick[0].opt.maxRetransmits === 0 && W.A.order === 'jq' && W.B.order === 'jq', 'быстрый канал встал у обоих, движок узнал о нём после соединения' + (quickFirst ? ' (открылся первым)' : ''), [W.A.order, W.B.order]);
    const s = await say(W); ok(s === 'quick100 quick200 room101 room201' && W.B.got.join() === '100,101' && W.A.got.join() === '200,201', 'что можно терять — по быстрому, верное — по главному, всё дошло', [s, W.A.got, W.B.got]); }
  { const W = world({ lose: 1 }); await W.open(); ok(W.A.quick.length === 1 && W.B.quick.length === 0, 'приветствие потерялось: звонивший ждёт первого слова', [W.A.quick, W.B.quick]);
    W.A.send(W.A.joined[0], new Uint8Array(50), true); await W.run(200); ok(W.B.quick.length === 1 && W.B.got.join() === '50', 'первый же тик хозяина его заменяет', [W.B.quick, W.B.got]); }
  { const W = world({ oldPage: 'A', old }); await W.open(); const s = await say(W); ok(!W.B.quick.length && s === 'room100 room101 room200 room201', 'у хозяина старая страница: всё по главному, ничего не пропало', [s, W.B.quick]); }
  { const W = world({ oldBuild: 'B' }); await W.open(); const s = await say(W); ok(!W.quick && s === 'room100 room101 room200 room201', 'у друга старая сборка движка: быстрого канала нет, всё как раньше', s); }
  { const W = world(); await W.open(); W.quick[0].bufferedAmount = 1e6; W.sent.length = 0; W.B.send(W.B.joined[0], new Uint8Array(9), true); W.B.send(W.B.joined[0], new Uint8Array(8), false); ok(W.sent.map(s => s[1] + s[2]).join() === 'room8', 'канал забит: старый тик не шлём, верное идёт', W.sent);
    W.quick[0].readyState = 'closed'; W.sent.length = 0; W.B.send(W.B.joined[0], new Uint8Array(9), true); ok(W.sent.map(s => s[1] + s[2]).join() === 'room9', 'быстрый закрылся: тики снова по главному', W.sent); }
  console.log(bad ? 'join-quick-test: ' + bad + ' плохо' : 'join-quick-test: всё хорошо'); process.exit(bad ? 1 : 0);
})();
