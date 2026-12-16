// «Студия 3D» на НАШЕМ движке (EDITOR_ONE S7 / S8, js/games/studio3d-d37.js, флаг STUDIO_D37) в настоящем Chrome (headless,
// DevTools Protocol, без npm) на scripts/serve.py; движок — папка d37/ этого сайта (канал хаба, HUB_ENGINE). Путь человека через саму страницу студии:
//   урок «Первый мир за 5 минут» на месте → ярлык «⚡ Наш движок» → «🪟 Рядом» (старый | наш, тот же мир, та же камера) → «▶ Играть» —
//   мир идёт на нашем движке, кадры в движении (идём, бежим) → «■ Стоп» — мир как был;
//   шаблоны «Пустой», «Обби» (скрипты JS), «Площадка»; ворота: «Остров» (холмы, вода) и заготовка режима остаются на старом движке и
//   говорят почему; мир со скриптом на КАЖДОМ из шести языков (JS — дверь на касание, Lua — счётчик, C# — плавное движение, Java —
//   сообщение, Rust — монетка, C++ — крутилка; C++ и Rust собираются кнопкой сайта «⚙️ Собрать» — компиляторы с CDN, как у людей);
//   зависший скрипт убит за 3 с и на нашем движке; старый мир после игры открывается тем же.
// Запуск из корня сайта: node scripts/studio-d37-e2e.cjs [--gl 0|1] [--view phone|800|1920|3440|pc] [--only lesson,empty,obby,gate,hub,modes,pairs,oldshots,s8,adv,langs,old]
// Снимки — <D37_TMP>\shots\s3d-*.jpg (по умолчанию M:/d37/claude-tmp/studio/shots).
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const SITE = path.join(__dirname, '..');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TMP = process.env.D37_TMP || (fs.existsSync('M:/d37/claude-tmp') ? 'M:/d37/claude-tmp/studio' : path.join(require('os').tmpdir(), 'studio-d37'));
const SHOTS = path.join(TMP, 'shots');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const GL = A.gl === '1' ? '1' : '0', VIEWN = A.view || 'pc', ONLY = A.only ? new Set(A.only.split(/[,+]/)) : null;
const want = k => !ONLY || ONLY.has(k);
const EB = /^\/[a-z0-9_-]+\/$/i.test(process.env.D37_E2E_ENGINE || '') ? process.env.D37_E2E_ENGINE : '/d37/';   // the engine folder the page uses
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (c) { pass++; console.log('ok  ', name); } else { fail++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra).slice(0, 900)); } };
const VIEW = { phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, '800': { width: 800, height: 600, deviceScaleFactor: 1, mobile: false },
  '1920': { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false }, '3440': { width: 3440, height: 1440, deviceScaleFactor: 1, mobile: false }, pc: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false } };

function startServe(port){ return spawn('python', [path.join(SITE, 'scripts/serve.py'), String(port)], { cwd: SITE, env: { ...process.env, D37_SERVE_QUIET: '1' }, stdio: 'ignore' }); }
const getRaw = (port, p) => new Promise(res => http.get({ host: '127.0.0.1', port, path: p }, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)));
async function waitPort(port){ for (let i = 0; i < 100; i++) { if (await getRaw(port, '/robots.txt')) return true; await sleep(150); } return false; }
const BLOCK = ['*://*.googleapis.com/*', '*://*.googlesyndication.com/*', '*://*.doubleclick.net/*', '*://*.adtrafficquality.google/*', '*://*.yandex.ru/*', '*://*.yandex.net/*', '*://yastatic.net/*',
  '*://*.twitch.tv/*', '*://decapi.me/*', '*://*.ytimg.com/*', '*://*.youtube.com/*', '*://*.google-analytics.com/*', '*://*.googletagmanager.com/*', '*://localhost:*/_vercel/*', '*://127.0.0.1:*/_vercel/*', 'wss://*.supabase.co/*'];
const realErrors = errs => errs.filter(e => !/Failed to fetch|NetworkError|ERR_BLOCKED|ERR_INTERNET|net::|AbortError|googleapis|Twitch|ytimg|adsbygoogle|ym is not|insights|WebSocket connection|realtime/i.test(String(e)));

async function chrome(){
  fs.mkdirSync(TMP, { recursive: true });
  const port = 9600 + Math.floor(Math.random() * 300), profile = fs.mkdtempSync(path.join(TMP, 'chr-'));
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio',
    '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore', env: { ...process.env, TMP, TEMP: TMP } });
  let page = null;
  for (let i = 0; i < 80 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) {} if (!page) await sleep(250); }
  if (!page) { proc.kill(); throw new Error('Chrome не запустился'); }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const cb = new Map(), subs = new Set(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && cb.has(d.id)) { const [a, b] = cb.get(d.id); cb.delete(d.id); d.error ? b(new Error(d.error.message)) : a(d.result); } else if (d.method) subs.forEach(f => f(d)); };
  const send = (method, params = {}) => new Promise((a, b) => { const i = ++id; cb.set(i, [a, b]); ws.send(JSON.stringify({ id: i, method, params })); });
  subs.add(d => {
    if (d.method === 'Runtime.exceptionThrown') errs.push('exception: ' + (d.params.exceptionDetails?.exception?.description || d.params.exceptionDetails?.text || '').slice(0, 300));
    if (process.env.D37_E2E_CONSOLE && d.method === 'Runtime.consoleAPICalled') console.log('  [консоль ' + d.params.type + ' ' + new Date().toISOString().slice(11, 19) + ']', d.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 240));
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push('console.error: ' + d.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 300));
  });
  const ev = async (expr, ms = 60000) => { const r = await Promise.race([send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }), sleep(ms).then(() => ({ result: { value: '__timeout' } }))]); if (r.exceptionDetails) throw new Error(expr.slice(0, 80) + ': ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  const until = async (expr, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = await ev(expr, 10000); if (v && v !== '__timeout') return true; } catch (e) {} await sleep(200); } return false; };
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Page.setDownloadBehavior', { behavior: 'deny' });
  await send('Network.setBlockedURLs', { urls: BLOCK });
  // D37_E2E_FLAG=1: the page gets js/core/config.js with STUDIO_D37 = true (the flag as it would be after the switch-on
  // commit; the file on disk is not changed) — the check that decides the switch-on runs before it
  const FLAG = process.env.D37_E2E_FLAG === '1';
  // studio3: D37_E2E_ENGINE=/d37-s3/ — the page's engine folder (HUB_ENGINE in config.js) is that one: a lane's own pack, copied
  // next to d37/ for this test only (the site's d37/ stays the release's)
  const ENG = /^\/[a-z0-9_-]+\/$/i.test(process.env.D37_E2E_ENGINE || '') ? process.env.D37_E2E_ENGINE : '';
  await send('Fetch.enable', { patterns: [{ urlPattern: '*supabase.co/*', requestStage: 'Request' }, ...(FLAG || ENG ? [{ urlPattern: '*/js/core/config.js*', requestStage: 'Request' }] : [])] });
  subs.add(d => {
    if (d.method !== 'Fetch.requestPaused') return;
    const rq = d.params.request, u = rq.url, rid = d.params.requestId;
    if ((FLAG || ENG) && /\/js\/core\/config\.js/.test(u)) {
      let body = fs.readFileSync(path.join(SITE, 'js/core/config.js'), 'utf8');
      if (FLAG) body = body.replace(/const STUDIO_D37 = false/, 'const STUDIO_D37 = true');
      if (ENG) body = body.replace(/const HUB_ENGINE = '\/d37\/'/, `const HUB_ENGINE = '${ENG}'`);
      return send('Fetch.fulfillRequest', { requestId: rid, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript; charset=utf-8' }, { name: 'Cache-Control', value: 'no-store' }], body: Buffer.from(body).toString('base64') }).catch(() => {});
    }
    const reply = (code, body, type = 'application/json') => send('Fetch.fulfillRequest', { requestId: rid, responseCode: code, responseHeaders: [{ name: 'Content-Type', value: type }, { name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: '*' }, { name: 'Content-Range', value: '0-0/0' }], body: Buffer.from(body).toString('base64') }).catch(() => {});
    if (rq.method === 'OPTIONS') return reply(204, '');
    if (rq.method !== 'GET' && rq.method !== 'HEAD') return reply(/\/rpc\//.test(u) ? 200 : 403, /\/rpc\//.test(u) ? 'null' : '{"message":"запись в тесте запрещена"}');
    return reply(200, /\/auth\//.test(u) ? '{}' : '[]');
  });
  const L = { d37_perf: 'mid', d37_age_ask: String(Date.now() + 864e6), d37_app: JSON.stringify({ x: 1, v: 1 }), d37_fsr: 'native', d37_theme: 'dark' };
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `try{${Object.entries(L).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)});`).join('')}}catch(e){}` });
  const shot = async name => { fs.mkdirSync(SHOTS, { recursive: true }); const r = await Promise.race([send('Page.captureScreenshot', { format: 'jpeg', quality: 82 }), sleep(45000).then(() => null)]); if (!r) { errs.push('снимок ' + name + ': страница не ответила за 45 с (зависла?)'); console.log('FAIL', 'снимок ' + name + ' — страница не ответила за 45 с'); fail++; await hang('снимок ' + name); return null; } const f = path.join(SHOTS, `s3d-${name}-gl${GL}-${VIEWN}.jpg`); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('  снимок', f); return f; };
  const key = async (code, down) => { const k = { KeyW: ['w', 87], KeyS: ['s', 83], KeyE: ['e', 69], ShiftLeft: ['Shift', 16], Space: [' ', 32], KeyA: ['a', 65], KeyD: ['d', 68] }[code]; if (!k) throw new Error('key(): нет клавиши ' + code + ' в таблице'); await send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key: k[0], windowsVirtualKeyCode: k[1], nativeVirtualKeyCode: k[1] }); };
  const close = async () => { try { ws.close(); } catch (e) {} try { proc.kill(); } catch (e) {} await sleep(500); try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} };
  // видеопамять процесса GPU этого Chrome (счётчик Windows «GPU Process Memory», МБ; null, если не узнать)
  const gpuMem = () => { try {
    const tag = path.basename(profile).replace(/'/g, '');
    const BS = String.fromCharCode(92);   // обратная косая для пути счётчика
    const ps = `$p = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${tag}*' -and $_.CommandLine -like '*--type=gpu-process*' } | Select-Object -First 1; if ($p) { $c = Get-Counter ('${BS}GPU Process Memory(pid_' + $p.ProcessId + '*)${BS}Dedicated Usage'),('${BS}GPU Process Memory(pid_' + $p.ProcessId + '*)${BS}Shared Usage') -ErrorAction SilentlyContinue; $d = 0; $s = 0; foreach ($x in $c.CounterSamples) { if ($x.Path -like '*dedicated*') { $d += $x.CookedValue } else { $s += $x.CookedValue } }; '' + [math]::Round($d / 1MB) + ' ' + [math]::Round($s / 1MB) }`;
    const out = require('child_process').execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 20000 }).trim().split(/\s+/).map(Number);
    return out.length === 2 && out.every(Number.isFinite) ? { ded: out[0], shared: out[1] } : null;
  } catch (e) { return null; } };
  // процессы этого Chrome: тип, время ЦП (с), память (МБ) — при зависании видно, кто занят (страница или GPU)
  const procs = () => { try {
    const tag = path.basename(profile).replace(/'/g, '');
    const ps = `Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${tag}*' } | ForEach-Object { $t = if ($_.CommandLine -match '--type=([a-z-]+)') { $Matches[1] } else { 'browser' }; $g = Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue; if ($g) { $t + ':' + [math]::Round($g.CPU, 1) + 's:' + [math]::Round($g.PrivateMemorySize64 / 1MB) + 'MB' } }`;
    return require('child_process').execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 20000 }).trim().split(/\s+/).join(' ');
  } catch (e) { return 'нет: ' + String(e.message || e).slice(0, 80); } };
  // зависла: два снимка процессов через 5 с и видеопамять — в лог
  const ram = () => { try { return require('child_process').execFileSync('powershell', ['-NoProfile', '-Command', "$o = Get-CimInstance Win32_OperatingSystem; 'RAM free ' + [math]::Round($o.FreePhysicalMemory / 1MB, 1) + ' GB, commit free ' + [math]::Round($o.FreeVirtualMemory / 1MB, 1) + ' GB'"], { encoding: 'utf8', timeout: 20000 }).trim(); } catch (e) { return '?'; } };
  const hang = async why => { console.log('  ЗАВИСАНИЕ (' + why + ') процессы:', procs(), '| видеопамять', JSON.stringify(gpuMem()), '|', ram()); await sleep(5000); console.log('  … через 5 с:', procs()); };
  return { send, ev, until, shot, key, close, errs, gpuMem, procs, hang };
}
const READY = `typeof sbClient !== 'undefined' && !!window.D37Route && document.readyState === 'complete' && typeof gamesLoadScript === 'function'`;
const ST = `(window.D37E && D37E.studioD37 ? D37E.studioD37.state() : null)`;
const HOOK = `(() => { const E = window.D37E = window.D37E || {}; E.studioExt = E.studioExt || []; if (!E.studioExt.some(x => x.id === 'e2e')) E.studioExt.push({ id: 'e2e', mount(a){ window.__s3 = a; } }); return 1; })()`;
const OUT = `(document.querySelector('.s3-out')?.textContent || '')`;

// студия по адресу: дождаться редактора и проверки движка
async function open(B, hash, tag){
  await B.ev(`D37Route.go(${JSON.stringify(hash)}); 1`);
  const up = await B.until(`!!window.D37E?.studioD37 && !!document.querySelector('.s3 .s3-view canvas')`, 120000);
  ok(up, `${tag}: студия открылась (${hash})`);
  await B.ev(HOOK);
  await B.until(`!!window.__s3?.ed?.SC`, 20000);
  const g = await B.until(`${ST}?.gate !== null && ${ST}?.gate !== undefined`, 120000);
  ok(g, `${tag}: движок проверил мир (ворота)`, await B.ev(ST));
  return B.ev(ST);
}
// R2 круг 3: студия как в первый раз — уйти со страницы студии (она сохраняет мир, уходя), стереть её записи (миры, отметки
// урока), вернуться: «#/games/studio3d» снова открывает урок
async function fresh(B){
  await B.ev(`D37Route.go('#/'); 1`);
  await sleep(1500);
  await B.ev(`(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('d37_s3')) localStorage.removeItem(k); return 1; })()`);
}
// «▶ Играть» → на нашем движке, кадры в движении, «■ Стоп»
async function play(B, tag, frames = true){
  await B.ev(`document.querySelector('.s3-play').click(); 1`);
  const on = await B.until(`${ST}?.playing === true && ${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000);
  const st0 = await B.ev(ST, 20000);
  if (st0 === '__timeout') await B.hang(tag + ' «Играть»');
  ok(on, `${tag}: «▶ Играть» — мир играется на НАШЕМ движке`, st0);
  ok(await B.ev(`!window.__s3.ed.playing && document.querySelector('.s3-play').textContent.includes('Стоп')`), `${tag}: старый движок не запускался, кнопка «■ Стоп»`);
  ok(await B.until(`!document.querySelector('.s3x-sheet')`, 3000), `${tag}: листы редактора закрыты (как при игре на старом движке)`);
  await sleep(2500);
  await B.shot(`${tag}-play`);
  if (frames) {
    await B.ev(`document.querySelector('.s3d-stage canvas')?.focus(); 1`);
    await B.key('KeyW', true);
    for (let i = 0; i < 4; i++) { await sleep(300); await B.shot(`${tag}-walk${i}`); }
    await B.key('ShiftLeft', true);
    for (let i = 0; i < 3; i++) { await sleep(300); await B.shot(`${tag}-run${i}`); }
    await B.key('ShiftLeft', false); await B.key('KeyW', false);
    const me = await B.ev(`${ST}?.me`);
    ok(Array.isArray(me) && Math.hypot(me[0], me[2]) > 0.5, `${tag}: персонаж идёт по миру (движок сообщает место)`, me);
  }
  const before = await B.ev(`JSON.stringify(window.__s3.ed.SC.toJSON().objects)`);
  await B.ev(`document.querySelector('.s3-play').click(); 1`);
  ok(await B.until(`${ST}?.playing === false && document.querySelector('.s3-play').textContent.includes('Играть')`, 15000), `${tag}: «■ Стоп» — назад в редактор`);
  ok(await B.ev(`JSON.stringify(window.__s3.ed.SC.toJSON().objects)`) === before, `${tag}: мир в редакторе тот же (игра на движке его не трогает)`);
}

const FXW = [{"cls": "Effect", "p": {"kind": "magic", "pos": [-9, 1.2, 10], "color": "#d9ff8a"}}, {"cls": "Effect", "p": {"kind": "fountain", "pos": [-4.5, 0.2, 10]}}, {"cls": "Effect", "p": {"kind": "bubbles", "pos": [0, 0.2, 10]}}, {"cls": "Effect", "p": {"kind": "confetti", "pos": [4.5, 0.5, 10]}}, {"cls": "Effect", "p": {"kind": "rain", "pos": [16, 0, 24], "scale": 0.5}}, {"cls": "Effect", "p": {"kind": "snow", "pos": [-16, 0, 24], "scale": 0.5}}, {"cls": "Part", "p": {"pos": [-9, 0.1, 10], "size": [2.4, 0.2, 2.4], "color": "#635f62", "mat": "concrete"}}, {"cls": "Part", "p": {"pos": [-4.5, 0.1, 10], "size": [2.4, 0.2, 2.4], "color": "#635f62", "mat": "concrete"}}, {"cls": "Part", "p": {"pos": [0, 0.1, 10], "size": [2.4, 0.2, 2.4], "color": "#635f62", "mat": "concrete"}}, {"cls": "Part", "p": {"pos": [4.5, 0.1, 10], "size": [2.4, 0.2, 2.4], "color": "#635f62", "mat": "concrete"}}];
const GLW = [{"cls": "Part", "p": {"pos": [0, 2, 16], "size": [24, 4, 1], "color": "#c4281c", "mat": "brick"}}, {"cls": "Prefab", "p": {"kind": "tree", "pos": [-7, 0, 13]}}, {"cls": "Prefab", "p": {"kind": "bench", "pos": [6, 0, 13]}}, {"cls": "Part", "p": {"name": "Стекло", "pos": [-6, 2, 9], "size": [4, 4, 0.4], "color": "#b4d2e4", "mat": "glass"}}, {"cls": "Part", "p": {"name": "Лёд", "pos": [-1, 1, 9], "size": [3, 2, 3], "color": "#bfe9ff", "mat": "ice"}}, {"cls": "Part", "p": {"name": "Зона", "pos": [4.5, 1.5, 9], "size": [5, 3, 5], "color": "#22c55e", "mat": "neon", "alpha": 0.6, "collide": false}}, {"cls": "Part", "p": {"name": "Красное", "pos": [10, 2, 9], "size": [3, 4, 0.6], "color": "#ff0000", "alpha": 0.5}}, {"cls": "Part", "p": {"shape": "ball", "pos": [4.5, 1.2, 9], "size": [1.6, 1.6, 1.6], "color": "#f5cd30", "mat": "metal"}}];
async function run(port){
  const B = await chrome();
  try {
    await B.send('Emulation.setDeviceMetricsOverride', VIEW[VIEWN] || VIEW.pc);
    if (VIEWN === 'phone') { await B.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); }
    await B.send('Page.navigate', { url: `http://localhost:${port}/?gl=${GL}${process.env.D37_E2E_QS ? '&' + process.env.D37_E2E_QS : ''}` });
    ok(await B.until(READY, 90000), 'сайт загрузился');
    ok(await B.ev(`typeof STUDIO_D37 !== 'undefined' && STUDIO_D37 === true`), 'флаг STUDIO_D37 включён');

    // раздел прервался: один FAIL, клавиши отпущены, игра остановлена, страница ушла с мира — следующий раздел начинает с чистого места
    const abort = async (name, e) => {
      fail++; console.log('FAIL', 'раздел «' + name + '» прервался (дальше — следующие разделы)', String(e && e.stack || e).slice(0, 400));
      for (const k of ['KeyW', 'ShiftLeft', 'KeyE', 'KeyA', 'KeyD', 'KeyS', 'Space']) { try { await B.key(k, false); } catch (er) {} }
      try { if (await B.ev(`!!(${ST}?.playing || window.__s3?.ed?.playing)`, 10000)) { await B.ev(`document.querySelector('.s3-play')?.click(); 1`, 10000); await B.until(`!(${ST}?.playing || window.__s3?.ed?.playing)`, 15000); } } catch (er) {}
      try { await B.ev(`document.querySelector('.s3d-sheet .s3d-x')?.click(); D37Route.go('#/'); 1`, 10000); await sleep(1500); } catch (er) {}
    };
    if (want('lesson')) try {
      // первый раз в студии: урок открывается сам, мир — «Площадка»
      const s = await open(B, '#/games/studio3d', 'урок');
      ok(await B.until(`!!document.querySelector('.s3x-tut')`, 8000), 'урок: «Первый мир за 5 минут» на месте');
      await B.shot('lesson-editor');
      ok(s?.gate?.fits === true, 'урок: мир урока проходит ворота (движку хватает всего)', s?.gate);
      ok(await B.ev(`document.querySelector('.s3d-eng')?.textContent.includes('Наш движок')`), 'урок: ярлык «⚡ Наш движок»');
      await B.ev(`document.querySelector('.s3x-tut [data-l="close"]')?.click(); 1`);
      await B.ev(`document.querySelector('.s3d-side').click(); 1`);
      ok(await B.until(`${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000), 'урок: «🪟 Рядом» — наш движок справа');
      await sleep(4000);
      await B.shot('lesson-side');
      await B.ev(`document.querySelector('.s3d-side').click(); 1`);
      await play(B, 'lesson');
    } catch (e) { await abort('lesson', e); }
    for (const [k, tpl] of [['empty', 'empty'], ['obby', 'obby'], ['grass', 'grass']]) {
      if (!want(k) && !(k === 'grass' && want('empty'))) continue;
      try {
      const s = await open(B, '#/games/studio3d/new/' + tpl, 'шаблон ' + tpl);
      ok(s?.gate?.fits === true, `шаблон ${tpl}: проходит ворота`, s?.gate?.missing);
      await play(B, 'tpl-' + tpl, tpl !== 'grass');
      if (tpl === 'obby') ok((await B.ev(OUT)).includes('Скрипты запущены (наш движок)'), 'обби: скрипты (JavaScript) запущены на нашем движке', (await B.ev(OUT)).slice(-400));
      } catch (e) { await abort('tpl-' + tpl, e); }
    }
    if (want('gate')) try {
      const s = await open(B, '#/games/studio3d/new/island', 'ворота «Остров»');
      ok(s?.gate?.fits === false && (s.gate.missing || []).includes('terrain.relief'), 'ворота: «Остров» (холмы, вода) — пока на старом движке, причина названа', s?.gate);
      ok(await B.ev(`document.querySelector('.s3d-eng')?.textContent.includes('Старый')`), 'ворота: ярлык «🧱 Старый»');
      await B.ev(`document.querySelector('.s3d-eng').click(); 1`);
      await sleep(400);
      ok(await B.ev(`/холмы/.test(document.querySelector('.s3d-sheet')?.textContent || '')`), 'ворота: окно говорит по-русски, чего не хватает');
      await B.shot('gate-island');
      await B.ev(`document.querySelector('.s3d-sheet .s3d-x')?.click(); document.querySelector('.s3-play').click(); 1`);
      ok(await B.until(`!!window.__s3.ed.playing && !${ST}?.playing`, 20000), 'ворота: «▶ Играть» — на старом движке, как раньше');
      await sleep(1500); await B.shot('gate-island-r0');
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      await sleep(800);
      const blank = await B.ev(`'m-race' in (window.D37E.studioTemplates || {}) ? 'm-race' : ''`);   // studio3: m-obby теперь наш (hosted); «Гонка» ждёт part.alpha
      if (blank) {
        const s2 = await open(B, '#/games/studio3d/new/' + blank, 'заготовка режима ' + blank);
        ok(s2?.gate?.fits === false && s2?.gate?.fits_hosted === false && s2?.r1 !== true && (s2.gate.missing || []).includes('part.alpha'), `ворота: заготовка режима «${blank}» — на старом движке (полупрозрачные зоны — следующий шаг)`, s2?.gate?.missing);
      }
    } catch (e) { await abort('gate', e); }
    if (want('hub')) try {
      // studio3: хаб и студия — один канал движка (/d37/) и ОДИН экземпляр wasm на страницу. Сначала игра хаба
      // («Творческий режим»), потом студия в той же вкладке: игра хаба закрыта, движок студии запускается, wasm один.
      await B.ev(`performance.setResourceTimingBufferSize(20000); performance.clearResourceTimings(); D37Route.go('/hub/creative'); 1`);   // буфер больше 250 записей: игра хаба не вытеснит записи студии
      ok(await B.until(`!!window.D37Hub?.active && !!window.D37Hub?._st?.ready`, 180000), 'хаб → студия: «Творческий режим» хаба запустился', await B.ev(`({ a: window.D37Hub?.active, r: window.D37Hub?._st?.ready })`));
      await sleep(1500);
      const s1 = await open(B, '#/games/studio3d/new/m-obby', 'хаб → студия');
      ok(await B.ev(`!window.D37Hub?.active`), 'хаб → студия: игра хаба закрыта при входе в студию');
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      ok(await B.until(`${ST}?.playing === true && ${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000), 'хаб → студия: «Обби» играется на нашем движке после хаба', s1?.gate?.missing);
      await sleep(2000);
      await B.shot('hub-then-studio');
      const mods = await B.ev(`[...new Set(performance.getEntriesByType('resource').map(e => e.name).filter(n => /d37_web(_bg)?\.(js|wasm)/.test(n)).map(n => new URL(n).pathname + new URL(n).search))]`);
      ok(Array.isArray(mods) && mods.some(n => new RegExp(EB.replace(/\//g, '\/') + 'd37_web\.js$').test(n)) && !mods.some(n => /d37-preview|d37_web\.js\?/.test(n)), 'хаб → студия: один модуль движка на страницу (/d37/d37_web.js без копий)', mods);
      ok(await B.ev(`(async () => { const m = await import('${EB}d37_web.js'); return String(m.last_panic?.() || ''); })()`) === '', 'хаб → студия: движок не падал');
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      await B.until(`${ST}?.playing === false`, 15000);
    } catch (e) { await abort('hub', e); }
    if (want('modes')) try {
      // lane S: режимы игры без кода, [E] и клик — на НАШЕМ движке (правила режима считает страница, мир — движок)
      const s1 = await open(B, '#/games/studio3d/new/m-obby', 'режим «Обби»');
      ok(s1?.gate?.fits === false && s1?.gate?.fits_hosted === true && s1?.r1 === true, 'режимы: заготовка «Обби» — на нашем движке (не хватало только режима игры)', s1?.gate?.missing);
      ok(await B.ev(`document.querySelector('.s3d-eng')?.textContent.includes('Наш')`), 'режимы: ярлык «⚡ Наш движок»');
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      ok(await B.until(`${ST}?.playing === true && ${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000), 'режимы: «Обби» играется на нашем движке');
      ok(await B.until(`${ST}?.mode?.m === 'obby' && !!document.querySelector('.s3d-stage .s3x-mhud')`, 15000), 'режимы: табло режима на экране (🏃 Обби)', await B.ev(`${ST}?.mode`));
      ok(await B.until(`!!document.querySelector('.s3d-stage .s3x-count')`, 6000), 'режимы: отсчёт перед стартом');
      await B.shot('mode-obby-count');
      const p0 = await B.ev(`${ST}?.me`);
      await B.ev(`document.querySelector('.s3d-stage canvas')?.focus(); 1`);
      await B.key('KeyW', true); await sleep(700); await B.key('KeyW', false);
      const p1 = await B.ev(`${ST}?.me`);
      ok(Array.isArray(p0) && Array.isArray(p1) && Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) < 0.6, 'режимы: на отсчёте персонаж стоит (заморожен)', [p0, p1]);
      ok(await B.until(`${ST}?.mode?.ph === 'play'`, 12000), 'режимы: раунд начался');
      await B.key('KeyW', true); await sleep(900); await B.key('KeyW', false);
      const p2 = await B.ev(`${ST}?.me`);
      ok(Array.isArray(p2) && Math.hypot(p2[0] - p1[0], p2[2] - p1[2]) > 0.8, 'режимы: после старта персонаж идёт', [p1, p2]);
      ok(await B.ev(`/Беги|финиш/i.test(document.querySelector('.s3d-stage .s3x-mine')?.textContent || '')`), 'режимы: строка игрока «Беги к 🏁 финишу»');
      await B.shot('mode-obby-play');
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      ok(await B.until(`${ST}?.playing === false`, 15000), 'режимы: «■ Стоп»');
      ok(await B.ev(`!document.querySelector('.s3x-mhud') && !document.querySelector('.s3x-win')`), 'режимы: табло убрано после «Стоп»');
      // «Сбор монет»: монетку считает режим, она исчезает в мире движка, в редакторе мир тот же
      const s2 = await open(B, '#/games/studio3d/new/m-coins', 'режим «Сбор монет»');
      ok(s2?.r1 === true, 'режимы: «Сбор монет» — на нашем движке', s2?.gate?.missing);
      const before = await B.ev(`JSON.stringify(window.__s3.ed.SC.toJSON().objects)`);
      // монетка прямо на точке появления: первое касание после старта
      await B.ev(`(() => { const a = window.__s3, SC = a.ed.SC, sp = SC.all().find(o => o.cls === 'Spawn'); SC.add('Part', { name: 'Монетка у старта', shape: 'cyl', pos: [sp.pos[0], sp.pos[1] + 1.2, sp.pos[2]], rot: [0, 0, 90], size: [.3, 1.2, 1.2], color: '#f5cd30', mat: 'metal', collide: false, touch: 'coin' }); a.refresh?.(); return 1; })()`);
      await B.until(`${ST}?.r1 === true`, 8000);
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      ok(await B.until(`${ST}?.playing === true && ${ST}?.mode?.m === 'coins'`, 180000), 'режимы: «Сбор монет» играется на нашем движке');
      ok(await B.until(`(${ST}?.mode?.me?.s | 0) >= 1`, 20000), 'режимы: монетка у старта собрана — очко у игрока', await B.ev(`${ST}?.mode`));
      await B.shot('mode-coins');
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      await B.until(`${ST}?.playing === false`, 15000);
      ok((await B.ev(`window.__s3.ed.SC.all().filter(o => o.touch === 'coin').length`)) > 1, 'режимы: монетки в редакторе на месте (игра на движке мир не трогает)');
      // [E] и клик: дверь с Prompt у точки появления, кнопка с ClickDetector прямо по взгляду
      await open(B, '#/games/studio3d/new/empty', '[E] и клик');
      await B.ev(`(() => { const a = window.__s3, SC = a.ed.SC;
        const d = SC.add('Part', { name: 'Дверь', pos: [2.2, 2, -1], size: [1, 4, 3], color: '#a05a2c', mat: 'wood' });
        SC.add('Script', { name: 'E', code: 'script.Parent.Prompt("Открыть").Triggered.Connect(() => print("дверь открыта"));' }, d);
        const b = SC.add('Part', { name: 'Кнопка', pos: [0, 2.2, 3], size: [5, 4, 1], color: '#e11d48' });
        SC.add('Script', { name: 'клик', code: 'script.Parent.Clicked.Connect(() => print("кнопка нажата"));' }, b);
        a.refresh?.(); return 1; })()`);
      ok(await B.until(`${ST}?.r1 === true && (${ST}?.gate?.hosted || []).includes('script.prompt')`, 10000), '[E]: мир со скриптами Prompt и Clicked — на нашем движке', (await B.ev(ST))?.gate?.missing);
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      ok(await B.until(`${ST}?.playing === true && ${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000), '[E]: играем на нашем движке');
      ok(await B.until(`${ST}?.near?.id && document.querySelector('.s3d-use')?.hidden === false && /Открыть/.test(document.querySelector('.s3d-use').textContent)`, 15000), '[E]: у двери подсказка «[E] Открыть»', await B.ev(`${ST}?.near`));
      await B.shot('use-hint');
      await B.ev(`document.querySelector('.s3d-stage canvas')?.focus(); 1`);
      await B.key('KeyE', true); await sleep(120); await B.key('KeyE', false);
      ok(await B.until(`/дверь открыта/.test(document.querySelector('.s3-out')?.textContent || document.querySelector('.s3')?.textContent || '')`, 8000), '[E]: клавиша E — скрипт двери сработал');
      await B.ev(`document.querySelector('.s3d-use')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); 1`);
      await sleep(600);
      ok((await B.ev(`((document.querySelector('.s3-out')?.textContent || document.querySelector('.s3')?.textContent || '').match(/дверь открыта/g) || []).length`)) >= 2, '[E]: кнопка подсказки (палец) — тоже');
      await B.ev(`(() => { const c = document.querySelector('.s3d-stage canvas'), r = c.getBoundingClientRect(), o = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 7 }; c.dispatchEvent(new PointerEvent('pointerdown', o)); c.dispatchEvent(new PointerEvent('pointerup', o)); return 1; })()`);
      ok(await B.until(`/кнопка нажата/.test(document.querySelector('.s3-out')?.textContent || document.querySelector('.s3')?.textContent || '')`, 8000), 'клик: по детали на линии взгляда — скрипт Clicked сработал');
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      await B.until(`${ST}?.playing === false`, 15000);
    } catch (e) { await abort('modes', e); }
    if (want('oldshots')) try {
      // lane S: снимки СТАРОГО движка для пар «старый | наш» (наши — d37 play scenarios/studio-camp|fx|glass.ron движка): те же миры
      const r0 = async (tag, hash, objs) => {
        await open(B, hash, 'старый движок: ' + tag);
        if (objs) await B.ev(`(() => { const a = window.__s3, SC = a.ed.SC; for (const o of ${JSON.stringify(objs)}) SC.add(o.cls, o.p); a.refresh?.(); return 1; })()`);
        await B.ev(`localStorage.setItem('d37_s3_r0_' + (window.__s3.ed.placeId || ''), '1'); document.querySelector('.s3-play').click(); 1`);
        ok(await B.until(`!!window.__s3.ed.playing && !${ST}?.playing`, 30000), `старый движок: «${tag}» играется`);
        await sleep(3500); await B.shot('old-' + tag);
        await B.ev(`document.querySelector('.s3-play').click(); 1`); await sleep(900);
      };
      await r0('camp', '#/games/studio3d/new/camp');
      await r0('fx', '#/games/studio3d/new/empty', FXW);
      await r0('glass', '#/games/studio3d/new/empty', GLW);
      for (const k of ['m-obby', 'm-coins', 'm-koth', 'm-race', 'm-side', 'm-cams', 'm-survival']) await r0(k, '#/games/studio3d/new/' + k);
    } catch (e) { await abort('oldshots', e); }
    if (want('pairs')) try {
      // studio3 1b: the same worlds on OUR engine for the old | ours pairs (shots ours-<k>, the old ones — section oldshots);
      // the worlds the engine now plays must open on it (part.alpha: race, koth; view.side; view.fixed + night: cams, camp)
      const MUST = new Set(['m-race', 'm-koth', 'm-side']);
      for (const k of ['m-obby', 'm-coins', 'm-koth', 'm-race', 'm-side', 'm-cams', 'camp', 'm-survival']) {
        const g = await open(B, '#/games/studio3d/new/' + k, 'наш движок: ' + k);
        if (MUST.has(k)) ok(g?.r1 === true, `пары: «${k}» — на нашем движке`, g?.gate?.missing);
        if (!g?.r1) { console.log('pairs: ' + k + ' stays on the old engine:', JSON.stringify(g?.gate?.missing || [])); continue; }
        await B.ev(`document.querySelector('.s3-play').click(); 1`);
        ok(await B.until(`${ST}?.playing === true && ${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000), `пары: «${k}» играется на нашем движке`);
        await sleep(3500); await B.shot('ours-' + k);
        if (k === 'm-side') {
          // «сбоку»: вперёд не двигает, вправо — идёт
          await B.until(`!${ST}?.mode || ${ST}?.mode?.ph === 'play'`, 15000);   // после отсчёта
          const p0 = await B.ev(`${ST}?.me`);
          await B.ev(`document.querySelector('.s3d-stage canvas')?.focus(); 1`);
          await B.key('KeyW', true); await sleep(900); await B.key('KeyW', false);
          const p1 = await B.ev(`${ST}?.me`);
          await B.key('KeyD', true); await sleep(900); await B.key('KeyD', false);
          const p2 = await B.ev(`${ST}?.me`);
          ok(Array.isArray(p1) && Math.abs(p1[2] - p0[2]) < 0.05, 'пары: «сбоку» — W не уводит из плоскости', [p0, p1]);
          ok(Array.isArray(p2) && Math.abs(p2[0] - p1[0]) > 0.8 && Math.abs(p2[2] - p0[2]) < 0.05, 'пары: «сбоку» — D идёт вдоль плоскости', [p1, p2]);
          await B.shot('ours-m-side-walk');
        }
        await B.ev(`document.querySelector('.s3-play').click(); 1`);
        await B.until(`${ST}?.playing === false`, 15000);
      }
    } catch (e) { await abort('pairs', e); }
    if (want('s8')) try {
      // S8: незакреплённые детали (падают), огонь, зомби (догоняет и кусает) — на нашем движке
      await open(B, '#/games/studio3d/new/empty', 'S8 физика, огонь, зомби');
      await B.ev(`(() => { const a = window.__s3, SC = a.ed.SC;
        for (let i = 0; i < 4; i++) SC.add('Part', { name: 'Ящик ' + (i + 1), pos: [3 + (i % 2) * 0.4, 3 + i * 2.2, 6], size: [2, 2, 2], color: '#c08040', mat: 'wood', anchored: false });
        SC.add('Part', { name: 'Шар', shape: 'ball', pos: [-3, 6, 6], size: [2, 2, 2], color: '#e11d48', anchored: false });
        SC.add('Effect', { name: 'Огонь', kind: 'fire', pos: [0, 1, 9] });
        SC.add('NPC', { name: 'Зомби', look: 'zombie', act: 'follow', damage: 20, speed: .75, radius: 30, pos: [0, 0.2, 14], text: 'Ммм… мозги…' });
        a.refresh(); return SC.all().length; })()`);
      await B.until(`(${ST}?.gate?.needs || []).includes('npc.follow')`, 8000);
      const g0 = (await B.ev(ST))?.gate;
      // проверка 26.11: ящики на старом движке кувыркаются (Rapier), здесь пока только падают; у зомби там своя внешность —
      // такой мир остаётся на старом движке, и окно говорит почему
      ok(g0?.fits === false && ['part.loose.rigid', 'npc.look.zombie'].every(n => g0.missing.includes(n)), 'S8: мир с кувыркающимися ящиками и зомби — на старом движке, причины названы', g0);
      await B.ev(`document.querySelector('.s3d-eng').click(); 1`); await sleep(400);
      ok(await B.ev(`/кувыркаются/.test(document.querySelector('.s3d-sheet')?.textContent || '') && /внешность NPC/.test(document.querySelector('.s3d-sheet')?.textContent || '')`), 'S8: окно по-русски: «детали, которые падают и кувыркаются», «внешность NPC»');
      await B.ev(`document.querySelector('.s3d-sheet .s3d-x')?.click(); 1`);
      // те же огонь и NPC, который догоняет и кусает, но обычной внешности и с закреплёнными ящиками — на нашем движке
      await B.ev(`(() => { const a = window.__s3, SC = a.ed.SC; for (const o of SC.all()) { if (o.name.startsWith('Ящик ') || o.name === 'Шар') SC.set(o, 'anchored', true); if (o.cls === 'NPC') SC.set(o, 'look', 'random'); } a.refresh(); return 1; })()`);
      await B.until(`${ST}?.gate?.fits === true`, 8000);
      const g = (await B.ev(ST))?.gate;
      ok(g?.fits === true && ['fx.fire', 'npc.follow'].every(n => g.needs.includes(n)), 'S8: мир с огнём и NPC, который догоняет, проходит ворота', g);
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      ok(await B.until(`${ST}?.playing === true && ${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000), 'S8: играем на нашем движке');
      for (let i = 0; i < 6; i++) { await sleep(600); await B.shot(`s8-${i}`); }
      const hp0 = (await B.ev(ST))?.hp;
      // стоим и ждём зомби (он догоняет и кусает)
      let bitten = false;
      for (let i = 0; i < 40 && !bitten; i++) { await sleep(500); const h = (await B.ev(ST))?.hp; bitten = typeof h === 'number' && typeof hp0 === 'number' && h < hp0; }
      await B.shot('s8-bite');
      ok(bitten, 'S8: зомби догнал и укусил (здоровье упало — сообщает движок)', { hp0, hp: (await B.ev(ST))?.hp });
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      ok(await B.until(`${ST}?.playing === false`, 15000), 'S8: «■ Стоп» — назад в редактор');
      await sleep(600);
      // тот же адрес new/empty дальше открывает тот же мир — убрать своё
      await B.ev(`(() => { const a = window.__s3, SC = a.ed.SC; for (const o of SC.all().filter(x => x.name.startsWith('Ящик ') || ['Шар', 'Огонь', 'Зомби'].includes(x.name))) SC.remove(o); a.refresh(); return SC.all().length; })()`);
      await sleep(400);
    } catch (e) { await abort('s8', e); }
    if (want('adv')) try {
      // проверка 26.11: скрипты с кликами, [E], Game.*, Camera.* — на старом движке (там они работают); поток команд, 10 000
      // деталей и огромная память — на нашем движке игра живёт, автору сказано, что лишнее отброшено
      const SCR = (code, lang = 'js') => `(() => { const a = window.__s3, SC = a.ed.SC; for (const o of SC.all().filter(x => x.cls === 'Script' || x.name === 'Цель')) SC.remove(o); const p = SC.add('Part', { name: 'Цель', pos: [0, 2, 6], size: [2, 2, 2], color: '#e11d48' }); SC.add('Script', { name: 'adv', lang: ${JSON.stringify(lang)}, code: ${JSON.stringify(code)} }, p); a.refresh(); return 1; })()`;
      await open(B, '#/games/studio3d/new/empty', 'скрипты, которых движок ещё не умеет');
      for (const [code, need] of [['const cd = Instance.new("ClickDetector", script.Parent); cd.MouseClick.Connect(() => print("клик"));', 'script.click'],
        ['script.Parent.Prompt("Открыть").Triggered.Connect(p => print("E"));', 'script.prompt'], ['Game.Mode = "coins";', 'script.game'], ['Camera.Shake(2, 0.5);', 'script.camera']]) {
        await B.ev(SCR(code));
        ok(await B.until(`(${ST}?.gate?.missing || []).includes(${JSON.stringify(need)})`, 8000), `ворота: скрипт с ${need} — на старом движке`, (await B.ev(ST))?.gate?.missing);
      }
      const alive = async () => (await B.ev(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))`, 15000)) === 1;
      for (const [k, code] of [['поток', 'const p = script.Parent; for (let n = 0; n < 20; n++) { for (let i = 0; i < 10000; i++) p.Position = new Vector3(i % 50, 2, 6); await task.wait(); } print("поток кончился");'],
        ['10000 деталей', 'for (let i = 0; i < 10000; i++) { const q = Instance.new("Part"); q.Position = new Vector3(i % 100, 1 + Math.floor(i / 100), 20); q.Parent = workspace; } print("детали сделаны");'],
        ['память', 'const a = []; for (let i = 0; i < 4; i++) { a.push(new Float64Array(5e7)); a[i][1] = i; } print("память взята");']]) {
        await B.ev(SCR(code));
        await B.until(`${ST}?.gate?.fits === true`, 8000);
        await B.ev(`document.querySelector('.s3-play').click(); 1`);
        ok(await B.until(`${ST}?.playing === true && ${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000), `${k}: играем на нашем движке`);
        await sleep(6000);
        ok(await alive() && (await B.ev(`${ST}?.playing`)) === true, `${k}: страница и игра живы`);
        if (k === 'поток') ok(/больше 4000 команд|Движок не успел/.test(await B.ev(OUT)), 'поток: автору сказано один раз, что лишние команды отброшены', (await B.ev(OUT)).slice(-300));
        await B.shot('adv-' + k.replace(/\s+/g, ''));
        await B.ev(`document.querySelector('.s3-play').click(); 1`);
        ok(await B.until(`${ST}?.playing === false`, 15000), `${k}: «■ Стоп»`);
        await sleep(600);
      }
      await B.ev(`(() => { const SC = window.__s3.ed.SC; for (const o of SC.all().filter(x => x.cls === 'Script' || x.name === 'Цель')) SC.remove(o); window.__s3.refresh(); return 1; })()`);
    } catch (e) { await abort('adv', e); }
    if (want('langs')) try {
      await open(B, '#/games/studio3d/new/empty', 'шесть языков');
      const L = await B.ev(`(() => { const E = window.D37E; return Object.keys(E.langs || {}); })()`);
      ok(['js', 'lua', 'cs', 'java', 'cpp', 'rust'].every(x => L.includes(x)), 'шесть языков подключены в студии', L);
      // мир: дверь (JS), счётчик (Lua), платформа (C#), привет (Java), монетка (Rust), крутилка (C++)
      const W = `(() => { const a = window.__s3, SC = a.ed.SC;
        const P = (name, p) => SC.add('Part', Object.assign({ name }, p));
        const S = (par, name, lang, code) => SC.add('Script', { name, lang, code }, par);
        const door = P('Дверь', { pos: [0, 2, 8], size: [4, 4, 0.6], color: '#a05a2c', mat: 'wood' });
        S(door, 'JS дверь', 'js', "const d = script.Parent; let open = false;\\nd.Touched.Connect(() => { if (open) return; open = true; const t = TweenService.Create(d, { Time: 0.6 }, { Position: d.Position.add(new Vector3(0, 4, 0)) }); t.Completed.Connect(() => print('JS: дверь открылась на движке')); t.Play(); });");
        const sign = P('Табло', { pos: [-6, 1, -2], size: [2, 2, 0.4], color: '#2563eb' });
        S(sign, 'Lua счётчик', 'lua', "local n = 0\\nwhile n < 5 do\\n  n = n + 1\\n  gui.text('lua', 'Lua: ' .. n)\\n  print('Lua: ' .. n)\\n  task.wait(0.5)\\nend");
        const plat = P('Платформа', { pos: [6, 1, -2], size: [3, 0.6, 3], color: '#16a34a', mat: 'smooth' });
        S(plat, 'C# платформа', 'cs', "var p = script.Parent;\\nvar t = TweenService.Create(p, new TweenInfo(1.2), new { Position = p.Position + new Vector3(0, 3, 0) });\\nt.Completed.Connect(() => print(\\"C#: платформа доехала\\"));\\nt.Play();");
        S(null, 'Java привет', 'java', "Players.PlayerAdded.Connect(player -> { player.Message(\\"Java: привет на нашем движке!\\", 4); print(\\"Java: привет\\"); });");
        const coin = P('Монетка', { shape: 'cyl', pos: [0, 1, 3], rot: [0, 0, 90], size: [0.3, 1.2, 1.2], color: '#f5cd30', mat: 'metal', collide: false });
        S(coin, 'Rust монетка', 'rust', '');
        const spin = P('Крутилка', { pos: [-6, 1, 4], size: [3, 0.5, 0.5], color: '#e11d48' });
        S(spin, 'C++ крутилка', 'cpp', '');
        a.refresh(); return SC.all().length; })()`;
      ok(await B.ev(W) > 8, 'мир с шестью скриптами собран');
      // C++ и Rust — кнопкой сайта: компиляторы с CDN (как у человека), результат — в код скрипта
      for (const [lang, file, add] of [['rust', 'coin.rs', 'print("Rust: монетка взята");'], ['cpp', 'spinner.cpp', 'print("C++: кручусь");']]) {
        const src = fs.readFileSync(path.join(SITE, 'sdk/examples', file), 'utf8').replace(lang === 'rust' ? 'coin.destroy();' : 'part = script_parent();', lang === 'rust' ? 'coin.destroy(); ' + add : 'part = script_parent(); ' + add);
        const r = await B.ev(`(async () => { const E = window.D37E, o = window.__s3.ed.SC.all().find(x => x.cls === 'Script' && x.lang === ${JSON.stringify(lang)});
          try { const out = await E.langs[${JSON.stringify(lang)}].compile(${JSON.stringify(src)}, { name: o.name, onStep: () => {} }); const w = out instanceof Uint8Array ? out : out.wasm; let s = ''; for (let i = 0; i < w.length; i += 0x8000) s += String.fromCharCode.apply(null, w.subarray(i, i + 0x8000));
            window.__s3.ed.SC.set(o, 'src', ${JSON.stringify(src)}, true); window.__s3.ed.SC.set(o, 'code', btoa(s), true); return 'ok ' + w.length; } catch (e) { return 'err ' + String(e && (e.log || e.message) || e).slice(0, 300); } })()`, 600000);
        ok(/^ok \d+/.test(r), `${lang}: собран кнопкой сайта`, r);
      }
      const s = await B.ev(`(async () => { await new Promise(r => setTimeout(r, 400)); return ${ST}; })()`);
      await B.until(`${ST}?.gate?.needs?.includes('script.rust')`, 8000);
      const g = (await B.ev(ST))?.gate;
      ok(g?.fits === true && ['script.js', 'script.lua', 'script.cs', 'script.java', 'script.cpp', 'script.rust'].every(n => g.needs.includes(n)), 'шесть языков: мир проходит ворота', g);
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      ok(await B.until(`${ST}?.playing === true && ${ST}?.engine === true`, 180000), 'шесть языков: играем на нашем движке');
      await sleep(3500);
      await B.shot('langs-play');
      // к двери (касание → твин на движке → Completed в скрипте) и через монетку
      await B.ev(`document.querySelector('.s3d-stage canvas')?.focus(); 1`);
      await B.key('KeyW', true);
      for (let i = 0; i < 10; i++) { await sleep(350); await B.shot(`langs-walk${i}`); }   // с 26.11 персонаж ходит с числами сайта (4 м/с, бег 7, прыжок 1,2 м)
      await B.key('KeyW', false);
      await sleep(1500);
      const out = await B.ev(OUT), st = await B.ev(ST);
      await B.shot('langs-after');
      for (const [lang, mark] of [['JavaScript', 'JS: дверь открылась на движке'], ['Lua', 'Lua: 3'], ['C#', 'C#: платформа доехала'], ['Java', 'Java: привет'], ['C++', 'C++: кручусь']]) ok(out.includes(mark), `шесть языков: ${lang} работает на нашем движке («${mark}»)`, out.slice(-600));
      ok(out.includes('Rust: монетка взята') || (st?.stats && st.stats['Монеты'] >= 1), 'шесть языков: Rust — монетка (касание на движке → скрипт)', { stats: st?.stats, out: out.slice(-300) });
      ok(/Lua: \d/.test(JSON.stringify(st?.labels || {})), 'шесть языков: надпись Lua на экране', st?.labels);
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      await sleep(800);
      // зависший скрипт: убит за 3 с и на нашем движке
      await B.ev(`(() => { const a = window.__s3, SC = a.ed.SC; for (const o of SC.all().filter(x => x.cls === 'Script')) SC.remove(o); SC.add('Script', { name: 'Зависалка', lang: 'js', code: 'while (true) {}' }); a.refresh(); return 1; })()`);
      await sleep(600);
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      ok(await B.until(`/завис/.test(${OUT})`, 15000), 'зависший скрипт остановлен (3000 мс) — и на нашем движке', (await B.ev(OUT)).slice(-300));
      ok(await B.ev(`${ST}?.playing === true`), 'игра на движке живёт после убитого скрипта');
      await B.ev(`document.querySelector('.s3-play').click(); 1`);
      await sleep(600);
    } catch (e) { await abort('langs', e); }
    if (want('old')) try {
      // мир, сохранённый ДО этого изменения (старый формат), открывается тем же после игры на движке
      const old = { v: 1, objects: [{ id: 'o1', cls: 'Part', parent: null, name: 'Старая деталь', shape: 'block', pos: [0, 0.5, 0], rot: [0, 0, 0], size: [8, 1, 8], color: '#a3a2a5', mat: 'plastic', alpha: 0, collide: true, anchored: true, shadow: true },
        { id: 'o2', cls: 'Spawn', parent: null, name: 'Точка появления', shape: 'block', pos: [0, 1.2, 0], rot: [0, 0, 0], size: [6, 0.4, 6], color: '#5b6b82', mat: 'plastic', alpha: 0, collide: true, anchored: true, shadow: true }],
        lighting: { time: 10, brightness: 1, ambient: 1, fogEnd: 360, shadows: true, cycle: 0 }, terrain: { size: 192, n: 129, flat: true, enabled: false, water: false }, name: 'Старый мир' };
      await B.ev(`(() => { localStorage.setItem('d37_s3_oldw1', ${JSON.stringify(JSON.stringify(old))}); const ix = JSON.parse(localStorage.getItem('d37_s3_index') || '[]'); ix.unshift({ id: 'oldw1', name: 'Старый мир', t: Date.now(), n: 2 }); localStorage.setItem('d37_s3_index', JSON.stringify(ix)); return 1; })()`);
      await open(B, '#/games/studio3d/open/oldw1', 'старый мир');
      const a = await B.ev(`JSON.stringify(window.__s3.ed.SC.toJSON().objects)`);
      await play(B, 'old', false);
      await B.ev(`window.__s3.core.save(true); 1`);
      await sleep(600);
      const b = await B.ev(`JSON.stringify(JSON.parse(localStorage.getItem('d37_s3_oldw1')).objects)`);
      ok(a === b, 'старый мир: после игры на движке и сохранения — те же объекты', { a: a.slice(0, 200), b: b.slice(0, 200) });
    } catch (e) { await abort('old', e); }
    // studio-eng S1: «🪟 Рядом» есть только без картинки движка в редакторе (D37_E2E_QS=ev=0)
    if (want('pairs') && /(^|&)ev=0/.test(process.env.D37_E2E_QS || '')) try {
      // R2: «старый | наш» — один кадр «🪟 Рядом» (слева старый движок, справа наш, та же камера) для урока, двух шаблонов
      // и двух заготовок режимов (заготовки играют на старом движке — «Рядом» всё равно рисует их мир нашим)
      const blanks = await B.ev(`Object.keys(window.D37E?.studioTemplates || {}).slice(0, 2)`);
      const list = [['lesson', '#/games/studio3d'], ['tpl-obby', '#/games/studio3d/new/obby'], ['tpl-grass', '#/games/studio3d/new/grass'], ...(blanks || []).map(b => ['blank-' + b, '#/games/studio3d/new/' + b])];
      for (const [name, hash] of list) {
        // R2 круг 3: урок — как в первый раз (без сохранённых миров и отметок урока: иначе открывается «Старый мир»)
        if (name === 'lesson') await fresh(B);
        await open(B, hash, 'пара ' + name);
        if (name === 'lesson') ok(await B.until(`!!document.querySelector('.s3x-tut')`, 8000), 'пара lesson: открылся урок (не «Старый мир»)');
        await B.ev(`document.querySelector('.s3x-tut [data-l="close"]')?.click(); document.querySelector('.s3d-side')?.click(); 1`);
        const up = await B.until(`${ST}?.engine === true && ${ST}?.side === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000);
        await sleep(4000);
        // листы редактора (заготовка обби сама открывает «Режим игры») закрыты их же ✕ — несколько раз (лист может открыться
        // снова, пока мир догружается), и перед кадром проверено: листа нет
        const shut = await B.ev(`(async () => { let quiet = 0; for (let k = 0; k < 40 && quiet < 8; k++) { const x = document.querySelector('.s3x-sheet [data-x="close"]'); if (x) { x.click(); quiet = 0; } else quiet++; await new Promise(r => setTimeout(r, 150)); } return !document.querySelector('.s3x-sheet'); })()`);
        await sleep(600);
        const clear = shut && await B.ev(`!document.querySelector('.s3x-sheet')`);
        ok(clear, `пара ${name}: листы редактора закрыты (✕), половина «нашего» открыта`);
        const f = await B.shot('pair-' + name);
        ok(up && !!f, `пара ${name}: «Рядом» — старый | наш, кадр снят`);
        await B.ev(`document.querySelector('.s3d-side')?.click(); 1`);
      }
    } catch (e) { await abort('pairs', e); }
    if (want('starts')) try {
      // R2 круг 3: «старый | наш» — первый кадр после «▶ Играть» (листы закрыты): урок и два шаблона — на нашем движке (R1),
      // затем тот же мир на старом (R0: галочка «наш движок» в окне ярлыка снята), затем галочка возвращена
      // окно ярлыка открывается не сразу: ждём галочку, щёлкаем, закрываем (как в проверке проверяющего)
      const engOpt = (on) => `(async () => { const w = (ms) => new Promise(r => setTimeout(r, ms)); if (!document.querySelector('.s3d-sheet .s3d-opt')) document.querySelector('.s3d-eng').click(); let c = null; for (let k = 0; k < 30 && !(c = document.querySelector('.s3d-sheet .s3d-opt')); k++) await w(100); if (c && c.checked !== ${on}) c.click(); await w(300); const v = c ? c.checked : null; document.querySelector('.s3d-sheet .s3d-x')?.click(); await w(300); return v; })()`;
      for (const [name, hash] of [['lesson', '#/games/studio3d'], ['obby', '#/games/studio3d/new/obby'], ['grass', '#/games/studio3d/new/grass']]) {
        if (name === 'lesson') await fresh(B);
        await open(B, hash, 'старт ' + name);
        await B.ev(`document.querySelector('.s3x-tut [data-l="close"]')?.click(); 1`);
        await B.ev(`(async () => { for (let k = 0; k < 20; k++) { document.querySelector('.s3x-sheet [data-x="close"]')?.click(); await new Promise(r => setTimeout(r, 100)); } return 1; })()`);
        // studio-eng S8: флажка «играть на старом» больше нет (OLD_OPT) — только наш движок; окно ярлыка без флажка
        const sheetOpt = await B.ev(`(async () => { document.querySelector('.s3d-eng').click(); await new Promise(r => setTimeout(r, 600)); const has = !!document.querySelector('.s3d-sheet .s3d-opt'); document.querySelector('.s3d-sheet .s3d-x')?.click(); return has; })()`);
        ok(sheetOpt === false, `старт ${name}: в окне ярлыка нет флажка «играть на старом»`);
        for (const eng of ['r1']) {
          if (eng === 'r0') { await B.ev(engOpt(false)); await sleep(800); }
          await B.ev(`document.querySelector('.s3-play').click(); 1`);
          const on = eng === 'r1' ? await B.until(`${ST}?.playing === true && ${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000)
            : await B.until(`!!window.__s3.ed.playing && !${ST}?.playing`, 30000);
          await sleep(3000);
          const f = await B.shot(`start-${name}-${eng}`);
          ok(on && !!f && await B.ev(`!document.querySelector('.s3x-sheet')`), `старт ${name}: первый кадр на ${eng === 'r1' ? 'нашем' : 'старом'} движке снят, листов нет`);
          await B.ev(`document.querySelector('.s3-play').click(); 1`);
          await B.until(`!window.__s3.ed.playing && !${ST}?.playing && document.querySelector('.s3-play').textContent.includes('Играть')`, 15000);
          await sleep(600);
        }
        void engOpt;
        await sleep(600);
      }
    } catch (e) { await abort('starts', e); }
    if (want('bar')) try {
      // R2: верхняя панель — «👥 Тест вдвоём», «📤 Выложить», «▶ Играть» видны целиком без прокрутки (1920 и шире; телефон —
      // своё меню ☰). Ширины кнопок — в лог (что занимает место)
      await open(B, '#/games/studio3d/new/empty', 'панель');
      await sleep(800);
      const r = await B.ev(`(() => { const t = document.querySelector('.s3-top'), R = t.getBoundingClientRect();
        const vis = el => { if (!el) return null; const b = el.getBoundingClientRect(); return b.width > 0 && b.left >= R.left - 1 && b.right <= R.right + 1 && getComputedStyle(el).display !== 'none'; };
        return { sw: t.scrollWidth, cw: t.clientWidth, test: vis(t.querySelector('[data-a="mp:test"]')), pub: vis(t.querySelector('[data-a="publish"]')), play: vis(t.querySelector('.s3-play')),
          kids: [...t.querySelectorAll(':scope > *, .s3-ext > *, .s3-ext .s3d-ui > *')].filter(e => e.getBoundingClientRect().width > 0).map(e => (e.textContent || e.className || e.tagName).trim().slice(0, 14) + ':' + Math.round(e.getBoundingClientRect().width)).join(' ') }; })()`);
      console.log('  панель', JSON.stringify(r));
      if (VIEWN !== 'phone' && VIEWN !== '800') ok(r && r.test && r.pub && r.play, `панель ${VIEWN}: «Тест вдвоём», «Выложить», «Играть» видны (${r?.sw}/${r?.cw})`, r);
      else ok(r && r.play, `панель ${VIEWN}: «Играть» видна`, r);
      await B.shot('bar');
    } catch (e) { await abort('bar', e); }
    if (want('repeat')) try {
      // R2: «Играть» много раз подряд в одной странице (зависание R1 после 2–3 запусков на 1920 / 3440): новый мир
      // (новый запуск движка) через раз, между ними — тот же мир ещё раз; после каждой игры — память (JS, wasm, GPU)
      // и отвечает ли страница. --n N (по умолчанию 10), --mode mix|new|same
      const N = Math.max(1, +A.n || 10), MODE = A.mode || 'mix', TPL = ['empty', 'obby', 'grass'];
      const MEM = `(async () => { let w = null; try { if (${ST}?.engine) { const m = await import('${EB}d37_web.js'); const x = await m.default(); w = Math.round(x.memory.buffer.byteLength / 1048576); } } catch (e) {}
        return { heap: Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576), wasm: w, canvases: document.querySelectorAll('canvas').length }; })()`;
      const mem = [];
      let opened = 0;
      for (let i = 0; i < N; i++) {
        if (MODE === 'new' || (MODE === 'mix' && i % 2 === 0) || i === 0) {
          const tpl = TPL[opened++ % TPL.length];
          const s = await open(B, '#/games/studio3d/new/' + tpl, `подряд ${i + 1}: шаблон ${tpl}`);
          if (s?.gate?.fits !== true) { ok(false, `подряд ${i + 1}: ${tpl} проходит ворота`, s?.gate?.missing); continue; }
        }
        const tag = `подряд ${i + 1}/${N}`;
        await B.ev(`document.querySelector('.s3-play').click(); 1`);
        const on = await B.until(`${ST}?.playing === true && ${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 180000);
        ok(on, `${tag}: «▶ Играть» — на нашем движке`, await B.ev(ST, 10000));
        await B.ev(`document.querySelector('.s3d-stage canvas')?.focus(); 1`, 10000);
        await B.key('KeyW', true); await B.key('ShiftLeft', true);
        await sleep(1500);
        const f = await B.shot(`repeat-${i + 1}`);
        await B.key('ShiftLeft', false); await B.key('KeyW', false);
        const alive = await B.ev(`1`, 15000);
        ok(f && alive === 1, `${tag}: страница отвечает в движении (кадр снят)`);
        if (alive !== 1) break;
        await B.ev(`document.querySelector('.s3-play').click(); 1`, 10000);
        ok(await B.until(`${ST}?.playing === false && document.querySelector('.s3-play').textContent.includes('Играть')`, 15000), `${tag}: «■ Стоп»`);
        const m = { i: i + 1, ...(await B.ev(MEM, 15000) || {}), gpu: B.gpuMem(), procs: B.procs() };
        mem.push(m);
        console.log('  память', JSON.stringify(m));
      }
      const g = mem.map(x => x.gpu?.ded).filter(Number.isFinite);
      if (g.length >= 4) {
        // рост видеопамяти от второго запуска к последнему: утечка за запуск — меньше 150 МБ
        const per = (g[g.length - 1] - g[1]) / Math.max(1, g.length - 2);
        ok(per < 150, `подряд: видеопамять не растёт от игры к игре (${g.join(' → ')} МБ, ${Math.round(per)} МБ за игру)`, g);
      }
    } catch (e) { await abort('repeat', e); }
    const errs = realErrors(B.errs);
    ok(errs.length === 0, 'ошибок в консоли нет', errs.slice(0, 6));
  } finally { await B.close(); }
}

// studio-eng: the helpers for the other studio e2e (scripts/studio-ev-e2e.cjs) — required, this file runs nothing
if (require.main !== module) module.exports = { chrome, open, fresh, startServe, waitPort, realErrors, ok, sleep, ST, HOOK, OUT, VIEW, GL, VIEWN, A, counts: () => ({ pass, fail }) };
else (async () => {
  const port = 8700 + Math.floor(Math.random() * 200);
  const srv = startServe(port);
  try {
    if (!await waitPort(port)) throw new Error('serve.py не поднялся');
    await run(port);
  } catch (e) { fail++; console.log('FAIL', 'прогон', String(e && e.stack || e).slice(0, 600)); }
  finally { srv.kill(); }
  console.log(`\nstudio-d37-e2e gl${GL} ${VIEWN}: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
