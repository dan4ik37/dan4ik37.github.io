// «Fix first» 22.12.2026 — то, чего нет в scripts/fix-first-test.cjs: настоящий Chrome, настоящая IndexedDB и настоящий движок (пакет d37/).
//  1) «Позвать друга»: лист, код в ссылке; хозяин и друг по ней — на одной планете; свой слот 'planet' не тронут;
//  2) сохранение: испорченное и то, что движок не открыл, лежит в копиях, открыта прошлая копия; лист «Прошлые сохранения» возвращает мир;
//  3) итог раунда «Чёрной дыры 2» от самого движка попадает в «Твои итоги» на странице режима.
// База закрыта (*.supabase.co), наружу — ничего; каналы — свой «Realtime» t175-e2e. Тяжёлая: только через heavy-lock.
// Запуск из корня сайта: node scripts/fix-first-e2e.cjs [invite] [saves] [mode]      SHOTS=<папка картинок>
const path = require('path');
process.env.PACK = process.env.PACK || path.join(__dirname, '..', 'd37');
const { rtHub, startSite, chrome, READY, LOADED, UIDS, FRIENDS, sleep } = require('./t175-e2e.cjs');
const ONLY = process.argv.slice(2), want = s => !ONLY.length || ONLY.includes(s);
let fails = 0, n = 0;
const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && (!c || process.env.V) ? ' ' + JSON.stringify(x).slice(0, 700) : '')); if (!c) fails++; };
const MARKS = `(() => { const h = D37Hub._st.h, a = h && h.state && h.state.app; let p = {}; try { p = JSON.parse(a.planet_stats()); } catch (e) {} const g = h.gameStats() || {}, j = D37JoinP2P.state() || {};
  return { planet: p, parts: g.parts, links: j.links | 0, host: !!j.host, failed: j.failed || '', shared: D37Hub._st.shared, slotSaves: D37Hub._st.saves, errors: D37Hub._st.errors.slice(-4) }; })()`;
const IDB = k => `D37Hub._idb.get(${JSON.stringify(k)})`;
const LIST = `D37Hub._saves.list('planet').then(l => l.map(e => ({ cls: e.cls, why: e.why, gt: e.gt, size: e.size })))`;

(async () => {
  const rt = rtHub(), site = await startSite(rt), pages = [];
  const mk = async (i, phone, theme) => {
    const p = await chrome({ phone, theme, adult: true, uid: UIDS[i] });
    await p.send('Network.setBlockedURLs', { urls: ['*130.61.75.73*', '*stun.l.google.com*', '*stun.cloudflare.com*', '*supabase.co*'] });
    await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.confirm = () => true; setInterval(() => { if (window.D37Phone && !window.D37Phone.__f) { try { ${FRIENDS(UIDS[i])}; window.D37Phone.__f = 1; } catch (e) {} } }, 20);` });
    pages.push(p); return p;
  };
  const go = async (p, url, who, game) => {
    await p.send('Page.navigate', { url: site.base + url });
    ok(await p.until(READY, 120000), who + ': сайт загрузился');
    if (game) ok(await p.until(LOADED, 300000), who + ': игра загрузилась', await p.ev(`({ errors: D37Hub._st.errors, status: D37Hub._st.status })`).catch(e => String(e)));
  };
  const click = (p, sel) => p.ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
  const TOASTS = `(() => { if (!window.__t) { window.__t = []; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(x => x.classList && /toast/.test(x.className) && window.__t.push(x.textContent)))).observe(document.documentElement, { childList: true, subtree: true }); } return window.__t; })()`;
  try {
    if (want('invite')) {
      console.log('— «Позвать друга»');
      const A = await mk(0, false, 'dark'), B = await mk(1, true, 'light');
      await go(A, '/hub', 'A'); await A.ev('(D37Hub.invite(), true)');
      ok(await A.until(`!!document.querySelector('.hub-icode')`, 5000), 'A: лист с кодом'); await sleep(500); await A.shot('ff-invite-pc.png');
      const code = await A.ev(`document.querySelector('.hub-icode').textContent`);
      ok(/^[A-Z0-9]{4,8}$/.test(code), 'код', code);
      await go(B, '/hub', 'B'); await B.ev('(D37Hub.invite(), true)'); await B.until(`!!document.querySelector('.hub-icode')`, 5000); await sleep(500);
      ok(await B.ev('document.documentElement.scrollWidth <= innerWidth + 1'), 'B: телефон — без прокрутки вбок'); await B.shot('ff-invite-phone.png');
      ok(await click(A, '.hub-sheet [data-act="go"]'), 'A: «Зайти и ждать друга»');
      ok(await A.until(LOADED, 300000), 'A: общая планета загрузилась', await A.ev(`D37Hub._st.errors`));
      ok(await A.until(`(D37JoinP2P.state() || {}).host === true`, 40000), 'A: держит мир', await A.ev(MARKS));
      await sleep(2500);
      await go(B, '/hub/play?join=' + code, 'B', true);
      ok(await B.until(`(() => { const s = D37JoinP2P.state(), d = D37JoinP2P.diag() || {}; return s && !s.host && s.links >= 1 && d.firstMs >= 0; })()`, 60000), 'B: вошёл в мир A', await B.ev(MARKS));
      await sleep(6000);
      const a = await A.ev(MARKS), b = await B.ev(MARKS), pick = m => JSON.stringify([m.planet.radius_m, m.planet.seed, m.planet.hash, m.planet.name]);
      console.log('    A ' + JSON.stringify(a.planet).slice(0, 300)); console.log('    B ' + JSON.stringify(b.planet).slice(0, 300));
      ok(a.planet.radius_m > 0 && pick(a) === pick(b) && a.parts === b.parts, 'одна планета и те же постройки', { a, b });
      ok(a.shared === code && b.shared === code, 'обе страницы знают, что планета общая');
      await A.ev(`D37Hub.saveWorld('exit')`); await sleep(500);
      ok(await A.ev(`Promise.all([${IDB('planet')}, ${IDB('planet-shared')}]).then(([o, s]) => !(o && o.bytes && o.bytes.length) && !!(s && s.bytes && s.bytes.length))`), 'общая планета записана отдельно, свой слот не тронут');
      ok(!A.errs.length && !B.errs.length, 'нет ошибок страницы', [A.errs.slice(0, 3), B.errs.slice(0, 3)]);
      await A.close(); await B.close(); pages.length = 0;
    }
    if (want('saves')) {
      console.log('— копии сохранения');
      const C = await mk(0, false, 'dark');
      await go(C, '/hub/play', 'C', true); await sleep(3000);
      ok(await C.ev(`D37Hub.saveWorld('auto')`), 'мир сохранён');
      // часы копий сдвигаем: ждать 10 минут незачем
      const older = `(async () => { const r = await ${IDB('planet')}; r.at -= 20 * 60000; await D37Hub._idb.put('planet', r); D37Hub._st.savedAt = r.at; return r.bytes.length; })()`;
      await C.ev(older); await sleep(1500); ok(await C.ev(`D37Hub.saveWorld('auto')`), 'второе сохранение');
      const l1 = await C.ev(LIST); ok(l1.length === 1 && l1[0].cls === 'auto', 'прошлое ушло в копии', l1);
      await C.ev('D37Hub.close("route")'); await sleep(800);
      // испорчено на диске
      await C.ev(`(async () => { const r = await ${IDB('planet')}; r.bytes[r.bytes.length >> 1] ^= 255; await D37Hub._idb.put('planet', r); return 1; })()`);
      await C.send('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { ${TOASTS}; });` });
      await go(C, '/hub/play', 'C (испорчено)', true); await sleep(2500);
      const s2 = await C.ev(`(async () => ({ list: await ${LIST}, resumed: !!D37Hub._st.resumed, errors: D37Hub._st.errors, t: window.__t || [] }))()`);
      ok(s2.resumed && s2.list.some(e => e.cls === 'bad') && !s2.errors.some(e => /save/.test(e)), 'движок открыл копию, испорченное отложено', s2);
      ok(s2.t.some(t => /повреждено/.test(t)), 'игроку сказано', s2.t);
      ok(await C.ev(`D37Hub.saveWorld('auto')`), 'после этого сохраняется'); await C.ev('D37Hub.close("route")'); await sleep(800);
      // сумма верна, но движок такое не откроет (версия из будущего)
      await C.ev(`(async () => { const r = await ${IDB('planet')}, b = r.bytes; b[4] = 250; b[5] = 250; let h = 0x811c9dc5; for (let i = 0; i < b.length - 4; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; } const t = b.length - 4; b[t] = h; b[t+1] = h >>> 8; b[t+2] = h >>> 16; b[t+3] = h >>> 24; if (!D37Hub.okSave(b)) throw new Error('sum'); r.at = Date.now(); await D37Hub._idb.put('planet', r); return 1; })()`);
      await go(C, '/hub/play', 'C (не открывается)', true);
      ok(await C.until(`!!D37Hub._st.resumed && !D37Hub._st.hold`, 240000), 'движок отказал — открыта прошлая копия', await C.ev(`({ errors: D37Hub._st.errors, hold: D37Hub._st.hold, refusals: D37Hub._st.refusals, t: window.__t })`));
      const l3 = await C.ev(LIST); ok(l3.some(e => e.why === 'refused'), 'отказанное лежит в копиях', l3);
      await C.ev('D37Hub.close("route")'); await sleep(500);
      // лист и возврат
      await go(C, '/hub', 'C (меню)'); await C.ev('(D37Hub._ui.saveSheet(), true)'); await sleep(700); ok(await click(C, '[data-act="copies"]'), 'кнопка «Вернуть прошлое сохранение»');
      ok(await C.until(`document.querySelectorAll('.hub-copy').length >= 2`, 5000), 'список копий'); await sleep(400); await C.shot('ff-copies-pc.png');
      await C.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await sleep(500); await C.shot('ff-copies-phone.png');
      const at0 = await C.ev(`${IDB('planet')}.then(r => r.at)`);
      ok(await click(C, '.hub-copy button'), '«Вернуть»'); await sleep(900);
      ok(await C.ev(`${IDB('planet')}.then(r => r.at !== ${at0} && D37Hub.okSave(r.bytes))`), 'мир вернулся'); ok((await C.ev(LIST)).some(e => e.why === 'restore'), 'нынешний остался в копиях', await C.ev(LIST));
      ok(!C.errs.length, 'нет ошибок страницы', C.errs.slice(0, 3));
      await C.close(); pages.length = 0;
    }
    if (want('mode')) {
      console.log('— итог раунда от движка');
      const D = await mk(0, false, 'dark');
      await D.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { let v; window.__meta = []; Object.defineProperty(window, 'D37ModeRecords', { configurable: true, get: () => v, set: x => { const f = x.onMeta; x.onMeta = (d, t) => { window.__meta.push(d); return f(d, t); }; v = x; } }); })()` });
      await go(D, '/hub/play/hole2/v-solo', 'D', true);
      const got = await D.until(`D37ModeRecords.local('hole2').plays >= 1`, 480000);
      ok(got, 'раунд «Чёрной дыры 2» засчитан', { meta: await D.ev('window.__meta.slice(-5)'), local: await D.ev(`D37ModeRecords.local('hole2')`) });
      console.log('    ' + JSON.stringify(await D.ev('window.__meta.slice(-3)')).slice(0, 500)); await D.shot('ff-mode-round.png');
      await D.ev('D37Hub.close("route")'); await go(D, '/hub/mode/hole2', 'D (страница режима)');
      ok(await D.until(`!!document.querySelector('.md-mine')`, 15000), '«Твои итоги» на странице режима'); await D.ev(`(document.querySelector('.md-mine') || document.body).scrollIntoView({ block: 'center' }), true`); await sleep(600); await D.shot('ff-mode-card.png');
      ok(!D.errs.length, 'нет ошибок страницы', D.errs.slice(0, 3));
    }
  } catch (e) { ok(false, 'прогон дошёл до конца', String(e && e.stack || e).slice(0, 600)); }
  finally { for (const p of pages) await p.close(); site.stop(); console.log(`\nfix-first-e2e: ${n - fails} из ${n} прошло${fails ? ', упало ' + fails : ''}`); process.exit(fails ? 1 : 0); }
})();
