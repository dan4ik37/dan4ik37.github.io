// site-shots.mjs — one real look at pages: PC and phone, both themes, own headless Chrome, own server (scripts/site-local.mjs).
//   node scripts/site-shots.mjs --out <folder> [--tag after] [--root <checkout>] [--pages "home=/,news=/news"] [--sizes pc,phone,tablet]
//   node scripts/site-shots.mjs --fit 1 [--pages …] [--langs en,hy,…|all] [--sizes small,phone,tablet,pc,wide] — no pictures: every page once per
//                               language, all widths, prints texts that do not fit their box (a translation is often longer than the Russian)
//                               [--themes dark,light] [--full 0|1] [--guest 1] [--js "<script run before the picture>"] [--reduced 1]
// Run it through heavy-lock as a light job (d37-core/spec/HEAVY_LOCK.md). Prints one line per picture: errors, layout shift, sideways
// scroll, elements wider than the screen, tap areas under 24 px; writes <tag>.json next to the pictures.
// Nothing leaves this PC as a write: everything but GET is answered here, sockets are stubbed, counters and ads are blocked.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { serve } from './site-local.mjs';

const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const OUT = path.resolve(A.out || '.'), TAG = A.tag || 'shot';
const PAGES = (A.pages || 'home=/').split(',').map(s => { const i = s.indexOf('='); return { name: s.slice(0, i), url: s.slice(i + 1) }; });
const SIZE = { pc: { w: 1440, h: 900, m: false, d: 1 }, phone: { w: 390, h: 844, m: true, d: 2 }, tablet: { w: 820, h: 1100, m: true, d: 1 }, wide: { w: 1920, h: 1000, m: false, d: 1 }, small: { w: 320, h: 640, m: true, d: 2 } };
const SIZES = (A.sizes || (A.fit === '1' ? 'small,phone,tablet,pc,wide' : 'pc,phone')).split(','), THEMES = (A.themes || 'dark,light').split(',');
const FULL = A.full !== '0', TMP = process.env.D37_TMP || (fs.existsSync('D:/d37-build/wt/tmp') ? 'D:/d37-build/wt/tmp' : os.tmpdir());
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BLOCK = /googlesyndication|doubleclick|adservice|mc\.yandex|_vercel\/insights|yandex\.ru\/ads|google-analytics/;
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const { srv, port } = await serve(0, A.root);
const prof = fs.mkdtempSync(path.join(TMP, 'shots-'));
const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check',
  '--hide-scrollbars', '--mute-audio', '--disable-extensions', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((ok, no) => { let s = ''; ch.stderr.on('data', d => { s += d; const m = /ws:\/\/\S+/.exec(s); if (m) ok(m[0]); }); setTimeout(() => no(new Error('Chrome did not start: ' + s.slice(0, 300))), 40000); });
const ws = new WebSocket(wsUrl); await new Promise(r => ws.addEventListener('open', r));
let id = 0; const wait = new Map(), on = [];
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id) { const p = wait.get(m.id); wait.delete(m.id); m.error ? p.no(new Error(m.error.message)) : p.ok(m.result); } else on.forEach(f => f(m)); });
const cdp = (method, params = {}, sessionId) => new Promise((ok, no) => { const n = ++id; wait.set(n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });

// texts wider (or, with a hidden overflow, taller) than their own box; scrollers, … and line-clamp are a choice, not an accident
const CUT = `(()=>{const out=[];for(const e of document.querySelectorAll('body *')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))continue;
  const c=getComputedStyle(e);if(c.visibility==='hidden'||c.display==='inline'||c.display==='none'||e.clientWidth<2||e.closest('.n-sr,[aria-hidden="true"],svg'))continue;const r=e.getBoundingClientRect();if(!r.width||!r.height||r.right<0||r.left>innerWidth)continue;
  const scroll=/auto|scroll/.test(c.overflowX+c.overflowY),dots=c.textOverflow==='ellipsis'||c.webkitLineClamp!=='none';let how='';
  if(!scroll&&!dots&&e.scrollWidth>e.clientWidth+1)how='+'+(e.scrollWidth-e.clientWidth)+'px';else if(!scroll&&!dots&&c.overflowY==='hidden'&&e.scrollHeight>e.clientHeight+3)how='v'+(e.scrollHeight-e.clientHeight)+'px';
  if(!how&&dots&&e.scrollHeight>e.clientHeight+3&&!e.closest('[translate="no"],.is-news'))how='clamped';
  if(how)out.push(e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+'.'+String(e.className.baseVal??e.className).split(' ')[0]+' '+how+' «'+e.textContent.trim().replace(/\\s+/g,' ').slice(0,44)+'»')}
  const D=document.documentElement;if(D.scrollWidth>innerWidth+1)out.unshift('PAGE sideways '+(D.scrollWidth-innerWidth)+'px');return out.slice(0,14)})()`;
const rows = [];
async function look(pg, sz, theme, fit) {
  const S = SIZE[sz];
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const errs = [], own = { n: 0, bytes: 0 }; const isOwn = new Map();
  const h = m => {
    if (m.sessionId !== s) return;
    const p = m.params;
    if (m.method === 'Runtime.exceptionThrown') errs.push((p.exceptionDetails.exception?.description || p.exceptionDetails.text || '').split('\n')[0].slice(0, 200));
    if (m.method === 'Network.responseReceived' && p.response.url.startsWith('http://localhost')) { isOwn.set(p.requestId, 1); own.n++; if (p.response.status >= 400 && !/insights/.test(p.response.url)) errs.push(p.response.status + ' ' + new URL(p.response.url).pathname); }
    if (m.method === 'Network.loadingFinished' && isOwn.has(p.requestId)) own.bytes += p.encodedDataLength;
    if (m.method === 'Fetch.requestPaused') {
      const { url, method } = p.request, local = url.startsWith('http://localhost');
      const c = BLOCK.test(url) ? cdp('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }, s)
        : !local && !/^(GET|HEAD|OPTIONS)$/.test(method) ? cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 503, responseHeaders: [{ name: 'access-control-allow-origin', value: '*' }, { name: 'content-type', value: 'application/json' }], body: Buffer.from('{"message":"offline test"}').toString('base64') }, s)
        : cdp('Fetch.continueRequest', { requestId: p.requestId }, s);
      c.catch(() => {});
    }
  };
  on.push(h);
  await Promise.all([cdp('Page.enable', {}, s), cdp('Runtime.enable', {}, s), cdp('Network.enable', {}, s), cdp('Fetch.enable', { patterns: [{ urlPattern: '*' }] }, s),
    cdp('Page.setDownloadBehavior', { behavior: 'deny' }, s).catch(() => {}),
    cdp('Emulation.setDeviceMetricsOverride', { width: S.w, height: S.h, deviceScaleFactor: S.d, mobile: S.m, screenWidth: S.w, screenHeight: S.h }, s),
    S.m ? cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, s) : 0,
    cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: A.reduced === '1' ? 'reduce' : 'no-preference' }] }, s)]);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{try{localStorage.setItem('d37_theme','${theme}');localStorage.setItem('d37_lang',(location.pathname.match(/^\\/(en|uk|kk|be|uz|ky|tg|az|hy|ka)(\\/|$)/)||[])[1]||'ru');${A.guest === '1' ? '' : "localStorage.setItem('d37_age',JSON.stringify({y:1996,v:1,t:Date.now()}));"}}catch(e){}
    window.WebSocket=class{constructor(){this.readyState=0}send(){}close(){}addEventListener(){}removeEventListener(){}};
    window.__m={cls:0,lcp:0};try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__m.cls+=e.value}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())__m.lcp=Math.round(e.startTime)}).observe({type:'largest-contentful-paint',buffered:true})}catch(e){}})()` }, s);
  const t0 = Date.now();
  await cdp('Page.navigate', { url: `http://localhost:${port}${pg.url}` }, s);
  for (let i = 0; i < 80; i++) { await sleep(250); const r = await cdp('Runtime.evaluate', { expression: 'document.readyState' }, s).catch(() => null); if (r && r.result.value === 'complete') break; }
  await sleep(+(A.settle || 3500));
  const ev = async x => (await cdp('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, s)).result.value;
  const js = A.js || pg.js; if (js) { await ev(js); await sleep(700); }
  if (fit) {
    let n = 0;
    for (const z of SIZES) {
      const Z = SIZE[z]; await cdp('Emulation.setDeviceMetricsOverride', { width: Z.w, height: Z.h, deviceScaleFactor: 1, mobile: Z.m, screenWidth: Z.w, screenHeight: Z.h }, s); await sleep(350);
      const cut = await ev(CUT); n += cut.length; rows.push({ page: pg.name, url: pg.url, size: z, cut });
      cut.forEach(c => console.log(`${pg.name} ${z}: ${c}`));
    }
    console.log(`${pg.name}: ${n ? n + ' do not fit' : 'fits'}, lang ${await ev('document.documentElement.lang')}`);
    on.splice(on.indexOf(h), 1); await cdp('Target.closeTarget', { targetId }); return;
  }
  const file = path.join(OUT, `${TAG}-${pg.name}-${sz}-${theme}.png`);
  const first = await cdp('Page.captureScreenshot', { format: 'png' }, s);
  fs.writeFileSync(file, Buffer.from(first.data, 'base64'));
  const info = await ev(`(()=>{const W=innerWidth,D=document.documentElement,vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=='hidden'&&c.display!=='none'};
    const wide=[...document.querySelectorAll('body *')].filter(e=>{if(!vis(e))return false;const r=e.getBoundingClientRect();if(r.right<=W+1||r.left>=W)return false;for(let p=e.parentElement;p;p=p.parentElement){const o=getComputedStyle(p).overflowX;if(o!=='visible')return false}return true}).slice(0,5).map(e=>e.tagName+'.'+String(e.className&&e.className.baseVal!==undefined?'':e.className).slice(0,40));
    const small=[...document.querySelectorAll('[class*="n-"] a,[class*="n-"] button,a[class*="n-"],button[class*="n-"]')].filter(e=>vis(e)&&(()=>{const r=e.getBoundingClientRect();return r.height<24||r.width<24})()&&getComputedStyle(e).display!=='inline').slice(0,8).map(e=>(e.className||e.tagName)+':'+(e.textContent||'').trim().slice(0,20));
    return{cut:${CUT},cls:+(__m.cls).toFixed(3),lcp:__m.lcp,h:D.scrollHeight,side:D.scrollWidth>W+1?D.scrollWidth-W:0,wide,small,h1:document.querySelectorAll('h1').length,title:document.title}})()`);
  if (FULL) {
    const H = Math.min(info.h, +(A.maxh || 7000));
    // lazy pictures and appear-on-scroll parts: walk the page once
    await ev(`(async()=>{for(let y=0;y<${H};y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,90))}scrollTo(0,0);await new Promise(r=>setTimeout(r,500))})()`);
    const f = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82, captureBeyondViewport: true, clip: { x: 0, y: 0, width: S.w, height: H, scale: S.m ? .75 : .8 } }, s);
    fs.writeFileSync(file.replace(/\.png$/, '-full.jpg'), Buffer.from(f.data, 'base64'));
  }
  on.splice(on.indexOf(h), 1);
  await cdp('Target.closeTarget', { targetId });
  const row = { page: pg.name, url: pg.url, size: sz, theme, ms: Date.now() - t0, ownFiles: own.n, ownKB: Math.round(own.bytes / 1024), ...info, errors: [...new Set(errs)].slice(0, 12) };
  rows.push(row);
  console.log(`${pg.name} ${sz} ${theme}: errors ${row.errors.length}, shift ${info.cls}, LCP ${info.lcp} ms, own ${row.ownFiles} files ${row.ownKB} KB raw, sideways ${info.side}px, h1 ${info.h1}${info.wide.length ? ', WIDE ' + info.wide.join(' ') : ''}${info.small.length ? ', SMALL ' + info.small.join(' | ') : ''}${info.cut.length ? ', CUT ' + info.cut.join(' | ') : ''}`);
  row.errors.forEach(e => console.log('   ! ' + e));
}
let bad = 0;
if (A.fit === '1') {
  const { LANGS } = await import('../api/_lib/i18n/langs.js');
  const codes = !A.langs ? ['ru'] : A.langs === 'all' ? LANGS.map(l => l.code) : A.langs.split(',');
  for (const c of codes) for (const pg of PAGES) { const url = c === 'ru' ? pg.url : '/' + c + (pg.url === '/' ? '' : pg.url); try { await look({ name: pg.name + '@' + c, url }, SIZES[0], THEMES[0], true); } catch (e) { bad++; console.log(`${pg.name}@${c}: FAILED ${e.message}`); } }
} else for (const pg of PAGES) for (const sz of SIZES) for (const th of THEMES) try { await look(pg, sz, th); } catch (e) { bad++; console.log(`${pg.name} ${sz} ${th}: FAILED ${e.message}`); }
fs.writeFileSync(path.join(OUT, TAG + '.json'), JSON.stringify(rows, null, 1));
try { await cdp('Browser.close'); } catch (e) {}
srv.close(); await sleep(600);
try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 4, retryDelay: 400 }); } catch (e) {}
process.exit(bad ? 1 : 0);
