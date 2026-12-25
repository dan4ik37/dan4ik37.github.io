// site-voice (owner 03.12 «Не видно, кто в войсе сидит, хотя есть»): who is inside each voice channel of the site server, live,
// in real headless Chrome (no npm, downloads denied). Login is faked inside the page; every voice RPC (cv_pass / cv_check /
// cv_ping / cv_ping2 / cv_leave / cv_who / site_voice_list / cam_me) goes to a LOCAL fake server that copies the SQL rules of
// community.sql (voice_here, 75 s freshness) — nothing is written to the production database. Signalling: real Supabase Realtime on a
// random test topic (as t169-e2e); TURN: the real relay (kids realm = address hidden = relay only), so "they hear each other" is real.
//  (1) A (PC, dark) and B (phone, light) join «Общий» through the real buttons and connect;
//  (2) both see each other under «Общий» in the channel list; C (PC, light, signed in, not in voice) sees both within seconds;
//  (3) G (phone, guest) sees how many are inside; P (phone, signed in) has only 📱 «Сообщества» open on the home page — sees names too;
//  (4) B leaves — A and C see it fast; when cv_who fails C still sees the count; (5) the call bar: drag, remember, collapse («–», long
//  press), tap opens the call screen, keyboard, default place on the site off the chat header / composer; (6) polling stops when the
//  channel list is not on screen; a flood of «vh» hints costs each viewer at most one site_voice_list per 5 s; (7) the bar in a REAL
//  engine game (/hub/play, phone landscape, safe-area insets).
// MODE=repro — only the owner's case (P: 📱 «Сообщества» opened before people join), works on the old site too (SITE_DIR=<main>).
// Run from the site root: node scripts/voice-e2e.cjs   (CHROME=…, PYTHON=…, SHOTS=<dir> for screenshots, TAG=before|after, MODE=repro)
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), http = require('http'), { spawn } = require('child_process');
const SITE = path.resolve(process.env.SITE_DIR || path.join(__dirname, '..'));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TMP = process.env.D37_TMP || (fs.existsSync('M:/d37/claude-tmp') ? 'M:/d37/claude-tmp/site-voice' : os.tmpdir());
const SHOTS = process.env.SHOTS || '', TAG = process.env.TAG || 'run';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, n = 0;
const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++; return c; };
const freePort = () => new Promise(res => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
async function startSite(){
  if (process.env.BASE) return { base: process.env.BASE.replace(/\/$/, ''), stop(){} };
  const port = await freePort();
  const py = spawn(process.env.PYTHON || 'python', [path.join(SITE, 'scripts/serve.py'), String(port)], { cwd: SITE, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/`); if (r.ok) break; } catch (e) {} await sleep(150); }
  return { base: `http://127.0.0.1:${port}`, stop(){ try { py.kill(); } catch (e) {} } };
}

// ── local fake of the voice part of community.sql (ч. 15/16/18): voice_here, cv_pass, cv_check, cv_ping(2), cv_leave, cv_who, site_voice_list ──
const TTL = 75000, SITE_V = [{ id: 0, name: 'Общий', position: 0, limit: 0 }, { id: -1, name: 'Игра', position: 1, limit: 0 }, { id: -2, name: 'Тихий', position: 2, limit: 0 }];
const vh = new Map(), calls = [], WHOFAIL = new Set();   // key ch|uid → { ch, uid, nick, seen }; WHOFAIL — uids whose cv_who errors
const fresh = ch => [...vh.values()].filter(r => r.ch === ch && Date.now() - r.seen < TTL).sort((a, b) => a.seen0 - b.seen0);
function fakeRpc(name, uid, nick, a, tag){
  calls.push([name, uid ? uid.slice(0, 4) : 'anon', a?.p_channel]);
  const ch = Number(a?.p_channel || 0);
  if (name === 'site_voice_list') return { ok: true, can: false, cap: 6, channels: SITE_V.map(c => ({ ...c, max: 6, n: fresh(c.id).length })) };
  if (!uid) return { __err: { code: '42501', message: 'permission denied for function ' + name } };
  if (name === 'cam_me') return { cam: false };
  if (name === 'cv_pass') {
    if (ch < 0 && !SITE_V.some(c => c.id === ch)) return { ok: false, reason: 'not_found' };
    if (fresh(ch).filter(r => r.uid !== uid).length >= 6) return { ok: false, reason: 'full', max: 6 };
    for (const [k, r] of vh) if (r.uid === uid && r.ch !== ch) vh.delete(k);
    const old = vh.get(ch + '|' + uid);
    vh.set(ch + '|' + uid, { ch, uid, nick, seen: Date.now(), seen0: old?.seen0 || Date.now() });
    return { ok: true, max: 6, cam: false, topic: tag + String(ch).replace('-', 'm'), pass: uid + '.e2e.' + ch };
  }
  if (name === 'cv_check') {
    const [pu, , pc] = String(a.p_pass || '').split('.');
    if (+pc !== ch) return null;
    const r = vh.get(ch + '|' + pu);
    return r && Date.now() - r.seen < TTL ? { uid: r.uid, nick: r.nick, role: 'user', staff: false } : null;
  }
  if (name === 'cv_ping' || name === 'cv_ping2') { const r = vh.get(ch + '|' + uid); if (r) r.seen = Date.now(); return name === 'cv_ping' ? { ok: !!r } : { ok: !!r, kicked: false, until: null, reason: '', out: [] }; }
  if (name === 'cv_leave') { vh.delete(ch + '|' + uid); return { ok: true }; }
  if (name === 'cv_who' && WHOFAIL.has(uid)) return { __err: { code: '57014', message: 'canceling statement due to statement timeout' } };
  if (name === 'cv_who') return { ok: true, max: 6, cap: 6, limit: 0, people: fresh(ch).slice(0, 50).map(r => ({ uid: r.uid, nick: r.nick })), can_set: false };
  return { ok: false, reason: 'auth' };
}
function startFake(tag){
  return new Promise(res => {
    const srv = http.createServer((req, rs) => {
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
      if (req.method === 'OPTIONS') { rs.writeHead(204, cors); rs.end(); return; }
      let b = ''; req.on('data', d => { b += d; if (b.length > 1e5) req.destroy(); });
      req.on('end', () => {
        let j = {}; try { j = JSON.parse(b || '{}'); } catch (e) {}
        const name = String(req.url).replace(/^\/rpc\//, '').replace(/\W/g, '');
        const out = fakeRpc(name, j.uid || null, String(j.nick || 'игрок').slice(0, 24), j.a || {}, tag);
        rs.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); rs.end(JSON.stringify(out === undefined ? null : out));
      });
    });
    srv.listen(0, '127.0.0.1', () => res({ url: `http://127.0.0.1:${srv.address().port}`, stop(){ srv.close(); } }));
  });
}

async function chrome({ phone, theme, gpu }){
  fs.mkdirSync(TMP, { recursive: true });
  const port = await freePort(), profile = fs.mkdtempSync(path.join(TMP, 'chr-'));
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', ...(gpu ? ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-gpu'] : []), 'about:blank'], { stdio: 'ignore', env: { ...process.env, TMP, TEMP: TMP } });
  let page = null;
  for (let i = 0; i < 80 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) {} if (!page) await sleep(250); }
  if (!page) { proc.kill(); throw new Error('Chrome did not start'); }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const cb = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && cb.has(d.id)) { const [a, b] = cb.get(d.id); cb.delete(d.id); d.error ? b(new Error(d.error.message)) : a(d.result); return; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails?.exception?.description || d.params.exceptionDetails?.text || '').slice(0, 300)); };
  const send = (method, params = {}) => new Promise((a, b) => { const i = ++id; cb.set(i, [a, b]); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.setDownloadBehavior', { behavior: 'deny' });
  const W = phone ? 390 : 1440, H = phone ? 844 : 900;
  if (phone) {
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  } else await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] });
  const L = { d37_age_ask: String(Date.now() + 864e6), d37_app: JSON.stringify({ x: 1, v: 1 }), d37_theme: theme, d37_age: JSON.stringify({ y: new Date().getFullYear() - 17, s: 'g', fa: Date.now() - 40 * 864e5 }), d37_cookie: '1', d37_ds_tip: '1', d37_pill_dbg: '1' };
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `try{if(!sessionStorage.getItem('sv1')){sessionStorage.setItem('sv1','1');${Object.entries(L).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)});`).join('')}}}catch(e){}` });
  const until = async (expr, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(expr)) return true; } catch (e) {} await sleep(200); } return false; };
  const shot = async (name, clip) => {
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    const r = await send('Page.captureScreenshot', Object.assign({ format: 'png' }, clip ? { clip: Object.assign({ scale: 1 }, clip) } : {}));
    fs.writeFileSync(path.join(SHOTS, `${TAG}-${name}.png`), Buffer.from(r.data, 'base64'));
  };
  // a real touch / mouse drag (for the call bar)
  const drag = async (x0, y0, x1, y1, touch) => {
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 8; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 8, y: y0 + (y1 - y0) * i / 8 }] }); await sleep(16); }
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0, y: y0 });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', clickCount: 1 });
      for (let i = 1; i <= 8; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * i / 8, y: y0 + (y1 - y0) * i / 8, button: 'left', buttons: 1 }); await sleep(16); }
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', clickCount: 1 });
    }
  };
  const tap = async (x, y, touch) => {
    if (touch) { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); }
  };
  const close = async () => { try { ws.close(); } catch (e) {} try { proc.kill(); } catch (e) {} await sleep(400); try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} };
  const key = async (k, code) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: k === 'Enter' ? 13 : 32, text: k === 'Enter' ? '\r' : ' ' }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: k === 'Enter' ? 13 : 32 }); };
  const press = async (x, y, ms) => { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(ms); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const me = { send, ev, until, close, errs, shot, drag, tap, key, press, W, H, phone };
  me.resize = async (w, h, land) => { me.W = w; me.H = h; await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true, screenOrientation: land ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } }); };
  return me;
}
const READY = `typeof sbClient !== 'undefined' && !!window.D37Route && !!window.D37Phone && document.readyState === 'complete'`;
const XSS = '<img src=x onerror="window.__xss=1">';
// fake login (uid null — guest) + voice RPCs to the local fake server; reads of other data — real (read only); any other write — refused here
const STUB = (fake, uid, nick) => `(async () => {
  // modules one after another, with a retry (four Chrome pages on one local server under a busy PC: a script load can drop once)
  for (const m of ['ds', 'calls']) for (let i = 0; ; i++) { try { await D37Phone.need(m); break; } catch (e) { if (i >= 4) throw e; await new Promise(r => setTimeout(r, 700)); } }
  const real = window.__realRpc = window.__realRpc || D37Phone.rpc, F = ${JSON.stringify(fake + '/rpc/')};
  const FAKE = /^(cv_pass|cv_check|cv_ping|cv_ping2|cv_leave|cv_who|site_voice_list|cam_me)$/;
  const READ = /^(cm_list_public|cm_server_get|cm_layout|cm_events|cm_catalog|ds2_info|ds3_info|dsm_info|cf_server_get|ds_people_meta|cm_notif_get|chat_info|nick17_info)$/;
  window.__rpcLog = [];
  const FX = { cm_my: [], ds_me: { ok: true, status: 'online' }, ds_friends: { ok: true, friends: [], incoming: [], outgoing: [], blocked: [], ignored: [] }, comm_ping: { ok: true } };
  D37Phone.rpc = async (n, a) => {
    window.__rpcLog.push(n);
    if (FAKE.test(n)) {
      const r = await fetch(F + n, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: (typeof currentUser !== 'undefined' && currentUser?.id) || null, nick: D37Phone.myNick(), a: a || {} }) });
      const j = await r.json();
      return j && j.__err ? { data: null, error: j.__err, missing: false } : { data: j, error: null };
    }
    if (n in FX) return { data: FX[n], error: null };   // own data of the faked account (as t169-e2e): no servers of my own, no friends
    if (READ.test(n)) return real(n, a);
    return { data: { ok: false, reason: 'auth' }, error: null };
  };
  ${uid ? `currentUser = { id: ${JSON.stringify(uid)} }; currentProfile = { id: currentUser.id, nick: ${JSON.stringify(nick)}, role: 'user' }; currentRole = 'user'; try { chatNick = currentProfile.nick; } catch (e) {}` : ''}
  // 'vh' hints («someone joined / left») go to the harness, which forwards them to the other test pages — never to the real site's viewers
  for (let i = 0; i < 40 && typeof onlineChannel !== 'undefined' && !onlineChannel; i++) await new Promise(r => setTimeout(r, 250));
  try { const oc = onlineChannel; if (oc && !oc.__e2eSend) { const s0 = oc.send.bind(oc); oc.send = m => { if (m && m.event === 'vh') { window.__vhOut = (window.__vhOut || 0) + 1; return Promise.resolve('ok'); } return s0(m); }; oc.__e2eSend = 1; } } catch (e) {}
  D37DS.sv.missing = false; D37DS.sv.list = null; D37DS.sv.at = 0;
  window.dispatchEvent(new Event('d37:auth'));
  return 1;
})()`;
// who is drawn under a voice channel of the site server in the channel list (page /chat)
const LIST = ch => `[...document.querySelectorAll('.ds-chans .ds-vppl[data-vch="o${ch}"]')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()).filter(Boolean).join(' | ')`;

const MODE = process.env.MODE || 'full';
const pillBox = X => X.ev(`(() => { const p = document.querySelector('.call-pill'); if (!p || p.hidden) return null; const b = p.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), mini: p.classList.contains('cp-mini') }; })()`);
// which of the given elements the call bar overlaps
const over = (X, sel) => X.ev(`(() => { const pe = document.querySelector('.call-pill'); if (!pe || pe.hidden) return ['no bar']; const p = pe.getBoundingClientRect(); return [...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !(p.right <= r.left || p.left >= r.right || p.bottom <= r.top || p.top >= r.bottom); }).map(e => (e.getAttribute('data-ds') || e.className || e.tagName).toString().slice(0, 30)); })()`);
const CHAT_KEEP = '.ds-top, .ds-ttl, .ds-topic, textarea.mv-in, .ds-top [data-ds]';
const GO = p => `(D37Route.go(${JSON.stringify(p)}), true)`;
// a received 'vh' hint, as the online-users channel would deliver it (D37DS._vtest().hint() = the same handler the channel binding calls)
const TRIGGER_VH = `(window.D37DS && D37DS._vtest && D37DS._vtest().bound ? (D37DS._vtest().hint(), 1) : 0)`;

(async () => {
  const tag = 'sve2e' + Math.random().toString(36).slice(2, 9).replace(/[^a-z0-9]/g, 'a');
  const site = await startSite(), fake = await startFake(tag);
  const UA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', UB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', UC = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', UP = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const NA = 'Аня', NB = 'Боря' + XSS, NC = 'Света', NP = 'Петя';
  const repro = MODE === 'repro';
  const A = await chrome({ phone: false, theme: 'dark' }), B = await chrome({ phone: true, theme: 'light', gpu: !repro }), P = await chrome({ phone: true, theme: 'light' });
  const C = repro ? null : await chrome({ phone: false, theme: 'light' }), G = repro ? null : await chrome({ phone: true, theme: 'dark' });
  const all = [A, B, C, G, P].filter(Boolean), NAME = new Map([[A, 'A'], [B, 'B'], [C, 'C'], [G, 'G'], [P, 'P']]);
  // the harness forwards 'vh' hints between the test pages (STUB keeps them off the real site)
  let fwdOn = true, vhFwd = 0;
  const vhSeen = new Map();
  const fwd = (async () => {
    while (fwdOn) {
      for (const X of all) {
        let k = 0; try { k = await X.ev('window.__vhOut || 0'); } catch (e) { continue; }
        const was = vhSeen.get(X) || 0;
        if (k > was) { vhSeen.set(X, k); for (const Y of all) if (Y !== X) for (let i = was; i < k; i++) { vhFwd++; await Y.ev(TRIGGER_VH).catch(() => 0); } }
      }
      await sleep(300);
    }
  })();
  try {
    // pages one after another (not all at once): each loads ~80 files from the one local server
    let loaded = 0;
    for (const [X, uid, nick] of [[A, UA, NA], [B, UB, NB], [C, UC, NC], [G, null, ''], [P, UP, NP]]) {
      if (!X) continue;
      await X.send('Page.navigate', { url: site.base + '/' });
      if (await X.until(READY, 90000)) loaded++;
      await X.ev(STUB(fake.url, uid, nick));
    }
    ok(loaded === all.length, `${all.length} Chrome pages loaded the site`);
    if (C) await Promise.all([C, G].map(x => x.ev(`location.hash = '#/chat/general', 1`)));
    // P (phone, signed in): on the home page, only 📱 «Сообщества» open — opened BEFORE anyone joins (the owner's case)
    await P.ev(`D37Phone.open('comm'), 1`);
    ok(await P.until(`document.querySelectorAll('.ds-chans .ds-vppl').length >= 3`, 45000), 'P: 📱 «Сообщества» shows the three site voice channels');
    // ═══ (1) A and B join «Общий» with the real button ═══
    for (const X of [A, B]) {
      await X.ev(`location.hash = '#/chat/general', 1`);
      ok(await X.until(`document.querySelectorAll('.ds-chans a.ds-ch[href*="/chat/voice"]').length === 3`, 45000), `${NAME.get(X)}: three site voice channels in the list`);
      await X.ev(`location.hash = '#/chat/voice', 1`);
      const jb = await X.until(`!!document.querySelector('.vc [data-v="join"]')`, 40000);
      ok(jb, `${X === A ? 'A (PC)' : 'B (phone)'}: «🔊 Зайти в голосовой» is there`, jb ? undefined : await X.ev(`({ url: location.pathname + location.hash, main: (document.querySelector('#dsHost')?.innerText || document.body.innerText).slice(0, 500), rpc: (window.__rpcLog || []).slice(-30) })`).catch(e => String(e)));
      if (!jb) throw new Error('no join button');
      await X.ev(`document.querySelector('.vc [data-v="join"]').click(), 1`);
      ok(await X.until(`D37Calls.voiceInfo()?.channel === 0`, 20000), `${NAME.get(X)}: inside «Общий»`, await X.ev(`document.querySelector('.vc-err')?.innerText || ''`).catch(() => ''));
    }
    const t0 = Date.now();
    const conn = await A.until(`(D37Calls._test.net()?.peers || []).some(p => p.state === 'ok')`, 60000) && await B.until(`(D37Calls._test.net()?.peers || []).some(p => p.state === 'ok')`, 20000);
    ok(conn, 'A and B connected (hear each other)', { ms: Date.now() - t0, relay: await A.ev(`D37Calls.hideIp() + '/' + D37Calls.relayOk()`) });
    const tJ = Date.now();
    // ═══ P: the owner's case — the phone list was drawn while «Общий» was empty ═══
    const seeP = await P.until(`(${LIST(0)}).includes(${JSON.stringify(NA)}) && (${LIST(0)}).includes(${JSON.stringify(NB.slice(0, 4))})`, repro ? 60000 : 25000);
    const pState = { ms: Date.now() - tJ, list: await P.ev(LIST(0)), server_n: fresh(0).length, rpc: await P.ev(`(window.__rpcLog || []).filter(n => /voice|cv_/.test(n)).reduce((m, n) => (m[n] = (m[n] || 0) + 1, m), {})`) };
    ok(seeP, 'P (phone, signed in, only 📱 «Сообщества» open on the home page): «Общий» lists A and B', pState);
    console.log(`    P (OWNER CASE) ${seeP ? 'SEES NAMES AFTER ' + pState.ms + ' ms' : 'SEES NOBODY AFTER ' + pState.ms + ' ms while the server says n = ' + pState.server_n}`);
    // what is painted where the phone list is (the first P shots came out as an empty phone body)
    const pDiag = await P.ev(`(() => { const c = document.querySelector('.ds-chans'); if (!c) return null; const r = c.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + 20); const cs = getComputedStyle(c); const anc = []; for (let e = c; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.opacity !== '1' || s.visibility !== 'visible' || s.transform !== 'none' || s.contentVisibility === 'hidden') anc.push((e.className || e.tagName).toString().slice(0, 30) + ' o=' + s.opacity + ' v=' + s.visibility + ' t=' + s.transform.slice(0, 30)); } return { r: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], top: top ? (top.className || top.tagName).toString().slice(0, 40) : null, inside: !!(top && c.contains(top)), color: cs.color, anc }; })()`);
    console.log('    P phone list paint: ' + JSON.stringify(pDiag));
    ok(pDiag && pDiag.inside && pDiag.r[0] >= 0, 'P: the 📱 «Сообщества» channel list is really on screen (not slid away by the #/chat drawer rules)', pDiag);
    await sleep(800);
    await P.shot('P-phone-app-list');
    if (repro) throw new Error('MODE=repro stop');
    ok(await A.until(`(${LIST(0)}).includes(${JSON.stringify(NB.slice(0, 4))}) && (${LIST(0)}).includes(${JSON.stringify(NA)})`, 15000), 'A: «Общий» lists A and B', await A.ev(LIST(0)));
    ok(await B.until(`(${LIST(0)}).includes(${JSON.stringify(NA)})`, 15000), 'B (phone): «Общий» lists A', await B.ev(LIST(0)));
    const tL = Date.now();
    const seeC = await C.until(`(${LIST(0)}).includes(${JSON.stringify(NA)}) && (${LIST(0)}).includes(${JSON.stringify(NB.slice(0, 4))})`, 40000);
    ok(seeC, 'C (signed in, not in voice): «Общий» lists A and B', { ms: Date.now() - tJ, list: await C.ev(LIST(0)) });
    await G.ev(`document.querySelector('[data-ds="left"]')?.click(), 1`);   // phone: the channel list is in the drawer (polling only while it is on screen)
    const seeG = await G.until(`(${LIST(0)}).includes('2 человека в канале')`, 40000);
    ok(seeG, 'G (guest, phone): «Общий» shows «👥 2 человека в канале»', await G.ev(LIST(0)));
    const plural = await C.ev(`[1, 2, 4, 5, 11, 12, 14, 20, 21, 22, 25, 101, 111, 112, 122].map(n => n + ' ' + D37DS.ruPpl(n)).join(', ')`);
    ok(plural === '1 человек, 2 человека, 4 человека, 5 человек, 11 человек, 12 человек, 14 человек, 20 человек, 21 человек, 22 человека, 25 человек, 101 человек, 111 человек, 112 человек, 122 человека', 'Russian plural of «человек»', plural);
    ok(!(await Promise.all(all.map(x => x.ev('!!window.__xss')))).some(Boolean), 'nick with <img> is drawn as text');
    ok(await C.ev(`!!document.querySelector('.ds-chans .ds-vppl[data-vch="o0"] .ph-ava, .ds-chans .ds-vppl[data-vch="o0"] img, .ds-chans .ds-vppl[data-vch="o0"] [class*="ava"]')`), 'C: avatars next to the names');
    // keyboard focus on a person in the list survives the live updates
    const foc = await C.ev(`(() => { const s = document.querySelector('.ds-chans .ds-vppl[data-vch="o0"] [data-mini-uid]'); if (!s) return null; s.focus(); return s.dataset.miniUid; })()`);
    await C.ev(`D37DS.svLoad(true).then(() => 1)`); await sleep(1500);
    ok(foc && await C.ev(`document.activeElement?.dataset?.miniUid === ${JSON.stringify(foc || '')}`), 'C: focus on a person in the list stays after a refresh', foc);
    await C.ev(`document.activeElement?.blur?.(), 1`);
    // screenshots: the channel column
    const colShot = async (X, name) => {
      const r = await X.ev(`(() => { const s = document.querySelector('.ds-side'); if (!s) return null; const b = s.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: Math.min(b.height, innerHeight - b.y) }; })()`);
      await X.shot(name, r && r.width > 50 ? r : null);
    };
    await colShot(A, 'A-pc-dark-list'); await colShot(C, 'C-pc-light-observer');
    await B.ev(`document.querySelector('[data-ds="left"]')?.click(), 1`); await sleep(600); await B.shot('B-phone-light-list');
    await B.ev(`document.querySelector('[data-ds="left"]')?.click(), 1`);
    await sleep(300); await G.shot('G-phone-dark-guest');
    // ═══ (6) polling only while the channel list is on screen; a flood of hints is cheap ═══
    await C.ev(`location.hash = '#/', 1`); await sleep(1500);
    const v1 = await C.ev('D37DS._vtest()'), c0 = calls.length;
    await sleep(17000);   // longer than one 15-s tick
    const leak = calls.slice(c0).filter(c => c[1] === 'cccc' && (c[0] === 'site_voice_list' || c[0] === 'cv_who')).length;
    ok(!v1.timer && !v1.shown && leak === 0, 'C left #/chat (page kept in the DOM, display:none): voice polling stopped, no site_voice_list / cv_who in 17 s', { v1, leak });
    await C.ev(`location.hash = '#/games', 1`); await sleep(1500);
    ok(!(await C.ev('D37DS._vtest()')).timer, 'C on #/games: no voice timer');
    await C.ev(`location.hash = '#/chat/general', 1`);
    ok(await C.until(`D37DS._vtest().timer && D37DS._vtest().shown`, 10000), 'C back on #/chat: the timer runs again');
    ok(await P.ev('D37DS._vtest().shown'), 'P: 📱 «Сообщества» open counts as shown');
    await sleep(6000);   // let the return refresh settle
    const c1 = calls.length;
    const trig = await C.ev(`(() => { let k = 0; for (let i = 0; i < 10; i++) k += ${TRIGGER_VH}; return k; })()`);
    await sleep(6500);
    const flood = calls.slice(c1).filter(c => c[1] === 'cccc');
    const fSvl = flood.filter(c => c[0] === 'site_voice_list').length, fWho = flood.filter(c => c[0] === 'cv_who').length;
    ok(trig === 10 && fSvl <= 2 && fWho === 0, 'C: 10 forged «vh» hints in a row → at most one site_voice_list (+ maybe the regular 15-s one), no cv_who (counts unchanged)', { trig, fSvl, fWho });
    // ═══ (5) the call bar ═══
    if (process.env.NO_PILL !== '1') {
      const dbg = async (X, label) => console.log(`    ${label} bar moves: ` + JSON.stringify(await X.ev('D37Calls._pillDbg()').catch(e => String(e))).replace(/http[^"]*calls\.js\?v=\d+:/g, 'L'));
      const barState = X => X.ev(`(() => { const p = document.querySelector('.call-pill'); return { exists: !!p, hidden: !p || p.hidden, dup: !!p && p.classList.contains('cp-dup'), shown: !!p && !p.hidden && getComputedStyle(p).display !== 'none' }; })()`);
      // nothing under the bar may get a click / a «long touch» menu during a bar gesture (counted in the capture phase, after the bar's own eater)
      const LEAK_ON = `(() => { window.__leak = { click: 0, ctx: 0, hud: 0 }; if (!window.__leakOn) { window.__leakOn = 1; document.addEventListener('click', e => { if (!e.target.closest('.call-pill')) __leak.click++; if (e.target.closest('#fakeHud')) __leak.hud++; }, true); document.addEventListener('contextmenu', e => { if (!e.target.closest('.call-pill')) __leak.ctx++; }, true); } return 1; })()`;
      const MENU_OPEN = `[...document.querySelectorAll('.mv-menu')].some(m => !m.hidden && getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().height > 0)`;
      const LAST_MSG = `(() => { const l = [...document.querySelectorAll('.mv-list')].find(x => x.getBoundingClientRect().width > 0); if (!l) return null; l.scrollTop = l.scrollHeight; const ms = l.querySelectorAll('.mv-m'); const m = ms[ms.length - 1]; if (!m) return null; const r = m.getBoundingClientRect(), p = document.querySelector('.call-pill').getBoundingClientRect(); return { msg: [Math.round(r.top), Math.round(r.bottom)], bar: [Math.round(p.top), Math.round(p.bottom)], pad: l.style.paddingBottom, overlap: !(p.bottom <= r.top || p.top >= r.bottom || p.right <= r.left || p.left >= r.right) }; })()`;
      // ── PC: on #/chat the «голос подключён» panel is on screen → no floating bar (as Discord) ──
      await A.ev(`location.hash = '#/chat/general', 1`); await sleep(1800);
      const tB = Date.now();
      const badges = await A.until(`(() => { const t = document.querySelector('.ds-mbody')?.innerText || ''; return t.split('📞').length >= 3; })()`, 25000);
      ok(badges, 'A: «📞 в звонке» shown for Аня and Боря in the people column (presence: one update per 15 s)', { ms: Date.now() - tB });
      const aChat = await barState(A);
      ok(aChat.exists && !aChat.shown && aChat.dup && await A.ev(`!!document.querySelector('.ds-mehost .ds-vbar')`), 'A (PC, #/chat): the «голос подключён» panel is on screen → the floating bar is hidden (no duplicate)', aChat);
      await A.shot('A-chat-pc-dark');
      // ── PC elsewhere on the site: the bar, default place, drag, remember, tap, «–», Enter ──
      await A.ev(`location.hash = '#/', 1`); await sleep(1800);
      const p0 = await pillBox(A), hitNav = await over(A, 'header, nav');
      ok(!!p0 && !hitNav.length, 'A (PC, home page): the bar is shown, off the site header / menu', { p0, hitNav });
      await A.shot('A-pill-pc-dark');
      if (p0) {
        await A.drag(p0.x + 14, p0.y + p0.h / 2, 120, A.H - 120, false); await sleep(300);
        const p1 = await pillBox(A);
        ok(p1 && Math.abs(p1.x - (120 - 14)) < 40 && Math.abs(p1.y + p1.h / 2 - (A.H - 120)) < 40, 'A: the call bar moves with the mouse', { p0, p1 });
        ok(await A.ev(`!(D37Phone.isOpen?.())`), 'A: a drag does not open the call screen');
        ok(!!(await A.ev(`(() => { try { return localStorage.getItem('d37_pill_pos'); } catch (e) { return null; } })()`)), 'A: position remembered on this device');
        await A.drag(p1.x + 14, p1.y + p1.h / 2, A.W + 300, -200, false); await sleep(300);
        const p2 = await pillBox(A);
        ok(p2 && p2.x >= 0 && p2.y >= 0 && p2.x + p2.w <= A.W && p2.y + p2.h <= A.H, 'A: the bar stays on screen', p2);
        await A.ev(`(window.__pb = document.querySelector('.call-pill [data-p="mute"]'), 1)`);
        await A.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await sleep(450);
        const pr = await pillBox(A);
        ok(pr && pr.x + pr.w <= 1280 && pr.y + pr.h <= 800 && await A.ev(`window.__pb === document.querySelector('.call-pill [data-p="mute"]')`), 'A: window resize moves the bar back on screen without rebuilding its buttons', pr);
        await A.send('Emulation.setDeviceMetricsOverride', { width: A.W, height: A.H, deviceScaleFactor: 1, mobile: false }); await sleep(450);
        await A.ev(`location.reload(), 1`); await sleep(1500); await A.until(READY, 90000); await A.ev(STUB(fake.url, UA, NA));
        await A.ev(`location.hash = '#/chat/voice', 1`); await A.until(`!!document.querySelector('.vc [data-v="join"]')`, 30000);
        await A.ev(`document.querySelector('.vc [data-v="join"]').click(), 1`); await A.until(`D37Calls.voiceInfo()?.channel === 0`, 20000);
        await A.ev(`location.hash = '#/', 1`); await sleep(1500);
        const p3 = await pillBox(A);
        ok(p3 && p2 && (Math.abs(p3.x - p2.x) < 6 || Math.abs(p3.x + p3.w - p2.x - p2.w) < 6) && Math.abs(p3.y - p2.y) < 6, 'A: after reload the bar is where it was left', { p2, p3 });
        const pc = p3 || p2;
        await A.tap(pc.x + 18, pc.y + pc.h / 2, false); await sleep(500);
        ok(await A.ev(`D37Phone.isOpen() && D37Phone.path() === 'incall'`), 'A: a tap on the bar opens the call screen (as before)');
        await A.ev(`D37Phone.close(), 1`); await sleep(600);
        const pb = await pillBox(A);
        const mb = await A.ev(`(() => { const b = document.querySelector('.call-pill [data-p="mini"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
        if (mb) { await A.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mb.x, y: mb.y }); await A.tap(mb.x, mb.y, false); await sleep(400); }
        const p4 = await pillBox(A);
        const underCursor = p4 && mb && Math.abs(p4.x + p4.w / 2 - mb.x) <= 6 && Math.abs(p4.y + p4.h / 2 - mb.y) <= 6;
        if (!ok(p4 && p4.mini && underCursor, 'A: «–» collapses to a round button right under the cursor (where «–» was)', { mb, p4, pb })) await dbg(A, 'A «–»');
        ok(await A.ev(`(() => { const p = document.querySelector('.call-pill'); return p.getAttribute('role') === 'button' && p.tabIndex === 0 && !!p.getAttribute('aria-label'); })()`), 'A: the round button is a keyboard button (role, tabindex, label)');
        await A.shot('A-pill-mini');
        await A.ev(`document.querySelector('.call-pill').focus(), 1`); await A.key('Enter', 'Enter'); await sleep(400);
        const p5 = await pillBox(A);
        if (!ok(p5 && !p5.mini && pb && Math.abs(p5.x - pb.x) <= 2 && Math.abs(p5.y - pb.y) <= 2, 'A: Enter on the round button brings the bar back exactly where it was (no drift)', { pb, p5 })) await dbg(A, 'A Enter');
        // collapse / expand three times — still the same place
        for (let i = 0; i < 3; i++) { await A.ev(`document.querySelector('.call-pill [data-p="mini"]').click(), 1`); await sleep(150); await A.ev(`document.querySelector('.call-pill').click(), 1`); await sleep(150); }
        const p6 = await pillBox(A);
        ok(p6 && pb && Math.abs(p6.x - pb.x) <= 2 && Math.abs(p6.y - pb.y) <= 2, 'A: three collapse / expand rounds — the bar does not drift', { pb, p6 });
      }
      // ── phone, #/chat: drawer closed — bar above the composer, newest message not under it; drawer open — bar hidden ──
      await B.ev(`(() => { try { localStorage.removeItem('d37_pill_pos'); D37Calls.pillForget(); } catch (e) {} location.hash = '#/chat/general'; return 1; })()`); await sleep(600);
      await B.ev(`D37Calls.pill(), 1`); await sleep(1600);
      const s0 = await pillBox(B), hitB0 = await over(B, CHAT_KEEP);
      const nm = await B.ev(`(() => { const b = document.querySelector('.call-pill b'); return b ? { text: b.textContent, cut: b.scrollWidth > b.clientWidth + 1 } : null; })()`);
      ok(s0 && !s0.mini && !hitB0.length, 'B (phone, drawer closed): the bar covers neither the chat header (☰, name, 🔔) nor the composer', { s0, hitB0 });
      ok(nm && !nm.cut && /Общий/.test(nm.text), 'B (phone): the channel name on the bar is readable (not «Общи…»)', nm);
      const lm = await B.ev(LAST_MSG);
      ok(lm && !lm.overlap && !!lm.pad, 'B (phone): the newest message is above the bar (the feed gets a bottom gap the bar\'s height)', lm);
      ok(!(await B.ev('D37DS._vtest()')).shown, 'B (phone, drawer closed): the channel list is off screen → no voice polling');
      await B.shot('B-pill-site-phone-light');
      await B.ev(`document.querySelector('[data-ds="left"]')?.click(), 1`); await sleep(900);
      const bDr = await barState(B);
      ok(bDr.exists && !bDr.shown && bDr.dup, 'B (phone, channel drawer open): the «голос подключён» panel is on screen → the bar is hidden, the voice list is free', bDr);
      ok((await B.ev('D37DS._vtest()')).shown, 'B (phone, drawer open): the channel list counts as on screen');
      await B.shot('B-phone-drawer-open-light');
      await B.ev(`document.querySelector('[data-ds="left"]')?.click(), 1`); await sleep(900);
      ok((await barState(B)).shown, 'B (phone, drawer closed again): the bar is back');
      // on-screen keyboard (Android Chrome resizes the page to the part above the keyboard): composer focused — the bar is not on it
      await B.ev(`document.querySelector('textarea.mv-in')?.focus(), 1`);
      await B.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844 - 330, deviceScaleFactor: 2, mobile: true }); await sleep(900);
      const kb = await B.ev(`(() => { const p = document.querySelector('.call-pill').getBoundingClientRect(), t = document.querySelector('textarea.mv-in'); const c = (t.closest('.mv-bar') || t.parentElement).getBoundingClientRect(); return { bar: [Math.round(p.top), Math.round(p.bottom)], composer: [Math.round(c.top), Math.round(c.bottom)], H: innerHeight, overlap: !(p.bottom <= c.top || p.top >= c.bottom || p.right <= c.left || p.left >= c.right) }; })()`);
      ok(kb && !kb.overlap && kb.bar[1] <= kb.H, 'B (phone, keyboard open, composer focused): the bar is above the composer and inside the visible part', kb);
      await B.shot('B-pill-keyboard-phone-light');
      // the other Android mode (only the visual viewport shrinks): the bar stays inside it
      await B.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await sleep(600);
      const vv = await B.ev(`(async () => { const v = visualViewport; Object.defineProperty(v, 'height', { configurable: true, get: () => 514 }); v.dispatchEvent(new Event('resize')); await new Promise(r => setTimeout(r, 500)); const p = document.querySelector('.call-pill').getBoundingClientRect(); const out = { bottom: Math.round(p.bottom), vv: 514 }; delete v.height; v.dispatchEvent(new Event('resize')); await new Promise(r => setTimeout(r, 400)); return out; })()`);
      ok(vv && vv.bottom <= vv.vv, 'B (phone, visual viewport 514 px): the bar stays inside the visible part', vv);
      await B.ev(`document.activeElement?.blur?.(), 1`); await sleep(500);
      // long press: collapses on release; nothing under the bar gets the click or the «long touch» menu
      const s1b = await pillBox(B);
      await B.ev(LEAK_ON);
      if (s1b) await B.press(s1b.x + 22, s1b.y + s1b.h / 2, 800); await sleep(500);
      const s1 = await pillBox(B), leak1 = await B.ev('window.__leak'), menu1 = await B.ev(MENU_OPEN);
      ok(s1 && s1.mini && !(await B.ev(`D37Phone.isOpen()`)), 'B: a long press on the bar collapses it (and does not open the call screen)', s1);
      ok(!leak1.click && !leak1.ctx && !menu1, 'B (site): the long press reaches nothing under the bar — no click, no «long touch», no message menu', { leak1, menu1 });
      ok(s1 && s1b && Math.abs(s1.x + s1.w / 2 - (s1b.x + 22)) <= 6, 'B: the round button lands under the finger', { s1b, s1 });
      if (s1) { await B.tap(s1.x + s1.w / 2, s1.y + s1.h / 2, true); await sleep(400); }
      const s2 = await pillBox(B);
      ok(s2 && !s2.mini && s1b && Math.abs(s2.x - s1b.x) <= 2 && Math.abs(s2.y - s1b.y) <= 2 && !(await B.ev(`D37Phone.isOpen()`)), 'B: a tap on the round button brings the bar back exactly where it was', { s1b, s2 });
      // ── site games (buttons are page elements): stand-in HUD ──
      const HUD = `(() => { document.getElementById('fakeHud')?.remove(); const h = document.createElement('div'); h.id = 'fakeHud';
        h.innerHTML = '<div data-h="task" style="position:fixed;left:20%;width:60%;top:64px;height:34px;z-index:9200;background:#0009;color:#fff;font:700 14px sans-serif;display:grid;place-items:center">СРУБИ ДЕРЕВО ТОПОРОМ</div>'
          + '<div data-h="menu" style="position:fixed;right:8px;top:8px;width:132px;height:44px;z-index:9200;background:#0006"></div>'
          + '<div data-h="stick" style="position:fixed;left:16px;bottom:16px;width:150px;height:150px;border-radius:50%;z-index:9200;background:#fff3"></div>'
          + '<div data-h="act" style="position:fixed;right:16px;bottom:16px;width:150px;height:200px;z-index:9200;background:#fff3"></div>'
          + '<div data-h="field" style="position:fixed;inset:0;z-index:9100;background:#2a5d3a"></div>';
        document.body.appendChild(h); return 1; })()`;
      const overHud = X => over(X, '#fakeHud [data-h]:not([data-h="field"])');
      await B.ev(HUD);
      await B.ev(`(() => { try { localStorage.removeItem('d37_pill_pos'); D37Calls.pillForget(); } catch (e) {} document.body.classList.add('game-on'); document.documentElement.classList.add('gs-full'); D37Calls.pill(); return 1; })()`); await sleep(500);
      const g0 = await pillBox(B), hit0 = await overHud(B);
      if (!ok(g0 && g0.mini && (g0.x <= 16 || g0.x + g0.w >= B.W - 16) && !hit0.length, 'B: in a game the bar starts as a round button at a screen edge, over none of the game HUD', { g0, hit0 })) await dbg(B, 'B game start');
      await B.shot('B-pill-game-phone-light');
      if (g0) {
        await B.tap(g0.x + g0.w / 2, g0.y + g0.h / 2, true); await sleep(500);
        const gx = await pillBox(B), hitx = await overHud(B);
        if (!ok(gx && !gx.mini && gx.x >= 0 && gx.x + gx.w <= B.W && !hitx.length, 'B: tap opens the bar in the game, on screen, off the HUD', { gx, hitx })) await dbg(B, 'B game open');
        await B.shot('B-pill-game-open-phone-light');
        const btns = await B.ev(`[...document.querySelectorAll('.call-pill button')].map(b => { const r = b.getBoundingClientRect(); return [b.dataset.p, Math.round(r.width), Math.round(r.height), r.x >= 0 && r.right <= innerWidth && r.y >= 0 && r.bottom <= innerHeight]; })`);
        ok(btns.length >= 3 && btns.every(b => b[1] >= (b[0] === 'mini' ? 24 : 30) && b[2] >= (b[0] === 'mini' ? 24 : 30) && b[3]), 'B: bar buttons are big enough and on screen', btns);
        // long press in the game: the HUD / field under the bar gets nothing
        await B.ev(LEAK_ON);
        if (gx) await B.press(gx.x + 22, gx.y + gx.h / 2, 800); await sleep(500);
        const gl = await B.ev('window.__leak'), gm = await pillBox(B);
        ok(gm && gm.mini && !gl.click && !gl.ctx && !gl.hud, 'B (game): the long press collapses the bar and reaches nothing of the game under it', { gm, gl });
        await B.tap(gm.x + gm.w / 2, gm.y + gm.h / 2, true); await sleep(400);
        const gy = await pillBox(B);
        await B.drag(gy.x + 12, gy.y + gy.h / 2, 60, 300, true); await sleep(300);
        const g1 = await pillBox(B);
        ok(g1 && Math.abs(g1.y + g1.h / 2 - 300) < 40, 'B: the bar follows a finger', { gy, g1 });
        await B.ev(`document.querySelector('.call-pill [data-p="mute"]').click(), 1`); await sleep(200);
        ok(await B.ev(`!!D37Calls._test.room()?.mute`), 'B: 🎙 on the bar still works after a drag');
        await B.ev(`document.querySelector('.call-pill [data-p="mute"]').click(), 1`);
      }
      await A.ev(HUD); await A.ev(`(() => { document.body.classList.add('game-on'); document.documentElement.classList.add('gs-full'); D37Calls.pill(); return 1; })()`); await sleep(500);
      const a0 = await pillBox(A), hitA = await overHud(A);
      ok(a0 && !hitA.length, 'A (PC): in a game the bar is over none of the game HUD', { a0, hitA });
      await A.shot('A-pill-game-pc-dark');
      await A.ev(`(() => { document.getElementById('fakeHud')?.remove(); document.body.classList.remove('game-on'); document.documentElement.classList.remove('gs-full'); return 1; })()`);
      await B.ev(`(() => { document.getElementById('fakeHud')?.remove(); document.body.classList.remove('game-on'); document.documentElement.classList.remove('gs-full'); return 1; })()`);
      // ═══ (7) REAL engine games (HUD on the canvas): three stages on a phone lying down with a notch ═══
      if (process.env.NO_ENGINE !== '1') {
        await B.resize(844, 390, true);
        let sa = true; try { await B.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 44, right: 44, bottom: 21 } }); } catch (e) { sa = String(e.message || e).slice(0, 80); }
        await B.ev(`(() => { try { localStorage.removeItem('d37_pill_pos'); D37Calls.pillForget(); } catch (e) {} return 1; })()`);
        for (const [name, route] of [['cell', '/hub/play'], ['creative', '/hub/creative'], ['hole2', '/hub/play/hole2/v-solo']]) {
          await B.ev(GO('/hub')); await B.until(`!window.D37Hub?.active`, 15000);
          await B.ev(GO(route));
          const tE = Date.now();
          const eng = await B.until(`!!(window.D37Hub && D37Hub.active && D37Hub._st.h && D37Hub._st.h.state.loaded)`, 150000);
          await sleep(3000);
          const e0 = await pillBox(B);
          const eInfo = await B.ev(`(() => { const p = document.querySelector('.call-pill'); return { hubOn: document.body.classList.contains('hub-on'), role: p?.getAttribute('role'), tab: p?.tabIndex, path: location.pathname }; })()`);
          ok(eng, `B: the real engine game «${name}» loaded (${route}, phone landscape 844×390)`, { ms: Date.now() - tE, eInfo });
          ok(e0 && e0.mini && e0.x >= 44 + 8 - 1 && e0.x + e0.w <= 844 - 44 - 8 + 1 && e0.y + e0.h <= 390 - 21 && eInfo.role === 'button' && eInfo.tab === 0, `B («${name}»): a keyboard round button inside the safe area (notch 44 px left/right, 21 px bottom)`, { e0, sa });
          await B.shot('B-engine-' + name);
          if (name === 'cell' && e0) {
            await B.tap(e0.x + e0.w / 2, e0.y + e0.h / 2, true); await sleep(600);
            const e1 = await pillBox(B), short = await B.ev(`(() => { const p = document.querySelector('.call-pill'); return { clock: /\\d:\\d\\d/.test(p.querySelector('.cp-t')?.textContent || ''), deaf: !!p.querySelector('[data-p="deaf"]') }; })()`);
            ok(e1 && !e1.mini && e1.w <= 260 && !short.clock && !short.deaf && e1.x >= 44 + 8 - 1 && e1.x + e1.w <= 844 - 44 - 8 + 1, 'B (engine game): the opened bar is short (no clock, no 🎧) and inside the safe area', { e1, short });
            await B.shot('B-engine-cell-open');
            await sleep(6800);
            const e2 = await pillBox(B);
            ok(e2 && e2.mini && Math.abs(e2.x - e0.x) <= 2 && Math.abs(e2.y - e0.y) <= 2, 'B (engine game): the opened bar folds back to the round button by itself after 6 s, in the same place', { e0, e2 });
          }
        }
        await B.ev(GO('/hub')); await B.until(`!window.D37Hub?.active`, 15000);
        await B.ev(GO('/chat/general')); await sleep(1500);
        try { await B.send('Emulation.setSafeAreaInsetsOverride', { insets: {} }); } catch (e) {}
        await B.resize(390, 844, false); await sleep(600);
      }
    }
    // ═══ (4) B leaves — A sees it at once; C (whose cv_who now fails) still sees how many; P sees names ═══
    await A.ev(`location.hash = '#/chat/general', 1`); await sleep(500);
    WHOFAIL.add(UC);
    await B.ev(`D37Calls.voiceLeave(), 1`);
    const tl = Date.now();
    ok(await A.until(`!(${LIST(0)}).includes(${JSON.stringify(NB.slice(0, 4))})`, 30000), 'A: B is gone from «Общий» after leaving', { ms: Date.now() - tl });
    ok(await C.until(`(${LIST(0)}).includes('1 человек в канале')`, 30000), 'C (cv_who failing): «Общий» shows «👥 1 человек в канале» instead of nothing', { ms: Date.now() - tl, list: await C.ev(LIST(0)) });
    WHOFAIL.delete(UC);
    ok(await P.until(`!(${LIST(0)}).includes(${JSON.stringify(NB.slice(0, 4))}) && (${LIST(0)}).includes(${JSON.stringify(NA)})`, 30000), 'P (📱): B gone, A still there', { ms: Date.now() - tl, list: await P.ev(LIST(0)) });
    await A.ev(`D37Calls.voiceLeave(), 1`);
    ok(await C.until(`!(${LIST(0)})`, 40000), 'C: «Общий» empty after both left');
    ok(await P.until(`!(${LIST(0)})`, 40000), 'P (📱): «Общий» empty after both left');
    for (const X of all) ok(X.errs.length === 0, `${NAME.get(X)}: no JS errors`, X.errs);
    console.log('    voice RPC calls by kind: ' + JSON.stringify(calls.reduce((m, c) => (m[c[0]] = (m[c[0]] || 0) + 1, m), {})) + '; vh hints forwarded between test pages: ' + vhFwd);
  } catch (e) { if (!/MODE=repro stop/.test(String(e))) throw e; }
  finally { fwdOn = false; await fwd.catch(() => {}); for (const x of all) await x.close(); fake.stop(); site.stop(); }
  console.log(`\nvoice-e2e${repro ? ' (repro)' : ''}: ${n - fails} of ${n} passed${fails ? ', failed ' + fails : ''}`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
