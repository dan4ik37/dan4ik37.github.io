// 19.12: «build mismatch» from a stuck old service worker (sw v9 sent the wasm to another host): engine-host's reloadForBuild
// unregisters the site's service workers and drops its d37 caches before its ONE reload; the second mismatch is an error.
// Run: node scripts/build-reload-test.cjs   (no browser: the function is taken from d37/engine-host.js and run on fakes)
const fs = require('fs'), path = require('path'), vm = require('vm');
let pass = 0, fail = 0;
const ok = (c, name, x) => { if (c) pass++; else { fail++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x)); } };
const src = fs.readFileSync(path.join(__dirname, '..', 'd37', 'engine-host.js'), 'utf8');
const m = /export const PAGE_BUILD = '([0-9a-f]*)';/.exec(src);
const f = /export async function reloadForBuild\(here, files, why\) \{[\s\S]*?\n\}\r?\n/.exec(src);
ok(!!m && !!f, 'reloadForBuild and PAGE_BUILD found in d37/engine-host.js');
(async () => {
  const unreg = [], fetched = [], ss = new Map(); let reloads = 0;
  const cacheNames = new Set(['d37-shell-v9', 'd37-rt-v9', 'dan4ik37-shell-v2', 'd37-rust-0.2.1', 'other-app']);
  const ctx = {
    navigator: { serviceWorker: { getRegistrations: async () => [{ unregister: async () => { unreg.push('sw9'); return true; } }, { unregister: async () => { unreg.push('sw10'); return true; } }] } },
    caches: { keys: async () => [...cacheNames], delete: async (k) => cacheNames.delete(k) },
    sessionStorage: { getItem: (k) => (ss.has(k) ? ss.get(k) : null), setItem: (k, v) => ss.set(k, String(v)) },
    location: { reload: () => { reloads++; } },
    fetch: async (u, o) => { fetched.push([u, o && o.cache]); return {}; },
    Promise, setTimeout, console,
  };
  vm.createContext(ctx);
  vm.runInContext(`const PAGE_BUILD = ${JSON.stringify(m ? m[1] : '')};\n` + (f ? f[0].replace('export async function', 'async function') : '') + '\nthis.reloadForBuild = reloadForBuild;', ctx);
  ctx.reloadForBuild((x) => '/d37/' + x, ['d37_web.js', 'd37_web_bg.wasm'], 'wasm 4e7131d256, glue be94ece627');   // never resolves (the page reloads)
  await new Promise((r) => setTimeout(r, 50));
  ok(unreg.length === 2, 'mismatch: every service worker of the site unregistered', unreg);
  ok(!cacheNames.has('d37-shell-v9') && !cacheNames.has('d37-rt-v9') && !cacheNames.has('dan4ik37-shell-v2'), 'mismatch: the d37 caches (old sw v9) deleted', [...cacheNames]);
  ok(cacheNames.has('other-app') && cacheNames.has('d37-rust-0.2.1'), 'caches that are not the service worker ones stay', [...cacheNames]);
  ok(fetched.length === 2 && fetched.every(([, c]) => c === 'reload'), 'the engine files refetched past the cache', fetched);
  ok(reloads === 1, 'one reload', reloads);
  let err = '';
  try { await ctx.reloadForBuild((x) => '/d37/' + x, ['d37_web.js'], 'again'); } catch (e) { err = String(e && e.message || e); }
  ok(/build mismatch/.test(err) && reloads === 1, 'a second mismatch after the reload is an error, never a loop', [err, reloads]);
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  ok(/const GAME_HOST = '';/.test(sw), "sw.js keeps GAME_HOST = ''");
  console.log(`build-reload-test: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
