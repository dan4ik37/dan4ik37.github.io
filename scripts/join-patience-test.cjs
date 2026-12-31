// join-patience-test.cjs — 24.12: вход друга в комнату (js/features/join-p2p.js), когда страница стоит (мир собирается, ПК занят).
// Две страницы с этим файлом, общий ненастоящий канал и ненастоящий WebRTC; часы — свои, поэтому секунда, без браузера и всегда одинаково.
// После стоянки сначала срабатывают сроки, потом читаются письма, которые пришли за это время: худший порядок, так Chrome и делал.
// Запуск из корня сайта: node scripts/join-patience-test.cjs [файл вместо js/features/join-p2p.js]
const fs = require('fs'), path = require('path'), vm = require('vm');
// список игр с комнатами — тот же, что грузит страница (его пишет движок: scripts/make-engine-games.mjs)
const src = fs.readFileSync(path.join(__dirname, '..', 'js/core/engine-games.js'), 'utf8') + '\n' + fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'js/features/join-p2p.js'), 'utf8');
const oldSrc = process.env.OLD ? fs.readFileSync(path.join(__dirname, '..', 'js/core/engine-games.js'), 'utf8') + '\n' + fs.readFileSync(process.env.OLD, 'utf8') : '';
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || !x ? '' : '  ' + JSON.stringify(x))); };
const idle = () => new Promise(r => setImmediate(r));

// линия данных с дорогой и потерями: W.net = { way, loss, again } (мс, доля, через сколько надёжный канал досылает); без W.net — мгновенно
class Wire {
  constructor(W, p, label, o) { Object.assign(this, { W, p, label, sure: !(o && o.maxRetransmits === 0), readyState: 'connecting', held: 0, sent: 0, bytes: 0, bufferedAmount: 0 }); }
  send(b) {
    const W = this.W, o = this.other, d = new Uint8Array(b).slice().buffer, N = W.net || { way: 0, loss: 0, again: 0 }; if (this.readyState !== 'open') throw new Error('not open'); this.sent++; this.bytes += d.byteLength; if (!o) return;
    let at = W.now + N.way; const lost = () => (W.seed = (W.seed * 48271) % 2147483647) / 2147483647 < N.loss;
    if (!this.sure) { if (!lost()) W.post(o.p, () => { if (o.onmessage && o.readyState === 'open') o.onmessage({ data: d }); }, N.way); return; }
    while (lost()) at += N.again; this.held = Math.max(this.held, at); W.post(o.p, () => o.onmessage && o.onmessage({ data: d }), this.held - W.now);
  }
  close() { this.readyState = 'closed'; }
  // линию закрыла не страница, а сеть или браузер: оба конца, со всеми событиями, какие бывают (error, close)
  broken() { for (const q of [this, this.other]) if (q && q.readyState !== 'closed') { q.readyState = 'closed'; if (q.onerror) q.onerror({ error: new Error('OperationError') }); if (q.onclose) q.onclose({}); } }
}
function world(shut) {   // shut: комнаты «Колесобоя» только по приглашению (ROOMS_OPEN)
  const W = { now: 1000, pages: [], chans: new Map(), rtc: { fail: 0, made: 0 }, seed: 12345, net: null };
  W.post = (p, f, ms = 20) => p.mail.push({ at: W.now + ms, f });
  W.page = (name, old) => {   // old — на этой странице прошлая версия сайта (OLD=файл join-p2p.js, с которым она открыта)
    const p = { name, mail: [], timers: new Map(), n: 1, until: 0, log: [], toasts: [], joined: 0 };
    const add = (f, ms, every) => { const id = p.n++; p.timers.set(id, { at: W.now + (+ms || 0), f, every: every ? Math.max(1, +ms || 0) : 0 }); return id; };
    class RTC {
      constructor(cfg) { this.ways = (cfg && cfg.iceServers || []).flatMap(x => x.urls); if (W.crowd && W.crowd(p)) { this.crowded = true; W.post(p, () => this.onicecandidateerror && this.onicecandidateerror({ errorCode: 486 })); } this.connectionState = 'new'; this.other = null; this.nth = (p.pcs || []).filter(x => x.at === W.now).length; this.at = W.now; if (!this.nth) W.rtc.made++; p.pcs = (p.pcs || []).concat(this); }   // nth — соединения, начатые разом (дороги одного звонка): звонок считается один
      createDataChannel(label, o) { const d = new Wire(W, p, label, o); if (o && o.negotiated) { if (o.ordered !== false || o.id !== 100) throw new Error('quick: ' + JSON.stringify(o)); if (p.quick === 'refused') throw new Error('OperationError: no such channel'); this.quick = d; } else this.dc = d; return d; }
      async createOffer() { return { type: 'offer', sdp: 'o' + (RTC.id = (RTC.id || 0) + 1) + name }; }
      async createAnswer() { return { type: 'answer', sdp: 'a' + this.remoteDescription.sdp + '#' + (RTC.id = (RTC.id || 0) + 1) }; }
      async setLocalDescription(d) { this.localDescription = d; W.sdp = W.sdp || {}; W.sdp[d.sdp] = this; if (!this.crowded && !(W.noUdp && !this.ways.some(u => /tcp/.test(u)))) W.post(p, () => this.connectionState !== 'closed' && this.onicecandidate && this.onicecandidate({ candidate: { candidate: 'candidate:1 1 udp 1 1.1.1.1 1 typ relay' } }), this.nth === 2 ? 40 : 200); }   // быстрая дорога — третья
      async setRemoteDescription(d) {
        if (d.type === 'answer' && d.sdp.split('#')[0] !== 'a' + this.localDescription.sdp) throw new Error('answer of another offer');
        this.remoteDescription = d;
        if (d.type !== 'answer') { this.p = p; return; }
        if (W.rtc.fail > 0) { W.rtc.fail--; return; }   // путь не сложился: ни «connected», ни «failed»
        const host = W.sdp[d.sdp]; if (host.crowded || this.crowded || W.noUdp && [host, this].some(x => !x.ways.some(u => /tcp/.test(u)))) return;
        if (host.connectionState === 'closed') return;   // хозяин уже положил трубку
        const me = this, dc = new Wire(W, host.p, 'room'); dc.other = this.dc; this.dc.other = dc;
        const both2 = () => { if (host.quick && me.quick) { host.quick.other = me.quick; me.quick.other = host.quick; } for (const q of [host.quick, me.quick]) if (q && q.p.quick !== 'shut' && q.readyState === 'connecting') { q.readyState = 'open'; if (q.onopen) q.onopen(); } };
        W.post(host.p, () => { host.connectionState = 'connected'; dc.readyState = 'open'; both2(); host.ondatachannel({ channel: dc }); dc.onopen(); }, 60);
        W.post(p, () => { me.connectionState = 'connected'; me.dc.readyState = 'open'; both2(); me.dc.onopen(); }, 60);
      }
      async addIceCandidate() {} close() { this.connectionState = 'closed'; }
    }
    const g = { console, Uint8Array, DataView, URL, Promise, JSON, Math, Object, Array, Map, Set, String, Number, Error,
      setTimeout: (f, ms) => add(f, ms), setInterval: (f, ms) => add(f, ms, true), clearTimeout: id => p.timers.delete(id), clearInterval: id => p.timers.delete(id),
      Date: class extends Date { static now() { return W.now; } }, performance: { now: () => W.now }, location: { hostname: 'x' }, localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null, setItem() {} },
      crypto: require('crypto').webcrypto, RTCPeerConnection: RTC, RTCSessionDescription: Object, JOIN_P2P: true, ...(shut !== undefined && { ROOMS_OPEN: { klet2: true, kolesoboy: !shut } }), d37Err: (w, e) => p.log.push(w + ' ' + (e && e.message)),
      __d37P2PRelayOk: () => true, __d37P2PIce: relay => ({ iceServers: W.turn || [], relay, ok: true }),
      __d37P2PChannel: (ch, key) => { const c = { state: {}, on: { presence: [], broadcast: [] }, p, key, meta: null, open: false }, all = () => W.chans.get(ch) || (W.chans.set(ch, []), W.chans.get(ch));
        const sync = () => { const s = {}; for (const x of all()) if (x.meta) s[x.key] = [x.meta]; for (const x of all()) W.post(x.p, () => { x.state = s; x.on.presence.forEach(f => f()); }); };
        const api = { on(t, f, cb) { c.on[t].push(cb); return api; }, subscribe(cb) { W.post(p, () => { all().push(c); cb('SUBSCRIBED'); sync(); }, 40); return api; }, presenceState: () => c.state,
          async track(m) { c.meta = m; sync(); }, async untrack() { c.meta = null; sync(); }, unsubscribe() { W.chans.set(ch, all().filter(x => x !== c)); sync(); },
          async send(m) { for (const x of all()) if (x !== c && !(W.lose && W.lose(m.payload))) W.post(x.p, () => x.on.broadcast.forEach(f => f({ payload: JSON.parse(JSON.stringify(m.payload)) }))); } };
        return api; } };
    g.window = g; g.globalThis = g; vm.createContext(g); vm.runInContext(old ? oldSrc : src, g);
    p.g = g; p.P = g.D37JoinP2P;
    // группа перед игрой — js/features/join.js поверх того же канала
    p.group = () => { g.JOIN_ON = true; g.document = { readyState: 'loading', addEventListener() {}, querySelectorAll: () => [], getElementById: () => null, body: { appendChild(x) { p.toasts.push(x.textContent); } }, createElement: () => ({ setAttribute() {}, remove() {}, append() {}, appendChild() {}, addEventListener() {}, classList: { add() {} } }) }; g.D37Route = { go: h => { p.went = h; } }; g.__d37PartyChannel = (id, k) => g.__d37P2PChannel('party-' + id, k);
      vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/features/join.js'), 'utf8'), g); return g.D37Join; };
    p.h = { net: { ok: () => true, host() {}, join() { p.joined++; }, peerJoined(l) { p.link = l; }, peerLeft() {}, deliver(l, b) { p.got.push([W.now, b]); }, failed() {}, onSend(f) { p.send = (b, loose) => f(p.link, b, loose); }, onEvent(f) { p.ev = f; } } }; p.got = []; p.up = [];
    p.knows = () => { p.h.net.quickUp = l => p.up.push([l, p.link]); };   // сборка движка, которая помечает кадры, что можно терять (d37-net party.rs)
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
  { const W = world(), A = W.page('A'), B = W.page('B'); A.enter(true); await W.run(500); W.lose = d => { if (d.t === 'offer' && !W.once) { W.once = 1; A.stand(11850); } return false; }; B.enter(false); await W.run(20000);
    ok(both(A, B) && W.rtc.made === 2, 'ответ хозяина пришёл на последней секунде: тот же звонок доведён до конца, без второго', [A.see(), B.see(), W.rtc.made]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); W.rtc.fail = 1; A.enter(true); await W.run(500); B.enter(false); await W.run(30000);
    ok(both(A, B) && B.joined === 1, 'первое соединение не сложилось: страница пробует ещё раз сама', [A.see(), B.see(), W.rtc.made]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); let k = 0; W.lose = d => d.t === 'knock' && k++ === 0; A.enter(true); await W.run(500); B.enter(false); await W.run(14000);
    ok(both(A, B), 'первый «тук-тук» потерялся в канале: стучимся ещё', [A.see(), B.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); W.rtc.fail = 99; A.enter(true); await W.run(500); B.enter(false); await W.run(90000);
    const t = B.toasts.join(' | '); ok(B.see().cause === 'ice' && W.rtc.made <= 6 && /Сеть не пропустила/.test(t), 'пути нет совсем: не больше трёх попыток, потом честная причина', [B.see(), W.rtc.made, t]); }
  // ── места на посреднике (27.12) ──
  const TURN = [{ urls: ['stun:t:1'] }, { urls: ['turn:t:1?transport=udp', 'turn:t:1?transport=tcp'], username: 'u', credential: 'c' }], ways = p => p.pcs.filter(x => !x.nth).map(x => x.ways.filter(u => /^turn/.test(u)).length).join();
  { const W = world(), A = W.page('A'), B = W.page('B'); W.turn = TURN; A.enter(true); await W.run(500); B.enter(false); await W.run(3000);
    ok(both(A, B) && ways(A) === '1' && ways(B) === '1', 'через посредника: каждый конец просит одно место, а не два', [ways(A), ways(B), B.see()]);
    const live = p => p.pcs.filter(x => x.connectionState !== 'closed').map(x => x.nth).join(); ok(live(A) === '2' && live(B) === '2', 'из начатых разом дорог осталась самая быстрая, остальные отдали места', [live(A), live(B)]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); W.turn = TURN; W.noUdp = true; A.enter(true); await W.run(500); B.enter(false); await W.run(30000);
    ok(both(A, B) && ways(A) === '1,2' && ways(B) === '1,2', 'udp не проходит: второй звонок просит и tcp, у обоих', [ways(A), ways(B), B.see()]); }
  for (const who of ['друга', 'хозяина']) { const W = world(), A = W.page('A'), B = W.page('B'), X = who === 'друга' ? B : A; W.turn = TURN; W.crowd = p => p === X && W.now < 60000; A.enter(true); await W.run(500); B.enter(false); await W.run(100000);
    ok(both(A, B), 'у посредника минуту не было мест для ' + who + ': место освободилось, друг вошёл сам', [A.see(), B.see(), W.rtc.made]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); W.turn = TURN; W.crowd = p => p === A; A.enter(true); await W.run(500); B.enter(false); await W.run(240000);
    ok(B.see().cause === 'crowd' && W.rtc.made <= 16 && /посредник сейчас занят/.test(B.toasts.join()), 'мест так и нет: не больше восьми попыток, и сказано, что занят посредник', [B.see(), W.rtc.made, B.toasts]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); W.lose = d => d.t === 'knock'; A.enter(true); await W.run(500); B.enter(false); await W.run(18000); const early = B.see().cause; await W.run(5000);
    ok(!early && B.see().cause === 'timeout', 'хозяин молчит: через 20 с так и сказано', [early, B.see()]); }
  { const W = world(), B = W.page('B'); B.enter(false); await W.run(7000); const early = B.see().cause; await W.run(3000);
    ok(!early && B.see().cause === 'missing' && !B.joined && B.toasts.length === 1, 'комнаты нет: через 8 с так и сказано', [early, B.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); W.rtc.fail = 99; A.enter(true); await W.run(500); B.enter(false); await W.run(3000); B.P.leave(); const made = W.rtc.made; await W.run(40000);
    ok(W.rtc.made === made && !B.see().cause, 'вышел сам, пока соединялись: больше никто не звонит', [made, W.rtc.made, B.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); A.enter(true); await W.run(500); B.enter(false); await W.run(3000); B.P.leave(); await W.run(9000); B.enter(false); await W.run(3000);
    ok(both(A, B), 'вышел и вернулся: снова в комнате', [A.see(), B.see()]); }
  // ── вторая линия: потерянный пакет не держит матч ──
  // обе страницы шлют кадр каждые 100 мс, как «Колесобой»; out — [пришло всё, по порядку и один раз; самая долгая дорога; сколько кадров шли дольше 200 мс]
  async function talk(net, o = {}) {
    const W = world(), A = W.page('A'), B = W.page('B'); if (o.old) (o.old === 'A' ? A : B).g.JOIN_QUICK = false; for (const [p, k] of [[A, 'A'], [B, 'B']]) if (o.no && o.no.includes(k)) p.quick = o.how; A.enter(true); await W.run(500); B.enter(false); await W.run(3000);
    W.net = net; const born = [[], []], frame = (who, k) => { const n = o.big && k % 7 === 3 ? 700 : 30 + k * 13 % 90, b = new Uint8Array(n); b[0] = who; new DataView(b.buffer).setUint32(1, k, true); for (let i = 5; i < n; i++) b[i] = (k * 31 + i) & 255; return b; };
    for (let k = 0; k < (o.n || 600); k++) { for (const [i, p] of [[0, A], [1, B]]) for (let j = 0; j < (o.row || 1); j++) { p.send(frame(i, born[i].length)); born[i].push(W.now); } if (o.at) o.at(k, W, A, B); await W.run(100); }
    await W.run(o.stood || 5000); let worst = 0, slow = 0; const whole = [[A, 1], [B, 0]].every(([p, from]) => p.got.length === born[from].length && p.got.every(([at, b], k) => { const ms = at - born[from][k]; worst = Math.max(worst, ms); if (ms > 200) slow++; return Buffer.compare(Buffer.from(b), Buffer.from(frame(from, k))) === 0; }));
    const quick = [A, B].map(p => p.pcs.filter(x => x.quick).reduce((s, x) => s + x.quick.sent, 0)), room = [A, B].map(p => p.P.state().conns[0]); return { whole, worst, slow, quick, room, W, A, B };
  }
  const far = { way: 90, loss: 0.03, again: 433 };
  { const x = await talk(far), y = await talk(far, { old: 'B' }), z = await talk(far, { old: 'A' });
    console.log('    90 мс и 3 % потерь, 1200 кадров: самый долгий ' + x.worst + ' мс, дольше 200 мс — ' + x.slow + '; со старой страницей ' + y.worst + ' мс и ' + y.slow);
    ok(x.whole && x.worst <= 250 && x.slow <= 4 && x.room.every(c => c.two && c.saved > 5), 'с потерями: всё пришло по порядку и по одному разу, ничего не ждали', [x.whole, x.worst, x.slow, x.room]);
    for (const [who, q] of [['друга', y], ['хозяина', z]]) ok(q.whole && !q.quick[0] && !q.quick[1] && q.worst > 400, 'у ' + who + ' старая страница: всё приходит, вторая линия молчит', [q.whole, q.quick, q.worst]); }
  { const x = await talk({ way: 90, loss: 0.25, again: 433 }, { big: true, row: 3 }); ok(x.whole, 'потери 25 %, длинные кадры между короткими, по три сразу: всё по порядку и по одному разу', [x.whole, x.worst, x.A.got.length, x.B.got.length]); }
  { const x = await talk(far, { at: (k, W, A, B) => { if (k === 100) B.stand(10000); if (k === 300) A.stand(10000); }, stood: 9000 }); ok(x.whole, 'страницы стояли по 10 с: ничего не потеряно и не повторено', [x.whole, x.A.got.length, x.B.got.length]); }
  { const junk = [[], [1], [1, 0, 0, 0, 0, 5], [1, 255, 255, 255, 255, 1, 1, 0, 9], [1, 0, 0, 0, 0, 200, 255, 255, 1], [2, 0, 0, 0, 0, 1, 1, 0, 7]];
    const x = await talk(far, { at: (k, W, A, B) => { if (k % 5 === 0) A.pcs.find(x => x.quick).quick.onmessage({ data: new Uint8Array(junk[k / 5 % junk.length]).buffer }); } }); ok(x.whole, 'битые и чужие пакеты второй линии — мимо, матч цел', [x.whole, x.A.got.length]); }
  { const x = await talk({ way: 20, loss: 0, again: 0 }), kb = x.A.pcs.find(x => x.quick).quick.bytes / 60 / 1024; console.log('    вторая линия стоит ' + kb.toFixed(1) + ' КБ/с на друга, ' + Math.round(x.quick[0] / 60) + ' пакетов/с'); ok(x.whole && x.worst <= 40 && kb < 12, 'без потерь: ничего не медленнее, расход мал', [x.worst, kb]); }
  // ── второй линии нет или она умерла на ходу (старый Safari, строгий посредник): матч идёт по одной первой, только медленнее ──
  const alone = (x, was) => x.whole && x.worst > 400 && both(x.A, x.B) && x.W.rtc.made === 2 && !x.A.log.length && !x.B.log.length && x.room.every(c => c.open) && (was ? x.room.every(c => !c.two) : true);
  const tell = x => [x.whole, x.worst, x.W.rtc.made, x.room, x.A.see(), x.B.see(), x.A.log.concat(x.B.log).slice(0, 3)];
  for (const [how, name] of [['refused', 'браузер отказал во второй линии'], ['shut', 'вторая линия так и не открылась']]) for (const [no, who] of [['A', 'у хозяина'], ['B', 'у друга'], ['AB', 'у обоих']]) {
    const x = await talk(far, { how, no }); ok(alone(x) && x.room.some(c => !c.two), name + ' ' + who + ': всё пришло по порядку по первой, соединение то же', tell(x)); }
  { const x = await talk(far, { at: (k, W, A, B) => { if (k === 0) for (const p of [A, B]) p.pcs.find(x => x.quick).quick.other = null; } }); ok(alone(x), 'вторая линия открыта, но не доносит ничего: матч идёт по первой', tell(x)); }
  for (const [at, big] of [[1, false], [300, false], [300, true]]) { const x = await talk(far, { big, row: big ? 3 : 1, at: (k, W, A) => { if (k === at) A.pcs.find(x => x.quick).quick.broken(); } });
    ok(alone(x, true) && x.quick.every(n => n > 0 && n < (big ? 1400 : 700)), 'вторая линия закрылась на кадре ' + at + (big ? ', длинные кадры и по три сразу' : '') + ': ничего не потеряно и не повторено, звонить заново не стали', [x.quick, ...tell(x)]); }
  { const x = await talk(far, { at: (k, W, A) => { if (k === 300) A.pcs.find(x => x.quick).quick.close(); } }); ok(alone(x) && x.room.some(c => !c.two), 'вторая линия закрылась только у хозяина: друг этого не заметил, матч цел', tell(x)); }
  { const x = await talk(far, { at: (k, W, A) => { if (k === 300) A.pcs.find(x => x.quick).quick.send = () => { throw new Error('OperationError: send queue is full'); }; } }); ok(x.whole && both(x.A, x.B) && !x.A.log.length, 'вторая линия не принимает пакеты: ошибка наружу не выходит, матч цел', tell(x)); }
  { const x = await talk(far, { at: (k, W, A, B) => { if (k === 300) { A.pcs.find(x => x.quick).quick.broken(); B.stand(10000); } }, stood: 9000 }); ok(x.whole && both(x.A, x.B), 'вторая линия закрылась, и страница друга встала на 10 с: ничего не потеряно', tell(x)); }
  // ── кадры, которые можно терять (движок помечает их сам, NET_ENGINE §5): только второй линией, без очереди ──
  async function loose(o = {}) { const W = world(), A = W.page('A'), B = W.page('B'); for (const [p, k] of [[A, 'A'], [B, 'B']]) { if (!o.oldBuild || o.oldBuild !== k) p.knows(); if (o.oldPage === k) p.g.JOIN_QUICK = false; }
    A.enter(true); await W.run(500); B.enter(false); if (o.deaf) W.net = { way: 0, loss: 1, again: 0 }; await W.run(o.deaf ? 400 : 3000); W.net = null; if (o.deaf) await W.run(2000); return { W, A, B }; }
  const bytes = (n, k) => new Uint8Array(n).fill(k);
  { const { W, A, B } = await loose(); ok(A.up.length === 1 && B.up.length === 1 && A.up[0][0] === A.link && B.up[0][0] === B.link, 'движок умеет терять у обоих: о линии сказано по разу и после соединения', [A.up, B.up, A.link, B.link]);
    A.got.length = B.got.length = 0; for (const p of [A, B]) { p.send(bytes(100, 7), true); p.send(bytes(101, 8), false); } await W.run(300);
    ok([A, B].every(p => p.got.map(g => g[1].length + ':' + g[1][0]).sort().join() === '100:7,101:8'), 'и тот, что можно терять, и верный дошли по одному разу и целыми', [A.got, B.got].map(l => l.map(g => g[1].length)));
    W.net = { way: 50, loss: 0, again: 0 }; B.got.length = 0; const held = B.pcs.find(x => x.quick).dc.other; held.held = W.now + 900; A.send(bytes(700, 1), false); A.send(bytes(30, 2), true); await W.run(200); const early = B.got.map(g => g[1][0]).join(); await W.run(1500);
    ok(early === '2' && B.got.map(g => g[1][0]).join() === '2,1', 'верный кадр застрял на 0,9 с: тот, что можно терять, его не ждёт', [early, B.got.map(g => g[1][0])]);
    W.net = null; B.got.length = 0; A.pcs.find(x => x.quick).quick.bufferedAmount = 1e6; A.send(bytes(9, 3), true); A.send(bytes(8, 4), false); await W.run(300); ok(B.got.map(g => g[1].length).join() === '8', 'линия забита: старый кадр не шлётся, верный дошёл', B.got.map(g => g[1].length)); A.pcs.find(x => x.quick).quick.bufferedAmount = 0;
    B.got.length = 0; A.pcs.find(x => x.quick).quick.broken(); A.send(bytes(9, 5), true); A.send(bytes(8, 6), false); await W.run(300); ok(B.got.map(g => g[1].length).join() === '9,8' && both(A, B), 'вторая линия закрылась: и эти кадры идут по первой', B.got.map(g => g[1].length)); }
  { const { W, A, B } = await loose({ deaf: true }), was = [A.up.length, B.up.length]; for (const p of [A, B]) p.send(bytes(20, 1), false); await W.run(300); ok(was.join() === '0,0' && A.up.length === 1 && B.up.length === 1, '«слышно?» потерялось у обоих: его заменил первый же пакет', [was, A.up, B.up]); }
  for (const [o, name] of [[{ oldBuild: 'A' }, 'у хозяина сборка, которая терять не умеет'], [{ oldBuild: 'B' }, 'у друга сборка, которая терять не умеет'], [{ oldPage: 'A' }, 'у хозяина старая страница'], [{ oldPage: 'B' }, 'у друга старая страница']]) {
    const { W, A, B } = await loose(o); A.got.length = B.got.length = 0; for (const p of [A, B]) { p.send(bytes(50, 1), true); p.send(bytes(51, 2), false); } await W.run(300);
    ok(!A.up.length && !B.up.length && [A, B].every(p => p.got.map(g => g[1].length).join() === '50,51'), name + ': всё по первой и по порядку', [A.up, B.up, A.got.length, B.got.length]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); A.knows(); B.knows(); A.enter(true); await W.run(500); B.enter(false); await W.run(3000); W.net = far; let k = 0; A.got.length = B.got.length = 0;
    for (; k < 300; k++) { for (const p of [A, B]) { p.send(Uint8Array.of(1, k & 255, k >> 8), true); if (k % 3 === 0) p.send(Uint8Array.of(9, k & 255, k >> 8), false); } await W.run(100); } await W.run(3000);
    const of = (p, x) => p.got.filter(g => g[1][0] === x).map(g => g[1][1] + g[1][2] * 256); ok([A, B].every(p => { const s = of(p, 9), l = of(p, 1); return s.length === 100 && s.every((v, i) => v === i * 3) && l.length > 270 && l.length < 300 && new Set(l).size === l.length; }), 'вперемешку при 3 % потерь: верные все и по порядку, остальных пропало немного и ни один не пришёл дважды', [A, B].map(p => [of(p, 9).length, of(p, 1).length])); }
  // ── комнаты только по приглашению ──
  const U = c => c.repeat(8) + '-0000-4000-8000-' + c.repeat(12), who = (p, u, l, fr) => { p.g.__d37P2PUid = () => u; p.g.D37Phone = { friends: async () => ({ list: fr || [] }), blocks: typeof l === 'function' ? l : async () => new Set(l) }; };
  const pals = (A, B, C) => { who(A, U('a'), [], [U('b')]); who(B, U('b'), [], [U('a')]); who(C, U('c'), [], []); };
  const public_ = W => JSON.stringify((W.chans.get('p2plobby') || []).map(x => [x.meta, x.state]));
  for (const vis of ['open', 'friends', 'code']) { const W = world(true), A = W.page('A'), B = W.page('B'), C = W.page('C'); pals(A, B, C); A.enter(true, vis); await W.run(500); const l = await C.list('kolesoboy'), all = await C.list(''); B.enter(false); await W.run(3000);
    ok(both(A, B) && l.length === 0 && all.length === 0 && !/ABCDEF/.test(public_(W)), 'по приглашению, создана как «' + vis + '»: друг с кодом внутри, чужой её не видит, кода в общем канале нет', [A.see(), B.see(), l, public_(W)]);
    if (vis === 'open') ok(A.P.lobby.mine.vis === 'code' && B.see().links === 1, '«для всех» у хозяина стало «по коду»', A.P.lobby.mine); }
  { const W = world(true), B = W.page('B'); const l0 = await B.list('kolesoboy'); W.chans.get('p2plobby').push({ p: B, key: 'old', state: {}, on: { presence: [], broadcast: [] }, meta: { code: 'ABCDEF', game: 'kolesoboy', host: 'oldpage12345', name: 'чужой', vis: 'open', n: 1, max: 8, ages: 'all', v: '', ch: 'stable', at: 5 } });
    B.P.lobby.ch.track(null); await W.run(200); const l = await B.list('kolesoboy'), seen = /oldpage12345/.test(public_(W)); B.enter(false); await W.run(9000);
    ok(seen && l0.length === 0 && l.length === 0 && B.see().cause === 'missing', 'запись «для всех» от старой или чужой страницы: не в списке, и по коду к ней не войти', [seen, l, B.see()]); }
  { const W = world(true), A = W.page('A'), B = W.page('B'), C = W.page('C'); A.enter(true, 'open', 'klet2'); await W.run(500); const l = await C.list('klet2'); B.enter(false, 'open', 'klet2'); await W.run(3000);
    ok(both(A, B) && l.length === 1 && l[0].code === 'ABCDEF' && l[0].vis === 'open', '«Клеточки» рядом — как раньше: в списке и открыты всем', [l, B.see()]); }
  for (const vis of ['friends', 'code']) { const W = world(true), A = W.page('A'), B = W.page('B'), C = W.page('C'); pals(A, B, C); A.enter(true, vis, 'klet2'); await W.run(500); const l = await C.list('klet2'); B.enter(false, vis, 'klet2'); await W.run(3000);
    ok(both(A, B) && l.length === 0 && !/ABCDEF/.test(public_(W)), '«Клеточки», комната «' + vis + '»: друг с кодом внутри, кода в общем канале нет', [l, B.see(), public_(W)]); }
  { const W = world(true), A = W.page('A'), C = W.page('C'); A.enter(true, 'open', 'klet2'); await W.run(500); const was = /ABCDEF/.test(public_(W)); A.P.meta({ vis: 'code' }); await W.run(9000); const l = await C.list('klet2');
    ok(was && !/ABCDEF/.test(public_(W)) && l.length === 0, '«Клеточки»: хозяин закрыл открытую комнату — её код из общего канала ушёл', [was, public_(W)]); A.P.meta({ vis: 'open' }); await W.run(9000); ok((await C.list('klet2')).length === 1, '… и открыл снова — она опять в списке'); }
  { const W = world(true), A = W.page('A'), B = W.page('B'); W.lose = d => d.t === 'who' || d.t === 'here'; A.enter(true, 'open', 'klet2'); await W.run(500); B.enter(false, 'open', 'klet2'); await W.run(3000); ok(both(A, B), '«Клеточки», хозяин со старой страницей (на «who» молчит): найден по списку', [B.see()]); }
  for (const who of ['друга', 'хозяина']) for (const from of ['who', 'here']) { const W = world(true), A = W.page('A'), B = W.page('B'); A.enter(true); await W.run(500); let stood = false;
    W.lose = d => { if (d.t === from && !stood) { stood = true; (who === 'друга' ? B : A).stand(who === 'друга' ? 14000 : 6000); } return false; };
    B.enter(false); await W.run(24000); ok(both(A, B), 'по приглашению, страница ' + who + ' стояла на «' + from + '»: друг в комнате', [A.see(), B.see()]); }
  { const W = world(true), A = W.page('A'), B = W.page('B'); let k = 0; W.lose = d => d.t === 'who' && k++ < 2; A.enter(true); await W.run(500); B.enter(false); await W.run(9000); ok(both(A, B), 'по приглашению, два вопроса «кто хозяин» потерялись: спрошено ещё', [A.see(), B.see()]); }
  { const W = world(true), B = W.page('B'); B.enter(false); await W.run(7000); const early = B.see().cause; await W.run(3000); ok(!early && B.see().cause === 'missing', 'по приглашению, хозяина нет: через 8 с так и сказано', [early, B.see()]); }
  // ── чёрный список: свой у каждой страницы, uid другой стороны приходит в «info» и «offer» ──
  { const W = world(), A = W.page('A'), B = W.page('B'), C = W.page('C'); who(A, U('a'), [U('b')]); who(B, U('b'), []); who(C, U('c'), []); A.enter(true); await W.run(500); B.enter(false); C.enter(false); await W.run(30000);
    ok(A.see().links === 1 && B.see().links === 0 && C.see().links === 1, 'заблокированный хозяином не вошёл, другой вошёл', [A.see(), B.see(), C.see()]);
    ok(B.see().cause && B.see().cause !== 'blocked' && !/чёрн/.test(B.toasts.join()), '… и ему не сказано, что он заблокирован', [B.see(), B.toasts]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); who(A, U('a'), []); who(B, U('b'), [U('a')]); A.enter(true); await W.run(500); B.enter(false); await W.run(30000);
    ok(A.see().links === 0 && B.see().cause === 'blocked' && /чёрном списке/.test(B.toasts.join()), 'хозяин заблокирован мной: не вхожу, и сказано почему', [A.see(), B.see(), B.toasts]);
    let q; B.P.quick('kolesoboy').then(x => { q = x; }); await W.run(1000); ok(q && q.fresh, '… и «Быстрая игра» в его комнату больше не ведёт', q); }
  { const W = world(), A = W.page('A'), B = W.page('B'); who(A, U('a'), () => new Promise(() => {})); who(B, U('b'), []); A.enter(true); await W.run(500); B.enter(false); await W.run(9000);
    ok(both(A, B), 'список заблокированных так и не пришёл: друг не ждёт вечно', [A.see(), B.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'); who(A, U('a'), [U('b')]); who(B, '', []); A.enter(true); await W.run(500); B.enter(false); await W.run(3000);
    ok(both(A, B), 'гость без входа в аккаунт: узнать его нельзя, входит', [A.see(), B.see()]); }
  // ── кого пускает комната: решает страница хозяина, доступ меняется прямо в игре (25.12) ──
  { const W = world(), A = W.page('A'), B = W.page('B'), C = W.page('C'), D = W.page('D'); pals(A, B, C); A.enter(true, 'friends'); await W.run(500); B.enter(false); C.enter(false); D.enter(false); await W.run(9000);
    ok(A.see().links === 1 && B.see().links === 1 && C.see().links === 0 && C.see().cause === 'friends' && D.see().cause === 'friends', '«только друзья»: друг вошёл, чужой с кодом и гость без входа — нет, и сказано почему', [A.see(), B.see(), C.see(), D.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'), C = W.page('C'); pals(A, B, C); A.enter(true, 'open'); await W.run(500); B.enter(false); await W.run(3000); const l0 = await C.list('kolesoboy');
    A.P.meta({ vis: 'closed' }); await W.run(1000); const l1 = await C.list('kolesoboy'), in1 = B.see().links; C.enter(false); await W.run(9000); const c1 = C.see();
    B.P.leave(); await W.run(1000); B.enter(false); await W.run(9000); const back = B.see().links;
    C.P.leave(); A.P.meta({ vis: 'open' }); await W.run(1000); const l2 = await C.list('kolesoboy'); C.enter(false); await W.run(9000);
    ok(l0.length === 1 && l1.length === 0 && in1 === 1, 'закрыл комнату во время игры: из списка ушла за секунду, кто внутри — остался', [l0, l1, in1]);
    ok(c1.links === 0 && c1.cause === 'shut', '… новый не вошёл, и сказано почему', c1);
    ok(back === 1, '… свой вышел и вернулся в закрытую', B.see()); ok(l2.length === 1 && C.see().links === 1, '… открыл снова: она в списке, новый вошёл', [l2, C.see()]); }
  { const W = world(), A = W.page('A'), B = W.page('B'), C = W.page('C'); pals(A, B, C); A.enter(true, 'open'); await W.run(500); B.enter(false); C.enter(false); await W.run(3000);
    A.P.putOut(B.P.tag); await W.run(2000); const out = B.see(); B.P.leave(); B.enter(false); await W.run(9000); const again = B.see(); A.P.newMatch(); B.P.leave(); await W.run(500); B.enter(false); await W.run(9000);
    ok(out.links === 0 && out.cause === 'out' && C.see().links === 1, 'убрали из матча: вышел только он и знает почему', [out, C.see()]);
    ok(again.links === 0 && again.cause === 'out' && B.see().links === 1, '… в этот матч не вернулся, в следующий вошёл', [again, B.see()]); }
  // ── комната ожидания: «готов», команда, план ведущего ──
  { const W = world(false), A = W.page('A'), B = W.page('B'), C = W.page('C'), D = W.page('D'); pals(A, B, C); who(D, U('d'), [], []); const a = A.group(), b = B.group(), c = C.group(); let calls = 0;
    const P = j => j.state.party, mem = (j, k) => (P(j) ? P(j).members : []).find(x => x.k === k) || {};
    const id = a.partyNew(); const off = b.partyOn(() => calls++); a.partySet({ plan: { game: 'klet2', map: 2, vis: 'open', max: 3, opts: { bots: 4, 'x y': 1 } } }); await W.run(500); b.partyJoin(id, false); await W.run(1500);
    b.partySet({ ready: true, team: 1, look: 'buggy' }); await W.run(400); const kb = P(b).key, m = mem(a, kb);
    ok(m.ready && m.team === 1 && m.look === 'buggy' && calls > 1, 'группа: «готов», команду и героя ведущий видит сразу', [m, calls]);
    ok(P(b).plan && P(b).plan.map === '2' && P(b).plan.max === 3 && JSON.stringify(P(b).plan.opts) === '{"bots":4}', '… план ведущего — у всех, лишнее из него выброшено', P(b).plan);
    ok(!b.partySet({ plan: { game: 'worms' } }) && P(a).plan.game === 'klet2', '… план меняет только ведущий');
    await W.run(9000); const l = await D.list('klet2'); let q; D.P.quick('klet2').then(x => { q = x; }); await W.run(1000);
    ok(l.length === 1 && l[0].wait && l[0].party === id && l[0].players === 2 && l[0].map === '2' && q && q.party === id, 'группа «для всех» видна в списке, «Быстрая игра» ведёт в неё', [l, q]);
    a.partySet({ plan: { vis: 'friends' } }); await W.run(9000); ok((await D.list('klet2')).length === 0, '… стала «для друзей» — из списка ушла');
    c.partyJoin(id, false); await W.run(3000); ok(!P(c) && /друзья/.test(C.toasts.join()) && P(a).members.length === 2 && P(b), '… чужого не пустила и сказала почему, свои на месте', [C.toasts, P(a).members]);
    a.partySet({ plan: { map: 1 } }); await W.run(500); ok(!mem(a, kb).ready && mem(a, kb).team === null, 'другая карта: «готов» нажимают заново', mem(a, kb));
    off(); const was = calls; b.partySet({ ready: true }); await W.run(500); ok(calls === was && mem(a, kb).ready, 'отписался — больше не зовут', [was, calls]); }
  // ── сайт обновился, а у кого-то открыта прошлая страница: OLD=<прошлый join-p2p.js> node scripts/join-patience-test.cjs ──
  if (oldSrc) {
    for (const h of [0, 1]) for (const game of ['klet2', 'kolesoboy']) { const W = world(true), A = W.page('A', !!h), B = W.page('B', !h); A.enter(true, 'open', game); await W.run(500); B.enter(false, 'open', game); await W.run(9000); const first = both(A, B); B.P.leave(); await W.run(3000); B.enter(false, 'open', game); await W.run(9000);
      const l = await W.page('C', !h).list(game); ok(first && both(A, B) && l.length === (game === 'klet2' ? 1 : 0), 'старая страница у ' + (h ? 'хозяина' : 'друга') + ', ' + game + ': вошёл, вышел, вернулся; чужие видят комнату, только если они открыты', [first, A.see(), B.see(), l]); }
    { const W = world(), A = W.page('A'), B = W.page('B', true), C = W.page('C', true), D = W.page('D', true); pals(A, B, C); A.enter(true, 'friends'); await W.run(500); for (const p of [B, C, D]) p.enter(false); await W.run(30000);
      ok(both(A, B) && !C.see().links && !D.see().links && C.see().cause && D.see().cause && A.see().links === 1, '«только друзья», все гости со старыми страницами: друг вошёл, чужой и гость без входа — нет', [A.see(), B.see(), C.see(), D.see()]); }
    { const W = world(), A = W.page('A'), B = W.page('B', true); who(A, U('a'), [U('b')]); who(B, U('b'), []); A.enter(true); await W.run(500); B.enter(false); await W.run(30000); ok(!A.see().links && !B.see().links && B.see().cause, 'заблокированный со старой страницей не вошёл', [A.see(), B.see()]); }
    { const W = world(), A = W.page('A', true), B = W.page('B'); who(A, U('a'), []); who(B, U('b'), [U('a')]); A.enter(true); await W.run(500); B.enter(false); await W.run(30000); ok(!B.see().links && B.see().cause === 'blocked', 'хозяин со старой страницей у меня в чёрном списке: не вхожу', B.see()); }
    for (const vis of ['closed', 'code', 'friends']) { const W = world(), A = W.page('A'), B = W.page('B', true), C = W.page('C'); pals(A, B, C); A.enter(true, 'open'); await W.run(500); B.enter(false); await W.run(3000); A.P.meta({ vis }); await W.run(9000); const l0 = await C.list('kolesoboy'); B.P.leave(); await W.run(500); B.enter(false); await W.run(9000); const back = B.see().links;
      A.P.leave(); B.ev({ ev: 'role', role: 'host' }); await W.run(9000); const l = await C.list('kolesoboy'); ok(!l0.length && back === 1 && !l.length, 'комнату сделали «' + vis + '»: друг со старой страницей вернулся; хозяин ушёл, комната у него — в общий список она не попала', [l0, back, l]); }
  }
  console.log(bad ? 'join-patience-test: ' + bad + ' плохо' : 'join-patience-test: всё хорошо'); process.exit(bad ? 1 : 0);
})();
