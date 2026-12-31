// newyear-e2e.cjs — новогодний двор без его движка: страницы сайта настоящие (Chrome headless, без звука), движок — заглушка этого теста.
//  время и искры уходят движку; кнопки гостя и пульт хозяина (ПК и телефон боком и прямо); фото — из того же кадра (WebGPU); общее фото; полная
//  комната ведёт в соседнюю, третий приходит туда же; хозяин перезагрузил пустой двор — двор снова его; в другой игре кнопок нет.
// Запуск из корня сайта: node scripts/newyear-e2e.cjs   (SHOTS=папка — картинки)
const http = require('http'), fs = require('fs'), path = require('path');
process.env.D37_BLOCK = process.env.D37_BLOCK || '*supabase.co*,*discord*,*googlesyndication*,*yandex*,*dan4ik37.com*';
const { rtHub, startSite, chrome, READY, UIDS, FRIENDS, sleep } = require('./t175-e2e.cjs');
const S = path.join(__dirname, '..'), OUT = process.env.SHOTS || '', only = process.argv[2] || '';
const ENGINE = `export async function start(o){
  const cmds = window.__cmds = window.__cmds || [], hud = window.__hud = [];
  const c = document.createElement('canvas'); c.className = 'd37h-canvas'; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; c.width = 640; c.height = 360; o.root.append(c);
  let draw, dead = false, show = true;
  const gpu = navigator.gpu && await navigator.gpu.requestAdapter().then(a => a && a.requestDevice()).catch(() => null);
  if (gpu) { const x = c.getContext('webgpu'); x.configure({ device: gpu, format: navigator.gpu.getPreferredCanvasFormat() });
    draw = () => { const e = gpu.createCommandEncoder(); e.beginRenderPass({ colorAttachments: [{ view: x.getCurrentTexture().createView(), clearValue: show ? { r: 0, g: 0, b: 1, a: 1 } : { r: 0.1, g: 0.45, b: 0.2, a: 1 }, loadOp: 'clear', storeOp: 'store' }] }).end(); gpu.queue.submit([e.finish()]); }; }
  else { const x = c.getContext('2d'); draw = () => { x.fillStyle = show ? '#00f' : '#1a7333'; x.fillRect(0, 0, 640, 360); }; }
  window.__gpu = !!gpu;
  const st = { app: null, loaded: true, frames: 0, pool: [] }, say = m => o.onMessage(m), R = { online: false, code: '', host: 0, me: 0, n: 1, max: 12, vis: 'code' };
  const pres = window.__pres = p => { Object.assign(R, p || {}); say({ t: 'mode', data: { kind: 'presence', game: 'newyear', session: R.code, vis: R.vis, n: R.n, max: R.max, joinable: true } }); };
  const seat0 = window.__seat0 = on => say({ t: 'mode', data: { kind: 'newyear', ev: 'host', on } });
  window.__say = say;
  st.app = { admin(t){ cmds.push(t); const l = /lobby limit (\\d+)/.exec(t); if (l) pres({ max: +l[1] }); return 'ок: ' + t; }, set_game_hud(v){ show = v; hud.push(v); }, audio_veil(){}, audio_mute(){}, planet_stats(){ return '{"queued":0}'; } };
  const frame = () => { if (dead) return; st.frames++; draw(); requestAnimationFrame(frame); }; requestAnimationFrame(frame);
  let onEvent = () => {};
  const h = { state: st, send(){}, pause(){}, resume(){}, pauseMenu(){}, dispose(){ dead = true; c.remove(); },
    lobby: { state: () => ({ online: R.online, code: R.code, host: R.host, me: R.me, key: 77 }), rejoinKey(){}, meta(g, vis){ R.vis = vis; }, limit(g, n){ pres({ max: n }); }, leave(){ R.online = false; } },
    net: { ok: () => true, onSend(){}, onEvent(f){ onEvent = f; }, host(g, code){ Object.assign(R, { online: true, code, host: 1, me: 1, n: 1 }); seat0(true); setTimeout(pres, 50); }, join(g, code){ Object.assign(R, { code, host: 1, me: 2, online: false }); },
      peerJoined(){ if (R.me === 1) pres({ n: R.n + 1 }); else { R.online = true; seat0(false); pres({ n: 2 }); } }, peerLeft(){}, deliver(){}, failed(){} } };
  setTimeout(() => { say({ t: 'ready' }); say({ t: 'loaded' }); seat0(true); }, 100);
  return h; }`;
const js = 'text/javascript';
let list = fs.readFileSync(S + '/js/core/engine-games.js', 'utf8');
if (!/"id":"newyear"/.test(list)) list = list.replace('\n];', ',\n  {"id":"newyear","game":"newyear","title":"Новый год с dan4ik37","icon":"🎄","about":"","people":16,"age":0,"scene":"newyear","page":"e-newyear","menu":true}\n];');
const cfg = JSON.parse(fs.readFileSync(S + '/d37-config/games/newyear.json', 'utf8')); cfg.engine.build = 'abcdef1234';
const OV = { '/js/core/engine-games.js': [js, list], '/d37-config/games/newyear.json': ['application/json', JSON.stringify(cfg)], '/d37-builds/abcdef1234/build.json': ['application/json', '{"id":"abcdef1234","bridge":1,"wasm_raw":1}'], '/d37-builds/abcdef1234/engine-host.js': [js, ENGINE] };
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x === undefined ? '' : ' ' + JSON.stringify(x))); };
(async () => {
  const site = await startSite(rtHub()), b = new URL(site.base), pages = [];
  const srv = http.createServer((q, r) => { const o = OV[q.url.split('?')[0]]; if (o) { r.writeHead(200, { 'Content-Type': o[0] + '; charset=utf-8', 'Cache-Control': 'no-store' }); return r.end(o[1]); }
    const p = http.request({ host: b.hostname, port: b.port, path: q.url, method: q.method, headers: q.headers }, a => { r.writeHead(a.statusCode, a.headers); a.pipe(r); }); p.on('error', () => { try { r.writeHead(502); r.end(); } catch (e) {} }); r.on('close', () => p.destroy()); q.pipe(p); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const B = 'http://127.0.0.1:' + srv.address().port;
  const open = async (o, u, fr) => { const p = await chrome(Object.assign({ adult: true, theme: 'dark' }, o)); pages.push(p); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('d37_hub_v2','1');${process.env.INIT || ''}}catch(e){}` + (o.uid ? `addEventListener('load',()=>{${FRIENDS(o.uid)}});` : '') });
    p.go = async u => { await p.send('Page.navigate', { url: B + u }); return p.until(READY, 90000); }; p.snap = async m => { if (!OUT) return; fs.mkdirSync(OUT, { recursive: true }); const r = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(OUT, m + '.jpg'), Buffer.from(r.data, 'base64')); };
    await p.go(u); return p; };
  const UP = `!!document.querySelector('.gb:not([hidden])') && document.querySelector('.hub-load').hidden`;
  const seen = q => `(e=>!!e&&!e.hidden&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>0)(document.querySelector('${q}'))`;
  try {
    // ── один: время, искры, кнопки, пульт, фото
    const a = await open({}, '/hub/play/newyear/v-solo');
    ok(await a.until(UP, 60000), 'двор открылся, кнопки на месте'); await sleep(2500);
    let c = await a.ev('__cmds'); const t = c.filter(x => / clock /.test(x)).map(x => +x.split(' ').pop());
    ok(t.length >= 4 && Math.abs(t[t.length - 1] - Date.now()) < 4000, 'время сервера ушло движку', [t.length, t[t.length - 1] - Date.now()]);
    ok(await a.ev('D37NewYear.clock.known && Math.abs(D37NewYear.utc()-Date.now())<700 && D37NewYear.clock.hi-D37NewYear.clock.lo'), 'сдвиг времени найден, точность мс', await a.ev('Math.round(D37NewYear.clock.hi-D37NewYear.clock.lo)'));
    ok(c.includes('game newyear sparks 5200'), 'ПК: искры все', [c.find(x => /sparks/.test(x)), await a.ev("({weak:D37Hub._st.weak,gl:D37Hub._st.gl,perf:autoDetectPerf(),still:matchMedia('(prefers-reduced-motion: reduce)').matches,cores:navigator.hardwareConcurrency,mem:navigator.deviceMemory})")]);
    ok(await a.ev(seen('.gb-b[title="Салюты"]')), 'хозяин видит «Салюты»'); await a.snap('pc-bar');
    await a.ev(`(document.querySelector('.gb-b[title="Салюты"]').click(),1)`); ok(await a.ev(seen('.gb-sheet')), 'пульт открылся'); await sleep(200); await a.snap('pc-panel');
    await a.ev(`(D37NewYear.state.ui.tune.click(),1)`); await sleep(300); ok(await a.ev(seen('.nyd-vol')), 'ползунок громкости открылся', await a.ev(`(r=>[r.width,r.height])(document.querySelector('.nyd-vol').getBoundingClientRect())`)); await a.snap('slider');
    const put = v => a.ev(`(r=>{r.value=${v};r.dispatchEvent(new Event('input',{bubbles:true}));return [localStorage.getItem('d37_music_vol'),localStorage.getItem('d37_newyear_mute'),D37NewYear.state.ui.off.textContent]})(document.querySelector('.nyd-vol'))`);
    const v0 = await put(0), v7 = await put(70); ok(v0[1] === '1' && v7[0] === '70' && v7[1] === '0', 'ползунок: ноль выключает, выше включает', [v0, v7]);
    if (process.env.ONLY_SOUND) { console.log('ошибки', JSON.stringify(a.errs)); for (const p of pages) p.close(); process.exit(0); }
    await a.ev(`(document.querySelector('.gb-b[title="Салюты"]').click(),1)`);
    await a.ev(`(document.querySelectorAll('.nyd-hue')[3].click(),document.querySelector('[data-k=heart]').click(),document.querySelector('[data-k=ring]').click(),1)`); await sleep(300); await a.ev(`(document.querySelector('[data-k=volley]').click(),1)`);
    c = await a.ev('__cmds'); ok(c.includes('game newyear fire heart 2') && !c.some(x => /fire ring/.test(x)) && c.includes('game newyear volley'), 'салют с цветом; не чаще четырёх в секунду');
    await a.ev(`(document.querySelector('[data-k=count]').click(),1)`); ok(await a.until(`!!document.querySelector('.sure')`, 3000) && !(await a.ev('__cmds')).some(x => /count/.test(x)), 'отсчёт сначала спрашивает'); await a.ev(`(dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape'})),1)`); await sleep(400);
    await a.ev(`(HTMLAnchorElement.prototype.click=function(){window.__saved=[this.download,this.href]},document.querySelector('.gb-b[title="Фото с ёлкой"]').click(),1)`);
    ok(await a.until('!!window.__saved', 8000), 'фото сохраняется', await a.ev('window.__saved&&__saved[0]'));
    const px = `(async u=>{const m=await createImageBitmap(await (await fetch(u)).blob()),k=new OffscreenCanvas(m.width,m.height).getContext('2d');k.drawImage(m,0,0);return [m.width,m.height,...k.getImageData(320,180,1,1).data]})`;
    const q = await a.ev(px + '(__saved[1])'); ok(q[0] === 640 && q[5] === 255 && q[3] > 90 && q[4] < 90, 'в фото кадр игры без её надписей' + (await a.ev('__gpu') ? ' (WebGPU)' : ' (2d)'), q);
    ok(await a.ev('__hud[__hud.length-1]===true && !document.querySelector(".hub-play").classList.contains("nyd-shot")'), 'надписи и кнопки вернулись');
    await a.ev(`(__say({t:'mode',data:{kind:'newyear',ev:'photo'}}),1)`); await sleep(1500); ok(await a.ev(`document.querySelector('.nyd-count')?.textContent==='3' && !(${seen('.gb')})`), 'общее фото: счёт идёт, кнопок нет'); await a.snap('pc-count');
    ok(await a.until(`!!document.querySelector('.nyd-card img')`, 6000), 'предлагает «Сохранить фото»'); await sleep(200); await a.snap('pc-card'); await a.ev(`(window.__saved=0,document.querySelector('.nyd-card button').click(),1)`); ok(await a.ev('!!__saved && !document.querySelector(".nyd-card")'), 'сохранено');
    await a.ev(`(__seat0(false),1)`); await sleep(700); ok(await a.ev(`!(${seen('.gb-b[title="Салюты"]')}) && !(${seen('.gb-sheet')}) && ${seen('.gb-b[title="Хлопушка"]')}`), 'не хозяин — только хлопушка, огонь и фото');
    await a.go('/hub'); await sleep(1200); ok(await a.ev(`!document.querySelector('.gb')&&!D37NewYear.state`), 'вне двора кнопок нет', await a.ev(`[location.pathname,D37Hub._st.opt,!!document.querySelector('.gb')]`));
    await a.go('/'); await sleep(1500); ok(await a.ev("document.documentElement.classList.contains('ny') && getComputedStyle(document.documentElement).position==='static' && getComputedStyle(document.documentElement).display==='block'"), 'новогодний вид сайта (html.ny) кнопками двора не задет'); ok(await a.ev(seen('#nhNewYear')), 'на главной есть кнопка двора', await a.ev(`document.querySelector('#nhNewYear').innerText`)); await a.snap('home-pc');
    await a.ev(`(document.querySelector('#nhNewYear').click(),1)`); ok(await a.until(`location.pathname==='/hub/mode/e-newyear' && /Новый год с dan4ik37/.test(document.body.innerText)`, 15000), 'она ведёт на страницу двора', await a.ev('location.pathname')); await sleep(1200); await a.snap('home-to');
    console.log('  ошибки страницы', a.errs); await a.close(); pages.pop();
    // ── телефон: прямо и боком
    const f = await open({ phone: true }, '/hub/play/newyear/v-solo'); ok(await f.until(UP, 60000), 'телефон: двор'); await sleep(600);
    ok((await f.ev('__cmds')).includes('game newyear sparks 900'), 'телефон: искр меньше');
    for (const [w, h, n] of [[390, 844, 'прямо'], [844, 390, 'боком'], [667, 375, 'малый боком']]) { await f.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await sleep(500);
      await f.snap('phone-' + w + '-bar'); await f.ev(`(document.querySelector('.gb-sheet').hidden&&document.querySelector('.gb-b[title="Салюты"]').click(),1)`); await sleep(200); await f.snap('phone-' + w + '-panel');
      const r = await f.ev(`(()=>{const R=q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)};return {bar:R('.gb-fab'),panel:R('.gb-sheet'),small:[...document.querySelectorAll('.gb-k,.gb-b,.gb-x,.gb-fab')].filter(b=>b.offsetParent&&Math.min(b.offsetWidth,b.offsetHeight)<48).length,wide:document.documentElement.scrollWidth>innerWidth+1}})()`);
      // низ слева (стик) и низ справа (кнопки игры): джойстик 150 точек, кнопки 136
      const hit = (a, x0, y0, x1, y1) => a[0] < x1 && a[2] > x0 && a[1] < y1 && a[3] > y0, corner = a => hit(a, 0, h - 170, 150, h) || hit(a, w - 136, h - 200, w, h);
      ok(!corner(r.bar) && !corner(r.panel) && !r.small && !r.wide && r.panel[2] <= w && r.panel[3] <= h, 'телефон ' + n + ': не закрывает стик и кнопки, всё под палец', r); }
    await f.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await f.go('/'); await sleep(1500); await f.snap('home-phone'); ok(await f.ev(seen('#nhNewYear')+'&& Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)<=391&&document.querySelector("#nhNewYear").getBoundingClientRect().right<=390'), 'телефон: кнопка на главной, страница не шире экрана');
    await f.close(); pages.pop();
    // ── полная комната
    if (only !== 'ui') {
      const code = 'KMNPQR', host = `sessionStorage.setItem('d37join_host',JSON.stringify({code:'${code}',vis:'code',max:2,ages:'all',name:'',map:'',opts:{},t:Date.now()}))`;
      const m = await open({ uid: UIDS[0] }, '/hub'); await m.ev(`(${host},1)`); await m.go('/hub/play/newyear/' + code);
      ok(await m.until('D37Join.state.online', 30000), 'хозяин держит двор'); await sleep(1500); await m.ev('(__pres({n:2,max:2}),1)'); await sleep(800);
      const g = await open({ uid: UIDS[1] }, '/hub/play/newyear/' + code), ng = await g.until(`D37Join.state.online && !location.pathname.endsWith('${code}')`, 60000), to = await g.ev('location.pathname');
      ok(ng, 'двор полный — гость в соседнем, он там хозяин', [to, await g.ev('D37Join.state.last&&D37Join.state.last.host===D37Join.state.last.me')]); await g.snap('next-yard');
      const k = await open({ uid: UIDS[2] }, '/hub/play/newyear/' + code), nk = await k.until(`D37Join.state.online && !location.pathname.endsWith('${code}')`, 60000), to2 = await k.ev('location.pathname');
      ok(nk && to === to2 && await k.ev('D37Join.state.last.host!==D37Join.state.last.me'), 'третий пришёл в тот же соседний двор гостем', [to2, await k.ev('D37JoinP2P.diagLine()')]);
      ok(await k.ev(`!(${seen('.gb-b[title="Салюты"]')})`), 'у него пульта нет');
      // ── салюты хозяина сайта во всех дворах: другая комната, ключ сделан его браузером, остальным дан открытый
      if (await m.ev('!!window.D37NewYearShow')) {
        const o = await open({ uid: UIDS[3] || UIDS[0] }, '/hub/play/newyear/v-solo'); await o.until(UP, 60000);
        const pub = await o.ev(`D37NewYearShow.make().then(k=>k.pub)`), solid = await o.ev(`D37NewYearShow.load().then(k=>[k.priv.extractable,crypto.subtle.exportKey('pkcs8',k.priv).then(()=>'вынесли',()=>'нельзя')]).then(async a=>[a[0],await a[1]])`);
        ok(pub.length === 87 && solid[0] === false && solid[1] === 'нельзя', 'ключ сделан, закрытую часть вынести нельзя', solid);
        const same = await o.ev(`D37NewYearShow.make().then(k=>k.pub)`); ok(same === pub, 'второй раз ключ тот же');
        for (const p of [o, g, k]) { await p.ev(`(localStorage.setItem('d37_ny_show_key','${pub}'),1)`); }
        await o.go('/hub/play/newyear/v-solo'); await o.until(UP, 60000); await g.go(to); await k.go(to); for (const p of [g, k]) await p.until('D37Join.state.online', 60000);
        for (const p of [o, g, k]) await p.until('D37NewYearShow.up || !!D37NewYear.state', 5000); await sleep(3000);
        const both = [g, k], isM = await Promise.all(both.map(p => p.ev('D37NewYear.host()'))), hostP = both[isM.indexOf(true)], memP = both[isM.indexOf(false)];
        ok(!!hostP && !!memP, 'в соседнем дворе хозяин и гость', isM);
        await o.ev(`(currentRole='admin',document.querySelector('.nyd-show')?.remove(),D37NewYearShow.ui(document.querySelector('.gb-sheet')),document.querySelector('.gb-b[title="Салюты"]').click(),1)`); await sleep(400);
        await o.snap('show-panel'); await o.ev(`(document.querySelector('.nyd-show button').click(),1)`); await sleep(1500);
        ok(await o.ev('D37NewYearShow.sending'), 'показ начат', await o.ev(`document.querySelector('.nyd-show').innerText`));
        await hostP.until(`__cmds.includes('game newyear strip off')`, 8000);
        ok(await hostP.ev(`__cmds.includes('game newyear strip off') && document.querySelector('.gb-b[title="Салюты"]').hidden`), 'в другой комнате пульт спрятан');
        await o.ev(`(document.querySelector('[data-k=palm]').click(),1)`); await sleep(1200);
        const got = p => p.ev(`__cmds.filter(x=>/fire palm/.test(x)).length`);
        ok(await got(hostP) === 1 && await got(o) === 1 && await got(memP) === 0, 'салют запустили обе комнаты по разу, гость — нет', [await got(o), await got(hostP), await got(memP)]);
        // чужие письма: без подписи, с чужим ключом, повтор настоящего, лишнее слово
        await memP.ev(`(async()=>{const c=window.__d37P2PChannel('newyear-show-1','spy');let real=0;c.on('broadcast',{event:'c'},m=>{real=m.payload});await new Promise(r=>c.subscribe(r));window.__spy={c,get real(){return real}};return 1})()`); await sleep(500);
        await o.ev(`(document.querySelector('[data-k=willow]').click(),1)`); await sleep(1000);
        const forged = await memP.ev(`(async()=>{const t=Math.round(D37NewYear.utc()),sig=async(k,m)=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,new TextEncoder().encode(['d37-newyear-show',1,m.t,m.n,m.c].join('|')))))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');
          const p=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);const say=x=>__spy.c.send({event:'c',payload:x});const real=__spy.real;
          const m={t,n:t+50,c:'fire heart'};m.s=await sig(p.privateKey,m);await say(m);await say({t,n:t+60,c:'finale',s:'A'.repeat(86)});await say(real);await say(Object.assign({},real,{c:'fire year'}));await say(Object.assign({},real,{n:real.n+99}));return real&&real.c})()`); await sleep(1500);
        const after = await hostP.ev(`__cmds.filter(x=>/ (fire|finale|volley|count)/.test(x)).slice(-6)`);
        ok(/willow/.test(forged || '') && after.filter(x => /willow/.test(x)).length === 1 && !after.some(x => /heart|finale|year [a-z]*year/.test(x)), 'подделка, чужой ключ и повтор не проходят', [forged, after]);
        await o.ev(`(document.querySelector('.nyd-show button').click(),1)`); await sleep(2500);
        ok(await hostP.ev(`__cmds[__cmds.length-1]==='game newyear strip on' || __cmds.lastIndexOf('game newyear strip on')>__cmds.lastIndexOf('game newyear strip off')`) && await hostP.ev(`!document.querySelector('.gb-b[title="Салюты"]').hidden`), 'показ кончился — пульт вернулся');
        await o.close(); pages.splice(pages.indexOf(o), 1);
      }
      // хозяин один и перезагрузил страницу
      await m.ev('(__pres({n:1,max:2}),1)'); await sleep(1500); await m.send('Page.reload'); await m.until(READY, 60000);
      ok(await m.until(`D37Join.state.online && D37Join.state.last.host===D37Join.state.last.me && location.pathname.endsWith('${code}')`, 40000), 'хозяин перезагрузил страницу — двор с тем же кодом снова его');
      console.log('  ошибки страниц', m.errs, g.errs, k.errs);
    }
  } catch (e) { bad++; console.error(e); } finally { for (const p of pages) await p.close(); srv.close(); site.stop(); }
  console.log(bad ? 'ПЛОХО: ' + bad : 'всё сошлось'); process.exit(bad ? 1 : 0);
})();
