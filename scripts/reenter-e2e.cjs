// Вышел на страницу игры и зашёл снова в той же вкладке (так делает человек): второй запуск игры должен дойти до мира. Своя комната, один браузер.
//   node scripts/reenter-e2e.cjs [сколько раз]      PROF=1 — чем занята вкладка на 40-й секунде зависшего входа; FREE=1 — выход отдаёт память видеокарты сразу
process.env.D37_BLOCK = [process.env.D37_BLOCK, '*supabase.co*', '*discord*', '*googlesyndication*', '*yandex*'].filter(Boolean).join(',');
const { rtHub, startSite, chrome, READY, LOADED, UIDS, sleep } = require('./t175-e2e.cjs');
const late = (p, ms) => Promise.race([p, sleep(ms).then(() => 'вкладка не отвечает')]);
(async () => {
  const site = await startSite(rtHub()), p = await chrome({ adult: true, theme: 'dark', uid: UIDS[0] }), PAGE = '/hub/mode/e-kolesoboy'; let bad = 0;
  const now = () => late(p.ev(`JSON.stringify([D37Hub._st.active, Object.fromEntries(Object.entries((D37Hub._st.h || {}).state || {}).filter(([k, v]) => typeof v !== 'object').slice(0, 30)), (document.querySelector('.hub-load,.hub-cover,.hub-box') || {}).innerText, performance.memory && Math.round(performance.memory.usedJSHeapSize / 1e6)])`), 8000);
  try {
    await p.send('Page.navigate', { url: site.base + PAGE }); await p.until(READY, 120000);
    await p.ev(`(() => { window.__log = []; for (const k of ['log', 'warn', 'error']) { const f = console[k]; console[k] = (...a) => { __log.push(((performance.now() / 1000) | 0) + ' ' + a.map(String).join(' ').slice(0, 240)); f.apply(console, a); }; } return 1; })()`);
    if (process.env.FREE) await p.ev(`(() => { const U = URLSearchParams; window.URLSearchParams = class extends U { get(k){ return k === 'gpufree' ? '${process.env.FREE}' : super.get(k); } }; return 1; })()`);
    for (let i = 1; i <= (+process.argv[2] || 3); i++) {
      const t = Date.now(); await p.ev(`((window.__log = window.__log || []).length = 0, sessionStorage.setItem('d37join_host', JSON.stringify({ code: 'HKQMNP', vis: 'code', max: 8, ages: 'all', name: 'Своя', map: '', t: Date.now() })), D37Route.go('/hub/play/kolesoboy/HKQMNP'), 1)`);
      let ok = false; while (!ok && Date.now() - t < 100000) {
        ok = await late(p.ev(LOADED).catch(() => false), 5000) === true; await sleep(500);
        if (!ok && process.env.PROF && Date.now() - t > 40000 && !p.prof) { p.prof = 1; console.log('    на 40 с: ' + await now());
          await late(p.send('Profiler.enable'), 5000); await late(p.send('Profiler.start'), 5000); await sleep(5000); const r = await late(p.send('Profiler.stop'), 60000);
          if (r && r.profile) { const by = {}, N = new Map(r.profile.nodes.map(x => [x.id, x])); r.profile.samples.forEach((s, k) => { const f = N.get(s).callFrame, n = f.functionName + ' ' + f.url.split('/').pop() + ':' + f.lineNumber; by[n] = (by[n] || 0) + r.profile.timeDeltas[k] / 1000; }); console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([n, m]) => '      ' + m.toFixed(0) + ' мс ' + n).join('\n')); } else console.log('    профиль: ' + r); }
      }
      if (!ok) bad++;
      console.log((ok ? '  ✓ ' : '  ✗ ') + 'заход ' + i + ': ' + ((Date.now() - t) / 1000).toFixed(1) + ' с', ok ? '' : await now()); if (!ok || process.env.PROF) console.log((await late(p.ev(`(window.__log || []).slice(-25).join('\\n      ')`), 8000)));
      await sleep(4000); await late(p.ev(`(D37Route.go('${PAGE}'), 1)`), 60000); await sleep(3000); console.log('    вышел, ошибок ' + JSON.stringify(p.errs.slice(-2)));
    }
  } catch (e) { bad++; console.log(String(e.stack || e)); } finally { await p.close(); site.stop(); }
  process.exit(bad ? 1 : 0);
})();
