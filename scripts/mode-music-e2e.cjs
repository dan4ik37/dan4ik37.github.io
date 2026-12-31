// mode-music-e2e.cjs — музыка двора в настоящем Chrome без движка (31.12.2026): js/features/mode-music.js со списком d37-config/newyear/music.json.
// Слово движка говорим сами. Проверяем: вещь не начинается заново, танец в такт, смена плавная и без повтора, под салют тише, полночь своя.
// Запуск из корня сайта: node scripts/mode-music-e2e.cjs
const { startSite, rtHub, chrome, sleep } = require('./t175-e2e.cjs');
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x === undefined ? '' : ' ' + JSON.stringify(x))); };
(async () => {
  const site = await startSite(rtHub()); let p;
  try {
    p = await chrome({ adult: true, theme: 'dark' });
    await p.send('Page.navigate', { url: site.base + '/d37-config/newyear/music.json' }); await p.until(`/music\.json$/.test(location.pathname)&&document.readyState==='complete'`,30000);
    const src = require('fs').readFileSync(require('path').join(__dirname, '../js/features/mode-music.js'), 'utf8');
    const L = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../d37-config/newyear/music.json'), 'utf8')).moods, is = (mood, f) => L[mood].pieces.some(x => x.file === f);
    await p.ev(`(()=>{ Math.random=()=>0; (0,eval)(${JSON.stringify(src)}); window.off=false; window.m=D37ModeMusic.make({list:'/d37-config/newyear/music.json',off:()=>window.off}); window.T0=performance.now(); window.shift=0;
      // движок: слово каждые пять секунд; t — время комнаты
      window.word=(name,t)=>{ clearInterval(window.iv); const s=performance.now(); const f=()=>m.set(name,{at:0,t:t+(performance.now()-s)/1000+window.shift,from:5,round:180,own:name!=='ny_carol'}); f(); window.iv=setInterval(f,5000); }; return 1; })()`);
    const st = () => p.ev('(({file,at,rate,decks,duck,ctx,mood})=>({file,at,rate,decks,duck,ctx,mood}))(m.state)'), until = async (f, ms) => { for (const t = Date.now(); Date.now() - t < ms;) { const s = await st(); if (f(s)) return s; await sleep(200); } return null; };
    await p.ev(`(word('ny_carol',0),1)`);
    // до нажатия браузер звука не даёт: первое нажатие — и музыка пошла
    await sleep(1500); for (const type of ['mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: 200, y: 200, button: 'left', clickCount: 1 });
    let a = await until(s => s.at > 1, 15000); ok(a && a.file === L.ny_carol.pieces[0].file && a.ctx === 'running', 'двор: играет первая вещь', a);
    const w = Date.now(); let last = a.at, back = 0; for (let i = 0; i < 28; i++) { await sleep(500); const s = await st(); if (s.at < last) back++; last = s.at; }
    ok(!back && Math.abs(last - a.at - (Date.now() - w) / 1000) < 0.6, 'двенадцать секунд и дальше: вещь идёт ровно и не начинается заново', last);
    await p.ev(`(word('ny_round',5),1)`); a = await until(s => is('ny_round', s.file) && s.at > 0.5, 12000);
    ok(a && a.decks === 2, 'хоровод: новая вещь выходит, пока старая затихает', a); await sleep(4500);
    await p.ev(`(clearInterval(iv),window.s0=performance.now(),window.r=()=>5+(performance.now()-s0)/1000,m.set('ny_round',{t:r(),from:5,round:180}),1)`); await sleep(6000);
    const off = async () => p.ev(`(()=>{const s=m.state,L=${JSON.stringify(Object.fromEntries(L.ny_round.pieces.map(x => [x.file, x.first])))}[s.file],b=60/132,x=((s.at-s.late-L-(r()-60*12/132))/b)%1;return {file:s.file,off:Math.min(Math.abs(x),1-Math.abs(x))*b*1000,rate:s.rate}})()`);
    a = await off(); ok(a.off < 60, 'хоровод в такт, мс', a);
    // комната отстала на полсекунды: догоняем темпом, без прыжка
    await p.ev(`(s0+=400,m.set('ny_round',{t:r(),from:5,round:180}),1)`); await sleep(700); a = await off(); const slow = a.rate; await sleep(20000); a = await off(); ok(slow < 1 && a.off < 60, 'комната отстала на 0,4 с: догнали темпом, мс', [slow, a]);
    await p.ev('(m.quiet(),1)'); await sleep(700); a = await st(); ok(a.duck < 0.5, 'салют: музыка тише', a.duck); await sleep(5500); a = await st(); ok(a.duck > 0.9, 'и возвращается', a.duck);
    // следующий танец двора — другая вещь
    const one = (await st()).file, was = (await st()).at; await p.ev(`(clearInterval(iv),m.set('ny_round',{t:r(),from:r()-3,round:180}),1)`); await sleep(3000); a = await st();
    ok(a.file === one && a.at > was + 2 && a.at < was + 5, 'двор начал свой танец: песня не рвётся и не начинается заново', [one, was, a.file, a.at]);
    // часы комнаты прыгнули на полчаса (вышли в сеть): вещь идёт дальше
    const w1 = (await st()).at; await p.ev(`(s0-=1800000,m.set('ny_round',{t:r(),own:true}),1)`); await sleep(3000); a = await st(); ok(a.file === one && a.at > w1 + 2 && a.at < w1 + 5, 'часы комнаты прыгнули: вещь идёт дальше', [w1, a.at]);
    // танец кончился: вещь доигрывает, и только потом музыка двора
    await p.ev(`(m.set('ny_carol',{t:r(),own:false}),1)`); await sleep(4000); a = await st(); ok(a.file === one && a.at > w1 + 5, 'танец кончился: вещь доигрывает', a);
    await p.ev(`(m.set('ny_hockey',{t:r(),own:true}),1)`); await sleep(5000); const h = await st(); ok(is('ny_hockey', h.file), 'сам начал хоккей: сразу своя вещь', h.file);
    await p.ev(`(m.set('ny_round',{t:r(),own:false}),1)`); await sleep(3000); a = await st(); ok(a.file === h.file && a.at > h.at, 'чужой хоровод вещь не обрывает', a);
    // откуда играет и громкость
    await p.ev(`(m.heard(0.8,0.2,900),D37ModeMusic.setVolume(100),m.check(),1)`); await sleep(900); const v1 = await p.ev('m.state.vol'); await p.ev(`(D37ModeMusic.setVolume(50),m.check(),1)`); await sleep(900); const v2 = await p.ev('m.state.vol'); ok(v2 > 0 && Math.abs(v1 / v2 - 4) < 0.3, 'ползунок громкости', [v1, v2]);
    await p.ev(`(window.off=true,m.check(),1)`); await sleep(400); const q = await st(); await sleep(1200); a = await st(); ok(Math.abs(a.at - q.at) < 0.1, 'выключили: молчит', [q.at, a.at]);
    await p.ev(`(window.off=false,m.check(),1)`); await sleep(1500); a = await st(); ok(a.at > q.at + 0.5, 'включили: идёт дальше', a.at); await p.ev(`(m.set('ny_carol',{t:300,own:true}),1)`); await sleep(500);
    for (const [mood, what] of [['ny_hockey', 'хоккей'], ['ny_race', 'гонка']]) { await p.ev(`(m.set('${mood}',{t:310,own:true}),1)`); a = await until(s => is(mood, s.file) && s.at > 0.5, 12000); ok(!!a, what + ': своя вещь', a && a.file); }
    await p.ev(`(m.set('ny_midnight',{at:0.2}),1)`); a = await until(s => is('ny_midnight', s.file) && s.at > 0.5, 12000); ok(!!a, 'полночь: бой часов', a);
    await p.ev(`(m.set('ny_round',{t:400,from:5,round:180}),1)`); await sleep(1500); a = await st(); ok(is('ny_midnight', a.file), 'пока идёт полночь, танец ждёт', a.file);
    a = await until(s => s.file && !is('ny_midnight', s.file) && s.at > 0.5, 400000); ok(!!a, 'после неё музыка возвращается', a);
    await p.ev('(m.close(),1)');
    // конец вещи: следующая, потом ещё одна, и ни разу та же (вещи укорочены до шести секунд)
    await p.ev(`(()=>{const f=fetch;window.fetch=(u,o)=>/music\\.json$/.test(String(u))?f(u,o).then(r=>r.json()).then(l=>{for(const m of Object.values(l.moods))for(const x of m.pieces){x.len=6;x.first=0;}return new Response(JSON.stringify(l))}):f(u,o);window.m=D37ModeMusic.make({list:'/d37-config/newyear/music.json',off:()=>false});m.set('ny_carol',{t:0,from:5,round:180});return 1})()`);
    const row = []; for (const t = Date.now(); Date.now() - t < 24000;) { const f = (await st()).file; if (f && f !== row[row.length - 1]) row.push(f); await sleep(300); }
    ok(row.length >= 3 && row.every((f, i) => f !== row[i - 1]), 'вещи сменяют друг друга без повтора', row);
    await p.ev(`(m.set('ny_round',{t:900,own:false}),1)`); a = await until(s => is('ny_round', s.file), 9000); ok(!!a, 'вещь двора кончилась: дальше хороводная', a && a.file);
    await p.ev('(m.close(),1)');
  } catch (e) { bad++; console.log('  ✗ ' + (e && e.stack || e)); }
  try { p && p.close && p.close(); } catch (e) {} site.stop();
  console.log(bad ? `ОШИБОК: ${bad}` : 'ВСЁ ХОРОШО'); process.exit(bad ? 1 : 0);
})();
