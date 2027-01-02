// ═══════════════════════════════════════
//  🎮 ПЛАТФОРМА D37 — главное меню «как в Роблоксе, только лучше» + игра нового движка внутри сайта (T-159 первая версия, EP7 13.11)
// ═══════════════════════════════════════
// Раздел /hub (PAGES.hub, js/ui/router.js): плитки «Играть» (долина: добыча, крафт, стройка — сцена valley), «Творческий режим» (/hub/creative — отдельный мир, свободный полёт; T-163), «Гардероб» (лёгкий: только персонаж, без мира; T-163), «Мир Денчика»,
// «Студия», «Мини-игры» (раздел игр сайта — одной плиткой, сам раздел не трогаем), «Позвать друга». /hub/play и /hub/wardrobe — игра
// поверх сайта: экран загрузки с настоящим прогрессом, холст движка, «← На сайт», ⛶ на весь экран.
// Движок (Rust → wasm) — папка HUB_ENGINE (js/core/config.js; сейчас /d37/ — там же тестовая страница движка). С ним говорит только
// engine-host.js из той же папки (мост v1, crates/d37-web/src/bridge.rs): сюда — кто играет (id, ник, мир для детей), образ,
// гардероб; оттуда — готов, мир загружен, образ поменялся, пора сохранить, события («приземлился», «поплыл»), ошибки.
// Образ: D37Settings 'd37body' / 'd37look' (js/core/settings.js) — вошёл: едет в аккаунт (privacy.sql prefs_set), гость: только браузер.
// Мир: байты сохранения движка (D37S v1: место, время, образ + разделы игры) — IndexedDB 'd37-hub' (браузер главный), вошёл — копия в
// облаке D37Cloud (ugc.sql cloud_saves, игра 'engine', мир 'planet'; пределы — cloud_rule на сервере). Ошибки движка — d37Err (errlog).
// Откат — HUB_ON = false. Тест: node scripts/hub-e2e.cjs (настоящий Chrome: меню, игра, образ после перезагрузки — гость и вход).
// T-166 (владелец 18.11: «игры должны автоматически подхватывать новые настройки движка… и мы могли спокойно что-то поменять»): игра —
// маленький пакет данных /d37-config/games/<id>.json (id, сцена, канал движка stable / preview или закреплённая сборка, свои отличия
// настроек) поверх ОДНОЙ папки движка; общие настройки — /d37-config/engine.json; строка site_config 'engine_config' — только при
// HUB_CONFIG_LIVE (js/core/config.js, выкл.). Файлы читает engine-host.js параллельно с wasm, проверяет таблица ключей движка.
// Как менять — docs/D37_CONFIG.md. Вылет движка: сообщение и «Перезагрузить» рисует engine-host.js, отчёт — d37Err, сохранение после
// вылета не пишется.
(() => {
  const root = typeof window !== 'undefined' ? window : globalThis;
  if (root.D37Hub) return;
  const ON = () => { try { return typeof HUB_ON === 'undefined' || !!HUB_ON; } catch (e) { return true; } };
  // R-LATE-1203-09: меню «как в Роблоксе» (js/features/hub2.js). На своём компьютере (localhost) тест может закрепить вид: localStorage d37_hub_v2 = '0' / '1'
  const V2 = () => { try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { const o = localStorage.getItem('d37_hub_v2'); if (o === '0' || o === '1') return o === '1'; } } catch (e) {} try { return typeof HUB_V2 !== 'undefined' && !!HUB_V2; } catch (e) { return false; } };
  const BASE = () => { try { return typeof HUB_ENGINE === 'string' && /^\/[a-z0-9/_-]*\/$/i.test(HUB_ENGINE) ? HUB_ENGINE : '/d37/'; } catch (e) { return '/d37/'; } };
  const $ = id => document.getElementById(id);
  const me = () => { try { return typeof currentUser !== 'undefined' && currentUser ? currentUser : null; } catch (e) { return null; } };
  const prof = () => { try { return typeof currentProfile !== 'undefined' && currentProfile ? currentProfile : null; } catch (e) { return null; } };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) { if (root.D37Ic && /\b(?:hub-btn|hub-pbtn|hub-sheet-h|jn-h|jn-lbl|jn-quick|jn-mk|hc-go|md-h2)\b/.test(cls || '')) root.D37Ic.label(e, text); else e.textContent = text; } return e; };   // «🔗 …» в заголовке и кнопке — линейный значок (js/core/ic.js)
  const S = () => root.D37Settings || null;
  const ym = goal => { try { root.ym && root.ym(113596397, 'reachGoal', goal); } catch (e) {} };
  const report = (where, msg) => { try { root.d37Err && root.d37Err('engine:' + where, new Error(String(msg || '').slice(0, 200))); } catch (e) {} };

  // ═══ Плитки меню (одна таблица; названия — владельца) ═══
  // T-176: плитка «Студия» — главная студии («Создать режим», игры, 3D-миры); STUDIO_ONE = false — сразу «Студия 3D», как раньше
  const STUDIO_ONE_ON = typeof STUDIO_ONE !== 'undefined' && !!STUDIO_ONE;
  // игры движка, в которые играют вместе: список пишет движок (js/core/engine-games.js) — плитка, адрес, название и сцена новой игры берутся отсюда
  const LIST = Array.isArray(root.D37_ENGINE_GAMES) ? root.D37_ENGINE_GAMES : [], OWN = Object.fromEntries(LIST.map(g => [g.id, g]));
  const TILES = [
    ...(OWN.newyear ? [{ id: 'newyear', page: 'e-newyear', icon: '🎄', title: 'Новый год с dan4ik37', sub: 'Снежный двор, ёлка, сцена и салют — встречаем вместе, в одной комнате', href: '/hub/play/newyear', cls: 'hub-t-mini' }] : []),   // 31.12: первой в меню; выключатель ENGINE_NEWYEAR (js/core/config.js), сборка — d37-config/games/newyear.json
    { id: 'play', big: 1, icon: '🌍', title: 'Играть', sub: 'Твой мир на планете — от клетки до космоса: руби, строй, зови людей в племя. Всё сохраняется', href: '/hub/play', cls: 'hub-t-play' },
    { id: 'wardrobe', icon: '👕', title: 'Гардероб', sub: 'Девочка, мальчик или манекен, цвета каждой части', href: '/hub/wardrobe', cls: 'hub-t-ward' },
    { id: 'creative', icon: '🪐', title: 'Творческий режим', sub: 'Отдельный мир: строй что угодно без материалов, летай над планетой, меняй время и погоду, зови зверей. Без голода и опасностей — своё сохранение', href: '/hub/creative', cls: 'hub-t-planet' },
    { id: 'world', icon: '🌍', title: 'Мир Денчика', sub: 'Город, кафе и столики с играми — онлайн', href: '/play/world', cls: 'hub-t-world', age: '12+' },
    { id: 'studio', icon: '🧱', title: 'Студия', sub: STUDIO_ONE_ON ? 'Создай свой режим, игру или 3D-мир' : 'Построй свой 3D-мир со скриптами', href: STUDIO_ONE_ON ? '/play/studio' : '/play/studio3d', cls: 'hub-t-studio' },
    { id: 'klet', icon: '🟢', title: 'Клеточки', sub: 'Ешь, расти, делись — теперь на движке D37: с ботами, а в комнате — с друзьями', href: '/hub/play/klet2', cls: 'hub-t-mini' },
    ...(typeof ENGINE_BOARD !== 'undefined' && ENGINE_BOARD ? [{ id: 'board', icon: '❌', title: 'Крестики-нолики', sub: 'На движке D37: один, с ботами — или с людьми на сервере, вдвоём на одном экране', href: '/hub/play/board', cls: 'hub-t-mini' }] : []),   // R-LATE-1204-01 тип 1 (sys/board), откат — ENGINE_BOARD
    { id: 'hole2', icon: '🕳️', title: 'Чёрная дыра 2', sub: 'Глотай всё вокруг и расти — на движке D37: с ботами, а в комнате — с друзьями', href: '/hub/play/hole2', cls: 'hub-t-mini' },   // T-176 S3: движок game hole2 play, комнаты — как у klet2
    ...(typeof ENGINE_WORMS !== 'undefined' && ENGINE_WORMS ? [{ id: 'worms', icon: '🐛', title: 'Червячки 2', sub: 'Ползай под землёй, ешь и ныряй под чужие хвосты — с ботами, а в комнате — с друзьями', href: '/hub/play/worms', cls: 'hub-t-mini' }] : []),   // R-LATE-1223-24: движок game worms play; выключатель ENGINE_WORMS (js/core/config.js); старые «Червячки» (/play/chervyachki) остаются
    { id: 'kolesoboy', icon: '🚗', title: 'Колесобой — пре-демо', sub: 'Пре-демо: машины и мяч на настоящей планете — с ботами' + (typeof ROOMS_ON !== 'undefined' && ROOMS_ON.kolesoboy === false ? '' : ', а в комнате — с друзьями'), href: '/hub/play/kolesoboy', cls: 'hub-t-mini' },   // 19.12 владелец: «выложить, но написать пре-демо»
    { id: 'pzh', icon: '💣', title: 'Пж Зарегай 2 — пре-демо', sub: 'Пре-демо: раунды «заложи / обезвредь» с оружием — с ботами' + (typeof ROOMS_ON !== 'undefined' && ROOMS_ON.pzh === false ? '' : ', а в комнате — с друзьями'), href: '/hub/play/pzh', cls: 'hub-t-mini' },
    { id: 'mini', icon: '🎲', title: 'Мини-игры', sub: 'Шахматы, «5 букв», дурак, клеточки и ещё 50 игр', href: '/play', cls: 'hub-t-mini' },
    { id: 'invite', icon: '📍', title: 'Позвать друга', sub: 'Ссылка с кодом — и вы на одной планете', act: 'invite', cls: 'hub-t-invite' },
    { id: 'howto', icon: '🎓', title: 'Как играть', sub: 'Кнопки на телефоне и на ПК', act: 'howto', cls: 'hub-t-howto' },
    { id: 'gfx', icon: '✨', title: 'Графика', sub: '', act: 'gfx', cls: 'hub-t-gfx' },
    { id: 'save', icon: '💾', title: 'Сохранение', sub: 'Пока пусто — начни игру', act: 'save', cls: 'hub-t-save' },
    { id: 'shots', icon: '📸', title: 'Снимки', sub: 'F2 в игре — кадр сюда (последние 12)', act: 'shots', cls: 'hub-t-shots' },
  ];
  // у игры из списка нет своей плитки выше — она делается сама (menu: false — без плитки: её открывают не из меню)
  for (const g of LIST) if (g.menu && !TILES.some(t => t.href === '/hub/play/' + g.id) && !(g.id === 'board' && typeof ENGINE_BOARD !== 'undefined' && !ENGINE_BOARD))
    TILES.splice(TILES.findIndex(t => t.id === 'mini'), 0, { id: g.id, page: g.page, icon: g.icon, title: g.title, sub: g.about + (typeof ROOMS_ON !== 'undefined' && ROOMS_ON[g.id] === false ? '. С ботами' : '. С ботами, а в комнате — с друзьями'), href: '/hub/play/' + encodeURIComponent(g.id), cls: 'hub-t-mini', ...(g.age ? { age: g.age + '+' } : {}) });
  // Графика игры (только вид — игра одинаковая): выбор живёт в этом браузере; «Простой режим» — WebGL2 вместо WebGPU
  const GFX = [
    { id: 'auto', label: 'Авто', sub: 'Телефон — быстро, ПК — обычно' },
    { id: 'low', label: 'Низкая', sub: 'Для слабых телефонов' },
    { id: 'mid', label: 'Средняя', sub: 'Средние тени и облака' },
    { id: 'high', label: 'Высокая', sub: 'Тени, облака, вода — на максимум' },
    { id: 'ultra', label: 'Ультра', sub: 'Как высокая, и дальше видно' },
    { id: 'gl', label: 'Простой режим', sub: 'WebGL2 — если игра не запускается' },
  ];
  // Качество — одно с настройками сайта и меню игры (D37Settings.engineGfx, js/core/gfx-settings.js); здесь своё только «Простой режим».
  const gfxNow = () => {
    let gl = false; try { gl = localStorage.getItem('d37_hub_gfx') === 'gl'; } catch (e) {}
    const E = window.D37Settings?.engineGfx, v = gl ? 'gl' : (E?.sync(), E?.get()) || 'auto';
    return GFX.find(g => g.id === v) || { id: v, label: 'Своя', sub: 'Настроено в игре' };
  };

  // ═══ Сохранение в браузере: IndexedDB 'd37-hub' / 'saves' (нет базы — в памяти до закрытия вкладки) ═══
  const MEM = new Map();
  let dbp = null;
  function db(){
    if (dbp) return dbp;
    dbp = new Promise(res => {
      try {
        const rq = root.indexedDB.open('d37-hub', 1);
        rq.onupgradeneeded = () => { try { rq.result.createObjectStore('saves'); } catch (e) {} };
        rq.onsuccess = () => res(rq.result);
        rq.onerror = () => res(null);
        rq.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
    return dbp;
  }
  // Кто только ищет сохранение, базу не создаёт (26.12): если уйти со страницы в миг первого создания, Chrome изредка (3 раза из 57) больше
  // не отвечает про эту базу до перезапуска браузера, и «Твой мир» искал бы сохранения вечно. Базу создаёт первая запись, из игры.
  async function noBase(){
    if (dbp) return false;
    try { const l = await Promise.race([root.indexedDB.databases(), new Promise(r => setTimeout(() => r(null), 3000))]); return !!l && !l.some(x => x.name === 'd37-hub'); } catch (e) { return false; }   // старый браузер — как раньше
  }
  async function idbGet(k){
    await adoptBye();
    if (await noBase()) return MEM.get(k) || null;
    const d = await db(); if (!d) return MEM.get(k) || null;
    return new Promise(res => { try { const r = d.transaction('saves', 'readonly').objectStore('saves').get(k); r.onsuccess = () => res(r.result || null); r.onerror = () => res(MEM.get(k) || null); } catch (e) { res(MEM.get(k) || null); } });
  }
  async function idbPut(k, v){
    MEM.set(k, v);
    const d = await db(); if (!d) return false;
    return new Promise(res => { try { const t = d.transaction('saves', 'readwrite'); t.objectStore('saves').put(v, k); t.oncomplete = () => res(true); t.onerror = t.onabort = () => res(false); } catch (e) { res(false); } });   // fix-first 22.12: «места нет» — это abort без error
  }
  // fix-first 22.12: прочитать ключи → решить → записать ОДНОЙ транзакцией (обрыв или вторая вкладка не портят ни мир, ни копии).
  // plan([значения]) → Map/массив [ключ, значение | null — удалить] или null. → { ok — записано на диск, mem — базы нет, живёт до закрытия вкладки }
  async function idbTx(keys, plan){
    const d = await db();
    if (!d) { const out = plan(keys.map(k => MEM.get(k) ?? null)); if (out) for (const [k, v] of out) { if (v == null) MEM.delete(k); else MEM.set(k, v); } return { ok: false, mem: true }; }
    return new Promise(res => {
      let er = '';
      try {
        const t = d.transaction('saves', 'readwrite'), s = t.objectStore('saves'), got = new Array(keys.length).fill(null);
        let left = keys.length;
        const run = () => { try { const out = plan(got); if (out) for (const [k, v] of out) { if (v == null) s.delete(k); else s.put(v, k); } } catch (e) { er = String(e && e.message || e); try { t.abort(); } catch (x) {} } };
        keys.forEach((k, i) => { const r = s.get(k); r.onsuccess = () => { got[i] = r.result ?? null; if (!--left) run(); }; });
        t.oncomplete = () => res({ ok: true });
        t.onerror = t.onabort = () => res({ ok: false, error: er || String(t.error && t.error.name || 'abort') });
      } catch (e) { res({ ok: false, error: String(e && e.message || e) }); }
    });
  }

  // ═══ Прощальная запись (26.12): закрытие вкладки и обновление страницы обрывают IndexedDB на полпути, и пропадала последняя минута игры.
  // localStorage пишется сразу, до конца обработчика: мир кладём туда, а при следующем чтении он переходит на своё место (adoptBye). ═══
  const BYE = 'd37_bye', BYE_B = 'd37_bye_b', BYE_MAX = 4000000;
  function sayBye(){
    const h = st.h;
    if (!h || !SAVES(st.mode, st.opt) || st.crashed || st.hold) return false;
    try {
      const b = h.save();
      if (!okSave(b) || b.length > BYE_MAX) return false;
      let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
      localStorage.removeItem(BYE); localStorage.setItem(BYE_B, s);
      localStorage.setItem(BYE, JSON.stringify({ w: slot(), at: Date.now(), gt: Math.round(playSeconds()) }));   // последним: есть он — есть и мир
      return true;
    } catch (e) { dropBye(); return false; }
  }
  function dropBye(){ try { localStorage.removeItem(BYE); localStorage.removeItem(BYE_B); } catch (e) {} }
  let byeP = null;
  function adoptBye(){
    if (byeP) return byeP;
    let m = null, s = '';
    try { m = JSON.parse(localStorage.getItem(BYE) || 'null'); if (m) s = localStorage.getItem(BYE_B) || ''; } catch (e) { return null; }
    if (!m) return null;
    const bytes = Uint8Array.from(s, c => c.charCodeAt(0));
    if (typeof m.w !== 'string' || !Number.isFinite(m.at) || !okSave(bytes)) { dropBye(); return null; }
    return byeP = (async () => {
      let r = { ok: false };
      try {
        const [head] = await new Promise(res => { let got = [null]; idbTx([m.w], v => { got = v; return null; }).then(() => res(got)); });
        if (head && ((+head.at || 0) >= m.at || (+head.chosen || 0) >= m.at)) r = { ok: true };   // обычная запись успела или мир уже сменили сами
        else { const rec = { bytes, at: m.at, gt: +m.gt || 0, cloud: null }; r = RING ? await RING.put(m.w, rec, {}) : await idbTx([m.w], ([h]) => { rec.cloud = Object.assign({ on: false, ver: null }, h && h.cloud, { dirty: true }); return [[m.w, rec]]; }); }
      } catch (e) {}
      if (r.ok) dropBye();
      byeP = null;
    })();
  }

  // ═══ Облако (js/core/cloud.js грузится по требованию; гостю не нужно) ═══
  let cloudP = null;
  function cloud(){
    if (root.D37Cloud) return Promise.resolve(root.D37Cloud);
    if (!cloudP) cloudP = new Promise(res => { const s = document.createElement('script'); s.src = '/js/core/cloud.js'; s.onload = () => res(root.D37Cloud || null); s.onerror = () => { cloudP = null; res(null); }; document.head.appendChild(s); });
    return cloudP;
  }
  const GAME = 'engine', WORLD = 'planet', SHOTS = 'shots';
  const EXTRA_WORLDS = {
    large: { scene: 'world_large', slot: 'planet-large', title: 'Большая планета D37', label: 'Большая планета' },
    random: { scene: 'world_random', slot: 'planet-random', title: 'Случайная планета D37', label: 'Случайная планета' },
  };
  // режимы игры: play — главный мир (долина: добыча, крафт, стройка; сцена valley), creative — «Творческий режим» (T-163: отдельный мир,
  // свободный полёт с орбиты, без выживания; старый адрес /hub/planet ведёт туда же), wardrobe — лёгкий гардероб (T-163: персонаж один
  // на подставке, без планеты — сцена wardrobe; в игре гардероб по-прежнему B / 👕)
  const MODES = { play: 'valley', creative: 'creative', planet: 'creative', wardrobe: 'wardrobe' };
  const SLOT = { play: WORLD, creative: 'creative', planet: 'creative' };   // у творческого мира своё сохранение (и в облаке — мир 'creative')
  // 19.12 пре-демо: режимы движка на своей сцене — один против ботов (не комнаты); мир игрока не читают и не сохраняют
  const SOLO = { kolesoboy: { title: '🚗 Колесобой — пре-демо', lt: 'Открываем «Колесобой» (пре-демо)' }, pzh: { title: '💣 Пж Зарегай 2 — пре-демо', lt: 'Открываем «Пж Зарегай 2» (пре-демо)' } };
  const SAVES = (m, opt) => !!SLOT[m] && !Object.hasOwn(ROOMS, opt) && !Object.hasOwn(SOLO, opt);
  const ownSlot = () => (st.mode === 'play' && EXTRA_WORLDS[st.opt]?.slot) || SLOT[st.mode] || WORLD;
  // fix-first 22.12: общая планета (?join=<КОД>) — чужое состояние: у каждого своя запись «<слот>-shared», свой мир она не затирает
  const slot = () => ownSlot() + (st.shared ? '-shared' : '');
  const SPAWNS = { home: 1, orbit: 1, new: 1, tribe: 1, large: 1, random: 1, klet: 1, pzh: 1, ...Object.fromEntries(LIST.map(g => [g.id, 1])) };   // что можно открыть по /hub/play/<…>
  // ep39: файл арены, который страница арены положила перед переходом в комнату (эта вкладка, не старше 30 минут)
  const arenaText = () => { try { const a = JSON.parse(sessionStorage.getItem('d37_umode_file') || 'null'); return a && typeof a.text === 'string' && a.text.length <= 65536 && Date.now() - (+a.t || 0) < 1800000 ? a.text : undefined; } catch (e) { return undefined; } };
  // «играть с людьми» включено у этой игры? (js/core/config.js ROOMS_ON; без него общий мир выключен)
  const roomsOn = g => { try { return ROOMS_ON[g] !== false; } catch (e) { return g !== 'world'; } };
  const OWN_GROUND = { pzh: 1 };   // R-LATE-1224-15 «пол невидимый»: у двора своя земля, а сборки до провода 15 не передают её из Worker на страницу — мир идёт в потоке страницы. Убрать вместе со сборкой, где провод ≥ 15
  const ROOMS = Object.fromEntries(LIST.map(g => [g.id, 1]));   // режимы с комнатами: мир игрока они не читают и не меняют
  const J = () => root.D37Join && root.D37Join.ON() ? root.D37Join : null;   // T-174: комнаты, вход по коду и ссылке, «к другу» (js/features/join.js)
  // W11 «Играть вместе»: общий мир на нашем сервере миров (движок: crates/d37-server, deploy/oracle). /hub/play?join=<КОД>
  // (и /play/d37?join=<КОД>) открывает мир с этим кодом. NET_URL — адрес сервера (wss://…: сайт на https); '' — сервер ещё
  // не включён: игра идёт в своём мире и говорит об этом. Откат — NET_URL = ''.
  const NET_URL = '';
  // fix-first 22.12: копии сохранений (js/features/hub-saves.js: до 5 на мир, испорченное не затирается); нет файла — одна запись, как раньше
  const RING = root.D37HubSaves ? root.D37HubSaves.make({ tx: idbTx, ok: okSave }) : null;
  // T-166: какая игра (пакет данных /d37-config/games/<id>.json) и на каком движке. Канал stable = HUB_ENGINE (/d37/), preview =
  // /d37-preview/; engine.build — закреплённая сборка (ищется в stable, preview, /d37-builds/<id>/; нет — stable и отчёт).
  const CFG_DIR = '/d37-config/';
  const CHANNELS = { stable: () => BASE(), preview: () => '/d37-preview/' };
  const gameId = (mode, opt) => EXTRA_WORLDS[opt]?.scene || (opt === 'klet' ? 'klet' : ROOMS[opt] || SOLO[opt] ? opt : mode === 'play' ? 'valley' : mode === 'planet' ? 'creative' : mode);
  const cfgLive = () => { try { return typeof HUB_CONFIG_LIVE !== 'undefined' && !!HUB_CONFIG_LIVE; } catch (e) { return false; } };
  // 24.12: срок ожидания считается только пока страница жива. Раньше это был один setTimeout: при занятом компьютере (страница стояла
  // 3 с) он срабатывал первым и выбрасывал уже пришедший ответ — закреплённая сборка «не находилась», и игра молча открывалась на
  // старом движке. Сбой связи пробуем ещё дважды; «нет файла» (404) — сразу null. HUB_ASK — для теста.
  const HUB_ASK = { step: 250, pause: [300, 900] };
  async function askText(url, ms){
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    let left = Math.ceil((ms || 2500) / HUB_ASK.step);
    const iv = setInterval(() => { if (--left <= 0) { clearInterval(iv); try { ctl && ctl.abort(); } catch (e) {} } }, HUB_ASK.step);
    try { const r = await fetch(url, { cache: 'no-cache', signal: ctl ? ctl.signal : undefined }); return r.ok ? await r.text() : r.status >= 500 ? undefined : null; } catch (e) { return undefined; } finally { clearInterval(iv); }
  }
  async function getText(url, ms){
    for (let i = 0; ; i++) {
      const t = await askText(url, ms);
      if (t !== undefined) return t;
      if (i >= HUB_ASK.pause.length) return null;
      await new Promise(res => setTimeout(res, HUB_ASK.pause[i]));
    }
  }
  // последний прочитанный файл игры: сеть подвела — берём его, а не старый движок
  const PACK_KEY = 'd37_pack_';
  async function packText(id){
    const t = await getText(CFG_DIR + 'games/' + id + '.json', 6000);
    try {
      if (t) { JSON.parse(t); if (t.length < 16384) localStorage.setItem(PACK_KEY + id, t); return t; }
      const old = localStorage.getItem(PACK_KEY + id);
      if (old) { report('pin', 'games/' + id + ' не прочитан — прошлый'); return old; }
    } catch (e) { return t; }
    report('pin', 'games/' + id + ' не прочитан');
    return t;
  }
  // То же для любого обещания: ждём не дольше ms ЖИВОГО времени страницы; ответ, который пришёл, пока страница стояла, не теряется
  const within = (p, ms) => new Promise(res => {
    let left = Math.ceil(ms / HUB_ASK.step);
    const done = v => { clearInterval(iv); res(v); }, iv = setInterval(() => { if (--left < 0) done(null); }, HUB_ASK.step);
    Promise.resolve(p).then(done, () => done(null));
  });
  // строка владельца site_config 'engine_config' (тот же формат, что у файлов) — мгновенно, без выкладки; только по флагу
  async function siteLayer(){
    if (!cfgLive()) return null;
    try {
      if (typeof sbClient === 'undefined' || !sbClient) return null;
      const q = sbClient.from('site_config').select('value').eq('key', 'engine_config').maybeSingle();
      const r = await within(q, 1500);
      const v = r && r.data && r.data.value;
      return typeof v === 'string' && v.length < 65536 ? v : null;
    } catch (e) { return null; }
  }
  async function buildAt(base){
    const t = await getText(base + 'build.json', 6000);
    try { const b = t && JSON.parse(t); return b && /^[0-9a-f]{6,16}$/.test(String(b.id || '')) ? b : null; } catch (e) { return null; }
  }
  // пакет игры + выбор движка: { id, text (файл игры или null), base, build, channel, pin, note }
  async function resolveGame(id){
    const [text, stable, site] = await Promise.all([packText(id), buildInfo(), siteLayer()]);
    let pack = null; try { pack = text ? JSON.parse(text) : null; } catch (e) { pack = null; }
    const eng = pack && pack.engine && typeof pack.engine === 'object' ? pack.engine : {};
    const channel = CHANNELS[eng.channel] ? eng.channel : 'stable';
    const pin = /^[0-9a-f]{6,16}$/.test(String(eng.build || '')) ? String(eng.build) : '';
    let base = CHANNELS[channel](), build = channel === 'stable' ? stable : await buildAt(base), note = '';
    if (pin) {
      if (stable && stable.id === pin) { base = BASE(); build = stable; }
      else {
        // архив первым: все игры закреплены за /d37-builds/<id>/, а /d37-preview/ обычно нет — его 404 стоил лишнего запроса перед каждым запуском
        const arch = channel === 'preview' && build && build.id === pin ? null : await buildAt('/d37-builds/' + pin + '/');
        if (arch && arch.id === pin) { base = '/d37-builds/' + pin + '/'; build = arch; }
        else {
          const pre = channel === 'preview' ? build : await buildAt('/d37-preview/');
          if (pre && pre.id === pin) { base = '/d37-preview/'; build = pre; }
          else { base = BASE(); build = stable; note = 'pin ' + pin + ' нет — stable'; report('pin', note); }
        }
      }
    }
    if (!build) { base = BASE(); build = stable; }
    const key = v => typeof v === 'string' && /^[a-z0-9_]{1,32}$/.test(v);
    const scene = key(pack?.scene) ? pack.scene : '';
    let variants = [];
    if (Object.hasOwn(ROOMS, id) && id !== 'umode') {
      try {
        const rows = JSON.parse(await getText(CFG_DIR + 'variants/' + id + '.json'));
        if (Array.isArray(rows)) variants = rows.filter(v => key(v?.id) && key(v.scene) && typeof v.title === 'string').slice(0, 12);
      } catch (e) { /* основная сцена открывается отдельно */ }
    }
    return { id, text, scene, variants, base, build: build || {}, channel: pin && !note ? 'pin' : channel, pin, note, site };
  }
  const JOIN_RE = /^[A-HJKMNP-Z2-9]{6}$/;   // как CODE_ALPHABET сервера: без I, L, O, 0, 1
  const joinCode = () => { try { const c = String(new URLSearchParams(location.search).get('join') || '').trim().toUpperCase(); return JOIN_RE.test(c) ? c : ''; } catch (e) { return ''; } };
  const newJoinCode = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = new Uint8Array(6); try { crypto.getRandomValues(b); } catch (e) { for (let i = 0; i < 6; i++) b[i] = Math.random() * 256 | 0; } return Array.from(b, x => A[x % A.length]).join(''); };
  // fix-first 22.12: код своей общей планеты — один и тот же сутки (второе «Позвать друга» не уводит позванных раньше на другую планету)
  const CODE_KEY = 'd37_world_code', CODE_MS = 24 * 3600000;
  function worldCode(fresh){
    let c = null; try { c = JSON.parse(localStorage.getItem(CODE_KEY) || 'null'); } catch (e) {}
    const age = c ? Date.now() - +c.t : NaN;
    const code = !fresh && c && JOIN_RE.test(String(c.c)) && age >= 0 && age < CODE_MS ? c.c : newJoinCode();
    try { localStorage.setItem(CODE_KEY, JSON.stringify({ c: code, t: Date.now() })); } catch (e) {}
    return code;
  }
  // «Путь» от клетки до космоса: шаги (как в движке, assets/game/hub/path.ron) и где игрок — из байтов сохранения (раздел progress
  // мира: «(v:1,stage:S,era:E,…»); стадия 0 клетка, 1 существо, 2 человек; эпоха E0..E7 → шаг пути
  const PATH = [['🦠', 'Клетка'], ['🐟', 'Существо'], ['🔥', 'Племя'], ['🏡', 'Посёлок'], ['🏰', 'Город'], ['🏭', 'Заводы'], ['🚀', 'Космос']];
  const ERA_STEP = [2, 3, 3, 4, 5, 5, 6, 6];
  function pathStep(rec){
    try {
      if (!rec || !rec.bytes || !rec.bytes.length) return -1;
      const t = new TextDecoder('utf-8', { fatal: false }).decode(rec.bytes);
      const m = /\(v:1,stage:(\d),era:(\d)/.exec(t);
      if (!m) return 2;   // мир без записи о пути (старые сохранения) — человек в племени
      const stage = +m[1], era = +m[2];
      return stage < 2 ? stage : (ERA_STEP[era] != null ? ERA_STEP[era] : 2);
    } catch (e) { return -1; }
  }
  function pathPanel(step){
    const box = el('div', 'hub-path');
    box.setAttribute('aria-label', 'Путь: от клетки до космоса');
    box.appendChild(el('b', 'hub-path-h', step >= 0 ? 'Твой путь' : 'Путь: от клетки до космоса'));
    const row = el('ol', 'hub-path-row');
    PATH.forEach(([ic, name], k) => {
      const li = el('li', 'hub-path-s' + (k === step ? ' on' : k < step ? ' done' : ''));
      li.append(el('span', 'hub-path-ic', ic), el('span', 'hub-path-n', name));
      if (k === step) li.setAttribute('aria-current', 'step');
      row.appendChild(li);
    });
    box.appendChild(row);
    return box;
  }

  // ═══ Состояние ═══
  const st = { gen: 0, active: false, mode: '', h: null, starting: false, t0: 0, playBase: 0, cloudVer: null, lastCloud: 0, saves: 0, cloudSaves: 0, look: null,
    lastLook: '', status: '', events: [], errors: [], build: null, lookT: 0, saveBusy: false, gl: false,
    // fix-first 22.12: shared — играем на общей планете; first — первая запись за запуск; pin — мир сменился целиком (новый / перелёт / переезд);
    // hold — ничего не записывать (движок не открыл сохранение); refused — он сказал об этом при старте; refusals — сколько раз подряд
    shared: '', first: true, pin: '', hold: false, refused: false, refusals: 0, saveP: null, cloudBusy: false, note: '', badSaid: false };

  // 31.12.2026: одежда новее общей сборки. Разбор образа в движке строгий: одно незнакомое слово (folk.cloth:fur) — и отвергнут весь образ,
  // с цветами и причёской. Поэтому в общий образ (d37look, едет в аккаунт) идут только слова, которые знают все игры, а новые лежат отдельно
  // (d37look_new, этот браузер) и надеваются там, где движок новее (NEW_LOOK).
  const OLD_WORDS = { 'folk.cloth': /^(tunic|shirt|vest|coat|trail|pouches|pack)$/, 'folk.cut': /^(short|long|wavy)$/, 'folk.hat': /^(none|cap|hood)$/, 'girl.wear': /^$/, 'boy.wear': /^$/ };
  const NEW_LOOK = () => st.opt === 'newyear', NEW_KEY = 'd37look_new', NEW_DEF = { 'folk.cloth': 'fur', 'folk.hat': 'santa' };
  const lookWords = text => new Map(String(text || '').split(',').map(e => e.trim()).filter(e => e.includes(':')).map(e => [e.slice(0, e.indexOf(':')), e.slice(e.indexOf(':') + 1)]));
  const lookText = m => [...m].map(e => e.join(':')).join(',');
  const oldWord = (k, v) => !Object.hasOwn(OLD_WORDS, k) || OLD_WORDS[k].test(v);
  const newWords = () => { try { const t = localStorage.getItem(NEW_KEY) || ''; return lookWords(/^[a-z0-9.:,]{0,600}$/.test(t) ? t : ''); } catch (e) { return new Map(); } };
  // что пришло из новой игры → [общий образ, новые слова]; место, занятое новой вещью, в общем образе остаётся каким было
  function splitLook(text, was){
    const all = lookWords(text), had = lookWords(was), old = new Map(), fresh = new Map();
    for (const [k, v] of all) {
      if (oldWord(k, v)) { old.set(k, v); continue; }
      const h = had.get(k), own = h !== undefined && oldWord(k, h);
      if (own) old.set(k, h);
      if (own || NEW_DEF[k] !== v) fresh.set(k, v);   // шубу и колпак надел сам двор: это не выбор человека
    }
    return [lookText(old), lookText(fresh)];
  }
  // Страница гардероба стоит на самой старой сборке: взрослого человека (folk.*) она не знает, отвергала весь образ и стирала его.
  // Ей даём только её слова, остальные при записи остаются как были. Перейдёт гардероб на новую сборку — эту строку убрать.
  const notMine = k => st.mode === 'wardrobe' && /^folk\.|\.(ends|wear)$/.test(k);
  function lookNow(){
    const s = S(); if (!s) return { body: 'girl', text: '' };
    const m = new Map([...lookWords(s.get('d37look'))].filter(e => oldWord(e[0], e[1]) && !notMine(e[0])));
    if (NEW_LOOK()) {
      for (const [k, v] of newWords()) if (!oldWord(k, v)) m.set(k, v);
      if (!m.has('folk.cloth') && !m.has('folk.hat')) for (const [k, v] of Object.entries(NEW_DEF)) m.set(k, v);   // во двор не выходят в жилете: шуба и колпак, пока человек не выбрал сам
    }
    return { body: s.get('d37body') || 'girl', text: lookText(m) };
  }
  // записать образ в настройки (две записи подряд: пока пишем, свой же слушатель настроек не шлёт полуготовый образ обратно в движок)
  function keepLook(body, text){
    const s = S(); if (!s) return false;
    const was = { body: s.get('d37body') || 'girl', text: s.get('d37look') || '' };
    if (NEW_LOOK()) {
      let fresh; [text, fresh] = splitLook(text, was.text);
      try { if (fresh) localStorage.setItem(NEW_KEY, fresh); else localStorage.removeItem(NEW_KEY); } catch (e) { /* хранилище выключено */ }
    }
    else if (st.mode === 'wardrobe') text = lookText([...lookWords(text)].filter(e => !notMine(e[0])).concat([...lookWords(was.text)].filter(e => notMine(e[0]) && oldWord(e[0], e[1]))));
    if (was.body === body && was.text === text) return false;
    st.applying = true;
    try { s.set('d37body', body); s.set('d37look', text); } finally { st.applying = false; }
    return true;
  }
  // образ поменялся в движке — запомнить (через 1,5 с после последней правки: ползунок цвета шлёт много)
  function onLook(m){
    const body = String(m.body || ''), text = String(m.text || '');
    if (!/^(girl|boy|mannequin)$/.test(body) || !/^[a-z0-9.:,]{0,600}$/.test(text)) return;
    st.lastLook = body + '|' + text;
    clearTimeout(st.lookT);
    st.lookT = setTimeout(() => {
      st.lookT = 0;
      if (!keepLook(body, text)) return;
      if (st.mode === 'wardrobe') ym('d37_wardrobe_save');
      status(me() ? 'Образ сохранён в аккаунте' : 'Образ сохранён в этом браузере');
    }, 1500);
  }

  // ═══ Сохранение мира: браузер всегда, облако — вошёл (не чаще раза в 25 с, при выходе — сразу) ═══
  const playSeconds = () => st.playBase + (st.t0 ? (performance.now() - st.t0) / 1000 : 0);
  async function saveWorld(why){
    const h = st.h;
    if (!h || !SAVES(st.mode, st.opt) || st.crashed || st.hold) return false;   // T-166: после вылета последнее хорошее сохранение не трогаем
    // fix-first 22.12: выход, пока пишется прошлое, — дождаться и записать последнее (раньше выход в этот миг терял его)
    if (st.saveBusy) { if (why !== 'exit') return false; await st.saveP; if (st.h !== h || st.saveBusy || st.hold) return false; }
    const bytes = h.save();
    if (!okSave(bytes)) return false;
    const W = slot(), shared = !!st.shared, rec = { bytes, at: Date.now(), gt: Math.round(playSeconds()), cloud: null };
    let done; st.saveBusy = true; st.saveP = new Promise(r => { done = r; });
    let put;
    try { put = await putSave(W, rec); } catch (e) { put = { ok: false, error: e && e.message }; } finally { st.saveBusy = false; done(); }
    if (!rec.cloud) rec.cloud = { on: false, ver: null, dirty: true };
    if (!put.ok) {   // не записалось: не говорим «сохранено»; вошёл — мир ещё может уйти в облако
      if (!put.mem) report('save-db', put.error);
      status(put.mem ? 'Этот браузер не хранит сохранения — мир живёт до закрытия вкладки' : 'Не записалось: браузер не дал места');
      if (!st.badSaid) { st.badSaid = true; toast((put.mem ? '⚠️ Этот браузер не хранит сохранения (приватное окно?)' : '⚠️ Мир не записался: в браузере кончилось место') + (me() ? '' : ' — войди, и мир будет в облаке'), 9000); }
    } else { st.saves++; st.savedAt = rec.at; st.first = false; st.pin = ''; st.badSaid = false; }
    if (why === 'auto') return put.ok;   // своя частая запись — только в браузер, облако идёт своим чередом
    if (shared) { if (put.ok) status('Общая планета: копия сохранена в этом браузере'); return put.ok; }
    return await cloudSave(W, rec, why, put.ok) || put.ok;
  }
  // запись в браузер: с копиями (RING), без файла копий — одна запись, как раньше
  async function putSave(W, rec){
    if (RING) return RING.put(W, rec, { first: st.first, why: st.pin, mine: st.savedAt });
    const prev = await idbGet(W);
    rec.cloud = Object.assign({ on: false, ver: null }, prev && prev.cloud, { dirty: true });
    return { ok: await idbPut(W, rec) };
  }
  // …и в облако (вошёл): отдельно от записи в браузер — пока файл уходит, игра сохраняется дальше
  async function cloudSave(W, rec, why, local){
    const say = t => { if (local) status(t); };
    try {
      const u = me();
      if (!u) { say('Сохранено в браузере · войди — мир будет и в облаке'); return false; }
      if (st.cloudBusy || (why !== 'exit' && Date.now() - st.lastCloud < 25000)) { say('Сохранено'); return false; }
      const C = await cloud();
      if (!C || !C.available()) { say('Сохранено в браузере'); return false; }
      st.cloudBusy = true;
      st.lastCloud = Date.now();
      const bytes = rec.bytes, gt = rec.gt;
      const known = !local && st.cloudVer && st.cloudVer.w === W ? st.cloudVer.ver : rec.cloud.ver;   // в браузер не записалось — версию облака помним сами
      const base = Number.isInteger(known) ? known : null;
      const name = Object.values(EXTRA_WORLDS).find(world => world.slot === W)?.title
        || (W === WORLD ? 'Планета D37' : 'Творческий мир D37');
      const r = await C.put(GAME, W, { name, data: bytes, gt, base });
      if (r && r.ok) {
        // пока файл уходил, игра могла сохраниться ещё раз: отмечаем версию облака у того, что лежит сейчас, а не пишем старое поверх
        st.cloudVer = { w: W, ver: r.ver };
        await idbTx([W], ([cur]) => {
          if (!cur) return null;
          // !local: здесь лежит мир старее облачного — не помечаем его «новее», иначе в следующий раз он затёр бы облако
          const n = Object.assign({}, cur, { cloud: local ? { on: true, ver: r.ver, dirty: cur.at !== rec.at } : Object.assign({}, cur.cloud, { on: true, dirty: false }) }); delete n.chosen;
          return [[W, n]];
        });
        st.cloudSaves++;
        status('☁️ Сохранено в облаке');
        return true;
      }
      say(r && r.reason === 'conflict' ? 'В облаке мир новее (другое устройство) — зайди в игру заново' : 'Сохранено в браузере (облако: ' + (r && r.reason || 'нет связи') + ')');
      return false;
    } catch (e) { report('save', e && e.message); return false; }
    finally { st.cloudBusy = false; }
  }
  // T-166: только целое сохранение движка (D37S v1: «D37S», версия, разделы, контрольная сумма FNV-1a в конце) — пустое, обрезанное
  // или испорченное (вылет посреди записи) не заменяет прошлое
  function okSave(b){
    if (!(b instanceof Uint8Array) || b.length < 16 || b[0] !== 68 || b[1] !== 51 || b[2] !== 55 || b[3] !== 83) return false;
    let h = 0x811c9dc5;
    for (let i = 0; i < b.length - 4; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; }
    const t = b.length - 4, sum = (b[t] | b[t + 1] << 8 | b[t + 2] << 16 | b[t + 3] << 24) >>> 0;
    return sum === h;
  }
  // Какое сохранение взять при входе в игру: облако новее и здесь не менялось — облачное; поменялись оба — новее по времени игры
  // fix-first 22.12: испорченное движку не отдаём (он начал бы пустой мир и записал его поверх): откладываем и берём последнюю целую
  // копию; испорченный файл облака не берём; версия, которую не выбрали, остаётся в копиях
  const dayText = t => new Date(t).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  async function pickSave(){
    let local = null, hurt = false;
    const W = slot();
    try { local = await idbGet(W); } catch (e) {}
    const full = r => !!(r && r.bytes && r.bytes.length);
    if (full(local) && !okSave(local.bytes)) {
      report('save-bad', W + ' ' + local.bytes.length);
      hurt = true;
      local = RING ? await RING.setAside(W, 'bad') : null;
      if (full(local) && !okSave(local.bytes)) local = null;   // записать не вышло: лежит как лежало, движку не отдаём
      st.note = full(local) ? '⚠️ Последнее сохранение повреждено — открыта копия: ' + dayText(local.at) : '⚠️ Сохранение повреждено, целой копии нет. Оно не удалено: «Сохранение» → «Прошлые сохранения»';
    }
    if (!me()) return local;
    const C = await cloud();
    if (!C || !C.available()) return local;
    try {
      const L = await C.list(GAME);
      if (!L || !L.ok) return local;
      const row = (L.list || []).find(r => r.world === W) || null;
      const how = C.resolve(local && local.cloud, row);
      const rowAt = row ? Date.parse(row.at) || 0 : 0;
      const mine = !!(local && local.chosen && rowAt <= local.chosen);   // игрок сам начал заново / вернул копию уже после записи в облако
      const takeCloud = row && !mine && (how === 'down' || !full(local) || (how === 'conflict' && (+row.gt || 0) > (+local.gt || 0)) || (hurt && rowAt > (+local.at || 0)));
      if (takeCloud) {
        const bytes = await C.get(GAME, row);
        if (!okSave(bytes)) { report('cloud-bad', W + ' ' + (bytes && bytes.length)); status('Копия в облаке повреждена — открыт мир из этого браузера'); return local; }
        const rec = { bytes, at: Date.now(), gt: +row.gt || 0, cloud: { on: true, ver: row.ver, dirty: false } };
        if (RING) await RING.replace(W, rec, { why: how === 'conflict' ? 'cloud' : '' }); else await idbPut(W, rec);
        if (hurt) st.note = '☁️ Сохранение в браузере повреждено — мир взят из облака';
        status('☁️ Мир взят из облака');
        return rec;
      }
      if (local && row && how === 'conflict') {   // оставили этот — он и уйдёт в облако; облачный — в копии (не дольше 8 с, игру не держим)
        if (RING) await Promise.race([C.get(GAME, row).then(b => RING.stash(W, { bytes: b, at: rowAt || Date.now(), gt: +row.gt || 0 }, 'cloud')).catch(() => {}), new Promise(r => setTimeout(r, 8000))]);
        local.cloud = { on: true, ver: row.ver, dirty: true }; await idbPut(W, local);
      }
      return local;
    } catch (e) { report('cloud', e && e.message); return local; }
  }

  // ═══ Меню /hub ═══
  function account(box){
    const u = me(), p = prof();
    const row = el('div', 'hub-acc');
    if (u) {
      row.appendChild(el('span', 'hub-acc-ic', '👤'));
      const t = el('span', 'hub-acc-t'); t.append('Ты играешь как ', el('b', '', String(root.D37Streamer && D37Streamer.nick() || p && p.nick || 'игрок').slice(0, 40)), ' — мир и образ сохраняются в аккаунте');
      row.appendChild(t);
    } else {
      row.appendChild(el('span', 'hub-acc-ic', '🙂'));
      row.appendChild(el('span', 'hub-acc-t', 'Играть можно без входа — всё сохранится в этом браузере. Войди, и мир с образом будут на любом устройстве.'));
      const b = el('button', 'hub-acc-btn', 'Войти'); b.type = 'button';
      b.addEventListener('click', () => { try { root.openGlobalAuth && root.openGlobalAuth(); } catch (e) {} });
      row.appendChild(b);
    }
    box.appendChild(row);
  }
  async function renderMenu(){
    const page = $('hub-page'); if (!page) return;
    if (ON() && V2() && root.D37Hub2) { root.D37Hub2.menu(page); return; }   // R-LATE-1203-09: меню рядами; откат — HUB_V2 = false
    page.textContent = '';
    const wrap = el('div', 'hub wrap hub-menu');   // hub-menu: на телефоне порядок другой (css/hub.css — «Играть» на первом экране)
    const head = el('div', 'hub-head');
    head.appendChild(el('div', 'hub-kick', 'Новый движок D37 · первая версия'));
    head.appendChild(el('h1', 'hub-h1', 'Во что играем?'));
    head.appendChild(el('p', 'hub-lead', 'Своя планета, свой персонаж и все игры сайта — в одном меню.'));
    wrap.appendChild(head);
    if (!ON()) { wrap.appendChild(el('p', 'hub-soon', 'Скоро здесь будет новое меню игр. А пока — раздел «Игры».')); page.appendChild(wrap); return; }
    const CAT = root.D37HubCat;   // T-163: «кто ты в игре» и строка «Игры игроков» (js/features/hub-catalog.js)
    if (CAT) { CAT.me(wrap); CAT.row(wrap); } else account(wrap);   // строка игр — сразу под плашкой, её видно без прокрутки на ПК
    const grid = el('div', 'hub-grid');
    // T-171: «ⓘ» на плитке режима — его страница (описание, кто играет, комнаты); js/features/modepage.js, откат — MODE_PAGE = false
    const MODE_OF = { creative: 'e-creative', world: 'world', studio: 'studio3d', klet: 'e-klet', hole2: 'e-hole2', board: 'e-board', kolesoboy: 'e-kolesoboy', pzh: 'e-pzh' }, MD = root.D37Mode && root.D37Mode.on() ? root.D37Mode : null;
    for (const t of TILES) {
      if (t.id === 'play') { const pc = playCard(t); if (MD) pc.appendChild(MD.dot('e-play')); grid.appendChild(pc); continue; }
      const a = el(t.href ? 'a' : 'button', 'hub-tile ' + t.cls + (t.big ? ' hub-big' : ''));
      if (t.href) a.href = t.href; else a.type = 'button';
      a.dataset.tile = t.id;
      a.appendChild(el('span', 'hub-ic', t.icon));
      const tx = el('span', 'hub-tx');
      tx.appendChild(el('b', 'hub-tt', t.title));
      tx.appendChild(el('span', 'hub-ts', t.sub));
      a.appendChild(tx);
      if (t.age) a.appendChild(el('i', 'hub-age', t.age));
      if (MD && (t.page || MODE_OF[t.id])) a.appendChild(MD.dot(t.page || MODE_OF[t.id]));
      if (t.act === 'invite') a.addEventListener('click', invite);
      if (t.act === 'howto') a.addEventListener('click', howto);
      if (t.act === 'gfx') { a.querySelector('.hub-ts').textContent = gfxNow().label + ' · ' + gfxNow().sub; a.addEventListener('click', () => gfxPick(a)); }
      if (t.act === 'save') a.addEventListener('click', saveSheet);
      if (t.act === 'shots') a.addEventListener('click', () => shotsSheet());
      grid.appendChild(a);
    }
    if (J()) J().lobby(wrap, {});   // T-174: «👥 Играть с людьми» — комнаты, быстрая игра, код (прячется сам без моста движка)
    wrap.appendChild(grid);
    const note = el('div', 'hub-note');
    note.appendChild(el('b', '', 'Что уже есть: '));
    note.append('один мир на планете: новый мир начинается клеткой в приливной луже, дальше — существо, племя, посёлок; рубка, ремесло, стройка, ' +
      'карта (M), дневник пути (J) и компас; можно прилететь в свой мир с орбиты. Творческий режим — свободный полёт. Это первая версия: если что-то сломалось — напиши в чат.');
    wrap.appendChild(note);
    page.appendChild(wrap);
    // «Продолжить»: есть сохранение в браузере — сколько уже наиграно, где ты на пути; нет — «Новый мир»
    let rec = null;
    try { rec = await idbGet(WORLD); } catch (e) {}
    const has = !!(rec && rec.bytes && rec.bytes.length);
    fillPlayCard(page.querySelector('[data-tile="play"]'), has ? rec : null);
    const sv = page.querySelector('[data-tile="save"] .hub-ts');
    if (has && sv) sv.textContent = fmtMin(rec.gt) + ' в игре · ' + (rec.cloud && rec.cloud.on && !rec.cloud.dirty ? 'в облаке ☁️' : 'в этом браузере');
  }
  // Главная карточка «Играть»: ссылка на свой мир, выбор места появления, панель «Путь». Сохранения нет — «Новый мир» (с клетки)
  // и маленькая ссылка «Пропустить к племени». Карточка — div (внутри ссылки, а ссылка в ссылке нельзя)
  function playCard(t){
    const card = el('div', 'hub-tile hub-big hub-playcard ' + t.cls);
    card.dataset.tile = 'play';
    const main = el('a', 'hub-play-main');
    main.href = '/hub/play';
    main.appendChild(el('span', 'hub-ic', t.icon));
    const tx = el('span', 'hub-tx');
    tx.appendChild(el('b', 'hub-tt', t.title));
    tx.appendChild(el('span', 'hub-ts', t.sub));
    tx.appendChild(el('span', 'hub-cont', ''));
    main.appendChild(tx);
    card.appendChild(main);
    card.appendChild(el('div', 'hub-spawn'));
    card.appendChild(pathPanel(-1));
    return card;
  }
  function chip(text, href, cls){ const a = el('a', 'hub-chip' + (cls ? ' ' + cls : ''), text); a.href = href; return a; }
  function fillPlayCard(card, rec){
    if (!card) return;
    const main = card.querySelector('.hub-play-main'), c = card.querySelector('.hub-cont'), sp = card.querySelector('.hub-spawn'), tt = card.querySelector('.hub-tt');
    if (rec) {
      main.href = '/hub/play';
      tt.textContent = 'Играть';
      c.textContent = '▶ Продолжить мой мир · ' + fmtMin(rec.gt) + ' в игре';
    } else {
      main.href = '/hub/mode/e-play/new';
      tt.textContent = 'Новый мир';
      c.textContent = '▶ Выбрать планету и начать';
    }
    fillSpawn(sp, rec);
    const old = card.querySelector('.hub-path');
    if (old) old.replaceWith(pathPanel(pathStep(rec)));
  }
  // «Где появиться»: кнопки места появления (и другие планеты) — в плитке «Играть» и на странице главного мира (HUB_V2)
  function fillSpawn(sp, rec){
    sp.textContent = '';
    if (rec) {
      sp.appendChild(el('span', 'hub-spawn-h', 'Где появиться:'));
      sp.append(chip('📍 Где я был', '/hub/play', 'on'), chip('🏕 Домой в лагерь', '/hub/play/home'), chip('🚀 С орбиты', '/hub/play/orbit'));
      const fresh = el('button', 'hub-chip hub-chip-x', 'Новый мир…'); fresh.type = 'button';
      fresh.addEventListener('click', saveSheet);
      sp.appendChild(fresh);
    }
  }
  const fmtMin = s => { const m = Math.max(1, Math.round((+s || 0) / 60)); return m >= 60 ? Math.floor(m / 60) + ' ч ' + (m % 60) + ' мин' : m + ' мин'; };
  // лист поверх меню (как играть, сохранение): заголовок, строки, кнопки; закрывается кнопкой, фоном и Esc
  function sheet(title, build){ return sheetIn(null, title, build); }
  function sheetIn(host, title, build, onClose){
    const page = host || $('hub-page'); if (!page) return null;
    page.querySelector('.hub-sheet-bg')?.remove();
    const bg = el('div', 'hub-sheet-bg'), box = el('div', 'hub-sheet');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', title);
    const x = el('button', 'hub-sheet-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Закрыть');
    const close = () => { bg.remove(); document.removeEventListener('keydown', esc, true); if (onClose) onClose(); };
    // Esc закрывает лист и дальше не идёт (в игре он не должен открыть паузу движка)
    const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };
    x.addEventListener('click', close);
    bg.addEventListener('click', e => { if (e.target === bg) close(); });
    document.addEventListener('keydown', esc, true);
    box.append(x, el('h2', 'hub-sheet-h', title));
    build(box, close);
    bg.appendChild(box); page.appendChild(bg);
    return box;
  }
  function howto(){
    sheet('Как играть', box => {
      const rows = [
        ['🌲 Долина', 'подойди к дереву и держи ДЕЙСТВИЕ (ЛКМ или E) — дерево упадёт и станет брёвнами; камни, траву, ягоды и ветки тоже можно собрать. Руками медленно — сделай топор, кирку и лопату'],
        ['🔨 Ремесло', 'T или кнопка РЕМЕСЛО — доски, палки, инструменты, верстак, костёр, факел; стены, дверь, крыша, пол и мост — рядом с верстаком'],
        ['🏠 Стройка', 'возьми деталь в руку (1-8 или СУМКА) и поставь (ПКМ или ДЕЙСТВИЕ); R — повернуть; стены цепляются к стенам, крыша — на стены. Зажми ДЕЙСТВИЕ на детали — забрать обратно'],
        ['📱 Телефон', 'левая половина экрана — идти (до упора — бегом), правая — смотреть; ⤒ — прыжок, 👕 — гардероб; в творческом режиме 🌍 — с орбиты на землю и обратно'],
        ['🖥 Компьютер', 'нажми на картинку — мышь смотрит; W A S D — идти, Shift — бегом, Пробел — прыжок (в воде — вверх), C — присесть'],
        ['🧭 Путь', 'новый мир начинается клеткой в приливной луже: расти, стань существом, проснись человеком у монолита. Племя из 5 жителей, 3 хижины, склад и поле — и можно основать посёлок'],
        ['🗺 Карта и дневник', 'M — карта (места, племена, ты), J — дневник пути (цель, озарения); на телефоне — в меню СУМКА, сверху. Компас вверху показывает ближайшие стоянки и руины'],
        ['🪐 Творческий режим', 'отдельный мир без голода и опасностей, начинается на орбите: зажми O (или 🌍) — полетишь вниз и приземлишься; ещё раз — обратно в космос'],
        ['🌊 Вода', 'в воду можно зайти вброд, глубже — плыть; ныряй и смотри на дно'],
        ['👕 Гардероб', 'B или 👕 — девочка, мальчик или манекен, цвет волос, верха, низа, обуви и кожи; образ сохраняется сам'],
        ['💾 Сохранение', 'само, через пару секунд после каждого дела и при выходе — в браузере; вошёл в аккаунт — ещё и в облаке, на любом устройстве'],
        ['⛶ Экран', '⛶ — на весь экран, V — вид от первого лица / со спины, колесо мыши — ближе и дальше'],
      ];
      for (const [k, v] of rows) { const r = el('div', 'hub-sheet-row'); r.append(el('b', '', k), el('span', '', v)); box.appendChild(r); }
      const go = el('a', 'hub-btn', '🪐 Играть'); go.href = '/hub/play'; box.appendChild(go);
    });
  }
  function gfxPick(tile){
    const i = GFX.indexOf(gfxNow()), next = GFX[(i + 1) % GFX.length];
    try { if (next.id === 'gl') localStorage.setItem('d37_hub_gfx', 'gl'); else localStorage.removeItem('d37_hub_gfx'); } catch (e) {}
    if (next.id !== 'gl') { window.D37Settings?.engineGfx?.set(next.id); window.D37Settings?.set('gfxPreset', next.id); }
    const s = tile && tile.querySelector('.hub-ts'); if (s) s.textContent = next.label + ' · ' + next.sub;
    toastMenu('Графика: ' + next.label + ' (нажми ещё — следующий вариант)');
  }
  async function saveSheet(){
    const rec = await idbGet(WORLD).catch(() => null);
    sheet('Сохранение', (box, close) => {
      const has = rec && rec.bytes && rec.bytes.length;
      box.appendChild(el('p', 'hub-sheet-p', has
        ? 'Твоя планета: ' + fmtMin(rec.gt) + ' в игре, сохранено ' + new Date(rec.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + (rec.cloud && rec.cloud.on ? ' — копия в облаке ☁️.' : ' — в этом браузере.')
        : 'Сохранения пока нет. Начни игру — она сохранится сама после каждого дела и при выходе.'));
      if (!me()) box.appendChild(el('p', 'hub-sheet-p hub-muted', 'Войди в аккаунт — мир будет в облаке и откроется на любом устройстве.'));
      const row = el('div', 'hub-er');
      const go = el('a', 'hub-btn', has ? '▶ Продолжить' : '🪐 Играть'); go.href = '/hub/play'; row.appendChild(go);
      if (has) {
        const fresh = el('button', 'hub-btn hub-btn3', 'Начать заново'); fresh.type = 'button';
        fresh.addEventListener('click', async () => {
          if (!confirm('Начать заново? ' + (RING ? 'Нынешний мир уйдёт в прошлые сохранения этого браузера — его можно вернуть' + (rec.cloud && rec.cloud.on ? ' (в облаке он удалится).' : '.')
            : 'Долина, вещи и постройки ' + (rec.cloud && rec.cloud.on ? '(и в облаке) ' : '') + 'удалятся, вернуть их будет нельзя.'))) return;
          if (RING) { const r = await RING.reset(WORLD); if (!r.ok && !r.mem) { toastMenu('Не получилось: в браузере нет места'); return; } } else await idbPut(WORLD, null);
          if (me() && rec.cloud && rec.cloud.on) { const C = await cloud(); try { C && C.available() && await C.del(GAME, WORLD); } catch (e) {} }
          close(); redraw(); toastMenu('Готово — нажми «Новый мир», он начнётся с клетки');
        });
        row.appendChild(fresh);
      }
      if (RING) { const back = el('button', 'hub-btn hub-btn3', '⏪ Вернуть прошлое сохранение'); back.type = 'button'; back.dataset.act = 'copies'; back.addEventListener('click', copiesSheet); row.appendChild(back); }   // fix-first 22.12
      box.appendChild(row);
    });
  }
  // fix-first 22.12: «Прошлые сохранения» — копии всех своих миров и общей планеты (её можно открыть как свой мир)
  function copiesSheet(){
    const worlds = [{ slot: WORLD, label: 'Твоя планета' }, { slot: SLOT.creative, label: 'Творческий режим' }];
    for (const w of Object.values(EXTRA_WORLDS)) worlds.push({ slot: w.slot, label: w.label });
    worlds.push({ slot: WORLD, from: WORLD + '-shared', head: true, label: 'Общая планета → твой мир' });
    for (const w of Object.values(EXTRA_WORLDS)) worlds.push({ slot: w.slot, from: w.slot + '-shared', head: true, label: w.label + ' (общая) → твоя' });
    return root.D37HubSaves.sheet(RING, { el, sheet, fmtMin, toast: toastMenu, redraw }, worlds);
  }
  // F2-снимки (ep9-left): галерея на этом устройстве — последние 12 кадров из IndexedDB; открыть крупно, удалить. Ничего не скачивается.
  // `host` — куда положить лист (меню платформы или открытая игра); без него — меню.
  async function shotsSheet(host){
    const list = await idbGet(SHOTS).catch(() => null);
    const shots = (Array.isArray(list) ? list : []).filter(s => s && s.blob instanceof Blob);
    const urls = [];
    const box = sheetIn(host, 'Снимки', (box, close) => {
      if (!shots.length) { box.appendChild(el('p', 'hub-sheet-p', 'Пока пусто. В игре нажми F2 (или «СНИМОК» в меню паузы) — кадр появится здесь.')); return; }
      const grid = el('div', 'hub-shots');
      shots.slice().reverse().forEach(s => {
        const cell = el('figure', 'hub-shot');
        const img = document.createElement('img');
        const u = URL.createObjectURL(s.blob); urls.push(u);
        img.src = u; img.alt = 'Снимок'; img.loading = 'lazy';
        img.addEventListener('click', () => cell.classList.toggle('big'));
        const cap = el('figcaption', '', new Date(+s.t || 0).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }));
        const del = el('button', 'hub-shot-x', '🗑'); del.type = 'button'; del.title = 'Удалить'; del.setAttribute('aria-label', 'Удалить снимок');
        del.addEventListener('click', async ev => {
          ev.stopPropagation();
          const cur = (await idbGet(SHOTS).catch(() => null)) || [];
          await idbPut(SHOTS, (Array.isArray(cur) ? cur : []).filter(x => !(x && x.t === s.t))).catch(() => {});
          cell.remove();
        });
        cell.append(img, cap, del);
        grid.appendChild(cell);
      });
      box.appendChild(grid);
    }, () => urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} }));
    return box;
  }
  // Карточка игры в своём профиле: персонаж D37, сколько наиграно, «Играть» и «Гардероб» (profile.js не трогаем — вставка по переходу)
  async function profileCard(){
    if (!ON() || typeof currentRoute !== 'function' || currentRoute() !== 'profile') return;
    const param = typeof currentRouteParam === 'function' ? currentRouteParam() : null, u = me();
    const own = u && (!param || param === u.id);
    const host = $('profileContent');
    host && host.querySelector('.hub-pcard')?.remove();
    if (!own || !host || host.style.display === 'none') return;
    const rec = await idbGet(WORLD).catch(() => null);
    const l = lookNow(), BODY = { girl: 'девочка', boy: 'мальчик', mannequin: 'манекен' };
    const card = el('div', 'hub-pcard');
    card.appendChild(el('span', 'hub-pcard-ic', '🪐'));
    const tx = el('div', 'hub-pcard-tx');
    tx.appendChild(el('b', '', 'Планета D37'));
    tx.appendChild(el('span', '', 'Персонаж: ' + (BODY[l.body] || 'девочка') + (rec && rec.bytes && rec.bytes.length ? ' · ' + fmtMin(rec.gt) + ' в игре' : ' · ещё не играл')));
    card.appendChild(tx);
    const p = el('a', 'hub-btn', 'Играть'); p.href = '/hub/play';
    const w = el('a', 'hub-btn hub-btn3', '👕'); w.href = '/hub/wardrobe'; w.title = 'Гардероб'; w.setAttribute('aria-label', 'Гардероб');
    card.append(p, w);
    if (currentRoute() !== 'profile' || host.querySelector('.hub-pcard')) return;
    // T-172: в широком профиле карточка игры — в левой колонке «о человеке» (маленькая строка, не отдельный блок на всю ширину)
    const about = host.querySelector('.pfw-about');
    if (about) { about.prepend(card); return; }
    const top = $('profileBanner'); let anchor = top; while (anchor && anchor.parentElement && anchor.parentElement !== host) anchor = anchor.parentElement;
    if (anchor && anchor.parentElement === host) anchor.insertAdjacentElement('afterend', card); else host.prepend(card);
  }
  async function invite(e){
    e && e.preventDefault && e.preventDefault();
    const abs = p => (root.D37Route ? D37Route.abs(p) : location.origin + p);
    const send = async (url, text) => {
      try { if (navigator.share) { await navigator.share({ title: 'Планета D37', text, url }); return; } } catch (er) { if (er && er.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(url); toastMenu('Ссылка скопирована — отправь другу'); } catch (er) { toastMenu(url); }
    };
    if (!sharedOn()) { await send(abs('/hub/play'), 'Попробуй планету D37 на новом движке dan4ik37!'); return; }   // общих миров сейчас нет — просто ссылка на игру
    // fix-first 22.12: раньше ссылка была без кода — друг попадал в СВОЙ мир. Теперь код общей планеты: по нему движок обоих открывает одну
    // планету, а мир держит тот, кто зашёл первым
    sheet('📍 Позвать друга', (box, close) => {
      box.appendChild(el('p', 'hub-sheet-p', 'По этой ссылке ты и друзья (до 4 человек) окажетесь на одной общей планете. Зайди туда и сам: мир держит тот, кто зашёл первым, пока он в игре.'));
      const cr = el('div', 'jn-code'), code = el('b', 'jn-codev hub-icode', worldCode());
      cr.append(el('span', 'jn-codel', 'Код планеты'), code); box.appendChild(cr);
      const path = () => (st.active && st.mode === 'creative' ? '/hub/creative' : '/hub/play') + '?join=' + code.textContent, row = el('div', 'hub-er');
      const cp = el('button', 'hub-btn', navigator.share ? '🔗 Отправить ссылку' : '🔗 Скопировать ссылку'); cp.type = 'button'; cp.dataset.act = 'send';
      cp.addEventListener('click', () => send(abs(path()), 'Залетай ко мне на планету в новом движке dan4ik37!'));
      const go = el('button', 'hub-btn hub-btn3', '▶ Зайти и ждать друга'); go.type = 'button'; go.dataset.act = 'go';
      go.addEventListener('click', () => { close(); if (root.D37Route) D37Route.go(path()); else location.href = path(); });
      const nw = el('button', 'hub-btn hub-btn3', '🔄 Другой код'); nw.type = 'button'; nw.title = 'Новая общая планета: по старой ссылке к тебе уже не попадут';
      nw.addEventListener('click', () => { code.textContent = worldCode(true); });
      row.append(cp, go, nw); box.appendChild(row);
      box.appendChild(el('p', 'hub-sheet-p hub-muted', 'Твой собственный мир при этом не меняется — он ждёт по кнопке «Играть». Копия общей планеты останется в «Сохранение» → «Вернуть прошлое сохранение».'));
    });
  }
  // перерисовать то, что открыто в /hub: меню или страницу игры (лист «Сохранение» открывается и там, и там)
  function redraw(){ const prm = typeof currentRouteParam === 'function' ? String(currentRouteParam() || '') : ''; if (/^mode\//.test(prm) && !st.active) render(prm); else renderMenu(); }
  function toastMenu(t){ const page = $('hub-page'); if (!page) return; const x = el('div', 'hub-toast', t); page.appendChild(x); setTimeout(() => x.remove(), 3500); }

  // ═══ Игра поверх сайта ═══
  let ui = null;
  // ep9-left (владелец: «плашка „Сохранено…“ поверх игры»): в игре без полосы сайта — только значок 💾 у ⏸ на 2 с, полный текст —
  // в подсказке значка и в меню паузы сайта; в гардеробе (там полоса) — как было
  function status(t){
    st.status = t;
    if (!ui || !ui.stat) return;
    const float = ui.stat.classList.contains('hub-stat-float');
    ui.stat.textContent = float ? (/облак/.test(t) && !/Сохранено в браузере/.test(t) ? '☁️' : '💾') : t;
    ui.stat.title = t;
    if (ui.psave) ui.psave.textContent = '💾 ' + t;
    ui.stat.classList.add('on'); clearTimeout(ui.statT);
    ui.statT = setTimeout(() => ui && ui.stat && ui.stat.classList.remove('on'), float ? 2000 : 3500);
  }
  const toast = (t, ms, about) => { if (ui) root.D37Toast(ui.box, t, ms, about); };   // очередь: js/core/hub-toast.js
  const EVENTS = { net_join: '🤝 Ты в общем мире — все, кто зашёл по этой ссылке, рядом', landed: '🛬 Приземлился! Теперь можно гулять и плавать', wade: '🌊 Вброд по воде', swim: '🏊 Плывёшь — пробел вверх', dive: '🤿 Нырнул!', orbit: '🚀 Снова на орбите' };
  const ABOUT = { wade: 'water', swim: 'water', dive: 'water', landed: 'flight', orbit: 'flight' };   // о том же самом верно только последнее
  const PHASES = { wasm: 'Загружаем движок', gpu: 'Готовим видеокарту', world: 'Строим мир' };
  // что движок делает прямо сейчас, пока строится мир (p.step от страницы движка; старая сборка его не шлёт)
  const STEPS = { feet: 'Строим землю под ногами', ring: 'Строим землю вокруг', shaders: 'Готовим картинку' };
  function buildUi(mode){
    // долина: своя строка подсказок движка вверху — полоса сайта над картинкой, не поверх неё
    const box = el('div', 'hub-play' + (mode === 'play' ? ' hub-game' : ''));
    const cre = mode === 'creative' || mode === 'planet';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', mode === 'wardrobe' ? 'Гардероб D37' : cre ? 'Творческий режим D37' : 'Игра D37');
    const bar = el('div', 'hub-bar');
    const back = el('button', 'hub-back', '← На сайт'); back.type = 'button';
    back.addEventListener('click', () => leave(mode));
    const title = el('b', 'hub-title', mode === 'wardrobe' ? '👕 Гардероб' : cre ? '🪐 Творческий режим' : OWN[st.opt] ? OWN[st.opt].icon + ' ' + OWN[st.opt].title : SOLO[st.opt] ? SOLO[st.opt].title : '🌍 ' + (EXTRA_WORLDS[st.opt]?.title || 'Мой мир D37'));
    const stat = el('span', 'hub-stat', '');
    const full = el('button', 'hub-full', '⛶'); full.type = 'button'; full.title = 'На весь экран'; full.setAttribute('aria-label', 'На весь экран');
    full.addEventListener('click', () => toggleFull(box));
    bar.append(back, title, stat, full);
    // В игре полосы сайта нет (владелец 13.11: «это явно лишнее, оно должно быть в паузе, а не занимать игру»): маленькая ⏸ в углу,
    // «На сайт» и «На весь экран» — в меню паузы. Гардероб оставляет свою полосу (там «Готово»).
    let pause = null, psave = null;
    if (mode !== 'wardrobe') {
      box.classList.add('hub-nobar');
      stat.classList.add('hub-stat-float');
      const pbtn = el('button', 'hub-pausebtn', '⏸'); pbtn.type = 'button'; pbtn.title = 'Пауза'; pbtn.setAttribute('aria-label', 'Пауза');
      pause = el('div', 'hub-pause'); pause.hidden = true; pause.setAttribute('role', 'dialog'); pause.setAttribute('aria-label', 'Пауза');
      const card = el('div', 'hub-pcard');
      const resume = el('button', 'hub-pbtn hub-pbtn-main', '▶ Продолжить'); resume.type = 'button';
      const fullP = el('button', 'hub-pbtn', '⛶ На весь экран'); fullP.type = 'button';
      fullP.addEventListener('click', () => { toggleFull(box); closePause(); });
      back.classList.add('hub-pbtn');
      const shotsB = el('button', 'hub-pbtn', '📸 Снимки'); shotsB.type = 'button';
      shotsB.addEventListener('click', () => shotsSheet(box));
      psave = el('div', 'hub-psave', st.status ? '💾 ' + st.status : '');
      // T-166: для отчётов — какая игра, канал и сборка движка, хэш настроек (мелко, внизу паузы)
      const dbg = el('div', 'hub-psave hub-pdbg', '');
      dbg.style.cssText = 'opacity:.55;font-size:11px;word-break:break-all';
      card.append(el('b', 'hub-ptitle', title.textContent), resume, fullP, shotsB, back, psave, dbg);
      card.addEventListener('focusin', () => { dbg.textContent = debugLine(); });
      pause.appendChild(card);
      const openSite = () => { if (!pause.hidden) return; pause.hidden = false; try { st.h && st.h.pause(); } catch (e) {} resume.focus({ preventScroll: true }); };
      const closePause = () => { if (pause.hidden) return; pause.hidden = true; try { st.h && st.h.resume(); } catch (e) {} };
      // ep9-left (телефон): ⏸ открывает паузу САМОЙ игры (ПРОДОЛЖИТЬ / НАСТРОЙКИ / УПРАВЛЕНИЕ / НА САЙТ — пальцем, мир стоит);
      // меню сайта — только пока движок не готов или в нём нет этой паузы (старый движок)
      const openPause = () => {
        const h = st.h;
        if (h && typeof h.pauseMenu === 'function' && st.ready) { try { h.pauseMenu(true); return; } catch (e) {} }
        openSite();
      };
      pbtn.addEventListener('click', openPause);
      resume.addEventListener('click', closePause);
      pause.addEventListener('click', e => { if (e.target === pause) closePause(); });
      // Esc в открытом меню сайта = «Продолжить» (и не уходит в движок — тот открыл бы свою паузу поверх)
      pause.closePause = closePause;   // Esc — общий обработчик ниже (один на страницу, без утечек при каждом входе)
      box.append(pbtn, stat);
    }
    const stage = el('div', 'hub-stage');
    const load = el('div', 'hub-load');
    // сзади — настоящий кадр того, куда идём (те же картинки, что на карточках: js/features/hub2.js ENGINE pic): пустого экрана нет
    const faceId = cre ? 'e-creative' : st.opt === 'klet2' ? 'e-klet' : ROOMS[st.opt] || SOLO[st.opt] ? 'e-' + st.opt : 'e-play';
    const E = mode !== 'wardrobe' && root.D37Hub2?.ENGINE[faceId] || {};
    const face = [E.pic, E.shot].find(x => /^img\/hub\/[a-z0-9/-]+\.webp$/.test(x || ''));
    if (face) {
      const p = el('div', 'hub-load-pic'), im = new Image(); im.alt = ''; im.decoding = 'async'; im.fetchPriority = 'high';
      im.addEventListener('load', () => load.classList.add('has-pic')); im.addEventListener('error', () => p.remove());
      im.src = face; p.appendChild(im); load.appendChild(p);
      // есть твой снимок этого же мира (F2) — показываем его: возвращаешься туда, где был
      const place = mode + '/' + (st.opt || ''), gen = st.gen;
      idbGet(SHOTS).then(l => {
        const s = (Array.isArray(l) ? l : []).filter(x => x && x.blob instanceof Blob && x.m === place && x.w > x.h).pop();
        if (!s || gen !== st.gen || !load.isConnected) return;
        const u = URL.createObjectURL(s.blob), mine = new Image(); mine.alt = '';
        mine.addEventListener('load', () => { im.replaceWith(mine); load.classList.add('has-pic'); setTimeout(() => URL.revokeObjectURL(u), 0); }); mine.src = u;
      }).catch(() => {});
    }
    const cells = st.opt === 'klet2', hole = st.opt === 'hole2', worms = st.opt === 'worms';   // подсказка об управлении
    const room = st.sub && !st.sub.startsWith('v-');
    // cellexit: выход из клетки ведёт на новую планету — экран загрузки про неё и про существо (не про племя: рубить и крафт — потом)
    const trip = mode === 'play' && st.tripNew;
    const lt = el('div', 'hub-lt', mode === 'wardrobe' ? 'Открываем гардероб' : SOLO[st.opt] ? SOLO[st.opt].lt : cre ? 'Открываем творческий мир' : OWN[st.opt] ? (room ? 'Идём в комнату' : 'Открываем «' + OWN[st.opt].title + '»') : trip ? 'Твой род на новой планете' + (st.tripKind ? ' — ' + st.tripKind : '') : st.opt === 'new' ? 'Рождается новый мир' : st.opt === 'orbit' ? 'Летим к твоему миру' : 'Идём в твой мир');
    const ph = el('div', 'hub-ph', 'Загружаем движок');
    const barO = el('div', 'hub-pb'), barI = el('i', '');
    barO.appendChild(barI);
    const pct = el('div', 'hub-pct', '0%');
    const arenaTip = cells
      ? (touchDev() ? 'Джойстик — движение. Кнопки справа — приёмы карты: рывок, разделиться, выбросить массу.' : 'WASD — движение. Пробел, E или ЛКМ — приёмы карты: рывок, разделиться, выбросить массу.')
      : hole ? (touchDev() ? 'Джойстик — движение. Кнопки справа — рывок и бросок спутника.' : 'WASD — движение, пробел — рывок, E или ЛКМ — бросить спутник.')
      : worms ? (touchDev() ? 'Джойстик — ползти. Кнопки справа — рывок и нырок.' : 'WASD — ползти, пробел — рывок, E или ЛКМ — нырнуть.') : '';
    const tripTip = trip ? (touchDev() ? 'Ты — существо в воде. Слева — плыть, справа — смотреть. Ешь мелких, отдыхай ночью, найди пару — на сушу род выйдет через поколения.' : 'Ты — существо в воде. W A S D — плыть, мышь — смотреть, ЛКМ — есть. Ешь, отдыхай ночью, найди пару — на сушу род выйдет через поколения.') : '';
    const soloTip = touchDev() ? '' : st.opt === 'pzh' ? 'Нажми на картинку. В начале раунда B — магазин. W A S D — идти, Shift — бежать, ЛКМ — бить или стрелять, ПКМ — целиться, R — перезарядить, 1-8 — в руку.'
      : st.opt === 'kolesoboy' ? 'Нажми на картинку. W и S — газ и назад, A и D — руль, пробел — ручник. Забей мяч в красные ворота.' : '';
    // 28.12: у режима движка без своих слов подсказки нет — слова планеты («рубить и брать») ему не годятся
    const ownTip = st.opt === 'umode' ? (touchDev() ? 'Джойстик — движение.' : 'WASD или мышь — движение.') : st.opt === 'board' ? 'Нажми на клетку, чтобы поставить свой знак.'
      : st.opt === 'newyear' ? (touchDev() ? 'Слева — идти, справа — смотреть. Подходи к ёлке и сцене.' : 'Нажми на картинку. W A S D — идти, мышь — смотреть. Подходи к ёлке и сцене.') : '';
    const tip = el('div', 'hub-tip', arenaTip || soloTip || tripTip || ownTip || (OWN[st.opt] || SOLO[st.opt] ? '' : mode === 'wardrobe' ? 'Только персонаж — без мира, поэтому быстро. Образ сохранится сам.' : mode === 'play'
      ? (touchDev() ? 'Слева — идти, справа — смотреть. Кнопка ДЕЙСТВИЕ — рубить и брать, СУМКА и РЕМЕСЛО — вещи и крафт.' : 'Нажми на картинку. ЛКМ или E — рубить и брать, Tab — сумка и дела, T — ремесло, 1-8 — в руку, ПКМ — поставить.')
      : touchDev() ? 'Слева на экране — идти, справа — смотреть, 🌍 — с орбиты на землю.' : 'Нажми на картинку, чтобы смотреть мышью. W A S D — идти, O — с орбиты на землю, B — гардероб.'));
    const cancel = el('button', 'hub-cancel', 'Отмена'); cancel.type = 'button';
    cancel.addEventListener('click', () => back.click());
    load.append(lt, ph, barO, pct, tip, cancel);
    const err = el('div', 'hub-err'); err.hidden = true;
    box.append(bar, stage, load, err);
    if (pause) box.appendChild(pause);
    // Щелчки и колёсико в игре — только игре: искры сайта, закрытие меню сайта и прочие обработчики на document их не видят
    // (ссылки «Мини-игры» / «← Меню» на экране ошибки идут дальше — их ведёт роутер сайта)
    for (const t of ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart']) {
      box.addEventListener(t, e => { if (t === 'click' && e.target instanceof Element && e.target.closest('a[href]')) return; e.stopPropagation(); }, { passive: true });
    }
    document.body.appendChild(box);
    // кнопка сайта, по которой зашли, остаётся в фокусе — пробел / Enter в игре нажимали бы её снова
    try { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); } catch (e) {}
    return { box, bar, stage, load, ph, barI, pct, err, stat, statT: 0, psave, pause };
  }
  // T-166: строка отладки: игра · канал · сборка · настройки (cfg / rules / слои)
  function debugLine(){
    const g = st.game; if (!g) return '';
    // lane N (N0): строка последней попытки войти в комнату (политика, TURN, ICE, сборки, причина) — в F3
    let net = ''; try { net = (ROOMS[st.opt] || st.join) && root.D37JoinP2P && root.D37JoinP2P.diagLine ? root.D37JoinP2P.diagLine() : ''; } catch (e) {}
    return 'игра ' + g.id + ' · движок ' + (g.build || '?') + ' · ' + g.channel + (g.note ? ' (' + g.note + ')' : '') + (g.config ? ' · ' + g.config : '') + (net ? ' · ' + net : '') + (st.crash ? ' · вылет: ' + st.crash : '');
  }
  const touchDev = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
  function toggleFull(box){
    const d = document;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
      const f = box.requestFullscreen || box.webkitRequestFullscreen;
      if (f) { const p = f.call(box); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
  }
  function progress(p){
    if (!ui) return;
    // три этапа на одной полосе: движок 0–45 %, видеокарта 45–55 %, мир 55–99 % (он самый долгий, движок обычно уже скачан)
    const k = p.total > 0 ? Math.max(0, Math.min(1, p.done / p.total)) : (p.phase === 'wasm' ? 0.3 : 0.5);
    const v = p.phase === 'wasm' ? k * 45 : p.phase === 'gpu' ? 45 + k * 10 : 55 + k * (GROUND_WAIT() ? 33 : 44);
    if (ui.v !== v) { ui.v = v; ui.moved = performance.now(); }
    ui.barI.style.width = v.toFixed(1) + '%';
    ui.pct.textContent = Math.round(v) + '%' + (p.phase === 'wasm' && p.total > 0 ? ' · ' + (p.done / 1048576).toFixed(1) + ' из ' + (p.total / 1048576).toFixed(1) + ' МБ' : p.step && p.left > 0 ? ' · осталось ' + p.left : '');
    ui.ph.textContent = p.phase === 'world' && (OWN[st.opt] || SOLO[st.opt]) ? (st.opt === 'newyear' ? 'Наряжаем ёлку' : 'Готовим арену') : (p.phase === 'world' && STEPS[p.step]) || PHASES[p.phase === 'gpu' && k >= 1 ? 'world' : p.phase] || '…';
  }
  // Экран загрузки уходит, когда картинка собрана, а не когда готова только земля под ногами: по «loaded» движок лишь начинает
  // раскрашивать землю (13 покровов по одному) и ставить дальние куски — раньше игрок видел голую равнину, которая достраивалась на глазах.
  // Готово = фоновые потоки движка больше не красят землю и очередь кусков пуста QUIET мс подряд; не дождались — открываем всё равно.
  const QUIET = 700, GROUND_MAX = { pzh: 1500, kolesoboy: 1500, newyear: 1500 };   // в раунде с часами долго не держим
  const GROUND_WAIT = () => (st.mode === 'play' || st.mode === 'creative' || st.mode === 'planet') && st.opt !== 'klet' && !(OWN[st.opt] && !GROUND_MAX[st.opt]);   // у игр движка со своей ареной земли планеты нет
  // 25.12 (владелец: «даже при загрузке есть неуместный звук»): пока на экране наша загрузка, мир молчит. Движок снимает свою тишину, когда
  // готов он сам, а наш экран держится дольше — поэтому тишину ведёт тот, кто закрывает картинку. Старая сборка без audio_veil — как раньше.
  // 25.12 (владелец: «всё убери и нормальные звуки добавь»): на планете играло то, чего рядом нет (стук камня, вода, дождь и ветер под землёй),
  // поэтому на своей планете движок молчит целиком, пока звуки не проверены по одному. Вернуть — PLANET_QUIET = false.
  // То же в «Колесобое» (владелец 25.12: «лучше бы их тоже не было, громкие, не к месту»): молчит, пока его звуки не переделаны. Вернуть — убрать из списка.
  const GAME_QUIET = [], PLANET_QUIET = false, planetWorld = () => (st.mode === 'play' || st.mode === 'creative' || st.mode === 'planet') && !OWN[st.opt] && !ROOMS[st.opt] && !SOLO[st.opt] && st.opt !== 'klet';
  function hush(box){
    const gen = st.gen, veil = on => { try { const a = st.h?.state?.app; if (!a) return false; if (GAME_QUIET.includes(st.opt) || (PLANET_QUIET && planetWorld())) a.audio_mute?.(true); a.audio_veil?.(on); return true; } catch (e) { return false; } };   // false — движок ещё не отдал себя: спросим снова
    const t = setInterval(() => {
      if (gen !== st.gen || ui !== box) { clearInterval(t); return; }
      if (box.load.hidden || box.load.classList.contains('is-out')) { if (veil(false)) clearInterval(t); } else veil(true);
    }, 50);
  }
  function uncover(){
    const box = ui, gen = st.gen, t0 = performance.now(); if (!box || box.opening) return;
    box.opening = true; let held = false;
    // часы матча отпускаем при любом конце экрана загрузки: 24.12 на медленном ПК его снял запасной срок (ниже, 'ready'), и матч остался на паузе
    const free = () => { if (held) { held = false; try { st.h?.pauseMenu(false); } catch (e) {} } };
    if (box.load.hidden) return;   // экран уже снят — ни паузы, ни ожидания
    const open = () => {
      free();
      if (ui !== box) return;
      st.shownMs = Math.round(performance.now() - t0);   // сколько ждали картинку после «loaded» — в отчёт и тестам
      box.barI.style.width = '100%';
      if (!document.documentElement.classList.contains('n-can-move')) { box.load.hidden = true; return; }
      box.load.classList.add('is-out'); setTimeout(() => { box.load.hidden = true; }, 460);
    };
    if (!GROUND_WAIT()) { open(); return; }
    if (box.ph) box.ph.textContent = 'Раскрашиваем землю';
    // матч против ботов ждёт вместе с тобой: часы раунда не идут, пока экран загрузки закрывает поле (в комнате с людьми время общее — не трогаем)
    if (SOLO[st.opt] && !st.sub && typeof st.h?.pauseMenu === 'function') try { st.h.pauseMenu(true); held = true; } catch (e) {}
    let still = t0, layers = 0, was = false;
    const look = () => {
      if (gen !== st.gen || ui !== box) return;
      if (box.load.hidden) { free(); return; }
      const now = performance.now(), s = st.h && st.h.state, pool = s && Array.isArray(s.pool) ? s.pool : [];
      const paint = pool.some(w => w && w.busy && w.ground);
      let queue = 0; try { queue = +JSON.parse(s.app.planet_stats()).queued || 0; } catch (e) {}
      if (paint && !was) layers++; was = paint;
      if (!s || paint || queue > 2) still = now;
      box.barI.style.width = (88 + Math.min(1, layers / 13) * 11).toFixed(1) + '%'; box.pct.textContent = Math.round(88 + Math.min(1, layers / 13) * 11) + '%';
      if (now - still >= QUIET || now - t0 >= (GROUND_MAX[st.opt] || 3000)) open(); else setTimeout(look, 60);
    };
    look();
  }
  function showError(code, msg){
    if (!ui) return;
    ui.load.hidden = true;
    const e = ui.err; e.textContent = ''; e.hidden = false;
    e.appendChild(el('div', 'hub-et', code === 'nogpu' ? 'Этот браузер не тянет 3D' : code === 'gone' ? 'Игра обновляется' : 'Игра не запустилась'));
    e.appendChild(el('div', 'hub-em', code === 'nogpu' ? 'Нужен браузер с WebGPU или WebGL2 (свежий Chrome, Edge, Яндекс, Safari 17+). Мини-игры сайта работают везде.' : code === 'gone' ? 'Новая версия ещё выкладывается. Подожди минуту и нажми «Перезагрузить» — твой мир на месте.' : 'Мы уже получили отчёт об ошибке. Можно попробовать простой режим графики.'));
    const row = el('div', 'hub-er');
    if (code !== 'nogpu') { const r = el('button', 'hub-btn', 'Перезагрузить'); r.type = 'button'; r.addEventListener('click', () => restart()); row.appendChild(r); }
    if (code !== 'nogpu' && code !== 'gone' && !st.gl) { const b = el('button', 'hub-btn', 'Простой режим (WebGL2)'); b.type = 'button'; b.addEventListener('click', () => { st.gl = true; restart(); }); row.appendChild(b); }
    const m = el('a', 'hub-btn hub-btn2', 'Мини-игры'); m.href = '/play'; row.appendChild(m);
    const back = el('a', 'hub-btn hub-btn2', '← Меню'); back.href = '/hub'; row.appendChild(back);
    e.appendChild(row);
  }
  // 29.12: без WebGPU машина, деревья и трава появляются только через минуты — человек должен знать, что дело в браузере, а не в игре
  let oldSaid = false;
  const sayOld = () => { if (oldSaid) return; oldSaid = true; toast('🖥 Этот браузер показывает игру не полностью. Лучше открыть её в свежем Chrome или Edge', 12000); };
  async function canRun3d(){
    try { if (navigator.gpu) { if (await within(navigator.gpu.requestAdapter(), 1500)) return true; } } catch (e) {}
    try { const c = document.createElement('canvas'); const g = c.getContext('webgl2'); if (g) { const x = g.getExtension('WEBGL_lose_context'); x && x.loseContext(); st.weak = true; return true; } } catch (e) {}
    return false;
  }
  function sessionMsg(){
    const u = me(), p = prof();
    let band = 'u';
    try { const g = root.D37Age && D37Age.group(); band = ['child', 'teen', 'teen16', 'adult'].includes(g) ? g : 'u'; } catch (e) {}
    const role = p && p.role;
    // мир для взрослых — только с надёжной проверкой возраста (поставщика ещё нет): пока у всех детский
    return { uid: u && /^[A-Za-z0-9-]{1,64}$/.test(String(u.id)) ? String(u.id) : null, nick: String(root.D37Streamer && D37Streamer.nick() || p && p.nick || (u ? 'игрок' : 'Гость')).slice(0, 40), realm: 'kids', band, staff: role === 'admin' || role === 'moderator' };
  }
  // 24.12 (R-LATE-1224-02): движок до сих пор сам, без спроса, вдвое уменьшал картинку и на ПК, а после одного замера во время загрузки
  // навсегда записывал игроку «Низкую». Застрявших освобождаем один раз — перед запуском любой сборки, и старой /d37/ тоже («Клеточки»,
  // арены). Правило то же, что freeOnce в engine-host.js новых сборок (пометка общая — d37.settings.free1):
  // «Низкая» — у выбора игры есть её пометка (.measured, picked: low); без пометки или при любом другом качестве выбор сделал игрок — не
  // трогаем. Уменьшение («Чёткость сама по FPS») — игра записывала его той же строкой, что и игрок, отличить нельзя: на ПК снимаем один
  // раз, включит снова — останется. На телефоне остаётся. Обе старые пометки ставим, чтобы старая сборка не сделала это заново.
  function freePicture(store, phone){
    const K = 'd37.settings', text = store.getItem(K) || '';
    if (store.getItem(K + '.free1')) return false;
    let picked = ''; try { picked = JSON.parse(store.getItem(K + '.measured') || '{}').picked || ''; } catch (e) {}
    const low = picked === 'low' && /^\s*gfx\.preset\s*=\s*low\s*(#.*)?$/m.test(text);
    const shrunk = !phone && !!store.getItem(K + '.dynres1') && /^\s*gfx\.dynamic_res\s*=\s*(on|true|1|yes)\s*(#.*)?$/mi.test(text);
    if (low || shrunk) store.setItem(K, text.split('\n').filter(l => !(low && /^\s*gfx\.(preset|base|cover|distance|bloom|look)\s*=/.test(l)) && !(shrunk && /^\s*gfx\.dynamic_res\s*=/.test(l))).join('\n'));
    store.setItem(K + '.free1', '1');
    if (!phone) store.setItem(K + '.dynres1', '1');
    if (!store.getItem(K + '.measured') || low) store.setItem(K + '.measured', '{"fps":0,"picked":"auto","by":"free1"}');
    return low || shrunk;
  }
  async function buildInfo(){
    if (st.build) return st.build;
    try { const t = await getText(BASE() + 'build.json', 6000); if (t) st.build = JSON.parse(t); } catch (e) {}
    return st.build || {};
  }

  const STALLS = new Set(['', '91a61215ab', '0191f8bcde']);   // сборки, после которых второй запуск в той же странице может встать на минуты (WebGL2)
  async function open(mode, opt, sub){
    opt = mode === 'play' && SPAWNS[opt] ? opt : '';
    sub = ROOMS[opt] ? String(sub || '') : '';
    const noRoom = !!sub && !sub.startsWith('v-') && !roomsOn(opt); if (noRoom) sub = '';   // ссылка в комнату, а комнаты этой игры выключены
    if (st.active && st.mode === mode && st.opt === opt && (st.sub || '') === sub && (st.join || '') === (mode === 'play' || mode === 'creative' ? joinCode() : '')) return;   // W11: другой код — другой мир
    if (st.active) await close('switch');
    // 25.12: второй запуск движка в той же странице встаёт на минуты (scripts/reenter-e2e.cjs), на чистой странице идёт как первый. Поэтому игра
    // с комнатами после другой игры открывается с перезагрузкой: адрес тот же, комната, план и группа лежат в sessionStorage
    // 26.12: сборки новее этих сами закрываются чисто (split-speed-web 122cfb68): из такой в такую же — без перезагрузки. Решает та, что уже шла
    if (st.ran && Object.hasOwn(ROOMS, opt)) {
      const next = await resolveGame(gameId(mode, opt)).catch(() => null), id = String(next && next.build && next.build.id || '');
      if (st.active) return;   // пока спрашивали, открыли другую
      if (!id || [...st.ran].some(b => b !== id || STALLS.has(b))) { location.reload(); return; }
    }
    const jc = mode === 'play' || mode === 'creative' ? joinCode() : '';   // W11: общий мир по коду
    // fix-first 22.12: на общую планету свой мир не берём (иначе у хозяина и друга планеты разные) и в свой слот её не пишем (slot())
    const shared = jc && !Object.hasOwn(ROOMS, opt) && !Object.hasOwn(SOLO, opt) && sharedOn() ? jc : '';
    const noWorld = !!jc && !shared && !Object.hasOwn(ROOMS, opt) && !Object.hasOwn(SOLO, opt);   // 24.12: старая ссылка на общую планету, а она выключена (ROOMS_ON.world): раньше молча открывался свой мир
    // новый мир поверх сохранённого — только с согласия (иначе — продолжить свой)
    if ((opt === 'new' || opt === 'tribe') && !shared) {
      const old = await idbGet(WORLD).catch(() => null);
      // обновили страницу или вернулись по адресу: «Создать мир» не нажимали — это продолжение своего мира, а не вопрос о новом
      const again = !!(root.D37Entry && D37Entry.ON() && !D37Entry.made());
      if (old && old.bytes && old.bytes.length && (again || !confirm('Начать новый мир? Твой мир (' + fmtMin(old.gt) + ' в игре) ' + (RING ? 'уйдёт в прошлые сохранения: «Сохранение» → «Вернуть прошлое сохранение».' : 'заменится новым при первом сохранении.')))) opt = '';
    }
    st.opt = opt; st.sub = sub;
    // cellexit: выход из клетки попросил новую планету (travelTo) — этот запуск открывает её как новый мир
    const trip = mode === 'play' && !Object.hasOwn(ROOMS, opt) && !Object.hasOwn(SOLO, opt) ? st.trip || '' : '';
    st.trip = ''; st.tripNew = !!trip;
    const isolated = Object.hasOwn(ROOMS, opt);
    const variantId = isolated && sub.startsWith('v-') ? sub.slice(2) : '';
    if (J()) J().setTarget(isolated ? opt : '', variantId ? '' : sub);   // T-174: /hub/play/klet2/<КОД> или /s-<id> — в эту комнату, когда мир загрузится
    const gen = ++st.gen;   // этот запуск; быстро вышли и зашли снова — старый запуск сам сдаётся (два движка сразу не бывает)
    st.active = true; st.mode = mode; st.starting = true; st.events = []; st.errors = []; st.resumed = null;
    document.body.classList.add('hub-on', 'game-on', 'e2-calm');
    // окошко возраста не остаётся над игрой (до ответа мир — детский; спросим позже, не поверх игры — js/core/age.js)
    try { if (root.D37Age && document.querySelector('.age-sheet')) D37Age.close(); } catch (e) {}
    ui = buildUi(mode);
    if (mode !== 'wardrobe') turn(true);
    if (ROOMS[opt] && J()) J().mountGame(ui.box);
    if (ROOMS[opt] && root.D37GameChat) D37GameChat.mount({ box: ui.box, h: () => st.h, opt });   // 31.12: чат в игре (js/features/gamechat.js)
    if (opt === 'newyear' && root.D37NewYear) D37NewYear.mount({ box: ui.box, h: () => st.h, weak: () => st.weak || st.gl, keep: keepShot });   // 31.12: кнопки двора, время, фото (js/features/newyear.js)
    ym('d37_open');
    if (!await canRun3d()) { showError('nogpu'); st.starting = false; return; }
    let game = await resolveGame(gameId(mode, opt));   // T-166: пакет игры и её движок (канал / закреплённая сборка)
    // 24.12 (контроль): закреплённой сборки нет на сервере (note) — раньше молча открывался /d37/, игра недельной давности: старый герой, и
    // старый мир писался поверх нового сохранения (формат записи у них один). Спрашиваем ещё раз, нет и тогда — говорим и не запускаем
    if (game.note) { await new Promise(res => setTimeout(res, HUB_ASK.pause[1])); game = await resolveGame(gameId(mode, opt)); }
    st.ranId = String(game.build && game.build.id || ''); st.ranAt = String(game.base || ''); st.ranPreview = game.channel === 'preview';
    if (game.note) { if (gen === st.gen) { showError('gone'); st.starting = false; } return; }
    // карта комнаты со своей сценой (picks — описание режима из сборки): какая карта у кода, знает join.js
    const picks = isolated && !variantId && sub && (((typeof D37_ENGINE_GAMES === 'undefined' ? [] : D37_ENGINE_GAMES).find(g => g.id === opt) || {}).picks || []).filter(p => p[2]) || [];
    const roomMap = picks.length ? await roomMapOf(sub) : '', roomPick = picks.find(p => String(p[0]) === roomMap);
    if (gen !== st.gen || !st.active || !ui) { if (gen === st.gen) st.starting = false; return; }
    const entryScene = game.variants.find(v => v.id === variantId)?.scene || roomPick && roomPick[2] || game.scene || OWN[opt]?.scene || EXTRA_WORLDS[opt]?.scene;
    const info = game.build;
    st.game = { id: game.id, channel: game.channel, build: String(info.id || ''), base: game.base, note: game.note, config: '' };
    st.crashed = false;
    const fresh = opt === 'new' || opt === 'tribe';
    Object.assign(st, { shared, first: true, hold: false, refused: false, note: noRoom ? '🔧 Игра с друзьями здесь сейчас чинится, пока с ботами' : noWorld ? '🔧 Общая планета сейчас чинится, пока это твой мир' : '', pin: shared ? '' : trip ? 'travel' : fresh ? 'new' : '' });
    const save = SAVES(mode, opt) && !fresh && !trip && !shared ? await pickSave() : null;
    if (gen !== st.gen || !st.active || !ui) { if (gen === st.gen) st.starting = false; return; }   // ушли со страницы, пока ждали
    st.playBase = save && +save.gt || 0;
    st.join = jc;
    let host;
    try {
      const v = info && /^[0-9a-f]{6,16}$/.test(String(info.id || '')) ? '?v=' + info.id : '';
      host = await import(game.base + 'engine-host.js' + v + (v ? '&' : '?') + 'k=3');   // k — версия обёртки (3: Esc и F1–F11 — игре, пауза, F2-снимки)
    } catch (e) { report('import', e && e.message); showError('import', e); st.starting = false; return; }
    if (gen !== st.gen || !st.active || !ui) return;
    try {
      try { freePicture(localStorage, touchDev()); } catch (e) {}
      const look = lookNow(), g = gfxNow().id;
      st.look = look;
      hush(ui);
      // полоса стоит полминуты: движок ещё качается — связь; уже скачан — компьютер занят или слаб (28.12: рядом с четырьмя сборками
      // «Готовим видеокарту 55%» молча стояло больше 300 с). О каждом говорим один раз
      const box = ui, told = {}, stall = setInterval(() => {
        if (gen !== st.gen || ui !== box || box.load.hidden) { clearInterval(stall); return; }
        const what = box.v < 45 ? 'net' : 'pc';
        if (!box.moved || told[what] || performance.now() - box.moved < 30000) return;
        told[what] = true;
        if (what === 'net') toast('⏳ Загрузка стоит уже полминуты: проверь интернет или обнови страницу', 9000);
        else toast('⏳ Компьютер сейчас занят, поэтому игра готовится дольше обычного. Она откроется сама; быстрее будет, если закрыть лишние программы', 12000);
      }, 5000);
      const h = await host.start({
        root: ui.stage, scene: entryScene || MODES[mode] || 'valley', rawSize: +(info && info.wasm_raw) || 0, gl: st.gl || g === 'gl',
        // ORACLE шаг 1: тяжёлые файлы — сначала с нашего сервера (HUB_ASSETS, js/core/config.js), запасной — эта папка
        assetBase: (typeof HUB_ASSETS === 'string' && /^https:\/\/[a-z0-9.-]+$/i.test(HUB_ASSETS) && /^\/[a-z0-9\/_-]*\/$/i.test(game.base)) ? HUB_ASSETS + game.base : '',
        quality: touchDev() ? 'low' : '', session: sessionMsg(), look, save: save && save.bytes, wardrobe: mode === 'wardrobe', round: Object.hasOwn(SOLO, opt), saves: SAVES(mode, opt),   // игра с раундом стоит, пока её закрывает загрузочный экран
        newWorld: opt === 'new' && !trip, planet: (opt === 'new' || opt === 'tribe') && !trip && root.D37Entry && D37Entry.planet() || undefined, skipTribe: opt === 'tribe' && !trip, trip: trip || undefined, spawn: opt === 'home' || opt === 'orbit' ? opt : 'last', arena: opt === 'klet' ? 'klet' : isolated && !entryScene ? opt : '',
        world: (opt === 'newyear' || opt === 'kolesoboy') && (navigator.hardwareConcurrency || 2) >= 2 ? 'worker' : ROOMS[opt] || OWN_GROUND[opt] ? 'main' : shared && !NET_URL && (navigator.hardwareConcurrency || 2) >= 2 ? 'worker' : undefined,   // общая планета без сервера — в Worker, как и свой мир (движок с join сам взял бы поток страницы)
          modeText: opt === 'umode' ? arenaText() : undefined,   // ep39: файл арены со страницы арены (кто без него — получит из комнаты)   // T-174: комната — мир в потоке страницы, как у общих миров движка (ключ возврата set_rejoin_key доходит до мира)
        join: !isolated && jc && NET_URL ? { url: NET_URL, code: jc } : shared ? { code: shared } : null,   // W11 «Играть вместе»; без url — только планета этого кода (случайная планета у всех одна)
        onProgress: progress, onMessage: onMsg, fullscreenEl: ui.box,   // F11 игры — на весь экран вместе с полосой сайта
        // T-166: слои настроек (общий файл → файл игры → строка site_config по флагу; ?tune= движок добавит сам), перечитываются при
        // возврате во вкладку и раз в 5 минут
        config: { build: String(info.id || ''), poll: 300000, layers: [{ name: 'engine', url: CFG_DIR + 'engine.json' }].concat(game.text ? [{ name: 'game:' + game.id, text: game.text }] : [], game.site ? [{ name: 'site', text: game.site }] : []) },
        // «Перезагрузить» после вылета — страница целиком: упавший wasm страницы не переиспользуем; игра продолжится с последнего
        // целого сохранения
        build: String(info.id || ''), onReload: () => { try { if (/^\/hub\/play\/(new|tribe)\b/.test(location.pathname)) history.replaceState(history.state, '', '/hub/play'); location.reload(); } catch (e) {} },   // после вылета — в свой сохранённый мир, а не «Начать новый мир?»
      });
      if (gen !== st.gen || !st.active || !ui) { h.dispose(); return; }
      st.h = h; st.t0 = performance.now();
      if (st.ready && J()) J().loaded(h);   // мир успел загрузиться раньше, чем вернулся start
    } catch (e) {
      const msg = String(e && e.message || e);
      report('start', msg); st.errors.push(msg);
      showError('start', msg);
    } finally { st.starting = false; }
    if (st.refused && gen === st.gen && st.h) saveRefused();
  }
  // fix-first 22.12: движок не открыл сохранение (целое, но не читается) и начал пустой мир. Пустой никуда не пишем: то сохранение — в копии,
  // запускаем с прошлой копией; не открылись и они (две подряд) — играем в новом, старые лежат в «Прошлых сохранениях»
  async function saveRefused(){
    st.refused = false;
    if (!RING || !SAVES(st.mode, st.opt) || st.shared) { st.hold = false; return; }
    const { mode, opt, sub, gen } = st, again = ++st.refusals <= 2;
    let head = null;
    try { head = await RING.setAside(slot(), 'refused', { blank: !again }); } catch (e) { report('save-aside', e && e.message); return; }   // не отложилось — и не пишем поверх (hold)
    if (gen !== st.gen || !st.active) return;
    const lost = head && head.bytes && head.bytes.length;
    if (again && lost) {
      toast('⚠️ Сохранение не открылось — беру прошлую копию', 6000);
      await close('refused');
      await open(mode, opt === 'new' || opt === 'tribe' ? '' : opt, sub);
      toast('⏪ Открыта прошлая копия: ' + dayText(head.at) + '. Остальные — «Сохранение» → «Прошлые сохранения»', 8000);
      return;
    }
    st.hold = false; st.first = true; st.pin = 'refused';   // не отложилось сейчас — первая же запись положит его в копии
    toast('⚠️ Сохранение не открылось, целых копий нет. Оно не удалено: «Сохранение» → «Прошлые сохранения»', 9000);
  }
  // не вышло войти на общую планету — открываем свой мир (в этот запуск он не загружался)
  function ownWorld(){
    if (!st.active || !st.shared || st.hold) return;
    st.hold = true;
    const { mode, opt, sub, gen } = st;
    toast('Не получилось войти на общую планету — открываем твой мир', 5000);
    setTimeout(async () => {
      if (gen !== st.gen || !st.active) return;
      try { history.replaceState(history.state, '', location.pathname); } catch (e) {}
      await close('join'); await open(mode, opt, sub);
    }, 1500);
  }
  // lane N (N4): общий мир без сервера игр — /hub/play?join=<КОД>: есть хозяин с этим кодом → входим к нему (его движок считает мир),
  // нет → хозяин я (позвавший открывает ссылку первым). Без P2P или со старым движком — честная причина. Откат — ROOMS_ON.world = false.
  // 24.12: ВЫКЛЮЧЕНО до новой сборки движка. «Запустить сервер» останавливал игру у каждого, кто его нажимал («cannot recursively acquire
  // mutex» в p2p_host_world, контроль 23.12: 2 из 2). Кнопок общего мира нет, ссылка ?join= открывает свой мир и говорит об этом.
  // Починят в движке — ROOMS_ON.world = true (js/core/config.js, выключатель на каждую игру).
  const P2P_WORLD = roomsOn('world');
  const sharedOn = () => !!NET_URL || !!(P2P_WORLD && root.D37JoinP2P && root.D37JoinP2P.on());
  function p2pWorld(){
    const P = root.D37JoinP2P, gen = st.gen;
    if (!st.shared || !P || !P.on()) { toast('🔧 Игра с друзьями на планете сейчас чинится, вот твой мир', 8000); return; }
    let n = 0;
    const go = () => {
      if (gen !== st.gen || !st.active) return;
      if (!st.h) { if (++n < 50) setTimeout(go, 100); return; }
      // onFail — причина до первого байта от хозяина (join-p2p.js): в общем мире ещё не были
      P.enter(st.h, { game: 'world', code: st.join }, { world: true, toast, onFail: () => { if (gen === st.gen) ownWorld(); } })
        .then(okk => {
          const s = P.state && P.state(); if (gen !== st.gen) return;
          if (okk === false) { if (!(s && s.failed === 'reload')) ownWorld(); }
          else if (s && s.host) toast('🌍 Общая планета ' + st.join + ' открыта: друзья заходят по твоей ссылке, пока ты в игре', 6000);
        })
        .catch(e => { report('p2p-world', e && e.message); if (gen === st.gen) ownWorld(); });
    };
    go();
  }
  // запасной срок экрана загрузки: секунды, в которые игра рисовала кадры. Закрытое другим окном окно кадров не получает (visibilityState при
  // этом «visible»): по часам срок выходил, и игрок возвращался в пустоту
  function screenLimit(gen, left){
    let was = -1;
    const iv = setInterval(() => {
      if (!ui || gen !== st.gen || ui.load.hidden) { clearInterval(iv); return; }
      const n = st.h && st.h.state ? st.h.state.frames : undefined;
      if (n !== undefined && n === was) return;
      was = n; if (--left <= 0) { clearInterval(iv); ui.load.hidden = true; }
    }, 1000);
  }
  function onMsg(m){
    if (!m || typeof m.t !== 'string') return;
    if (st.opt === 'newyear' && root.D37NewYear) D37NewYear.on(m);
    if (m.t === 'loaded' && st.join && !NET_URL) p2pWorld();
    if (m.t === 'mode') { if (m.data) { if (J()) J().onMode(m.data); else if (m.data.kind === 'meta' && root.D37ModeRecords) root.D37ModeRecords.onMeta(m.data, toast); } return; }   // T-174: где игрок (presence) — друзьям и в список; meta — рекорды и достижения режимов
    if (m.t === 'loaded' && st.h && J()) J().loaded(st.h);
    if (m.t === 'travel') { travelTo(m.to); return; }
    if (m.t === 'loaded' && st.tripNew) { st.tripNew = false; saveWorld('travel'); }   // cellexit: новая планета сразу — «Продолжить»
    if (m.t === 'loaded' && (st.weak || st.gl)) sayOld();
    if (m.t === 'loaded' && st.note) { toast(st.note, 9000); st.note = ''; }   // fix-first 22.12: открыта копия / сохранение повреждено
    if (m.t === 'loaded') { st.ready = true; uncover(); ym('d37_ready'); if (st.opt === 'new') toast('🦠 Новый мир: ты — клетка в приливной луже'); else if (st.opt === 'tribe') toast('🔥 Племя: собирай, строй, зови людей'); }
    else if (m.t === 'look_changed') onLook(m);
    else if (m.t === 'wardrobe' && m.on === false && st.mode === 'wardrobe') leave('wardrobe');
    else if (m.t === 'save_ready') saveWorld(String(m.why || ''));
    else if (m.t === 'exit') leave(st.mode);   // пауза игры (Esc) → «НА САЙТ»
    else if (m.t === 'shot') keepShot(m);      // F2 — снимок в галерею
    else if (m.t === 'event') { st.events.push(String(m.code)); if (m.code === 'migrated_home') st.pin = 'moved'; if (EVENTS[m.code]) toast(EVENTS[m.code], 0, ABOUT[m.code]); }
    else if (m.t === 'resumed') { st.resumed = m.summary || null; st.refusals = 0; if (m.summary && SAVES(st.mode, st.opt)) toast(st.mode === 'play' ? (st.opt === 'orbit' ? '🚀 Твой мир внизу — зажми O, чтобы приземлиться' : st.opt === 'home' ? '🏕 Ты дома, в лагере' : '▶ Твой мир: всё, что построил, на месте') : '▶ Продолжаем с того места, где ты был'); }
    else if (m.t === 'error' && m.code === 'join') { st.errors.push('join: ' + String(m.msg || '')); report('join', m.msg); if (ROOMS[st.opt] && J()) J().joinError(); else if (st.shared) ownWorld(); else toast('Не получилось войти в общий мир — играешь в своём'); }
    else if (m.t === 'config') { if (st.game && m.report) st.game.config = String(m.report.line || '').slice(0, 160); if (m.report && m.report.warnings && !m.live) report('config', String(m.report.line || '')); }
    else if (m.t === 'error' && m.crash) {
      // T-166: движок упал и сам показал сообщение с «Перезагрузить»; отчёт — с текстом паники, сборкой, настройками, режимом мира и
      // последними строками журнала (errlog берёт до 400 знаков на запись: журнал — второй записью); сохранение после вылета не пишем
      st.crashed = true;
      if (ui) ui.load.hidden = true;   // 24.12: вылет во время загрузки был не виден — экран загрузки лежал поверх сообщения, и игрок ждал на 70 % вечно
      const c = m.crash;
      st.crash = (String(m.code) + ': ' + String(c.panic || m.msg || '')).slice(0, 300);   // причина остаётся читаемой: debugLine (F3) и «Перезагрузить» её не стирает
      st.errors.push(st.crash);
      report('crash:' + String(m.code).replace(/[^a-z_-]/gi, '').slice(0, 20), String(c.panic || m.msg || '').slice(0, 220) + ' | b=' + String(c.build || '').slice(0, 16) + ' cfg=' + String(c.config || '').slice(0, 8) + ' rules=' + String(c.rules || '').slice(0, 8) + ' w=' + String(c.world || '').slice(0, 8) + ' ' + String(c.backend || '').slice(0, 12) + ' g=' + (st.game ? st.game.id + '/' + st.game.channel : ''));
      report('crashlog', (Array.isArray(c.log) ? c.log : []).slice(-20).map(String).join(' ⏎ ').slice(-380));
    }
    else if (m.t === 'error') {
      st.errors.push(String(m.code) + ': ' + String(m.msg || ''));
      report(String(m.code).replace(/[^a-z_-]/gi, '').slice(0, 20) || 'x', m.msg);
      if (m.code === 'save' && SAVES(st.mode, st.opt) && !st.shared) { st.hold = true; st.refused = true; if (!st.starting && st.h) saveRefused(); }   // fix-first 22.12: пустой мир вместо сохранения не пишем поверх него
      if (m.code === 'frame' || m.code === 'worker-result') { st.crashed = true; showError('start', m.msg); }   // старый движок без своего экрана
    }
    // ready приходит после первого кадра; экран загрузки уходит на loaded — его новые сборки присылают, когда мир стоит (земля, вода, первые
    // деревья). 24.12: запасной срок был 25 с — на занятом компьютере он открывал пустоту раньше, чем появлялась земля
    if (m.t === 'ready' && ui) screenLimit(st.gen, 60);
  }
  // F2 в игре: снимки (PNG) — в галерею на этом устройстве, последние 12 (IndexedDB, ключ 'shots'); ничего не скачивается.
  // Первая версия: показать галерею в меню платформы — следующим шагом.
  async function keepShot(m){
    if (!m || !(m.blob instanceof Blob) || m.blob.size > 8e6) return;
    try {
      const list = (await idbGet(SHOTS).catch(() => null)) || [];
      const next = (Array.isArray(list) ? list : []).concat([{ t: Date.now(), w: +m.w || 0, h: +m.h || 0, m: st.mode + '/' + st.opt, blob: m.blob }]).slice(-12);
      await idbPut(SHOTS, next);
    } catch (e) { report('shot', e && e.message); }
  }
  async function close(why){
    if (!st.active) return;
    const h = st.h;
    if (h && SAVES(st.mode, st.opt)) { try { h.pause(); await saveWorld('exit'); } catch (e) {} }
    // последний образ — сразу, не ждать 1,5 с
    if (root.D37GameChat) D37GameChat.close();
    if (st.opt === 'newyear' && root.D37NewYear) D37NewYear.close();
    if (st.lookT) { clearTimeout(st.lookT); st.lookT = 0; const [b, t] = st.lastLook.split('|'); if (b) keepLook(b, t || ''); }
    if (ROOMS[st.opt] && J()) J().closed();
    else if (st.join && root.D37JoinP2P) { try { root.D37JoinP2P.leave(); } catch (e) {} }   // lane N4: из общего мира без сервера   // вышел сам — из комнаты (обрыв и перезагрузка — место держится, см. join.js)
    if (h) (st.ran = st.ran || new Set()).add(st.ranId || '');
    try { h && h.dispose(); } catch (e) {}
    st.h = null; st.active = false; st.ready = false; st.mode = ''; st.opt = ''; st.t0 = 0; st.gen++;
    st.shared = ''; st.hold = false; st.refused = false; if (why !== 'refused') st.refusals = 0;
    turn(false);
    if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} }
    if (ui) { ui.box.remove(); ui = null; }
    if (APP && (why === 'menu' || why === 'route')) location.href = 'intent://back#Intent;scheme=d37launcher;package=com.dan4ik37.launcher;end';
    document.body.classList.remove('hub-on', 'e2-calm');
    if (!/^#\/games\/./.test(root.D37Route ? D37Route.hash() : '')) document.body.classList.remove('game-on');
  }
  function lobbyPage(game, party){
    const page = $('hub-page'); if (!page) return;
    page.textContent = '';
    const wrap = el('div', 'hub wrap hub-lobby');
    const top = el('div', 'hub-head');
    const srv = V2();   // HUB_V2: одно слово везде — «сервер»
    const back = el('a', 'hub-chip hub-chip-x jn-backm', srv ? '← Игры' : '← Меню'); back.href = '/hub';
    top.append(back, el('h1', 'hub-h1', srv ? 'Серверы' : 'Комнаты'), el('p', 'hub-lead', srv ? 'Заходи к людям и друзьям, создавай свой сервер или войди по коду. Пока людей мало, играют боты.' : 'Заходи к людям и друзьям, создавай свою комнату или войди по коду. Пока людей мало, играют боты.'));
    wrap.appendChild(top);
    page.appendChild(wrap);
    if (party) J().partyJoin(String(party).toLowerCase(), false);
    J().lobby(wrap, { game, full: true, srv });
  }
  // «← На сайт» / «Готово» в гардеробе: туда, откуда пришли (профиль, раздел игр), иначе — меню платформы
  let prevPath = '', curPath = typeof location !== 'undefined' ? location.pathname : '';
  function leave(mode){
    const to = mode === 'wardrobe' && prevPath && !/^\/hub\/(play|creative|planet|wardrobe)/.test(prevPath) ? prevPath : '/hub';
    if (root.D37Route) D37Route.go(to); else location.href = to;
  }
  // cellexit (владелец 03.12: «старая планета вечно после эволюции из клетки, а мы делали генерируемую новую»): движок после
  // выхода из клетки просит следующую планету цепочки сидов ({t:'travel', to:'planet|<профиль>|<забег>|<вселенная>|<итог клетки>'}).
  // Мир клетки остаётся копией (одна копия, ключ BEFORE_TRIP), новая планета открывается новым миром и сразу сохраняется в слот игры —
  // «Продолжить» ведёт на неё; старые сохранения домашней планеты открываются как раньше (движок узнаёт мир по сохранению).
  const PLANET_KIND = { ocean: 'океанская', temperate: 'тёплая', cold: 'холодная', arid: 'сухая' };
  const BEFORE_TRIP = 'cell-before-trip';
  async function travelTo(to){
    to = String(to || '');
    const m = /^planet\|world_random_v3_([a-z]+)@-?\d+\|\d+\|\d+\|/.exec(to);
    if (!m || to.length > 4096 || st.mode !== 'play' || Object.hasOwn(ROOMS, st.opt) || Object.hasOwn(SOLO, st.opt) || st.join || st.tripBusy || !st.h) return;
    st.tripBusy = true;
    try {
      const bytes = st.h.save();
      // одна страховочная копия мира клетки на всё (не по слоту, нигде не показывается; следующий выход её заменяет)
      if (okSave(bytes)) await idbPut(BEFORE_TRIP, { bytes, at: Date.now(), gt: Math.round(playSeconds()), slot: slot() });
      st.tripKind = PLANET_KIND[m[1]] || '';
      toast('🪐 Новая планета' + (st.tripKind ? ' — ' + st.tripKind : '') + '. Летим…');
      const keep = st.opt === 'new' || st.opt === 'tribe' ? '' : st.opt;
      try { if (/^\/hub\/play\/(new|tribe)\b/.test(location.pathname)) history.replaceState(history.state, '', '/hub/play'); } catch (e) {}
      st.trip = to;
      await close('travel');
      await open('play', keep, '');
    } catch (e) { report('travel', e && e.message); }
    finally { st.tripBusy = false; }
  }
  // карта комнаты по её коду: хозяин знает из своего плана, гость — из списка комнат (join-p2p.js)
  async function roomMapOf(code){
    try { const h = JSON.parse(sessionStorage.getItem('d37join_host') || 'null'); if (h && h.code === code) return String(h.map || ''); } catch (e) {}
    try { return String((await root.D37JoinP2P.gameOf(code) || {}).map || ''); } catch (e) { return ''; }
  }
  async function restart(){ const m = st.mode, o = st.opt, sub = st.sub; await close('restart'); if (m) open(m, o === 'new' || o === 'tribe' ? '' : o, sub); }

  // Образ поменяли не здесь (вошёл с другого устройства — настройки пришли из аккаунта) — показать его в игре
  function watchSettings(){
    const s = S(); if (!s || !s.on) return;
    s.on(ev => {
      if (!ev || !st.h || st.applying || (ev.key !== 'd37look' && ev.key !== 'd37body' && ev.key !== '*')) return;
      const l = lookNow();
      if (st.lastLook === l.body + '|' + l.text) return;
      st.h.send({ t: 'look', body: l.body, text: l.text });
    });
  }

  // ═══ Вход из роутера ═══
  // Владелец 25.12: «при заходе в мультиплеерную игру — сначала играть с людьми или выбор». Адрес игры с комнатами, где выбор ещё не сделан
  // (/hub/play/<игра> или испорченный код), открывает страницу игры, а нет её — список комнат. Выбор сделан: код, s-<id>, v-<вариант>;
  // v-solo — «один, с ботами» (основная сцена). Комнаты игры выключены — сразу в игру, как раньше
  function choiceOf(opt, sub){
    if (!Object.hasOwn(ROOMS, opt) || !roomsOn(opt) || !J() || sub.startsWith('v-') || J().parseTarget(opt, sub)) return '';
    const g = LIST.find(x => x.id === opt), page = root.D37Mode && root.D37Mode.on() && TILES.some(t => t.href === '/hub/play/' + opt);
    return page ? root.D37Mode.href(g.page) : '/hub/lobby/' + opt;
  }
  // Наш лаунчер (владелец 02.01.2027: «при нажатии перекидывает и делает горизонтально»). «С людьми» и «Своя комната» выбраны уже в нём
  // (?go=people | own), страница игры второй раз об этом не спрашивает. ?from=launcher — он открыл сразу игру: вышел из неё — назад к нему.
  let wish = ''; const APP = (() => {
    try { const q = new URLSearchParams(location.search); wish = q.get('go') || ''; if (q.get('from') === 'launcher') sessionStorage.setItem('d37_launcher', '1'); return sessionStorage.getItem('d37_launcher') === '1'; } catch (e) { return false; }
  })();
  // телефон: страницы стоят как держат, набок экран ложится на время игры. Выход из полного экрана сам отпускает поворот
  async function turn(on){
    const so = screen.orientation; if (!so || !so.lock) return;
    if (!on) { try { so.unlock(); } catch (e) {} return; }
    if (!touchDev() || Math.min(screen.width, screen.height) >= 600 || (root.D37Settings && D37Settings.get('autoLand') === false)) return;
    const gen = st.gen;
    try { await so.lock('landscape'); } catch (e) {   // в обычном браузере поворот дают только на весь экран
      try { const d = document.documentElement; if (!document.fullscreenElement) await d.requestFullscreen({ navigationUI: 'hide' }); await so.lock('landscape'); } catch (x) {}
    }
    if (gen !== st.gen || !st.active) turn(false);   // пока поворачивали, из игры уже вышли
  }
  function render(param){
    const parts = String(param || '').split('/'), p = parts[0];
    const ask = ON() && p === 'play' ? choiceOf(parts[1] || '', parts[2] || '') : '';
    if (ask && root.D37Route) {
      const w = wish, mode = ask.startsWith('/hub/mode/'); wish = '';
      if (w === 'people' && mode && root.D37Entry) D37Entry.hurry = parts[1];
      D37Route.go(w === 'own' && mode ? ask + '/new' : ask, { replace: true }); return;
    }
    if (ON() && MODES[p]) { open(p, parts[1] || '', parts[2] || ''); return; }
    // друзья и кто играет (js/features/people.js)
    if (ON() && p === 'people' && root.D37People && D37People.ON()) { if (st.active) close('menu'); D37People.page($('hub-page')); return; }
    // общее меню перед игрой: страница игры, своя комната, ожидание (js/features/entry.js, ENTRY_MENU)
    if (ON() && root.D37Entry && D37Entry.takes(parts)) { if (st.active) close('menu'); D37Entry.page($('hub-page'), parts); return; }
    // T-174: /hub/lobby[/игра] — все комнаты; /hub/party/<id> — группа «Идём вместе»
    if (ON() && (p === 'lobby' || p === 'party') && J()) { if (st.active) close('menu'); lobbyPage(p === 'lobby' ? parts[1] : '', p === 'party' ? parts[1] : ''); return; }
    if (ON() && p === 'games' && root.D37HubCat) { if (st.active) close('menu'); D37HubCat.page($('hub-page')); return; }
    // T-171: /hub/mode/<id> — страница режима / игры (js/features/modepage.js)
    if (ON() && p === 'mode' && root.D37Mode) { if (st.active) close('menu'); D37Mode.page($('hub-page'), parts[1] || ''); return; }
    renderMenu();
    // из игры в меню: мир сохраняется при выходе — «▶ Продолжить» и «Сохранение» перерисовать, когда запишется
    if (st.active) close('menu').then(() => { if (!st.active && typeof currentRoute === 'function' && currentRoute() === 'hub') renderMenu(); });
  }
  if (typeof window !== 'undefined') {
    // ушли из /hub — сохранить и выгрузить движок; вкладку спрятали — сохранить и поставить на паузу
    window.addEventListener('d37:route', () => {
      if (location.pathname !== curPath) { prevPath = curPath; curPath = location.pathname; }
      setTimeout(() => { if (st.active && (typeof currentRoute !== 'function' || currentRoute() !== 'hub' || !/^(play|wardrobe|creative|planet)/.test(String(currentRouteParam() || '')))) close('route'); profileCard(); }, 400);
    });
    window.addEventListener('load', () => setTimeout(profileCard, 1500));
    document.addEventListener('visibilitychange', () => {
      if (!st.h) return;
      if (document.hidden) { st.h.pause(); saveWorld('hidden'); } else st.h.resume();
    });
    window.addEventListener('pagehide', () => { if (st.h) { sayBye(); saveWorld('exit'); } });
    // 26.12: движок просит запись раз в минуту; вылет или пропавший свет не должен стоить целой минуты игры
    setInterval(() => { if (st.h && st.ready && !document.hidden && SAVES(st.mode, st.opt) && Date.now() - Math.max(st.savedAt || 0, st.autoAt || 0) > 20000) { st.autoAt = Date.now(); saveWorld('auto'); } }, 5000);
    // ep9-left: Esc в открытом меню паузы сайта = «Продолжить»; дальше не идёт (движок открыл бы свою паузу поверх). Открытый лист
    // («Снимки») закрывается своим обработчиком первым.
    document.addEventListener('keydown', e => {
      const p = ui && ui.pause;
      if (e.key !== 'Escape' || !p || p.hidden || !p.closePause || ui.box.querySelector('.hub-sheet-bg')) return;
      e.stopPropagation(); e.preventDefault(); p.closePause();
    }, true);
    window.addEventListener('d37:auth', () => { if (st.h) st.h.send(Object.assign({ t: 'session' }, sessionMsg())); if (!st.active && typeof currentRoute === 'function' && currentRoute() === 'hub') { const q = String(currentRouteParam() || ''); if (!/^(mode|party|lobby|games|people)\b/.test(q)) renderMenu(); else if (!(root.D37Entry && D37Entry.takes(q.split('/')))) render(q); } setTimeout(profileCard, 1200); });
    setTimeout(watchSettings, 0);
    // меню сайта: пункт «🪐 Играть» виден, только когда раздел включён; в нижнем меню телефона он стоит на месте «🌍 Мир»
    // (Мир — плитка внутри платформы), раздел выключен — «Мир» возвращается
    const navOn = () => {
      document.querySelectorAll('[data-hub-nav]').forEach(a => { a.hidden = !ON(); });
      document.querySelectorAll('[data-hub-alt]').forEach(a => { a.hidden = ON(); });
      const ny = document.getElementById('nhNewYear'); if (ny) ny.hidden = !(ON() && (root.D37_ENGINE_GAMES || []).some(g => g.id === 'newyear'));   // главная: кнопка новогоднего двора
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', navOn); else navOn();
  }
  root.renderHubPage = render;
  root.D37Hub = { TILES, PATH, open, close, render, invite, newJoinCode, worldCode, sharedOn, joinCode, saveWorld, pickSave, lookNow, fmtMin, pathStep, debugLine, okSave, resolveGame, get active(){ return st.active; }, _st: st, _idb: { get: idbGet, put: idbPut }, _saves: RING,
    v2: V2, _ui: { sheet, howto, gfxPick, gfxNow, saveSheet, copiesSheet, shotsSheet, pathPanel, fillSpawn, toast: toastMenu, WORLD, EXTRA_WORLDS, join: J } };
})();
