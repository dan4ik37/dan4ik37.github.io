#!/usr/bin/env node
// studio-eng S3 (DESIGN b.5): породы деревьев сайта (trees.js, Prefab kind tree_<порода>) рисует движок — его деревья планеты
// (catalog.rs -> plants.json). Лист снимков: все породы в ряд + каждая крупно (для критика: сравнить с деревьями планеты).
// Проверка: движок умеет все 9 пород и сухое дерево (без листвы — строки «не умеет» нет), картинка движка
// не выключается, у каждой породы в кадре есть дерево (кадр отличается от того же вида на пустом месте).
// Запуск из корня сайта: node scripts/studio-ev-species-e2e.cjs [--gl 0|1] [--view pc|phone] ; движок — D37_E2E_ENGINE.
const H = require('./studio-d37-e2e.cjs');
const { chrome, open, fresh, startServe, waitPort, ok, sleep, ST, VIEW, GL, VIEWN } = H;
const tag = `species-gl${GL}-${VIEWN}`;
const KINDS = ['oak', 'birch', 'spruce', 'pine', 'acacia', 'willow', 'tropical', 'giant_oak', 'giant_spruce'];
const GAP = 24;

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
  // то же, только верхняя полоса кадра (5 % высоты): дерево не должно в неё упираться
  const differTop = (a, b) => { if (!a || !b || a.length !== b.length) return 0; const w = 120, rows = Math.max(1, Math.round(a.length / 4 / w * 0.05)); let n = 0, k = 0; for (let i = 0; i < rows * w * 4; i += 4) { k++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; } return +(n / k).toFixed(4); };
  const differ = (a, b) => { if (!a || !b || a.length !== b.length) return 0; let n = 0, k = 0; for (let i = 0; i < a.length; i += 4) { k++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; } return +(n / k).toFixed(4); };
  try {
    if (!await waitPort(port)) throw new Error('serve.py не поднялся');
    await B.send('Emulation.setDeviceMetricsOverride', VIEW[VIEWN] || VIEW.pc);
    if (VIEWN === 'phone') await B.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });   // как настоящий телефон
    await B.send('Page.navigate', { url: `http://localhost:${port}/?gl=${GL}` });
    ok(await B.until(`typeof sbClient !== 'undefined' && !!window.D37Route && document.readyState === 'complete'`, 90000), `${tag}: сайт загрузился`);
    await fresh(B);
    await open(B, '#/games/studio3d/new/empty', tag);
    await B.ev(`(() => { const ed = __s3.ed, SC = ed.SC; SC.clear();
      SC.add('Part', { name: 'Пол', pos: [0, -0.5, 0], size: [400, 1, 120], color: '#9a9a9a', mat: 'plastic' });
      SC.add('Spawn', { pos: [0, 0.2, 40] });
      ${JSON.stringify(KINDS)}.forEach((k, i) => SC.add('Prefab', { kind: 'tree_' + k, name: k, pos: [(i - 4) * ${GAP}, 0, 0], seed: 1000 + i }));
      SC.add('Prefab', { kind: 'tree_dead', name: 'dead', pos: [0, 0, -40], seed: 2000 });
      return 1; })()`);
    await camAt(0, 55, 230, 0, 8, -10);   // ряд целиком: 9 пород от −96 до +96 и сухое сзади
    ok(await B.until(`${ST}?.ev === 'on'`, 300000), `${tag}: картинка движка включилась`, await B.ev(ST));
    await B.ev(`document.querySelector('.s3x-tut [data-l="close"]')?.click(); 1`);
    await B.ev(`(async () => { for (let k = 0; k < 20; k++) { document.querySelector('.s3x-sheet [data-x="close"]')?.click(); await new Promise(r => setTimeout(r, 100)); } return 1; })()`);
    await sleep(5000);
    const st = await B.ev(ST);
    const miss = (st?.gate?.missing || []).filter(n => /^prefab\.tree/.test(n));
    ok(st?.ev === 'on', `${tag}: картинка движка осталась включённой с породами`, { ev: st?.ev });
    ok(KINDS.every(k => !miss.includes('prefab.tree_' + k)), `${tag}: движок умеет все 9 пород (не умеет: ${miss.join(', ') || 'ничего'})`);
    ok(!miss.includes('prefab.tree_dead'), `${tag}: сухое дерево движок тоже рисует (без листвы) — строки «не умеет» нет`, miss);
    ok(!(await B.ev(`!!document.querySelector('.s3d-miss1')`)), `${tag}: строки «Наш движок пока не умеет…» в окне нет`);
    const hint = await B.ev(`(document.querySelector('.s3x-hints')?.textContent || '')`);
    if (VIEWN === 'phone') ok(!!hint && !/ЛКМ|ПКМ|WASD/.test(hint), `${tag}: на телефоне подсказка пальцами, не мышью («${hint.slice(0, 60)}»)`);
    else ok(/ЛКМ|колесо|клавиш/.test(hint), `${tag}: на ПК подсказка мыши («${hint.slice(0, 60)}»)`);
    await B.shot(`${tag}-row`);
    // каждая порода крупно, камера по её росту (середина диапазона породы на сайте); то же положение камеры над пустым местом — для сравнения
    const HMID = { oak: 11, birch: 13, spruce: 15, pine: 16, acacia: 9, willow: 10, tropical: 21, giant_oak: 24, giant_spruce: 30 };   // верх диапазона породы (сайт), чтобы крона влезла
    const look = async (x, h) => { await camAt(x + h * 0.7, h * 0.55, h * 1.7, x, h * 0.5, 0); await sleep(1800); return stat(); };
    for (const [i, k] of KINDS.entries()) {
      const h = HMID[k], x = (i - 4) * GAP;
      const base = await look(180, h);
      const s = await look(x, h);
      await B.shot(`${tag}-${k}`);
      const dif = differ(s, base), top = differTop(s, base);
      ok(top < 0.01, `${tag}: ${k} — крона целиком в кадре (у верхнего края отличается ${(top * 100).toFixed(1)}% < 1%)`);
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
