// gamechat-e2e.cjs — чат в игре (js/features/gamechat.js) без движка: страница сайта настоящая (Chrome headless), движок — заглушка.
//  кто может писать, фильтр у отправителя и получателя, чужой код — только текст, «скрыть», облачка, Enter и Tab, голос, телефон прямо и боком.
// Запуск из корня сайта: node scripts/gamechat-e2e.cjs   (SHOTS=папка — картинки)
const http = require('http'), fs = require('fs'), path = require('path');
process.env.D37_BLOCK = process.env.D37_BLOCK || '*supabase.co*,*discord*,*googlesyndication*,*yandex*,*dan4ik37.com*';
const { rtHub, startSite, chrome, READY, UIDS, FRIENDS, sleep } = require('./t175-e2e.cjs');
const S = path.join(__dirname, '..'), OUT = process.env.SHOTS || '';
const ENGINE = `export async function start(o){
  const c = document.createElement('canvas'); c.className = 'd37h-canvas'; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;background:linear-gradient(#14264d,#7f93b8)'; o.root.append(c);
  const said = window.__said = [], say = window.__say = m => o.onMessage(m), R = { online: true };
  window.__R = R; let n = 0;
  window.__hear = (id, text, me) => say({ t: 'mode', data: { kind: 'talk', n: ++n, id, tag: me ? '' : 'friendtag' + id, nick: me ? 'ты' : 'Друг_' + id, me: !!me, ago: 0, text } });
  addEventListener('keydown', e => { (window.__keys = window.__keys || []).push(e.code); }, true);
  const st = { app: { admin: t => 'ок: ' + t, set_game_hud(){}, audio_veil(){}, audio_mute(){}, planet_stats(){ return '{"queued":0}'; } }, loaded: true, frames: 0, pool: [] };
  const h = { state: st, send(){}, pause(){}, resume(){}, pauseMenu(){}, dispose(){ c.remove(); },
    lobby: { state: () => ({ game: 'newyear', online: R.online, code: 'HKQMNP', host: 1, me: 1, key: 7, chat: R.old ? undefined : said.slice(-3), votes: { men: [{ id: 0, me: true, n: 'ты', tag: '' }, { id: 1, n: 'Друг', tag: 'friendtag1' }], now: null, picks: [], paused: 0, round: 0 } }),
      talk(g, t){ said.push(t); setTimeout(() => window.__hear(0, t, true), 20); return 'ок'; }, heads: () => Float32Array.of(0, 0.5, 0.55, 4, 1, 0.3, 0.4, 7), rejoinKey(){}, meta(){}, limit(){}, leave(){} },
    net: { ok: () => true, onSend(){}, onEvent(){}, host(){}, join(){}, peerJoined(){}, peerLeft(){}, deliver(){}, failed(){} } };
  setTimeout(() => { say({ t: 'ready' }); say({ t: 'loaded' }); }, 100);
  return h; }`;
const cfg = JSON.parse(fs.readFileSync(S + '/d37-config/games/newyear.json', 'utf8')); cfg.engine.build = 'abcdef1234';
let list = fs.readFileSync(S + '/js/core/engine-games.js', 'utf8');
if (!/"id":"newyear"/.test(list)) list = list.replace('\n];', ',\n  {"id":"newyear","game":"newyear","title":"Новый год с dan4ik37","icon":"🎄","about":"","people":16,"age":0,"scene":"newyear","page":"e-newyear","menu":true}\n];');
const OV = { '/js/core/engine-games.js': ['text/javascript', list], '/d37-config/games/newyear.json': ['application/json', JSON.stringify(cfg)], '/d37-builds/abcdef1234/build.json': ['application/json', '{"id":"abcdef1234","bridge":1,"wasm_raw":1}'], '/d37-builds/abcdef1234/engine-host.js': ['text/javascript', ENGINE] };
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x === undefined ? '' : ' ' + JSON.stringify(x))); };
(async () => {
  const site = await startSite(rtHub()), b = new URL(site.base);
  const srv = http.createServer((q, r) => { const o = OV[q.url.split('?')[0]]; if (o) { r.writeHead(200, { 'Content-Type': o[0] + '; charset=utf-8', 'Cache-Control': 'no-store' }); return r.end(o[1]); }
    const p = http.request({ host: b.hostname, port: b.port, path: q.url, method: q.method, headers: q.headers }, a => { r.writeHead(a.statusCode, a.headers); a.pipe(r); }); p.on('error', () => { try { r.writeHead(502); r.end(); } catch (e) {} }); q.pipe(p); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const B = 'http://127.0.0.1:' + srv.address().port;
  const VOICE = `window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){window.__rec=this}stop(){this.onend&&this.onend()}};`;
  const open = async o => { const p = await chrome(Object.assign({ adult: true, theme: 'dark' }, o)); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('d37_hub_v2','1');${o.lang ? `localStorage.setItem('d37_lang','${o.lang}');` : ''}}catch(e){}${VOICE}` });
    p.snap = async m => { if (!OUT) return; fs.mkdirSync(OUT, { recursive: true }); const r = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); fs.writeFileSync(path.join(OUT, m + '.jpg'), Buffer.from(r.data, 'base64')); };
    await p.send('Page.navigate', { url: B + '/hub' }); await p.until(READY, 90000); if (o.uid) await p.ev(FRIENDS(o.uid)); if (o.uid) await p.ev(`(currentUser={id:'${o.uid}'},1)`); await p.ev(`(D37Route.go('/hub/play/newyear/HKQMNP'),1)`);
    await p.until(`!!document.querySelector('.gc-fab:not([hidden])')`, 60000); await sleep(500); return p; };
  const press = async (p, code, key, vk) => { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: vk }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk }); };
  const feed = p => p.ev(`[...document.querySelectorAll('.gc-feed .gc-t')].map(e=>e.textContent)`);
  try {
    const a = await open({ uid: UIDS[0] });
    ok(await a.ev(`!!document.querySelector('.gc-fab:not([hidden])')`), 'комната есть — кнопка чата видна');
    ok(await a.ev(`(typeof currentUser!=='undefined'&&!!currentUser)`), 'проверяющий вошёл на сайт');
    await press(a, 'Enter', 'Enter', 13); await sleep(200);
    ok(await a.ev(`!document.querySelector('.gc').hidden && document.activeElement===document.querySelector('.gc-i')`), 'Enter открывает чат, строка готова');
    await a.ev(`(window.__keys=[],1)`); await press(a, 'KeyW', 'w', 87); ok((await a.ev('__keys')).length === 0, 'пока пишут, клавиши игре не достаются');
    await a.ev(`(document.querySelector('.gc-i').value='',1)`); await a.send('Input.insertText', { text: 'привет, пиши мне t.me/abc или 8 777 123 45 67, бля' }); await a.snap('pc-open');
    await press(a, 'Enter', 'Enter', 13); await a.ev(`(document.querySelector('.gc-f').requestSubmit(),1)`).catch(() => 0); await sleep(300);
    const s0 = (await a.ev('__said'))[0] || ''; ok(/^привет/.test(s0) && !/abc|777|бля/.test(s0), 'ссылка, телефон и мат не уходят', s0);
    // получатель: фильтрует сам, чужой код — только текст
    await a.ev(`(D37GameChat.open(false),__hear(1,'<img src=x onerror=window.__x=1> сука https://zlo.ru fuck х у й'),1)`); await sleep(400);
    const f1 = (await feed(a)).pop(); ok(/<img/.test(f1) && !/сука|zlo|fuck|х у й/.test(f1) && !(await a.ev('window.__x')) && !(await a.ev(`!!document.querySelector('.gc-feed img,.gc-b img')`)), 'чужая страница прислала грязное: закрыто, код показан текстом', f1);
    await a.ev(`(__hear(1,'/p 1'),1)`); await sleep(200); ok((await feed(a)).pop() === 'С Новым годом!', 'готовая фраза едет номером'); await sleep(200); await a.snap('pc-bubbles');
    ok(await a.ev(`[...document.querySelectorAll('.gc-b')].filter(e=>e.style.visibility==='').length`) === 2, 'облачка над двумя головами');
    ok(await a.ev(`(()=>{const b=[...document.querySelectorAll('.gc-b')].pop().getBoundingClientRect(),c=document.querySelector('.d37h-canvas').getBoundingClientRect();return Math.abs((b.left+b.right)/2-c.left-c.width*.3)<3&&b.bottom<c.top+c.height*.4})()`), 'облачко друга стоит над его головой');
    // голос
    await a.ev(`(D37GameChat.open(true),document.querySelector('.gc-m').click(),1)`); ok(await a.until(`!!document.querySelector('.sure')`, 3000), 'первый раз говорит, куда может уйти голос'); await sleep(700); await a.snap('pc-voice-ask');
    await a.ev(`(document.querySelector('.sure-yes').click(),1)`); ok(await a.until(`!!window.__rec && document.querySelector('.gc-m').getAttribute('aria-pressed')==='true'`, 3000), 'после согласия слушает', await a.ev('window.__rec&&__rec.lang'));
    await a.ev(`(__rec.onresult({results:[[{transcript:'с наступающим'}]]}),__rec.stop(),1)`); ok(await a.ev(`document.querySelector('.gc-i').value==='с наступающим' && document.querySelector('.gc-m').getAttribute('aria-pressed')==='false' && __said.length`) === 1, 'речь стала текстом в строке и сама не ушла');
    // скрыть
    await a.ev(`([...document.querySelectorAll('.gc-log button.gc-n')].pop().click(),1)`); await a.snap('pc-who'); await a.ev(`(document.querySelector('.gc-who .gc-k').click(),D37GameChat.open(false),__hear(1,'ещё слово'),1)`); await sleep(200);
    ok(!(await feed(a)).includes('ещё слово') && !(await a.ev(`[...document.querySelectorAll('.gc-b')].some(e=>/Новым/.test(e.textContent))`)), 'скрытый не виден ни в списке, ни в облачках');
    await a.ev(`(__R.online=false,1)`); await sleep(1200); ok(await a.ev(`document.querySelector('.gc-fab').hidden`), 'нет комнаты — нет чата'); console.log('  ошибки страницы', a.errs); await a.close();
    // без входа: фразы и смайлы, голоса и строки нет
    const g = await open({}); await g.ev(`(D37GameChat.open(true),1)`); ok(await g.ev(`document.querySelector('.gc-f').hidden && !document.querySelector('.gc-why').hidden && document.querySelectorAll('.gc-ph .gc-k').length===16`), 'без входа — готовые фразы', await g.ev(`document.querySelector('.gc-why').textContent`));
    await g.ev(`(document.querySelectorAll('.gc-ph .gc-k')[0].click(),1)`); await sleep(200); ok((await g.ev('__said'))[0] === '/p 0', 'фраза ушла номером'); for (let i = 0; i < 9; i++) await g.ev(`(D37GameChat.open(true),document.querySelector('.gc-e').click(),1)`); ok((await g.ev('__said')).length === 4, 'не чаще четырёх за шесть секунд'); await g.close();
    // ребёнок, вошедший на сайт
    const k = await open({ uid: UIDS[1] }); await k.ev(`(D37Age.kid=()=>true,D37GameChat.open(true),1)`); ok(await k.ev(`document.querySelector('.gc-f').hidden`), 'ребёнку — только фразы и смайлы'); await k.close();
    // телефон, по-английски
    const f = await open({ phone: true, uid: UIDS[0], lang: 'en' });
    for (const [w, h, n] of [[390, 844, 'прямо'], [844, 390, 'боком'], [667, 375, 'малый боком']]) {
      await f.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await sleep(500); await f.ev(`(D37GameChat.open(false),__hear(1,'/p 0'),__hear(1,'догоняй!'),1)`); await sleep(300); await f.snap('phone-' + w + '-talk');
      await f.ev(`(D37GameChat.open(true),1)`); await sleep(200); await f.snap('phone-' + w + '-open');
      const r = await f.ev(`(()=>{const R=q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)},o=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];const w=R('.gc'),b=R('.gc-fab');return {w,b,form:R('.gc-f'),over:[...document.querySelectorAll('.hub-pausebtn,.jn-gbtn,.gb-fab')].filter(e=>e.offsetParent&&(()=>{const q=e.getBoundingClientRect();return o(b,[q.left,q.top,q.right,q.bottom])})()).map(e=>e.className)}})()`);
      ok(r.w[0] >= 0 && r.w[1] >= 0 && r.w[2] <= w && r.w[3] <= h && r.form[3] <= h && !r.over.length, 'телефон ' + n + ': окно целиком на экране, кнопка никого не закрывает', r); }
    const ru = await f.ev(`[...document.querySelectorAll('.gc,.gc-fab')].flatMap(e=>[e,...e.querySelectorAll('*')]).flatMap(e=>[e.title,e.placeholder,e.getAttribute('aria-label'),e.children.length||e.closest('[data-no-i18n]')?'':e.textContent]).filter(x=>x&&/[а-яё]/i.test(x))`); ok(!ru.length, 'по-английски всё переведено', [...new Set(ru)]); await f.close();
  } catch (e) { bad++; console.log('УПАЛО', e.stack); }
  console.log(bad ? 'НЕ ПРОШЛО: ' + bad : 'всё прошло'); site.stop(); process.exit(bad ? 1 : 0);
})();
