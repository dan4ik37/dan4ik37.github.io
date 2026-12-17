#!/usr/bin/env node
// studio-eng S8 страховка: движок так и не сказал «loaded» — «▶ Играть» не ждёт вечно, а играет на старом движке с надписью
// (studio3d-d37.js loadedOrTimeout: 60 с WebGL2 / 30 с WebGPU; здесь window.__s3dTest = { noLoaded, loadWait: 8000 }).
// Потом «■ Стоп» и снова «▶» — сразу на старом (движок всё ещё не загрузился).
// Запуск из корня сайта: node scripts/studio-ev-stuck-e2e.cjs [--gl 0|1] [--view pc|phone] ; движок — D37_E2E_ENGINE.
const H = require('./studio-d37-e2e.cjs');
const { chrome, open, fresh, startServe, waitPort, ok, sleep, ST, VIEW, GL, VIEWN } = H;
const tag = `stuck-gl${GL}-${VIEWN}`;
const MSG = `(document.querySelector('.s3-msg:not([hidden])')?.textContent || '')`;
const OLD = `(!!window.__s3?.ed?.playing && !${ST}?.playing)`;

(async () => {
  const port = 8700 + Math.floor(Math.random() * 200);
  const srv = startServe(port);
  const B = await chrome();
  try {
    if (!await waitPort(port)) throw new Error('serve.py не поднялся');
    await B.send('Emulation.setDeviceMetricsOverride', VIEW[VIEWN] || VIEW.pc);
    await B.send('Page.navigate', { url: `http://localhost:${port}/?gl=${GL}` });
    ok(await B.until(`typeof sbClient !== 'undefined' && !!window.D37Route && document.readyState === 'complete'`, 90000), `${tag}: сайт загрузился`);
    await fresh(B);
    await B.ev(`window.__s3dTest = { noLoaded: true, loadWait: 8000 }; 1`);
    await open(B, '#/games/studio3d/new/empty', tag);
    await B.ev(`document.querySelector('.s3x-tut [data-l="close"]')?.click(); 1`);
    await sleep(3000);
    ok((await B.ev(ST))?.ev !== 'on', `${tag}: картинка движка не включилась (нет «loaded»)`, await B.ev(ST));
    const t0 = Date.now();
    await B.ev(`document.querySelector('.s3-play').click(); 1`);
    const old = await B.until(OLD, 20000);
    const sec = (Date.now() - t0) / 1000;
    const seen = await B.until(`/долго не запускается/.test(${H.OUT})`, 3000);
    ok(seen, `${tag}: надпись «долго не запускается — играем на старом» (в «Выводе»; над миром: см. msg)`, { msg: await B.ev(MSG), out: (await B.ev(H.OUT)).slice(-200) });
    ok(old && sec < 20, `${tag}: «▶» через ${sec.toFixed(1)} с играет на старом движке (не ждёт вечно)`, await B.ev(ST));
    await B.shot(`${tag}-old-play`);
    await B.ev(`document.querySelector('.s3-play').click(); 1`);
    ok(await B.until(`!window.__s3.ed.playing && !${ST}?.playing`, 10000), `${tag}: «■ Стоп» — назад в редактор`);
    await sleep(1000);
    const t1 = Date.now();
    await B.ev(`document.querySelector('.s3-play').click(); 1`);
    const again = await B.until(OLD, 5000);
    ok(again && Date.now() - t1 < 5000, `${tag}: второй «▶» — сразу на старом (${((Date.now() - t1) / 1000).toFixed(1)} с)`, await B.ev(ST));
    ok(await B.until(`/ещё не запустился/.test(${H.OUT})`, 3000), `${tag}: надпись «ещё не запустился — играем на старом» в «Выводе»`, await B.ev(MSG));
    await B.ev(`document.querySelector('.s3-play').click(); 1`);
    ok(await B.until(`!window.__s3.ed.playing`, 10000), `${tag}: второй «■ Стоп»`);
    const errs = H.realErrors(B.errs);
    ok(errs.length === 0, `${tag}: ошибок в консоли нет`, errs.slice(0, 6));
  } catch (e) { ok(false, 'прогон', String(e && e.stack || e).slice(0, 600)); }
  finally { await B.close(); srv.kill(); }
  const { pass, fail } = H.counts();
  console.log(`\nstudio-ev-stuck-e2e ${tag}: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
