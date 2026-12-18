#!/usr/bin/env node
// studio-eng S3 (DESIGN b.5): породы деревьев сайта (trees.js, Prefab kind tree_<порода>) рисует движок — его деревья планеты
// (catalog.rs -> plants.json). Лист снимков: все породы в ряд + каждая крупно (для критика: сравнить с деревьями планеты).
// Проверка: движок говорит, что умеет все 9 пород (missing — только сухое дерево: ему нужен профиль без листвы), картинка движка
// не выключается, у каждой породы в кадре есть «дерево» (цвет в кадре отличается от пустого пола).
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
  const stat = async () => {
    const box = await viewMean();
    const r = await B.send('Page.captureScreenshot', { format: 'png', clip: { x: box[0], y: box[1], width: box[2], height: box[3], scale: 1 } });
    return JSON.parse(await B.ev(`(async () => { const im = new Image(); im.src = 'data:image/png;base64,${r.data}'; await im.decode();
      const c = document.createElement('canvas'); c.width = 120; c.height = Math.round(120 * im.height / im.width); const x = c.getContext('2d');
      x.drawImage(im, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; let g = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { n++; if (d[i + 1] > d[i] + 12 && d[i + 1] > d[i + 2] + 8 || d[i] > d[i + 2] + 25 && d[i + 1] > d[i + 2] + 10 && d[i] < 200) g++; }
      return JSON.stringify({ tree: +(g / n).toFixed(3) }); })()`));
  };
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
    // пустое место того же вида (пол, горизонт) — от него считается «дерево в кадре»
    await camAt(180 + 14, 10, 30, 180, 7, 0); await sleep(1800);
    const base = (await stat()).tree;
    for (const [i, k] of KINDS.entries()) {
      const x = (i - 4) * GAP;
      await camAt(x + 14, 10, 30, x, 7, 0); await sleep(1800);
      const s = await stat();
      await B.shot(`${tag}-${k}`);
      ok(s.tree > base + 0.03, `${tag}: ${k} — дерево в кадре (доля цветов дерева ${s.tree}, пустое место ${base})`);
    }
    const errs = H.realErrors(B.errs);
    ok(errs.length === 0, `${tag}: ошибок в консоли нет`, errs.slice(0, 6));
  } catch (e) { ok(false, 'прогон', String(e && e.stack || e).slice(0, 600)); }
  finally { await B.close(); srv.kill(); }
  const { pass, fail } = H.counts();
  console.log(`\nstudio-ev-species-e2e ${tag}: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
