// ═══════════════════════════════════════
//  «СТУДИЯ 3D» (#/games/studio3d) — свой 3D-мир как в Roblox Studio: детали и готовые предметы, стрелки «двигать /
//  размер / вращать» с привязкой к сетке, материалы и цвета, ландшафт кистью, освещение и время суток, скрипты
//  в объектах (JavaScript с именами Roblox, в песочнице), «▶ Играть» — проверить мир своим персонажем, «■ Стоп» — назад
// ═══════════════════════════════════════
// Движок: js/engine/* (scene — объекты, gizmo — стрелки, terrain — ландшафт, script — скрипты, player/camera/… — игра).
// Миры хранятся в браузере (d37_s3_index + d37_s3_<id>), можно выгрузить/загрузить файлом. Окно — поверх всего сайта.
// Свои модели (🧩: .glb/.gltf/.obj, model.js) — «компилируются» при загрузке и лежат только в этом браузере (видно только
// автору); в файл мира они вкладываются целиком.
// «📤 Выложить» (ugc.sql: ugc_games kind 'place' + ugc_models + хранилище ugc3d): мир — по ссылке /g/<id> или в каталог после
// проверки; свои модели уходят на проверку (до одобрения у других — пустая коробка). #/games/studio3d/play/<id> — режим игрока
// (без редактора). Модераторам — «🛡»: модели на проверке (посмотреть, одобрить, заблокировать).
// Управление в редакторе: ПКМ + мышь — осмотреться, WASD/QE — лететь (Shift — быстрее), колесо — вперёд/назад, F — к
// выбранному, Ctrl+Z/Y — отменить/вернуть, Ctrl+D — копия, Delete — удалить, 1–4 — выбор/двигать/размер/вращать.
// Несколько объектов: Ctrl/Shift + клик (стрелки двигают и крутят всё вместе), Ctrl+A — все; Ctrl+C/X/V — копировать/вырезать/
// вставить (и в другой мир), Ctrl+G — сгруппировать в модель, Ctrl+U — разгруппировать. Клик по детали модели выбирает всю
// модель (Alt + клик — саму деталь). 🔒 «Заблокирован» — не выбирается кликом в мире. Поиск по имени — над Проводником.
// По сети (js/engine/net.js + net-transport.js, до 8 игроков): «👥 Играть с друзьями» в выложенном мире — комната
// #/games/studio3d/play/<мир>/<код>; «👥 Тест вдвоём» в редакторе — #/games/studio3d/join/<код> (мир есть только у хозяина:
// объекты приходят по сети, ландшафт/свет/скрипты — «большими данными» world). Хозяин (кто раньше в комнате) считает мир и
// скрипты, гости рисуют копию и ведут своего персонажа; ушёл хозяин — следующий продолжает с копии (скрипты — заново).
// Расширения (D37E.studioExt, крючки extAny/extReduce, STUDIO_API.core): studio3d-ui (раскладка, подсказки, шпаргалка), -touch
// (телефон), -pad (геймпад), -tools (виды, закладки, на поверхность, массив), -modes (окно «🎮 Режим», предметы для игры,
// заготовки), -learn (обучение). Модули игры (D37E.studioPlay, pplug — и в чужом мире, и у гостя): studio3d-play (режим игры
// по js/engine/modes.js и ракурс по js/engine/views.js). Настройки мира — SC.settings (game, camera, age).
(() => {
  const PI = Math.PI, DEG = PI / 180;
  const S3_IMP = true;   // T-127: простые фигурки NPC на телефоне и «низкой» (actors.js V2); false — откат одной строкой (все подробные)
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const AI_LINKS = [['DeepSeek', 'https://chat.deepseek.com/'], ['GigaChat', 'https://giga.chat/'], ['Алиса', 'https://alice.yandex.ru/'], ['ChatGPT', 'https://chatgpt.com/']];
  // палитра как в Roblox (BrickColor)
  const MAT_PLAIN = '#a3a2a5', MAT_OWN = { wood: '#a8754a', planks: '#b98a55', brick: '#a5422c', grass: '#4b974b', sand: '#d9c58a', rock: '#8a8a86', cobble: '#7f7f7c', dirt: '#6b4a2f', snow: '#f2f3f3', ice: '#bfe3f2', asphalt: '#3a3a3d', marble: '#e8e6e1' };
  const COLORS = ['#f2f3f3', '#a3a2a5', '#635f62', '#1b2a35', '#c4281c', '#ff0000', '#da8541', '#f5cd30', '#ffff00', '#a4bd47', '#4b974b', '#00ff00', '#287f47',
    '#0d69ac', '#00ffff', '#6e99ca', '#b4d2e4', '#6b327c', '#aa00aa', '#ff66cc', '#e8bac8', '#7c5c46', '#cc8e69', '#ffc9c9', '#d7c59a', '#111111'];
  const LOOK_KEYS = 'd37_s3_index';

  // ── Примеры скриптов (как в Roblox: «вставь и поменяй») ──
  const EXAMPLES = [
    ['Монетка: +1 очко и исчезает', `// Положи этот скрипт в деталь-монетку
const coin = script.Parent;
coin.Touched.Connect((hit, player) => {
  if (!player) return;
  player.AddStat('Монеты', 1);
  sound.play('coin');
  coin.Destroy();
});`],
    ['Лава: касание — смерть', `// Положи в красную деталь (материал «Неон»)
script.Parent.Touched.Connect((hit, player) => {
  if (player) player.Humanoid.Health = 0;
});`],
    ['Дверь: [E] открыть / закрыть', `// Положи в деталь-дверь
const door = script.Parent;
const closed = door.Position;
let open = false;
door.Prompt('Открыть дверь').Triggered.Connect(player => {
  open = !open;
  const to = open ? closed.add(new Vector3(0, door.Size.Y, 0)) : closed;
  TweenService.Create(door, { Time: 0.6 }, { Position: to }).Play();
  sound.play(open ? 'door_wood_open' : 'door_wood_close');
});`],
    ['Движущаяся платформа', `// Платформа ездит туда-сюда (игрок едет на ней)
const p = script.Parent;
const tween = TweenService.Create(p, { Time: 3, Reverses: true, RepeatCount: -1, EasingStyle: 'sine' },
  { Position: p.Position.add(new Vector3(0, 0, 12)) });
tween.Play();`],
    ['Крутилка: вращается всегда', `const p = script.Parent;
RunService.Heartbeat.Connect(dt => {
  const r = p.Orientation;
  p.Orientation = new Vector3(r.X, (r.Y + 90 * dt) % 360, r.Z);
});`],
    ['Батут: подкидывает вверх', `script.Parent.Touched.Connect((hit, player) => {
  if (!player) return;
  player.Humanoid.JumpPower = 140;   // прыжок выше
  task.delay(2, () => { player.Humanoid.JumpPower = 50; });
  player.Message('Жми пробел — высокий прыжок!', 2);
});`],
    ['Телепорт к детали «Выход»', `const exit = workspace.FindFirstChild('Выход', true);
script.Parent.Touched.Connect((hit, player) => {
  if (player && exit) player.Teleport(exit.Position.add(new Vector3(0, 3, 0)));
});`],
    ['Кнопка: меняет цвет', `const b = script.Parent;
b.Prompt('Нажать').Triggered.Connect(() => {
  b.Color = Color3.fromHSV(Math.random(), 0.8, 1);
  sound.play('click');
});`],
    ['Финиш: сообщение и таймер', `// Положи в деталь «Финиш». Таймер — сколько секунд от начала
const start = Date.now();
let done = false;
script.Parent.Touched.Connect((hit, player) => {
  if (!player || done) return;
  done = true;
  const s = ((Date.now() - start) / 1000).toFixed(1);
  gui.message('🏁 ' + player.Name + ' прошёл за ' + s + ' с!', 5);
  player.SetStat('Время', s);
  sound.play('coin');
});`],
    ['При входе: приветствие и очки', `// Положи в Workspace (без родителя)
Players.PlayerAdded.Connect(player => {
  player.SetStat('Монеты', 0);
  player.Message('Привет, ' + player.Name + '! Собери все монетки 🪙', 4);
});`],
  ];
  const AI_TASK = `Напиши скрипт для «Студии 3D» сайта dan4ik37 (это как Roblox Studio, но язык — JavaScript).
Скрипт лежит внутри объекта: script.Parent — этот объект. Доступно (имена как в Roblox):
- workspace.FindFirstChild(имя, искатьГлубже), obj.GetChildren(), obj.Destroy(), obj.Clone(), Instance.new('Part' | 'WedgePart' | 'PointLight' | 'Model', родитель)
- свойства деталей: Name, Position, Size, Orientation (Vector3, градусы), Color (Color3.fromRGB(r,g,b) или '#rrggbb'), Material ('plastic','neon','glass','metal','wood','brick','grass','sand','ice'…), Transparency (0–1), CanCollide, Anchored (false — падает), Shape ('block','ball','cyl','wedge')
- события: obj.Touched.Connect((hit, player) => …), obj.TouchEnded, obj.Clicked.Connect(player => …), obj.Prompt('Текст', секундыУдержания).Triggered.Connect(player => …), RunService.Heartbeat.Connect(dt => …), Players.PlayerAdded.Connect(player => …)
- игрок: player.Name, player.Position, player.Humanoid.WalkSpeed (16 обычно), .JumpPower (50), .Health / .MaxHealth (100), .TakeDamage(n), player.Teleport(Vector3), player.SetStat(имя, число) / AddStat / GetStat (таблица очков), player.Message(текст, секунды)
- TweenService.Create(obj, { Time, EasingStyle: 'quad'|'sine'|'linear'|'back'|'bounce', Reverses, RepeatCount (-1 бесконечно), DelayTime }, { Position, Size, Orientation, Color, Transparency }).Play() — плавно
- task.wait(сек) (с await), task.delay(сек, fn), task.spawn(fn), random(a, b), print(...), gui.message(текст, сек), gui.text(ключ, текст), sound.play('coin'|'jump'|'hit'|'click'|'pickup'|'buzz'|'door_wood_open'|'build_wood'|'break')
- режим игры и камера: Game.Mode ('obby'|'race'|'ffa'|'teams'|'koth'|'hide'|'coins'|'survival'|''), Game.State, Game.Round, Game.TimeLeft, Game.RoundStart.Connect(r => …), Game.RoundEnd.Connect((winner, text) => …), Game.AddScore(player, n), Game.GetScore(player), Game.GetTeam(player), Game.EndRound(player); Camera.Mode = 'third'|'first'|'shoulder'|'top'|'iso'|'side'|'fixed', Camera.SetMode('top', player), Camera.Shake(сила, сек)
Нельзя: сеть, document, window, localStorage. Код выполняется сразу (можно await на верхнем уровне).
Задача: `;

  // ── Хранилище миров (в браузере) ──
  const store = {
    index(){ try { return JSON.parse(localStorage.getItem(LOOK_KEYS) || '[]') || []; } catch (e) { return []; } },
    saveIndex(list){ try { localStorage.setItem(LOOK_KEYS, JSON.stringify(list.slice(0, 60))); } catch (e) {} },
    load(id){ try { return JSON.parse(localStorage.getItem('d37_s3_' + id) || 'null'); } catch (e) { return null; } },
    save(id, name, data){
      const s = JSON.stringify(data);
      try { localStorage.setItem('d37_s3_' + id, s); } catch (e) { return { ok: false, why: 'Места в браузере не хватило — выгрузи мир файлом (📁 → Выгрузить)' }; }
      const list = store.index().filter(x => x.id !== id); list.unshift({ id, name, t: Date.now(), n: data.objects?.length || 0 }); store.saveIndex(list);
      return { ok: true, kb: Math.round(s.length / 1024) };
    },
    remove(id){ try { localStorage.removeItem('d37_s3_' + id); } catch (e) {} store.saveIndex(store.index().filter(x => x.id !== id)); },
  };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ── Шаблоны новых миров ──
  // 28.12: новый мир ходит общей походкой планеты (settings.move.mode = 'planet'). Обби и заготовки режимов собраны под числа
  // старого сайта (прыжок 1,2 м), им походка не меняется; автор переключает её в «🎮 Режим игры и ракурс».
  function template(SC, TR, kind){
    template0(SC, TR, kind);
    if (kind !== 'obby' && !window.D37E?.studioTemplates?.[kind]) SC.settings = { ...(SC.settings || {}), move: { mode: 'planet' } };
  }
  function template0(SC, TR, kind){
    SC.clear();
    SC.settings = {};   // режим игры и ракурс — у каждого мира свои
    if (TR) flatTerrain(TR, kind === 'winter' ? 3 : 0);
    const X = window.D37E?.studioTemplates?.[kind];   // заготовки из расширений (режимы игры — studio3d-modes.js)
    if (X) { TR?.setEnabled(false); const L = X.build(SC, TR, { COLORS, EXAMPLES, flatTerrain, generateHills }); SC.R.setLighting({ time: 14, brightness: 1, ambient: 1, fogEnd: 360, shadows: true, cycle: 0, ...(L || {}) }); return; }
    const A = (cls, p, parent) => SC.add(cls, p, parent);
    let light = { time: 14, brightness: 1, ambient: 1, fogEnd: 360, shadows: true, cycle: 0 };
    const on = (x, z) => (TR?.enabled && TR.sample(x, z)) || 0;   // высота земли под вещью
    // рассадить вещи по земле: n штук в кольце r0…r1, не ближе gap друг к другу, там, где можно (ok)
    const grow = (seed, n, r0, r1, gap, kinds, [s0, s1], ok = () => true) => {
      const rnd = window.D37E.rng(seed), put = [];
      for (let i = 0; i < n * 12 && put.length < n; i++) {
        const a = rnd() * PI * 2, d = Math.sqrt(r0 * r0 + rnd() * (r1 * r1 - r0 * r0)), x = Math.cos(a) * d, z = Math.sin(a) * d, k = kinds[Math.floor(rnd() * kinds.length)], turn = rnd() * 360, size = s0 + rnd() * rnd() * (s1 - s0);
        if (!ok(x, z) || put.some(p => Math.hypot(p[0] - x, p[1] - z) < gap)) continue;
        put.push([x, z]); A('Prefab', { kind: k, pos: [x, on(x, z) - .05, z], rot: [0, turn, 0], scale: +size.toFixed(2) });
      }
    };
    // R-LATE-1224-26: место на самой планете — её земля, трава, лес, вода и свет; здесь только то, что поставил человек
    const land = typeof STUDIO_LAND !== 'undefined' && STUDIO_LAND ? { grass: 'meadow', camp: 'camp', winter: 'winter', island: 'shore' }[kind] : '';
    if (land) {
      TR?.setEnabled(false); SC.settings.land = { src: 'planet', spot: land, fresh: 1 };   // fresh: движок пришлёт высоты — вещи встанут на землю
      A('Spawn', { pos: [0, .05, 0], rot: [0, 180, 0], size: [1.5, .08, 1.5], color: '#8b8272', mat: 'rock' });
      if (kind === 'camp') {
        const fire = A('Part', { name: 'Костёр', shape: 'cyl', pos: [0, .05, -7], size: [1.7, .1, 1.7], color: '#2b2622', mat: 'rock' });
        A('Effect', { name: 'Огонь', kind: 'fire', pos: [0, .2, -7] }, fire); A('Effect', { name: 'Дым', kind: 'smoke', pos: [0, .6, -7] }, fire);
        for (const r of [15, 75, 135]) A('Part', { name: 'Полено', shape: 'cyl', pos: [0, .2, -7], rot: [90, r, 0], size: [.2, 1.3, .2], color: '#5b4030', mat: 'wood' });
        for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; A('Prefab', { kind: 'rock', pos: [Math.cos(a) * 1.15, -.04, Math.sin(a) * 1.15 - 7], rot: [0, i * 77, 0], scale: .28 }); }
        A('Light', { name: 'Свет костра', pos: [0, .7, -7], color: '#ff9a3c', range: 20, power: 3.2 });
        for (const [x, z, r] of [[3.1, .4, 8], [-3, -.5, -12], [.5, -3.2, 97]]) A('Part', { name: 'Бревно', shape: 'cyl', pos: [x, .24, z - 7], rot: [90, r, 0], size: [.55, 2.8, .55], color: '#7c5c46', mat: 'wood' });
        A('Script', { name: 'Приветствие', code: "Players.PlayerAdded.Connect(player => {\n  player.Message('Добро пожаловать в лагерь! Посиди у костра 🔥', 4);\n});" });
      } else if (kind !== 'winter') A('Prefab', { kind: 'bench', pos: [-3.5, 0, -4], rot: [0, 160, 0] });
      if (kind === 'winter') SC.settings.weather = { mode: 'fixed', days: 1, season: 'winter', weather: 'snow', climate: 'snow' };   // снег кладёт климат места
      SC.R.setLighting({ ...light, time: { camp: 21.5, winter: 13, island: 15 }[kind] || 14.5 });
      return;
    }
    if (kind === 'empty') {
      TR?.setEnabled(false);
      A('Part', { name: 'Основание', pos: [0, -.5, 0], size: [128, 1, 128], color: '#6b7a8f', mat: 'concrete' });
      A('Spawn', { pos: [0, .2, 0] });
    } else if (kind === 'obby') {
      TR?.setEnabled(false);
      A('Part', { name: 'Основание', pos: [0, -.5, 0], size: [40, 1, 40], color: '#4b974b', mat: 'grass' });
      A('Spawn', { pos: [0, .2, 0] });
      let z = -12;
      const plat = [[0, 2, -4], [3, 3.2, -4], [-2, 4.4, -4.5], [1, 5.4, -5], [-1, 6.6, -4]];
      plat.forEach(([x, y, dz], i) => { z += dz; A('Part', { name: 'Платформа ' + (i + 1), pos: [x, y, z], size: [3, .6, 3], color: COLORS[13 + (i % 3)], mat: 'smooth' }); });
      const lava = A('Part', { name: 'Лава', pos: [0, .05, -22], size: [16, .2, 26], color: '#ff4b1f', mat: 'neon', collide: true });
      A('Script', { name: 'Убивает', code: EXAMPLES[1][1] }, lava);
      const fin = A('Part', { name: 'Финиш', pos: [0, 7.4, z - 5], size: [6, .6, 6], color: '#f5cd30', mat: 'neon' });
      A('Script', { name: 'Финиш', code: EXAMPLES[8][1] }, fin);
      const coin = A('Part', { name: 'Монетка', shape: 'cyl', pos: [3, 4.4, -20], rot: [0, 0, 90], size: [.3, 1.2, 1.2], color: '#f5cd30', mat: 'metal', collide: false });
      A('Script', { name: 'Монетка', code: EXAMPLES[0][1] }, coin);
      A('Script', { name: 'Приветствие', code: EXAMPLES[9][1] });
    } else if (kind === 'island') {
      TR?.setEnabled(true);
      if (TR) { generateHills(TR, 7); TR.setWater(true, .6); }
      A('Spawn', { pos: [0, on(0, 0) + .05, 0], size: [1.5, .08, 1.5], color: '#8b8272', mat: 'rock' });
      const dry = (x, z) => on(x, z) > 1.6 && !(z > 0 && Math.abs(x) < 4);   // не в воде и не на пути от старта к морю
      grow(11, 44, 9, 46, 3.4, ['tree', 'tree', 'pine'], [.75, 1.5], dry); grow(12, 26, 5, 44, 2.4, ['bush'], [.7, 1.3], dry);
      grow(13, 18, 6, 52, 3, ['rock'], [.5, 1.7], (x, z) => on(x, z) > .3);
      A('Prefab', { kind: 'bench', pos: [-3.4, TR?.sample(-3.4, 7) || 0, 7] });
    } else if (kind === 'camp') {   // ночь, костёр, палатки, светлячки
      TR?.setEnabled(true); if (TR) vale(TR, 21, { flat: 15, rise: 13 });
      A('Spawn', { pos: [0, on(0, 7.5) + .05, 7.5], rot: [0, 180, 0], size: [1.5, .08, 1.5], color: '#6d6252', mat: 'rock' });   // лицом к костру, а не спиной в его дыму
      const fy = on(0, 0), fire = A('Part', { name: 'Костёр', shape: 'cyl', pos: [0, fy + .05, 0], size: [1.7, .1, 1.7], color: '#2b2622', mat: 'rock' });
      A('Effect', { name: 'Огонь', kind: 'fire' }, fire); A('Effect', { name: 'Дым', kind: 'smoke' }, fire);
      for (const r of [15, 75, 135]) A('Part', { name: 'Полено', shape: 'cyl', pos: [0, fy + .2, 0], rot: [90, r, 0], size: [.2, 1.3, .2], color: '#5b4030', mat: 'wood' });
      for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; A('Prefab', { kind: 'rock', pos: [Math.cos(a) * 1.15, fy - .04, Math.sin(a) * 1.15], rot: [0, i * 77, 0], scale: .28 }); }
      A('Light', { name: 'Свет костра', pos: [0, 1.8, 0], color: '#ff9a3c', range: 20, power: 3.2 });
      for (const [x, z, r] of [[3.1, .4, 8], [-3, -.5, -12], [.5, -3.2, 97]]) A('Part', { name: 'Бревно', shape: 'cyl', pos: [x, on(x, z) + .24, z], rot: [90, r, 0], size: [.55, 2.8, .55], color: '#7c5c46', mat: 'wood' });
      for (const [x, z, r, c] of [[8, -5, 30, '#e76f51'], [-8, -4, -30, '#2a9d8f']]) {
        const a = r * DEG, dx = Math.sin(a) * .8, dz = Math.cos(a) * .8;
        const y = on(x, z) + .95; A('Part', { name: 'Палатка', shape: 'wedge', pos: [x + dx, y, z + dz], rot: [0, r, 0], size: [3, 2, 1.6], color: c, mat: 'fabric' });
        A('Part', { name: 'Палатка', shape: 'wedge', pos: [x - dx, y, z - dz], rot: [0, r + 180, 0], size: [3, 2, 1.6], color: c, mat: 'fabric' });
      }
      grow(37, 64, 13, 62, 3.6, ['pine', 'pine', 'tree'], [.9, 1.7], (x, z) => !(z > 0 && Math.abs(x) < 3.5 && z < 20));
      grow(38, 30, 9, 46, 2.2, ['bush'], [.7, 1.3]); grow(39, 20, 8, 58, 3, ['rock'], [.5, 1.8]);
      A('Effect', { name: 'Светлячки', kind: 'magic', pos: [5, 1.4, 5], rate: .5, scale: .6, color: '#d9ff8a', color2: '#ffe66d' });
      A('Prefab', { kind: 'lamp', pos: [6, on(6, 9), 9] });
      A('Script', { name: 'Приветствие', code: "Players.PlayerAdded.Connect(player => {\n  player.Message('Добро пожаловать в лагерь! Посиди у костра 🔥', 4);\n});" });
      light = { time: 21.5, brightness: 1, ambient: 1.3, fogEnd: 240, shadows: true, cycle: 0 };
    } else if (kind === 'winter') {   // снег, ёлки, каток, снеговик
      TR?.setEnabled(true);
      if (TR) vale(TR, 33, { flat: 17, rise: 15, ground: 3 });
      A('Spawn', { pos: [0, on(0, 0) + .05, 0], size: [1.5, .08, 1.5], color: '#8f99a5', mat: 'rock' });
      A('Effect', { name: 'Снегопад', kind: 'snow', pos: [0, 0, 0], scale: 1.5 });
      A('Part', { name: 'Каток', shape: 'cyl', pos: [9, on(9, -8) + .06, -8], size: [13, .12, 13], color: '#bfe9ff', mat: 'ice' });
      const sm = A('Model', { name: 'Снеговик' });
      for (const [y, s] of [[.9, 1.8], [2.3, 1.3], [3.35, .9]]) A('Part', { name: 'Ком', shape: 'ball', pos: [-6, y, 4], size: [s, s, s], color: '#ffffff', mat: 'snow' }, sm);
      A('Part', { name: 'Нос', shape: 'cyl', pos: [-6, 3.35, 4.6], rot: [90, 0, 0], size: [.18, .5, .18], color: '#ff8c42', mat: 'smooth' }, sm);
      A('Part', { name: 'Шапка', shape: 'cyl', pos: [-6, 3.95, 4], size: [.7, .5, .7], color: '#1b2a35', mat: 'fabric' }, sm);
      const ice = (x, z) => Math.hypot(x - 9, z + 8) > 8.5 && Math.hypot(x + 6, z - 4) > 3;
      grow(73, 70, 10, 64, 3.2, ['pine'], [.8, 1.9], ice); grow(74, 16, 8, 56, 3, ['rock'], [.6, 2], ice);
      light = { time: 15.2, brightness: 1, ambient: 1, fogEnd: 260, shadows: true, cycle: 0 };
    } else {   // площадка с травой
      TR?.setEnabled(true); if (TR) vale(TR, 5, { flat: 18, rise: 10, pond: [7, -15, 11, 2.4] });
      A('Spawn', { pos: [0, on(0, 0) + .05, 0], rot: [0, 180, 0], size: [1.5, .08, 1.5], color: '#8b8272', mat: 'rock' });   // лицом к пруду
      const shore = (x, z) => Math.hypot(x - 7, z + 15) > 12 && !(z < 0 && Math.abs(x) < 3);
      grow(51, 40, 11, 60, 4, ['tree', 'tree', 'tree', 'pine'], [.8, 1.7], shore); grow(52, 34, 6, 46, 2, ['bush'], [.6, 1.3], shore);
      grow(54, 22, 7, 52, 2.6, ['rock'], [.4, 1.8], (x, z) => Math.hypot(x - 7, z + 15) > 9);
      A('Prefab', { kind: 'bench', pos: [-3.5, on(-3.5, -4), -4], rot: [0, 160, 0] }); A('Prefab', { kind: 'lamp', pos: [-6, on(-6, -4), -4] });
      light = { time: 16.6, brightness: .85, ambient: .9, fogEnd: 360, shadows: true, cycle: 0 };
    }
    SC.R.setLighting(light);
  }
  // ровная земля одного материала (0 трава, 1 песок, 2 камень, 3 снег), без воды
  function flatTerrain(TR, ch){
    TR.H.fill(0);
    for (let i = 0; i < TR.n * TR.n; i++) for (let k = 0; k < 4; k++) TR.W[i * 4 + k] = k === ch ? 255 : 0;
    TR.setWater(false); TR.dirty = ch !== 0;
    TR.brush('smooth', 0, 0, TR.size, 0, 0);   // пересчитать всю сетку
  }
  // Долина: у старта почти ровно, дальше поднимаются холмы, крутое — камень; pond — [x, z, радиус, глубина] пруда с песчаным берегом
  function vale(TR, seed, { flat = 16, rise = 10, ground = 0, pond = null } = {}){
    const n = TR.n, cell = TR.size / (n - 1), half = TR.size / 2, rnd = window.D37E.rng(seed);
    const up = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const waves = Array.from({ length: 8 }, (_, i) => { const a = rnd() * PI * 2, f = .045 + i * .022; return [Math.cos(a) * f, Math.sin(a) * f, rnd() * 6.3, 1 / (1 + i * .55)]; }), all = waves.reduce((q, w) => q + w[3], 0);
    for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
      const x = ix * cell - half, z = iz * cell - half; let s = 0; for (const [a, b, q, k] of waves) s += Math.sin(x * a + z * b + q) * k; s /= all;
      let h = .4 + s * .55 + rise * up(flat, 78, Math.hypot(x, z)) * (.75 + s * 1.1);
      if (pond) h -= (pond[3] + .4) * (1 - up(pond[2] * .3, pond[2] * 1.15, Math.hypot(x - pond[0], z - pond[1])));
      TR.H[iz * n + ix] = h;
    }
    for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
      const i = iz * n + ix, hx = (TR.H[iz * n + Math.min(n - 1, ix + 1)] - TR.H[iz * n + Math.max(0, ix - 1)]) / (2 * cell), hz = (TR.H[Math.min(n - 1, iz + 1) * n + ix] - TR.H[Math.max(0, iz - 1) * n + ix]) / (2 * cell);
      const rock = Math.round(255 * up(.38, .7, Math.hypot(hx, hz))), sand = pond ? Math.round((255 - rock) * (1 - up(-.5, .05, TR.H[i])) * (1 - up(pond[2], pond[2] * 1.4, Math.hypot(ix * cell - half - pond[0], iz * cell - half - pond[1])))) : 0, w = [0, sand, rock, 0];
      w[ground] += 255 - rock - sand; TR.W.set(w, i * 4);
    }
    TR.dirty = true; TR.setWater(!!pond, -.45);
    TR.brush('smooth', 0, 0, TR.size, .001, 1);
  }
  // Холмы: сумма синусов + остров к центру; низины — песок, высоко — снег
  function generateHills(TR, seed){
    const n = TR.n, rnd = window.D37E.rng(seed), waves = Array.from({ length: 6 }, () => [rnd() * 3 + .6, rnd() * 3 + .6, rnd() * 6, rnd() * 6, .5 + rnd()]);
    for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
      const u = ix / (n - 1) * 2 - 1, v = iz / (n - 1) * 2 - 1, i = iz * n + ix;
      let h = 0; for (const [a, b, p, q, k] of waves) h += Math.sin(u * a * PI + p) * Math.cos(v * b * PI + q) * k;
      const isl = Math.max(0, 1 - Math.hypot(u, v) * 1.15);
      TR.H[i] = h * 2.2 * isl + isl * 7 - 2;
      const w = TR.W.subarray(i * 4, i * 4 + 4);
      const hh = TR.H[i];
      if (hh < 1.4) { w.set([30, 225, 0, 0]); } else if (hh > 9) { w.set([40, 0, 40, 175]); } else w.set([255, 0, 0, 0]);
    }
    TR.dirty = true;
    TR.brush('smooth', 0, 0, TR.size, .001, 1);   // пересчитать сетку (почти без сглаживания)
  }

  // ═══ Экран ═══
  let root = null, api = null, ED = null;

  // ── Значки панели: линии 24×24 цвета текста, те же, что в 2D-редакторе (studio-flat.js). Разноцветные эмодзи остались внутри меню ──
  const LINE = {
    exit: 'M15 5l-7 7 7 7', file: 'M4 19V6h6l2 2h8v11z', undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 016 6', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 00-6 6',
    select: 'M6 3l12 9-6 1.2L15 20l-2.6 1L9.6 14 6 18z', move: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', scale: 'M5 19L19 5M12 5h7v7M12 19H5v-7', rotate: 'M20 12a8 8 0 11-2.500-5.800M20 3v5h-5',
    part: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9', prefab: 'M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5', models: 'M12 3l4 7H8zM4 14h7v7H4zM17.500 14a3.500 3.500 0 110 7 3.500 3.500 0 010-7z', script: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14',
    terrain: 'M2 19l6.500-11 4 6 2.500-3.500L22 19z', light: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.800 1.800M17.200 17.200L19 19M19 5l-1.800 1.800M6.800 17.200L5 19',
    more: 'M5 12h.01M12 12h.01M19 12h.01', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', two: 'M8 11a3 3 0 100-6 3 3 0 000 6M3 19c0-3 2-5 5-5s5 2 5 5M16.500 11a2.500 2.500 0 100-5M16 14c3 0 5 2 5 5', publish: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
    props: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', tree: 'M4 5h16M9 12h11M9 19h11M4 5v14M4 12h2M4 19h2', out: 'M4 5h16v14H4zM8 9l3 3-3 3M13 15h4',
  };
  const line = n => `<svg class="s3-ln" viewBox="0 0 24 24" aria-hidden="true"><path d="${LINE[n]}"/></svg>`;
  const LINE_AT = { '[data-a=exit]': 'exit', '[data-a="menu:file"]': 'file', '[data-a=undo]': 'undo', '[data-a=redo]': 'redo', '[data-tool=select]': 'select', '[data-tool=move]': 'move', '[data-tool=scale]': 'scale', '[data-tool=rotate]': 'rotate',
    '[data-a="menu:part"]': 'part', '[data-a="menu:prefab"]': 'prefab', '[data-a="menu:models"]': 'models', '[data-a="add:Script"]': 'script', '[data-panel=terrain]': 'terrain', '[data-panel=light]': 'light', '[data-a=more]': 'more', '[data-a="menu:mod"]': 'shield',
    '[data-a="mp:test"]': 'two', '[data-a=publish]': 'publish', '[data-gs-set]': 'props', '.s3-left .s3-ph': 'tree', '.s3-rtitle': 'props', '[data-b=out]': 'out', '[data-b=code]': 'script' };
  // знак в начале надписи (эмодзи или символ) заменяется линией, слова остаются как были
  function calmIcons(box){
    for (const [sel, n] of Object.entries(LINE_AT)) for (const e of box.querySelectorAll(`.s3-top ${sel},.s3-main ${sel},.s3-btabs ${sel}`)) {
      const w = [...e.childNodes].find(c => c.nodeType === 3 && c.nodeValue.trim());
      if (e.querySelector(':scope>.s3-ln') || !w) continue;
      w.nodeValue = w.nodeValue.replace(/^[^\p{L}]+/u, ''); w.before(document.createRange().createContextualFragment(line(n)));
      if (!w.nodeValue) w.remove();
    }
  }

  function mount(el, gapi){
    root = el; api = gapi;
    const E = window.D37E;
    el.innerHTML = `<div class="s3-stub"><b>🧱 Студия 3D</b><p>Редактор открыт поверх сайта. Закрыл — нажми, чтобы вернуться.</p><button type="button" class="ct-start" data-s3="reopen">Открыть редактор</button></div>`;
    el.querySelector('[data-s3="reopen"]').onclick = () => { if (!ED) mount(el, gapi); };
    const box = document.createElement('div');
    box.className = 's3 gs-noesc';   // gs-noesc: Esc — студии (стоп игры, снять выбор), из полного экрана — кнопкой ⛶
    box.innerHTML = `
      <div class="s3-top">
        <button type="button" data-a="exit" title="Выйти из студии">←</button>
        <input class="s3-name" maxlength="40" value="Мой мир" aria-label="Название мира">
        <span class="s3-sep"></span>
        <div class="s3-dd"><button type="button" data-a="menu:file">📁<span> Файл</span></button></div>
        <button type="button" data-a="undo" title="Отменить (Ctrl+Z)">↶</button><button type="button" data-a="redo" title="Вернуть (Ctrl+Y)">↷</button>
        <span class="s3-sep"></span>
        <span class="s3-tools">
          <button type="button" data-tool="select" title="Выбор (1)">🖱<span> Выбор</span></button><button type="button" data-tool="move" title="Двигать (2)">✥<span> Двигать</span></button><button type="button" data-tool="scale" title="Размер (3)">⤢<span> Размер</span></button><button type="button" data-tool="rotate" title="Вращать (4)">⟳<span> Вращать</span></button>
        </span>
        <select class="s3-snap" title="Шаг сетки"><option value="0">Сетка: нет</option><option value="0.25">Сетка 0,25</option><option value="0.5">Сетка 0,5</option><option value="1" selected>Сетка 1</option><option value="2">Сетка 2</option></select>
        <select class="s3-rsnap" title="Шаг поворота"><option value="0">Угол: нет</option><option value="5">5°</option><option value="15" selected>15°</option><option value="45">45°</option><option value="90">90°</option></select>
        <span class="s3-sep"></span>
        <div class="s3-dd"><button type="button" data-a="menu:part">➕<span> Деталь</span></button></div>
        <div class="s3-dd"><button type="button" data-a="menu:prefab">🌳<span> Предметы</span></button></div>
        <div class="s3-dd"><button type="button" data-a="menu:models" title="Свои 3D-модели (.glb, .gltf, .obj)">🧩<span> Модели</span></button></div>
        <button type="button" data-a="add:Script" title="Скрипт в выбранный объект">📜<span> Скрипт</span></button>
        <span class="s3-sep"></span>
        <button type="button" data-panel="terrain" title="Ландшафт">⛰<span> Земля</span></button><button type="button" data-panel="light" title="Освещение">☀<span> Свет</span></button>
        <div class="s3-dd s3-extdd"><button type="button" data-a="more" title="Ещё инструменты" aria-expanded="false">⋯<span> Ещё</span></button><div class="s3-ext"></div></div>
        <span class="s3-grow"></span>
        <span class="s3-pinfo" hidden></span>
        <div class="s3-dd s3-staff" hidden><button type="button" data-a="menu:mod" title="Модели на проверке">🛡</button></div>
        <button type="button" data-a="mp:test" title="Позвать друга в этот мир: ссылка скопируется сама, он войдёт, пока ты играешь">👥<span> Тест вдвоём</span></button>
        <button type="button" data-a="publish" class="s3-pubbtn" title="Выложить мир — по ссылке или в каталог">📤<span> Выложить</span></button>
        <span class="gs-s3"><button type="button" data-gs-set title="Настройки: графика, звук, управление, камера" aria-label="Настройки">⚙️</button>${window.D37Full ? window.D37Full.btn('.s3', { esc: false }) : ''}</span>
        <button type="button" class="s3-play" data-a="play">▶ Играть</button>
        <button type="button" class="s3-e2menu" data-a="e2menu" title="Меню: телефон, настройки, экран, вывод скриптов" aria-label="Меню" aria-haspopup="dialog">☰</button>
      </div>
      <div class="s3-main">
        <div class="s3-left"><div class="s3-ph">🌲 Проводник<input type="search" class="s3-find" placeholder="🔍 Найти" aria-label="Найти объект"></div><div class="s3-tree"></div></div>
        <div class="s3-view"><div class="s3-hint" hidden></div><div class="s3-msg" hidden></div></div>
        <div class="s3-right"><div class="s3-ph s3-rtitle">⚙ Свойства</div><div class="s3-props"></div></div>
      </div>
      <div class="s3-bottom"><div class="s3-btabs"><button type="button" data-b="out" class="on">🖨 Вывод</button><button type="button" data-b="code">📜 Скрипт</button><span class="s3-grow"></span><button type="button" data-a="toggleLeft" class="s3-mob">🌲</button><button type="button" data-a="toggleRight" class="s3-mob">⚙</button><button type="button" data-a="toggleBottom" title="Свернуть">▾</button></div>
        <div class="s3-out"></div>
        <div class="s3-code" hidden><div class="s3-codebar"><select class="s3-lang" title="Язык скрипта"></select><select class="s3-ex"><option value="">📚 Примеры…</option></select><button type="button" data-a="compile" class="s3-wasm s3-build" hidden>⚙️ Собрать</button><button type="button" data-a="wasm" class="s3-wasm" hidden>📦 Загрузить .wasm</button><span class="s3-wasminfo"></span><button type="button" data-a="ai">🤖 Задание для ИИ</button><span class="s3-ai" hidden>${AI_LINKS.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</span><span class="s3-grow"></span><span class="s3-cname"></span></div><textarea class="s3-ta" spellcheck="false" placeholder="// Код скрипта. script.Parent — объект, в котором лежит скрипт.&#10;// Нажми «📚 Примеры», чтобы вставить готовый."></textarea></div>
      </div>
      <div class="s3-menu" hidden></div>
      <div class="s3-loading">🧱 Загружаем студию…</div>`;
    calmIcons(box);
    box.classList.add('s3-minB');   // выводить ещё нечего: пустая панель не занимает четверть экрана
    document.body.appendChild(box);
    document.documentElement.classList.add('s3-open');
    const q = s => box.querySelector(s);
    ED = { box, q, tool: 'move', sel: null, panel: 'props', hist: [], fut: [], placeId: null, dirty: false, keys: new Set(), cam: { x: 18, y: 14, z: 22, yaw: .7, pitch: .45 }, brush: { tool: 'raise', r: 7, s: 1.2, ch: 0 }, out: [], playing: null, player: null, pubId: null, remoteAuthors: new Map(), selSet: new Set(), quietB: true };
    const pm = mpParam(gapi?.param);
    if (pm.playId) { ED.playId = pm.playId; ED.roomCode = pm.room; box.classList.add('s3-player'); }
    else if (pm.join) { ED.joinCode = pm.join; box.classList.add('s3-player'); }
    else if (pm.newKind || pm.openId) { ED.newKind = pm.newKind || null; ED.openId = pm.openId || null; }   // T-176: главная студии
    const st = ED;
    const adL = window.D37AdPlaces?.loading({ anchor: q('.s3-loading'), tip: 'studio', ugc: !!(ED.playId || ED.joinCode) });   // реклама на экране загрузки (ad-places.js); чужой мир — без неё
    E.load().then(ok => {
      adL?.done();
      if (ED !== st) return;
      if (!ok || !E.supported?.()) { q('.s3-loading').textContent = 'Нужен браузер с WebGL (3D) — открой на компьютере или в Chrome'; return; }
      try { start(); } catch (e) { console.error(e); q('.s3-loading').textContent = 'Ошибка: ' + (e.message || e); }
    });
  }

  // ═══ Запуск редактора ═══
  // studio-eng: ПКМ-щелчок — меню у мыши (откат: false)
  const CTX_RMB = true;
  function start(){
    const E = window.D37E, ed = ED, q = ed.q, view = q('.s3-view');
    E.lang('js', { examples: EXAMPLES, ai: AI_TASK, placeholder: '// Код скрипта. script.Parent — объект, в котором лежит скрипт.\n// Нажми «📚 Примеры», чтобы вставить готовый.' });
    // studio-eng S1: мир рисует наш движок под прозрачным холстом (studio3d-d37.js engineView), здесь — стрелки и рамка
    const R = ed.R = E.renderer(view, { alpha: !!E.studioD37?.wantView?.() });
    R.r.domElement.classList.add('s3-gl');
    const ph = ed.ph = new E.Phys({ ground: 0 });
    const TR = ed.TR = E.terrain(R, ph, { size: 192, n: 129 });
    const SC = ed.SC = E.scene(R, ph, { edit: true });
    SC.terrain = TR;
    ed.B = E.batcher?.(SC);   // склейка деталей в пачки (batch.js), лампы — в постоянный набор
    ed.FX = SC.fx = E.fx(R);
    ed.NPC = SC.npc = E.npcs(R, ph);
    // T-127 (AI LOD P1): телефон и «низкая» рисуют подробными 16 ближайших NPC (зомби «Выживания» — до 64), остальных — простыми
    // фигурками (actors.js V2); живут и ходят все одинаково. ПК — все подробные
    if (S3_IMP && (R.q === 'low' || E.isMobile?.())) ed.NPC.A.impostors?.({ cap: 16, far: 60, focus: () => ed.playing?.P?.ch || null });   // в игре — ближние к своему игроку (вид сверху)
    // вода ландшафта: в ней плавают (player.js)
    ph.waterLevel = (x, z) => TR.enabled && TR.water.on && Math.abs(x) < TR.size / 2 && Math.abs(z) < TR.size / 2 ? TR.water.level : -Infinity;
    ph.waveAt = TR.waveAt || null;   // волны воды ландшафта (waves.js): пловцы качаются на той же волне, что видна
    R.clouds(10, 4);
    // плоская земля, когда ландшафт выключен
    ed.ground = new R.T.Mesh(new R.T.PlaneGeometry(600, 600), R.texMat('s3ground', R.proc('grass'), { tile: 3, flatColor: '#6cbf58' }));
    ed.ground.rotation.x = -PI / 2; ed.ground.receiveShadow = true; ed.ground.position.y = -.01;
    R.worldUV(ed.ground, 3 * E.UNIT); R.scene.add(ed.ground);
    const G = ed.G = E.gizmo(R);
    ed.boxHelper = new R.T.Box3Helper(new R.T.Box3(), new R.T.Color('#38bdf8')); ed.boxHelper.visible = false; ed.boxHelper.renderOrder = 997; ed.boxHelper.material.depthTest = false; ed.boxHelper.material.toneMapped = false; ed.boxHelper.layers.enable(31); R.scene.add(ed.boxHelper);
    ed.ray = new R.T.Raycaster();
    E.models.remote = fetchRemoteModel;
    // мир: выложенный (режим игрока), комната «Тест вдвоём» (мир придёт от хозяина), последний свой или новый «площадка»
    if (ed.playId) openPublished(ed.playId);
    else if (ed.joinCode) {
      ed.player = { id: null, row: null, join: ed.joinCode };
      SC.clear(); TR.setEnabled(false);
      const nm = q('.s3-name'); nm.value = 'Мир друга'; nm.readOnly = true;
    } else {
      // T-176: new/<заготовка> — новый мир из заготовки (неизвестная — мир не создаётся), open/<id> — этот мир из браузера
      const pick = startPick(ed, id => !!store.load(id));
      if (pick.new) { template(SC, TR, pick.new); ed.placeId = newId(); q('.s3-name').value = tplName(pick.new); ed.fromBlank = pick.new; save(true); }
      else if (pick.open) openPlace(pick.open, store.load(pick.open));
      else {
        const list = store.index();
        const last = list[0] && store.load(list[0].id);
        if (last) openPlace(list[0].id, last); else { template(SC, TR, 'grass'); ed.placeId = newId(); q('.s3-name').value = 'Мой мир'; save(true); }
        ed.badAddr = pick.bad;
      }
    }
    q('.s3-staff').hidden = !isStaff();
    SC.on('add', () => markDirty()); SC.on('remove', () => markDirty()); SC.on('change', () => markDirty());
    TR.setEnabled(TR.enabled);
    ed.ground.visible = !TR.enabled;
    wire();
    setTool('move');
    renderTree(); renderProps();
    R.resize();
    ed.ro = new ResizeObserver(() => R.resize()); ed.ro.observe(view);
    ed.loop = E.loop(editStep, editFrame);
    q('.s3-loading').remove();
    if (!E.s3ui) hint('ПКМ + мышь — осмотреться, WASD — лететь, колесо — ближе/дальше. ➕ Деталь — добавить, тяни стрелки. ▶ Играть — проверить мир.');
    let seen = '1'; try { seen = localStorage.getItem('d37_s3_tut') || ''; } catch (e) {}
    if (!seen && !ed.player) { ed.tut = new Set(); const t = document.createElement('div'); t.className = 's3-tut'; view.appendChild(t); renderTut(); }
    ed.autosave = setInterval(() => { if (ed.dirty && !ed.playing) save(true); }, 15000);
    // настройки (js/core/settings.js): FSR, тени, звук, клавиши, камера — сами; вид — в игре; Esc закрыл ⚙️ — игру не останавливать
    ed.offCtx = window.D37Settings?.context({ engine: true, R: () => ED?.R, view: v => { const pl = ED?.playing; if (pl && pl.rig.mode !== v) playView(pl); }, onClose: () => ED?.playing?.C?.reset_state() });
    // страж графики (js/engine/post.js): без своих кусков шейдеров / «низкая» — заработает с новым рендерером (студию — перезапустить)
    { const onFb = e => { if (ED === ed && e.detail?.rebuild && e.detail.k !== 'reset') msg('🛡 Графика: на этом устройстве — безопасный режим. Заработает после перезапуска студии', false); }; window.addEventListener('d37:gfxfallback', onFb); ed.offFb = () => window.removeEventListener('d37:gfxfallback', onFb); }
    if (!ed.playId) ext('mount', STUDIO_API);   // в режиме игрока (чужой мир) расширения редактора не нужны
    // T-176: из «Создать режим» — адрес становится open/<мир> (обновил страницу — тот же мир, а не ещё один), камера на весь мир,
    // окно «🎮 Режим игры и ракурс» открыто сразу
    if (ed.fromBlank) {
      s3Url('#/games/studio3d/open/' + ed.placeId);
      try {
        E.s3x?.frameAll?.();
        if (ed.box.classList.contains('s3-port')) ed.cam.pitch = Math.min(1.4, ed.cam.pitch + .32);   // телефон стоя: окно снизу закрывает середину — мир в верхней половине
        // у готового места без правил настраивать нечего — окно не закрывает мир
        if ((SC.settings?.game?.mode || 'none') !== 'none') E.s3x?.openModePanel?.();
      } catch (e) { console.warn(e); }
    }
    else if (ed.badAddr) { s3Url('#/games/studio3d'); msg(ed.newKind ? 'Такой заготовки нет — открыт твой последний мир' : 'Этого мира нет в браузере — открыт последний', false); }
    // закрыли/обновили вкладку — сохраняем сразу, без сжатия ландшафта
    window.addEventListener('pagehide', ed.onHide = () => {
      if (!ed.dirty || ed.playing || !ed.SC) return;
      const d = ed.SC.toJSON(); d.terrain = ed.TR.toJSONSync(); d.name = ed.q('.s3-name').value.trim() || 'Мой мир'; d.cam = { ...ed.cam };
      store.save(ed.placeId, d.name, d); ed.dirty = false;
    });
    // «Тест вдвоём» по ссылке: сразу в игру, мир придёт от хозяина комнаты
    if (ed.joinCode) { startPlay({ wait: true }); mpOpen(ed.joinCode, 'join'); }
  }
  const TUT = [['add', '➕ Добавь деталь: «➕ Деталь» → «Блок»'], ['move', '✥ Потяни цветную стрелку — деталь поедет'], ['script', '📜 Оживи её: «📜 Скрипт» → «📚 Примеры»'], ['play', '▶ Нажми «Играть» и пройдись по миру']];
  function tutStep(k){ const ed = ED; if (!ed?.tut || ed.tut.has(k)) return; ed.tut.add(k); renderTut(); }
  function renderTut(){
    const ed = ED, box = ed?.q('.s3-tut'); if (!box || !ed.tut) return;
    if (TUT.every(([k]) => ed.tut.has(k))) { box.remove(); ed.tut = null; try { localStorage.setItem('d37_s3_tut', '1'); } catch (e) {} msg('🎉 Студия освоена! Дальше — 🧩 модели, ✨ эффекты и 📤 Выложить', true); return; }
    box.innerHTML = `<b>🧭 Первые шаги</b>${TUT.map(([k, t]) => `<div class="${ed.tut.has(k) ? 'ok' : ''}">${ed.tut.has(k) ? '✅' : '⬜'} ${t}</div>`).join('')}<button type="button" data-a="tut:x">Скрыть</button>`;
  }
  function hint(t){ const h = ED.q('.s3-hint'); h.textContent = t; h.hidden = !t; clearTimeout(ED.hintT); ED.hintT = setTimeout(() => { h.hidden = true; }, 12000); }
  function msg(t, ok){ const m = ED.q('.s3-msg'); m.textContent = t; m.className = 's3-msg' + (ok === false ? ' bad' : ok ? ' ok' : ''); m.hidden = false; clearTimeout(ED.msgT); ED.msgT = setTimeout(() => { m.hidden = true; }, 2600); }
  function print(text, kind){
    const o = ED.q('.s3-out'), d = document.createElement('div');
    d.className = 's3-ol ' + (kind || ''); d.textContent = text;
    o.appendChild(d); while (o.children.length > 200) o.firstChild.remove();
    // первая строка вывода открывает панель сама; закрыл человек — больше не открываем (ошибки открывают её через setBottom)
    if (ED.quietB && ED.playing) { ED.quietB = false; ED.box.classList.remove('s3-minB'); }
    o.scrollTop = o.scrollHeight;
  }
  function markDirty(){ if (!ED || ED.player) return; ED.dirty = true; }

  // ── Сохранение ──
  // ed — явно: при выходе из студии ED уже пуст, а мир дописывается после (ландшафт сжимается асинхронно)
  async function snapshot(ed = ED){ const name = ed.q('.s3-name').value.trim() || 'Мой мир', d = ed.SC.toJSON(); d.terrain = await ed.TR.toJSON(); d.name = name; d.cam = { ...ed.cam }; if (ed.pubId) d.pub = ed.pubId; return d; }
  async function save(quiet, ed = ED){
    if (!ed?.SC || ed.player) return;
    const d = await snapshot(ed);
    const r = store.save(ed.placeId, d.name, d);
    ed.dirty = false;
    if (!quiet && ED === ed) msg(r.ok ? `💾 Сохранено в браузере (${r.kb} КБ)` : r.why, r.ok);
  }
  async function openPlace(id, data){
    const ed = ED;
    ed.placeId = id; ed.pubId = typeof data.pub === 'string' ? data.pub : null;
    ed.q('.s3-name').value = data.name || 'Мой мир';
    ed.SC.fromJSON(data);
    if (data.terrain) { const ok = await ed.TR.fromJSON(data.terrain); if (!ok) ed.TR.setEnabled(data.terrain.enabled !== false); } else ed.TR.setEnabled(false);
    if (ed.ground) ed.ground.visible = !ed.TR.enabled;
    if (data.cam) Object.assign(ed.cam, data.cam);
    ed.hist = []; ed.fut = []; select(null); renderTree(); ed.dirty = false; ext('opened');
  }

  // ── История (отменить/вернуть): снимок объектов перед каждым действием ──
  function pushHist(label){ if (extAny('hist', label || '')) return; const ed = ED; ed.hist.push(JSON.stringify(ed.SC.toJSON().objects)); if (ed.hist.length > 80) ed.hist.shift(); ed.fut = []; }
  function undo(redo){
    if (extAny('undo', !!redo)) return;   // studio-eng S4: история правок — в движке (studio3d-d37.js)
    const ed = ED, from = redo ? ed.fut : ed.hist, to = redo ? ed.hist : ed.fut;
    if (!from.length) return;
    to.push(JSON.stringify(ed.SC.toJSON().objects));
    const objs = JSON.parse(from.pop()), sel = ed.sel?.id;
    ed.SC.fromJSON({ objects: objs });
    select(sel ? ed.SC.get(sel) : null); renderTree();
  }

  // ── Выбор ──
  // ed.sel — главный выбранный (его свойства и стрелки), ed.selSet — все выбранные
  const selList = () => [...ED.selSet].filter(o => ED.SC.get(o.id));
  const selTop = () => { const L = selList(); return L.filter(o => !L.some(p => p !== o && ED.SC.isAncestor(p, o))); };   // родитель и потомок → только родитель
  function select(obj, add){
    const ed = ED;
    if (add && obj) { if (ed.selSet.has(obj)) { ed.selSet.delete(obj); obj = ed.sel === obj ? selList()[0] || null : ed.sel; } else ed.selSet.add(obj); }
    else { ed.selSet.clear(); if (obj) ed.selSet.add(obj); }
    ed.sel = obj || null;
    updateGizmo();
    renderProps(); highlightTree();
    // скрипт — в редактор кода
    if (obj?.cls === 'Script' && ed.selSet.size === 1) showCode(obj);
    ext('select', ed.sel, ed.selSet);
  }
  function setSel(list){ const ed = ED; ed.selSet = new Set(list); ed.sel = list[list.length - 1] || null; updateGizmo(); renderProps(); highlightTree(); ext('select', ed.sel, ed.selSet); }
  // объект для клика в мире: деталь модели → вся модель (Alt — сама деталь); заблокированные пропускаем
  function pickAt(ray, alt){
    const ed = ED, SC = ed.SC;
    let hit = SC.pick(ray);
    if (hit?.obj.locked) {
      hit = null;
      const meshes = []; for (const o of SC.all()) if (o._mesh && !o.locked && o._mesh.visible !== false) meshes.push(o._mesh);
      for (const h of ray.intersectObjects(meshes, true)) { let n = h.object; while (n && !n.userData.oid) n = n.parent; const o = n && SC.get(n.userData.oid); if (o && !o.locked) { hit = { obj: o, point: h.point }; break; } }
    }
    if (hit && !alt) { let o = hit.obj; for (let p = SC.get(o.parent); p; p = SC.get(p.parent)) if (p.cls === 'Model' && !p.locked) o = p; hit = { ...hit, obj: o }; }
    return hit;
  }
  function updateGizmo(){
    const ed = ED, o = ed.sel;
    if (!o || o.cls === 'Script' || ed.playing) { ed.G.attach(null); ed.boxHelper.visible = false; return; }
    const many = selTop().filter(x => x.cls !== 'Script');
    if (many.length > 1) {
      const T = ed.R.T, box = new T.Box3(); for (const x of many) box.union(ed.SC.box(x));
      const c = box.getCenter(new T.Vector3());
      ed.G.attach({ pos: [c.x, box.min.y, c.z], rot: [0, 0, 0], size: null, center: [c.x, c.y, c.z], model: true, group: true });
      ed.boxHelper.box.copy(box); ed.boxHelper.visible = !box.isEmpty();
      return;
    }
    const SC = ed.SC, box = SC.box(o);
    const center = o.cls === 'Model' ? (() => { const c = box.getCenter(new ed.R.T.Vector3()); return [c.x, c.y, c.z]; })() : o.pos.slice();
    ed.G.attach({ pos: o.cls === 'Model' ? SC.pivot(o) : o.pos, rot: o.rot || [0, 0, 0], size: o.size, center, model: o.cls === 'Model' || o.cls === 'Prefab' || o.cls === 'Light' || o.cls === 'Effect' || o.cls === 'NPC' });
    if (!box.isEmpty()) { ed.boxHelper.box.copy(box); ed.boxHelper.visible = true; } else ed.boxHelper.visible = false;
  }
  function setTool(t){
    const ed = ED; ed.tool = t;
    ed.q('.s3-tools').querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
    ed.G.setMode(t === 'select' ? null : t); updateGizmo();
  }

  // ── Вставка ──
  function insertPoint(){
    // перед камерой: куда смотрит центр экрана (деталь, ландшафт) или 14 м вперёд
    const ed = ED, T = ed.R.T, cam = ed.R.camera;
    const ep = extAny('insertPoint', ed.G.snap || 1); if (ep) return ep;   // studio-eng S4: по лучу движка
    ed.ray.setFromCamera(new T.Vector2(0, 0), cam);
    const hit = ed.SC.pick(ed.ray);
    const o = ed.ray.ray.origin, d = ed.ray.ray.direction;
    const ph = ed.ph.raycast(o.x, o.y, o.z, d.x, d.y, d.z, 120);
    let p = hit ? hit.point : ph ? new T.Vector3(ph.x, ph.y, ph.z) : o.clone().addScaledVector(d, 14);
    if (!hit && !ph) p.y = ed.ph.groundAt(p.x, p.z);
    const s = ed.G.snap || 1;
    return [Math.round(p.x / s) * s, p.y, Math.round(p.z / s) * s];
  }
  // 28.12: на настоящей местности (и на своём рельефе) новая вещь ложится на землю всем основанием: её низ встаёт на самую низкую
  // точку земли под ней, так что под длинной деталью на склоне нельзя пройти. Что ставят на другую деталь, остаётся на ней.
  // Готовые миры не меняются: правило работает только при вставке.
  const landY = (x, z) => { const TR = ED.TR; return TR?.enabled && !(ED.SC.settings.land && Math.max(Math.abs(x), Math.abs(z)) > TR.size / 2) ? TR.sample(x, z) : null; };   // место на планете: дальше известного квадрата высоту даёт движок (точка под мышью), а не край квадрата
  function baseOnLand(p, sx = 1, sz = 1){
    const g = landY(p[0], p[2]); if (g === null) return p[1];
    // точку вставки округляют по сетке уже после луча, так что на склоне её высота отстаёт от земли на перепад в пределах шага сетки
    const s = ED.G?.snap || 1; let tol = .35; for (const [dx, dz] of [[-s, 0], [s, 0], [0, -s], [0, s]]) { const h = landY(p[0] + dx, p[2] + dz); if (h !== null) tol = Math.max(tol, Math.abs(h - g) + .35); }
    if (Math.abs(p[1] - g) > tol) return p[1];
    let y = g; for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h = landY(p[0] + dx * sx / 2, p[2] + dz * sz / 2); if (h !== null) y = Math.min(y, h); }
    return y;
  }
  // на сколько поднять или опустить копию, которую сдвинули по земле с (x0, z0) на (x1, z1): вместе со склоном
  const landShift = (x0, z0, x1, z1) => { const a = landY(x0, z0), b = landY(x1, z1); return a === null || b === null ? 0 : b - a; };
  function insert(cls, props = {}){
    const ed = ED, SC = ed.SC;
    pushHist();
    let parent = null;
    if (cls === 'Script') { parent = ed.sel && ed.sel.cls !== 'Script' ? ed.sel : null; let l = 'js'; try { l = localStorage.getItem('d37_s3_lang') || 'js'; } catch (e) {} if (!props.lang && window.D37E.langs[l]) props.lang = l; }
    else {
      const p = insertPoint(), def = SC.DEF[cls];
      const h = cls === 'Part' || cls === 'Mesh' ? (props.size || def.size)[1] / 2 : cls === 'Spawn' ? (props.size || def.size)[1] / 2 : cls === 'Light' ? 3 : 0;
      if (!props.pos) { const sz = props.size || def.size || [1, 1, 1]; props.pos = [p[0], +(baseOnLand(p, sz[0], sz[2]) + h).toFixed(3), p[2]]; }   // своё место (камера — по виду редактора) не трогаем
      if (ed.sel?.cls === 'Model') parent = ed.sel;
    }
    const obj = SC.add(cls, props, parent);
    ext('inserted', obj);   // «на поверхность» и т. п. (studio3d-tools.js) — тот же шаг «Отменить»
    renderTree(); select(obj);
    if (cls === 'Script') { setBottom('code'); ED.q('.s3-ta').focus(); tutStep('script'); } else if (cls === 'Part') tutStep('add');
    return obj;
  }
  function duplicate(){
    const ed = ED, top = selTop(); if (!top.length) return;
    pushHist();
    const off = (ed.G.snap || 1) * 2, t0 = top.find(o => o.pos), dy = t0 ? landShift(t0.pos[0], t0.pos[2], t0.pos[0] + off, t0.pos[2]) : 0;   // копия едет вместе со склоном
    const made = top.map(o => { const c = ed.SC.clone(o); moveBy(c, [off, dy, 0]); return c; });
    renderTree(); setSel(made);
  }
  function remove(){ const ed = ED, top = selTop(); if (!top.length) return; pushHist(); for (const o of top) ed.SC.remove(o); select(null); renderTree(); }
  // буфер — в браузере (вставить можно и в другой мир)
  function copySel(cut){
    const ed = ED, top = selTop(); if (!top.length) return;
    const list = ed.SC.serialize(top.flatMap(o => [o, ...ed.SC.descendants(o)]));
    try { localStorage.setItem('d37_s3_clip', JSON.stringify({ t: Date.now(), roots: top.map(o => o.id), list })); } catch (e) { msg('Не хватило места для копии', false); return; }
    if (cut) { pushHist(); for (const o of top) ed.SC.remove(o); select(null); renderTree(); msg(`✂ Вырезано: ${top.length}`); }
    else msg(`📋 Скопировано: ${top.length}`);
  }
  function paste(){
    const ed = ED; let clip = null;
    try { clip = JSON.parse(localStorage.getItem('d37_s3_clip') || 'null'); } catch (e) {}
    if (!Array.isArray(clip?.list) || !clip.list.length) { msg('Буфер пуст — сначала Ctrl+C', false); return; }
    pushHist();
    const map = new Map(), made = [], off = (ed.G.snap || 1) * 2;
    const c0 = clip.list.find(d => Array.isArray(d?.pos)), dy = c0 ? landShift(c0.pos[0], c0.pos[2], c0.pos[0] + off, c0.pos[2]) : 0;   // вся вставка едет вместе со склоном, её форма цела
    for (const d of clip.list.slice(0, 3000)) {
      if (!d || !ed.SC.DEF[d.cls]) continue;
      const props = { ...d }; if (Array.isArray(props.pos)) props.pos = [props.pos[0] + off, props.pos[1] + dy, props.pos[2]];
      let o; try { o = ed.SC.add(d.cls, props, d.parent && map.get(d.parent) ? map.get(d.parent) : null); } catch (e) { continue; }
      map.set(d.id, o); if (clip.roots?.includes(d.id)) made.push(o);
    }
    renderTree(); setSel(made); msg(`📋 Вставлено: ${made.length}`);
  }
  function groupSel(){
    const ed = ED, top = selTop(); if (!top.length) return;
    pushHist();
    const par = top[0].parent ? ed.SC.get(top[0].parent) : null, m = ed.SC.add('Model', { name: 'Модель' }, par);
    for (const o of top) ed.SC.reparent(o, m);
    renderTree(); select(m); msg('📦 Сгруппировано (Ctrl+U — разгруппировать)');
  }
  function ungroupSel(){
    const ed = ED, m = ed.sel; if (m?.cls !== 'Model') return;
    pushHist();
    const par = m.parent ? ed.SC.get(m.parent) : null, kids = ed.SC.children(m);
    for (const k of kids) ed.SC.reparent(k, par);
    ed.SC.remove(m);
    renderTree(); setSel(kids.filter(k => k.cls !== 'Script'));
  }

  // ═══ Ввод в редакторе ═══
  function wire(){
    const ed = ED, q = ed.q, box = ed.box, view = q('.s3-view'), canvas = ed.R.r.domElement, T = ed.R.T;
    // кнопки
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-a],[data-tool],[data-panel],[data-b],[data-m]'); if (!b || !box.contains(b)) return;
      if (b.dataset.tool) { setTool(b.dataset.tool); return; }
      if (b.dataset.panel) { setPanel(ed.panel === b.dataset.panel ? 'props' : b.dataset.panel); return; }
      if (b.dataset.b) { setBottom(b.dataset.b); return; }
      if (b.dataset.m) { menuAct(b.dataset.m); return; }
      act(b.dataset.a, b);
    });
    q('.s3-snap').onchange = e => { ed.G.snap = +e.target.value; };
    q('.s3-rsnap').onchange = e => { ed.G.rsnap = +e.target.value; };
    q('.s3-name').onchange = () => markDirty();
    q('.s3-ex').onchange = e => { const i = e.target.value; e.target.value = ''; if (i === '') return; const ex = langOf(ed.codeFor).examples?.[+i]; if (!ex) return; const ta = q('.s3-ta'); if (ta.value.trim() && !confirm('Заменить код примером?')) return; ta.value = ex[1]; codeChanged(); };
    q('.s3-lang').onchange = e => { const o = ed.codeFor && ed.SC.get(ed.codeFor.id); if (o) setLang(o, e.target.value); };
    const ta = q('.s3-ta');
    ta.addEventListener('input', () => codeChanged());
    ta.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end'); codeChanged(); } e.stopPropagation(); });
    // клавиатура
    ed.kd = e => {
      if (!ED || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
      const k = e.code, ctrl = e.ctrlKey || e.metaKey;
      if (ed.playing) return;
      if (extAny('key', e)) { e.preventDefault(); return; }   // клавиши расширений (виды, массив, «на землю»…) — раньше студии
      if (ctrl && k === 'KeyZ') { e.preventDefault(); undo(e.shiftKey); return; }
      if (ctrl && k === 'KeyY') { e.preventDefault(); undo(true); return; }
      if (ctrl && k === 'KeyD') { e.preventDefault(); duplicate(); return; }
      if (ctrl && k === 'KeyC') { e.preventDefault(); copySel(false); return; }
      if (ctrl && k === 'KeyX') { e.preventDefault(); copySel(true); return; }
      if (ctrl && k === 'KeyV') { e.preventDefault(); paste(); return; }
      if (ctrl && k === 'KeyG') { e.preventDefault(); if (e.shiftKey) ungroupSel(); else groupSel(); return; }
      if (ctrl && k === 'KeyU') { e.preventDefault(); ungroupSel(); return; }
      if (ctrl && k === 'KeyA') { e.preventDefault(); setSel(ed.SC.children(null).filter(o => o.cls !== 'Script' && !o.locked)); return; }
      if (ctrl && k === 'KeyS') { e.preventDefault(); save(); return; }
      if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); remove(); return; }
      if (k === 'Digit1') setTool('select'); else if (k === 'Digit2') setTool('move'); else if (k === 'Digit3') setTool('scale'); else if (k === 'Digit4') setTool('rotate');
      else if (k === 'KeyF') { if (!extAny('focus')) focusSel(); }   // studio-eng S3: F — камерой движка, если она есть
      else if (k === 'Escape') { closeMenu(); select(null); }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) { ed.keys.add(k); e.preventDefault(); }
    };
    ed.ku = e => ed.keys.delete(e.code);
    window.addEventListener('keydown', ed.kd, true); window.addEventListener('keyup', ed.ku, true);
    window.addEventListener('blur', ed.blur = () => ed.keys.clear());
    // мышь и пальцы по 3D-виду
    const ptrs = new Map();
    const rayAt = (x, y) => { const b = canvas.getBoundingClientRect(); ed.ray.setFromCamera(new T.Vector2((x - b.left) / b.width * 2 - 1, -((y - b.top) / b.height) * 2 + 1), ed.R.camera); return ed.ray; };
    ed.rayAt = rayAt; ed.dragPart = dragPart;   // для расширений (STUDIO_API.core)
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    // файл модели перетащили в окно — загрузить
    view.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
    view.addEventListener('drop', e => { const fs = [...(e.dataTransfer?.files || [])]; if (!fs.length) return; e.preventDefault(); if (fs.some(f => /\.(glb|gltf|obj|fbx)$/i.test(f.name))) uploadModel(fs); else msg('Перетащи файл модели: .glb, .gltf или .obj', false); });
    canvas.addEventListener('pointerdown', e => {
      if (ed.playing) return;
      closeMenu();
      if (extAny('pointer', 'down', e)) return;   // пальцы (studio3d-touch.js), сдвиг вида «сверху» (studio3d-tools.js)
      try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
      const p = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, btn: e.button, type: e.pointerType, moved: false, mode: null };
      ptrs.set(e.pointerId, p);
      if (ptrs.size === 2) { for (const o of ptrs.values()) o.mode = 'cam2'; return; }
      if (e.button === 2 || e.button === 1) { p.mode = 'look'; return; }
      const ray = rayAt(e.clientX, e.clientY);
      if (ed.panel === 'terrain' && ed.TR.enabled) { p.mode = 'brush'; ed.brushOn = true; ed.brushStart = true; return; }
      if (ed.G.down(ray)) { p.mode = 'gizmo'; pushHist('drag'); return; }
      const hit = pickAt(ray, e.altKey);
      p.hit = hit; p.add = e.ctrlKey || e.shiftKey || e.metaKey;
      p.mode = hit && hit.obj === ed.sel && ed.selSet.size <= 1 && !p.add && ed.tool === 'move' && ed.sel.cls !== 'Model' ? 'dragPart' : e.pointerType === 'touch' ? 'look' : 'click';
    });
    canvas.addEventListener('pointermove', e => {
      if (!ed.playing && extAny('pointer', 'move', e)) return;
      const p = ptrs.get(e.pointerId);
      const ray = rayAt(e.clientX, e.clientY);
      if (!p) { if (!ed.playing) { ed.G.hover(ray); brushCursor(ray); } return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (Math.hypot(p.x - p.sx, p.y - p.sy) > 5) p.moved = true;
      if (p.mode === 'look' || (p.mode === 'click' && p.moved && p.type === 'mouse' && false)) { ed.cam.yaw -= dx * .005; ed.cam.pitch = Math.max(-1.45, Math.min(1.45, ed.cam.pitch + dy * .005)); return; }
      if (p.mode === 'cam2') {   // два пальца: сдвиг и приближение
        const all = [...ptrs.values()]; if (all.length < 2) return;
        const d = Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y);
        if (ed.pinch) flyMove(0, 0, (d - ed.pinch) * .06);
        ed.pinch = d;
        flyMove(-dx * .02, dy * .02, 0);
        return;
      }
      if (p.mode === 'gizmo') { const r = ed.G.drag(ray); if (r && ed.sel) applyTransform(r); return; }
      if (p.mode === 'brush') { brushCursor(ray); return; }
      if (p.mode === 'dragPart' && p.moved) dragPart(ray, p);
    });
    const up = e => {
      if (!ed.playing && extAny('pointer', 'up', e)) return;
      const p = ptrs.get(e.pointerId); if (!p) return;
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) ed.pinch = 0;
      if (p.mode === 'gizmo') { if (!ed.G.up()) ed.hist.pop(); else tutStep('move'); ext('dragEnd'); renderProps(); updateGizmo(); return; }
      // studio-eng: ПКМ без поворота камеры — меню у мыши (копия, удалить, цвет, свойства, группа, 🔒…; studio3d-touch.js)
      if (CTX_RMB && p.mode === 'look' && p.btn === 2 && !p.moved && e.type === 'pointerup') {
        const hit = pickAt(rayAt(e.clientX, e.clientY), e.altKey);
        if (hit && !ed.selSet.has(hit.obj)) { select(hit.obj); renderTree(); }
        extAny('ctxMenu', e.clientX, e.clientY, !!hit);
        return;
      }
      if (p.mode === 'brush') { ed.brushOn = false; ext('brushUp'); markDirty(); return; }
      if (p.mode === 'dragPart') { if (p.moved) { ext('dragEnd'); renderProps(); updateGizmo(); } else select(p.hit.obj); return; }
      if ((p.mode === 'click' || (p.mode === 'look' && p.type === 'touch')) && !p.moved && e.type === 'pointerup') { if (p.hit || !p.add) select(p.hit ? p.hit.obj : null, p.add); renderTree(); }
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    // studio-eng S3: двойной щелчок — камера к точке под мышью (камера движка; без неё — ничего, как было)
    canvas.addEventListener('dblclick', e => { if (ed.playing) return; if (extAny('dblclick', e)) e.preventDefault(); });
    canvas.addEventListener('wheel', e => { if (ed.playing) return; e.preventDefault(); const held = [...ptrs.values()].filter(p => p.mode === 'look' && p.type === 'mouse'); if (held.length) { for (const p of held) p.moved = true;   /* крутили скорость — не щелчок: меню по отпусканию не нужно */ setFlySpeed((ed.flySpeed || FLY.def) * (e.deltaY > 0 ? .8 : 1.25)); return; } if (extAny('wheel', e)) return; if (ed.panel === 'terrain' && e.shiftKey) { ed.brush.r = Math.max(2, Math.min(30, ed.brush.r * (e.deltaY > 0 ? .9 : 1.1))); renderProps(); return; } flyMove(0, 0, e.deltaY > 0 ? -2.5 : 2.5); }, { passive: false });
    // тащим деталь по поверхностям (как в Roblox)
    function dragPart(ray, p){
      const o = ed.sel; if (!o?.pos) return;
      if (!p.started) { pushHist('drag'); p.started = true; }
      if (extAny('dragPart', o, ray)) { updateGizmo(); return; }   // «🧲 на поверхность» — со стенами и поворотом (studio3d-tools.js)
      const meshes = [];
      for (const x of ed.SC.all()) if (x._mesh && x !== o) meshes.push(x._mesh);
      if (ed.TR.enabled) meshes.push(ed.TR.mesh); else meshes.push(ed.ground);
      const hs = ray.intersectObjects(meshes, true);
      const h = hs.find(x => { let n = x.object; while (n && !n.userData.oid && !n.userData.terrain && n !== ed.ground) n = n.parent; return !n || n.userData.oid !== o.id; });
      if (!h) return;
      const nrm = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new T.Vector3(0, 1, 0);
      const bb = ed.SC.box(o), half = bb.isEmpty() ? new T.Vector3(.5, .5, .5) : bb.getSize(new T.Vector3()).multiplyScalar(.5);
      const s = ed.G.snap || 0, sn = v => s ? Math.round(v / s) * s : v;
      let x = sn(h.point.x), y = h.point.y, z = sn(h.point.z);
      const off = o.pos[1] - (bb.isEmpty() ? o.pos[1] : bb.min.y);   // от низа до центра
      if (nrm.y > .6) y = h.point.y + off;
      else { x = h.point.x + nrm.x * half.x; z = h.point.z + nrm.z * half.z; y = Math.max(h.point.y, o.pos[1]); }
      ed.SC.set(o, 'pos', [+x.toFixed(3), +y.toFixed(3), +z.toFixed(3)]);
      updateGizmo();
    }
  }
  // сдвиг и поворот вокруг вертикали — для группы выбранных
  function moveBy(o, d){
    const SC = ED.SC;
    if (o.cls === 'Model') { const pv = SC.pivot(o); SC.set(o, 'pos', [pv[0] + d[0], pv[1] + d[1], pv[2] + d[2]]); }
    else if (o.pos) SC.set(o, 'pos', [o.pos[0] + d[0], o.pos[1] + d[1], o.pos[2] + d[2]].map(v => +v.toFixed(4)));
  }
  function turnAround(o, c, dy){
    const SC = ED.SC, a = dy * DEG, ca = Math.cos(a), sa = Math.sin(a);
    const turn = p => [c[0] + (p[0] - c[0]) * ca + (p[2] - c[2]) * sa, p[1], c[2] - (p[0] - c[0]) * sa + (p[2] - c[2]) * ca];
    if (o.cls === 'Model') { const pv = SC.pivot(o), np = turn(pv); SC.set(o, 'rot', [0, (((o._yaw || 0) + dy) % 360 + 360) % 360, 0]); const pv2 = SC.pivot(o); SC.set(o, 'pos', [pv2[0] + np[0] - pv[0], pv2[1], pv2[2] + np[2] - pv[2]]); }
    else if (o.pos) { SC.set(o, 'pos', turn(o.pos).map(v => +v.toFixed(4))); if (o.rot) SC.set(o, 'rot', [o.rot[0], ((o.rot[1] + dy) % 360 + 360) % 360, o.rot[2]]); }
  }
  function applyTransform(r){
    const ed = ED, o = ed.sel, SC = ed.SC;
    if (ed.G.target?.group) {
      const t = ed.G.target, list = selTop();
      if (r.pos) { const d = [0, 1, 2].map(i => r.pos[i] - t.pos[i]); if (d.some(v => Math.abs(v) > 1e-6)) { for (const x of list) moveBy(x, d); t.pos = r.pos.slice(); t.center = t.center.map((v, i) => v + d[i]); } }
      if (r.rot) { let dy = r.rot[1] - (t.rot[1] || 0); dy = ((dy % 360) + 540) % 360 - 180; if (Math.abs(dy) > 1e-6) { for (const x of list) turnAround(x, t.center, dy); t.rot = r.rot.slice(); } }
      const box = new ed.R.T.Box3(); for (const x of list) box.union(SC.box(x)); if (!box.isEmpty()) ed.boxHelper.box.copy(box);
      ed.G.update(); throttleProps(); return;
    }
    if (o.cls === 'Model') { if (r.pos) { const pv = SC.pivot(o), c = ed.G.target.center; SC.set(o, 'pos', [pv[0] + r.pos[0] - ed.G.target.pos[0], pv[1] + r.pos[1] - ed.G.target.pos[1], pv[2] + r.pos[2] - ed.G.target.pos[2]]); ed.G.target.pos = r.pos; ed.G.target.center = [c[0] + r.pos[0] - ed.G.target.pos[0], c[1], c[2]]; }
      if (r.rot) SC.set(o, 'rot', r.rot); }
    else {
      if (r.size) SC.set(o, 'size', r.size);
      if (r.pos) SC.set(o, 'pos', r.pos);
      if (r.rot && o.rot) SC.set(o, 'rot', o.cls === 'Prefab' || o.cls === 'Light' ? [0, r.rot[1], 0] : r.rot);
    }
    const box = SC.box(o); if (!box.isEmpty()) ed.boxHelper.box.copy(box);
    if (o.pos && o.cls !== 'Model') ed.G.target.center = o.pos.slice();
    ed.G.update();
    throttleProps();
  }
  let propsT = 0;
  function throttleProps(){ clearTimeout(propsT); propsT = setTimeout(renderProps, 120); }

  // ── Камера редактора: полёт ──
  function flyMove(dx, dy, dz){
    const c = ED.cam, fx = -Math.sin(c.yaw) * Math.cos(c.pitch), fy = -Math.sin(c.pitch), fz = -Math.cos(c.yaw) * Math.cos(c.pitch), rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
    c.x += rx * dx + fx * dz; c.y += dy + fy * dz; c.z += rz * dx + fz * dz;
  }
  function focusSel(){
    const ed = ED, o = ed.sel; if (!o) return;
    const b = ed.SC.box(o); if (b.isEmpty()) return;
    const c = b.getCenter(new ed.R.T.Vector3()), r = Math.max(3, b.getSize(new ed.R.T.Vector3()).length());
    const cam = ed.cam, fx = -Math.sin(cam.yaw) * Math.cos(cam.pitch), fy = -Math.sin(cam.pitch), fz = -Math.cos(cam.yaw) * Math.cos(cam.pitch);
    cam.x = c.x - fx * r * 1.4; cam.y = c.y - fy * r * 1.4; cam.z = c.z - fz * r * 1.4;
  }
  // Полёт — раз в кадр, а не раз в шаг логики: на экране в 120 и 144 Гц камера идёт ровно, без пропусков. Клавиши и джойстик
  // телефона (ed.stick, studio3d-touch.js: 0…1, запас скорости уже в числах) складываются; скорость одна — ed.flySpeed.
  const FLY = { min: 2, max: 200, def: 20, fast: 3 };
  function flyFrame(dt){
    const ed = ED, k = ed.keys, sp = (ed.flySpeed || FLY.def) * dt, q = (k.has('ShiftLeft') || k.has('ShiftRight')) ? FLY.fast : 1, j = ed.stick;
    const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), s = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), u = (k.has('KeyE') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0);
    const F = f * q + (j?.f || 0), X = s * q + (j?.s || 0), U = u * q + (j?.u || 0);
    if ((F || X || U) && !extAny('editFly', F, X, U, sp)) flyMove(X * sp, U * sp, F * sp);   // вид «сверху/сбоку» — сдвиг, а не полёт (studio3d-tools.js)
  }
  function setFlySpeed(v){ ED.flySpeed = Math.max(FLY.min, Math.min(FLY.max, v)); msg(`Скорость полёта: ${ED.flySpeed < 10 ? ED.flySpeed.toFixed(1).replace('.', ',') : Math.round(ED.flySpeed)}`, true); }
  function editStep(dt){
    const ed = ED; if (!ed || ed.playing) return;
    ext('editStep', dt);   // геймпад (studio3d-pad.js) и др.
    // кисть ландшафта
    if (ed.brushOn && ed.brushPt) {
      const b = ed.brush, opt = { ch: b.ch };
      if (ed.brushStart) { ed.brushTarget = ed.TR.sample(ed.brushPt.x, ed.brushPt.z); ed.brushStart = false; }
      opt.target = ed.brushTarget;
      if (!extAny('brush', b.tool, ed.brushPt.x, ed.brushPt.z, b.r, b.s, dt, opt)) ed.TR.brush(b.tool, ed.brushPt.x, ed.brushPt.z, b.r, b.s, dt, opt);   // studio-eng S4: кисть в движке
    }
  }
  function editFrame(dt){
    const ed = ED; if (!ed || ed.playing) return;
    flyFrame(dt);
    const c = ed.cam, cam = ed.R.camera;
    cam.position.set(c.x, c.y, c.z);
    cam.rotation.set(-c.pitch, c.yaw, 0, 'YXZ');
    ed.G.update();
    // studio-eng S1: картинка — наш движок (studio3d-d37.js): здесь только камера, стрелки и рамка выделения поверх
    if (ed.overlay) { cam.updateMatrixWorld(); ext('editFrame', dt); ed.overlay(dt); return; }
    ed.FX.update(dt);
    ed.NPC.frame(dt, performance.now() / 1000, cam.position);
    window.D37E.models.animate?.(dt, cam);   // модели со скелетом (ближние — каждый кадр, дальние — реже)
    ed.R.update(dt); ed.R.follow(c.x - Math.sin(c.yaw) * 20, c.z - Math.cos(c.yaw) * 20, 0);
    ext('editFrame', dt);   // прицел геймпада, вид «сверху», подсказки… — до кадра
    ed.R.render();
  }
  function brushCursor(ray){
    const ed = ED;
    if (ed.panel !== 'terrain' || !ed.TR.enabled) { ed.TR.cursor(null); ed.brushPt = null; return; }
    const o = ray.ray.origin, d = ray.ray.direction, h = ed.ph.raycast(o.x, o.y, o.z, d.x, d.y, d.z, 400, c => !c.data?.part);
    if (!h) { ed.TR.cursor(null); ed.brushPt = null; return; }
    ed.brushPt = { x: h.x, z: h.z };
    ed.TR.cursor(h.x, h.z, ed.brush.r);
  }

  // ═══ Меню ═══
  function openMenu(kind, btn){
    const ed = ED, m = ed.q('.s3-menu'), SC = ed.SC;
    let html = '';
    if (kind === 'part') html = SC.SHAPES.map(([k, n, i]) => `<button type="button" data-m="part:${k}">${i} ${n}</button>`).join('') + '<hr><button type="button" data-m="spawn">📍 Точка появления</button><button type="button" data-m="light">💡 Свет (лампа)</button><button type="button" data-m="model">📦 Модель (группа)</button><div class="s3-mh">✨ Эффекты (в выбранную деталь)</div>' + Object.entries(window.D37E.fx.KINDS).map(([k, K]) => `<button type="button" data-m="fx:${k}">${K.icon} ${K.name}</button>`).join('')
      + '<div class="s3-mh">🧍 Персонажи (NPC)</div>' + Object.entries(NPC_PRESETS).map(([k, p]) => `<button type="button" data-m="npc:${k}">${p.icon} ${p.name}</button>`).join('');
    else if (kind === 'prefab') html = SC.PREFABS.map(([k, n, i]) => `<button type="button" data-m="prefab:${k}">${i} ${n}</button>`).join('');
    else if (kind === 'mod') {
      html = '<div class="s3-mh">🛡 Модели на проверке</div><div class="s3-mlist"><small class="s3-mh">Загрузка…</small></div><p class="s3-note s3-mnote">👁 — вставить в этот мир и посмотреть. ✅ — видят все. ⛔ — заблокировать.</p>';
      sb()?.from('ugc_models').select('id,name,tris,bytes,author,created_at,profiles(nick)').eq('status', 'review').order('created_at').limit(40).then(({ data }) => {
        const box = m.querySelector('.s3-mlist'); if (!box) return;
        box.innerHTML = data?.length ? data.map(x => `<div class="s3-mrow" data-mid="${esc(x.id)}"><button type="button" data-m="mview:${esc(x.id)}:${esc(x.author)}">👁 ${esc(x.name)} <small>👤 ${esc(x.profiles?.nick || '?')} · ${(x.tris || 0).toLocaleString('ru')} тр.</small></button><button type="button" data-m="mok:${esc(x.id)}" title="Одобрить">✅</button><button type="button" data-m="mban:${esc(x.id)}" title="Заблокировать">⛔</button></div>`).join('') : '<small class="s3-mh">Очередь пуста 🎉</small>';
      }, () => {});
    }
    else if (kind === 'models') {
      html = '<button type="button" data-m="mupload">⬆ Загрузить модель (.glb, .gltf, .obj)</button><div class="s3-mh">🔒 Мои модели — видно только тебе</div><div class="s3-mlist"><small class="s3-mh">Загрузка…</small></div>'
        + '<p class="s3-note s3-mnote">Модель хранится в этом браузере. Можно перетащить файл прямо в окно. Из Blender — File → Export → glTF 2.0 (.glb).</p>';
      window.D37E.models.list().then(list => {
        const box = m.querySelector('.s3-mlist'); if (!box) return;
        box.innerHTML = list.length ? list.slice(0, 40).map(x => `<div class="s3-mrow"><button type="button" data-m="minsert:${esc(x.id)}">🧩 ${esc(x.name)} <small>${x.tris.toLocaleString('ru')} тр. · ${Math.max(1, Math.round(x.bytes / 1024))} КБ</small></button><button type="button" data-m="mdel:${esc(x.id)}" title="Удалить">🗑</button></div>`).join('') : '<small class="s3-mh">Пока нет — загрузи первую</small>';
      });
    }
    else if (kind === 'file') {
      const list = store.index();
      html = `<button type="button" data-m="save">💾 Сохранить (Ctrl+S)</button><div class="s3-mh">Новый мир</div><button type="button" data-m="new:grass">🌿 Площадка с травой</button><button type="button" data-m="new:empty">⬜ Пустой (основание)</button><button type="button" data-m="new:obby">🏃 Обби (паркур) со скриптами</button><button type="button" data-m="new:island">🏝 Остров (холмы и вода)</button><button type="button" data-m="new:camp">🏕 Лагерь у костра (ночь)</button><button type="button" data-m="new:winter">❄️ Зимний лес</button>`
        + (list.length ? `<div class="s3-mh">Мои миры</div>${list.slice(0, 12).map(x => `<div class="s3-mrow"><button type="button" data-m="open:${esc(x.id)}">${x.id === ed.placeId ? '▸ ' : ''}${esc(x.name)} <small>${x.n} об.</small></button><button type="button" data-m="del:${esc(x.id)}" title="Удалить">🗑</button></div>`).join('')}` : '')
        + '<div class="s3-mh">Файл</div><button type="button" data-m="export">⬇ Выгрузить в файл</button><button type="button" data-m="import">⬆ Загрузить из файла</button>';
    }
    html = extReduce('menuHtml', html, kind);   // свои пункты расширений (камеры и зоны, заготовки режимов…)
    m.innerHTML = html;
    m.dataset.kind = kind;
    const b = btn.getBoundingClientRect(), bb = ed.box.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(bb.width - 230, b.left - bb.left)) + 'px'; m.style.top = (b.bottom - bb.top + 4) + 'px';
    m.hidden = false;
  }
  function closeMenu(){ const m = ED?.q('.s3-menu'); if (m) m.hidden = true; moreMenu(null); }
  // «Ещё»: кнопки расширений списком (кладут себя в .s3-ext сами); null — закрыть. Щелчок по любой из них закрывает список
  function moreMenu(b){
    const d = ED?.q('.s3-extdd'); if (!d) return;
    const on = !!b && !d.classList.contains('on'), l = d.querySelector('.s3-ext'), bt = d.querySelector('[data-a="more"]');
    if (on) { const r = bt.getBoundingClientRect(), o = ED.box.getBoundingClientRect(); ED.q('.s3-menu').hidden = true; l.style.top = Math.round(r.bottom + 6) + 'px'; l.style.left = Math.round(Math.min(r.left, o.right - 268)) + 'px'; }
    d.classList.toggle('on', on); bt.setAttribute('aria-expanded', String(on));
    if (on) {
      l.onclick = () => setTimeout(() => moreMenu(null), 0);
      ED.box.addEventListener('pointerdown', function off(e){ if (d.contains(e.target)) return; ED?.box?.removeEventListener('pointerdown', off, true); if (d.isConnected && d.classList.contains('on')) moreMenu(null); }, true);
    }
  }

  // ═══ Сервер (ugc.sql): выложить мир и свои модели, открыть чужой мир ═══
  const sb = () => (typeof sbClient !== 'undefined' && sbClient) || null;
  const me = () => { try { return (typeof currentUser !== 'undefined' && currentUser) || null; } catch (e) { return null; } };
  const isStaff = () => { try { return typeof currentProfile !== 'undefined' && ['admin', 'moderator'].includes(currentProfile?.role); } catch (e) { return false; } };
  const modelPath = (author, id) => `models/${author}/${id}.json`;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function rpc(name, args){
    const c = sb(); if (!c) return null;
    try { const { data, error } = await c.rpc(name, args || {}); if (error) return { ok: false, reason: /PGRST202|Could not find the function/i.test((error.code || '') + ' ' + (error.message || '')) ? 'missing' : 'error', message: error.message }; return data; }
    catch (e) { return null; }
  }
  const WHY = { auth: 'Войди в аккаунт', title: 'Название — от 2 до 60 знаков', data: 'Мир слишком большой для публикации', limit: 'У тебя уже 30 игр и миров — удали ненужные в «Студии игр»',
    too_fast: 'Подожди пару секунд и нажми ещё раз', banned: 'Этот мир заблокирован модератором', not_found: 'Мир не найден', missing: 'Публикация откроется, когда сайт обновится (нужен ugc.sql)' };
  // чужая модель из выложенного мира: только одобренные (или свои/модератору — так решает хранилище)
  async function fetchRemoteModel(id){
    const author = ED?.remoteAuthors?.get(id), c = sb();
    if (!c || !author || !/^[0-9a-f-]{36}$/i.test(author) || !/^[a-z0-9]{6,24}$/.test(id)) return null;
    try { const { data, error } = await c.storage.from('ugc3d').download(modelPath(author, id)); if (error || !data || data.size > 21e6) return null; return JSON.parse(await data.text()); }
    catch (e) { return null; }
  }
  // мои модели в мире (не скачанные чужие)
  async function ownModelsUsed(){
    const out = [];
    for (const id of new Set(ED.SC.all().filter(o => o.cls === 'Mesh' && o.model).map(o => o.model))) { const m = await window.D37E.models.load(id); if (m && !m.foreign) out.push(m); }
    return out;
  }
  async function openPublish(){
    const ed = ED; if (!ed || ed.player) return;
    if (ed.playing) stopPlay();
    if (!me()) { msg('Войди в аккаунт, чтобы выложить мир', false); if (typeof openGlobalAuth === 'function') openGlobalAuth(); return; }
    const own = await ownModelsUsed();
    ed.dlg?.remove();
    const dlg = ed.dlg = document.createElement('div'); dlg.className = 's3-dlg';
    dlg.innerHTML = `<div class="s3-dlg-in"><b>📤 Выложить мир</b>
      <label class="s3-lbl">Название<input type="text" class="s3p-t" maxlength="60" value="${esc(ed.q('.s3-name').value.trim() || 'Мой мир')}"></label>
      <label class="s3-lbl">Описание — что делать в мире<textarea class="s3p-d" maxlength="300" rows="3"></textarea></label>
      <label class="s3-lbl">Значок<input type="text" class="s3p-i" maxlength="4" value="🧱"></label>
      ${window.D37Age ? `<label class="s3-lbl">🎂 Для какого возраста${D37Age.ugc.select(ed.pubAge ?? ed.SC.settings?.age ?? 12, { staff: isStaff(), attr: 'data-s3p-age' })}</label>` : ''}
      <label class="s3-chk"><input type="radio" name="s3p-v" value="link" checked> 🔗 По ссылке — играют те, кому дашь ссылку</label>
      <label class="s3-chk"><input type="radio" name="s3p-v" value="review"> 🌍 В каталог — после проверки модератором</label>
      ${own.length ? `<p class="s3-note">🧩 Своих моделей: ${own.length}. Они уйдут на проверку — пока модератор не одобрит, у других на их месте будет пустая коробка.</p>` : ''}
      ${ed.pubId ? '<p class="s3-note">Мир уже выложен — обновим его по той же ссылке.</p>' : ''}
      <div class="s3-grid2"><button type="button" data-a="pub:go" class="s3-play">📤 Выложить</button><button type="button" data-a="pub:close">Закрыть</button></div>
      <div class="s3-pubres"></div></div>`;
    ed.box.appendChild(dlg);
  }
  async function doPublish(){
    const ed = ED, dlg = ed?.dlg, c = sb(), u = me(), E = window.D37E;
    if (!dlg || !c || !u || ed.publishing) return;
    const res = dlg.querySelector('.s3-pubres'), say = t => { res.innerHTML = t; };
    const title = dlg.querySelector('.s3p-t').value.trim(), descr = dlg.querySelector('.s3p-d').value.trim(), icon = dlg.querySelector('.s3p-i').value.trim() || '🧱';
    const vis = dlg.querySelector('[name="s3p-v"]:checked')?.value === 'review' ? 'review' : 'link';
    if (title.length < 2) { say('Название — от 2 букв'); return; }
    ed.publishing = true; dlg.querySelector('[data-a="pub:go"]').disabled = true;
    try {
      // 1) свои модели — в хранилище (каждая один раз; дальше — проверка модератором)
      const ids = [...new Set(ed.SC.all().filter(o => o.cls === 'Mesh' && o.model).map(o => o.model))], authors = {};
      const known = new Map();
      if (ids.length) { const { data } = await c.from('ugc_models').select('id,author,status').in('id', ids); for (const r of data || []) known.set(r.id, r); }
      let n = 0, uploaded = 0;
      for (const id of ids) {
        const r = known.get(id);
        if (r) { authors[id] = r.author; continue; }
        const m = await E.models.load(id);
        if (!m || m.foreign) { const au = ed.remoteAuthors.get(id); if (au) authors[id] = au; continue; }
        if (uploaded) await sleep(2100);   // сервер: не чаще раза в 2 с
        say(`🧩 Загружаю модели: ${++n}…`);
        const blob = new Blob([JSON.stringify(await E.models.pack(m))], { type: 'application/json' });
        if (blob.size > 20e6) throw new Error(`Модель «${m.name}» слишком большая для сайта (до 20 МБ)`);
        const up = await c.storage.from('ugc3d').upload(modelPath(u.id, id), blob, { contentType: 'application/json', upsert: false });
        if (up.error && !/exist|duplicate/i.test(up.error.message || '')) throw new Error('Модель не загрузилась: ' + (up.error.message || 'ошибка'));
        const s = await rpc('ugc_model_save', { p_id: id, p_name: m.name, p_tris: m.tris, p_bytes: blob.size });
        if (!s?.ok) throw new Error(s?.reason === 'limit' ? 'Слишком много моделей (до 60)' : WHY[s?.reason] || 'Модель не записалась');
        authors[id] = u.id; uploaded++;
      }
      // 2) мир
      say('🧱 Сохраняю мир…');
      const d = await snapshot(); delete d.cam; delete d.pub; d.models = authors;
      if (JSON.stringify(d).length > 880000) throw new Error('Мир слишком большой для публикации — убери лишние детали или выключи ландшафт');
      const r = await rpc('ugc_save', { p_id: ed.pubId || null, p_title: title, p_descr: descr, p_icon: icon, p_kind: 'place', p_tpl: null, p_data: d, p_html: null });
      if (!r?.ok) { if (r?.reason === 'not_found' && ed.pubId) { ed.pubId = null; throw new Error('Старый выложенный мир удалён — нажми ещё раз, выложим заново'); } throw new Error(WHY[r?.reason] || 'Не получилось сохранить мир'); }
      if (ED !== ed) return;
      ed.pubId = r.id; ed.dirty = true; save(true);
      const st = await rpc('ugc_status', { p_id: r.id, p_status: vis });
      // 🎂 возрастная метка мира (age.sql; автор — до 16+, модератор может поменять). Нет age.sql — молча без метки
      const ageSel = dlg.querySelector('[data-s3p-age]');
      let ageNote = '';
      if (ageSel && window.D37Age) {
        const ar = await D37Age.ugc.set('ugc', r.id, +ageSel.value);
        if (ar?.ok) ed.pubAge = +ageSel.value; else if (ar?.reason !== 'missing') ageNote = ' ' + D37Age.ugc.err(ar) + '.';
      }
      ed.pubLink = `${location.origin}/g/${r.id}`;
      say(`✅ Выложено!${st?.status === 'review' ? ' В каталог попадёт после проверки модератором.' : ''}${uploaded ? ` Моделей на проверке: ${uploaded}.` : ''}${esc(ageNote)}<br><a href="${esc(ed.pubLink)}" target="_blank" rel="noopener">${esc(ed.pubLink)}</a> <button type="button" data-a="pub:copy">📋 Скопировать</button>`);
      print(`📤 Мир выложен: ${ed.pubLink}`, 'sys');
    } catch (e) { say('❌ ' + esc(e.message || e)); }
    finally { ed.publishing = false; const b = dlg.querySelector('[data-a="pub:go"]'); if (b) b.disabled = false; }
  }
  // ═══ Режим игрока: чужой мир по ссылке (#/games/studio3d/play/<id>) ═══
  async function openPublished(id){
    const ed = ED, c = sb();
    ed.player = { id, row: null };
    const fail = t => { const L = document.createElement('div'); L.className = 's3-loading'; L.innerHTML = t; ed.box.appendChild(L); };
    if (!c) { fail('Не получилось открыть мир — обнови страницу'); return; }
    let row = null;
    try { ({ data: row } = await c.from('ugc_games').select('id,title,icon,descr,kind,data,status,author,plays,likes,profiles!ugc_games_author_fkey(nick)').eq('id', id).maybeSingle()); } catch (e) {}
    if (ED !== ed) return;
    if (!row || row.kind !== 'place' || !Array.isArray(row.data?.objects)) { fail('Мир не найден или скрыт автором.<br><a href="#/games/studio">Другие миры и игры</a>'); return; }
    // Возраст (js/core/age.js): чужой мир не по возрасту — «обложка» вместо мира (метка age_rating — отдельно: до age.sql колонки нет)
    const AG = window.D37Age;
    if (AG && !(me() && row.author === me().id)) {
      let ar = null;
      try { const { data: a, error } = await c.from('ugc_games').select('age_rating').eq('id', id).maybeSingle(); if (!error) ar = a?.age_rating; } catch (e) {}
      if (ED !== ed) return;
      const n = AG.ugc.age(ar);
      if (!AG.canOpen(n)) {
        const L = document.createElement('div'); L.className = 's3-loading s3-agec'; ed.box.appendChild(L);
        AG.cover(L, n, { why: AG.ugc.WHY, title: row.title, back: '#/games/studio', onOpen: () => { L.remove(); if (ED === ed) openPublished(id); } });
        return;
      }
    }
    ed.player.row = row;
    const d = row.data;
    for (const [mid, au] of Object.entries(d.models || {}).slice(0, 200)) if (typeof au === 'string') ed.remoteAuthors.set(mid, au);
    // больше 40 ламп — дальше без света (иначе слабые компьютеры не потянут)
    let lights = 0; d.objects = d.objects.filter(o => o && (o.cls !== 'Light' || ++lights <= 40));
    await openPlace('pub-' + id, d);
    if (ED !== ed) return;
    const nm = ed.q('.s3-name'); nm.value = row.title; nm.readOnly = true;
    renderPInfo();
    rpc('ugc_play', { p_id: id });
    // ссылка с кодом комнаты: мир уже здесь, а кто хозяин — решит комната (до того скрипты не запускаем)
    if (ed.roomCode) { startPlay({ wait: true }); mpOpen(ed.roomCode, 'play', { pre: true }); }
    else startPlay();
  }
  function renderPInfo(){
    const ed = ED, row = ed?.player?.row, box = ed?.q('.s3-pinfo'); if (!row || !box) return;
    box.hidden = false;
    box.innerHTML = `<a href="#/profile/${esc(row.author)}" target="_blank">👤 ${esc(row.profiles?.nick || 'игрок')}</a><button type="button" data-a="like" title="Нравится">❤️ <b>${row.likes || 0}</b></button>`
      + (ed.mp ? '' : '<button type="button" data-a="mp:start" title="Создать комнату и позвать друзей по ссылке (до 8 игроков)">👥<span> Играть с друзьями</span></button>');
  }
  async function likePlace(){
    const ed = ED, row = ed?.player?.row; if (!row) return;
    if (!me()) {
      // AUTH_SOCIAL: окно входа, после входа ❤ поставится сам (js/features/auth-intent.js; обработчик place_like внизу файла)
      if (window.D37Intent?.ON) { window.D37Intent.need('place_like', { id: row.id }, { label: 'Войди — и ❤ миру поставится сам' }); return; }
      msg('Войди, чтобы ставить ❤️', false); if (typeof openGlobalAuth === 'function') openGlobalAuth(); return;
    }
    const r = await rpc('ugc_like', { p_id: row.id });
    if (r?.ok) { row.likes = r.likes; renderPInfo(); msg(r.liked ? '❤️ Нравится' : 'Убрал ❤️', true); }
  }

  // ═══ Свои модели: загрузка → «компиляция» (model.js) → хранилище браузера → в мир ═══
  function pickModel(){
    const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true;
    inp.accept = '.glb,.gltf,.obj,.mtl,.bin,.png,.jpg,.jpeg,.webp,.fbx';
    inp.onchange = () => { if (inp.files?.length) uploadModel([...inp.files]); };
    inp.click();
  }
  const STEP = { read: '📖 Читаю файл…', check: '🔍 Проверяю и собираю модель…', tex: '🖼 Сжимаю текстуры…', done: '✅ Готово' };
  async function uploadModel(files){
    const ed = ED; if (!ed || ed.playing || ed.busy) return;
    const busy = document.createElement('div'); busy.className = 's3-busy'; busy.innerHTML = '<b>⚙️ Компиляция модели</b><span>📖 Читаю файл…</span>';
    ed.q('.s3-view').appendChild(busy); ed.busy = true;
    try {
      const model = await window.D37E.models.compile(files, { onStep: s => { busy.querySelector('span').textContent = STEP[s] || s; } });
      await window.D37E.models.save(model);
      print(`🧩 «${model.name}»: ${model.tris.toLocaleString('ru')} треугольников, текстур: ${model.tex.filter(Boolean).length}, ${Math.max(1, Math.round(model.bytes / 1024))} КБ${model.fitted ? ' — размер подогнан' : ''}. Видно только тебе`, 'sys');
      if (ED === ed) insertModel(model.id);
    } catch (e) {
      const t = e && e.user ? e.message : 'Не получилось открыть модель: ' + (e && e.message || e);
      print('❌ ' + t, 'err'); if (ED === ed) { setBottom('out'); msg('❌ ' + t, false); }
    } finally { busy.remove(); ed.busy = false; }
  }
  async function insertModel(id){
    const m = await window.D37E.models.load(id); if (!m || !ED) return;
    insert('Mesh', { model: id, name: m.name, size: m.size.slice() });
  }
  // в файл мира — все модели, что стоят в мире
  async function packModels(){
    const out = {}, ids = new Set(ED.SC.all().filter(o => o.cls === 'Mesh' && o.model).map(o => o.model));
    for (const id of ids) { const m = await window.D37E.models.load(id); if (m) out[id] = await window.D37E.models.pack(m); }
    return out;
  }
  async function unpackModels(list){
    if (!list || typeof list !== 'object') return;
    for (const pm of Object.values(list).slice(0, 50)) { const m = window.D37E.models.unpack(pm); if (m && !(await window.D37E.models.load(m.id))) await window.D37E.models.save(m).catch(() => {}); }
  }
  async function menuAct(a){
    const ed = ED; closeMenu();
    if (extAny('menu', a)) return;   // пункты меню расширений
    const [k, v, w] = a.split(':');
    if (k === 'part') insert('Part', { shape: v, size: v === 'ball' ? [2, 2, 2] : v === 'cyl' ? [2, 2, 2] : v === 'wedge' ? [4, 2, 4] : [4, 1, 2], name: { block: 'Деталь', ball: 'Шар', cyl: 'Цилиндр', wedge: 'Клин' }[v] });
    else if (k === 'spawn') insert('Spawn');
    else if (k === 'npc') { const p = NPC_PRESETS[v]; if (!p) return; const { icon, ...props } = p; insert('NPC', { ...props, seed: Math.random().toString(36).slice(2, 8) }); }
    else if (k === 'fx') {
      const K = window.D37E.fx.KINDS[v]; if (!K) return;
      const par = ed.sel && ['Part', 'Mesh', 'Spawn', 'Prefab'].includes(ed.sel.cls) ? ed.sel : null, p = insertPoint();
      pushHist();
      const o = ed.SC.add('Effect', { kind: v, name: K.name, pos: par ? par.pos.slice() : [p[0], +(p[1] + .5).toFixed(3), p[2]] }, par);
      renderTree(); select(o);
    }
    else if (k === 'light') insert('Light');
    else if (k === 'model') insert('Model');
    else if (k === 'prefab') insert('Prefab', { kind: v, name: ed.SC.PREFABS.find(p => p[0] === v)?.[1] || 'Предмет' });
    else if (k === 'mupload') pickModel();
    else if (k === 'mview') { if (w) ed.remoteAuthors.set(v, w); const m = await window.D37E.models.load(v); if (m) insertModel(v); else msg('Модель не загрузилась', false); }
    else if (k === 'mok' || k === 'mban') { const r = await rpc('ugc_model_review', { p_id: v, p_status: k === 'mok' ? 'public' : 'banned' }); msg(r?.ok ? (k === 'mok' ? '✅ Модель одобрена' : '⛔ Модель заблокирована') : 'Не получилось', !!r?.ok); }
    else if (k === 'minsert') insertModel(v);
    else if (k === 'mdel') {
      const used = ed.SC.all().filter(o => o.cls === 'Mesh' && o.model === v).length;
      if (!confirm(used ? `Модель стоит в этом мире ${used} раз. Удалить её из браузера? В мире останутся пустые коробки.` : 'Удалить модель из браузера?')) return;
      await window.D37E.models.remove(v); for (const o of ed.SC.all()) if (o.cls === 'Mesh' && o.model === v) ed.SC.set(o, 'model', v, true); msg('Модель удалена');
    }
    else if (k === 'save') save();
    else if (k === 'new') { if (ed.dirty) await save(true); template(ed.SC, ed.TR, v); ed.placeId = newId(); ed.q('.s3-name').value = tplName(v); ed.ground.visible = !ed.TR.enabled; ed.hist = []; ed.fut = []; select(null); renderTree(); await save(true); msg('Новый мир создан', true); }
    else if (k === 'open') { if (ed.dirty) await save(true); const d = store.load(v); if (d) { await openPlace(v, d); msg('Открыт: ' + (d.name || 'мир'), true); } }
    else if (k === 'del') { if (v === ed.placeId) { msg('Сначала открой другой мир', false); return; } if (confirm('Удалить мир из браузера навсегда?')) { store.remove(v); msg('Удалено'); } }
    else if (k === 'export') { const d = await snapshot(); d.models = await packModels(); const blob = new Blob([JSON.stringify(d)], { type: 'application/json' }); const a2 = document.createElement('a'); a2.href = URL.createObjectURL(blob); a2.download = (d.name || 'мир').replace(/[^\p{L}\p{N} _-]/gu, '') + '.d37world.json'; a2.click(); setTimeout(() => URL.revokeObjectURL(a2.href), 4000); }
    else if (k === 'import') {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
      inp.onchange = async () => { const f = inp.files?.[0]; if (!f) return; if (f.size > 40e6) { msg('Файл слишком большой', false); return; } try { const d = JSON.parse(await f.text()); if (!Array.isArray(d.objects)) throw 0; if (ed.dirty) await save(true); await unpackModels(d.models); delete d.models; await openPlace(newId(), d); await save(true); msg('Мир загружен', true); } catch (e) { msg('Это не файл мира', false); } };
      inp.click();
    }
  }
  function act(a, b){
    const ed = ED;
    if (extAny('act', a, b)) return;   // кнопки расширений (data-a)
    if (a === 'more') { moreMenu(b); return; }
    if (a.startsWith('menu:')) { const m = ed.q('.s3-menu'); if (!m.hidden && ed.menuFor === a) { closeMenu(); return; } ed.menuFor = a; openMenu(a.slice(5), b); return; }
    if (a === 'exit') { exitStudio(); return; }
    if (a === 'e2menu') { s3Menu(); return; }
    if (a === 'undo') undo(false); else if (a === 'redo') undo(true);
    else if (a === 'add:Script') insert('Script');
    else if (a === 'play') {
      if (ed.mp && ed.playing && ed.player) { if (ed.playing.role !== 'wait') respawn(); return; }   // по сети «Заново» — только себе: мир общий
      if (ed.player) { if (ed.playing) stopPlay(); if (ed.player.row) startPlay(); } else if (ed.playing) stopPlay(); else startPlay();
    }
    else if (a === 'mp:start') mpStart();
    else if (a === 'mp:test') mpTest();
    else if (a === 'mp:link') mpCopyLink();
    else if (a === 'mp:tab') { const mp = ed.mp; if (mp) window.open(mpLink(mp), '_blank'); }
    else if (a === 'mp:solo') { if (ed.playId) location.hash = '#/games/studio3d/play/' + ed.playId; }
    else if (a === 'publish') openPublish();
    else if (a === 'tut:x') { ed.q('.s3-tut')?.remove(); ed.tut = null; try { localStorage.setItem('d37_s3_tut', '1'); } catch (e) {} }
    else if (a === 'pub:close') { ed.dlg?.remove(); ed.dlg = null; }
    else if (a === 'pub:go') doPublish();
    else if (a === 'pub:copy') { const L = ed.pubLink ? (window.D37Ref?.wrap || (u => u))(ed.pubLink) : ''; navigator.clipboard?.writeText(L).then(() => msg('Ссылка скопирована', true), () => prompt('Скопируй ссылку:', L)); }
    else if (a === 'like') likePlace();
    else if (a === 'toggleLeft') ed.box.classList.toggle('s3-showL');
    else if (a === 'toggleRight') ed.box.classList.toggle('s3-showR');
    else if (a === 'toggleBottom') { ed.quietB = false; ed.box.classList.toggle('s3-minB'); }
    else if (a === 'ai') { const ta = ed.q('.s3-ta'), L = langOf(ed.codeFor), what = prompt('Что должен делать скрипт? (например: «дверь открывается, когда у игрока 5 монет»)'); if (!what) return; const task = (L.ai || AI_TASK) + what + '\nОтвет — только код скрипта.'; navigator.clipboard?.writeText(task).then(() => { msg('Задание скопировано — вставь в ИИ, а его ответ — сюда', true); ed.q('.s3-ai').hidden = false; }, () => prompt('Скопируй задание:', task)); ta.focus(); }
    else if (a === 'wasm') pickWasm();
    else if (a === 'compile') compileScript();
    else if (a.startsWith('msize:')) { const o = ed.sel, md = o && window.D37E.models.cached(o.model); if (md) { pushHist(); ed.SC.set(o, 'size', a === 'msize:1' ? md.size.slice() : o.size.map(v => +(v * 2).toFixed(3))); updateGizmo(); renderProps(); } }
    else if (a === 'group') groupSel(); else if (a === 'ungroup') ungroupSel();
    else if (a === 'npc:reroll') { if (ed.sel?.cls === 'NPC') { pushHist(); ed.SC.set(ed.sel, 'seed', Math.random().toString(36).slice(2, 8)); if (ed.sel.look !== 'random' && ed.sel.look !== 'me') ed.SC.set(ed.sel, 'look', 'random'); renderProps(); renderTree(); } }
    else if (a === 'dup') duplicate(); else if (a === 'del') remove(); else if (a === 'focus') focusSel();
    else if (a === 'terrain:gen') { if (!confirm('Создать новые холмы? Текущий ландшафт пропадёт.')) return; generateHills(ed.TR, Math.random() * 1e9 | 0); markDirty(); }
    else if (a === 'terrain:flat') { if (!confirm('Сделать землю ровной?')) return; ed.TR.H.fill(0); for (let i = 0; i < ed.TR.n * ed.TR.n; i++) ed.TR.W.set([255, 0, 0, 0], i * 4); ed.TR.brush('smooth', 0, 0, ed.TR.size, 0, 0); markDirty(); }
    else if (a.startsWith('time:')) { ed.R.setLighting({ time: +a.slice(5) }); renderProps(); markDirty(); }
    else if (a.startsWith('btool:')) { ed.brush.tool = a.slice(6); renderProps(); }
    else if (a.startsWith('bch:')) { ed.brush.tool = 'paint'; ed.brush.ch = +a.slice(4); renderProps(); }
    else if (a.startsWith('color:')) { const L = selList().filter(o => o.color !== undefined); if (L.length) { pushHist(); for (const o of L) ed.SC.set(o, 'color', a.slice(6)); renderProps(); } }
    else if (a.startsWith('mat:')) { const L = selList().filter(o => o.mat !== undefined); if (L.length) { pushHist(); for (const o of L) { const m = a.slice(4), c = String(o.color || '').toLowerCase(); /* 28.12: пока цвет детали не меняли руками (он заводской серый или свой у прежнего материала), материал приходит со своим цветом: дерево коричневое, а не серое. Готовые миры не меняются: правило работает только по кнопке материала */ if (o.color !== undefined && (c === MAT_PLAIN || c === MAT_OWN[o.mat])) ed.SC.set(o, 'color', MAT_OWN[m] || MAT_PLAIN); ed.SC.set(o, 'mat', m); } renderProps(); } }
  }
  function setPanel(p){
    const ed = ED; ed.panel = p;
    ed.box.querySelectorAll('[data-panel]').forEach(b => b.classList.toggle('on', b.dataset.panel === p));
    ed.q('.s3-rtitle').innerHTML = p === 'terrain' ? line('terrain') + 'Земля' : p === 'light' ? line('light') + 'Освещение' : line('props') + 'Свойства';
    if (p !== 'terrain') ed.TR.cursor(null);
    ed.box.classList.add('s3-showR');
    renderProps();
  }
  function setBottom(b){
    const ed = ED;
    ed.box.querySelectorAll('[data-b]').forEach(x => x.classList.toggle('on', x.dataset.b === b));
    ed.q('.s3-out').hidden = b !== 'out'; ed.q('.s3-code').hidden = b !== 'code';
    ed.box.classList.remove('s3-minB');
  }
  const langOf = o => { const L = window.D37E.langs || {}; return L[o?.lang] || L.js; };
  function fillLangUI(obj){
    const ed = ED, q = ed.q, L = langOf(obj), bin = L.kind === 'binary';
    q('.s3-lang').innerHTML = Object.values(window.D37E.langs).map(l => `<option value="${l.id}"${l.id === L.id ? ' selected' : ''}>${l.icon} ${esc(l.label)}</option>`).join('');
    q('.s3-ex').innerHTML = '<option value="">📚 Примеры…</option>' + (L.examples || []).map((e, i) => `<option value="${i}">${esc(e[0])}</option>`).join('');
    q('.s3-wasm:not(.s3-build)').hidden = !bin;
    q('.s3-build').hidden = !(bin && typeof L.compile === 'function');
    q('.s3-wasminfo').textContent = bin ? (obj?.code ? `файл: ${Math.max(1, Math.round(obj.code.length * .75 / 1024))} КБ` : 'файл не загружен') : '';
    const ta = q('.s3-ta');
    ta.placeholder = L.placeholder || (bin ? '// Исходник — для себя и для ИИ. Запускается загруженный файл .wasm' : '// Код скрипта');
    ta.value = (bin ? obj?.src : obj?.code) || '';
  }
  function setLang(o, id){
    const ed = ED, was = langOf(o), L = window.D37E.langs[id]; if (!L || L === was) return;
    pushHist();
    if (L.kind !== was.kind) { if (L.kind === 'binary') { o.src = o.code || ''; o.code = ''; } else { o.code = o.src || ''; delete o.src; } }
    o.lang = id; try { localStorage.setItem('d37_s3_lang', id); } catch (e) {}
    markDirty(); if (ed.codeFor === o) fillLangUI(o); renderTree(); renderProps();
  }
  // .wasm (Rust, C++ и т. п. — собраны у себя на компьютере): проверка заголовка, до 2 МБ, хранится base64 в code
  function pickWasm(){
    const ed = ED, o = ed.codeFor && ed.SC.get(ed.codeFor.id); if (!o) return;
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.wasm,application/wasm';
    inp.onchange = async () => {
      const f = inp.files?.[0]; if (!f) return;
      if (f.size > 2e6) { msg('Файл .wasm больше 2 МБ — собери с оптимизацией (release, -O2, strip)', false); return; }
      const u8 = new Uint8Array(await f.arrayBuffer());
      if (u8[0] !== 0 || u8[1] !== 0x61 || u8[2] !== 0x73 || u8[3] !== 0x6d) { msg('Это не WebAssembly (.wasm)', false); return; }
      let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      pushHist(); o.code = btoa(s); markDirty(); fillLangUI(o); msg(`📦 ${f.name} загружен (${Math.round(f.size / 1024)} КБ)`, true);
    };
    inp.click();
  }
  async function compileScript(){
    const ed = ED, o = ed.codeFor && ed.SC.get(ed.codeFor.id), L = langOf(o);
    if (!o || typeof L.compile !== 'function' || ed.building) return;
    clearTimeout(codeT); o.src = ed.q('.s3-ta').value;
    if (!o.src.trim()) { msg('Сначала напиши код', false); return; }
    ed.building = true; const btn = ed.q('.s3-build'); btn.disabled = true;
    print(`⚙️ Сборка «${o.name}» (${L.label})…`, 'sys');
    const adL = window.D37AdPlaces?.loading({ host: ed.q('.s3-view'), card: `⚙️ Сборка ${L.label}`, tip: 'compile' });   // компилятор качается долго — карточка с рекламой в углу (ad-places.js)
    try {
      const r = await L.compile(o.src, { name: o.name, onStep: t => { btn.textContent = '⚙️ ' + t; adL?.step(t); } });
      const u8 = r instanceof Uint8Array ? r : r.wasm;
      if (r.log) for (const line of String(r.log).split('\n').filter(Boolean).slice(0, 40)) print(line, 'warn');
      let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      if (ED !== ed || !ed.SC.get(o.id)) return;
      pushHist(); o.code = btoa(s); markDirty();
      print(`✅ Собрано: ${Math.max(1, Math.round(u8.length / 1024))} КБ`, 'sys'); msg('✅ Собрано — жми ▶ Играть', true);
    } catch (e) {
      const log = String(e && (e.log || e.message) || e);
      for (const line of log.split('\n').filter(Boolean).slice(0, 60)) print(line, 'err');
      setBottom('out'); msg('❌ Не собралось — ошибки во «Выводе»', false);
    } finally { adL?.done(); ed.building = false; btn.disabled = false; btn.textContent = '⚙️ Собрать'; if (ED === ed && ed.codeFor === o) fillLangUI(o); }
  }
  function showCode(obj){
    const ed = ED;
    ed.codeFor = obj;
    fillLangUI(obj);
    ed.q('.s3-cname').textContent = langOf(obj).icon + ' ' + obj.name;
    setBottom('code');
  }
  let codeT = 0;
  function codeChanged(){
    const ed = ED, o = ed.codeFor;
    if (!o || !ed.SC.get(o.id)) { const s = ed.sel?.cls === 'Script' ? ed.sel : null; if (!s) { msg('Сначала выбери скрипт (📜 Скрипт — новый)', false); return; } ed.codeFor = s; }
    clearTimeout(codeT);
    codeT = setTimeout(() => { if (ed.codeFor) { ed.codeFor[langOf(ed.codeFor).kind === 'binary' ? 'src' : 'code'] = ed.q('.s3-ta').value; markDirty(); } }, 300);
  }

  // ═══ Проводник ═══
  const ICON0 = o => o.cls === 'Part' ? ({ block: '🟫', ball: '⚪', cyl: '🛢️', wedge: '📐' }[o.shape] || '🟫') : { Spawn: '📍', Light: '💡', Model: '📦', Mesh: '🧩', NPC: (window.D37E.npcs.LOOKS[o.look] || ['🧍'])[0] === '🎲' ? '🧍' : (window.D37E.npcs.LOOKS[o.look] || ['🧍'])[0], Effect: (window.D37E.fx.KINDS[o.kind] || {}).icon || '✨', Script: langOf(o).icon, Prefab: (window.D37E.scene.PREFABS.find(p => p[0] === o.kind) || [])[2] || '🌳' }[o.cls] || '❔';
  const ICON = o => extReduce('icon', ICON0(o), o);   // свои значки расширений (камера, зоны режима)
  function renderTree(){
    const ed = ED, SC = ed.SC, tree = ed.q('.s3-tree');
    const rows = [`<div class="s3-row s3-root" data-id="" draggable="false">🌍 Workspace</div>`];
    const find = (ed.q('.s3-find')?.value || '').trim().toLowerCase(), show = find ? new Set() : null;
    if (show) for (const o of SC.all()) if (o.name.toLowerCase().includes(find)) for (let p = o; p; p = SC.get(p.parent)) show.add(p);
    const walk = (list, depth) => { for (const o of list) { if (show && !show.has(o)) continue; rows.push(`<div class="s3-row${ed.selSet.has(o) ? ' sel' : ''}" data-id="${esc(o.id)}" draggable="true" style="padding-left:${8 + depth * 14}px">${ICON(o)} ${esc(o.name)}${o.locked ? ' 🔒' : ''}</div>`); walk(SC.children(o), depth + 1); } };
    walk(SC.children(null), 1);
    tree.innerHTML = rows.join('');
    if (!tree.dataset.wired) {
      tree.dataset.wired = 1;
      tree.addEventListener('click', e => { const r = e.target.closest('.s3-row'); if (!r) return; select(r.dataset.id ? ED.SC.get(r.dataset.id) : null, e.ctrlKey || e.shiftKey || e.metaKey); });
      ED.q('.s3-find').addEventListener('input', () => renderTree());
      tree.addEventListener('dblclick', e => { const r = e.target.closest('.s3-row'); const o = r?.dataset.id && ED.SC.get(r.dataset.id); if (!o) return; const n = prompt('Имя:', o.name); if (n && n.trim()) { pushHist(); o.name = n.trim().slice(0, 40); markDirty(); renderTree(); renderProps(); } });
      tree.addEventListener('dragstart', e => { const r = e.target.closest('.s3-row'); if (r?.dataset.id) e.dataTransfer.setData('text/plain', r.dataset.id); });
      tree.addEventListener('dragover', e => { if (e.target.closest('.s3-row')) e.preventDefault(); });
      tree.addEventListener('drop', e => {
        e.preventDefault();
        const id = e.dataTransfer.getData('text/plain'), r = e.target.closest('.s3-row'), SC2 = ED.SC, o = SC2.get(id);
        if (!o || !r) return;
        const target = r.dataset.id ? SC2.get(r.dataset.id) : null;
        if (target === o || (target && SC2.isAncestor(o, target))) return;
        pushHist(); SC2.reparent(o, target); renderTree();
      });
    }
  }
  function highlightTree(){ const ed = ED, ids = new Set(selList().map(o => o.id)); ed.q('.s3-tree').querySelectorAll('.s3-row').forEach(r => r.classList.toggle('sel', ids.has(r.dataset.id))); }

  // ═══ Панель справа: свойства / земля / свет ═══
  function renderProps(){
    const ed = ED; if (!ed?.SC) return;
    const P = ed.q('.s3-props'), o = ed.sel, SC = ed.SC;
    if (ed.panel === 'terrain') {
      const b = ed.brush, TR = ed.TR, mats = [['🌿', 'Трава'], ['🏖️', 'Песок'], ['🪨', 'Камень'], ['❄️', 'Снег']];
      P.innerHTML = `<label class="s3-chk"><input type="checkbox" data-p="t:on"${TR.enabled ? ' checked' : ''}> Ландшафт (холмы, кисти)</label>
        <div class="s3-lbl">Кисть — зажми и води по земле</div>
        <div class="s3-grid2">${[['raise', '⬆ Поднять'], ['lower', '⬇ Опустить'], ['smooth', '〰 Сгладить'], ['flatten', '▬ Выровнять']].map(([k, n]) => `<button type="button" data-a="btool:${k}" class="${b.tool === k ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div class="s3-lbl">🎨 Покрасить</div><div class="s3-grid4">${mats.map(([i, n], k) => `<button type="button" data-a="bch:${k}" class="${b.tool === 'paint' && b.ch === k ? 'on' : ''}" title="${n}">${i}<small>${n}</small></button>`).join('')}</div>
        <label class="s3-lbl">Размер кисти <b>${b.r.toFixed(0)}</b> (Shift + колесо)<input type="range" min="2" max="30" step="1" value="${esc(b.r)}" data-p="b:r"></label>
        <label class="s3-lbl">Сила <b>${b.s.toFixed(1)}</b><input type="range" min="0.2" max="4" step="0.1" value="${esc(b.s)}" data-p="b:s"></label>
        <label class="s3-chk"><input type="checkbox" data-p="t:water"${TR.water.on ? ' checked' : ''}> 🌊 Вода</label>
        <label class="s3-lbl">Уровень воды <b>${TR.water.level.toFixed(1)}</b><input type="range" min="-10" max="20" step="0.1" value="${esc(TR.water.level)}" data-p="t:level"></label>
        <div class="s3-grid2"><button type="button" data-a="terrain:gen">🏝 Холмы</button><button type="button" data-a="terrain:flat">▭ Ровно</button></div>`;
    } else if (ed.panel === 'light') {
      const L = ed.R.lighting;
      P.innerHTML = `<label class="s3-lbl">🕒 Время суток <b>${fmtTime(L.time)}</b><input type="range" min="0" max="24" step="0.1" value="${esc(L.time)}" data-p="l:time"></label>
        <div class="s3-grid4"><button type="button" data-a="time:7">🌅</button><button type="button" data-a="time:13">☀</button><button type="button" data-a="time:18.6">🌇</button><button type="button" data-a="time:0">🌙</button></div>
        <label class="s3-lbl">Солнце <b>${(+L.brightness).toFixed(1)}</b><input type="range" min="0" max="2.5" step="0.05" value="${esc(L.brightness)}" data-p="l:brightness"></label>
        <label class="s3-lbl">Свет неба <b>${(+L.ambient).toFixed(1)}</b><input type="range" min="0" max="2.5" step="0.05" value="${esc(L.ambient)}" data-p="l:ambient"></label>
        <label class="s3-lbl">Туман: видно на <b>${L.fogEnd | 0}</b><input type="range" min="40" max="800" step="10" value="${esc(L.fogEnd)}" data-p="l:fogEnd"></label>
        <label class="s3-chk"><input type="checkbox" data-p="l:shadows"${L.shadows !== false ? ' checked' : ''}> Тени</label>
        <label class="s3-chk"><input type="checkbox" data-p="cycle:on"${L.cycle > 0 ? ' checked' : ''}> 🔁 Смена дня и ночи в игре</label>
        ${L.cycle > 0 ? `<label class="s3-lbl">Сутки длятся <b>${esc(L.cycle)} мин</b><input type="range" min="1" max="60" step="1" value="${esc(L.cycle)}" data-p="cycle:min"></label>` : ''}
        <p class="s3-note">Ночью включай 💡 Свет (лампы) — они светятся.</p>`;
    } else if (o && ed.selSet.size > 1) {
      const list = selList(), tinted = list.filter(x => x.color !== undefined), matd = list.filter(x => x.mat !== undefined), has = k => list.filter(x => x[k] !== undefined);
      const allOn = k => has(k).length && has(k).every(x => x[k] !== false);
      let h = `<p class="s3-note">Выбрано: <b>${list.length}</b>. Стрелки двигают и крутят всё вместе. Ctrl + клик — добавить или убрать.</p>`;
      if (tinted.length) h += `<div class="s3-lbl">Цвет (${tinted.length})</div><div class="s3-pal">${COLORS.map(c => `<button type="button" data-a="color:${c}" style="background:${c}" title="${c}"></button>`).join('')}</div>`;
      if (matd.length) h += `<div class="s3-lbl">Материал (${matd.length})</div><div class="s3-mats">${SC.MATS.map(([k, n, i]) => `<button type="button" data-a="mat:${k}" title="${n}">${i}<small>${n}</small></button>`).join('')}</div>`;
      for (const [k, n] of [['anchored', 'Закреплены'], ['collide', 'Сталкиваются'], ['shadow', 'Тень']]) if (has(k).length) h += `<label class="s3-chk"><input type="checkbox" data-p="m:${k}"${allOn(k) ? ' checked' : ''}> ${n}</label>`;
      h += `<div class="s3-grid3"><button type="button" data-a="group">📦 Группа</button><button type="button" data-a="dup">⧉ Копия</button><button type="button" data-a="del" class="warn">🗑 Удалить</button></div>`;
      P.innerHTML = h;
    } else if (!o) {
      P.innerHTML = extReduce('propsHtml', `<p class="s3-note">Ничего не выбрано. Нажми на деталь в мире или в Проводнике.<br><br>➕ <b>Деталь</b> — блок, шар, цилиндр, клин.<br>🌳 <b>Предметы</b> — дерево, фонарь, скамейка…<br>📜 <b>Скрипт</b> — оживить деталь.<br>▶ <b>Играть</b> — пройтись по миру.</p>`, null);
    } else {
      const v3 = (k, lbl, step) => `<div class="s3-lbl">${lbl}</div><div class="s3-v3">${[0, 1, 2].map(i => `<label>${'XYZ'[i]}<input type="number" step="${step}" value="${+(+o[k][i]).toFixed(3)}" data-p="${k}:${i}"></label>`).join('')}</div>`;
      let h = `<label class="s3-lbl">Имя<input type="text" maxlength="40" value="${esc(o.name)}" data-p="name"></label>`;
      if (o.cls === 'Part' || o.cls === 'Spawn') {
        h += `<label class="s3-lbl">Форма<select data-p="shape">${SC.SHAPES.map(([k, n]) => `<option value="${k}"${o.shape === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
        h += v3('pos', 'Позиция', ed.G.snap || .1) + v3('size', 'Размер', ed.G.snap || .1) + v3('rot', 'Поворот (°)', ed.G.rsnap || 1);
        h += `<div class="s3-lbl">Цвет</div><div class="s3-pal">${COLORS.map(c => `<button type="button" data-a="color:${c}" style="background:${c}" class="${o.color === c ? 'on' : ''}" title="${c}"></button>`).join('')}<label class="s3-cpick" title="Свой цвет"><input type="color" value="${esc(o.color)}" data-p="color">🎨</label></div>`;
        h += `<div class="s3-lbl">Материал</div><div class="s3-mats">${SC.MATS.map(([k, n, i]) => `<button type="button" data-a="mat:${k}" class="${o.mat === k ? 'on' : ''}" title="${n}">${i}<small>${n}</small></button>`).join('')}</div>`;
        h += `<label class="s3-lbl">Прозрачность <b>${(+o.alpha).toFixed(2)}</b><input type="range" min="0" max="1" step="0.05" value="${esc(o.alpha)}" data-p="alpha"></label>`;
        h += `<label class="s3-chk"><input type="checkbox" data-p="collide"${o.collide !== false ? ' checked' : ''}> Сталкивается (CanCollide)</label>
          <label class="s3-chk"><input type="checkbox" data-p="anchored"${o.anchored !== false ? ' checked' : ''}> Закреплена (Anchored) — иначе падает</label>
          <label class="s3-chk"><input type="checkbox" data-p="shadow"${o.shadow !== false ? ' checked' : ''}> Тень</label>`;
        h += o.cls === 'Spawn' ? '<p class="s3-note">📍 Несколько точек появления — это чекпоинты: коснулся — дальше появляешься на ней.</p>' : touchSel(o);
      } else if (o.cls === 'Light') {
        h += v3('pos', 'Позиция', ed.G.snap || .1);
        h += `<label class="s3-lbl">Цвет<input type="color" value="${esc(o.color)}" data-p="color"></label>
          <label class="s3-lbl">Дальность <b>${esc(o.range)}</b><input type="range" min="2" max="60" step="1" value="${esc(o.range)}" data-p="range"></label>
          <label class="s3-lbl">Яркость <b>${esc(o.power)}</b><input type="range" min="0" max="8" step="0.1" value="${esc(o.power)}" data-p="power"></label>`;
      } else if (o.cls === 'Prefab') {
        h += `<label class="s3-lbl">Вид<select data-p="kind">${SC.PREFABS.map(([k, n]) => `<option value="${k}"${o.kind === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
        h += v3('pos', 'Позиция', ed.G.snap || .1);
        h += `<label class="s3-lbl">Поворот (°)<input type="number" step="${ed.G.rsnap || 1}" value="${esc(o.rot[1])}" data-p="rot:1"></label>`;
        if (['tree', 'pine', 'bush', 'rock'].includes(o.kind)) h += `<label class="s3-lbl">Размер <b>${esc(o.scale)}</b><input type="range" min="0.4" max="3" step="0.1" value="${esc(o.scale)}" data-p="scale"></label>`;
        if (o.kind === 'sign') h += `<label class="s3-lbl">Текст<input type="text" maxlength="40" value="${esc(o.text)}" data-p="text"></label><label class="s3-lbl">Цвет таблички<input type="color" value="${esc(o.color)}" data-p="color"></label>`;
      } else if (o.cls === 'NPC') {
        const NP = window.D37E.npcs;
        h += `<div class="s3-lbl">Внешность</div><div class="s3-grid2"><select data-p="look">${Object.entries(NP.LOOKS).map(([k, [i, n]]) => `<option value="${k}"${o.look === k ? ' selected' : ''}>${i} ${n}</option>`).join('')}</select><button type="button" data-a="npc:reroll" title="Другой человечек">🎲 Другой</button></div>`;
        h += `<label class="s3-lbl">Что делает<select data-p="act">${Object.entries(NP.ACTS).map(([k, [i, n]]) => `<option value="${k}"${o.act === k ? ' selected' : ''}>${i} ${n}</option>`).join('')}</select></label>`;
        if (o.act === 'wander') h += `<label class="s3-lbl">Бродит в радиусе <b>${esc(o.radius)}</b><input type="range" min="2" max="40" step="1" value="${esc(o.radius)}" data-p="radius"></label>`;
        h += `<label class="s3-lbl">Скорость <b>×${(+o.speed).toFixed(1)}</b><input type="range" min="0.3" max="2.5" step="0.1" value="${esc(o.speed)}" data-p="speed"></label>`;
        h += `<label class="s3-lbl">Урон при касании, в секунду <b>${esc(o.damage)}</b><input type="range" min="0" max="50" step="5" value="${esc(o.damage)}" data-p="damage"></label>`;
        h += `<label class="s3-lbl">Говорит, когда подходишь<input type="text" maxlength="80" value="${esc(o.text || '')}" data-p="text" placeholder="Привет! 👋"></label>`;
        h += v3('pos', 'Позиция', ed.G.snap || .1) + `<label class="s3-lbl">Смотрит (°)<input type="number" step="${ed.G.rsnap || 1}" value="${esc(o.rot[1])}" data-p="rot:1"></label>`;
      } else if (o.cls === 'Effect') {
        const KS = window.D37E.fx.KINDS, K = KS[o.kind] || KS.fire, inPart = o.parent && SC.get(o.parent)?.pos && SC.get(o.parent).cls !== 'Model';
        h += `<label class="s3-lbl">Вид<select data-p="kind">${Object.entries(KS).map(([k, x]) => `<option value="${k}"${o.kind === k ? ' selected' : ''}>${x.icon} ${x.name}</option>`).join('')}</select></label>`;
        h += inPart ? '<p class="s3-note">Летит из детали, в которой лежит (перетащи в Проводнике в другую — или в Workspace).</p>' : v3('pos', 'Позиция', ed.G.snap || .1);
        h += `<label class="s3-lbl">Сколько частиц <b>×${(+o.rate).toFixed(1)}</b><input type="range" min="0.1" max="4" step="0.1" value="${esc(o.rate)}" data-p="rate"></label>`;
        h += `<label class="s3-lbl">Размер <b>×${(+o.scale).toFixed(1)}</b><input type="range" min="0.2" max="5" step="0.1" value="${esc(o.scale)}" data-p="scale"></label>`;
        if (!K.palette) h += `<div class="s3-grid2"><label class="s3-lbl">Цвет<input type="color" value="${esc(o.color || K.color)}" data-p="color"></label><label class="s3-lbl">Цвет к концу<input type="color" value="${esc(o.color2 || K.color2 || K.color)}" data-p="color2"></label></div>`;
        h += `<label class="s3-chk"><input type="checkbox" data-p="enabled"${o.enabled !== false ? ' checked' : ''}> Включён</label>`;
      } else if (o.cls === 'Mesh') {
        const md = window.D37E.models.cached(o.model);
        h += `<p class="s3-note">${md ? `🧩 <b>${esc(md.name)}</b> · ${md.tris.toLocaleString('ru')} треугольников<br>🔒 Видно только тебе (модель в этом браузере)` : '⚠️ Модели нет в этом браузере — видна пустая коробка. Загрузи её снова или открой мир из файла.'}</p>`;
        h += v3('pos', 'Позиция', ed.G.snap || .1) + v3('size', 'Размер', ed.G.snap || .1) + v3('rot', 'Поворот (°)', ed.G.rsnap || 1);
        if (md) h += `<div class="s3-grid2"><button type="button" data-a="msize:1">↺ Исходный размер</button><button type="button" data-a="msize:2">× 2</button></div>`;
        h += `<label class="s3-lbl">Прозрачность <b>${(+o.alpha).toFixed(2)}</b><input type="range" min="0" max="1" step="0.05" value="${esc(o.alpha)}" data-p="alpha"></label>`;
        h += `<label class="s3-chk"><input type="checkbox" data-p="collide"${o.collide !== false ? ' checked' : ''}> Сталкивается (CanCollide)</label>
          <label class="s3-lbl">Форма столкновений<select data-p="fit"><option value="precise"${o.fit !== 'box' ? ' selected' : ''}>🎯 Точно — по поверхности модели</option><option value="box"${o.fit === 'box' ? ' selected' : ''}>📦 Коробкой — быстрее</option></select></label>
          <label class="s3-chk"><input type="checkbox" data-p="anchored"${o.anchored !== false ? ' checked' : ''}> Закреплена (Anchored)</label>
          <label class="s3-chk"><input type="checkbox" data-p="shadow"${o.shadow !== false ? ' checked' : ''}> Тень</label>`;
        if (md && md.skin) h += actSelect(o, md);   // модель со скелетом: что она делает (T-131)
      } else if (o.cls === 'Model') {
        h += `<p class="s3-note">Модель — группа. Перетащи детали на неё в Проводнике. Двигай и крути её стрелками целиком.</p>`;
      } else if (o.cls === 'Script') {
        h += `<label class="s3-lbl">Язык<select data-p="lang">${Object.values(window.D37E.langs).map(l => `<option value="${l.id}"${l.id === langOf(o).id ? ' selected' : ''}>${l.icon} ${esc(l.label)}</option>`).join('')}</select></label>`;
        h += `<label class="s3-chk"><input type="checkbox" data-p="enabled"${o.enabled !== false ? ' checked' : ''}> Включён</label><p class="s3-note">Код — внизу во вкладке «📜 Скрипт». Скрипт работает, когда нажмёшь ▶ Играть.</p>`;
      }
      h += '<!--s3x-->';   // сюда расширения вставляют свои свойства (команда спавна, порядок чекпоинта, камера…)
      if (o.cls !== 'Script') h += `<label class="s3-chk"><input type="checkbox" data-p="locked"${o.locked ? ' checked' : ''}> 🔒 Заблокирован — не выбирается кликом в мире</label>`;
      if (o.cls === 'Model') h += `<button type="button" data-a="ungroup">📤 Разгруппировать (Ctrl+U)</button>`;
      h += `<div class="s3-grid3"><button type="button" data-a="dup">⧉ Копия</button><button type="button" data-a="focus">🎯 К нему</button><button type="button" data-a="del" class="warn">🗑 Удалить</button></div>`;
      P.innerHTML = extReduce('propsHtml', h, o);
    }
    if (!P.dataset.wired) {
      P.dataset.wired = 1;
      const onIn = (e, commit) => {
        const el = e.target, key = el.dataset.p; if (!key) return;
        const ed2 = ED, o2 = ed2.sel, SC2 = ed2.SC;
        const val = el.type === 'checkbox' ? el.checked : el.type === 'range' || el.type === 'number' || 'num' in el.dataset ? +el.value : el.value;   // data-num — список с числами
        if (key.startsWith('b:')) { ed2.brush[key.slice(2)] = val; const b = el.closest('label')?.querySelector('b'); if (b) b.textContent = (+val).toFixed(key === 'b:r' ? 0 : 1); return; }
        if (key === 'cycle:on') { ed2.R.lighting.cycle = val ? 10 : 0; markDirty(); renderProps(); return; }
        if (key === 'cycle:min') { ed2.R.lighting.cycle = Math.max(1, Math.min(60, val | 0)); const b = el.closest('label')?.querySelector('b'); if (b) b.textContent = ed2.R.lighting.cycle + ' мин'; markDirty(); return; }
        if (key.startsWith('l:')) { ed2.R.setLighting({ [key.slice(2)]: val }); const b = el.closest('label')?.querySelector('b'); if (b) b.textContent = key === 'l:time' ? fmtTime(val) : key === 'l:fogEnd' ? (val | 0) : (+val).toFixed(1); markDirty(); return; }
        if (key === 't:on') { ed2.TR.setEnabled(val); ed2.ground.visible = !val; markDirty(); return; }
        if (key === 't:water') { ed2.TR.setWater(val); markDirty(); return; }
        if (key === 't:level') { ed2.TR.setWater(ed2.TR.water.on, val); const b = el.closest('label')?.querySelector('b'); if (b) b.textContent = (+val).toFixed(1); markDirty(); return; }
        if (!o2) return;
        if ((key === 'anchored' || key === 'm:anchored') && val === false) window.D37E.rigid?.load();
        if (key.startsWith('m:')) { const k = key.slice(2); pushHist(); for (const x of selList()) if (x[k] !== undefined) SC2.set(x, k, val); return; }
        if (key === 'lang') { setLang(o2, val); return; }
        if (!commit && (el.type === 'text' || el.type === 'number')) return;   // текст и числа — по Enter/уходу
        if (!ed2.histOpen) { pushHist(); ed2.histOpen = true; setTimeout(() => { if (ED) ED.histOpen = false; }, 600); }
        if (key.includes(':')) { const [k, i] = key.split(':'); if (!Number.isFinite(val)) return; const arr = o2[k].slice(); arr[+i] = k === 'size' ? Math.max(.05, val) : val; SC2.set(o2, k, arr); }
        else if (key === 'name') { o2.name = String(val).trim().slice(0, 40) || o2.name; renderTree(); }
        else SC2.set(o2, key, val);
        if (el.type === 'range') { const b = el.closest('label')?.querySelector('b'); if (b) b.textContent = (+val).toFixed(key === 'alpha' ? 2 : 1); }
        updateGizmo();
        if (key === 'shape' || key === 'kind' || key === 'enabled' || key === 'touch') renderProps();   // touch: «чекпоинт» — появится номер
        if (key === 'kind' || key === 'locked' || key === 'look' || key === 'team' || key === 'touch') renderTree();   // значок в Проводнике (команда, чекпоинт, зона)
        if (key === 'act') renderProps();
      };
      P.addEventListener('input', e => onIn(e, false));
      P.addEventListener('change', e => onIn(e, true));
    }
  }
  // Касание без кода: выбрал — работает в игре (playStep → touchAct)
  const TOUCH = [['', 'ничего'], ['kill', '💀 Убивает'], ['bounce', '🦘 Батут — подбрасывает'], ['speed', '⚡ Ускорение на 3 с'], ['coin', '💰 Монетка: +1 и исчезает'], ['finish', '🏁 Финиш: время и салют']];
  const touchSel = o => `<label class="s3-lbl">Касание — без кода<select data-p="touch">${TOUCH.map(([k, n]) => `<option value="${k}"${(o.touch || '') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  const NPC_PRESETS = {
    walker: { icon: '🚶', name: 'Прохожий (бродит)', act: 'wander', look: 'random' },
    trader: { icon: '🧑‍🍳', name: 'Торговец (говорит)', act: 'idle', look: 'random', text: 'Привет! У меня лучшие товары в округе 🛒' },
    zombie: { icon: '🧟', name: 'Зомби (догоняет, кусает)', act: 'follow', look: 'zombie', damage: 20, speed: .75, text: 'Ммм… мозги… 🧠' },
    shy: { icon: '🐔', name: 'Пугливый (убегает)', act: 'flee', look: 'fairy', speed: 1.1 },
    robot: { icon: '🤖', name: 'Робот-спутник (идёт за тобой)', act: 'follow', look: 'robot', speed: 1.2, text: 'Бип-буп! Я с тобой 🤖' },
  };
  const fmtTime = t => { const h = Math.floor(t) % 24, m = Math.round((t - Math.floor(t)) * 60); return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

  // ═══ Игра: ▶ Играть / ■ Стоп ═══
  // pl.role: solo — один; host — хозяин комнаты (считает мир и скрипты); guest — гость (рисует копию, ведёт себя);
  // wait — комната ещё не решила, кто хозяин (opt.wait: мир по ссылке с кодом комнаты) — скрипты не запущены, персонаж стоит
  function startPlay(opt = {}){
    const ed = ED, E = window.D37E, SC = ed.SC, R = ed.R, T = R.T;
    if (ed.playing) return;
    if (extAny('playOn', opt)) return;   // «Студия 3D» на нашем движке (studio3d-d37.js, флаг STUDIO_D37): мир, которому хватает движка, играется там
    ext('play');
    if (ed.dirty) save(true);   // снимок берётся сразу, до первого шага игры
    if (SC.all().some(o => o.anchored === false)) E.rigid?.load();   // физика деталей (Rapier) — заранее, без паузы в игре
    tutStep('play');
    ed.TR.cursor(null); ed.G.attach(null); ed.boxHelper.visible = false; closeMenu();
    const snap = SC.toJSON().objects;
    ed.B?.play();   // в игре меняющееся и незакреплённое — отдельно, остальное — пачками
    const sp = spawnPoint();
    const P = E.player(ed.ph, { x: sp[0], z: sp[2], yaw: 0 });
    P.place(sp[0], sp[1], sp[2], 0);
    const C = E.controls({});
    const I = E.input(R.r.domElement.parentElement, { controls: C, ignore: 'button, input, textarea, select, .e-btn' });
    const X = E.interact(ed.ph, { who: 'me' });
    const A = E.actors(R);
    const look = window.D37Char ? window.D37Char.look() : {};
    A.add('me', look, { x: sp[0], y: sp[1], z: sp[2] });
    const rig = E.cameraRig(R.camera, { yaw: Math.PI, pitch: .42, dist: 10, minD: 2.6, maxD: 24, autoFirst: true });
    rig.snap(sp[0], sp[1], sp[2]);
    const unf = rig.follow(P);
    // интерфейс 2.0 (T-123, docs/HUD_V2.md §9.3; откат — HUD2.studio = 0): поза с кругом (сесть на скамейку или на землю, лечь,
    // эмоции), одна кнопка действия; панель редактора в игре — только ■ Стоп и ☰ поверх мира, «Вывод» свёрнут
    const v2 = typeof HUD2 !== 'undefined' && !!HUD2.kit && !!HUD2.studio;
    ed.box.classList.toggle('s3-e2', v2);
    const H = E.ui(R.r.domElement.parentElement, C, v2 ? { v2: true, game: 's3', touch: I.touch } : undefined);
    if (v2) s3Pose(H, P, A);
    if (I.touch) H.buttons(v2 ? S3_BTNS : [{ action: 'crouch', icon: '⬇', label: 'присесть' }, { action: 'interact', icon: '✋', label: 'действие' }, { action: 'jump', icon: '⤒', label: 'прыжок', big: true }]);
    if (window.D37Settings?.get('view') === 'first') { rig.mode = 'first'; H.crosshair(true); }   // настройка «Вид»
    const AU = E.audio();
    P.on('step', e => AU.step(e.floor, e.run, e.x, e.y, e.z)); P.on('jump', e => AU.play('jump', e)); P.on('land', e => AU.play('land', { ...e, vol: .35 + e.k * .65 }));
    P.on('splash', e => AU.play('step_water' + ((Math.random() * 3) | 0), { x: e.x, y: e.y, z: e.z, vol: Math.min(1, .55 + e.v * .06), rate: .85 }));
    P.on('swim', e => AU.play('step_water' + ((Math.random() * 3) | 0), { x: e.x, y: e.y, z: e.z, vol: e.run ? .55 : .4, rate: .78 }));
    const nick = (typeof currentProfile !== 'undefined' && currentProfile?.nick) || window.GameRoom?.nick?.() || 'Игрок';
    // HUD: очки, здоровье, надписи, подписи игроков (по сети)
    const hud = document.createElement('div'); hud.className = 's3-hud';
    hud.innerHTML = '<div class="s3-tags"></div><div class="s3-stats" hidden></div><div class="s3-health"><i></i></div><div class="s3-labels"></div>';
    R.r.domElement.parentElement.appendChild(hud);
    const pl = { t0: performance.now(), light0: { ...R.lighting }, P, C, I, X, A, rig, H, AU, hud, snap, sp, stats: {}, labels: {}, health: 100, maxHealth: 100, touching: new Set(), tweens: [], clicks: new Map(), prompts: new Map(), dead: 0, nick, unf,
      role: opt.wait ? 'wait' : 'solo', meKey: 'me', running: false, hasScripts: false, look: { dx: 0, dy: 0, zoom: 1 } };
    // приблизил колесом/щипком до упора — от 1-го лица, отдалил — от 3-го (как в Роблоксе); ракурс мира (views.js) ставит своё V.onMode
    rig.onMode = (m, why) => { if (why !== 'zoom') return; H.crosshair(m === 'first'); if (m !== 'first') I.unlock(); };
    ed.playing = pl;
    // скрипты
    pl.SH = E.scripts({
      apply: d => applyCmd(d),
      print: (t, k) => print(t, k),
      error: (s, line, m) => { print(`❌ ${s || 'скрипт'}${line > 0 ? ', строка ' + line : ''}: ${m}`, 'err'); setBottom('out'); ed.box.classList.toggle('s3-e2out', true); },
      hang: () => { print('⛔ Скрипт завис (бесконечный цикл?) — остановлен. Используй await task.wait() в циклах.', 'err'); setBottom('out'); },
    });
    pplug('start', PLAY_API);   // режим игры и ракурс камеры (studio3d-play.js) — и в чужом мире, и у гостя
    ed.box.classList.add('s3-playing');
    ed.q('.s3-play').textContent = ed.player ? '🔁 Заново' : '■ Стоп';
    ed.q('.s3-hint').hidden = true;
    if (pl.role === 'solo') runWorld(pl);
    else { P.enabled = false; mpWait('👥 Подключаемся к комнате…'); }
    playVis();
    pl.loop = E.loop(playStep, playFrame);
    // телефон 📱 (js/features/phone.js): кнопка рядом с ⚙️ ⛶ и клавиша P; пока открыт — клавиши игры молчат; друзьям — «в мире игрока»
    pl.phoneOff = window.D37Phone?.attach?.('studio', { title: '🧱 ' + (ed.q('.s3-name')?.value || 'Студия 3D'), hotkey: true, bar: ed.q('.gs-s3'),
      pause(on){ pl.phoneOn = on; pl.C.blocked = on; pl.C.reset_state(); if (on) { pl.I.unlock(); pl.I.reset?.(); } pl.I.enabled = !on; },
      hand(st){ pl.phoneHand = st; return ED?.playing === pl && !pl.loop?.paused; },   // телефон в руке персонажа (как в ГТА) — видят и по сети
      shot: () => { const me = pl.A.get(pl.meKey); if (me?.ch) window.World3D?.phoneSnap?.(me.ch, performance.now() / 1000); ed.R.render(); return window.D37Phone.snap(ed.R.r.domElement); },
      activity: () => ed.playId ? { s: ed.playId, t: (ed.q('.s3-name')?.value || '').slice(0, 32), j: `games/studio3d/play/${ed.playId}${ed.mp?.kind === 'play' && ed.mp.code ? '/' + ed.mp.code : ''}` }
        : ed.mp?.code ? { g: 'studio3d', j: `games/studio3d/join/${ed.mp.code}` } : { g: 'studio3d' } }) || null;
    ed.loop.pause(true);
    if (pl.role === 'solo') msg('▶ Играешь! WASD — идти, Пробел — прыжок, E — действие. ■ Стоп — назад в редактор', true);
  }
  // Мир «живёт» (скрипты, NPC, физика деталей) только у того, кто его считает: один или хозяин комнаты
  function runWorld(pl, restore){   // restore — новый хозяин комнаты: очки игроков скрипты не обнулят
    const ed = ED, SC = ed.SC;
    if (pl.running) return;
    for (const o of SC.all()) if (o.cls === 'Script' && o.enabled !== false && langOf(o).kind === 'binary' && !o.code) print(`⚠️ Скрипт «${o.name}» не собран — ${typeof langOf(o).compile === 'function' ? 'нажми ⚙️ Собрать' : 'загрузи .wasm'}`, 'warn');
    pl.hasScripts = pl.SH.start(SC, scriptPlayers(), { restore: !!restore });
    if (pl.hasScripts) print('▶ Скрипты запущены', 'sys');
    if (SC.all().some(o => o.anchored === false)) window.D37E.rigid?.load();
    ed.NPC.start({ onHit: (e, dmg, who) => npcHit(dmg, who), onSay: (e, text) => npcSay(e, text) });
    pl.running = true;
    pplug('world', !!restore);   // этот браузер считает мир — режим игры (раунды, очки) тоже здесь
  }
  // Мир считает другой (стали гостем): скрипты, NPC и твины — стоп; подсказки и клики придут от хозяина
  function stopWorld(pl){
    const ed = ED, SC = ed.SC;
    pl.SH.stop(); pl.hasScripts = false; ed.NPC.stop();
    if (SC.rigid) { SC.rigid.dispose(); SC.rigid = null; }
    pl.tweens = []; pl.prompts = new Map(); pl.clicks = new Map(); syncItems();
    pl.running = false;
    pplug('unworld');
  }
  // Игроки для скриптов: свой — 'me', гости — их номера в комнате (позиции — проверенные хозяином)
  function scriptPlayers(){
    const pl = ED.playing, mp = ED.mp, P = pl.P;
    const out = [{ id: 'me', name: pl.nick, pos: [P.ch.x, P.ch.y, P.ch.z], stats: { ...pl.stats } }];
    if (mp?.S) {
      const rs = mp.S.remotes();
      for (const p of mp.S.players()) {
        if (p.me) continue;
        const c = mp.S.latest(p.id), r = c ? null : rs.find(x => x.id === p.id)?.pose;
        out.push({ id: p.id, name: p.nick || 'Игрок', pos: c ? [c.wx, c.wy, c.wz] : r ? [r.x, r.y, r.z] : [0, 0, 0], stats: { ...(p.data?.s || {}) } });
      }
    }
    return out;
  }
  const scriptEvent = (ev, data) => { const pl = ED?.playing; if (pl?.hasScripts) pl.SH.event(ev, data); };
  // Точка появления: первая Spawn (на ней что-то стоит — сверху), без неё — земля в центре
  function spawnPoint(){
    const ed = ED, spawn = ed.SC.all().find(o => o.cls === 'Spawn');
    const sp = spawn ? [spawn.pos[0], spawn.pos[1] + spawn.size[1] / 2 + .05, spawn.pos[2]] : [0, ed.ph.groundAt(0, 0) + .05, 0];
    if (ed.ph.blocked(sp[0], sp[2], sp[1] + .05, sp[1] + 2, .42)) sp[1] = ed.ph.supportAt(sp[0], sp[2], .42, 1e6).y + .02;
    return sp;
  }
  // Как в игре: лампочки, значки эффектов и невидимые детали не видны (и у созданных скриптом / пришедших по сети) — каждый кадр
  function playVis(){
    const ed = ED;
    for (const o of ed.SC.objects.values()) {
      const m = o._mesh; if (!m || m.visible === false) continue;
      if (o.cls === 'Light' || o.cls === 'Effect' || o.cls === 'Camera' || (o.alpha || 0) >= .999) m.visible = false;
      else if (o.cls === 'Mesh' && !ed.player) { const c = m.children[0]; if (c?.userData.stub && c.visible) c.visible = false; }
    }
  }
  function stopPlay(){
    const ed = ED, pl = ed.playing; if (!pl) return;
    pplug('stop');   // режим игры, ракурс, свои кнопки
    mpClose();   // сначала сеть: она обёрнута вокруг SC.set/add/remove
    ext('stop');
    ed.NPC.stop();
    try { pl.phoneOff?.(); } catch (e) {}   // телефон 📱
    pl.loop.stop(); pl.SH.stop(); pl.unf?.(); pl.I.dispose(); pl.C.dispose(); pl.H.dispose(); pl.A.dispose(); pl.hud.remove();
    for (const l of pl.amb || []) l.h.stop();
    ed.playing = null;
    const sel = ed.sel?.id;
    ed.SC.fromJSON({ objects: pl.snap });
    ed.B?.edit();
    if (pl.light0.time !== ed.R.lighting.time) ed.R.setLighting(pl.light0);
    select(sel ? ed.SC.get(sel) : null); renderTree();
    ed.box.classList.remove('s3-playing', 's3-e2out');
    ed.e2m?.close();
    ed.q('.s3-play').textContent = '▶ Играть';
    ed.loop.pause(false);
    print('■ Остановлено — мир вернулся как был', 'sys');
  }
  // Команды из скриптов — проверяем и применяем
  const SETK = new Set(['name', 'shape', 'pos', 'rot', 'size', 'color', 'mat', 'alpha', 'collide', 'anchored', 'shadow', 'text', 'range', 'power', 'attrs']);
  const okVec = v => Array.isArray(v) && v.length === 3 && v.every(n => Number.isFinite(n) && Math.abs(n) < 5000);
  function cleanProp(k, v, SC){
    if (k === 'pos' || k === 'rot') return okVec(v) ? v : undefined;
    if (k === 'size') return okVec(v) ? v.map(n => Math.max(.05, Math.min(1000, n))) : undefined;
    if (k === 'color') return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : undefined;
    if (k === 'mat') return SC.MATS.some(m => m[0] === v) ? v : undefined;
    if (k === 'shape') return ['block', 'ball', 'cyl', 'wedge'].includes(v) ? v : undefined;
    if (k === 'alpha') return Math.max(0, Math.min(1, +v || 0));
    if (k === 'collide' || k === 'anchored' || k === 'shadow') return !!v;
    if (k === 'name' || k === 'text') return String(v).slice(0, 60);
    if (k === 'range') return Math.max(0, Math.min(100, +v || 0));
    if (k === 'power') return Math.max(0, Math.min(10, +v || 0));
    if (k === 'attrs') return v && typeof v === 'object' && JSON.stringify(v).length < 2000 ? v : undefined;
    return undefined;
  }
  function applyCmd(d){
    const ed = ED, pl = ed?.playing; if (!pl) return;
    const SC = ed.SC;
    pl.cmds = (pl.cmds || 0) + 1; if (pl.cmds > 4000) return;   // не больше 4000 команд за кадр
    if (d.t === 'set') { const o = SC.get(d.id), k = d.k; if (!o || !SETK.has(k)) return; const v = cleanProp(k, d.v, SC); if (v === undefined) return; if (k === 'name' || k === 'attrs') { o[k] = v; ed.mp?.S?.markDirty(o); } else SC.set(o, k, v, true); if ((o.alpha || 0) >= .999 && o._mesh) o._mesh.visible = false; }
    else if (d.t === 'new') { if (SC.all().length > 3000 || !['Part', 'Spawn', 'Light', 'Model'].includes(d.cls) || typeof d.id !== 'string') return; const props = {}; for (const [k, v] of Object.entries(d.props || {})) { const c = cleanProp(k, v, SC); if (c !== undefined) props[k] = c; } SC.add(d.cls, props, d.parent ? SC.get(d.parent) : null, d.id.slice(0, 24)); }
    else if (d.t === 'destroy') { const o = SC.get(d.id); if (o) SC.remove(o); }
    else if (d.t === 'parent') { const o = SC.get(d.id); if (o) SC.reparent(o, d.parent ? SC.get(d.parent) : null); }
    else if (d.t === 'clone') {
      const src = SC.get(d.src); if (!src || !d.map || SC.all().length > 3000) return;
      const list = SC.serialize([src, ...SC.descendants(src)]);
      for (const x of list) { const nid = d.map[x.id]; if (typeof nid !== 'string') continue; const par = x.id === src.id ? (src.parent ? SC.get(src.parent) : null) : SC.get(d.map[x.parent]); SC.add(x.cls, x, par, nid.slice(0, 24)); }
    }
    else if (d.t === 'tween') {
      const o = SC.get(d.id); if (!o) return;
      const from = {}, to = {};
      for (const [k, v] of Object.entries(d.goals || {})) { const c = cleanProp(k, v, SC); if (c === undefined || !['pos', 'rot', 'size', 'color', 'alpha'].includes(k)) continue; from[k] = JSON.parse(JSON.stringify(o[k])); to[k] = c; }
      pl.tweens = pl.tweens.filter(t => !(t.o === o && Object.keys(to).some(k => k in t.to)));
      pl.tweens.push({ tid: d.tid, o, from, to, time: Math.max(.01, +d.time || 1), ease: String(d.ease || 'quad'), reverses: !!d.reverses, repeat: d.repeat | 0, t: -(+d.delay || 0), dir: 1 });
    }
    else if (d.t === 'tweenCancel') pl.tweens = pl.tweens.filter(t => t.tid !== d.tid);
    // подсказки и клики — ещё и в свойства объекта (prompt, click): по сети их видят гости и делают у себя [E] и клик
    else if (d.t === 'prompt') { const o = SC.get(d.id); if (o) { const pr = { text: String(d.text || 'Нажать').slice(0, 40), hold: Math.max(0, Math.min(10, +d.hold || 0)) }; pl.prompts.set(d.id, pr); SC.set(o, 'prompt', { ...pr }, true); syncItems(); } }
    else if (d.t === 'want' && d.ev === 'prompt' && !d.on) { pl.prompts.delete(d.id); const o = SC.get(d.id); if (o) SC.set(o, 'prompt', null, true); syncItems(); }
    else if (d.t === 'want' && d.ev === 'clicked') { if (d.on) pl.clicks.set(d.id, true); else pl.clicks.delete(d.id); const o = SC.get(d.id); if (o) SC.set(o, 'click', !!d.on, true); syncItems(); }
    else if (d.t === 'player') { if (d.pid && d.pid !== 'me') peerCmd(d.pid, d.cmd, d.v); else playerCmd(d.cmd, d.v); }
    else if (d.t === 'gui') { const g = { cmd: String(d.cmd || ''), key: String(d.key ?? '').slice(0, 30), text: String(d.text || '').slice(0, 140) }; guiCmd(g); mpAll('gui', g); }
    else if (d.t === 'sound') { const s = { name: String(d.name || ''), pos: okVec(d.pos) ? d.pos.slice() : null }; soundCmd(s); mpAll('sound', s); }
    else if (d.t === 'mode' || d.t === 'camera') pplug('cmd', d);   // Game.* и Camera.* из скриптов (studio3d-play.js проверит)
  }
  // надписи и сообщения скриптов (gui) — и у хозяина, и у гостей
  function guiCmd(d){
    const pl = ED.playing; if (!pl) return;
    if (d.cmd === 'message') pl.H.toast(String(d.text || ''));
    else if (d.cmd === 'text') { pl.labels[d.key] = String(d.text || ''); drawLabels(); }
    else if (d.cmd === 'clear') { delete pl.labels[d.key]; drawLabels(); }
    else if (d.cmd === 'labels' && d.labels && typeof d.labels === 'object') { pl.labels = {}; for (const [k, t] of Object.entries(d.labels).slice(0, 20)) pl.labels[String(k).slice(0, 30)] = String(t).slice(0, 140); drawLabels(); }
  }
  function soundCmd(d){ const pl = ED.playing; if (pl && window.D37E.synth.NAMES.includes(d.name)) pl.AU.play(d.name, okVec(d.pos) ? { x: d.pos[0], y: d.pos[1], z: d.pos[2] } : {}); }
  // Подсказки «[E] …» и клики у деталей со скриптами
  function syncItems(){
    const pl = ED.playing; if (!pl) return;
    pl.items = pl.items || new Map();
    const want = new Set([...pl.prompts.keys(), ...pl.clicks.keys()]);
    for (const [id, it] of pl.items) if (!want.has(id)) { pl.X.remove(it); pl.items.delete(id); }
    for (const id of want) {
      if (pl.items.has(id)) continue;
      const o = ED.SC.get(id); if (!o?.pos) continue;
      const it = pl.X.add({ x: o.pos[0], y: o.pos[1], z: o.pos[2], r: Math.max(.6, Math.max(...(o.size || [1, 1, 1])) / 2),
        get col(){ return ED?.SC.get(id)?._cols?.[0]; },   // своё тело не считается стеной (после сдвига тело новое)
        get hold(){ return pl.prompts.get(id)?.hold || 0; },
        prompt: () => pl.prompts.get(id)?.text || 'Нажать',
        act: () => useItem(id) });
      it.oid = id;
      pl.items.set(id, it);
    }
  }
  // [E] у детали со скриптом: у себя — сразу в скрипт, у гостя — хозяину мира по сети (он проверит, что ты рядом)
  function useItem(id){
    const pl = ED.playing, mp = ED.mp; if (!pl) return;
    if (pl.role === 'guest') { if (pl.prompts.has(id)) mp.S.sendEvent('prompt', { id }); if (pl.clicks.has(id)) mp.S.sendEvent('clicked', { id }); return; }
    if (pl.prompts.has(id)) scriptEvent('prompt', { id, player: 'me' });
    if (pl.clicks.has(id)) scriptEvent('clicked', { id, player: 'me' });
  }
  function clickObj(id){ const pl = ED.playing; if (pl.role === 'guest') ED.mp.S.sendEvent('clicked', { id }); else scriptEvent('clicked', { id, player: 'me' }); }
  function playerCmd(cmd, v){
    const pl = ED.playing, P = pl.P, U = window.D37E.UNIT;
    if (cmd === 'walk') { const k = Math.max(0, +v || 0) / 16; P.walk = 4 * U * k; P.runSpeed = 7 * U * k; P.crouchSpeed = 2 * U * k; }
    else if (cmd === 'jump') { const k = Math.max(0, +v || 0) / 50; P.jumpH = 1.2 * U * k * k; P.sync(); }
    else if (cmd === 'health') { pl.health = Math.max(0, Math.min(pl.maxHealth, +v || 0)); if (pl.health <= 0) die(); drawHealth(); }
    else if (cmd === 'maxHealth') { pl.maxHealth = Math.max(1, +v || 100); drawHealth(); }
    else if (cmd === 'teleport' && okVec(v)) { P.place(v[0], v[1], v[2]); mpTeleported(); }
    else if (cmd === 'respawn') respawn();
    else if (cmd === 'stat' && v && typeof v.k === 'string') setStat('me', v.k.slice(0, 20), typeof v.v === 'number' ? Math.round(v.v * 100) / 100 : String(v.v).slice(0, 20));
    else if (cmd === 'message' && v) pl.H.toast(String(v.text || ''));
  }
  // Очки (таблица игроков): свои — pl.stats, гостей (у хозяина) — в mp.peers; по сети — данными игрока, не чаще 4 раз в секунду
  const statsOf = pid => pid === 'me' ? ED.playing?.stats : ED.mp?.peers.get(pid)?.stats || null;
  function setStat(pid, k, v){
    const s = statsOf(pid); if (!s) return;
    s[k] = v;
    const mp = ED.mp; if (mp?.S && ED.playing.role === 'host') mp.dirty.add(pid);
    if (pid === 'me') drawStats();
  }
  const addStat = (pid, k, d) => setStat(pid, k, Math.round(((+statsOf(pid)?.[k] || 0) + d) * 100) / 100);
  function die(){
    const pl = ED.playing; if (!pl || pl.dead) return;
    const rd = pplugAny('respawnDelay', 'me');   // режим игры: своя задержка, выбыл — Infinity (вернёт новый раунд)
    pl.dead = rd ? Math.max(.05, +rd.v || 0) : 1.6; pl.P.enabled = false;
    pl.H.toast(rd?.text || '💀 Ты погиб — сейчас вернёшься', false);
    pl.AU.play('hit');
    if (pl.role === 'guest') ED.mp.S.sendEvent('died', {}); else scriptEvent('died', { player: 'me' });
    pplug('died', 'me');
  }
  // урон: укус NPC (у гостя — по сети от хозяина)
  function hurt(dmg){
    const pl = ED.playing; if (!pl || pl.dead || !(dmg > 0) || !pl.P.enabled) return;
    const P = pl.P;
    pl.health = Math.max(0, pl.health - Math.min(1000, dmg)); drawHealth();
    pl.AU.play('hit', { x: P.ch.x, y: P.ch.y, z: P.ch.z }); pl.rig.shake?.(1.2, .25);
    if (pl.health <= 0) die();
  }
  function npcHit(dmg, who){ if (!who || who.id === 'me') hurt(dmg); else ED.mp?.S?.sendEvent('hurt', { dmg }, who.id); }
  function npcSay(e, text){ const pl = ED.playing; if (!pl) return; sayBubble(pl, e, text); mpAll('say', { id: e.o.id, text: String(text).slice(0, 80) }); }
  // Касание без кода (свойство touch) и чекпоинты (точки появления). Своё тело (смерть, батут, ускорение, чекпоинт) — у себя;
  // монетку и финиш у гостя считает хозяин мира (mpHostStep → hostTouch)
  function touchAct(pl, o){
    if (!o || pl.dead) return;
    if (pplugAny('touch', 'me', o)) return;   // режим игры забрал касание (чекпоинт гонки, чужой спавн команды…)
    const P = pl.P, U = window.D37E.UNIT;
    if (o.cls === 'Spawn') {
      const sp = [o.pos[0], o.pos[1] + o.size[1] / 2 + .05, o.pos[2]];
      if (pl.sp[0] !== sp[0] || pl.sp[1] !== sp[1] || pl.sp[2] !== sp[2]) { pl.sp = sp; if (pl.checkOn) { pl.H.toast('✅ Чекпоинт', true); pl.AU.play('pickup'); } }
      pl.checkOn = true;
      return;
    }
    const t = o.touch; if (!t) return;
    if (t === 'kill') { pl.health = 0; drawHealth(); die(); }
    else if (t === 'bounce') { P.push(0, Math.sqrt(2 * P.gravity * 5 * U), 0); pl.AU.play('jump', { x: P.ch.x, y: P.ch.y, z: P.ch.z }); }
    else if (t === 'speed') { P.speedMul = 1.8; pl.speedT = 3; pl.H.toast('⚡ Ускорение!', true); }
    else if (pl.role === 'guest') return;
    else if (t === 'coin') { ED.SC.remove(o); addStat('me', 'Монеты', 1); pl.AU.play('coin'); }
    else if (t === 'finish' && !pl.finished) {
      pl.finished = true;
      const sec = ((performance.now() - pl.t0) / 1000).toFixed(1), mp = ED.mp;
      setStat('me', 'Время', sec);
      const d = { who: mp?.S ? mp.S.myId : 'me', sec, at: o.pos.slice() };
      finishFx(d); mpAll('finish', d);
    }
  }
  // финиш: салют у всех, надпись — тому, кто дошёл, и остальным
  function finishFx(d){
    const ed = ED, pl = ed.playing, mp = ed.mp; if (!pl) return;
    if (okVec(d.at)) { const em = ed.FX.emitter({ kind: 'confetti', at: [d.at[0], d.at[1] + 1, d.at[2]], rate: 0 }); em.burst(160); setTimeout(() => em.dispose(), 4000); }
    const sec = String(d.sec).slice(0, 12);
    if (d.who === 'me' || d.who === mp?.S?.myId) { pl.H.toast(`🏁 Финиш! Время: ${sec} с`, true); pl.AU.play('coin'); }
    else pl.H.toast(`🏁 ${mp?.S?.players().find(p => p.id === d.who)?.nick || 'Игрок'} — финиш за ${sec} с`, true);
  }
  function respawn(){
    const pl = ED.playing; if (!pl) return;
    const sp = pplugAny('spawnAt', 'me') || pl.sp;   // режим с командами — к своей команде
    pl.P.place(sp[0], sp[1], sp[2], 0); pl.P.enabled = true; pl.dead = 0;
    pl.health = pl.maxHealth; drawHealth();
    mpTeleported();
    if (pl.role === 'guest') ED.mp.S.sendEvent('respawned', {}); else scriptEvent('respawned', { player: 'me' });
    pplug('respawned', 'me');
  }
  // Звуки окружения в игре: у огня — треск, дождь и снег — со всех сторон, у воды — плеск (synth.js, A.loop)
  const AMB = { fire: ['amb_fire', .75], rain: ['amb_rain', .55], snow: ['amb_wind', .35], magic: ['amb_magic', .35], sparkles: ['amb_magic', .25] };
  function ambTick(pl){
    const ed = ED, SC = ed.SC;
    if (!pl.amb) {
      pl.amb = [];
      for (const o of SC.all()) if (o.cls === 'Effect' && AMB[o.kind]) pl.amb.push({ id: o.id, area: o.kind === 'rain' || o.kind === 'snow', vol: AMB[o.kind][1], h: pl.AU.loop(AMB[o.kind][0], { vol: 0 }) });
      if (ed.TR.enabled && ed.TR.water.on) pl.amb.push({ water: true, vol: .3, h: pl.AU.loop('amb_water', { vol: 0 }) });
    }
    const cam = ed.R.camera.position;
    for (const l of pl.amb) {
      if (l.water) { l.h.set({ x: cam.x, y: ed.TR.water.level, z: cam.z, vol: l.vol }); continue; }
      const o = SC.get(l.id);
      if (!o || o.enabled === false) { l.h.set({ vol: 0 }); continue; }
      if (l.area) { l.h.set({ x: null, vol: l.vol }); continue; }
      const host = o.parent && SC.get(o.parent), p = host?.pos && host.cls !== 'Model' ? host.pos : o.pos;
      l.h.set({ x: p[0], y: p[1], z: p[2], vol: l.vol });
    }
  }
  function sayBubble(pl, e, text){
    const d = document.createElement('div'); d.className = 's3-bub'; d.textContent = text;
    pl.hud.appendChild(d); (pl.bubs = pl.bubs || []).push({ e, d, until: performance.now() + 4200 });
  }
  function drawBubbles(pl){
    if (!pl.bubs?.length) return;
    const now = performance.now(), R = ED.R;
    pl.bubs = pl.bubs.filter(b => { if (now > b.until) { b.d.remove(); return false; } return true; });
    for (const b of pl.bubs) { const h = ED.NPC.head(b.e); if (!h) continue; const [x, y, ok] = R.project(h[0], h[1], h[2]); b.d.hidden = !ok; b.d.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`; }
  }
  function drawHealth(){ const pl = ED.playing; if (!pl) return; if (pl.health < pl.maxHealth && !pl.hud.classList.contains('s3-hurt')) pl.hud.classList.toggle('s3-hurt', true); const i = pl.hud.querySelector('.s3-health i'); i.style.width = (pl.health / pl.maxHealth * 100) + '%'; i.parentElement.classList.toggle('low', pl.health < pl.maxHealth * .35); }
  function drawStats(){
    const pl = ED?.playing; if (!pl) return;
    const box = pl.hud.querySelector('.s3-stats'), mp = ED.mp;
    if (mp?.S) {   // по сети — таблица всех игроков (👑 — хозяин мира), очки — от хозяина
      const rows = mpRows(mp.S.players(), pl.role === 'guest' ? null : pl.stats), keys = [...new Set(rows.flatMap(r => Object.keys(r.s)))].slice(0, 4);
      box.hidden = false;
      box.innerHTML = `<table class="s3-lb"><tr><th>👥 ${rows.length}</th>${keys.map(k => `<th>${esc(k)}</th>`).join('')}</tr>`
        + rows.map(r => `<tr${r.me ? ' class="me"' : ''}><td>${r.host ? '👑 ' : ''}${esc(r.nick)}</td>${keys.map(k => `<td>${esc(r.s[k] ?? '–')}</td>`).join('')}</tr>`).join('') + '</table>';
      return;
    }
    const e = Object.entries(pl.stats); box.hidden = !e.length; box.innerHTML = `<b>${esc(pl.nick)}</b>` + e.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
  }
  // строки таблицы игроков: хозяин — первым, потом по порядку входа; свои очки у хозяина — сразу (mine), остальные — данными игроков
  function mpRows(players, mine){
    const rows = players.map(p => ({ id: p.id, nick: String(p.nick || 'Игрок').slice(0, 24), host: !!p.host, me: !!p.me, s: (p.me && mine) || (p.data && typeof p.data.s === 'object' && p.data.s) || {} }));
    return rows.sort((a, b) => (b.host - a.host));
  }
  function drawLabels(){ const pl = ED.playing; pl.hud.querySelector('.s3-labels').innerHTML = Object.values(pl.labels).map(t => `<div>${esc(t)}</div>`).join(''); }
  const EASE = {
    linear: k => k, quad: k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, sine: k => -(Math.cos(PI * k) - 1) / 2,
    back: k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; },
    bounce: k => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; },
    elastic: k => k === 0 || k === 1 ? k : 2 ** (-10 * k) * Math.sin((k * 10 - .75) * (2 * PI) / 3) + 1,
  };
  const lerpColor = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), c = s => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k); return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); };
  function playStep(dt){
    const ed = ED, pl = ed?.playing; if (!pl) return;
    const { P, C, X, rig, SC = ed.SC } = { ...pl, SC: ed.SC };
    const mp = ed.mp, live = pl.role === 'solo' || pl.role === 'host';   // live — этот браузер считает мир
    pl.cmds = 0;
    const Lg = ed.R.lighting;
    if (Lg.cycle > 0) { pl.cycT = (pl.cycT || 0) + dt; if (pl.cycT >= 1.5) { ed.R.setLighting({ time: (Lg.time + pl.cycT * 24 / (Lg.cycle * 60)) % 24 }); pl.cycT = 0; } }
    C.blocked = !!window.D37Settings?.isOpen?.() || !!pl.phoneOn;   // открыто окно ⚙️ или телефон 📱 — персонаж стоит
    C.walk = !!pl.phoneOn && !window.D37Settings?.isOpen?.();   // с телефоном в руке — можно идти (как в ГТА)
    C.step(dt);
    if (C.down('emote') && !C.blocked && pl.H.poseRadial && !ed.e2m) pl.H.poseRadial();   // T (интерфейс 2.0, как в «Мире»): круг позы и эмоций
    if (C.down('pause') && !C.blocked && !(mp && ed.player)) { stopPlay(); return; }   // в комнате по ссылке Esc не выкидывает из игры
    if (C.down('view')) playView(pl);   // V — вид от 1-го / 3-го лица (как в «Мире»)
    // едем на движущейся детали
    const on = P.ch.grounded ? P.ch.onCol?.data?.part : null, onObj = on && SC.get(on);
    if (onObj?.pos && pl.onId === on && pl.onPos) { const dx = onObj.pos[0] - pl.onPos[0], dy = onObj.pos[1] - pl.onPos[1], dz = onObj.pos[2] - pl.onPos[2]; if (dx || dy || dz) { P.ch.x += dx; P.ch.y += dy; P.ch.z += dz; } }
    pl.onId = on; pl.onPos = onObj?.pos ? onObj.pos.slice() : null;
    const mc = pplugAny('moveCam', dt) || rig;   // ракурс «сверху / сбоку / камеры»: куда идти — по ракурсу (studio3d-play.js)
    P.update(dt, C, mc);
    pplug('moved', dt);   // «сбоку» — держим плоскость
    X.update(dt, P, C, rig.fwd(), false);
    // касания (Touched / TouchEnded); касания гостей хозяин считает сам (mpHostStep)
    const now = pl.role === 'wait' ? new Set() : SC.touching(P.ch), SH = pl.SH;
    for (const id of now) if (!pl.touching.has(id)) { touchAct(pl, SC.get(id)); if (live && SH.want.touched.has(id)) scriptEvent('touched', { id, player: 'me' }); }
    if (pl.speedT > 0 && (pl.speedT -= dt) <= 0) P.speedMul = 1;
    if (live) for (const id of pl.touching) if (!now.has(id) && SH.want.touchEnded.has(id)) scriptEvent('touchEnded', { id, player: 'me' });
    pl.touching = now;
    // подсказки едут за своими деталями
    if (pl.items) for (const it of pl.items.values()) { const o = SC.get(it.oid); if (o?.pos) { it.x = o.pos[0]; it.y = o.pos[1]; it.z = o.pos[2]; } }
    if (live) worldStep(dt, pl); else if (mp) mpGuestStep(dt);
    // своё положение — в сеть; приём, отправка, плавные чужие и объекты (у гостя)
    if (mp?.S) {
      mp.S.setMyCharacter(mp.spawned ? { ...P.pose(), vx: P.ch.vx, vy: P.ch.vy, vz: P.ch.vz, on: P.ch.grounded ? P.ch.onCol?.data?.part : null, phone: window.World3D?.phoneCode?.(pl.phoneHand) || 0 } : null);
      mp.S.tick(dt);
      if (pl.role === 'host') mpFlushStats(dt);
    }
    // упал с мира или смерть
    if (P.ch.y < -60 && P.enabled) { pl.health = 0; die(); }
    if (pl.dead) { pl.dead -= dt; if (pl.dead <= 0) respawn(); }
    if (ED?.playing === pl) pplug('step', dt, live);   // режим игры: таймер, раунды, очки (считает тот, кто считает мир)
  }
  // Мир: твины, физика деталей, NPC, скрипты — только у того, кто его считает (один или хозяин комнаты)
  function worldStep(dt, pl){
    const ed = ED, SC = ed.SC, P = pl.P, SH = pl.SH, mp = ed.mp, net = mp?.S && pl.role === 'host' ? mp.S : null;
    // плавные изменения (TweenService)
    for (const tw of pl.tweens.slice()) {
      tw.t += dt; if (tw.t < 0) continue;
      let k = Math.min(1, tw.t / tw.time); const e = (EASE[tw.ease] || EASE.quad)(tw.dir > 0 ? k : 1 - k);
      if (!SC.get(tw.o.id)) { pl.tweens.splice(pl.tweens.indexOf(tw), 1); continue; }
      for (const key of Object.keys(tw.to)) {
        const a = tw.from[key], b = tw.to[key];
        const v = key === 'color' ? lerpColor(a, b, e) : Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * e) : a + (b - a) * e;
        SC.set(tw.o, key, v, true);
      }
      if (k >= 1) {
        if (tw.reverses && tw.dir > 0) { tw.dir = -1; tw.t = 0; continue; }
        if (tw.repeat !== 0) { if (tw.repeat > 0) tw.repeat--; tw.dir = 1; tw.t = 0; continue; }
        pl.tweens.splice(pl.tweens.indexOf(tw), 1);
        if (pl.hasScripts) SH.sync(tw.o.id, Object.fromEntries(Object.keys(tw.to).map(k2 => [k2, tw.o[k2]])));
        scriptEvent('tweenDone', { tid: tw.tid });
      }
    }
    SC.step(dt);
    if (SC.rigid) {
      if (pl.rg !== SC.rigid) { pl.rg = SC.rigid; pl.rmoved = new Set(); SC.rigid.on('fallen', o => { if (SC.get(o.id)) SC.remove(o); }); }
      for (const o of SC.rigid.moved) { pl.rmoved.add(o); net?.markDirty(o); }   // позы пишутся мимо SC.set — сети сразу
      if ((pl.rsyncT = (pl.rsyncT || 0) + dt) >= .1) { pl.rsyncT = 0; if (pl.hasScripts) for (const o of pl.rmoved) if (SC.get(o.id)) SH.sync(o.id, { pos: o.pos, rot: o.rot }); pl.rmoved.clear(); }
    }
    // гости: касания, ускорение, монетки, финиш; NPC → позиции в объектах сцены
    if (net) mpHostStep(dt);
    const gp = net ? mpGuestsPos() : [], me = pl.dead ? [] : [{ id: 'me', x: P.ch.x, y: P.ch.y, z: P.ch.z }];
    ed.NPC.step(dt, gp.length ? me.concat(gp) : me);
    if (pl.hasScripts) SH.tick(dt, [{ id: 'me', pos: [P.ch.x, P.ch.y, P.ch.z] }, ...gp.map(g => ({ id: g.id, pos: [g.x, g.y, g.z] }))]);
  }
  // Вид от 1-го / 3-го лица (V, настройка «Вид»): прицел, свой человечек прячется, на компьютере — захват мыши
  function playView(pl){
    if (pplugAny('view')) return;   // ракурс мира сам решает (сверху, сбоку — без переключения; из-за плеча ↔ 1-е лицо)
    const m = pl.rig.toggle();
    pl.H.crosshair(m === 'first');
    if (m !== 'first') pl.I.unlock();
    msg(m === 'first' ? '👁 Вид от 1-го лица (V — обратно)' : '🎥 Вид от 3-го лица', true);
  }
  function playFrame(dt){
    const ed = ED, pl = ed?.playing; if (!pl) return;
    const { P, A, rig, I, C, H } = pl, R = ed.R, t = performance.now() / 1000;
    I.wantLock = rig.mode === 'first' && !I.touch && !window.D37Settings?.isOpen?.() && !pl.phoneOn;
    A.pose(pl.meKey, P.pose());
    const meA = A.get?.(pl.meKey); if (meA) { meA.hidden = rig.mode === 'first'; meA.phone = pl.phoneHand || ''; meA.fp = meA.hidden ? rig : null; }   // телефон 📱; от 1-го лица — у камеры
    if (ed.mp) mpFrame(dt);   // чужие игроки (по сети) — плавно, со своей внешностью
    const look = pl.look; look.dx = I.look.dx + C.look.dx; look.dy = I.look.dy + C.look.dy; look.zoom = I.zoom * (C.look.zoom || 1);   // колесо, щипок, крестовина ↑/↓
    if (!pplugAny('camera', dt, look)) rig.update(dt, P, look, ed.ph, C);   // ракурс мира (views.js): сверху, сбоку, камеры…
    A.update(dt, t, R.camera.position);
    ambTick(pl);
    ed.NPC.frame(dt, t, R.camera.position);
    window.D37E.models.animate?.(dt, R.camera);
    drawBubbles(pl);
    if (ed.mp) mpTags();
    pl.AU.listener(R.camera.position.x, R.camera.position.y, R.camera.position.z, rig.yaw);
    // клик/тап по детали со скриптом «Clicked»
    for (const tp of I.taps) { const b = R.r.domElement.getBoundingClientRect(); ed.ray.setFromCamera(new R.T.Vector2((tp.x - b.left) / b.width * 2 - 1, -((tp.y - b.top) / b.height) * 2 + 1), R.camera); const h = ed.SC.pick(ed.ray); if (h && pl.clicks.has(h.obj.id)) clickObj(h.obj.id); }
    I.frameEnd(); C.frameEnd();
    ed.FX.update(dt);
    R.update(dt); R.follow(P.ch.x, P.ch.z, P.ch.y);
    playVis();
    pplug('frame', dt);   // табло режима, таймер, подписи команд
    R.render();
    if (H.act) {   // интерфейс 2.0: подпись — у кнопки действия, значок — глагол
      H.prompt(I.touch ? null : pl.X.text, pl.X.progress);
      const vk = P.mode === 'sit' ? '#sit' : pl.X.raw && pl.X.cur ? pl.X.raw : '';
      if (vk !== pl.vk) { pl.vk = vk; H.act(!vk ? null : vk === '#sit' ? { icon: '⬆', label: 'Встать' } : { icon: window.D37E.verbIcon(vk), label: vk }); }
      H.poseIcon(P.mode === 'sit' ? (P.seat?.lie ? 'lie' : 'sit') : P.crouch ? 'crouch' : 'stand');
    } else H.prompt(I.touch ? (pl.X.raw && pl.X.cur ? '✋ ' + pl.X.raw : null) : pl.X.text, pl.X.progress);
    H.stamina(P.stamina / P.maxStamina, P.exhausted);
  }
  // ═══ Интерфейс 2.0 в игре (T-123): круг позы и ☰ ═══
  const S3_BTNS = [{ kind: 'pose', id: 'pose', icon: '⬇', label: 'поза' }, { action: 'interact', icon: '✋', label: 'действие' }, { action: 'jump', icon: '⤒', label: 'прыжок', big: true }];
  const S3_EMO = ['💃', '👋', '😂'];
  const s3Recent = () => { let a = []; try { a = JSON.parse(localStorage.getItem('d37_emo_recent') || '[]'); } catch (e) {} const E3 = window.World3D?.EMOTES || []; const out = Array.isArray(a) ? a.filter(e => E3.includes(e)).slice(0, 3) : []; for (const d of S3_EMO) if (out.length < 3 && !out.includes(d)) out.push(d); return out; };
  function s3Emote(A, e){ try { localStorage.setItem('d37_emo_recent', JSON.stringify([e, ...s3Recent().filter(x => x !== e)].slice(0, 3))); } catch (er) {} A.emote(ED?.playing?.meKey || 'me', e, performance.now() / 1000); }
  // места: скамейки мира (Prefab bench); иначе — на землю (player.js sitHere / lieHere)
  const s3Seats = () => { const out = []; for (const o of ED?.SC?.all?.() || []) if (o.cls === 'Prefab' && o.kind === 'bench' && Array.isArray(o.pos)) out.push({ x: o.pos[0], y: o.pos[1] + .5, z: o.pos[2], yaw: ((o.rot?.[1] || 0) * Math.PI) / 180 }); return out; };
  function s3Pose(H, P, A){
    H.pose({
      current: () => P.mode === 'sit' ? (P.seat?.lie ? 'lie' : 'sit') : P.crouch ? 'crouch' : 'stand',
      items: () => [{ id: 'crouch', icon: '⬇', label: 'Присесть' }, { id: 'sit', icon: '🪑', label: 'Сесть' }, { id: 'lie', icon: '🛌', label: 'Лечь' },
        ...s3Recent().map(e => ({ id: 'emo:' + e, icon: e, label: 'Эмоция' })), { id: 'more', icon: '➕', label: 'Все эмоции' }],
      onPick: it => {
        if (it.id === 'sit') P.sitHere(s3Seats());
        else if (it.id === 'lie') P.lieHere([]);
        else if (it.id.startsWith('emo:')) s3Emote(A, it.id.slice(4));
        else if (it.id === 'more') {
          const pl = ED?.playing; if (!pl) return;
          if (!pl.more) {
            const g = document.createElement('div'); g.className = 'e2-grid';
            for (const e of window.World3D?.EMOTES || []) { const b = document.createElement('button'); b.type = 'button'; b.textContent = e; b.onclick = () => { pl.more.close(); s3Emote(A, e); }; g.appendChild(b); }
            pl.more = H.sheet({ title: '😀 Эмоции', body: g });
          }
          pl.more.open();
        }
      },
    });
  }
  function s3Menu(){
    const ed = ED, SS = window.D37Settings; if (!ed?.playing || !SS?.menu || ed.e2m) return;
    const fsEl = () => ed.box;
    ed.e2m = SS.menu(ed.R.r.domElement.parentElement, {
      title: '🧱 ' + esc(ed.q('.s3-name')?.value || 'Студия 3D'), sub: 'Мир идёт и в меню',
      items: () => [{ id: 'resume', icon: '▶', text: 'Продолжить', primary: true }, ...(window.D37Phone ? [{ id: 'phone', icon: '📱', text: 'Телефон' }] : []), { id: 'set', icon: '⚙️', text: 'Настройки' },
        ...(SS.fsItems?.(fsEl()) || []), { id: 'out', icon: '🖨', text: ed.box.classList.contains('s3-e2out') ? 'Спрятать вывод скриптов' : 'Вывод скриптов' },
        { id: 'stop', icon: '■', text: ed.player ? 'Заново' : 'Стоп — в редактор' }, { id: 'exit', icon: '←', text: 'Выйти из студии', warn: true }],
      onPick: id => {
        if (SS.fsPick?.(id, fsEl(), ed.e2m)) return;
        ed.e2m?.close();
        if (id === 'phone') window.D37Phone?.open?.();
        else if (id === 'set') SS.open?.({ ctx: 'engine' });
        else if (id === 'out') ed.box.classList.toggle('s3-e2out');
        else if (id === 'stop') act('play');
        else if (id === 'exit') exitStudio();
      },
      onClose: () => { ed.e2m = null; ed.playing?.C?.reset_state?.(); },
    });
  }

  // ═══ Игра по сети (js/engine/net.js + net-transport.js) ═══
  // Комната — канал s3-net-<код>, до 8 игроков; хозяин — кто раньше вошёл. Хозяин считает мир: скрипты, NPC, твины, физику
  // деталей, касания гостей (по их проверенным позициям: монетка, финиш, Touched, ускорение — запас скорости в проверке);
  // гость рисует копию и ведёт своего персонажа: смерть, батут, ускорение, чекпоинт — у себя; [E] и клик — событием хозяину.
  // Скрипты про игроков: свой — 'me', гости — их номера в комнате. Объекты — сами (сеть обёрнута вокруг SC.set/add/remove);
  // подсказки и клики скриптов — свойствами объекта prompt / click. Ландшафт, свет, скрипты, авторы моделей — «большими
  // данными» world (новичку и новому хозяину). Ушёл хозяин — новый перезапускает скрипты из world (очки игроков — из их данных).
  const NET_EXTRA = ['touch', 'model', 'fit', 'rate', 'color2', 'look', 'seed', 'act', 'speed', 'radius', 'damage', 'fov', 'team', 'order', 'smat', 'onfire', 'height', 'girth'];   // smat — материал прочности (новый хозяин считает обрушение); onfire — огонь (studio3d-fire.js: гости рисуют пламя; 9 — вечный); height, girth — рост и ствол дерева; предел net.js — 24   // свойства сверх PROPS net.js (fov — камера, team / order — режимы игры)
  const MP_MAX = 8;
  // #/games/studio3d/… : play/<мир>[/<комната>] — выложенный мир (с друзьями), join/<комната> — «Тест вдвоём»
  // T-176 (главная студии): new/<заготовка> — новый мир из заготовки, open/<id мира в браузере> — открыть этот мир
  function mpParam(param){
    const s = String(param || ''), pm = /^play\/([a-z0-9]{4,16})(?:\/([a-z0-9]{4,12}))?$/i.exec(s), jm = /^join\/([a-z0-9]{4,12})$/i.exec(s);
    const nm = /^new\/([a-z0-9-]{2,24})$/i.exec(s), om = /^open\/([a-z0-9]{4,24})$/i.exec(s);
    return pm ? { playId: pm[1], room: pm[2] ? pm[2].toLowerCase() : null } : jm ? { join: jm[1].toLowerCase() } : nm ? { newKind: nm[1].toLowerCase() } : om ? { openId: om[1].toLowerCase() } : {};
  }
  const WORLD_TPL = ['grass', 'empty', 'obby', 'island', 'camp', 'winter'];   // шаблоны миров (template()); заготовки режимов — studioTemplates
  const TPL_NAME = { grass: 'Мой мир', empty: 'Пустой мир', obby: 'Моё обби', island: 'Остров', camp: 'Лагерь у костра', winter: 'Зимний лес' };
  const tplName = v => TPL_NAME[v] || window.D37E.studioTemplates?.[v]?.name || 'Мой мир';
  const newKindOk = k => typeof k === 'string' && (WORLD_TPL.includes(k) || Object.prototype.hasOwnProperty.call(window.D37E?.studioTemplates || {}, k));
  // чем начать редактор: { new: заготовка } | { open: id } | { last: true, bad: адрес был, но не подошёл } — неизвестная заготовка мир не создаёт
  function startPick(o, hasLocal){
    if (o.newKind && newKindOk(o.newKind)) return { new: o.newKind };
    if (o.openId && hasLocal(o.openId)) return { open: o.openId };
    return { last: true, bad: !!(o.newKind || o.openId) };
  }
  const newRoomCode = () => window.GameRoom?.newCode?.() || Array.from({ length: 6 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.random() * 31 | 0]).join('');
  const mpHash = mp => (mp.kind === 'play' && ED?.playId ? `#/games/studio3d/play/${ED.playId}/${mp.code}` : `#/games/studio3d/join/${mp.code}`);
  const mpLink = mp => (window.D37Route ? D37Route.abs(mpHash(mp)) : location.origin + location.pathname + mpHash(mp));   // настоящий адрес (js/ui/router.js)
  const s3Url = h => { if (window.D37Route) D37Route.setUrl(h); else history.replaceState(null, '', h); };   // адрес без перехода
  // Чужая внешность — только бесплатные части (платное «надеть» можно подделкой), свои цвета — бесплатные (как в mir.js)
  function freeLook(look){
    const C = window.D37Char;
    if (!C || !look || typeof look !== 'object') return look && typeof look === 'object' ? look : {};
    const L = C.norm(look);
    for (const s of C.SLOTS) { const p = C.part(s, L[s]); if (!p || p.price > 0 || p.vip) L[s] = C.DEFAULT[s]; }
    for (const s of C.BODY_SLOTS || []) if (typeof look[s] === 'string' && C.CUSTOM?.test(look[s])) L[s] = look[s];
    return L;
  }
  // kind: play — выложенный мир; test — «Тест вдвоём» у автора; join — гость «Теста вдвоём» (мира у него нет, пока не придёт).
  // o.pre — мир уже загружен с сервера (ссылка на выложенный мир с кодом комнаты)
  function mpOpen(code, kind, o = {}){
    const ed = ED, E = window.D37E, pl = ed?.playing; if (!pl || ed.mp) return false;
    const c = sb();
    if (!E.net?.room || !E.net.session || !c) { mpFail(kind, '📡 Сеть не загрузилась — обнови страницу'); return false; }
    const mp = ed.mp = { code, kind, pre: !!o.pre, peers: new Map(), dirty: new Set(), statT: 0, itemsT: 0, waitT: 0, actors: new Set(), tags: new Map(), world: null,
      spawned: pl.role === 'solo', hasWorld: kind !== 'join', t0: performance.now(), warnAt: 0, fixAt: 0 };
    const look = window.D37Char ? window.D37Char.look() : {};
    // ключ — свой на каждую вкладку: две вкладки одного аккаунта («Тест вдвоём») — два игрока, а не один
    let tr = null;
    try { tr = mp.tr = E.net.room('s3', code, { client: c, key: 's3' + Math.random().toString(36).slice(2, 10), nick: pl.nick, max: MP_MAX,
      onFull: () => mpFull(mp), onError: s => mpNetError(mp, s) }); } catch (e) { console.error(e); }
    if (ED !== ed || ed.mp !== mp) return false;   // ошибку уже показали (onError)
    if (!tr) { ed.mp = null; mpFail(kind, '📡 Нет связи с комнатой — обнови страницу'); return false; }
    const live = f => (...a) => { if (ED?.mp === mp && ED.playing) f(...a); };
    mp.S = E.net.session({ transport: tr, scene: ed.SC, nick: pl.nick, info: { look }, extra: NET_EXTRA,
      onHost: live(mpOnHost), onPlayer: live(mpOnPlayer), onGuestEvent: live(mpGuestEvent), onEvent: live(mpEvent),
      onBlob: live((name, u, text) => { if (name === 'world') mpWorld(text()); }), onReady: live(mpReadyCheck),
      onTeleport: live(mpTeleport), onCheat: live(mpCheat),
      // сам прыгнул (возрождение): к точке появления, как в net.js, — или куда разрешил режим игры (чекпоинт гонки)
      validTeleport: (id, wp) => nearSpawn(ed.SC, wp) || !!pplugAny('validTeleport', id, wp) });
    // мой человечек — под номером в комнате: у не выбранных частей тела «отпечаток» ключа, пусть он будет как у других
    const a = pl.A.get(pl.meKey);
    pl.A.remove(pl.meKey); pl.meKey = mp.S.myId; pl.A.add(pl.meKey, look, { x: a?.x ?? pl.P.ch.x, y: a?.y ?? pl.P.ch.y, z: a?.z ?? pl.P.ch.z, yaw: pl.P.yaw });
    mp.waitT = setTimeout(() => { if (ED?.mp === mp && ED.playing?.role === 'wait') mpNetError(mp, 'TIMED_OUT'); }, 12000);
    if (pl.role === 'wait') mpWait('👥 Подключаемся к комнате…', `Код комнаты: ${code}`);
    mpPanel(); renderPInfo(); drawStats();
    return true;
  }
  function nearSpawn(SC, wp){
    const sp = SC.all().filter(x => x.cls === 'Spawn' && Array.isArray(x.pos));
    if (!sp.length) return true;
    return sp.some(s => Math.hypot(s.pos[0] - wp[0], s.pos[2] - wp[2]) < Math.max(s.size?.[0] || 4, s.size?.[2] || 4) / 2 + 3 && Math.abs(s.pos[1] - wp[1]) < 8);
  }
  function mpClose(){
    const ed = ED, mp = ed?.mp; if (!mp) return;
    ed.mp = null;
    clearTimeout(mp.waitT); clearTimeout(mp.orphanT); clearTimeout(mp.blobT);
    try { mp.S?.close(); } catch (e) {}   // закрывает и канал Supabase (tr.close)
    try { mp.tr?.close(); } catch (e) {}
    const pl = ed.playing;
    if (pl) { for (const id of mp.actors) pl.A.remove(id); for (const el of mp.tags.values()) el.remove(); }
    ed.q('.s3-mp')?.remove(); ed.q('.s3-mpwait')?.remove();
    renderPInfo(); drawStats();
  }
  // Кто хозяин: решает комната (самый ранний); смена — при входе почти одновременно или когда хозяин ушёл
  function mpOnHost(isHost, info){
    const ed = ED, mp = ed.mp, pl = ed.playing, prev = pl.role;
    clearTimeout(mp.waitT);
    if (isHost) {
      if (prev === 'host') return;
      pl.role = 'host';
      if (!mp.hasWorld) {   // «Тест вдвоём» по ссылке, а хозяина в комнате нет — ждём 4 с (может, он ещё не виден)
        mpWait('👥 Ждём хозяина комнаты…', `Код комнаты: ${mp.code}`);
        clearTimeout(mp.orphanT);
        mp.orphanT = setTimeout(() => { if (ED?.mp === mp && pl.role === 'host' && !mp.hasWorld) mpFail(mp.kind, '🚪 В комнате никого — хозяин вышел или ссылка устарела. Попроси открыть «👥 Тест вдвоём» ещё раз.'); }, 4000);
        mpPanel(); return;
      }
      if (prev === 'guest') {   // ушёл хозяин: скрипты — заново, из world; подсказки и клики прежних скриптов — убрать
        for (const o of ed.SC.objects.values()) { if (o.prompt) ed.SC.set(o, 'prompt', null, true); if (o.click) ed.SC.set(o, 'click', false, true); }
        pl.prompts = new Map(); pl.clicks = new Map(); syncItems();
        mpRestoreScripts();
      }
      runWorld(pl, prev === 'guest');
      mpHostSetup();
      if (!mp.spawned) mpSpawn(prev === 'wait');
      if (prev === 'guest') { pl.H.toast('👑 Теперь ты хозяин мира', true); print('👑 Хозяин вышел — теперь мир считает этот браузер (скрипты запущены заново)', 'sys'); }
    } else {
      if (prev === 'guest') { mpPanel(); return; }
      if (pl.running) stopWorld(pl);   // вошли почти одновременно или «уснули», а хозяин — другой: мир считает он
      pl.role = 'guest'; mp.peers.clear(); mp.dirty.clear();
      clearTimeout(mp.orphanT);
      if (!mp.spawned) mpWait('🌍 Загружаем мир хозяина…', `Код комнаты: ${mp.code}`);
      mpReadyCheck();
    }
    mpPanel(); drawStats();
  }
  // Стали хозяином: гости — в учёт, подсказки/клики скриптов — в свойства объектов, world — для новичков
  function mpHostSetup(){
    const ed = ED, mp = ed.mp, pl = ed.playing, S = mp.S, SC = ed.SC;
    mp.hasWorld = true;
    for (const p of S.players()) if (!p.me && !mp.peers.has(p.id)) mpPeer(p);
    for (const [id, pr] of pl.prompts) { const o = SC.get(id); if (o) SC.set(o, 'prompt', { ...pr }, true); }
    for (const id of pl.clicks.keys()) { const o = SC.get(id); if (o) SC.set(o, 'click', true, true); }
    const mine = S.players().find(p => p.me)?.data?.s;
    if (mine && typeof mine === 'object' && !Object.keys(pl.stats).length) Object.assign(pl.stats, mine);
    for (const p of S.players()) mp.dirty.add(p.me ? 'me' : p.id);
    if (!S.blob('world')) mpWorldBlob().then(s => { if (ED?.mp === mp && mp.S.isHost && s) mp.S.setBlob('world', s); });
  }
  function mpPeer(p){
    const mp = ED.mp;
    const g = { id: p.id, touching: new Set(), lastC: null, last: null, tp: -1, t0: 0, walk: 16, jump: 50, speedT: 0, finished: false, stats: { ...(p.data && typeof p.data.s === 'object' ? p.data.s : {}) } };
    mp.peers.set(p.id, g);
    return g;
  }
  // «Большие данные» world: ландшафт, свет, скрипты (для нового хозяина), авторы моделей (гость скачает одобренные)
  async function mpWorldBlob(){
    const ed = ED, SC = ed.SC, u = me();
    const scripts = SC.all().filter(o => o.cls === 'Script').map(o => ({ id: o.id, name: o.name, parent: o.parent, code: String(o.code || ''), lang: o.lang || 'js', enabled: o.enabled !== false }));
    const models = Object.fromEntries(ed.remoteAuthors);
    if (u) for (const o of SC.all()) if (o.cls === 'Mesh' && o.model && !models[o.model]) models[o.model] = u.id;   // свои (если выложены — их скачают)
    let terrain = null; try { terrain = await ed.TR.toJSON(); } catch (e) {}
    if (ED !== ed) return null;
    const d = { v: 1, name: ed.q('.s3-name').value.trim().slice(0, 60), terrain, lighting: { ...ed.R.lighting }, scripts, models, settings: SC.settings || {} };   // settings — режим игры и ракурс
    let s = JSON.stringify(d);
    if (s.length > 3e6) { for (const x of d.scripts) if (x.code.length > 2e5) x.code = ''; s = JSON.stringify(d); }   // огромные .wasm новому хозяину не уйдут
    return s;
  }
  // Новый хозяин: скриптов в копии мира нет (они не реплицируются) — кладём из world на прежние места
  function mpRestoreScripts(){
    const ed = ED, SC = ed.SC, list = ED.mp?.world?.scripts;
    if (!Array.isArray(list)) return;
    for (const s of list.slice(0, 500)) {
      if (!s || typeof s.id !== 'string' || SC.get(s.id) || (s.parent && !SC.get(s.parent))) continue;
      try { SC.add('Script', { name: String(s.name || 'Скрипт'), code: String(s.code || ''), lang: window.D37E.langs[s.lang] ? s.lang : 'js', enabled: s.enabled !== false }, s.parent ? SC.get(s.parent) : null, s.id.slice(0, 24)); } catch (e) {}
    }
  }
  function mpOnPlayer(ev, p){
    const ed = ED, mp = ed.mp, pl = ed.playing;
    if (ev === 'join') {
      if (pl.role === 'host' && !p.me) {
        mpPeer(p);
        const c = mp.S.latest(p.id);
        scriptEvent('playerAdded', { p: { id: p.id, name: p.nick || 'Игрок', pos: c ? [c.wx, c.wy, c.wz] : [0, 0, 0], stats: {} } });
        if (Object.keys(pl.labels).length) mp.S.sendEvent('gui', { cmd: 'labels', labels: pl.labels }, p.id);   // надписи скриптов — новичку сразу
      }
      if (!p.me) pl.H.toast(`👋 ${p.nick || 'Игрок'} в игре`, true);
      if (!p.me) pplug('join', p);   // режим игры: новый игрок (у хозяина — в команду, в таблицу)
    } else if (ev === 'leave') {
      if (pl.role === 'host' && mp.peers.has(p.id)) { mp.peers.delete(p.id); scriptEvent('playerRemoving', { id: p.id }); }
      pl.A.remove(p.id); mp.actors.delete(p.id);
      const tg = mp.tags.get(p.id); if (tg) { tg.remove(); mp.tags.delete(p.id); }
      if (!p.me) pl.H.toast(`🚪 ${p.nick || 'Игрок'} вышел`);
      if (!p.me) pplug('leave', p);
    }
    mpPanel(); drawStats();
  }
  // У хозяина: события гостей — [E], клик (только если гость рядом), смерть/возрождение — в скрипты
  function mpGuestEvent(ty, d, from){
    const ed = ED, mp = ed.mp, pl = ed.playing;
    if (pl.role !== 'host' || from === mp.S.myId || !mp.peers.has(from)) return;
    if (pplugAny('hostEvent', ty, d, from)) return;   // режим игры: удар гостя, его смерть и т. п.
    const id = d && typeof d.id === 'string' ? d.id : null, o = id ? ed.SC.get(id) : null, c = mp.S.latest(from);
    const near = r => !!(c && o?.pos && Math.hypot(c.wx - o.pos[0], c.wy - o.pos[1], c.wz - o.pos[2]) <= r + Math.max(...(o.size || [2, 2, 2])) / 2);
    if (ty === 'prompt') { if (o && pl.prompts.has(id) && near(8)) scriptEvent('prompt', { id, player: from }); }
    else if (ty === 'clicked') { if (o && pl.clicks.has(id) && near(60)) scriptEvent('clicked', { id, player: from }); }
    else if (ty === 'died' || ty === 'respawned') scriptEvent(ty, { player: from });
  }
  // У гостя: события хозяина (только от хозяина: чужое «всем» — пересланное от гостя — не слушаем)
  function mpEvent(ty, d, from){
    const ed = ED, mp = ed.mp, pl = ed.playing;
    if (from !== mp.S.hostId || !d || typeof d !== 'object') return;
    if (pplugAny('guestEvent', ty, d)) return;   // режим игры и ракурс от хозяина (studio3d-play.js)
    if (ty === 'player') { if (['walk', 'jump', 'health', 'maxHealth', 'respawn', 'message'].includes(d.cmd)) playerCmd(d.cmd, d.v); }
    else if (ty === 'gui') guiCmd({ cmd: String(d.cmd || ''), key: String(d.key ?? '').slice(0, 30), text: String(d.text || '').slice(0, 140), labels: d.labels });
    else if (ty === 'sound') soundCmd({ name: String(d.name || ''), pos: d.pos });
    else if (ty === 'hurt') hurt(+d.dmg || 0);
    else if (ty === 'say') { const e = ed.NPC.list.get(String(d.id)); if (e) sayBubble(pl, e, String(d.text || '').slice(0, 80)); }
    else if (ty === 'coin') pl.AU.play('coin');
    else if (ty === 'finish') finishFx(d);
  }
  // Гость получил world: ландшафт и свет (если мира с сервера нет), авторы моделей — и ещё раз грузим пустые коробки
  async function mpWorld(text){
    const ed = ED, mp = ed.mp;
    let d = null; try { d = JSON.parse(text); } catch (e) {}
    if (!d || typeof d !== 'object') return;
    mp.world = d;
    for (const [mid, au] of Object.entries(d.models || {}).slice(0, 300)) if (typeof au === 'string') ed.remoteAuthors.set(mid, au);
    if (!mp.pre && ed.playing.role !== 'host') {
      if (d.terrain && typeof d.terrain === 'object') { const ok = await ed.TR.fromJSON(d.terrain).catch(() => false); if (!ok) ed.TR.setEnabled(d.terrain.enabled !== false); }
      else ed.TR.setEnabled(false);
      if (ED?.mp !== mp) return;
      ed.ground.visible = !ed.TR.enabled;
      if (d.lighting && typeof d.lighting === 'object') ed.R.setLighting(d.lighting);
      if (typeof d.name === 'string' && d.name.trim()) ed.q('.s3-name').value = d.name.slice(0, 60);
      for (const o of ed.SC.all()) if (o.cls === 'Mesh' && o.model && !window.D37E.models.cached(o.model)) ed.SC.set(o, 'model', o.model, true);
      if (d.settings && typeof d.settings === 'object') { ed.SC.settings = JSON.parse(JSON.stringify(d.settings)); pplug('settings'); }   // ракурс и режим мира друга
    }
    mpReadyCheck();
  }
  // Гость: мир пришёл целиком (sync) и world есть (или ждали 6 с) — появляемся
  function mpReadyCheck(){
    const ed = ED, mp = ed.mp, pl = ed.playing;
    if (pl.role !== 'guest' || mp.spawned || !mp.S.ready) return;
    if (!mp.pre && !mp.world && !mp.worldLate) {
      if (!mp.blobT) mp.blobT = setTimeout(() => { if (ED?.mp !== mp) return; mp.blobT = 0; mp.worldLate = true; mpReadyCheck(); }, 6000);
      return;
    }
    mpSpawn(true);
  }
  function mpSpawn(fresh){
    const ed = ED, mp = ed.mp, pl = ed.playing, P = pl.P;
    if (fresh) { const sp = spawnPoint(); pl.sp = sp; P.place(sp[0], sp[1], sp[2], 0); pl.rig.snap(sp[0], sp[1], sp[2]); }
    P.enabled = true; pl.dead = 0; pl.health = pl.maxHealth; drawHealth();
    pl.t0 = performance.now(); pl.checkOn = false; pl.finished = false; pl.touching = new Set();
    for (const l of pl.amb || []) l.h.stop();
    pl.amb = null;   // звуки окружения — заново (эффекты пришли по сети)
    mp.spawned = true; mp.hasWorld = true;
    ed.q('.s3-mpwait')?.remove();
    msg(pl.role === 'guest' ? '👥 Ты в мире друга! WASD — идти, Пробел — прыжок, E — действие' : '▶ Играешь! WASD — идти, Пробел — прыжок, E — действие', true);
  }
  // Хозяин передвинул (скрипт) или вернул назад (слишком быстро): net.js сам отметит телепорт
  function mpTeleport(p, kind){
    const pl = ED.playing, mp = ED.mp;
    pl.P.place(p[0], p[1], p[2]);
    if (kind === 'fix' && performance.now() - mp.fixAt > 8000) { mp.fixAt = performance.now(); pl.H.toast('⚠️ Связь отстаёт — хозяин вернул тебя назад', false); }
  }
  const mpTeleported = () => { if (ED?.mp?.S && ED.mp.spawned) ED.mp.S.teleported(); };   // прыгнул сам (возрождение, телепорт скриптом у себя)
  function mpCheat(id, info){
    const mp = ED.mp; if (performance.now() - mp.warnAt < 5000) return;
    mp.warnAt = performance.now();
    print(`⚠️ ${mp.S.players().find(p => p.id === id)?.nick || 'Игрок'}: движение не прошло проверку (${info.why}) — вернули назад`, 'warn');
  }
  function mpFull(mp){
    if (ED?.mp !== mp) return;
    const pl = ED.playing, kind = mp.kind;
    mpClose();
    if (pl?.role === 'wait' && mp.pre) mpSolo('🚪 Комната заполнена (8 из 8) — играешь один');
    else mpFail(kind, '🚪 Комната заполнена — в ней уже 8 игроков');
  }
  function mpNetError(mp, why){
    if (ED?.mp !== mp) return;
    const pl = ED.playing;
    if (pl?.role === 'wait') {
      const kind = mp.kind; mpClose();
      if (mp.pre) mpSolo('📡 Не получилось подключиться к комнате — играешь один'); else mpFail(kind, '📡 Не получилось подключиться к комнате. Обнови страницу.');
    } else if (pl && performance.now() - mp.warnAt > 10000) { mp.warnAt = performance.now(); pl.H.toast('📡 Связь с комнатой прервалась — переподключаемся…', false); }
  }
  // Сеть не вышла, а мир есть — играем одни (и адрес — без кода комнаты)
  function mpSolo(text){
    const ed = ED, pl = ed?.playing; if (!pl) return;
    pl.role = 'solo'; ed.q('.s3-mpwait')?.remove();
    runWorld(pl); pl.P.enabled = true; pl.t0 = performance.now();
    if (ed.playId) { ed.roomCode = null; try { s3Url('#/games/studio3d/play/' + ed.playId); if (typeof gamesParam !== 'undefined') gamesParam = 'play/' + ed.playId; } catch (e) {} }
    msg(text, false);
  }
  function mpFail(kind, text){
    const ed = ED; if (!ed) return;
    mpClose();
    if (ed.playing && ed.playing.role !== 'solo') ed.playing.P.enabled = false;
    const w = mpWait(esc(text));
    if (w) w.insertAdjacentHTML('beforeend', `<div class="s3-mpr">${kind === 'play' && ed.playId ? '<button type="button" data-a="mp:solo">▶ Играть одному</button>' : ''}<button type="button" data-a="exit">← Выйти</button></div>`);
  }
  function mpWait(html, sub){
    const ed = ED, view = ed?.q('.s3-view'); if (!view) return null;
    let w = ed.q('.s3-mpwait');
    if (!w) { w = document.createElement('div'); w.className = 's3-mpwait'; view.appendChild(w); }
    w.innerHTML = `<div>${html}</div>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    return w;
  }
  // «👥 Играть с друзьями» в выложенном мире: комната, ссылка в адресе (без перезагрузки игры) и в буфере
  function mpStart(){
    const ed = ED; if (!ed?.player?.row || ed.mp) return;
    if (!ed.playing) startPlay();
    const code = newRoomCode();
    try { s3Url(`#/games/studio3d/play/${ed.playId}/${code}`); if (typeof gamesParam !== 'undefined') gamesParam = `play/${ed.playId}/${code}`; } catch (e) {}
    ed.roomCode = code;
    if (mpOpen(code, 'play')) mpCopyLink('👥 Комната создана — ссылка скопирована, отправь друзьям');
  }
  // «👥 Тест вдвоём» в редакторе: играем и открываем комнату; вторая вкладка (или друг) — по ссылке join/<код>
  function mpTest(){
    const ed = ED; if (!ed || ed.player || ed.mp) return;
    if (!ed.playing) startPlay();
    if (mpOpen(newRoomCode(), 'test')) { mpCopyLink('👥 Ссылка для друга скопирована: он войдёт в твой мир, пока ты играешь'); print('👥 Тест вдвоём: ' + mpLink(ED.mp), 'sys'); }
  }
  function mpCopyLink(text){
    const mp = ED?.mp; if (!mp) return;
    const link = (window.D37Ref?.wrap || (u => u))(mpLink(mp)), w = navigator.clipboard?.writeText(link);   // 👥 с кодом приглашения (js/core/ref.js)
    if (w) w.then(() => msg(text || '🔗 Ссылка скопирована', true), () => prompt('Скопируй ссылку:', link)); else prompt('Скопируй ссылку:', link);
  }
  function mpPanel(){
    const ed = ED, mp = ed?.mp, view = ed?.q('.s3-view'); if (!view) return;
    let box = ed.q('.s3-mp');
    if (!mp) { box?.remove(); return; }
    if (!box) { box = document.createElement('div'); box.className = 's3-mp'; view.appendChild(box); }
    const list = mp.S ? mp.S.players() : [], role = ed.playing?.role, host = list.find(p => p.host);
    const who = role === 'host' ? '👑 Ты хозяин мира' : role === 'guest' ? `👑 Хозяин: ${esc(host?.nick || '…')}` : 'Подключаемся…';
    box.innerHTML = `<div class="s3-mph"><b>👥 Вместе</b><span>${Math.max(1, list.length)}/${MP_MAX}</span></div><div class="s3-mps">${who} · код ${esc(mp.code)}</div>`
      + `<div class="s3-mpr"><button type="button" data-a="mp:link" title="Скопировать ссылку на комнату">🔗 Ссылка</button>${mp.kind === 'test' ? '<button type="button" data-a="mp:tab" title="Открыть комнату во второй вкладке">↗ Вторая вкладка</button>' : ''}</div>`;
  }
  // хозяин — всем гостям (себе — сам)
  const mpAll = (ty, d) => { const mp = ED?.mp; if (mp?.S && ED.playing?.role === 'host') mp.S.sendEvent(ty, d, 'all'); };
  // Команды скриптов гостю (у хозяина): телепорт и скорость — с разрешением в проверке движения, очки — данными игрока
  function peerCmd(pid, cmd, v){
    const mp = ED.mp, g = mp?.peers.get(pid); if (!g || ED.playing.role !== 'host') return;
    const S = mp.S;
    if (cmd === 'teleport') { if (okVec(v)) S.teleport(pid, v.slice()); }
    else if (cmd === 'stat') { if (v && typeof v.k === 'string') setStat(pid, v.k.slice(0, 20), typeof v.v === 'number' ? Math.round(v.v * 100) / 100 : String(v.v).slice(0, 20)); }
    else if (cmd === 'walk') { g.walk = Math.max(0, Math.min(100, +v || 0)); S.setLimits(pid, { walk: g.walk * (g.speedT > 0 ? 1.8 : 1) }); S.sendEvent('player', { cmd, v: g.walk }, pid); }
    else if (cmd === 'jump') { g.jump = Math.max(0, Math.min(200, +v || 0)); S.setLimits(pid, { jump: g.jump }); S.sendEvent('player', { cmd, v: g.jump }, pid); }
    else if (cmd === 'health' || cmd === 'maxHealth') S.sendEvent('player', { cmd, v: +v || 0 }, pid);
    else if (cmd === 'respawn') S.sendEvent('player', { cmd }, pid);
    else if (cmd === 'message' && v) S.sendEvent('player', { cmd, v: { text: String(v.text || '').slice(0, 140) } }, pid);
  }
  // Касания вдоль пути (снимки гостя приходят 5–15 раз в секунду): точки через 0,5 ед., не больше 12
  function sweepTouch(SC, tch, from, to, out){
    const d = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), n = Math.min(12, Math.ceil(d / .5));
    for (let i = n ? 1 : 0; i <= n; i++) {
      const k = n ? i / n : 1;
      tch.x = from[0] + (to[0] - from[0]) * k; tch.y = from[1] + (to[1] - from[1]) * k; tch.z = from[2] + (to[2] - from[2]) * k;
      for (const id of SC.touching(tch)) out.add(id);
    }
    return out;
  }
  // Хозяин, каждый шаг: касания гостей по их проверенным позициям, ускорение кончилось, NPC — в объекты сцены
  function mpHostStep(dt){
    const ed = ED, mp = ed.mp, pl = ed.playing, S = mp.S, SC = ed.SC, SH = pl.SH;
    const tch = mp.tch || (mp.tch = { x: 0, y: 0, z: 0, r: pl.P.ch.r, h: pl.P.standH });
    for (const g of mp.peers.values()) {
      if (g.speedT > 0 && (g.speedT -= dt) <= 0) S.setLimits(g.id, { walk: g.walk });
      const c = S.latest(g.id);
      if (!c || c === g.lastC) continue;
      if (!g.t0) g.t0 = performance.now();   // время финиша — от первого шага гостя в мире
      const p = [c.wx, c.wy, c.wz], now = sweepTouch(SC, tch, g.last && g.tp === c.tp ? g.last : p, p, new Set());
      for (const id of now) if (!g.touching.has(id)) { const o = SC.get(id); if (!o) continue; hostTouch(g, o); if (SH.want.touched.has(id)) scriptEvent('touched', { id, player: g.id }); }
      for (const id of g.touching) if (!now.has(id) && SH.want.touchEnded.has(id)) scriptEvent('touchEnded', { id, player: g.id });
      g.touching = now; g.last = p; g.tp = c.tp; g.lastC = c;
    }
    // NPC ходят своей физикой, а объект сцены стоит на месте — пишем позу в объект, гости увидят
    for (const e of ed.NPC.list.values()) {
      const P = e.P, o = e.o; if (!P || SC.get(o.id) !== o) continue;
      const x = Math.round(P.ch.x * 100) / 100, y = Math.round(P.ch.y * 100) / 100, z = Math.round(P.ch.z * 100) / 100, yaw = Math.round((((P.yaw * 180 / PI) % 360) + 360) % 360);
      if (o.pos[0] !== x || o.pos[1] !== y || o.pos[2] !== z || o.rot?.[1] !== yaw) { o.pos = [x, y, z]; o.rot = [0, yaw, 0]; S.markDirty(o); }
    }
  }
  // Касание гостя без кода (у хозяина): ускорение — запас скорости в проверке движения, монетка, финиш
  function hostTouch(g, o){
    if (pplugAny('touch', g.id, o)) return;   // режим игры (у хозяина — и за гостей)
    const ed = ED, mp = ed.mp, t = o.touch; if (!t) return;
    if (t === 'speed') { g.speedT = 3.6; mp.S.setLimits(g.id, { walk: g.walk * 1.8 }); }
    else if (t === 'coin') { ed.SC.remove(o); addStat(g.id, 'Монеты', 1); mp.S.sendEvent('coin', {}, g.id); }
    else if (t === 'finish' && !g.finished) {
      g.finished = true;
      const sec = ((performance.now() - (g.t0 || mp.t0)) / 1000).toFixed(1);
      setStat(g.id, 'Время', sec);
      const d = { who: g.id, sec, at: o.pos.slice() }; finishFx(d); mpAll('finish', d);
    }
  }
  // где гости (для NPC и скриптов): последние проверенные позиции
  function mpGuestsPos(){
    const mp = ED.mp, out = [];
    for (const g of mp.peers.values()) { const c = mp.S.latest(g.id); if (c) out.push({ id: g.id, x: c.wx, y: c.wy, z: c.wz }); }
    return out;
  }
  function mpFlushStats(dt){
    const mp = ED.mp; if (!mp.dirty.size || (mp.statT -= dt) > 0) return;
    mp.statT = .25;
    for (const pid of mp.dirty) { const s = statsOf(pid); if (s) mp.S.setPlayerData(pid === 'me' ? mp.S.myId : pid, { s: { ...s } }); }
    mp.dirty.clear();
    drawStats();
  }
  // Гость, 4 раза в секунду: подсказки [E] и клики — из свойств объектов (их пишет хозяин)
  function mpGuestStep(dt){
    const ed = ED, mp = ed.mp, pl = ed.playing;
    if ((mp.itemsT -= dt) > 0) return;
    mp.itemsT = .25;
    if (pl.role !== 'guest') return;
    const pr = new Map(), cl = new Map();
    for (const o of ed.SC.objects.values()) {
      if (o.prompt && typeof o.prompt === 'object' && o.prompt.text) pr.set(o.id, { text: String(o.prompt.text).slice(0, 40), hold: Math.max(0, Math.min(10, +o.prompt.hold || 0)) });
      if (o.click === true) cl.set(o.id, true);
    }
    const sig = m => [...m].map(([k, v]) => k + (v === true ? '' : ':' + v.text + ':' + v.hold)).join('|');
    if (sig(pr) !== sig(pl.prompts) || sig(cl) !== sig(pl.clicks)) { pl.prompts = pr; pl.clicks = cl; syncItems(); }
    if (!mp.spawned && ed.q('.s3-mpwait small') && mp.S.ready === false) ed.q('.s3-mpwait small').textContent = `Код комнаты: ${mp.code} · пришло объектов: ${ed.SC.objects.size}`;
  }
  // Кадр: чужие игроки — плавно (net.js), своя внешность; у гостя NPC шагают по скорости (позиции — от хозяина)
  function mpFrame(dt){
    const ed = ED, mp = ed.mp, pl = ed.playing; if (!mp.S) return;
    const A = pl.A, seen = new Set();
    for (const r of mp.S.remotes()) {
      seen.add(r.id);
      if (!A.get(r.id)) A.add(r.id, freeLook(r.info?.look), { x: r.pose.x, y: r.pose.y, z: r.pose.z, yaw: r.pose.yaw });
      A.pose(r.id, r.pose);
    }
    for (const id of mp.actors) if (!seen.has(id)) { A.remove(id); const tg = mp.tags.get(id); if (tg) { tg.remove(); mp.tags.delete(id); } }
    mp.actors = seen;
    if (pl.role === 'guest' && dt > 0) for (const e of ed.NPC.list.values()) {
      const a = ed.NPC.A.get(e.key); if (!a) continue;
      const v = e.gx === undefined ? 0 : Math.hypot(a.x - e.gx, a.z - e.gz) / dt;
      e.gv = (e.gv || 0) + (v - (e.gv || 0)) * Math.min(1, dt * 8); e.gx = a.x; e.gz = a.z;
      a.moving = e.gv > .4; a.speed = e.gv;
    }
  }
  // Подписи над головами чужих игроков (👑 — хозяин мира)
  function mpTags(){
    const ed = ED, mp = ed.mp, pl = ed.playing, box = pl.hud.querySelector('.s3-tags'); if (!mp.S || !box) return;
    for (const p of mp.S.players()) {
      if (p.me) continue;
      const a = pl.A.get(p.id); let el = mp.tags.get(p.id);
      if (!a) { if (el) el.hidden = true; continue; }
      if (!el) { el = document.createElement('div'); el.className = 's3-tag'; box.appendChild(el); mp.tags.set(p.id, el); }
      const name = (p.host ? '👑 ' : '') + String(p.nick || 'Игрок').slice(0, 24);
      if (el.textContent !== name) el.textContent = name;
      const [x, y, ok] = ed.R.project(a.x, a.y + pl.A.top(p.id) * (1 - .3 * (a.crouch || 0)) + .35, a.z);
      el.hidden = !ok;
      if (ok) el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
    }
  }

  // ═══ Выход ═══
  async function exitStudio(){
    const wasPlayer = !!ED?.player;
    if (ED?.playing) stopPlay();
    if (ED?.dirty) await save(true);
    unmount();
    location.hash = wasPlayer || (typeof STUDIO_ONE !== 'undefined' && STUDIO_ONE) ? '#/games/studio' : '#/games';   // T-176: из редактора — на главную студии (одна дверь)
  }
  function unmount(){
    const ed = ED; if (!ed) return;
    ext('unmount');
    try { mpClose(); } catch (e) {}   // комната и канал Supabase — сразу (и до SC.dispose: сеть обёрнута вокруг сцены)
    ED = null;
    try { ed.offCtx?.(); ed.offFb?.(); window.D37Full?.release(ed.box); } catch (e) {}   // настройки/полный экран, страж графики
    try { if (ed.playing) { const pl = ed.playing; pplug('stop'); pl.phoneOff?.(); pl.loop.stop(); pl.SH.stop(); pl.I.dispose(); pl.C.dispose(); pl.H.dispose(); pl.A.dispose(); for (const l of pl.amb || []) l.h.stop(); } } catch (e) {}
    if (ed.dirty && ed.SC && !ed.playing) save(true, ed);
    clearInterval(ed.autosave);
    ed.loop?.stop(); ed.ro?.disconnect();
    window.removeEventListener('keydown', ed.kd, true); window.removeEventListener('keyup', ed.ku, true); window.removeEventListener('blur', ed.blur); window.removeEventListener('pagehide', ed.onHide);
    try { ed.B?.dispose(); ed.SC?.dispose(); ed.NPC?.dispose(); ed.FX?.dispose(); ed.TR?.dispose(); ed.G?.dispose(); window.D37E.models.releaseAll?.(); window.D37E.models.dispose?.(); ed.R?.dispose(); } catch (e) {}   // модели: копии на GPU — с этим рендерером
    ed.box.remove();
    document.documentElement.classList.remove('s3-open');
  }

  // ═══ Модель со скелетом: выбор действия (свои клипы из файла + общие действия D37E.skel для гуманоидов; T-131) ═══
  const ACT_RU = { 'loco.idle': '🧍 Стоит', 'loco.walk.fwd': '🚶 Идёт', 'loco.walk.back': '🚶 Идёт назад', 'loco.walk.left': '🚶 Шагает влево', 'loco.walk.right': '🚶 Шагает вправо',
    'loco.jog.fwd': '🏃 Бежит трусцой', 'loco.sprint.fwd': '🏃 Бежит быстро', 'stance.crouch.idle': '🧎 Присел', 'stance.crouch.fwd': '🧎 Крадётся', 'carry.carry.idle': '📦 Держит ящик',
    'carry.carry.fwd': '📦 Несёт ящик', 'loco.idle.fidget_look': '👀 Оглядывается', 'loco.idle.fidget_shift': '🧍 Переминается', 'loco.idle.fidget_hands': '🤲 Трёт руки',
    'gesture.stretch': '🙆 Потягивается', 'loco.turn.l90': '↩️ Поворот влево', 'loco.turn.r90': '↪️ Поворот вправо', 'hit.flinch.front': '😖 Вздрагивает' };
  function actSelect(o, md){
    const A = window.D37E.models.actions(md), cur = o.act || '';
    const opt = (v, t) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(t)}</option>`;
    let s = opt('', '✨ Само (стоит)') + opt('none', '⏸ Без движения');
    if (A.own.length) s += `<optgroup label="Из файла модели">${A.own.map(n => opt(n, n)).join('')}</optgroup>`;
    if (A.lib.length) s += `<optgroup label="Общие действия">${A.lib.map(n => opt(n, ACT_RU[n] || n)).join('')}</optgroup>`;
    return `<label class="s3-lbl">🦴 Действие (${esc(A.bones)} костей)<select data-p="act">${s}</select></label>`;
  }

  // ═══ Расширения студии (инструменты, набор предметов, ИИ-помощник — каждый своим файлом, без правок здесь) ═══
  // window.D37E.studioExt.push({ id, mount(api), unmount(), select(sel, selSet), play(), stop() }) — до или после загрузки
  // студии (подключённое позже получит mount сразу, если студия открыта). api.slot — место для кнопок в верхней панели.
  // Мир меняй через api: insert / pushHist (до правки — для «Отменить») / markDirty / refresh; SC = api.ed.SC.
  const STUDIO_API = {
    get ed(){ return ED; }, q: s => ED?.q(s), get slot(){ return ED?.q('.s3-ext') || null; },
    insert: (cls, props) => insert(cls, props), select: (o, add) => select(o, add), setSel: list => setSel(list), selected: () => ED ? selList() : [],
    pushHist: label => pushHist(label), markDirty: () => markDirty(), refresh: () => { renderTree(); renderProps(); updateGizmo(); },
    msg: (t, ok) => msg(t, ok), print: (t, kind) => print(t, kind), setBottom: b => setBottom(b), showCode: o => showCode(o),
    playing: () => !!ED?.playing,
    // Ядро редактора для своего ввода (пальцы, геймпад, виды): луч, выбор, стрелки, перетаскивание, камера, команды
    core: {
      rayAt: (x, y) => ED.rayAt(x, y),
      centerRay(){ const ed = ED; ed.ray.setFromCamera(new ed.R.T.Vector2(0, 0), ed.R.camera); return ed.ray; },
      pick: (ray, alt) => pickAt(ray, alt),
      gizmoHover: ray => ED.G.hover(ray),
      gizmoDown(ray){ if (!ED.G.down(ray)) return false; pushHist('drag'); return true; },
      gizmoDrag(ray){ const r = ED.G.drag(ray); if (r && ED.sel) applyTransform(r); return !!r; },
      gizmoUp(){ const ch = ED.G.up(); if (!ch) ED.hist.pop(); else tutStep('move'); ext('dragEnd'); renderProps(); updateGizmo(); return ch; },
      // studio-eng S2: стрелки в движке — шаг перетаскивания ({pos, rot, size}, как G.drag) и конец (были ли изменения)
      applyXf(r){ if (r && ED.sel) applyTransform(r); },
      gizmoDone(ch){ if (!ch) ED.hist.pop(); else tutStep('move'); ext('dragEnd'); renderProps(); updateGizmo(); },
      dragPart: (ray, st) => ED.dragPart(ray, st),
      dragEnd(st){ if (st?.started) { ext('dragEnd'); renderProps(); updateGizmo(); } },
      fly: (dx, dy, dz) => flyMove(dx, dy, dz),
      flySpeed: () => ED.flySpeed || FLY.def,
      focus: () => { if (!extAny('focus')) focusSel(); },   // studio-eng S3: двойной тап и «Показать» — камерой движка, если она есть
      tool: t => { if (t) setTool(t); return ED.tool; },
      undo: redo => undo(!!redo),
      duplicate: () => duplicate(), remove: () => remove(), group: () => groupSel(), ungroup: () => ungroupSel(),
      copy: cut => copySel(!!cut), paste: () => paste(),
      menu: a => menuAct(a), act: (a, b) => act(a, b || null), openMenu: (kind, btn) => openMenu(kind, btn), closeMenu: () => closeMenu(),
      play: () => { if (!ED.playing) startPlay(); }, stop: () => { if (ED.playing) stopPlay(); },
      ext: fn => { if (fn === 'play' || fn === 'stop') ext(fn); },   // игра на нашем движке (studio3d-d37.js): урок, листы, подсказки — как при игре здесь
      save: quiet => save(quiet), insertPoint: () => insertPoint(), moveBy: (o, d) => moveBy(o, d), turnAround: (o, c, dy) => turnAround(o, c, dy),
      updateGizmo: () => updateGizmo(), renderProps: () => renderProps(), renderTree: () => renderTree(), setPanel: p => setPanel(p), hint: t => hint(t),
      selTop: () => selTop(), tut: k => tutStep(k), npcPresets: () => NPC_PRESETS, colors: () => COLORS.slice(),
    },
  };
  function ext(fn, ...a){
    for (const x of window.D37E?.studioExt || []) { try { x[fn]?.(...a); } catch (e) { console.error('студия, расширение ' + (x.id || '?'), e); } }
  }
  // первое расширение, которое «взяло» событие (вернуло не пусто), — дальше студия его не обрабатывает. Чужой мир — без расширений
  function extAny(fn, ...a){
    if (!ED || ED.player) return null;
    for (const x of window.D37E?.studioExt || []) { if (typeof x[fn] !== 'function') continue; try { const r = x[fn](...a); if (r) return r; } catch (e) { console.error('студия, расширение ' + (x.id || '?'), e); } }
    return null;
  }
  // значение по цепочке расширений (html меню и свойств, значок в Проводнике)
  function extReduce(fn, v, ...a){
    if (!ED || ED.player) return v;
    for (const x of window.D37E?.studioExt || []) { if (typeof x[fn] !== 'function') continue; try { const r = x[fn](v, ...a); if (r !== undefined && r !== null) v = r; } catch (e) { console.error('студия, расширение ' + (x.id || '?'), e); } }
    return v;
  }

  // ═══ Модули игры (режим игры, ракурс камеры — js/games/studio3d-play.js): работают ВСЕГДА — и в редакторе, и в чужом мире,
  // и у гостя. window.D37E.studioPlay.push({ id, start(papi), world(restore), unworld(), step(dt, live), moveCam(dt), moved(dt),
  // camera(dt, look), frame(dt), touch(pid, obj) → true — забрал, died(pid), respawned(pid), respawnDelay(pid) → { v, text },
  // spawnAt(pid) → [x, y, z], view() → true — V не переключает, join(p), leave(p), hostEvent(ty, d, from), guestEvent(ty, d),
  // cmd(d) — Game.* / Camera.* из скриптов, settings(), stop() }
  function pplug(fn, ...a){
    for (const x of window.D37E?.studioPlay || []) { if (typeof x[fn] !== 'function') continue; try { x[fn](...a); } catch (e) { console.error('студия, модуль игры ' + (x.id || '?'), e); } }
  }
  function pplugAny(fn, ...a){
    for (const x of window.D37E?.studioPlay || []) { if (typeof x[fn] !== 'function') continue; try { const r = x[fn](...a); if (r) return r; } catch (e) { console.error('студия, модуль игры ' + (x.id || '?'), e); } }
    return null;
  }
  // Что модулям игры можно делать с игрой: игроки, телепорт, урон, очки, сеть (хозяин ↔ гости), скрипты
  const PLAY_API = {
    get ed(){ return ED; }, get pl(){ return ED?.playing || null; }, get SC(){ return ED?.SC || null; }, get R(){ return ED?.R || null; }, get mp(){ return ED?.mp || null; },
    role: () => ED?.playing?.role || null,
    live: () => { const r = ED?.playing?.role; return r === 'solo' || r === 'host'; },
    myId: () => ED?.mp?.S?.myId || 'me',
    // игроки, которых видит этот браузер: я ('me') и (у хозяина) гости — с проверенными позициями
    players(){
      const ed = ED, pl = ed?.playing; if (!pl) return [];
      const P = pl.P, out = [{ id: 'me', name: pl.nick, me: true, host: pl.role !== 'guest', pos: [P.ch.x, P.ch.y, P.ch.z], dead: !!pl.dead }];
      const mp = ed.mp;
      if (mp?.S) for (const p of mp.S.players()) {
        if (p.me) continue;
        const c = mp.S.latest(p.id), r = c ? null : mp.S.remotes().find(x => x.id === p.id)?.pose;
        out.push({ id: p.id, name: String(p.nick || 'Игрок').slice(0, 24), me: false, host: !!p.host, pos: c ? [c.wx, c.wy, c.wz] : r ? [r.x, r.y, r.z] : null, yaw: r?.yaw });
      }
      return out;
    },
    toast: (t, ok) => ED?.playing?.H.toast(t, ok), msg: (t, ok) => msg(t, ok), print: (t, k) => print(t, k),
    respawn: () => respawn(), die: () => die(), hurt: dmg => hurt(dmg), finishFx: d => finishFx(d),
    teleport(pid, p, yaw){ const pl = ED?.playing; if (!pl || !okVec(p)) return; if (pid === 'me' || pid === PLAY_API.myId()) { pl.P.place(p[0], p[1], p[2], yaw); mpTeleported(); } else ED.mp?.S?.teleport(pid, p.slice()); },
    setStat: (pid, k, v) => setStat(pid, k, v), addStat: (pid, k, d) => addStat(pid, k, d), stats: pid => statsOf(pid),
    peerCmd: (pid, cmd, v) => peerCmd(pid, cmd, v), playerCmd: (cmd, v) => playerCmd(cmd, v),
    sendAll: (ty, d) => mpAll(ty, d),
    sendTo: (pid, ty, d) => { const S = ED?.mp?.S; if (S && ED.playing?.role === 'host') S.sendEvent(ty, d, pid); },
    sendHost: (ty, d) => { const S = ED?.mp?.S; if (S && ED.playing?.role === 'guest') S.sendEvent(ty, d); },
    scriptEvent: (ev, data) => scriptEvent(ev, data),
    sync: () => syncItems(), drawStats: () => drawStats(), sound: (name, pos) => soundCmd({ name, pos }),
    spawnPoint: () => spawnPoint(),
  };
  {   // список расширений: push после загрузки студии — сразу mount
    const E = window.D37E = window.D37E || {}, list = E.studioExt = E.studioExt || [];
    E.studioPlay = E.studioPlay || [];   // модули игры (studio3d-play.js) — без mount, зовутся при каждом ▶
    const push = list.push;
    list.push = (...xs) => { const n = push.apply(list, xs); if (ED?.SC && !ED.playId) for (const x of xs) { try { x.mount?.(STUDIO_API); } catch (e) { console.error(e); } } return n; };
  }

  // после входа (D37Intent) — ❤ миру ПОСТАВИТЬ (ugc_like переключает: стоял уже — вернуть)
  window.D37Intent?.on('place_like', async a => {
    const id = String(a?.id || '').slice(0, 64);
    if (!id) return { ok: false };
    let r = await rpc('ugc_like', { p_id: id });
    if (r?.ok && r.liked === false) r = await rpc('ugc_like', { p_id: id });
    if (!r?.ok) return { ok: false, msg: 'Не получилось поставить ❤ — нажми ещё раз' };
    const row = ED?.player?.row;
    if (row && row.id === id) { row.likes = r.likes; try { renderPInfo(); } catch (e) {} }
    return { ok: true, msg: '❤ Поставлено' };
  });

  window.GAME_IMPL = window.GAME_IMPL || {};
  window.GAME_IMPL.studio3d = { mount, unmount, _test: { EXAMPLES, AI_TASK, state: () => ED, template, generateHills, NET_EXTRA, mpParam, sweepTouch, mpRows, freeLook, newKindOk, startPick, tplName, WORLD_TPL } };
})();
