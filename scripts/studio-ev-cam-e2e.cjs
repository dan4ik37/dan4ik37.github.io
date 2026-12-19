#!/usr/bin/env node
// studio-eng S3 (DESIGN b.2): камера редактора — в движке. F: выбранный блок целиком в кадре (по центру окна), поза
// приходит от движка (событие cam); колесо — к точке под мышью. Закладки Alt+1–4 — у studio3d-tools (движок: camin mark/go, тест в edit_tests.rs).
// Запуск из корня сайта: node scripts/studio-ev-cam-e2e.cjs [--gl 0|1] [--view pc|phone] ; движок — D37_E2E_ENGINE.
const H = require('./studio-d37-e2e.cjs');
const { chrome, open, fresh, startServe, waitPort, ok, sleep, ST, VIEW, GL, VIEWN } = H;
const tag = `cam-gl${GL}-${VIEWN}`;
const CAM = `JSON.stringify(__s3.ed.cam && { x: __s3.ed.cam.x, y: __s3.ed.cam.y, z: __s3.ed.cam.z, yaw: __s3.ed.cam.yaw, pitch: __s3.ed.cam.pitch })`;
const key = (code, mods = {}) => `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: '', bubbles: true, ...${JSON.stringify(mods)}, code: ${JSON.stringify(code)} })); window.dispatchEvent(new KeyboardEvent('keyup', { code: ${JSON.stringify(code)}, bubbles: true })); return 1; })()`;

(async () => {
  const port = 8700 + Math.floor(Math.random() * 200);
  const srv = startServe(port);
  const B = await chrome();
  const cam = async () => JSON.parse(await B.ev(CAM));
  try {
    if (!await waitPort(port)) throw new Error('serve.py не поднялся');
    await B.send('Emulation.setDeviceMetricsOverride', VIEW[VIEWN] || VIEW.pc);
    if (VIEWN === 'phone') await B.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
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
    // колесо и двойной щелчок — мышь ПК; на телефоне свои правила камеры (палец, щипок, двойной тап — следующий шаг DESIGN b.2)
    if (VIEWN === 'phone') {
      // телефон (DESIGN b.2): палец крутит вокруг точки, щипок приближает, два пальца двигают, двойной тап — к детали; всё камерой движка
      ok(await B.until(`${ST}?.camTouch === true`, 3000), `${tag}: движок ведёт и пальцы (orbit / pan / pinch)`, await B.ev(ST));
      const piv = await B.ev(`D37E.s3touch._test.pivot()`);
      const dP = c => Math.hypot(c.x - piv[0], c.y - piv[1], c.z - piv[2]);
      const evn = async () => (await B.ev(ST)).evlog.filter(e => e === 'cam').length;
      const g = async list => B.ev(`(() => { const on = D37E.s3touch._test.on; for (const e of ${JSON.stringify(list)}) on(e); return 1; })()`);
      const p0 = await cam(), n0 = await evn();
      await g([{ type: 'twostart' }, { type: 'two', dx: 0, dy: 0, scale: 2, rot: 0 }, { type: 'twoend' }]); await sleep(500);
      const p1 = await cam();
      ok(await evn() > n0 && Math.abs(dP(p1) - dP(p0) / 2) < 0.3, `${tag}: щипок ×2 — вдвое ближе к точке (${dP(p0).toFixed(1)} -> ${dP(p1).toFixed(1)}), камерой движка`, { p0, p1, piv });
      const vb = await B.ev(`(() => { const b = __s3.ed.R.r.domElement.getBoundingClientRect(); return [b.x + b.width * 0.5, b.y + b.height * 0.1]; })()`);
      await g([{ type: 'dragstart', sx: vb[0], sy: vb[1] }, { type: 'drag', x: vb[0] + 60, y: vb[1], dx: 60, dy: 0 }, { type: 'dragend' }]); await sleep(500);
      const p2 = await cam(), piv2 = await B.ev(`D37E.s3touch._test.pivot()`), dP2 = c => Math.hypot(c.x - piv2[0], c.y - piv2[1], c.z - piv2[2]);
      ok(Math.abs(p2.yaw - p1.yaw) > 0.2 && Math.abs(dP2(p2) - dP2(p1)) < 0.3, `${tag}: палец — поворот вокруг точки (yaw ${p1.yaw.toFixed(2)} -> ${p2.yaw.toFixed(2)}, расстояние то же)`, { p1, p2 });
      await g([{ type: 'twostart' }, { type: 'two', dx: 80, dy: 0, scale: 1, rot: 0 }, { type: 'twoend' }]); await sleep(500);
      const p3 = await cam();
      ok(Math.hypot(p3.x - p2.x, p3.y - p2.y, p3.z - p2.z) > 0.3 && Math.abs(p3.yaw - p2.yaw) < 1e-6, `${tag}: два пальца — камера едет, не поворачивая`, { p2, p3 });
      const rp = await B.ev(`(() => { const ed = __s3.ed, T = ed.R.T, v = ed.R.r.domElement.getBoundingClientRect(); ed.R.camera.updateMatrixWorld(); const q = new T.Vector3(12, 2, -10).project(ed.R.camera); return [v.left + (q.x + 1) / 2 * v.width, v.top + (1 - q.y) / 2 * v.height]; })()`);
      await g([{ type: 'tap', x: rp[0], y: rp[1], double: true }]); await sleep(600);
      const p4 = await cam(), f4 = [-Math.sin(p4.yaw) * Math.cos(p4.pitch), -Math.sin(p4.pitch), -Math.cos(p4.yaw) * Math.cos(p4.pitch)], t4 = [12 - p4.x, 2 - p4.y, -10 - p4.z], d4 = Math.hypot(...t4);
      ok((f4[0] * t4[0] + f4[1] * t4[1] + f4[2] * t4[2]) / d4 > 0.999 && d4 < 25, `${tag}: двойной тап по блоку — блок по центру и целиком (до него ${d4.toFixed(1)})`, p4);
    }
    else {
      // колесо: к точке под мышью — к красному блоку в центре окна (камера ближе к нему, направление то же)
      const box = await B.ev(`(() => { const b = __s3.ed.R.r.domElement.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      const nW = (await B.ev(ST)).evlog.filter(e => e === 'cam').length;
      for (let k = 0; k < 3; k++) { await B.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: box[0], y: box[1], deltaX: 0, deltaY: -120 }); await sleep(200); }
      await sleep(400);
      const c3 = await cam(), dist = c => Math.hypot(12 - c.x, 2 - c.y, -10 - c.z);
      ok((await B.ev(ST)).evlog.filter(e => e === 'cam').length > nW && dist(c3) < dist(c1) * 0.75, `${tag}: колесо — ближе к блоку под мышью (${dist(c1).toFixed(1)} -> ${dist(c3).toFixed(1)})`, c3);
      // двойной щелчок по полу слева: камера смотрит на эту точку, ближе к ней
      await B.ev(`(() => { Object.assign(__s3.ed.cam, { x: 0, y: 20, z: 40, yaw: 0, pitch: 0.45 }); return 1; })()`); await sleep(600);
      const fp = await B.ev(`(() => { const ed = __s3.ed, T = ed.R.T, v = ed.R.r.domElement.getBoundingClientRect(); ed.R.camera.updateMatrixWorld(); const q = new T.Vector3(-15, 0, 5).project(ed.R.camera); return [v.left + (q.x + 1) / 2 * v.width, v.top + (1 - q.y) / 2 * v.height]; })()`);
      for (const n of [1, 2]) { await B.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: fp[0], y: fp[1], button: 'left', buttons: 1, clickCount: n }); if (n === 2) break; await B.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: fp[0], y: fp[1], button: 'left', buttons: 0, clickCount: 1 }); await sleep(60); } await B.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: fp[0], y: fp[1], button: 'left', buttons: 0, clickCount: 2 });
      await sleep(700);
      const c4 = await cam(), f4 = [-Math.sin(c4.yaw) * Math.cos(c4.pitch), -Math.sin(c4.pitch), -Math.cos(c4.yaw) * Math.cos(c4.pitch)], t4 = [-15 - c4.x, 0 - c4.y, 5 - c4.z], d4 = Math.hypot(...t4);
      ok((f4[0] * t4[0] + f4[1] * t4[1] + f4[2] * t4[2]) / d4 > 0.995 && d4 < 15, `${tag}: двойной щелчок — камера смотрит на точку и рядом с ней (до неё ${d4.toFixed(1)})`, c4);
    }
    const errs = H.realErrors(B.errs);
    ok(errs.length === 0, `${tag}: ошибок в консоли нет`, errs.slice(0, 6));
  } catch (e) { ok(false, 'прогон', String(e && e.stack || e).slice(0, 600)); }
  finally { await B.close(); srv.kill(); }
  const { pass, fail } = H.counts();
  console.log(`\nstudio-ev-cam-e2e ${tag}: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
