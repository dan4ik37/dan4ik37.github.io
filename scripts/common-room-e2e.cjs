// «Играть с людьми» у каждой открытой игры: двое, не зная друг о друге, нажимают одну кнопку и оказываются в ОДНОЙ комнате; третьему места
// нет — он в соседней; хозяин с прежней сборкой дверь не запирает. Настоящий движок сайта, стенд t175-e2e (наружу ничего).
//   node scripts/common-room-e2e.cjs [игра …]     SHOTS=<папка> — картинки. RELAY=1 — двое чужих через настоящий посредник сайта, печатает дорогу (мс)
process.env.D37_BLOCK = [process.env.D37_BLOCK, '*supabase.co*', '*discord*', '*googlesyndication*', '*yandex*'].filter(Boolean).join(','); process.env.D37_GFX = process.env.D37_GFX || 'auto';
const fs = require('fs'), path = require('path'), { rtHub, startSite, chrome, READY, LOADED, ST, UIDS, FRIENDS, sleep } = require('./t175-e2e.cjs');
const ALL = ['worms', 'pzh', 'kolesoboy', 'klet2', 'hole2'], PAGES = { klet2: 'e-klet' }, SHOTS = process.env.SHOTS || '';
let fails = 0; const ok = (c, m, x) => { console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 400))); if (!c) fails++; };
const CODE = `String(((D37Join.state.cur || {}).session) || (D37Join.state.target || {}).code || '')`, N = `(() => { const s = ${ST}; return s.online && s.last && s.last.people || 0; })()`;
(async () => {
  const ICE = process.env.RELAY ? (await (await fetch('https://www.dan4ik37.com/api/turn')).json()).iceServers : null;
  const rt = rtHub(), hub = rt.handle; let old = '';   // old — код комнаты, чей хозяин «со старой сборкой»
  rt.handle = (req, res, url) => {
    if (!old || !/\/(send|track)$/.test(url.pathname)) return hub(req, res, url);
    let b = ''; req.on('data', d => { b += d; }); req.on('end', () => { try { const m = JSON.parse(b); if (m.payload && m.payload.t === 'here' && m.payload.d && m.payload.d.code === old) m.payload.d.v = '0123456789'; if (m.meta && m.meta.code === old) m.meta.v = '0123456789'; b = JSON.stringify(m); } catch (e) {}
      const { Readable } = require('stream'), r2 = Readable.from([Buffer.from(b)]); r2.method = req.method; r2.url = req.url; r2.headers = req.headers; hub(r2, res, url); });
  };
  const site = await startSite(rt), pages = [];
  const open = async u => { const p = await chrome({ adult: true, theme: 'dark', uid: u, block: !process.env.RELAY }); p.u = u; pages.push(p); return p; };
  // человек открывает страницу игры и жмёт большую кнопку
  const press = async (p, g) => {
    await p.send('Page.navigate', { url: 'about:blank' }); await p.send('Page.navigate', { url: site.base + '/hub/mode/' + (PAGES[g] || 'e-' + g) });
    if (!await p.until(READY, 120000)) return false;
    if (ICE) await p.ev(`(window.__d37P2PIce=relay=>({iceServers:${JSON.stringify(ICE)},iceTransportPolicy:relay?'relay':'all',relay,ok:true}),window.__t175Turn=true,(()=>{const R=RTCPeerConnection;window.__pcs=[];window.RTCPeerConnection=class extends R{constructor(...a){super(...a);__pcs.push(this)}}})(),1)`); else await p.ev(FRIENDS(p.u)); await p.ev(`(currentUser={id:'${p.u}'},window.__d37P2PUid=()=>'${p.u}',1)`);
    if (!await p.until(`(() => { const b = document.querySelector('.ent-mp'); return b && !b.disabled && !/Ищем/.test(b.textContent); })()`, 20000)) return false;
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); const r = await p.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, g + '-' + pages.indexOf(p) + '.png'), Buffer.from(r.data, 'base64')); }
    await p.ev(`(document.querySelector('.ent-mp').click(),1)`);
    return await p.until(LOADED, 400000) && await p.until(N + ' > 0', 90000);
  };
  const why = p => p.ev(`({ code: ${CODE}, n: ${N}, diag: (D37JoinP2P.diag() || {}).cause, path: location.pathname })`).catch(e => e.message);
  try {
    const A = await open(UIDS[0]), B = await open(UIDS[1]); let C = null;
    for (const g of process.argv.length > 2 ? process.argv.slice(2) : ALL) {
      console.log(g); old = '';
      ok(await press(A, g), 'первый вошёл без вопросов', await why(A)); const a = await A.ev(CODE);
      ok(a === await A.ev(`D37Join.commonCode('${g}')`), 'комната — общая', a);
      ok(await press(B, g), 'второй вошёл', await why(B));
      ok(await A.until(N + ' === 2', 60000) && await B.until(N + ' === 2', 20000) && await B.ev(CODE) === a, 'оба в одной комнате', [await why(A), await why(B)]);
      if (ICE) for (const p of [A, B]) console.log('    дорога', await p.ev(`(async()=>{const o=[];for(const x of __pcs){if(x.connectionState!=='connected')continue;(await x.getStats()).forEach(s=>{if(s.type==='candidate-pair'&&s.nominated)o.push(Math.round(s.currentRoundTripTime*1000))})}return {ms:o,pcs:__pcs.length,mode:D37JoinP2P.state().conns}})()`));
      if (g === 'worms' && !ICE) {   // мест нет: третий идёт дальше сам
        await A.ev('(D37Join.setMax(2),1)'); await sleep(9000); C = C || await open(UIDS[2]);
        ok(await press(C, g) && await C.ev(CODE) !== a, 'третьему места нет: он в соседней комнате', await why(C));
        await C.send('Page.navigate', { url: 'about:blank' }); await A.ev('(D37Join.setMax(16),1)');
      }
      if (g === 'worms' && !ICE) {   // хозяин общей комнаты остался на прежней сборке
        old = a; await A.ev(`(D37JoinP2P.meta({ name: 'Старая сборка' }),1)`); await sleep(9000); await B.send('Page.navigate', { url: 'about:blank' });
        // из общего списка такая комната видна как обычная, поэтому второй идёт в неё — и дальше
        ok(await press(B, g) && await B.ev(CODE) !== a && await B.ev(N) === 1, 'хозяин с прежней сборкой: второй не стоит у двери, а открыл соседнюю', await why(B)); old = '';
      }
    }
  } catch (e) { ok(false, 'проверка дошла до конца: ' + e.message); }
  for (const p of pages) { if (p.errs.length) console.log('ошибки страницы', p.errs.slice(-3)); await p.close(); }
  site.stop(); console.log(fails ? 'НЕ ПРОШЛО: ' + fails : 'всё прошло'); process.exit(fails ? 1 : 0);
})();
