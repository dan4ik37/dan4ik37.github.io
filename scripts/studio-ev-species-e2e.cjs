#!/usr/bin/env node
// studio-eng S3 (DESIGN b.5): породы деревьев сайта (trees.js, Prefab kind tree_<порода>) рисует движок — его деревья планеты
// (catalog.rs -> plants.json). Лист снимков: все породы в ряд + каждая крупно (для критика: сравнить с деревьями планеты).
// Проверка: движок говорит, что умеет все 9 пород (missing — только сухое дерево: ему нужен профиль без листвы), картинка движка
// не выключается, у каждой породы в кадре есть дерево (кадр отличается от того же вида на пустом месте).
// Запуск из корня сайта: node scripts/studio-ev-species-e2e.cjs [--gl 0|1] [--view pc|phone] ; движок — D37_E2E_ENGINE.
const H = require('./studio-d37-e2e.cjs');
const { chrome, open, fresh, startServe, waitPort, ok, sleep, ST, VIEW, GL, VIEWN } = H;
const tag = `species-gl${GL}-${VIEWN}`;
const KINDS = ['oak', 'birch', 'spruce', 'pine', 'acacia', 'willow', 'tropical', 'giant_oak', 'giant_spruce'];
const GAP = 30;

(async () => {
  const port = 8700 + Math.floor(Math.random() * 200);
  const srv = startServe(port);
  const B = await chrome();
  const viewMean = async () => JSON.parse(await B.ev(`(async () => { const b = document.querySelector('.d37h-canvas').getBoundingClientRect(); return JSON.stringify([b.x, b.y, b.width, b.height]); })()`));
  const camAt = async (x, y, z, tx, ty, tz) => B.ev(`(() => { const ed = __s3.ed, dx = ${tx} - ${x}, dy = ${ty} - ${y}, dz = ${tz} - ${z};
    Object.assign(ed.cam, { x: ${x}, y: ${y}, z: ${z}, yaw: Math.atan2(-dx, -dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)) }); __s3.markDirty(); return 1; })()`);
  // кадр движка, уменьшенный до 120 px по ширине: пиксели (для сравнения с пустым местом)
  const stat = async () => {
    const box = await viewMean();
    const r = await B.send('Page.captureScreenshot', { format: 'png', clip: { x: box[0], y: box[1], width: box[2], height: box[3], scale: 1 } });
    return JSON.parse(await B.ev(`(async () => { const im = new Image(); im.src = 'data:image/png;base64,${r.data}'; await im.decode();
      const c = document.createElement('canvas'); c.width = 120; c.height = Math.round(120 * im.height / im.width); const x = c.getContext('2d');
      x.drawImage(im, 0, 0, c.width, c.height); return JSON.stringify(Array.from(x.getImageData(0, 0, c.width, c.height).data)); })()`));
  };
  // доля пикселей, заметно отличных от пустого места (то же положение камеры относительно точки): там дерево и его тень
  const differ = (a, b) => { if (!a || !b || a.length !== b.length) return 0; let n = 0, k = 0; for (let i = 0; i < a.length; i += 4) { k++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; } return +(n / k).toFixed(4); };
  try {
    if (!await waitPort(port)) throw new Error('serve.py не поднялся');
    await B.send('Emulation.setDeviceMetricsOverride', VIEW[VIEWN] || VIEW.pc);
    await B.send('Page.navigate', { url: `http://localhost:${port}/?gl=${GL}` });
    ok(await B.until(`typeof sbClient !== 'undefined' && !!window.D37Route && document.readyState === 'complete'`, 90000), `${tag}: сайт загрузился`);
    await fresh(B);
    await open(B, '#/games/studio3d/new/empty', tag);
    await B.ev(`(() => { const ed = __s3.ed, SC = ed.SC; SC.clear();
      SC.add('Part', { name: 'Пол', pos: [0, -0.5, 0], size: [400, 1, 120], color: '#9a9a9a', mat: 'plastic' });
      SC.add('Spawn', { pos: [0, 0.2, 40] });
      ${JSON.stringify(KINDS)}.forEach((k, i) => SC.add('Prefab', { kind: 'tree_' + k, name: k, pos: [(i - 4) * ${GAP}, 0, 0], seed: 1000 + i }));
      SC.add('Prefab', { kind: 'tree_dead', name: 'dead', pos: [0, 0, -40] });
      return 1; })()`);
    await camAt(0, 40, 150, 0, 8, 0);
    ok(await B.until(`${ST}?.ev === 'on'`, 300000), `${tag}: картинка движка включилась`, await B.ev(ST));
    await B.ev(`document.querySelector('.s3x-tut [data-l="close"]')?.click(); 1`);
    await B.ev(`(async () => { for (let k = 0; k < 20; k++) { document.querySelector('.s3x-sheet [data-x="close"]')?.click(); await new Promise(r => setTimeout(r, 100)); } return 1; })()`);
    await sleep(5000);
    const st = await B.ev(ST);
    const miss = (st?.gate?.missing || []).filter(n => /^prefab\.tree/.test(n));
    ok(st?.ev === 'on', `${tag}: картинка движка осталась включённой с породами`, { ev: st?.ev });
    ok(KINDS.every(k => !miss.includes('prefab.tree_' + k)), `${tag}: движок умеет все 9 пород (не умеет: ${miss.join(', ') || 'ничего'})`);
    ok(miss.includes('prefab.tree_dead'), `${tag}: сухое дерево честно в «не умеет» (профиля без листвы ещё нет)`, miss);
    await B.shot(`${tag}-row`);
    // каждая порода крупно, камера по её росту (середина диапазона породы на сайте); то же положение камеры над пустым местом — для сравнения
    const HMID = { oak: 9, birch: 10.5, spruce: 12, pine: 13.5, acacia: 7.5, willow: 8.5, tropical: 17, giant_oak: 21, giant_spruce: 26 };
    const look = async (x, h) => { await camAt(x + h * 0.55, h * 0.5, h * 1.25, x, h * 0.45, 0); await sleep(1800); return stat(); };
    for (const [i, k] of KINDS.entries()) {
      const h = HMID[k], x = (i - 4) * GAP;
      const base = await look(180, h);
      const s = await look(x, h);
      await B.shot(`${tag}-${k}`);
      const dif = differ(s, base);
      ok(dif > 0.03, `${tag}: ${k} — дерево в кадре (отличается от пустого места ${(dif * 100).toFixed(1)}% кадра > 3%)`);
    }
    const errs = H.realErrors(B.errs);
    ok(errs.length === 0, `${tag}: ошибок в консоли нет`, errs.slice(0, 6));
  } catch (e) { ok(false, 'прогон', String(e && e.stack || e).slice(0, 600)); }
  finally { await B.close(); srv.kill(); }
  const { pass, fail } = H.counts();
  console.log(`\nstudio-ev-species-e2e ${tag}: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
