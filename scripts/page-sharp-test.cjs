// page-sharp-test.cjs — 24.12 (R-LATE-1224-02): кого hub.js освобождает от «Низкой» и вдвое уменьшенной картинки, которые движок записал
// сам, и кого не трогает; срок ожидания, который не выбрасывает уже пришедший ответ; общий мир спрятан, пока он роняет игру.
// node, без браузера, секунда. Запуск из корня сайта: node scripts/page-sharp-test.cjs
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const hub = read('js/features/hub.js');
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
const cut = (re, f) => { const m = re.exec(f ? read(f) : hub); if (!m) { console.log('  ✗ в ' + (f || 'hub.js') + ' нет ' + re); process.exit(2); } return m[0]; };
const free = new Function(cut(/  function freePicture\(store, phone\)\{[\s\S]*?\n  }\n/) + 'return freePicture;')();
const HUB_ASK = { step: 20 };
const within = new Function('HUB_ASK', cut(/  const within = [\s\S]*?\n  }\);\n/) + 'return within;')(HUB_ASK);
const K = 'd37.settings', HEAD = 'settings_version = 1\n', LOW = 'gfx.preset = low\ngfx.base = low\ngfx.cover = 70\ngfx.distance = 80\ngfx.bloom = off\ngfx.look = off\n', DYN = 'gfx.dynamic_res = on\n';
const go = (o, phone) => { const st = { o: { ...o }, getItem: k => (k in st.o ? st.o[k] : null), setItem: (k, v) => { st.o[k] = String(v); } }; const r = free(st, !!phone); return { r, o: st.o, st }; };
const byGame = { [K + '.measured']: '{"fps":4,"picked":"low"}', [K + '.dynres1']: '1' };
{ const x = go({ ...byGame, [K]: HEAD + LOW + DYN + 'ctl.fov = 80\n' });
  ok(x.r === true && x.o[K] === HEAD + 'ctl.fov = 80\n', 'застрявший (как на живой планете 24.12): «Низкая» и уменьшение сняты, остальные настройки целы');
  x.st.o[K] = HEAD + LOW + DYN; ok(free(x.st, false) === false && x.st.o[K] === HEAD + LOW + DYN, 'только один раз: что игрок включит потом — его'); }
ok(go({ [K]: HEAD + LOW, [K + '.measured']: '{"fps":90,"picked":"auto"}', [K + '.dynres1']: '1' }).o[K] === HEAD + LOW, '«Низкая», которую выбрал игрок, остаётся');
ok(go({ ...byGame, [K]: HEAD + 'gfx.preset = high\ngfx.base = high\n' }).o[K] === HEAD + 'gfx.preset = high\ngfx.base = high\n', 'игра брала «Низкую», игрок потом выбрал «Высокую» — остаётся');
ok(go({ ...byGame, [K]: HEAD + DYN }, true).o[K] === HEAD + DYN, 'на телефоне уменьшение остаётся');
{ const x = go({}); ok(x.r === false && !(K in x.o) && x.o[K + '.dynres1'] === '1' && JSON.parse(x.o[K + '.measured']).picked === 'auto', 'новый игрок на ПК: старая сборка (/d37/) уже не уменьшит и не запишет «Низкую»'); }
ok(!(K + '.dynres1' in go({}, true).o), 'новый игрок на телефоне: уменьшение включит сама сборка, когда мир встанет');
{ // то же правило, что в новой сборке движка (freeOnce), если она уже лежит на сайте
  const at = fs.readdirSync(path.join(__dirname, '..', 'd37-builds')).map(d => 'd37-builds/' + d + '/engine-host.js').filter(f => { try { return read(f).includes('export function freeOnce'); } catch (e) { return false; } });
  for (const f of at) {
    const h = read(f), a = h.indexOf('// ── page-sharp begin'), b = h.indexOf('// ── page-sharp end');
    const freeOnce = new Function(h.slice(a, b).replace(/^export /gm, '') + '\nreturn freeOnce;')();
    let same = true;
    for (const text of ['', HEAD + LOW, HEAD + LOW + DYN, HEAD + DYN, HEAD + 'gfx.preset = custom\ngfx.base = low\n' + DYN]) for (const m of [null, '{"fps":4,"picked":"low"}', '{"picked":"auto"}', 'x{']) for (const d of [null, '1']) for (const ph of [false, true]) {
      const o = { ...(text && { [K]: text }), ...(m && { [K + '.measured']: m }), ...(d && { [K + '.dynres1']: d }) }, x = go(o, ph), y = { o: { ...o }, getItem: k => (k in y.o ? y.o[k] : null), setItem: (k, v) => { y.o[k] = String(v); } };
      freeOnce(y, K, ph); if (JSON.stringify(Object.entries(x.o).sort()) !== JSON.stringify(Object.entries(y.o).sort())) same = false;
    }
    ok(same, f + ': то же решение во всех 80 случаях');
  }
  if (!at.length) console.log('  · сборки с freeOnce на сайте ещё нет — сравнивать не с чем');
}
{ // R-LATE-1224-15 «пол невидимый»: режим со своей землёй держит мир в потоке страницы, пока провод его сборки (WIRE_VERSION) её не передаёт
  const own = Object.keys(new Function(cut(/  const OWN_GROUND = \{[^}]*\};/) + 'return OWN_GROUND;')());
  const line = cut(/ world: ROOMS\[opt\][^\n]*?undefined,/).replace(/^ world: /, '').replace(/,$/, '');
  const pick = new Function('ROOMS', 'OWN_GROUND', 'opt', 'shared', 'NET_URL', 'navigator', 'return ' + line);
  const at = opt => pick({ klet2: 1 }, Object.fromEntries(own.map(k => [k, 1])), opt, false, '', { hardwareConcurrency: 12 });
  ok(own.includes('pzh') && at('pzh') === 'main', '«Пж Зарегай 2»: мир в потоке страницы, земля двора на месте');
  ok(at('tribe') === undefined && at('klet2') === 'main', 'своя планета и комнаты — как раньше');
}
const block = ms => { const t = Date.now(); while (Date.now() - t < ms); };
(async () => {
  // ответ пришёл, пока страница стояла: он прочитан, хотя срок (100 мс) за это время прошёл
  const late = within(new Promise(r => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); r('ответ'); }; setTimeout(() => { port2.postMessage(1); block(400); }, 5); }), 100);
  ok(await late === 'ответ', 'страница стояла 400 мс при сроке 100 мс: пришедший ответ не выброшен');
  ok(await within(new Promise(() => {}), 60) === null, 'ответа нет — срок кончается');
  ok(await within(Promise.reject(new Error('x')), 60) === null, 'сбой — null, а не падение');
  ok(!/Promise\.race\(\[(?:q|navigator\.gpu)/.test(hub), 'в hub.js больше нет голых сроков у настроек и видеокарты');
  { // экран загрузки: срок идёт только по секундам, в которые игра рисовала кадры
    const src = cut(/  function screenLimit\(gen, left\)\{[\s\S]*?\n  }\n/), beats = [];
    const ui = { load: { hidden: false } }, st = { gen: 1, h: { state: { frames: 0 } } };
    new Function('ui', 'st', 'setInterval', 'clearInterval', src + 'screenLimit(1, 60);')(ui, st, f => (beats.push(f), 1), () => { beats.length = 0; });
    const sec = (n, draws) => { for (let i = 0; i < n && beats.length; i++) { if (draws) st.h.state.frames += 60; beats[0](); } };
    sec(1, true); sec(600, false); const kept = !ui.load.hidden; sec(58, true); const kept2 = !ui.load.hidden; sec(1, true);
    ok(kept && kept2 && ui.load.hidden, 'окно закрыто 10 минут (кадров нет): экран загрузки ждёт; 60 с кадров — уходит');
  }
  ok(/' · вылет: ' \+ st\.crash/.test(hub), 'причина вылета остаётся в строке отладки');
  const rooms = /const ROOMS_ON = (\{[^}]*\});/.exec(read('js/core/config.js')), now = rooms && new Function('return ' + rooms[1])();
  ok(!!now && typeof now.world === 'boolean' && typeof now.kolesoboy === 'boolean', 'выключатель «играть с людьми» — на каждую игру (сейчас ' + JSON.stringify(now) + ')');
  ok(/const P2P_WORLD = roomsOn\('world'\);/.test(hub) && /if \(sharedWorld\(\)\) \{/.test(read('js/features/modepage.js')), 'кнопка общего мира видна только при ROOMS_ON.world');
  { // без строки — включено; выключенная игра исчезает из таблицы комнат, значит нет ни кнопок, ни приглашений, ни входа
    const left = on => { const g = cut(/  try \{ for \(const g of Object\.keys\(GAMES\)\).*\n/, 'js/features/join.js'), p = cut(/  try \{ for \(const g of Object\.keys\(GAMES\)\).*\n/, 'js/features/join-p2p.js');
      return [g, p].map(src => { const GAMES = { klet2: 1, kolesoboy: 1 }; new Function('GAMES', 'ROOMS_ON', src)(GAMES, on); return Object.keys(GAMES).join(); }).join('|'); };
    ok(left({ kolesoboy: false }) === 'klet2|klet2' && left({ kolesoboy: true }) === 'klet2,kolesoboy|klet2,kolesoboy' && left({}) === 'klet2,kolesoboy|klet2,kolesoboy' && /D37Join\.GAMES\[m\.join\]/.test(read('js/features/modepage.js')), 'выключенная игра уходит из таблиц комнат');
  }
  { // control 24.12: блок «Серверы» с полем для кода стоял на странице игры, комнаты которой выключены; вылет обещал «мир сохранён» матчу
    const mp = read('js/features/modepage.js'), box = mp.indexOf("'md-card md-rooms'"), cond = mp.lastIndexOf('if (m.join', box);
    ok(/^if \(m\.join && window\.D37Join\?\.lobby && D37Join\.GAMES\[m\.join\]\) \{/.test(mp.slice(cond, box)), 'блок «Серверы» — только у игры с включёнными комнатами');
    ok(/round: Object\.hasOwn\(SOLO, opt\), saves: SAVES\(mode, opt\),/.test(hub), 'движку сказано, сохраняется ли этот мир (слова после вылета)');
  }
  { // control 24.12: закреплённой сборки нет на сервере — раньше молча открывалась игра недельной давности поверх нового мира
    const m = /    let game = await resolveGame\(gameId\(mode, opt\)\);[^\n]*\n([\s\S]*?)    const entryScene/.exec(hub);
    const run = async notes => { const seen = [], st = { gen: 1, active: true, starting: true }; let asked = 1;
      const r = await new Function('ui', 'isolated', 'variantId', 'sub', 'game', 'gen', 'st', 'mode', 'opt', 'HUB_ASK', 'gameId', 'resolveGame', 'showError', 'return (async () => {' + (m ? m[1] : '') + ' return "started"; })()')(
        {}, false, '', '', { note: notes[0] }, 1, st, 'play', '', { pause: [1, 2] }, () => 'valley', async () => { asked++; return { note: notes[1] }; }, c => seen.push(c));
      return [r || 'stopped', asked, seen.join(), st.starting].join('|'); };
    ok(await run(['', '']) === 'started|1||true', 'сборка на месте: игра запускается сразу, лишнего вопроса нет');
    ok(await run(['pin нет', '']) === 'started|2||true', 'сборка нашлась со второго раза: игра запускается');
    ok(await run(['pin нет', 'pin нет']) === 'stopped|2|gone|false', 'сборки нет: «Игра обновляется», старая игра не запущена, мир не тронут');
    ok(/code === 'gone' \? 'Игра обновляется'/.test(hub) && /code !== 'nogpu' && code !== 'gone' && !st\.gl/.test(hub), 'экран «Игра обновляется» есть, «Простой режим» на нём не предлагается');
  }
  console.log(`page-sharp-test: ${n - bad}/${n} ок`);
  process.exit(bad ? 1 : 0);
})();
