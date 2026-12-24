#!/usr/bin/env node
// studio-eng R-LATE-1217-01: картинка движка в редакторе ДО «▶» и ПОСЛЕ «■» — одна и та же (пиксели одного вида).
// Причина бага (журнал look_probe + опыт без теней облаков): «▶» двигал часы планеты (+2400 с), облако уезжало на сцену,
// и его тень (сцена облаков не рисует) затемняла мир после игры. Движок: d37-render planet.rs STAGE_NO_CLOUD_SHADOW.
// Тест проверяет и само условие: часы планеты после игры ДРУГИЕ (иначе тест ничего не доказал бы).
// Запуск из корня сайта: node scripts/studio-ev-look-e2e.cjs [--gl 0|1] [--view pc|phone] ; движок — D37_E2E_ENGINE.
const H = require('./studio-d37-e2e.cjs');
const { chrome, open, fresh, startServe, waitPort, ok, sleep, ST, VIEW, GL, VIEWN } = H;
const tag = `look-gl${GL}-${VIEWN}`;
const APP = `D37E.studioD37.handle().state.app`;

(async () => {
  const port = 8700 + Math.floor(Math.random() * 200);
  const srv = startServe(port);
  const B = await chrome();
  // кадр движка (холст three.js спрятан — только картинка движка) -> средний цвет и сам кадр для сравнения
  const frame = async name => {
    await B.ev(`(() => { window.__hid = __s3.ed.R.r.domElement; __hid.style.visibility = 'hidden'; return 1; })()`);
    await sleep(400);
    const box = await B.ev(`(() => { const b = document.querySelector('.d37h-canvas').getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; })()`);
    const r = await B.send('Page.captureScreenshot', { format: 'png', clip: { x: box[0], y: box[1], width: box[2], height: box[3], scale: 1 } });
    await B.ev(`(() => { __hid.style.visibility = ''; return 1; })()`);
    await B.shot(`${tag}-${name}`);
    const st = await B.ev(`(async () => { const im = new Image(); im.src = 'data:image/png;base64,${r.data}'; await im.decode();
      const c = document.createElement('canvas'); c.width = 160; c.height = Math.round(160 * im.height / im.width); const x = c.getContext('2d');
      x.drawImage(im, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; const m = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; }
      const n = d.length / 4; window['__px_${name}'] = Array.from(d); return JSON.stringify(m.map(v => +(v / n).toFixed(1))); })()`);
    return JSON.parse(st);
  };
  let probeErr = '';
  // проба движка: до 8 попыток за ~4 с (сразу после перезагрузки движок ещё может собираться); последняя ошибка — в probeErr
  const probe = async () => { for (let k = 0; k < 8; k++) { try { const j = JSON.parse(await B.ev(`${APP}.look_probe()`)); if (j && j.cloud) { probeErr = ''; return j; } probeErr = 'нет поля cloud: ' + JSON.stringify(j).slice(0, 120); } catch (e) { probeErr = String(e).slice(0, 200); } await sleep(500); } return null; };
  const clock = async () => { try { return JSON.parse(await B.ev(`${APP}.planet_stats()`)).time; } catch (e) { return null; } };
  try {
    if (!await waitPort(port)) throw new Error('serve.py не поднялся');
    await B.send('Emulation.setDeviceMetricsOverride', VIEW[VIEWN] || VIEW.pc);
    await B.send('Page.navigate', { url: `http://localhost:${port}/?gl=${GL}` });
    ok(await B.until(`typeof sbClient !== 'undefined' && !!window.D37Route && document.readyState === 'complete'`, 90000), `${tag}: сайт загрузился`);
    await fresh(B);
    await open(B, '#/games/studio3d/new/empty', tag);
    await B.ev(`(() => { const ed = __s3.ed, SC = ed.SC; SC.clear();
      SC.add('Part', { name: 'Пол', pos: [0, -0.5, 0], size: [80, 1, 80], color: '#808080', mat: 'plastic' });
      SC.add('Spawn', { pos: [0, 0.2, -12] });
      SC.add('Part', { name: 'Красный', pos: [0, 2, 0], size: [6, 4, 3], color: '#ff1010', mat: 'plastic' });
      Object.assign(ed.cam, { x: 9, y: 9, z: 16, yaw: Math.atan2(9, 16), pitch: 0.42 }); __s3.markDirty(); return 1; })()`);
    ok(await B.until(`${ST}?.ev === 'on'`, 300000), `${tag}: картинка движка включилась`, await B.ev(ST));
    await B.ev(`document.querySelector('.s3x-tut [data-l="close"]')?.click(); 1`);
    await B.ev(`(async () => { for (let k = 0; k < 20; k++) { document.querySelector('.s3x-sheet [data-x="close"]')?.click(); await new Promise(r => setTimeout(r, 100)); } return 1; })()`);
    await sleep(6000);
    const t0 = await clock(), m0 = await frame('before');
    const p0 = await probe();
    ok(p0 && p0.cloud && p0.cloud[3] === 0, `${tag}: «Тень облаков на сцене» по умолчанию выкл — тени облаков на сцене нет (cloud.on ${p0?.cloud?.[3]})`, probeErr || undefined);
    await B.ev(`document.querySelector('.s3-play').click(); 1`);
    ok(await B.until(`${ST}?.playing === true`, 120000), `${tag}: «▶» играет на движке`, await B.ev(ST));
    await sleep(6000);
    await B.ev(`document.querySelector('.s3-play').click(); 1`);
    ok(await B.until(`${ST}?.playing === false && ${ST}?.ev === 'on'`, 20000), `${tag}: «■» — снова картинка движка в редакторе`, await B.ev(ST));
    await sleep(6000);
    const t1 = await clock(), m1 = await frame('after');
    ok(t0 != null && t1 != null && Math.abs(t1 - t0) > 60, `${tag}: условие бага есть — часы планеты после игры другие (${t0} -> ${t1} с)`);
    const dm = m0.map((v, i) => Math.abs(v - m1[i]));
    ok(Math.max(...dm) < 3, `${tag}: средний цвет до / после игры тот же (${m0} | ${m1}; разница ${dm.map(v => v.toFixed(1))} < 3)`);
    const px = JSON.parse(await B.ev(`(() => { const a = __px_before, b = __px_after; if (a.length !== b.length) return JSON.stringify({ n: -1 });
      let s = 0, big = 0, n = 0; for (let i = 0; i < a.length; i += 4) { const d = (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3; s += d; if (d > 24) big++; n++; }
      return JSON.stringify({ mean: +(s / n).toFixed(2), big: +(big / n).toFixed(4) }); })()`));
    ok(px.mean >= 0 && px.mean < 5 && px.big < 0.02, `${tag}: пиксели до / после игры совпадают (средняя разница ${px.mean} < 5, сильно отличных ${(px.big * 100).toFixed(2)}% < 2%)`);
    // owner 18.12: «☁ Тень облаков на сцене» = вкл -> тень облаков может лечь на сцену (флаг движка); сохраняется с миром
    await B.ev(`(() => { __s3.ed.R.setLighting({ gfx: { preset: '', shadow: { clouds: true } } }); __s3.markDirty(); return 1; })()`);
    await sleep(2500);
    const p1 = await probe();
    if (p1?.quality === 'low') ok(true, `${tag}: (качество low — теней облаков нет ни у чего; проверка «вкл» — на mid/high)`);
    else ok(p1 && p1.cloud && p1.cloud[3] === 1, `${tag}: вкл — тень облаков доходит до сцены (cloud.on ${p1?.cloud?.[3]}, качество ${p1?.quality})`, probeErr || undefined);
    await B.ev(`window.__s3.core.save(true); 1`); await sleep(800);
    const wid = await B.ev(`String(__s3.ed.placeId || '')`);
    ok(!!wid, `${tag}: мир сохранён (${wid})`);
    await B.send('Page.reload', { ignoreCache: true });   // мимо кэша: config.js снова через подмену папки движка (D37_E2E_ENGINE)
    await sleep(1500);
    ok(await B.until(`typeof sbClient !== 'undefined' && !!window.D37Route && document.readyState === 'complete'`, 120000), `${tag}: страница перезагрузилась`);
    await open(B, '#/games/studio3d/open/' + wid, tag + ' после перезагрузки');
    const kept = await B.until(`__s3?.ed?.R?.lighting?.gfx?.shadow?.clouds === true`, 20000);
    ok(kept, `${tag}: после перезагрузки страницы настройка осталась вкл`, await B.ev(`JSON.stringify(__s3?.ed?.R?.lighting?.gfx?.shadow || null)`));
    if (await B.until(`${ST}?.ev === 'on'`, 300000)) {
      await B.until(`(() => { try { return !!JSON.parse(${APP}.look_probe()).cloud; } catch (e) { return false; } })()`, 30000);
      await sleep(1500);
      const p2 = await probe();
      if (p2 && p2.quality === 'low') ok(true, `${tag}: (после перезагрузки качество low — теней облаков нет ни у чего)`);
      else ok(p2 && p2.cloud && p2.cloud[3] === 1, `${tag}: после перезагрузки движок тоже с тенью облаков (cloud.on ${p2?.cloud?.[3]})`, { probeErr, h: await B.ev(`(() => { try { const h = D37E.studioD37.handle(); return JSON.stringify({ h: !!h, app: !!h?.state?.app, keys: Object.keys(h || {}).slice(0, 12) }); } catch (e) { return String(e); } })()`) });
    } else ok(false, `${tag}: после перезагрузки картинка движка не включилась`, await B.ev(ST));
    const errs = H.realErrors(B.errs);
    ok(errs.length === 0, `${tag}: ошибок в консоли нет`, errs.slice(0, 6));
  } catch (e) { ok(false, 'прогон', String(e && e.stack || e).slice(0, 600)); }
  finally { await B.close(); srv.kill(); }
  const { pass, fail } = H.counts();
  console.log(`\nstudio-ev-look-e2e ${tag}: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
