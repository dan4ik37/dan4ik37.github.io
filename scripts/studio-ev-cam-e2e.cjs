#!/usr/bin/env node
// studio-eng S3 (DESIGN b.2): камера редактора — в движке. F: выбранный блок целиком в кадре (по центру окна), поза
// приходит от движка (событие cam); колесо — к точке под мышью. Закладки Alt+1–4 — у studio3d-tools (движок: camin mark/go, тест в edit_tests.rs).
// Запуск из корня сайта: node scripts/studio-ev-cam-e2e.cjs [--gl 0|1] [--view pc|phone] ; движок — D37_E2E_ENGINE.
const H = require('./studio-d37-e2e.cjs');
const { chrome, open, fresh, startServe, waitPort, ok, sleep, ST, VIEW, GL, VIEWN } = H;
const tag = `cam-gl${GL}-${VIEWN}`;
const CAM = `JSON.stringify(__s3.ed.cam && { x: __s3.ed.cam.x, y: __s3.ed.cam.y, z: __s3.ed.cam.z, yaw: __s3.ed.cam.yaw, pitch: __s3.ed.cam.pitch })`;
const key = (code, mods = {}) => `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code, key: '', bubbles: true, ...${JSON.stringify(mods)}, code: ${JSON.stringify(code)} })); window.dispatchEvent(new KeyboardEvent('keyup', { code: ${JSON.stringify(code)}, bubbles: true })); return 1; })()`;

(async () => {
  const port = 8700 + Math.floor(Math.random() * 200);
  const srv = startServe(port);
  const B = await chrome();
  const cam = async () => JSON.parse(await B.ev(CAM));
  try {
    if (!await waitPort(port)) throw new Error('serve.py не поднялся');
    await B.send('Emulation.setDeviceMetricsOverride', VIEW[VIEWN] || VIEW.pc);
    await B.send('Page.navigate', { url: `http://localhost:${port}/?gl=${GL}` });
    ok(await B.until(`typeof sbClient !== 'undefined' && !!window.D37Route && document.readyState === 'complete'`, 90000), `${tag}: сайт загрузился`);
    await fresh(B);
    await open(B, '#/games/studio3d/new/empty', tag);
    await B.ev(`(() => { const SC = __s3.ed.SC; SC.clear();
      SC.add('Part', { name: 'Пол', pos: [0, -0.5, 0], size: [80, 1, 80], color: '#808080', mat: 'plastic' });
      SC.add('Spawn', { pos: [0, 0.2, -12] });
      window.__redId = SC.add('Part', { name: 'Красный', pos: [12, 2, -10], size: [6, 4, 3], color: '#ff1010', mat: 'plastic' }).id;
      Object.assign(__s3.ed.cam, { x: 9, y: 9, z: 16, yaw: Math.atan2(9, 16), pitch: 0.42 }); __s3.markDirty(); return 1; })()`);
    ok(await B.until(`${ST}?.ev === 'on'`, 300000), `${tag}: картинка движка`, await B.ev(ST));
    ok(await B.until(`${ST}?.camOk === true`, 5000), `${tag}: движок ведёт камеру редактора (событие cam)`, await B.ev(ST));
    await B.ev(`document.querySelector('.s3x-tut [data-l="close"]')?.click(); 1`);
    await B.ev(`(() => { __s3.select(__s3.ed.SC.get(window.__redId)); return 1; })()`); await sleep(300);
    const n0 = (await B.ev(ST)).evlog.filter(e => e === 'cam').length;
    await B.ev(key('KeyF')); await sleep(600);
    const c1 = await cam(), st = await B.ev(ST);
    ok(st.evlog.filter(e => e === 'cam').length > n0, `${tag}: F — поза пришла от движка`, st.evlog.slice(-6));
    const f = [-Math.sin(c1.yaw) * Math.cos(c1.pitch), -Math.sin(c1.pitch), -Math.cos(c1.yaw) * Math.cos(c1.pitch)];
    const to = [12 - c1.x, 2 - c1.y, -10 - c1.z], d = Math.hypot(...to), cos = (f[0] * to[0] + f[1] * to[1] + f[2] * to[2]) / d;
    ok(cos > 0.999 && d > 3.5 && d < 40, `${tag}: F — блок по центру окна и целиком (cos ${cos.toFixed(5)}, до него ${d.toFixed(1)})`, c1);
    await B.shot(`${tag}-F`);
    // колесо: к точке под мышью — к красному блоку в центре окна (камера ближе к нему, направление то же)
    const box = await B.ev(`(() => { const b = __s3.ed.R.r.domElement.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
    const nW = (await B.ev(ST)).evlog.filter(e => e === 'cam').length;
    for (let k = 0; k < 3; k++) { await B.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: box[0], y: box[1], deltaX: 0, deltaY: -120 }); await sleep(200); }
    await sleep(400);
    const c3 = await cam(), dist = c => Math.hypot(12 - c.x, 2 - c.y, -10 - c.z);
    ok((await B.ev(ST)).evlog.filter(e => e === 'cam').length > nW && dist(c3) < dist(c1) * 0.75, `${tag}: колесо — ближе к блоку под мышью (${dist(c1).toFixed(1)} -> ${dist(c3).toFixed(1)})`, c3);
    const errs = H.realErrors(B.errs);
    ok(errs.length === 0, `${tag}: ошибок в консоли нет`, errs.slice(0, 6));
  } catch (e) { ok(false, 'прогон', String(e && e.stack || e).slice(0, 600)); }
  finally { await B.close(); srv.kill(); }
  const { pass, fail } = H.counts();
  console.log(`\nstudio-ev-cam-e2e ${tag}: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
