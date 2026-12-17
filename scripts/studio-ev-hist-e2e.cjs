#!/usr/bin/env node
// studio-eng S4: история правок и кисти ландшафта — в движке. Правки страницы → шаги движка; «Отменить» / «Вернуть»
// возвращают мир страницы и движка (хэши равны); перетаскивание — один шаг; мазок кистью — один шаг, ландшафт
// страницы получает куски от движка; после отмены земля снова ровная.
// Запуск из корня сайта: node scripts/studio-ev-hist-e2e.cjs [--gl 0|1] [--view pc|phone] ; движок — D37_E2E_ENGINE.
const H = require('./studio-d37-e2e.cjs');
const { chrome, open, fresh, startServe, waitPort, ok, sleep, ST, VIEW, GL, VIEWN } = H;
const tag = `hist-gl${GL}-${VIEWN}`;
const SAME = `(() => { const s = ${ST}; const m = D37E.studioD37.handle(); const ed = __s3.ed; const d = ed.SC.toJSON(); try { d.terrain = ed.TR?.toJSONSync ? ed.TR.toJSONSync() : null; } catch (e) {} return !!s.engHash && s.engHash === m.studio.check(JSON.stringify(d)).hash; })()`;
const EXT = `D37E.studioExt.find(x => x.id === 'd37')`;
const RED = `(__s3.ed.SC.get(window.__redId) || null)`;

(async () => {
  const port = 8700 + Math.floor(Math.random() * 200);
  const srv = startServe(port);
  const B = await chrome();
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
      window.__redId = SC.add('Part', { name: 'Красный', pos: [0, 2, 0], size: [6, 4, 3], color: '#ff1010', mat: 'plastic' }).id;
      __s3.markDirty(); return 1; })()`);
    ok(await B.until(`${ST}?.ev === 'on'`, 300000), `${tag}: картинка движка`, await B.ev(ST));
    ok(await B.until(`${ST}?.histOk === true`, 5000), `${tag}: движок ведёт историю (строка hist)`, await B.ev(ST));
    await sleep(800);
    ok(await B.until(SAME, 8000), `${tag}: у движка тот же мир`);
    const undo0 = (await B.ev(ST)).hist?.undo || 0;
    // 1) правка: сдвинуть красный блок (одно действие страницы = один шаг движка)
    await B.ev(`(() => { __s3.pushHist(); __s3.ed.SC.set(${RED}, 'pos', [5, 2, 0]); return 1; })()`);
    ok(await B.until(`(${ST}?.hist?.undo || 0) === ${undo0} + 1`, 3000), `${tag}: сдвиг — один шаг`, (await B.ev(ST)).hist);
    // 2) удалить его
    await B.ev(`(() => { __s3.select(${RED}); __s3.core.remove(); return 1; })()`);
    ok(await B.until(`!${RED} && (${ST}?.hist?.undo || 0) === ${undo0} + 2`, 3000), `${tag}: удаление — второй шаг`, (await B.ev(ST)).hist);
    // 3) «Отменить» дважды: блок снова на месте, у страницы и движка один и тот же мир
    await B.ev(`__s3.core.undo(); 1`);
    ok(await B.until(`!!${RED} && ${RED}.pos[0] === 5`, 3000), `${tag}: отмена удаления — блок вернулся`, await B.ev(`${RED}?.pos || null`));
    await B.ev(`__s3.core.undo(); 1`);
    ok(await B.until(`${RED}?.pos?.[0] === 0`, 3000), `${tag}: отмена сдвига — блок на старом месте`, await B.ev(`${RED}?.pos || null`));
    await sleep(500);
    ok(await B.until(SAME, 5000), `${tag}: после отмен у движка и страницы один мир (хэш)`);
    ok(((await B.ev(ST)).hist || {}).redo === 2, `${tag}: «вернуть» — два шага`, (await B.ev(ST)).hist);
    await B.ev(`__s3.core.undo(true); 1`);
    ok(await B.until(`${RED}?.pos?.[0] === 5`, 3000), `${tag}: «вернуть» — снова сдвинут`);
    // 4) перетаскивание: много сдвигов — один шаг
    const u1 = (await B.ev(ST)).hist?.undo || 0;
    await B.ev(`(async () => { __s3.pushHist('drag'); for (const x of [6, 7, 8, 9]) { __s3.ed.SC.set(${RED}, 'pos', [x, 2, 0]); await new Promise(r => setTimeout(r, 150)); } ${EXT}.dragEnd(); return 1; })()`);
    ok(await B.until(`(${ST}?.hist?.undo || 0) === ${u1} + 1 && ${ST}?.hist?.undo_label === 'передвинуть'`, 3000), `${tag}: перетаскивание — один шаг «передвинуть»`, (await B.ev(ST)).hist);
    await B.ev(`__s3.core.undo(); 1`);
    ok(await B.until(`${RED}?.pos?.[0] === 5`, 3000), `${tag}: одна отмена — до перетаскивания`, await B.ev(`${RED}?.pos || null`));
    // 5) кисть ландшафта в движке: мазок = один шаг; ландшафт страницы — от движка; отмена — снова ровно
    const u2 = (await B.ev(ST)).hist?.undo || 0;
    await B.ev(`(async () => { const x = ${EXT}; for (let k = 0; k < 8; k++) { x.brush('raise', -20 + k, -20, 8, 0.6, 0.1, {}); await new Promise(r => setTimeout(r, 30)); } x.brushUp(); return 1; })()`);
    ok(await B.until(`__s3.ed.TR.sample(-17, -20) > 0.5`, 4000), `${tag}: земля поднялась у страницы (куски от движка)`, await B.ev(`__s3.ed.TR.sample(-17, -20)`));
    ok(await B.until(`(${ST}?.hist?.undo || 0) === ${u2} + 1`, 3000), `${tag}: мазок кистью — один шаг`, (await B.ev(ST)).hist);
    await sleep(500);
    ok(await B.until(SAME, 5000), `${tag}: ландшафт у движка и страницы один (хэш)`);
    await B.shot(`${tag}-brush`);
    await B.ev(`__s3.core.undo(); 1`);
    ok(await B.until(`Math.abs(__s3.ed.TR.sample(-17, -20)) < 0.01`, 4000), `${tag}: отмена мазка — земля ровная`, await B.ev(`__s3.ed.TR.sample(-17, -20)`));
    // 5б) копия, копировать / вставить, удалить — шаги движка; три отмены — мир как был
    const c0 = await B.ev(`__s3.ed.SC.all().length`), u3 = (await B.ev(ST)).hist?.undo || 0;
    await B.ev(`(() => { __s3.select(${RED}); __s3.core.duplicate(); return 1; })()`); await sleep(300);
    await B.ev(`(() => { __s3.select(${RED}); __s3.core.copy(false); __s3.core.paste(); return 1; })()`); await sleep(300);
    await B.ev(`(() => { __s3.select(${RED}); __s3.core.remove(); return 1; })()`); await sleep(300);
    ok(await B.ev(`__s3.ed.SC.all().length`) === c0 + 1 && !(await B.ev(`!!${RED}`)), `${tag}: копия (+1), вставка (+1), удаление (−1)`, await B.ev(`__s3.ed.SC.all().length`));
    ok(await B.until(SAME, 5000), `${tag}: после копии, вставки и удаления у движка тот же мир`);
    ok(((await B.ev(ST)).hist?.undo || 0) === u3 + 3, `${tag}: три действия — три шага`, (await B.ev(ST)).hist);
    for (let k = 0; k < 3; k++) { await B.ev(`__s3.core.undo(); 1`); await sleep(350); }
    ok(await B.ev(`__s3.ed.SC.all().length`) === c0 && await B.ev(`!!${RED}`), `${tag}: три отмены — как было`, await B.ev(`__s3.ed.SC.all().length`));
    ok(await B.until(SAME, 5000), `${tag}: и у движка как было (хэш)`);
    // 6) глубина: 205 правок — в истории 200
    await B.ev(`(async () => { for (let k = 0; k < 205; k++) { __s3.pushHist(); __s3.ed.SC.set(${RED}, 'pos', [k % 7, 2, 0]); await new Promise(r => requestAnimationFrame(r)); } return 1; })()`, 60000);
    ok(await B.until(`${ST}?.hist?.undo === 200`, 8000), `${tag}: в истории 200 шагов`, (await B.ev(ST)).hist);
    // 7) «вставить» — по лучу движка: точка в центре окна та же, что у луча страницы (пол), с шагом сетки
    await B.ev(`(() => { Object.assign(__s3.ed.cam, { x: 3, y: 12, z: 18, yaw: 0, pitch: -0.6 }); return 1; })()`);
    await sleep(900);
    const pts = await B.ev(`(() => { const ed = __s3.ed, T = ed.R.T; ed.R.camera.updateMatrixWorld(); ed.ray.setFromCamera(new T.Vector2(0, 0), ed.R.camera);
      const h = ed.SC.pick(ed.ray); const s = ed.G.snap || 1; const p = h ? h.point : null;
      return { eng: __s3.core.insertPoint(), three: p ? [Math.round(p.x / s) * s, +p.y.toFixed(3), Math.round(p.z / s) * s] : null, st: ${ST}.ev }; })()`);
    const close = pts.eng && pts.three && pts.eng.every((v, i) => Math.abs(v - pts.three[i]) <= 1.01);
    ok(close, `${tag}: «вставить» по лучу движка — там же, где луч страницы (в пределах шага сетки)`, pts);
    const n0 = await B.ev(`__s3.ed.SC.all().length`);
    await B.ev(`(() => { __s3.insert('Part', {}); return 1; })()`);
    const added = await B.ev(`(() => { const L = __s3.ed.SC.all(); const o = L[L.length - 1]; return { n: L.length, pos: o.pos }; })()`);
    ok(added.n === n0 + 1 && pts.eng && Math.abs(added.pos[0] - pts.eng[0]) <= 1.01 && Math.abs(added.pos[2] - pts.eng[2]) <= 1.01, `${tag}: новая деталь встала в точку луча движка`, { added, pts });
    await sleep(500);
    ok(await B.until(SAME, 5000), `${tag}: вставка дошла до движка (хэш)`);
    const errs = H.realErrors(B.errs);
    ok(errs.length === 0, `${tag}: ошибок в консоли нет`, errs.slice(0, 6));
  } catch (e) { ok(false, 'прогон', String(e && e.stack || e).slice(0, 600)); }
  finally { await B.close(); srv.kill(); }
  const { pass, fail } = H.counts();
  console.log(`\nstudio-ev-hist-e2e ${tag}: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
