// 🔎 Каталог /hub (js/features/hub-find.js, hub2.js): «Друзья» на виду, поиск, категории, «Заходи сейчас», «Игры игроков», кнопки карточек.
// Настоящий Chrome, ПК и телефон, движок не грузится; игры игроков и серверы подставные, наружу ничего.   node scripts/hub-find-e2e.cjs   (SHOTS=<папка> — картинки)
process.env.D37_BLOCK = [process.env.D37_BLOCK, '*supabase.co*', '*discord*', '*googlesyndication*', '*yandex*'].filter(Boolean).join(',');
const fs = require('fs'), path = require('path'), { rtHub, startSite, chrome, READY } = require('./t175-e2e.cjs');
const SHOTS = process.env.SHOTS || '';
let fails = 0, n = 0; const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 400))); if (!c) fails++; };
const FAKE = `(() => { const g = (id, title, icon, kind, plays, by) => ({ id, title, icon, kind, plays, likes: 1, by, at: plays, age: 0, href: '/play/studio/play/' + id });
  localStorage.setItem('d37_played', JSON.stringify({ durak: { t: Date.now(), m: 25 } })); D37HubCat.load = async () => [g('p1', '<b>Лава</b>', '🌋', 'place', 4, 'Тимур'), g('p2', 'Мыши', '🐭', 'arena', 2, 'Алина')];
  const r = (game, code, players, max, name, map) => ({ game, id: '', code, vis: 'open', players, max, name, map: map || '', ages: 'all', full: players >= max });
  D37Join.avail = () => true; D37Join.list = async () => [r('klet2', 'QWERTY', 3, 16, 'Капля'), r('umode', 'ABCDEF', 2, 16, 'Бой', 'p2'), r('hole2', 'GHJKMN', 12, 12, 'Полная')];
  D37Hub.render(''); return true; })()`;
const BTN = `(id => document.querySelector('.hv-item .hv-card[data-game="' + id + '"]').parentElement.querySelector('.hv-play'))`;
async function run(site, name, phone, theme){
  const p = await chrome({ phone, theme }), say = (c, m, x) => ok(c, name + ': ' + m, x);
  const shot = async s => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name + '-' + s + '.png'), Buffer.from((await p.send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
  const fits = () => p.ev(`document.documentElement.scrollWidth <= innerWidth + 1 && document.querySelector('.hv-sels').getBoundingClientRect().right <= innerWidth`);
  try {
    if (!phone) await p.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await p.send('Page.navigate', { url: site.base + '/hub' }); await p.until(READY, 60000);
    await p.ev(`(localStorage.setItem('d37_hub_v2', '1'), D37Hub.render(''), 1)`);   // общий стенд закрепляет старое меню плитками
    say(await p.until(`!!document.querySelector('.hv-find')`), 'каталог нарисован'); await p.ev(FAKE);
    say(await p.until(`document.querySelectorAll('.hv-room').length === 2 && /Клеточки/.test(document.querySelector('.hv-live').innerText)`), '«Заходи сейчас»: только серверы, где есть место');
    say(await p.until(`document.querySelectorAll('[data-row="people"] .hv-item').length === 2 && !document.querySelector('[data-row="people"] b b')`), 'ряд «Игры игроков», чужое название — текстом');
    say(await p.ev(`(() => { const ids = [...document.querySelectorAll('.hv-feed .hv-strip:not(.hv-strip-cont) .hv-card')].map(x => x.dataset.game); return !document.querySelector('.hv-big') && /Лава|Мыши/.test(document.querySelector('.hv-spot').innerText) && ['together', 'five', 'worlds', 'think', 'any', 'author'].every(r => document.querySelector('[data-row="' + r + '"]')); })()`), 'полки под настроение; на витрине — проект игрока, а не наш режим');
    say(await p.ev(`/Дурак[^]*25 мин[^]*сегодня/.test(document.querySelector('[data-row="continue"]').innerText)`), '«Недавние»: во что играл и сколько');
    say(await p.ev(`['/hub/play/klet2/QWERTY|e-klet', '/hub/play/klet2|', '/hub/mode/chess|', '/play/chess|chess', '/play/studio/play/ab12|ugc-ab12', '/play/studio|', '/en/play/2048|2048', '/hub/creative|e-creative'].every(x => D37HubFind.gameAt(x.split('|')[0]) === x.split('|')[1])`), 'играл — это сама игра, а не её страница');
    await p.ev(`(D37HubFind.t = document.querySelector('.hv-sel'), D37HubFind.t.value = '5', D37HubFind.t.dispatchEvent(new Event('change')), 1)`);
    say(await p.ev(`location.search === '?t=5' && document.querySelectorAll('.hv-grid .hv-item').length > 20 && !document.querySelector('.hv-grid [data-game="kubomir"]')`), 'отбор «5 минут»');
    await p.ev(`(document.querySelector('.hv-dice').click(), 1)`); say(await p.ev(`(() => { const s = document.querySelector('.hv-spot'); return /Попробуй это/.test(s.innerText) && !!s.querySelector('.hv-play').href; })()`), '«Удиви меня» показывает игру из отобранных');
    await p.ev(`(document.querySelector('.hv-clear').click(), document.querySelector('.hv-sel:nth-child(2)').value = 'two', document.querySelector('.hv-sel:nth-child(2)').dispatchEvent(new Event('change')), 1)`);
    say(await p.until(`${BTN}('e-klet').textContent === 'Войти 3/16' && ${BTN}('e-klet').getAttribute('href') === '/hub/play/klet2/QWERTY' && ${BTN}('ugc-p2').textContent === 'Войти 2/16'`), '«Вдвоём»: у карточки с сервером — «Войти 3/16», и у арены игрока');
    say(await p.ev(`document.querySelector('.hv-ppl').getAttribute('href') === '/hub/people' && ${BTN}('chess').getAttribute('href') === '/play/chess' && ${BTN}('chess').nextSibling.getAttribute('href') === '/hub/mode/chess'`), '«Друзья» в шапке; «Играть» и «Об игре» у карточки');
    say(await fits(), 'страница не шире экрана'); await shot('меню');
    await p.ev(`(() => { document.querySelector('.hv-clear').click(); const i = document.querySelector('.hv-q input'); i.value = 'тимур'; i.dispatchEvent(new Event('input')); return 1; })()`);
    say(await p.until(`document.querySelectorAll('.hv-grid .hv-item').length === 1 && document.querySelector('.hv-feed').hidden`), 'поиск по автору');
    await p.ev(`(document.querySelector('.hv-clear').click(), document.querySelector('.hv-cat[data-cat="worlds"]').click(), 1)`);
    say(await p.ev(`location.search.includes('c=worlds') && ['ugc-p1', 'kubomir'].every(i => document.querySelector('.hv-grid [data-game="' + i + '"]')) && !document.querySelector('.hv-grid [data-game="chess"]')`) && await fits(), 'категория: миры игроков и сайта вместе'); await shot('категория');
    await p.ev(`(document.querySelector('.hv-grid [data-game="kubomir"]').parentElement.querySelector('.hv-more').click(), 1)`); say(await p.until(`location.pathname === '/hub/mode/kubomir'`), '«Об игре» открывает страницу игры');
    await p.ev(`(history.back(), 1)`); say(await p.until(`location.search === '?c=worlds' && document.querySelector('.hv-cat[data-cat="worlds"]')?.getAttribute('aria-pressed') === 'true'`), '«Назад» возвращает ту же категорию');
    say(!p.errs.length, 'без ошибок страницы', p.errs.slice(0, 3));
  } finally { await p.close(); }
}
(async () => {
  const site = await startSite(rtHub());
  try { await Promise.all([run(site, 'ПК', false, 'dark'), run(site, 'телефон', true, 'light')]); } catch (e) { ok(false, 'прогон дошёл до конца', String(e && e.stack || e)); } finally { site.stop(); }
  console.log(`hub-find-e2e: ${n - fails} из ${n}`); process.exit(fails ? 1 : 0);
})();
