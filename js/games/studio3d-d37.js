// ═══════════════════════════════════════
//  «СТУДИЯ 3D» НА НАШЕМ ДВИЖКЕ (EDITOR_ONE §8 S7 «детали», S8 «физика, эффекты, NPC, скрипты»; флаг STUDIO_D37 в
//  js/core/config.js, откат — одна строка STUDIO_D37 = false: студия ровно как без этого файла).
// ═══════════════════════════════════════
// Редактор тот же (кнопки, места, урок); меняется только, ГДЕ мир рисуется и играется. Мир, которому хватает того, что
// уже умеет движок (проверка — сам движок: wasm studio_check, «ворота» EDITOR_ONE §2.2), по «▶ Играть» играется на нашем
// движке (Rust → wasm, канал движка хаба /d37/, сцена 'studio', game/sys/studio движка). Остальные — на старом, как раньше,
// и ярлык в верхней панели говорит, чего движку пока не хватает. «🪟 Рядом» — тот же мир справа на нашем движке,
// с той же камеры, что редактор (правки видны сразу).
// Скрипты на всех шести языках (JavaScript, Lua, C#, Java, C++, Rust) работают там же, где сегодня (песочница
// js/engine/script.js, ничего в языках не меняется); их команды уходят движку пачкой каждый кадр, движок проверяет каждую
// по правилам сайта и применяет по порядку. Касания, твины, монетки, финиш, смерть — события движка обратно в скрипты.
// Старые миры не переписываются: в файл мира этот модуль ничего не пишет; «играть на старом» — флажок в этом браузере.
(() => {
  const E = window.D37E = window.D37E || {};
  const on = () => typeof STUDIO_D37 !== 'undefined' && !!STUDIO_D37;
  // studio3 (11.12): движок студии — тот же канал, что у хаба (HUB_ENGINE, по умолчанию /d37/ — живая сборка). На /d37-preview/
  // лежала сборка 03.12 без списка hosted: заготовки режимов, [E] и клики уходили на старый движок. Откат — '/d37-preview/'.
  const BASE = (() => { try { const E = typeof STUDIO_ENGINE === 'string' ? STUDIO_ENGINE : HUB_ENGINE; return /^\/[a-z0-9/_-]*\/$/i.test(E) ? E : '/d37/'; } catch (e) { return '/d37/'; } })();
  // lane S (03.12): режимы игры без кода, Game.* в скриптах, клики и подсказки [E] — на нашем движке: правила режима считает
  // страница (тот же js/engine/modes.js через studio3d-play.js — как у хозяина комнаты), движок двигает игрока, монетки и
  // зоны (game studio host …). Откат одной строкой: false — такие миры снова играются на старом движке.
  const HOST_SIDE = true;
  // studio-eng S1 (R-LATE-1215-01, DESIGN.md studio2engine): картинка редактора — наш движок. Его окно лежит ПОД окном
  // редактора на всю его площадь; холст three.js прозрачный и рисует только стрелки, рамку выделения и кольцо кисти
  // (слой 31, ed.overlay). Камера уходит движку каждый кадр вместе с углом обзора; правки — только изменённые объекты
  // (game studio objs), весь мир — когда сменились свет, настройки или ландшафт. Откат одной строкой: false (или ?ev=0).
  const ENGINE_VIEW = true;
  const OVERLAY_LAYER = 31;
  // studio-eng S2: стрелки (двигать / размер / вращать), рамка выделения и выбор мышью — в движке (game studio gz / ptr):
  // они рисуются в его картинке, на ручку и на объект указывает его луч. Страница решает то же, что раньше (выделить,
  // тащить деталь по поверхностям, отменить), по ответам движка. Откат одной строкой: false (стрелки снова three.js).
  const ENGINE_GIZMO = true;
  const wantView = () => { if (!on() || !ENGINE_VIEW) return false; try { return new URLSearchParams(location.search).get('ev') !== '0'; } catch (e) { return true; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let api = null, H = null, hostP = null, wasmP = null, buildP = null;
  const S = { ev: null, dirty: new Map(), envSig: '', objsOk: true, cam7: true, gate: null, gateSig: '', side: false, play: null, stage: null, ui: null, ready: null, readyRes: null, loadedSig: '', camSig: '', timer: 0, changed: 0, warned: new Set() };

  // ── что из мира движку пока не по силам — по-русски (ключи — из отчёта движка, needs) ──
  const NEED_RU = { 'mat.glass': 'стекло (прозрачное)', 'mat.ice': 'лёд (прозрачный)', 'part.alpha': 'полупрозрачные детали', 'light.night': 'ночь (на нашем движке пока слишком темно)', 'game.survival': 'режим «Выживание» (зомби пока без своей внешности)', mesh: 'свои 3D-модели',
    'terrain.relief': 'холмы и ямы на земле', 'terrain.water': 'вода', 'gfx.custom': 'свои настройки графики', weather: 'погода', support: 'прочность', 'view.first': 'вид от 1-го лица',
    'view.shoulder': 'вид из-за плеча', 'view.fixed': 'камеры в мире',
    'part.loose.rigid': 'детали, которые падают и кувыркаются', 'script.click': 'клики по деталям (ClickDetector, Clicked) в скриптах',
    'script.prompt': 'подсказки [E] (ProximityPrompt, Prompt) в скриптах', 'script.game': 'Game.* (режимы игры) в скриптах', 'script.camera': 'Camera.* в скриптах',
    'script.weather': 'Weather.* (погода) в скриптах', 'script.support': 'Support.* (прочность) в скриптах', 'script.fire': 'Fire.* (огонь) в скриптах' };
  const needRu = n => NEED_RU[n] || (n.startsWith('game.') ? 'режим игры «' + n.slice(5) + '»' : n.startsWith('fx.') ? 'эффект «' + n.slice(3) + '»' : n.startsWith('class.') ? 'объект «' + n.slice(6) + '»'
    : n.startsWith('npc.look.') ? 'внешность NPC «' + n.slice(9) + '»' : n.startsWith('npc.') ? 'поведение NPC «' + n.slice(4) + '»' : n.startsWith('script.') ? 'язык скрипта «' + n.slice(7) + '»' : n.startsWith('prefab.') ? 'предмет «' + n.slice(7) + '»'
    : n.startsWith('touch.') ? 'касание «' + n.slice(6) + '»' : n.startsWith('view.') ? 'ракурс «' + n.slice(5) + '»' : n);

  // ── движок: build.json, wasm (проверка мира), engine-host (картинка) ──
  const build = () => (buildP ||= fetch(BASE + 'build.json', { cache: 'no-cache' }).then(r => r.json()).catch(() => ({})));
  // studio3 (11.12): ОДИН экземпляр wasm на страницу — тот же модуль, что берёт engine-host.js (`./d37_web.js` без ?v, тот же
  // адрес): проверка мира и картинка больше не держат две копии движка в памяти (24 МБ кода + своя память у каждой).
  // Свежесть — по build.json: engine-host при старте сам сверяет сборку (reloadForBuild).
  const wasm = () => (wasmP ||= import(BASE + 'd37_web.js').then(async m => { await m.default({ module_or_path: BASE + 'd37_web_bg.wasm' }); return m; }));
  // studio3: студия делит экземпляр движка с хабом (тот же канал). Вход в студию — чистый движок: игра хаба закрыта (её
  // мир сохранён хабом), а если движок этой страницы уже падал (last_panic не пуст — экземпляр испорчен, wasm не
  // перезапускается без перезагрузки), страница один раз перезагружается сюда же. Откат — RESET_ON_OPEN = false.
  const RESET_ON_OPEN = true;
  const RELOAD_KEY = 'd37_s3_reset';
  async function fresh(){
    if (!RESET_ON_OPEN) return true;
    try { if (window.D37Hub?.active) await window.D37Hub.close('studio'); } catch (e) {}
    let panic = '';
    try { const m = await wasm(); panic = typeof m.last_panic === 'function' ? String(m.last_panic() || '') : ''; } catch (e) { return true; }
    if (!panic) { try { sessionStorage.removeItem(RELOAD_KEY); } catch (e) {} return true; }
    let again = false; try { again = sessionStorage.getItem(RELOAD_KEY) === '1'; sessionStorage.setItem(RELOAD_KEY, '1'); } catch (e) { again = true; }
    if (again) return false;   // уже перезагружали — второй раз не крутим, движок честно скажет о сбое
    S.resetting = true;
    try { api?.core?.save?.(true); } catch (e) {}   // мир редактора — в сохранение, перезагрузка откроет его
    try { const w = S.stage?.querySelector('.s3d-wait'); if (w) { w.hidden = false; w.textContent = '🔄 Перезапускаем наш движок…'; } api?.msg?.('🔄 Перезапускаем наш движок…'); } catch (e) {}
    location.reload(); return false;
  }
  // одна проверка на вход в студию: и ворота (studio_check), и картинка идут после неё
  let freshP = null;
  const freshOnce = () => (freshP ||= fresh());
  const optKey = () => 'd37_s3_r0_' + (api?.ed?.placeId || '');
  const optedOut = () => { try { return localStorage.getItem(optKey()) === '1'; } catch (e) { return false; } };
  const setOpt = v => { try { if (v) localStorage.setItem(optKey(), '1'); else localStorage.removeItem(optKey()); } catch (e) {} };

  // мир как его сохраняет студия (snapshot без сжатия ландшафта)
  function worldText(){
    const ed = api?.ed; if (!ed?.SC) return '';
    const d = ed.SC.toJSON();
    if (landScene() !== 'studio') { d.terrain = null; return JSON.stringify(d); }   // место на планете: земля — её, своей у мира нет
    try { d.terrain = ed.TR?.toJSONSync ? ed.TR.toJSONSync() : null; } catch (e) { d.terrain = null; }
    return JSON.stringify(d);
  }
  // R-LATE-1224-26: место на самой планете (settings.land = { src: 'planet', spot }): её земля, трава, лес, вода и свет — всё новое на
  // планете сразу новое и здесь. Сцена движка scenes/studio_<spot>.ron; обычный мир — сцена 'studio'
  const LAND_SPOTS = ['meadow', 'camp', 'winter', 'shore'];
  const landScene = () => { const l = api?.ed?.SC?.settings?.land; return l?.src === 'planet' ? 'studio_' + (LAND_SPOTS.includes(l.spot) ? l.spot : 'meadow') : 'studio'; };
  // высоты планеты вокруг места (движок шлёт один раз): в сетку ландшафта студии — по ней кладутся вещи; у нового мира вещи встают на землю
  function landEv(m){
    const ed = api?.ed, TR = ed?.TR, h = m.h; if (!TR || !Array.isArray(h) || h.length !== TR.n * TR.n || +m.size !== TR.size) return;
    for (let i = 0; i < h.length; i++) TR.H[i] = (+h[i] || 0) / 20;
    TR.setEnabled(true); TR.brush('smooth', 0, 0, TR.size, 0, 0);
    const l = ed.SC.settings.land; if (!l?.fresh) return;
    delete l.fresh;
    for (const o of ed.SC.all()) if (o.pos) ed.SC.set(o, 'pos', [o.pos[0], o.pos[1] + TR.sample(o.pos[0], o.pos[2]), o.pos[2]]);
    S.objsOk = false; S.loadedSig = ''; pushWorld(true); api.core?.save?.(true);
  }
  // дёшево: счётчик правок (SC add / remove / change) + свет и настройки мира; файл мира собирается, только когда сдвинулось
  const sigNow = () => { const ed = api?.ed; let l = ''; try { l = JSON.stringify(ed?.R?.lighting || {}) + JSON.stringify(ed?.SC?.settings || {}) + (ed?.TR?.dirty ? 'T' : '') + (ed?.TR?.enabled ? 'E' : ''); } catch (e) {} return S.changed + ':' + l.length + ':' + l.slice(0, 400); };
  async function gate(force){
    const sig = sigNow();
    if (!force && S.gate && sig === S.gateSig) return S.gate;
    const text = worldText(); if (!text) return null;
    if (!(await freshOnce()) && S.resetting) return null;   // испорченный движок — не верить его проверке, страница перезагружается
    let r;
    try { const m = await wasm(); r = typeof m.studio_check === 'function' ? JSON.parse(m.studio_check(text)) : { ok: false, fits: false, error: 'на канале движка старая сборка (нет studio_check)' }; }
    catch (e) { r = { ok: false, fits: false, error: 'движок не загрузился: ' + String(e && e.message || e).slice(0, 120) }; }
    S.gate = r; S.gateSig = sig;
    label();
    if (H && modeStale()) reopen();
    return r;
  }
  // lane S: мир, которому не хватает только того, что ведёт страница (режимы игры, клики, [E] — HOSTED движка), тоже наш
  const fitsR1 = g => !!g && (!!g.fits || (HOST_SIDE && !!g.fits_hosted));
  // studio-eng S8 (владелец 16.12: «старую кнопку убери»): флажка «играть на старом» больше нет — мир, которому хватает
  // движка, всегда играется на нём. Откат: OLD_OPT = true (флажок и прежний выбор в этом браузере снова в силе).
  const OLD_OPT = false;
  // studio-eng S4 (DESIGN b.4): история правок — в движке (200 шагов, ландшафт тоже; перетаскивание — один шаг), кисти
  // ландшафта — в движке (ground.rs, та же кисть, что terrain.js). Откат одной строкой: false (своя история страницы).
  const ENGINE_HIST = true, ENGINE_BRUSH = true;
  // studio-eng S4: «вставить» ставит деталь, предмет или свет туда, куда смотрит центр окна, по лучу движка (то, что
  // видно в окне, — картинка движка). Откат: false (луч three.js, как было).
  const ENGINE_INSERT = true;
  // studio-eng S3 (DESIGN b.2): камера редактора — в движке: колесо к точке под мышью, F (вся выбранная деталь в кадре; закладки Alt+1–4 — у
  // studio3d-tools, движок умеет и их: camin mark/go). Движок отвечает позой (событие cam) — камера страницы ставится по ней. Сборка без
  // «camin» молчит — тогда всё как было (своя камера страницы). Откат: false.
  const ENGINE_CAM = true;
  const r1 = () => on() && fitsR1(S.gate) && !(OLD_OPT && optedOut());

  // ── верхняя панель: ярлык движка и «🪟 Рядом» ──
  function label(){
    const b = S.ui?.querySelector('.s3d-eng'); if (!b) return;
    const g = S.gate;
    b.innerHTML = !g ? '⏳<span> Движок…</span>' : r1() ? '⚡<span> Наш движок</span>' : '🧱<span> Старый</span>';
    b.classList.toggle('s3d-r1', r1());
    missLine();
    b.title = !g ? 'Проверяем, может ли мир играть на нашем движке' : r1() ? 'Этот мир играется на нашем движке D37. Нажми — подробнее' : fitsR1(g) ? 'Можно на нашем движке — выключено флажком. Нажми — подробнее' : 'Этот мир пока играется на старом движке. Нажми — чего не хватает';
  }
  function sheet(){
    const g = S.gate || {}, ed = api?.ed; if (!ed) return;
    ed.box.querySelector('.s3d-sheet')?.remove();
    const d = document.createElement('div'); d.className = 's3d-sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'На каком движке играет мир');
    const hosted = HOST_SIDE && Array.isArray(g.hosted) ? g.hosted : [];
    const miss = (Array.isArray(g.missing) ? g.missing : []).filter(n => !hosted.includes(n));
    d.innerHTML = `<b>${r1() ? '⚡ Мир играется на нашем движке D37' : '🧱 Мир играется на старом движке'}</b>
      <p class="s3d-why"></p><ul class="s3d-miss"></ul>
      ${OLD_OPT ? `<label class="s3d-chk"><input type="checkbox" class="s3d-opt"${optedOut() ? '' : ' checked'}${fitsR1(g) ? '' : ' disabled'}> Играть на нашем движке, когда можно</label>` : ''}
      <p class="s3d-note">${OLD_OPT ? 'Редактор тот же. Старые миры не меняются: этот выбор хранится только в этом браузере.' : 'Мир, которому хватает нашего движка, всегда играется на нём.'}</p>
      ${fitsR1(g) ? '<p class="s3d-note">Пока отличается от старого: трава не меняет цвет по сезону (осень, снег) и нарисована иначе, фонарь и персонаж — свои.</p>' : ''}
      <div class="s3d-row">${S.ev ? '' : '<button type="button" class="s3d-side2">🪟 Рядом: старый | наш</button>'}<button type="button" class="s3d-x">Закрыть</button></div>`;
    const why = d.querySelector('.s3d-why'), ul = d.querySelector('.s3d-miss');
    why.textContent = g.error ? 'Движок не ответил: ' + g.error : fitsR1(g) ? `Движку хватает всего, что есть в мире (объектов: ${g.objects ?? 0}).` : 'Движок пока не умеет:';
    for (const n of miss.slice(0, 12)) { const li = document.createElement('li'); li.textContent = needRu(n); ul.appendChild(li); }
    d.querySelector('.s3d-opt')?.addEventListener('change', e => { setOpt(!e.target.checked); label(); });
    d.querySelector('.s3d-x').addEventListener('click', () => d.remove());
    d.querySelector('.s3d-side2')?.addEventListener('click', () => { d.remove(); side(!S.side); });
    ed.box.appendChild(d);
  }

  // ── картинка движка: одна на студию, поверх правой половины («Рядом») или всего окна («Играть») ──
  function stage(){
    const view = api?.ed?.q('.s3-view'); if (!view?.parentElement) return null;
    if (S.stage && S.stage.isConnected) return S.stage;
    const s = document.createElement('div'); s.className = 's3d-stage'; s.hidden = true;
    s.innerHTML = '<div class="s3d-host"></div><div class="s3d-tag">⚡ Наш движок D37</div><div class="s3d-wait" hidden>⏳ Загружаем наш движок…</div>';
    view.parentElement.insertBefore(s, view.nextSibling);   // рядом с окном старого движка (оба — половины), не поверх
    S.stage = s;
    return s;
  }
  // studio-eng S1: окно движка под окном редактора (тот же прямоугольник), пока идёт правка; в игре — как раньше, на всё
  const under = () => !!S.ev && !S.play && !api?.playing?.();
  function layout(){
    const s = stage(); if (!s) return;
    const u = under();
    s.hidden = !(S.side || S.play || u);
    s.classList.toggle('s3d-full', !!S.play);
    s.classList.toggle('s3d-under', u);
    api?.ed?.box.classList.toggle('s3d-sbs', S.side && !S.play && !S.ev);
    api?.ed?.box.classList.toggle('s3d-ev', u && S.ev === 'on');
    S.ui?.querySelector('.s3d-side')?.toggleAttribute('hidden', !!S.ev);
    place();
  }
  function place(){
    const s = S.stage, v = api?.ed?.q('.s3-view'); if (!s || !v) return;
    if (!s.classList.contains('s3d-under')) { s.style.left = s.style.top = s.style.width = s.style.height = ''; return; }
    s.style.left = v.offsetLeft + 'px'; s.style.top = v.offsetTop + 'px'; s.style.width = v.offsetWidth + 'px'; s.style.height = v.offsetHeight + 'px';
  }
  // 25.12 (владелец: «звук на сайте остался»): в мирах студии движок дышал за игрока («пыхтит»). Исправлено в движке; до сборки с этим
  // исправлением студия молчит, вместе со звуками скриптов. Вернуть — STUDIO_QUIET = false.
  const STUDIO_QUIET = false, hush = () => { if (STUDIO_QUIET) try { H?.state?.app?.audio_mute?.(true); } catch (e) {} };
  async function engine(){
    if (H) return H;
    if (hostP) return hostP;
    const s = stage(); if (!s) throw new Error('нет окна студии');
    S.ready = new Promise(res => { S.readyRes = res; });
    s.querySelector('.s3d-wait').hidden = false;
    hostP = (async () => {
      if (!(await freshOnce()) && S.resetting) throw new Error('перезапускаем движок…');
      const b = await build();
      const host = await import(BASE + 'engine-host.js' + (/^[0-9a-f]{6,16}$/.test(String(b.id || '')) ? '?v=' + b.id : ''));
      const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
      let gl = ''; try { gl = new URLSearchParams(location.search).get('gl') || ''; } catch (e) {}
      try { await gate(); } catch (e) {}
      S.mode = modeWanted();
      const h = await host.start({ mode: S.mode, assetBase: (typeof HUB_ASSETS === 'string' && /^https:\/\/[a-z0-9.-]+$/i.test(HUB_ASSETS) && /^\/[a-z0-9\/_-]*\/$/i.test(BASE)) ? HUB_ASSETS + BASE : '', root: s.querySelector('.s3d-host'), scene: (S.scene = landScene()), world: 'main', rawSize: +b.wasm_raw || 0, quality: touch ? 'low' : '', gl: gl === '1',
        onMessage: m => onMsg(m), onProgress: () => {} });
      H = h;
      try { h.studio.hud(false); h.input(false); } catch (e) {}
      hush();
      return h;
    })();
    try { return await hostP; } catch (e) { hostP = null; s.querySelector('.s3d-wait').textContent = '⚠ Наш движок не запустился: ' + String(e && e.message || e).slice(0, 140); throw e; }
  }
  function onMsg(m){
    if (!m) return;
    if (m.t === 'loaded' && window.__s3dTest?.noLoaded) return;   // e2e: движок «не загрузился никогда»
    if (m.t === 'loaded') { hush(); S.loaded = true; S.stuck = false; S.stage?.querySelector('.s3d-wait') && (S.stage.querySelector('.s3d-wait').hidden = true); S.readyRes?.(); S.readyRes = null; return; }
    if (m.t === 'mode' && m.data && m.data.kind === 'studio') {
      (S.evlog ||= []).push(m.data.ev); if (S.evlog.length > 24) S.evlog.shift();   // для проверок: последние события движка
      if (m.data.ev === 'patched') S.patchedSeen = true;
      if (m.data.ev === 'loaded' || m.data.ev === 'patched') { S.engHash = String(m.data.hash || ''); S.engN = +m.data.objects || 0; }   // для проверок: мир у движка
      if (m.data.ev === 'land') { landEv(m.data); return; }
      if (m.data.ev === 'gz' || m.data.ev === 'xf') { gzEv(m.data); return; }
      if (m.data.ev === 'hist') { S.histOk = true; S.hist = m.data; return; }
      if (m.data.ev === 'pick' && S.centerAsk) { S.centerAsk = false; S.center = { id: m.data.id || '', point: m.data.point || null, key: S.centerKey }; return; }
      if (m.data.ev === 'edit') { applyEdit(m.data); return; }
      if (m.data.ev === 'cam') { camEv(m.data); return; }
      studioEv(m.data);
    }
  }
  // какие системы движка просит мир (звери, машины… — слово mode из его проверки): с ними сцена и открывается. Понадобились новые —
  // студия один раз перезапускает движок (мир перед этим сохраняется); второй раз ради того же набора — нет
  const MODE_KEY = 'd37_s3_mode';
  const modeWanted = () => { const m = String(S.gate?.mode || ''); return /^[a-z][a-z0-9_]*(\+[a-z0-9_]+){1,40}$/.test(m) ? m : ''; };
  function reopen(){ S.scene = ''; S.resetting = true; try { api?.core?.save?.(true); } catch (e) {} location.reload(); }   // мир — в сохранение, страница откроет его с новой сценой
  function modeStale(){
    const want = modeWanted();
    if (S.mode === undefined || S.play || !S.gate || want === S.mode || !want) return false;
    try { if (sessionStorage.getItem(MODE_KEY) === want) return false; sessionStorage.setItem(MODE_KEY, want); } catch (e) { return false; }
    return true;
  }
  // мир и камера редактора → движок (раз в 100 мс; мир — только когда изменился)
  async function pushWorld(force){
    if (!H) return;
    const sig = sigNow();
    if (!force && sig === S.loadedSig) return;
    if (S.scene && S.scene !== landScene()) { reopen(); return; }   // другое место планеты — другая сцена движка
    if (S.resetting) return;
    S.loadedSig = sig;
    S.dirty.clear(); S.envSig = envSig();
    H.studio.load(worldText());
  }
  // ── studio-eng S1: правки — движку каждый кадр, только изменённые объекты ──
  // свет, настройки мира и ландшафт (меняются редко) — весь файл; объекты — пачкой {set, del}
  const envSig = () => { const ed = api?.ed; try { return JSON.stringify(ed?.R?.lighting || {}) + JSON.stringify(ed?.SC?.settings || {}) + (ed?.TR?.dirty ? 'T' : '') + (ed?.TR?.enabled ? 'E' : '') + (ed?.TR?.rev ?? '') + JSON.stringify(ed?.TR?.water || {}); } catch (e) { return ''; } };
  const b64 = s => { const u = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < u.length; i += 0x8000) o += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(o); };
  // «Лагает, когда двигаешь» (31.12): палец и колесо ведут камеру в движке, движок отвечает позой — и страница слала ему эту же позу
  // назад, уже позади следующего движения пальца: картинка каждый раз откатывалась на шаг. Что пришло от движка, ему не возвращается.
  const CAM_WORD = /^game studio camin (?!set|mark)/;
  const admin = c => { if (CAM_WORD.test(c)) S.camLed = true; try { return String(H?.state?.app && !H.state.dead ? H.state.app.admin(c) : 'отказ: нет движка'); } catch (e) { return 'отказ: ' + e; } };
  function markSet(o){ if (!o?.id) return; S.dirty.set(o.id, 'set'); for (const d of api?.ed?.SC?.descendants?.(o) || []) S.dirty.set(d.id, 'set'); }
  function pushDelta(){
    const ed = api?.ed; if (!H || !ed?.SC) return;
    const env = envSig();
    if (env !== S.envSig || !S.objsOk || S.dirty.size > 400) {
      // весь мир (с ландшафтом) — не чаще 10 раз в секунду: кисть ландшафта меняет его каждый кадр
      const t = performance.now();
      if ((env !== S.envSig || S.dirty.size) && t - (S.fullT || 0) >= 100) { S.fullT = t; S.loadedSig = ''; pushWorld(true); }
      return;
    }
    if (!S.dirty.size) return;
    const set = [], del = [];
    for (const [id, k] of S.dirty) { const o = k === 'set' && ed.SC.get(id); if (o) set.push(o); else del.push(id); }
    S.dirty.clear();
    const r = admin('game studio objs ' + b64(JSON.stringify({ set: ed.SC.serialize(set), del })));
    if (/^отказ/.test(r)) { S.objsOk = false; S.loadedSig = ''; pushWorld(true); }   // старая сборка движка: весь мир, как раньше
    else S.loadedSig = sigNow();
  }
  function pushCam(){
    const ed = api?.ed; if (!H || !ed?.R?.camera || S.play) return;
    const c = ed.R.camera, T = ed.R.T, p = c.position, dir = new T.Vector3(); c.getWorldDirection(dir);
    const at = [p.x + dir.x * 20, p.y + dir.y * 20, p.z + dir.z * 20];
    // studio-eng S1: с углом обзора камеры редактора (7-е число) — стрелки и рамка ложатся ровно на картинку движка
    const n = v => (Number.isFinite(+v) ? Math.max(-4999, Math.min(4999, +v)) : 0).toFixed(3);
    const nums = [p.x, p.y, p.z, ...at].map(n).join(' '), sig = nums + ' ' + (S.ev ? c.fov.toFixed(3) : '');
    if (sig === S.camSig) return;
    const own = S.camLed && S.camSig && S.camGot && S.camFov === c.fov && !E.s3x?.ortho?.on && ['x', 'y', 'z', 'yaw', 'pitch'].every(k => ed.cam[k] === S.camGot[k]);
    S.camSig = sig;
    if (own) return;
    S.camLed = false; S.camFov = c.fov;
    // вид-чертёж: как далеко то, что он показывает (склон ближе этого движок обходит сверху); старая сборка слова не знает и молчит
    const far = (+E.s3x?.ortho?.dist || 0).toFixed(3);
    if (S.ev && S.camFar !== far) { S.camFar = far; admin('game studio camfar ' + far); }
    if (S.ev && S.cam7 && !/^отказ/.test(admin('game studio cam ' + nums + ' ' + c.fov.toFixed(3)))) return;
    S.cam7 = false;
    H.studio.cam([p.x, p.y, p.z], at);
  }
  function tickSide(){ if (!H || S.play || S.ev === 'on') return; pushWorld(false); pushCam(); }
  // studio-eng S1: только стрелки, рамка и кольцо кисти (слой 31) на прозрачном холсте — остальное нарисовал движок
  function overlay(){
    const ed = api?.ed, R = ed?.R; if (!R) return;
    const r = R.r, cam = R.camera, sc = R.scene;
    const mask = cam.layers.mask, bg = sc.background, au = r.shadowMap.autoUpdate, ac = r.autoClear;
    const cc = S.cc ||= new R.T.Color(); r.getClearColor(cc); const ca = r.getClearAlpha();
    // S2: стрелки и рамку рисует движок — их копии three.js не рисуются
    const gr = ed.G?.root, bh = ed.boxHelper, gv = gr?.visible, bv = bh?.visible;
    if (S.egz) { if (gr) gr.visible = false; if (bh) bh.visible = false; }
    cam.layers.set(OVERLAY_LAYER); sc.background = null; r.shadowMap.autoUpdate = false;
    try { r.info.reset(); r.setRenderTarget(null); r.setClearColor(0x000000, 0); r.clear(true, true, true); r.autoClear = false; r.render(sc, cam); }
    finally { cam.layers.mask = mask; sc.background = bg; r.shadowMap.autoUpdate = au; r.autoClear = ac; r.setClearColor(cc, ca); if (gr) gr.visible = gv; if (bh) bh.visible = bv; }
  }
  // включить картинку движка: движок, мир, камера — потом холст three.js становится прозрачным (до того рисует сам)
  async function startView(){
    if (S.ev || !api?.ed?.R?.r?.getContextAttributes?.()?.alpha) return;
    S.ev = 'wait'; layout();
    try {
      await engine(); await S.ready;
      if (!S.ev || !api) return;
      S.loadedSig = ''; S.camSig = ''; S.camFar = '0.000';
      await pushWorld(true);
      // что умеет эта сборка движка: новая на пустую правку отвечает «patched»; старая молча не понимает новых команд
      // (admin отвечает «ок» на любую) — тогда камера шестью числами, весь мир целиком и стрелки three.js, как раньше
      S.patchedSeen = false;
      admin('game studio objs ' + b64('{"set":[],"del":[]}'));
      for (let k = 0; k < 40 && !S.patchedSeen; k++) await new Promise(res => setTimeout(res, 50));
      S.objsOk = S.cam7 = S.patchedSeen;
      // S4: сборка ведёт историю правок? (новая отвечает строкой «hist»; заодно история начинается с этого мира)
      // S3: сборка ведёт камеру редактора? (новая отвечает позой — событием cam)
      S.camOk = false;
      if (ENGINE_CAM && S.patchedSeen) { camSet(); for (let k = 0; k < 20 && !S.camOk; k++) await new Promise(res => setTimeout(res, 50)); }
      // пальцы: сборка умеет orbit? (admin отвечает «ок» на всё — ждём позу с why:'orbit' на поворот на 0)
      S.camTouch = false;
      if (S.camOk) { admin('game studio camin orbit 0 0 0 0 0'); for (let k = 0; k < 20 && !S.camTouch; k++) await new Promise(res => setTimeout(res, 50)); }
      S.histOk = false;
      if (ENGINE_HIST && S.patchedSeen) { admin('game studio hist clear'); for (let k = 0; k < 20 && !S.histOk; k++) await new Promise(res => setTimeout(res, 50)); }
      pushCam();
      // два кадра движка — мир уже нарисован, тогда прячем картинку three.js
      await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
      while (api?.ed?.playing) await new Promise(res => setTimeout(res, 300));   // старая игра (запасной путь ▶) — картинка движка после её «■»
      if (!S.ev || !api?.ed) return;
      S.ev = 'on'; api.ed.overlay = overlay; layout(); missLine();
      // S2: сборка движка умеет стрелки? (старая отвечает «отказ» — стрелки остаются three.js)
      S.egz = ENGINE_GIZMO && S.patchedSeen; S.gzSig = '';
    } catch (e) { S.ev = null; if (api?.ed) api.ed.overlay = null; layout(); }
  }
  // ── studio-eng S3: камера редактора в движке ──
  // (в видах «сверху / спереди / сбоку» колесо, F и закладки — у самого вида, studio3d-tools)
  const engCam = () => ENGINE_CAM && !E.s3x?.ortho?.on && !!S.camOk && S.ev === 'on' && !S.play && !!H;
  // поза камеры страницы -> движок (с неё считает каждое действие камеры)
  function camSet(){ const c = api?.ed?.cam; if (!c || !H) return; const n = v => (+v).toFixed(4); admin(`game studio camin set ${n(c.x)} ${n(c.y)} ${n(c.z)} ${n(c.yaw)} ${n(c.pitch)}`); }
  // выбранное: у движка свой выбор, если стрелки его (S2); иначе — рамка страницы числами
  function selArgs(){
    if (S.egz) return '';
    const ed = api.ed, b = ed.SC.box(ed.sel); if (!b || b.isEmpty()) return '';
    const c = b.getCenter(new ed.R.T.Vector3()), r = b.getSize(new ed.R.T.Vector3()).length() / 2;
    return ` ${c.x.toFixed(3)} ${c.y.toFixed(3)} ${c.z.toFixed(3)} ${Math.max(0.5, r).toFixed(3)}`;
  }
  function camEv(d){
    S.camOk = true;
    if (d.why === 'orbit') S.camTouch = true;
    if (d.why === 'pan' && Array.isArray(d.pivot) && S.panP) for (let i = 0; i < 3; i++) S.panP[i] = +d.pivot[i];   // точка вращения едет с пальцами
    if (d.why === 'set' || d.why === 'mark') return;
    const c = api?.ed?.cam; if (!c || S.play) return;
    for (const k of ['x', 'y', 'z', 'yaw', 'pitch']) if (Number.isFinite(+d[k])) c[k] = +d[k];
    S.camGot = { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch };
  }
  // ── studio-eng S4: история и кисти — в движке ──
  const engHist = () => ENGINE_HIST && !!S.histOk && S.ev === 'on' && !S.play && !!H;
  // правки страницы, накопленные до этого шага, уходят отдельным шагом (иначе склеятся с новым)
  const flushNow = () => { try { pushDelta(); } catch (e) {} };
  const BRUSH_ARG = (tool, opt) => tool === 'flatten' ? (+opt?.target || 0).toFixed(3) : tool === 'paint' ? String(opt?.ch | 0) : '-';
  // ответ движка на отмену / повтор / кисть: объекты, ключи файла и куски ландшафта — в редактор страницы, без эха обратно
  async function applyEdit(d){
    const ed = api?.ed; if (!ed?.SC) return;
    const SC = ed.SC, sel = ed.sel?.id || null;
    try {
      if ((d.set && d.set.length) || (d.del && d.del.length) || (d.keys && Object.keys(d.keys).some(k => k !== 'terrain'))) {
        const cur = SC.toJSON(), gone = new Set(d.del || []);
        let objs = (cur.objects || []).filter(o => !gone.has(o.id));
        for (const o of d.set || []) { const i = objs.findIndex(x => x.id === o.id); if (i >= 0) objs[i] = o; else objs.push(o); }
        const keys = { ...(d.keys || {}) }; delete keys.terrain;
        SC.fromJSON({ ...cur, ...keys, objects: objs });
        S.dirty.clear(); S.envSig = envSig(); S.loadedSig = sigNow();   // до первого await: кадр не успеет отправить эхо
      }
      if (d.keys && d.keys.terrain && ed.TR) await ed.TR.fromJSON(d.keys.terrain);
      if (d.tiles && d.tiles.length && ed.TR?.setTiles) ed.TR.setTiles(d.tiles);
      if (d.why !== 'brush') { api.select?.(sel ? SC.get(sel) : null); api.core?.renderTree?.(); api.core?.renderProps?.(); api.core?.updateGizmo?.(); }
      api.markDirty?.();
    } catch (e) { console.error('studio-eng: правка движка', e); }
    finally {
      // всё, что сделала эта правка, у движка уже есть: не слать обратно (иначе новый шаг и пропал бы «вернуть»)
      S.dirty.clear(); S.envSig = envSig(); S.loadedSig = sigNow();
    }
  }
  const histExt = {
    hist(label){ if (!engHist()) return false; flushNow(); if (label === 'drag') { admin('game studio txn begin передвинуть'); S.dragTxn = true; } return true; },
    dragEnd(){ if (!S.dragTxn) return; S.dragTxn = false; flushNow(); admin('game studio txn end'); },
    undo(redo){ if (!engHist()) return false; flushNow(); if (S.dragTxn) { S.dragTxn = false; admin('game studio txn end'); } admin('game studio ' + (redo ? 'redo' : 'undo')); return true; },
    brush(tool, x, z, r, s, dt, opt){
      if (!ENGINE_BRUSH || !engHist()) return false;
      const n = v => (+v).toFixed(3), arg = BRUSH_ARG(tool, opt);
      if (!S.brushing) { flushNow(); S.brushing = !/^отказ/.test(admin(`game studio brush down ${tool} ${arg} ${n(x)} ${n(z)} ${n(r)} ${n(s)} ${n(dt)}`)); return S.brushing; }
      admin(`game studio brush move ${n(x)} ${n(z)} ${n(r)} ${n(s)} ${n(dt)}`);
      return true;
    },
    brushUp(){ if (!S.brushing) return; S.brushing = false; admin('game studio brush up'); },
    opened(){ if (engHist()) admin('game studio hist clear'); },
  };
  // ── studio-eng S2: стрелки и выбор — в движке ──
  // что держат стрелки (G.target / G.mode / шаги) и рамки выделенного — движку, когда изменилось
  function pushGizmo(){
    const ed = api?.ed; if (!S.egz || !ed?.G) return;
    const G = ed.G, t = G.target, SC = ed.SC, boxes = [];
    const top = (api.core.selTop?.() || []).filter(o => o.cls !== 'Script');
    for (const o of top.slice(0, 64)) {
      if (top.length === 1 && (o.cls === 'Part' || o.cls === 'Spawn') && o.size && o.pos) { boxes.push([...o.pos, ...o.size, ...(o.rot || [0, 0, 0])]); continue; }
      const b = SC.box(o); if (b.isEmpty()) continue;
      const c = b.getCenter(new ed.R.T.Vector3()), s = b.getSize(new ed.R.T.Vector3());
      boxes.push([c.x, c.y, c.z, s.x, s.y, s.z, 0, 0, 0]);
    }
    const free = !!S.ctrl;   // Ctrl держим — тянем без шага сетки и угла (DESIGN b.3)
    const msg = { mode: G.mode && t ? G.mode : null, t: t ? { pos: t.pos, rot: t.rot || [0, 0, 0], size: t.size || null, center: t.center, model: !!t.model } : null, snap: free ? 0 : +G.snap || 0, rsnap: free ? 0 : +G.rsnap || 0, k: G.k || 1, sel: top.map(o => o.id), boxes: boxes.map(b => b.map(v => +(+v).toFixed(4))) };
    const sig = JSON.stringify(msg);
    if (sig === S.gzSig) return;
    S.gzSig = sig;
    if (/^отказ/.test(admin('game studio gz ' + b64(sig)))) S.egz = false;
  }
  // точка экрана → движку: −1..1 по окну редактора (y вверх) и его ширина / высота
  function ndc(e){ const v = api.ed.R.r.domElement.getBoundingClientRect(); return [((e.clientX - v.left) / v.width * 2 - 1).toFixed(5), (-((e.clientY - v.top) / v.height) * 2 + 1).toFixed(5), (v.width / Math.max(1, v.height)).toFixed(5)]; }
  function ptrDown(e){
    const ed = api?.ed;
    if (!S.egz || S.ev !== 'on' || S.play || !ed || ed.playing || e.button !== 0 || S.ptr) return false;
    if (ed.panel === 'terrain' && ed.TR?.enabled) return false;   // кисть ландшафта — как была
    pushGizmo();
    const [x, y, a] = ndc(e);
    S.ptr = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, alt: e.altKey, add: e.ctrlKey || e.shiftKey || e.metaKey, state: 'wait', moved: false, up: false, st: {} };
    try { e.target.setPointerCapture?.(e.pointerId); } catch (er) {}
    admin(`game studio ptr down ${x} ${y} ${a}${e.altKey ? ' alt' : ''}`);
    return true;
  }
  function ptrMove(e){
    const P = S.ptr;
    if (!P) { if (S.egz && S.ev === 'on' && !S.play && api?.ed && !api.ed.playing) S.hov = ndc(e); return false; }
    if (e.pointerId !== P.id) return false;
    P.x = e.clientX; P.y = e.clientY;
    if (Math.hypot(P.x - P.sx, P.y - P.sy) > 5) P.moved = true;
    if (P.state === 'gizmo') { const [x, y, a] = ndc(e); admin(`game studio ptr drag ${x} ${y} ${a}`); }
    else if (P.state === 'dragPart' && P.moved) api.core.dragPart(api.core.rayAt(P.x, P.y), P.st);
    return true;
  }
  function ptrUp(e){
    const P = S.ptr; if (!P || e.pointerId !== P.id) return false;
    P.up = true;
    if (P.state === 'wait') return true;   // ответ движка ещё в пути: закончим, когда придёт
    if (P.state === 'gizmo') { const [x, y, a] = ndc(e); admin(`game studio ptr up ${x} ${y} ${a}`); return true; }
    finish(P);
    return true;
  }
  // клик или перетаскивание детали закончены (как pointerup в studio3d.js)
  function finish(P){
    S.ptr = null;
    if (P.state === 'dragPart') { if (P.moved) api.core.dragEnd(P.st); else api.select(P.hit?.obj || null); return; }
    if (P.state === 'click' && !P.moved) { if (P.hit || !P.add) api.select(P.hit ? P.hit.obj : null, P.add); api.core.renderTree(); }
  }
  // ответы движка: ручка взята / под мышью ничего из ручек (тогда — что под ней), шаг перетаскивания, отпустили
  function gzEv(d){
    const P = S.ptr, ed = api?.ed; if (!ed) return;
    if (d.ev === 'xf') { if (P?.state === 'gizmo') api.core.applyXf({ pos: d.pos, rot: d.rot, size: d.size }); return; }
    if (d.ev === 'gz') S.lastGz = { down: d.down, pick: d.pick ?? null, alt: !!P?.alt };   // для проверок
    if (d.ev !== 'gz' || !P) return;
    if (d.down === true) {
      P.state = 'gizmo'; api.pushHist('drag');
      if (P.up) { const [x, y, a] = ndc({ clientX: P.x, clientY: P.y }); admin(`game studio ptr up ${x} ${y} ${a}`); }
      return;
    }
    if (d.down === false && P.state === 'wait') {
      const o = d.pick ? ed.SC.get(d.pick) : null;
      P.hit = o ? { obj: o, point: new ed.R.T.Vector3(...(d.point || o.pos || [0, 0, 0])) } : null;
      P.state = P.hit && P.hit.obj === ed.sel && ed.selSet.size <= 1 && !P.add && ed.tool === 'move' && ed.sel.cls !== 'Model' ? 'dragPart' : 'click';
      if (P.up) finish(P);
      return;
    }
    if (d.up === true && P.state === 'gizmo') { S.ptr = null; api.core.gizmoDone(!!d.changed); }
  }
  // чего движок пока не рисует в этом мире — одна строка внизу окна (серые коробки на месте таких объектов)
  function missLine(){
    const v = api?.ed?.q('.s3-view'); if (!v) return;
    let el = v.querySelector('.s3d-miss1');
    const g = S.gate, hosted = HOST_SIDE && Array.isArray(g?.hosted) ? g.hosted : [];
    const miss = S.ev === 'on' && g && Array.isArray(g.missing) ? g.missing.filter(n => !hosted.includes(n)) : [];
    if (!miss.length) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.className = 's3d-miss1'; v.appendChild(el); }
    el.textContent = '⚡ Наш движок пока не умеет: ' + miss.slice(0, 4).map(needRu).join(', ') + (miss.length > 4 ? ' и ещё ' + (miss.length - 4) : '');
  }
  async function side(want){
    S.side = !!want;
    api?.ed?.q('.s3d-side')?.classList.toggle('on', S.side);
    layout();
    if (!S.side) return;
    try { await engine(); await S.ready; S.loadedSig = ''; S.camSig = ''; tickSide(); }
    catch (e) { /* сказано в окне */ }
  }

  // ═══ ▶ Играть на нашем движке ═══
  function hudHtml(){ return '<div class="s3-hud s3d-hud"><div class="s3-tags"></div><div class="s3-stats" hidden></div><div class="s3-health"><i></i></div><div class="s3-labels"></div></div><div class="s3d-toast" hidden></div><button type="button" class="s3d-use" hidden></button>'; }
  function toast(t, ms = 2600){
    const e = S.stage?.querySelector('.s3d-toast'); if (!e) return;
    e.textContent = String(t).slice(0, 140); e.hidden = false;
    clearTimeout(S.toastT); S.toastT = setTimeout(() => { e.hidden = true; }, ms);
  }
  function drawHud(pl){
    const h = S.stage?.querySelector('.s3d-hud'); if (!h) return;
    const i = h.querySelector('.s3-health i'); if (i) { i.style.width = Math.max(0, pl.health / pl.max * 100) + '%'; i.parentElement.classList.toggle('low', pl.health < pl.max * .35); }
    const st = h.querySelector('.s3-stats'), e = Object.entries(pl.stats);
    st.hidden = !e.length; st.innerHTML = `<b>${esc(pl.nick)}</b>` + e.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
    h.querySelector('.s3-labels').innerHTML = Object.values(pl.labels).map(t => `<div>${esc(t)}</div>`).join('');
  }
  // этой сборке движка слово мира не по силам (её отчёт: missing без того, что играет вместе со страницей)
  const lacks = need => { const g = S.gate; return !!g && Array.isArray(g.missing) && g.missing.includes(need) && !(Array.isArray(g.hosted) && g.hosted.includes(need)); };
  // команда скрипта: то, что про картинку сайта (надписи, звук, очки), — здесь; мир — движку (он проверит сам)
  function cmd(pl, d){
    if (!d || typeof d !== 'object') return;
    if (++pl.cmds > 4000) {   // не больше 4000 команд за кадр (как на старом движке); автору — один раз, что лишнее отброшено
      if (!pl.cutSaid) { pl.cutSaid = true; api?.print('⚠️ Скрипты прислали больше 4000 команд за один кадр — лишние отброшены. Делай меньше за раз: await task.wait() в циклах', 'warn'); }
      return;
    }
    if (d.t === 'gui') {
      const c = String(d.cmd || ''), k = String(d.key ?? '').slice(0, 30), t = String(d.text || '').slice(0, 140);
      if (c === 'message') toast(t); else if (c === 'text') pl.labels[k] = t; else if (c === 'clear') delete pl.labels[k];
      else if (c === 'labels' && d.labels && typeof d.labels === 'object') { pl.labels = {}; for (const [kk, tt] of Object.entries(d.labels).slice(0, 20)) pl.labels[String(kk).slice(0, 30)] = String(tt).slice(0, 140); }
      pl.dirty = true; return;
    }
    if (d.t === 'sound') { try { if (E.synth?.NAMES?.includes(d.name)) pl.AU?.play(d.name, {}); } catch (e) {} return; }
    if (d.t === 'player') {
      if (d.cmd === 'stat' && d.v && typeof d.v.k === 'string') { pl.stats[d.v.k.slice(0, 20)] = typeof d.v.v === 'number' ? Math.round(d.v.v * 100) / 100 : String(d.v.v).slice(0, 20); pl.dirty = true; return; }
      if (d.cmd === 'message' && d.v) { toast(String(d.v.text || '')); return; }
      if (d.pid && d.pid !== 'me') return;
      pl.batch.push(d); return;
    }
    if (HOST_SIDE && d.t === 'want' && d.ev !== 'clicked' && d.ev !== 'prompt') return;   // heartbeat, touched — их ведёт SH
    if (HOST_SIDE && d.t === 'want' && d.ev === 'clicked' && typeof d.id === 'string') { if (d.on) pl.clicks.add(d.id); else pl.clicks.delete(d.id); }
    // камера, погода, прочность и огонь — движку: он их ведёт сам (script_cmd в studio/mod.rs), режим игры их не знает
    if (d.t === 'camera' || (d.t === 'mode' && (d.cmd === 'weather' || d.cmd === 'support' || d.cmd === 'fire'))) {
      const need = 'script.' + (d.t === 'camera' ? 'camera' : d.cmd);
      if (!lacks(need)) {
        pl.batch.push(d);
        if (d.t === 'camera' && E.views?.IDS.includes(d.mode) && (!d.pid || d.pid === 'me')) { pl.view = d.mode; pl.SH?.event('game', { s: { cam: d.mode } }); }
        return;
      }
      if (!S.warned.has(need)) { S.warned.add(need); api?.print(`⚠️ На нашем движке пока нет: ${needRu(need)} — остальное работает`, 'warn'); }
      return;
    }
    if (HOST_SIDE && d.t === 'mode') { try { pl.mod?.cmd(d); } catch (e) { console.error('режим игры, команда', e); } return; }
    if (!HOST_SIDE && (d.t === 'prompt' || d.t === 'want' || d.t === 'mode')) {
      const k = d.t === 'want' ? 'клики по деталям' : d.t === 'prompt' ? 'подсказки [E]' : 'Game.* (режимы игры)';
      if (!S.warned.has(k)) { S.warned.add(k); api?.print(`⚠️ На нашем движке пока нет: ${k} — остальное работает`, 'warn'); }
      return;
    }
    pl.batch.push(d);
  }
  function studioEv(d){
    const pl = S.play; if (!pl) return;
    const SH = pl.SH;
    if (d.ev === 'state') {
      if (Array.isArray(d.p)) pl.me = d.p; pl.health = +d.hp || 0; pl.max = +d.max || 100; pl.dirty = true;
      if (Number.isFinite(+d.yaw)) pl.yaw = +d.yaw;
      if (Array.isArray(d.npcs)) pl.npcs = d.npcs.filter(n => Array.isArray(n) && typeof n[0] === 'string' && n.slice(1, 4).every(Number.isFinite));
      return;
    }
    if (d.ev === 'weather') {   // какая погода в движке — скриптам (Weather.State, Temp, Changed), как делал studio3d-weather.js
      const s = d.s && typeof d.s === 'object' ? d.s : null; if (!s) return;
      const changed = !!pl.sky && s.state !== pl.sky; pl.sky = s.state;
      SH?.event('weather', { s, changed }); return;
    }
    if (d.ev === 'fire' || d.ev === 'support') { const { ev, kind, t, ...rest } = d; SH?.event(ev, rest); return; }   // что загорелось, погасло, сгорело, обрушилось — скриптам
    if (d.ev === 'near') { nearHint(pl, d); return; }
    if (d.ev === 'use') {
      const id = String(d.id || '');
      if (d.prompt) SH.event('prompt', { id, player: 'me' });
      if (d.click) SH.event('clicked', { id, player: 'me' });
      return;
    }
    if (d.ev === 'touch') {
      // режим игры может забрать касание (чекпоинт гонки, монетка «Сбора монет», финиш) — как на старом движке
      if (pl.mod) for (const id of d.on || []) { const o = pl.SCF?.get(id); if (o) { try { pl.mod.touch('me', o); } catch (e) { console.error('режим игры, касание', e); } } }
      for (const id of d.on || []) if (SH.want.touched.has(id)) SH.event('touched', { id, player: 'me' });
      for (const id of d.off || []) if (SH.want.touchEnded.has(id)) SH.event('touchEnded', { id, player: 'me' });
      return;
    }
    if (d.ev === 'tween') { SH.sync(d.id, d.props || {}); SH.event('tweenDone', { tid: d.tid }); return; }
    if (d.ev === 'coin') { pl.stats['Монеты'] = Math.round(((+pl.stats['Монеты'] || 0) + 1) * 100) / 100; pl.dirty = true; return; }
    if (d.ev === 'finish' && !pl.finished) { pl.finished = true; pl.stats['Время'] = String(d.sec); pl.dirty = true; toast(`🏁 Финиш! Время: ${String(d.sec).slice(0, 12)} с`, 4000); return; }
    if (d.ev === 'died') {
      pl.dead = 1;
      let r = null, at = null;
      if (pl.mod) { try { pl.mod.died('me'); r = pl.mod.respawnDelay(); at = pl.mod.spawnAt(); } catch (e) { console.error('режим игры, смерть', e); } }
      if (r && H) {   // правило режима: через сколько вернёшься (выбыл — до конца раунда) и куда (чекпоинт гонки, своя команда)
        const h = [{ t: 'deadfor', s: Number.isFinite(r.v) ? r.v : 1e6 }];
        if (Array.isArray(at) && at.length >= 3 && at.slice(0, 3).every(Number.isFinite)) h.push({ t: 'setspawn', at: at.slice(0, 3) });
        H.studio.host?.(h);
      }
      toast(r?.text || '💀 Ты погиб — сейчас вернёшься'); SH.event('died', { player: 'me' }); return;
    }
    if (d.ev === 'respawned') { pl.dead = 0; SH.event('respawned', { player: 'me' }); return; }
    if (d.ev === 'cut' && !pl.cutSaid) { pl.cutSaid = true; api?.print(`⚠️ Движок не успел за скриптами: ${+d.n || 0} команд отброшено. Делай меньше за раз: await task.wait() в циклах`, 'warn'); return; }
  }
  function frame(t){
    const pl = S.play; if (!pl) return;
    const dt = Math.min(.1, Math.max(0, (t - (pl.last || t)) / 1000)); pl.last = t;
    if (pl.mod) {
      try { pl.mod.step(dt, true); pl.mod.frame(); } catch (e) { console.error('режим игры, шаг', e); }
      pl.atk = false;
      // какие касания режим считает сам (движок их тогда только сообщает)
      const m = E.s3play?._test?.state?.().M?.cfg?.mode || '', take = m === 'coins' ? 'coin' : m === 'obby' || m === 'race' ? 'finish' : '';
      if (take !== pl.take) { pl.take = take; pl.hbatch.push({ t: 'take', list: take ? [take] : [] }); }
      if (pl.respawn) { pl.respawn = false; const at = Array.isArray(pl.sp) ? pl.sp : pl.me; pl.hbatch.push({ t: 'spawn', at: at.slice(0, 3), yaw: Number.isFinite(pl.face) ? pl.face : 0 }); }
    }
    if (pl.hbatch.length && H) { H.studio.host?.(pl.hbatch); pl.hbatch = []; }
    if (pl.batch.length && H) { H.studio.cmd(pl.batch); pl.batch = []; }
    pl.cmds = 0;
    if (pl.has) pl.SH.tick(dt, [{ id: 'me', pos: pl.me.slice() }]);
    if (pl.dirty) { pl.dirty = false; drawHud(pl); }
    pl.raf = requestAnimationFrame(frame);
  }
  // ═══ lane S: режим игры на нашем движке — тот же модуль studio3d-play.js, ему даём «игру» поверх движка ═══
  // Модуль думает, что он хозяин мира (считает раунды, очки, чекпоинты, монетки); вместо персонажа и сцены старого движка —
  // эта прослойка: читать — документ редактора (SC), менять мир — команды движку (host), свой игрок — из событий движка.
  function sceneFacade(pl){
    const SC = api.ed.SC, gone = new Set(), extra = new Map();
    return {
      get settings(){ return SC.settings; }, set settings(v){ SC.settings = v; },
      all: () => SC.all().filter(o => !gone.has(o.id)).concat([...extra.values()]),
      get: id => gone.has(id) ? null : extra.get(id) || SC.get(id) || null,
      children: o => SC.children(o).filter(c => !gone.has(c.id)),
      descendants: o => SC.descendants ? SC.descendants(o) : [],
      serialize: list => SC.serialize(list),
      box: o => SC.get(o.id) ? SC.box(o) : (() => { const p = o.pos || [0, 0, 0]; return { min: { x: p[0] - .5, y: p[1], z: p[2] - .5 }, max: { x: p[0] + .5, y: p[1] + 2, z: p[2] + .5 } }; })(),
      // убрать (монетка собрана) / вернуть как была — в мире движка; документ редактора не трогаем
      remove(o){ if (!o) return; if (extra.has(o.id)) extra.delete(o.id); else gone.add(o.id); pl.hbatch.push({ t: 'destroy', id: o.id }); },
      add(cls, p = {}, parent = null, id = null){
        const pid = typeof parent === 'string' ? parent : parent?.id || null;
        const nid = String(id || p.id || ('h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6))).slice(0, 24);
        const obj = { ...JSON.parse(JSON.stringify(p)), id: nid, cls: String(cls), parent: pid };
        delete obj.code; delete obj.src;
        if (gone.has(nid)) gone.delete(nid); else extra.set(nid, obj);
        pl.hbatch.push({ t: 'add', obj });
        return SC.get(nid) || obj;
      },
    };
  }
  function playFacade(pl){
    const ed = api.ed, SCF = pl.SCF = sceneFacade(pl), touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const ch = { get x(){ return pl.me[0]; }, get y(){ return pl.me[1]; }, get z(){ return pl.me[2]; }, vz: 0 };
    // свой персонаж: где стоит — из движка; «замри», толчок, поворот — командами движку
    const body = { ch, first: false,
      get yaw(){ return pl.yaw; }, set yaw(v){ if (Number.isFinite(v)) pl.face = v; },
      get enabled(){ return !pl.frozen; }, set enabled(v){ const f = !v; if (f !== pl.frozen) { pl.frozen = f; pl.hbatch.push({ t: 'freeze', on: f }); } },
      push(vx, vy, vz){ pl.hbatch.push({ t: 'hurt', dmg: 0, kx: (+vx || 0) / 9, kz: (+vz || 0) / 9 }); },
      place(x, y, z, yaw){ pl.sp = [x, y, z]; if (Number.isFinite(yaw)) pl.face = yaw; pl.respawn = true; } };
    const rig = { yaw: 0, dist: 6, minD: 2, maxD: 20, lift: 1.5, mode: 'third', autoFirst: false, onMode: null, fp: 0, kick(){}, shake(){}, update(){}, right: () => ({ x: 1, z: 0 }) };
    const P = { P: body, rig, role: 'solo', phoneOn: false,
      get hud(){ return S.stage?.querySelector('.s3d-hud'); },
      get sp(){ return pl.sp; }, set sp(v){ pl.sp = Array.isArray(v) ? v.slice() : null; },
      get dead(){ return pl.dead; }, set dead(v){ pl.dead = v ? 1 : 0; },
      H: { crosshair(){}, buttons(){}, toast: (t) => toast(t) },
      I: { touch, unlock(){}, wantLock: false },
      C: { move: { x: 0, z: 0 }, down: k => k === 'attack' && pl.atk } };
    const cam = { aspect: 16 / 9, fov: 50, position: { clone(){ return this; }, copy(){ return this; }, set(){}, lerp(){ return this; } }, quaternion: { clone(){ return this; }, copy(){ return this; }, slerp(){ return this; }, setFromEuler(){} }, lookAt(){}, updateProjectionMatrix(){} };
    const npcList = { values: () => pl.npcs.map(n => ({ o: { id: n[0] }, P: { ch: { x: n[1], y: n[2], z: n[3] }, push: (kx, ky, kz) => pl.hbatch.push({ t: 'npcpush', id: n[0], kx: (+kx || 0) / 7, kz: (+kz || 0) / 7 }) } })) };
    const edF = { get box(){ return ed.box; }, player: false, FX: null, NPC: { list: npcList }, ph: { supportAt: () => ({ y: 0 }) },
      q: sel => sel === '.s3-view' ? S.stage : (S.stage?.querySelector(sel) || ed.q(sel)) };
    const spawnPoint = () => { const sp = SCF.all().find(o => o.cls === 'Spawn'); return sp ? [sp.pos[0], sp.pos[1] + (sp.size?.[1] || .4) / 2 + .05, sp.pos[2]] : [0, .05, 0]; };
    return {
      get ed(){ return edF; }, get pl(){ return S.play === pl ? P : null; }, get SC(){ return SCF; }, get R(){ return { camera: cam, T: ed.R?.T }; }, mp: null,
      role: () => 'solo', live: () => true, myId: () => 'me',
      players: () => [{ id: 'me', name: pl.nick, me: true, host: true, pos: pl.me.slice(), dead: !!pl.dead }],
      toast: (t) => toast(t), msg: (t, ok) => api.msg(t, ok), print: (t, k) => api.print(t, k),
      respawn(){ pl.respawn = true; }, die(){ pl.hbatch.push({ t: 'hurt', dmg: 200 }); }, hurt: dmg => { pl.hbatch.push({ t: 'hurt', dmg: Math.max(0, Math.min(200, +dmg || 0)) }); }, finishFx(){},
      teleport(pid, p, yaw){ if ((pid === 'me') && Array.isArray(p) && p.slice(0, 3).every(Number.isFinite)) { pl.sp = p.slice(0, 3); if (Number.isFinite(yaw)) pl.face = yaw; pl.respawn = true; } },
      setStat(pid, k, v){ pl.stats[String(k).slice(0, 20)] = v; pl.dirty = true; }, addStat(pid, k, d){ pl.stats[String(k).slice(0, 20)] = (+pl.stats[k] || 0) + (+d || 0); pl.dirty = true; }, stats: () => pl.stats,
      peerCmd(){}, playerCmd(){}, sendAll(){}, sendTo(){}, sendHost(){},
      // ракурс ведёт движок: страница знает только, что скрипт ему велел (Camera.Mode читается сразу новым)
      scriptEvent: (ev, data) => { try { if (ev === 'game' && data?.s && pl.view) data.s.cam = pl.view; pl.SH?.event(ev, data); } catch (e) {} },
      sync(){}, drawStats(){ pl.dirty = true; }, sound: name => { try { if (E.synth?.NAMES?.includes(name)) pl.AU?.play(name, {}); } catch (e) {} },
      spawnPoint,
    };
  }
  function startMode(pl){
    const mod = (E.studioPlay || []).find(x => x.id === 'play'); if (!mod) return;
    try { const A = playFacade(pl); mod.start(A); mod.world(false); pl.mod = mod; }
    catch (e) { console.error('режим игры на нашем движке', e); pl.mod = null; }
  }
  // подсказка «[E] …» у детали с Prompt / кликом; держать — если скрипт так велел (движок шлёт near, страница считает время)
  function nearHint(pl, d){
    const b = S.stage?.querySelector('.s3d-use'); if (!b) return;
    clearTimeout(pl.holdT); pl.holding = false;
    pl.near = d.id ? { id: String(d.id), text: String(d.text || 'Нажать').slice(0, 40), hold: Math.max(0, Math.min(10, +d.hold || 0)) } : null;
    b.hidden = !pl.near;
    if (pl.near) b.textContent = (matchMedia?.('(pointer: coarse)').matches ? '✋ ' : '[E] ') + pl.near.text + (pl.near.hold > 0 ? ` — держи ${pl.near.hold} с` : '');
  }
  function useDown(pl, byKey){
    const n = pl.near; if (!n || pl.holding) return;
    if (n.hold > 0) { pl.holding = true; pl.holdT = setTimeout(() => { pl.holding = false; if (S.play === pl && pl.near?.id === n.id) H?.studio.use?.(); }, n.hold * 1000); }
    else if (!byKey) H?.studio.use?.();   // клавишу E движок берёт сам
  }
  function useUp(pl){ if (pl.holding) { clearTimeout(pl.holdT); pl.holding = false; } }
  function playInput(pl){
    const s = S.stage, b = s.querySelector('.s3d-use');
    b.addEventListener('pointerdown', e => { e.preventDefault(); useDown(pl, false); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => useUp(pl));
    // клик по миру: коротко и без протяжки — «нажал на то, на что смотрю» (движок ищет деталь по лучу взгляда)
    let down = null;
    pl.onDown = e => { if (e.target?.tagName === 'CANVAS') down = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    pl.onUp = e => { const d = down; down = null; if (!d || S.play !== pl || !pl.clicks.size) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8 && performance.now() - d.t < 400) H?.studio.click?.(); };
    s.addEventListener('pointerdown', pl.onDown, true); s.addEventListener('pointerup', pl.onUp, true);
  }

  const mkPl = nick => ({ nick, stats: {}, labels: {}, health: 100, max: 100, me: [0, 0, 0], batch: [], cmds: 0, dirty: true, finished: false, AU: null,
    hbatch: [], yaw: 0, npcs: [], clicks: new Set(), dead: 0, take: '', respawn: false, face: NaN, sp: null, frozen: false, atk: false, near: null, mod: null, SCF: null });
  // studio-eng (DESIGN c.6): «играть отсюда» — точка земли / детали в центре окна редактора (луч камеры редактора)
  function herePoint(){
    try {
      const C = api.core, ray = C.centerRay(), hit = C.pick(ray, true);
      if (hit?.point) return [hit.point.x, hit.point.y, hit.point.z];
      const o = ray.ray.origin, d = ray.ray.direction;
      if (d.y < -1e-3) { const t = -o.y / d.y; if (t > 0 && t < 2000) return [o.x + d.x * t, 0, o.z + d.z * t]; }
    } catch (e) {}
    return null;
  }
  // studio-eng S8 (кнопки «играть на старом» больше нет): ▶ не ждёт вечно. Нет «loaded» за 60 с на WebGL2 (или 30 с на
  // WebGPU) — играем на старом движке с короткой надписью; пока движок так и не загрузился, следующие ▶ — сразу на старом.
  const LOADED_WAIT = { gl: 60000, gpu: 30000 };
  const glPath = () => { try { if (new URLSearchParams(location.search).get('gl') === '1') return true; } catch (e) {} return typeof navigator === 'undefined' || !navigator.gpu; };
  function loadedOrTimeout(){
    if (S.loaded && H) return Promise.resolve();
    const ms = +(window.__s3dTest?.loadWait) || (glPath() ? LOADED_WAIT.gl : LOADED_WAIT.gpu);
    let t = 0;
    const late = new Promise((_, rej) => { t = setTimeout(() => rej(Object.assign(new Error('нет «loaded» за ' + ms / 1000 + ' с'), { slow: true })), ms); });
    return Promise.race([(async () => { await engine(); await S.ready; })(), late]).finally(() => clearTimeout(t));
  }
  async function startPlay(opt = {}){
    const ed = api.ed, SC = ed.SC;
    S.side = S.side || false;
    const nick = (typeof currentProfile !== 'undefined' && currentProfile?.nick) || 'Игрок';
    const pl = S.play = mkPl(nick); pl.view = E.views?.cfg(SC.settings?.camera).mode || '';
    try { pl.AU = E.audio && !STUDIO_QUIET ? E.audio() : null; } catch (e) {}
    // то же, что студия делает перед своей игрой: расширения (урок — шаг «Играть», листы и панели закрываются, подсказки),
    // сохранить правки, снять выделение и меню
    try { api.core.ext?.('play'); if (ed.dirty) api.core.save(true); api.core.tut?.('play'); ed.TR?.cursor(null); ed.G?.attach(null); if (ed.boxHelper) ed.boxHelper.visible = false; api.core.closeMenu?.(); } catch (e) {}
    layout();
    ed.box.classList.add('s3-playing', 's3d-playing');
    ed.q('.s3-play').textContent = '■ Стоп';
    ed.q('.s3-hint') && (ed.q('.s3-hint').hidden = true);
    ed.loop?.pause(true);
    const s = stage();
    s.querySelector('.s3d-hud')?.remove(); s.querySelector('.s3d-toast')?.remove(); s.querySelector('.s3d-use')?.remove();
    s.insertAdjacentHTML('beforeend', hudHtml());
    try { await loadedOrTimeout(); } catch (e) {
      if (S.resetting || S.play !== pl) return;
      const slow = e && e.slow;
      if (slow) S.stuck = true;
      const t = slow ? '⚠ Наш движок долго не запускается — играем на старом' : '⚠ Наш движок не запустился — играем на старом';
      stopPlay(); S.forceR0 = true; api.core.play(); api.msg(t, false); api.print(t, 'warn'); return;
    }
    if (S.play !== pl) return;
    if (HOST_SIDE) playInput(pl);
    S.loadedSig = '';
    await pushWorld(true);
    // играть отсюда: движок ставит игрока в точку (старая сборка не умеет — с точки появления)
    const here = opt.here ? S.here : null;
    if (!here || /^отказ/.test(admin('game studio play ' + here.map(v => (+v).toFixed(3)).join(' ')))) H.studio.play();
    H.input(true); hush();
    try { s.querySelector('canvas')?.focus(); } catch (e) {}
    // скрипты — те же, что на старом движке (песочница, все шесть языков); их команды — движку
    for (const o of SC.all()) if (o.cls === 'Script' && o.enabled !== false && E.langs?.[o.lang]?.kind === 'binary' && !o.code) api.print(`⚠️ Скрипт «${o.name}» не собран — нажми ⚙️ Собрать`, 'warn');
    pl.SH = E.scripts({
      apply: d => cmd(pl, d),
      print: (t, k) => api.print(t, k),
      error: (sc, line, m) => { api.print(`❌ ${sc || 'скрипт'}${line > 0 ? ', строка ' + line : ''}: ${m}`, 'err'); api.setBottom('out'); },
      hang: () => { api.print('⛔ Скрипт завис (бесконечный цикл?) — остановлен. Используй await task.wait() в циклах.', 'err'); api.setBottom('out'); },
    });
    const sp = SC.all().find(o => o.cls === 'Spawn');
    pl.me = sp ? [sp.pos[0], sp.pos[1] + sp.size[1] / 2 + .05, sp.pos[2]] : [0, .05, 0];
    pl.has = pl.SH.start(SC, [{ id: 'me', name: nick, pos: pl.me.slice(), stats: {} }], { restore: false });
    if (pl.has) api.print('▶ Скрипты запущены (наш движок)', 'sys');
    if (HOST_SIDE) startMode(pl);
    api.print('▶ Играешь на нашем движке D37. WASD — идти, Пробел — прыжок. ■ Стоп — назад в редактор', 'sys');
    pl.raf = requestAnimationFrame(frame);
  }
  function stopPlay(){
    const pl = S.play; if (!pl) return;
    S.play = null;
    if (pl.onDown) { S.stage?.removeEventListener('pointerdown', pl.onDown, true); S.stage?.removeEventListener('pointerup', pl.onUp, true); }
    cancelAnimationFrame(pl.raf);
    try { pl.mod?.stop(); } catch (e) {}
    pl.mod = null; clearTimeout(pl.holdT);
    try { pl.SH?.stop(); } catch (e) {}
    try { H?.studio.stop(); H?.input(false); } catch (e) {}
    S.stage?.querySelector('.s3d-hud')?.remove(); S.stage?.querySelector('.s3d-toast')?.remove(); S.stage?.querySelector('.s3d-use')?.remove(); S.stage?.querySelector('.s3x-win')?.remove();
    const ed = api?.ed;
    if (ed) {
      ed.box.classList.remove('s3-playing', 's3d-playing');
      ed.q('.s3-play').textContent = '▶ Играть';
      ed.loop?.pause(false);
      if (!S.leaving) try { api.core.ext?.('stop'); } catch (e) {}
      api.print('■ Остановлено — мир вернулся как был', 'sys');
    }
    S.loadedSig = ''; S.camSig = '';
    layout();
    if (S.side) tickSide();
    if (S.ev === 'on' && H) { pushWorld(true); pushCam(); }
    try { api?.core?.updateGizmo?.(); } catch (e) {}   // выделение и стрелки — как до игры (c.6)
  }
  // Esc в игре на нашем движке — назад в редактор (как на старом), раньше, чем клавишу возьмёт игра
  const onCtrl = e => { const c = !!(e.ctrlKey || e.metaKey); if (c !== !!S.ctrl) { S.ctrl = c; if (S.ptr?.state === 'gizmo') pushGizmo(); } };
  const onKey = e => {
    onCtrl(e);
    if (S.play && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stopPlay(); return; }
    if (!S.play || !HOST_SIDE || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
    if (e.code === 'KeyF') S.play.atk = true;   // удар в режимах с боем (как F на старом движке)
    if (e.code === 'KeyE') useDown(S.play, true);
  };
  const onKeyUp = e => {
    onCtrl(e); if (S.play && e.code === 'KeyE') useUp(S.play); };

  function style(){
    if (document.getElementById('s3d-css')) return;
    const st = document.createElement('style'); st.id = 's3d-css';
    st.textContent = `.s3d-stage{position:relative;min-width:0;min-height:0;z-index:3;background:#0b1220;border-left:2px solid #f59e0b;overflow:hidden}
.s3d-stage[hidden]{display:none}.s3d-sbs .s3-main{grid-template-columns:220px minmax(0,1fr) minmax(0,1fr) 290px}
.s3d-playing .s3-view{display:none}.s3d-playing .s3-main{grid-template-rows:minmax(0,1fr)}
.s3d-stage.s3d-full{border-left:0}.s3d-stage.s3d-under{position:absolute;z-index:0;border:0;pointer-events:none}.s3d-under .s3d-tag,.s3d-full .s3d-tag{display:none}.s3d-under .d37h-hint{display:none!important}
.s3d-ev .s3-view{background:transparent;z-index:1}.s3d-miss1{position:absolute;left:8px;bottom:8px;z-index:5;max-width:calc(100% - 16px);background:rgba(17,24,39,.78);color:#fde68a;font:12px/1.3 system-ui,sans-serif;padding:4px 8px;border-radius:8px;pointer-events:none}.s3d-host{position:absolute;inset:0}.s3d-full .s3d-tag{top:28px;left:10px}.s3-compact.s3-playing .s3d-hud .s3-stats{bottom:150px}@media (max-width:2400px){.s3-top .s3d-ui button span{display:none}}
.s3d-tag{position:absolute;left:8px;top:8px;z-index:6;background:rgba(245,158,11,.92);color:#111;font:600 12px/1.2 system-ui,sans-serif;padding:4px 8px;border-radius:8px;pointer-events:none}
.s3d-wait{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font:600 15px system-ui,sans-serif;background:rgba(11,18,32,.75);z-index:7;text-align:center;padding:16px}
.s3d-toast{position:absolute;left:50%;top:12%;transform:translateX(-50%);z-index:8;background:rgba(12,10,24,.82);color:#fff;font:800 16px system-ui,sans-serif;padding:8px 16px;border-radius:12px;max-width:min(86%,560px);text-align:center;pointer-events:none}
.s3d-use{position:absolute;left:50%;bottom:22%;transform:translateX(-50%);z-index:7;min-height:44px;padding:8px 16px;border-radius:12px;border:1px solid rgba(255,255,255,.35);background:rgba(17,24,39,.88);color:#fff;font:600 15px system-ui,sans-serif;cursor:pointer;max-width:86%}.s3d-use[hidden]{display:none}
.s3d-hud{z-index:6}.s3-ext .s3d-eng{font-weight:600}.s3-ext .s3d-eng.s3d-r1{color:#fbbf24}.s3-ext .s3d-side.on{outline:2px solid #f59e0b}
.s3d-sheet{position:absolute;right:12px;top:52px;z-index:40;max-width:min(360px,calc(100% - 24px));background:#111827;color:#e5e7eb;border:1px solid #374151;border-radius:12px;padding:12px 14px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.s3d-sheet p{margin:6px 0}.s3d-sheet ul{margin:4px 0 8px 18px;padding:0}.s3d-chk{display:flex;gap:8px;align-items:center;margin:6px 0}.s3d-note{font-size:12px;opacity:.75}
.s3d-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.s3d-row button{flex:1;min-height:36px;border-radius:8px;border:1px solid #4b5563;background:#1f2937;color:#fff;cursor:pointer}
@media (max-width:760px){.s3d-sbs .s3-main{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr)}.s3d-stage{border-left:0;border-top:2px solid #f59e0b}.s3d-stage.s3d-full{border-top:0}}`;
    document.head.appendChild(st);
  }

  E.studioExt = E.studioExt || [];
  E.studioExt.push({
    id: 'd37',
    ...histExt,   // studio-eng S4: история и кисти — в движке
    mount(a){
      if (!on()) return;
      api = a; style();
      const slot = a.slot; if (!slot) return;
      const box = document.createElement('span'); box.className = 's3d-ui';
      box.innerHTML = '<button type="button" class="s3d-eng" title="На каком движке играет мир">⏳<span> Движок…</span></button><button type="button" class="s3d-side" title="Тот же мир рядом на нашем движке">🪟<span> Рядом</span></button>';
      slot.appendChild(box); S.ui = box;
      box.querySelector('.s3d-eng').addEventListener('click', () => { gate(true).then(sheet); });
      box.querySelector('.s3d-side').addEventListener('click', () => side(!S.side));
      const SC = a.ed?.SC;
      if (SC?.on) for (const ev of ['add', 'remove', 'change']) SC.on(ev, () => { S.changed++; });
      // studio-eng S1: что изменилось — движку следующим кадром
      if (SC?.on) { SC.on('add', o => markSet(o)); SC.on('change', d => markSet(d?.obj)); SC.on('remove', o => { if (o?.id) S.dirty.set(o.id, 'del'); }); }
      if (wantView()) { S.ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => place()) : null; const v = a.ed?.q('.s3-view'); if (S.ro && v) S.ro.observe(v); window.addEventListener('resize', place); startView(); }
      clearInterval(S.timer);
      S.timer = setInterval(() => { if (!api?.ed?.SC) return; tickSide(); if (!S.play && document.visibilityState === 'visible') gate(false); }, 120);
      window.addEventListener('keydown', onKey, true);
      window.addEventListener('keyup', onKeyUp, true);
      gate(true);
    },
    // studio-eng S1: каждый кадр правки (до отрисовки стрелок) — камера и изменённые объекты движку
    editFrame(){
      if (S.ev !== 'on' || !H || S.play || api?.playing?.()) return;
      pushDelta(); pushCam(); pushGizmo();
      if (S.hov && !S.ptr) { const [x, y, a] = S.hov; S.hov = null; admin(`game studio ptr hover ${x} ${y} ${a}`); }
      // S4: точка в центре окна по лучу движка (для «вставить») — только когда сдвинулась камера или мир: в покое
      // движку ничего не шлётся
      const ck = (S.camSig || '') + '|' + (S.loadedSig || '');
      if (ENGINE_INSERT && S.egz && !S.centerAsk && S.centerKey !== ck) {
        const v = api.ed.R.r.domElement.getBoundingClientRect();
        S.centerKey = ck; S.center = null;
        S.centerAsk = !/^отказ/.test(admin(`game studio pick 0 0 ${(v.width / Math.max(1, v.height)).toFixed(5)}`));
      }
    },
    // S3: F — вся выбранная деталь в кадре; закладки камеры (Alt+1–4, Shift+Alt — запомнить) — в движке
    // S3: колесо — к точке под мышью (деталь или земля; Roblox / UEFN), считает движок; Shift+колесо в «Ландшафте» — кисть, как было
    dblclick(e){ if (!engCam() || e.button !== 0) return null; camSet(); const [x, y, a] = ndc(e); return !/^отказ/.test(admin(`game studio camin focus ${x} ${y} ${a}`)); },
    wheel(e){ if (!engCam() || (api.ed.panel === 'terrain' && e.shiftKey)) return null; camSet(); const [x, y, a] = ndc(e); return !/^отказ/.test(admin(`game studio camin wheel ${e.deltaY > 0 ? -1 : 1} ${x} ${y} ${a}`)); },
    focus(){ if (!engCam() || !api?.ed?.sel) return null; camSet(); return !/^отказ/.test(admin('game studio camin frame' + selArgs())); },
    // S4: «вставить» — по лучу движка, если ответ свежий (иначе луч страницы, как было)
    insertPoint(snap){
      if (!ENGINE_INSERT || S.ev !== 'on' || S.play || !S.center?.point || S.center.key !== (S.camSig || '') + '|' + (S.loadedSig || '')) return null;
      const [x, y, z] = S.center.point, s = snap || 1;
      return [Math.round(x / s) * s, +(+y).toFixed(3), Math.round(z / s) * s];
    },
    // S2: левая кнопка по окну — стрелки и выбор в движке (пальцы, виды, кисть — как были: их расширения раньше)
    pointer(kind, e){ return kind === 'down' ? ptrDown(e) : kind === 'move' ? ptrMove(e) : kind === 'up' ? ptrUp(e) : false; },
    // старая игра (мир не по силам движку) рисует three.js на весь холст — окно движка прячем на это время
    play(){ if (S.ev) { if (api?.ed) api.ed.overlay = null; layout(); } },
    stop(){ if (S.ev) { if (api?.ed && S.ev === 'on') api.ed.overlay = overlay; layout(); S.loadedSig = ''; S.camSig = ''; } },
    unmount(){
      clearInterval(S.timer); S.timer = 0;
      try { S.ro?.disconnect(); } catch (e) {} S.ro = null; window.removeEventListener('resize', place);
      if (api?.ed) api.ed.overlay = null; S.ev = null; S.dirty.clear();
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKeyUp, true);
      S.leaving = true; stopPlay(); S.leaving = false;
      try { H?.studio.quit(); H?.dispose(); } catch (e) {}
      H = null; hostP = null; freshP = null; S.loaded = S.stuck = false; S.stage?.remove(); S.stage = null; S.ui?.remove(); S.ui = null; S.side = false; S.gate = null; api = null;
    },
    // «▶ Играть»: мир, которому хватает движка, — на нашем движке; «■ Стоп» во время такой игры — назад. Возврат true — студия
    // свою игру не начинает (крючок в studio3d.js startPlay). «Тест вдвоём», чужой мир — пока на старом движке.
    playOn(opt = {}){
      if (!on() || !api) return false;
      if (S.forceR0) { S.forceR0 = false; return false; }
      if (S.play) { stopPlay(); return true; }
      if (opt.wait || api.ed?.mp || api.ed?.player || opt.r0) return false;
      if (!r1()) return false;
      if (S.stuck && !S.loaded) { setTimeout(() => { api?.msg('⚠ Наш движок ещё не запустился — играем на старом', false); api?.print('⚠ Наш движок ещё не запустился — играем на старом', 'warn'); }, 0); return false; }
      S.here = opt.here ? herePoint() : null;   // до старта: камера редактора ещё та
      startPlay(opt);
      return true;
    },
    // studio-eng (DESIGN c.6/c.7): F5 или P — играть, Shift+F5 — играть отсюда (из центра окна); Ctrl держим — без шага сетки
    key(e){
      if (!api?.ed || api.ed.playing || S.play || e.repeat) return false;
      if (e.code === 'F5' || (e.code === 'KeyP' && !e.ctrlKey && !e.metaKey && !e.altKey)) {
        e.preventDefault();
        if (e.shiftKey && e.code === 'F5' && on() && r1()) { S.here = herePoint(); startPlay({ here: true }); return true; }
        api.core.play(); return true;
      }
      return false;
    },
  });
  // для проверок (scripts/studio-d37-e2e.cjs): состояние без внутренностей
  // для проверки в node (scripts/studio-d37-host-test.cjs): игра без движка — api, окно и движок подставные
  const _test = { camera(a, h){ api = a; H = h; S.ev = 'on'; S.camOk = S.camTouch = true; S.play = null; return { push: pushCam, got: camEv, touch: touchCam }; }, boot(a, stageEl, h){ api = a; S.stage = stageEl; H = h; const pl = S.play = mkPl('Игрок'); return pl; }, startMode, cmd, studioEv, frame, end(){ try { S.play?.mod?.stop(); } catch (e) {} S.play = null; H = null; api = null; S.stage = null; } };
  // S3 (DESIGN b.2): пальцы на телефоне — камерой движка (те же правила, что studio3d-touch.js); P — точка вращения
  const touchCam = {
    on: () => engCam() && !!S.camTouch,
    begin(){ camSet(); },
    orbit(P, a, b){ return !/^отказ/.test(admin(`game studio camin orbit ${(+a).toFixed(5)} ${(+b).toFixed(5)} ${P.map(v => (+v).toFixed(4)).join(' ')}`)); },
    pinch(P, s){ return !/^отказ/.test(admin(`game studio camin pinch ${(+s).toFixed(5)} ${P.map(v => (+v).toFixed(4)).join(' ')}`)); },
    pan(P, dx, dy){ S.panP = P; const h = api?.ed?.q('.s3-view')?.clientHeight || 600; return !/^отказ/.test(admin(`game studio camin pan ${(+dx).toFixed(2)} ${(+dy).toFixed(2)} ${h} ${P.map(v => (+v).toFixed(4)).join(' ')}`)); },
  };
  E.studioD37 = { _test, wantView, touchCam, state: () => ({ evlog: (S.evlog || []).slice(), ev: S.ev, histOk: !!S.histOk, camOk: !!S.camOk, camTouch: !!S.camTouch, lastGz: S.lastGz || null, hist: S.hist || null, brushing: !!S.brushing, gzBoxes: (() => { try { return (JSON.parse(S.gzSig || '{}').boxes || []).length; } catch (e) { return 0; } })(), egz: !!S.egz, ptr: S.ptr ? S.ptr.state : null, dirty: S.dirty.size, engHash: S.engHash || '', engN: S.engN || 0, objsOk: S.objsOk, cam7: S.cam7, on: on(), r1: r1(), near: S.play?.near || null, mode: S.play?.mod ? (v => v ? { m: v.m, ph: v.ph, r: v.r, me: (v.ps || []).find(p => p.id === 'me') || null } : null)(E.s3play?._test?.state?.().st?.view) : null, gate: S.gate, side: S.side, playing: !!S.play, engine: !!H, me: S.play?.me || null, hp: S.play ? S.play.health : null, stats: S.play ? { ...S.play.stats } : null, labels: S.play ? { ...S.play.labels } : null }), handle: () => H };
})();
