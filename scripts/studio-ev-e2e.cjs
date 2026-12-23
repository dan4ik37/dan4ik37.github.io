// studio-eng S1 (R-LATE-1215-01, DESIGN.md studio2engine): «Студия 3D» — картинка редактора рисуется НАШИМ движком.
// Проверяет в настоящем Chrome (headless, как studio-d37-e2e.cjs, его помощники):
//   1) окно движка лежит под окном редактора (тот же прямоугольник), холст three.js прозрачный и рисует только «поверх»
//      (стрелки, рамка) — несколько вызовов отрисовки, не весь мир;
//   2) стрелки и рамка ложатся на картинку движка: красный блок на сером полу — его пиксели на снимке против проекции его
//      коробки камерой редактора (до 3 px);
//   3) правки доходят до движка: тот же мир у движка (хэш его события = studio_check файла страницы) после сдвига,
//      покраски, удаления, добавления; без изменений — ни одной посылки;
//   4) ▶ Играть → наш движок на весь экран → ■ Стоп: снова картинка движка, снимок редактора до и после игры одинаков;
//   5) память GPU этой вкладки с картинкой движка и без неё (?ev=0) — для телефона (риск R1 двух контекстов).
// Запуск из корня сайта: node scripts/studio-ev-e2e.cjs [--gl 0|1] [--view pc|phone|1920] ; движок — D37_E2E_ENGINE (по умолчанию d37/).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const H = require('./studio-d37-e2e.cjs');
const { chrome, open, fresh, startServe, waitPort, realErrors, ok, sleep, ST, VIEW, GL, VIEWN } = H;
const TMP = process.env.D37_TMP || 'M:/d37/claude-tmp/studio-eng';
const SHOTS = path.join(TMP, 'shots');
const READY = `typeof sbClient !== 'undefined' && !!window.D37Route && document.readyState === 'complete' && typeof gamesLoadScript === 'function'`;
const tag = `gl${GL}-${VIEWN}`;

// снимок страницы в PNG (без сжатия с потерями: сравниваем пиксели)
async function png(B, name){
  fs.mkdirSync(SHOTS, { recursive: true });
  const r = await B.send('Page.captureScreenshot', { format: 'png' });
  const f = path.join(SHOTS, `ev-${tag}-${name}.png`);
  fs.writeFileSync(f, Buffer.from(r.data, 'base64'));
  return f;
}
// пиксели — питоном (PIL): рамка красного; разница двух снимков в прямоугольнике
const py = (code, args) => JSON.parse(execFileSync('python', ['-I', '-c', code, ...args], { encoding: 'utf8', timeout: 60000 }).trim());
const RED_BOX = `import sys,json
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); x0,y0,x1,y1=[int(float(v)) for v in sys.argv[2:6]]
xs=[];ys=[]
px=im.load()
for y in range(max(0,y0),min(im.height,y1)):
  for x in range(max(0,x0),min(im.width,x1)):
    r,g,b=px[x,y]
    if r>120 and r>g*2.0 and r>b*2.0: xs.append(x); ys.append(y)
print(json.dumps(None if len(xs)<20 else [min(xs),min(ys),max(xs)+1,max(ys)+1,len(xs)]))`;
const DIFF = `import sys,json
from PIL import Image, ImageChops
a=Image.open(sys.argv[1]).convert('RGB'); b=Image.open(sys.argv[2]).convert('RGB'); box=tuple(int(float(v)) for v in sys.argv[3:7])
d=ImageChops.difference(a.crop(box),b.crop(box)).convert('L'); h=d.histogram(); n=sum(h)
print(json.dumps({'mean':sum(i*c for i,c in enumerate(h))/max(1,n),'over24':sum(h[25:])/max(1,n)}))`;

async function run(port, ev){
  const B = await chrome();
  try {
    await B.send('Emulation.setDeviceMetricsOverride', VIEW[VIEWN] || VIEW.pc);
    if (VIEWN === 'phone') await B.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await B.send('Page.navigate', { url: `http://localhost:${port}/?gl=${GL}${ev ? '' : '&ev=0'}` });
    ok(await B.until(READY, 90000), `${tag}: сайт загрузился`);
    await fresh(B);
    await open(B, '#/games/studio3d/new/empty', tag);
    // мир проверки: серый пол, красный блок посередине, точка появления; лёгкий наклон камеры на блок
    await B.ev(`(() => { const ed = __s3.ed, SC = ed.SC; SC.clear();
      SC.add('Part', { name: 'Пол', pos: [0, -0.5, 0], size: [80, 1, 80], color: '#808080', mat: 'plastic' });
      SC.add('Spawn', { pos: [0, 0.2, -12] });
      window.__red = SC.add('Part', { name: 'Красный', pos: [0, 2, 0], size: [6, 4, 3], color: '#ff1010', mat: 'plastic' });
      Object.assign(ed.cam, { x: 9, y: 9, z: 16, yaw: Math.atan2(9, 16), pitch: 0.42 }); __s3.markDirty(); return 1; })()`);
    if (!ev) {
      await sleep(4000);
      const m = { gpu: B.gpuMem() };
      console.log('  память без картинки движка', JSON.stringify(m));
      return m;
    }
    const on = await B.until(`${ST}?.ev === 'on'`, 180000);
    ok(on, `${tag}: картинка редактора — наш движок (ev on)`, await B.ev(ST));
    if (!on) return null;
    // урок и листы редактора закрыты: на снимке только окно мира
    await B.ev(`document.querySelector('.s3x-tut [data-l="close"]')?.click(); 1`);
    await B.ev(`(async () => { for (let k = 0; k < 20; k++) { document.querySelector('.s3x-sheet [data-x="close"]')?.click(); document.querySelector('.s3-hintx, .s3x-keys [data-x]')?.click?.(); await new Promise(r => setTimeout(r, 100)); } return 1; })()`);
    await sleep(1500);
    // 1) окно движка под окном редактора, тот же прямоугольник; холст three.js прозрачный
    const geo = await B.ev(`(() => { const v = __s3.ed.q('.s3-view').getBoundingClientRect(), s = document.querySelector('.s3d-stage').getBoundingClientRect(), c = __s3.ed.R.r;
      return { v: [v.left, v.top, v.width, v.height], s: [s.left, s.top, s.width, s.height], alpha: !!c.getContextAttributes().alpha, under: document.querySelector('.s3d-stage').classList.contains('s3d-under'),
        bg: getComputedStyle(__s3.ed.q('.s3-view')).backgroundColor, overlay: !!__s3.ed.overlay, side: document.querySelector('.s3d-side')?.hidden }; })()`);
    ok(geo.under && geo.alpha && geo.overlay && geo.v.every((x, i) => Math.abs(x - geo.s[i]) < 1.5), `${tag}: окно движка ровно под окном редактора, холст прозрачный`, geo);
    ok(/rgba\(0, 0, 0, 0\)|transparent/.test(geo.bg), `${tag}: фон окна редактора прозрачный`, geo.bg);
    ok(geo.side === true, `${tag}: кнопки «Рядом» нет (картинка и так движка)`, geo);
    // 3) мир у движка = файл страницы
    const same = () => B.until(`(() => { const s = ${ST}; const m = D37E.studioD37.handle(); return s.engHash && m && s.engHash === (() => { const ed = __s3.ed; const d = ed.SC.toJSON(); try { d.terrain = ed.TR?.toJSONSync ? ed.TR.toJSONSync() : null; } catch (e) {} return m.studio.check(JSON.stringify(d)).hash; })(); })()`, 8000);
    ok(await same(), `${tag}: у движка тот же мир (хэш)`, await B.ev(ST));
    const editor0 = await png(B, 'editor');
    // 2) рамка красного блока на снимке против его коробки, спроецированной камерой редактора (CSS px * dpr)
    const proj = await B.ev(`(() => { const ed = __s3.ed, T = ed.R.T, cam = ed.R.camera, o = __red, v = ed.q('.s3-view').getBoundingClientRect(), dpr = devicePixelRatio || 1;
      cam.updateMatrixWorld(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const p = new T.Vector3(o.pos[0] + sx * o.size[0] / 2, o.pos[1] + sy * o.size[1] / 2, o.pos[2] + sz * o.size[2] / 2).project(cam);
        const X = (v.left + (p.x + 1) / 2 * v.width) * dpr, Y = (v.top + (1 - p.y) / 2 * v.height) * dpr; x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); }
      return { box: [x0, y0, x1, y1], view: [v.left * dpr, v.top * dpr, v.right * dpr, v.bottom * dpr], fov: cam.fov, dpr }; })()`);
    // ищем красное в коробке блока с запасом 80 px (кнопки и значки интерфейса — не блок)
    const pad = 80 * proj.dpr, area = [Math.max(proj.view[0], proj.box[0] - pad), Math.max(proj.view[1], proj.box[1] - pad), Math.min(proj.view[2], proj.box[2] + pad), Math.min(proj.view[3], proj.box[3] + pad)];
    const red = py(RED_BOX, [editor0, ...area]);
    const err = red ? Math.max(...[0, 1, 2, 3].map(i => Math.abs(red[i] - proj.box[i]))) / proj.dpr : 1e9;
    ok(red && err <= 3, `${tag}: красный блок движка там, где его коробка у камеры редактора (расхождение ${red ? err.toFixed(1) : '—'} px, угол ${proj.fov}°)`, { red, proj });
    // выделение: стрелки поверх картинки движка, three.js рисует только их
    await B.ev(`__s3.select(__red); __s3.core.tool?.('move'); 1`);
    await sleep(600);
    const calls = await B.ev(`__s3.ed.R.r.info.render.calls`);
    const egz = (await B.ev(ST)).egz;
    if (!egz) ok(calls > 0 && calls < 60, `${tag}: three.js рисует только стрелки и рамку (${calls} вызовов)`, calls);
    else ok(calls === 0, `${tag}: S2 — стрелки и рамку рисует движок, three.js ничего (${calls} вызовов)`, calls);
    await png(B, 'select');
    if (egz && VIEWN !== 'phone') {   // телефон: пальцы идут своим путём (studio3d-touch.js), мышь CDP там — касания
      // S2: настоящей мышью — тянем красную стрелку X на 3.3 при шаге сетки 1 → деталь ровно на +3; отмена — назад
      const pt = await B.ev(`(() => { const ed = __s3.ed, T = ed.R.T, cam = ed.R.camera, c = new T.Vector3(...__red.pos), v = ed.R.r.domElement.getBoundingClientRect();
        const fk = Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180), s = Math.max(.25, c.distanceTo(cam.position) * .085 * fk) * (ed.G.k || 1);
        const sc = p => { const q = p.clone().project(cam); return [v.left + (q.x + 1) / 2 * v.width, v.top + (1 - q.y) / 2 * v.height]; };
        ed.G.snap = 1; return { a: sc(c.clone().add(new T.Vector3(1.5 * s, 0, 0))), b: sc(c.clone().add(new T.Vector3(1.5 * s + 3.3, 0, 0))) }; })()`);
      const mouse = (type, [x, y]) => B.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse' });
      await mouse('mouseMoved', pt.a); await sleep(120);
      await mouse('mousePressed', pt.a); await sleep(150);
      for (let i = 1; i <= 10; i++) { await mouse('mouseMoved', [pt.a[0] + (pt.b[0] - pt.a[0]) * i / 10, pt.a[1] + (pt.b[1] - pt.a[1]) * i / 10]); await sleep(40); }
      await sleep(150); await mouse('mouseReleased', pt.b); await sleep(400);
      const p1 = await B.ev(`__red.pos.slice()`);
      ok(Math.abs(p1[0] - 3) < 1e-6 && Math.abs(p1[1] - 2) < 1e-6 && Math.abs(p1[2]) < 1e-6, `${tag}: S2 — стрелка X движка: деталь сдвинута ровно на +3 (шаг 1)`, { p1, pt, st: await B.ev(ST) });
      ok(await same(), `${tag}: S2 — у движка тот же мир после перетаскивания`, await B.ev(ST));
      await B.ev(`__s3.core.undo(); 1`); await sleep(300);
      const p2 = await B.ev(`(__s3.ed.SC.all().find(o => o.name === 'Красный') || {}).pos`);
      ok(p2 && Math.abs(p2[0]) < 1e-6, `${tag}: S2 — отмена вернула деталь`, p2);
      await B.ev(`window.__red = __s3.ed.SC.all().find(o => o.name === 'Красный'); 1`);
      // S2: поворот кольцом Y с шагом 15° и размер ручкой +X с шагом сетки 1 — настоящей мышью; оба шага отменяются
      const ringDrag = async (tool, from, to) => {
        await B.ev(`(() => { __s3.select(__red); __s3.core.tool('${tool}'); __s3.ed.G.snap = 1; __s3.ed.G.rsnap = 15; return 1; })()`); await sleep(500);
        const q = await B.ev(`(() => { const ed = __s3.ed, T = ed.R.T, cam = ed.R.camera, c = new T.Vector3(...__red.pos), v = ed.R.r.domElement.getBoundingClientRect();
          const fk = Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180), s = Math.max(.25, c.distanceTo(cam.position) * .085 * fk) * (ed.G.k || 1);
          const sc = p => { const r = p.clone().project(cam); return [v.left + (r.x + 1) / 2 * v.width, v.top + (1 - r.y) / 2 * v.height]; };
          const at = ${from}, end = ${to}; return { a: sc(at), b: sc(end) }; })()`);
        await mouse('mouseMoved', q.a); await sleep(120); await mouse('mousePressed', q.a); await sleep(150);
        for (let i = 1; i <= 12; i++) { await mouse('mouseMoved', [q.a[0] + (q.b[0] - q.a[0]) * i / 12, q.a[1] + (q.b[1] - q.a[1]) * i / 12]); await sleep(40); }
        await sleep(150); await mouse('mouseReleased', q.b); await sleep(400);
        return q;
      };
      // кольцо Y: точка на +X стороне кольца (1.35 s), тащим по кольцу на ~40°
      const qr = await ringDrag('rotate', 'c.clone().add(new T.Vector3(1.35 * s, 0, 0))', 'c.clone().add(new T.Vector3(1.35 * s * Math.cos(0.7), 0, -1.35 * s * Math.sin(0.7)))');
      const r1 = await B.ev(`__red.rot ? __red.rot.slice() : [0, 0, 0]`);
      ok(Math.abs(r1[1]) >= 15 && Math.abs(r1[1] % 15) < 1e-6 && Math.abs(r1[0]) < 1e-6 && Math.abs(r1[2]) < 1e-6, `${tag}: S2 — кольцо Y движка: поворот кратен 15° (${r1[1]}°)`, { r1, qr, st: await B.ev(ST) });
      ok(await same(), `${tag}: S2 — у движка тот же мир после поворота`, await B.ev(ST));
      await B.ev(`__s3.core.undo(); 1`); await sleep(400);
      await B.ev(`window.__red = __s3.ed.SC.all().find(o => o.name === 'Красный'); 1`);
      ok(Math.abs((await B.ev(`(__red.rot || [0, 0, 0])[1]`))) < 1e-6, `${tag}: S2 — отмена поворота`);
      // ручка размера +X: тащим на 2.3 вдоль X → размер по X вырос на целое число (шаг 1)
      const qs = await ringDrag('scale', 'c.clone().add(new T.Vector3(__red.size[0] / 2 + 0.32 * s, 0, 0))', 'c.clone().add(new T.Vector3(__red.size[0] / 2 + 0.32 * s + 2.3, 0, 0))');
      const z1 = await B.ev(`__red.size.slice()`);
      const dz = z1[0] - 6;
      ok(dz >= 1 && dz <= 3 && Math.abs(dz - Math.round(dz)) < 1e-6 && Math.abs(z1[1] - 4) < 1e-6 && Math.abs(z1[2] - 3) < 1e-6, `${tag}: S2 — ручка размера движка: X вырос на ${dz} (шаг 1)`, { z1, qs, st: await B.ev(ST) });
      ok(await same(), `${tag}: S2 — у движка тот же мир после размера`, await B.ev(ST));
      await B.ev(`__s3.core.undo(); 1`); await sleep(400);
      await B.ev(`window.__red = __s3.ed.SC.all().find(o => o.name === 'Красный'); __s3.core.tool('move'); 1`);
      ok(Math.abs((await B.ev(`__red.size[0]`)) - 6) < 1e-6, `${tag}: S2 — отмена размера`);
      // клик в небо — снять выделение; клик по детали — выбрать её (луч движка)
      const sky = await B.ev(`(() => { const v = __s3.ed.R.r.domElement.getBoundingClientRect(); return [v.left + v.width * .5, v.top + 6]; })()`);
      await mouse('mousePressed', sky); await sleep(60); await mouse('mouseReleased', sky); await sleep(400);
      ok(await B.ev(`!__s3.ed.sel`), `${tag}: S2 — клик в небо снял выделение`);
      const mid = await B.ev(`(() => { const ed = __s3.ed, T = ed.R.T, v = ed.R.r.domElement.getBoundingClientRect(), q = new T.Vector3(...__red.pos).project(ed.R.camera); return [v.left + (q.x + 1) / 2 * v.width, v.top + (1 - q.y) / 2 * v.height]; })()`);
      await mouse('mousePressed', mid); await sleep(60); await mouse('mouseReleased', mid); await sleep(400);
      ok(await B.ev(`__s3.ed.sel === __red`), `${tag}: S2 — клик по детали выбрал её (луч движка)`, await B.ev(ST));
      // S2: модель и замок — щелчок берёт всю модель, Alt — саму деталь, запертая деталь щелчку не мешает (её не берут);
      // Shift — добавить к выбору: рамки движка у всех выбранных
      await B.ev(`(() => { const SC = __s3.ed.SC; window.__m = SC.add('Model', { name: 'Дом' }); window.__p1 = SC.add('Part', { name: 'Стена', pos: [-9, 1, 6], size: [3, 2, 3], color: '#10c010' });
        SC.reparent(__p1, __m); window.__lk = SC.add('Part', { name: 'Замок', pos: [9, 1.5, 6], size: [3, 3, 3], color: '#1040ff' }); __lk.locked = true; SC.set(__lk, 'color', '#1040fe'); __s3.select(null); __s3.markDirty(); return 1; })()`);
      await sleep(700);
      const scr = o => B.ev(`(() => { const ed = __s3.ed, T = ed.R.T, v = ed.R.r.domElement.getBoundingClientRect(); ed.R.camera.updateMatrixWorld(); const q = new T.Vector3(...${o}.pos).project(ed.R.camera); return [v.left + (q.x + 1) / 2 * v.width, v.top + (1 - q.y) / 2 * v.height]; })()`);
      const click = async (pt, modifiers = 0) => { await B.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt[0], y: pt[1], button: 'left', buttons: 1, clickCount: 1, modifiers, pointerType: 'mouse' }); await sleep(60);
        await B.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt[0], y: pt[1], button: 'left', buttons: 0, clickCount: 1, modifiers, pointerType: 'mouse' }); await sleep(450); };
      const pP1 = await scr('__p1'), pLk = await scr('__lk');
      // Alt-щелчки — не в центр стены: там стрелки выбранной модели (её центр = центр её единственной стены); щелчок по
      // ним берёт стрелку, а не деталь (так и должно быть). Левый край стены — по −x стрелок нет.
      const pP1side = await B.ev(`(() => { const ed = __s3.ed, T = ed.R.T, v = ed.R.r.domElement.getBoundingClientRect(); ed.R.camera.updateMatrixWorld(); const q = new T.Vector3(__p1.pos[0] - 1.2, __p1.pos[1], __p1.pos[2]).project(ed.R.camera); return [v.left + (q.x + 1) / 2 * v.width, v.top + (1 - q.y) / 2 * v.height]; })()`);
      await click(pP1);
      ok(await B.ev(`__s3.ed.sel === __m`), `${tag}: S2 — щелчок по детали модели берёт всю модель`, await B.ev(`__s3.ed.sel?.name || null`));
      await click(pP1side, 1);
      ok(await B.ev(`__s3.ed.sel === __p1`), `${tag}: S2 — Alt-щелчок берёт саму деталь`, await B.ev(`JSON.stringify({ sel: __s3.ed.sel?.name || null, gz: D37E.studioD37.state().lastGz || null })`));
      await click(pLk);
      ok(await B.ev(`__s3.ed.sel !== __lk`), `${tag}: S2 — запертую деталь щелчок не берёт`, await B.ev(`__s3.ed.sel?.name || null`));
      await click(pP1side, 1); await click(mid, 8);
      ok(await B.ev(`__s3.ed.selSet.size === 2 && __s3.ed.selSet.has(__p1) && __s3.ed.selSet.has(__red)`), `${tag}: S2 — Shift добавляет к выбору`, await B.ev(`[...__s3.ed.selSet].map(o => o.name)`));
      ok(await B.until(`${ST}.gzBoxes === 2`, 2000), `${tag}: S2 — рамки движка у обоих выбранных`, await B.ev(ST));
      await B.shot(`${tag}-selset`);
      await B.ev(`(() => { const SC = __s3.ed.SC; __s3.select(null); SC.remove(__m); SC.remove(__lk); window.__red = SC.all().find(o => o.name === 'Красный'); return 1; })()`);
      await sleep(400);
    }
    // 3) правки по одной — движок получает каждую: сдвиг, цвет, новый блок, удаление
    for (const [what, js] of [['сдвиг', `__s3.ed.SC.set(__red, 'pos', [3, 2, 0])`], ['цвет', `__s3.ed.SC.set(__red, 'color', '#10ff10')`],
      ['новый', `window.__b2 = __s3.ed.SC.add('Part', { pos: [-6, 1, 0], size: [2, 2, 2], color: '#2040ff' })`], ['удаление', `__s3.ed.SC.remove(__b2)`]]) {
      await B.ev(`${js}; 1`);
      ok(await same(), `${tag}: правка «${what}» дошла до движка`, await B.ev(ST));
    }
    await B.ev(`__s3.ed.SC.set(__red, 'color', '#ff1010'); __s3.ed.SC.set(__red, 'pos', [0, 2, 0]); 1`);
    // покой: ни одной посылки движку, когда ничего не меняется
    await sleep(600);
    const quiet = await B.ev(`new Promise(res => { const h = D37E.studioD37.handle(), app = h.state.app, f = app.admin.bind(app); const n = []; app.admin = c => { if (!/^game studio cam/.test(c)) n.push(c.slice(0, 40)); return f(c); }; setTimeout(() => { app.admin = f; res(n); }, 1500); })`);
    ok(quiet.length === 0, `${tag}: без правок движку ничего не шлётся (${quiet.length})`, quiet);
    // перетаскивание: каждую правку движок получает в том же кадре редактора (очередь пуста после кадра)
    const lag = await B.ev(`new Promise(res => { let k = 0, bad = 0; const step = () => { __s3.ed.SC.set(__red, 'pos', [k * 0.1, 2, 0]); requestAnimationFrame(() => requestAnimationFrame(() => { if (${ST}.dirty !== 0) bad++; if (++k < 30) step(); else res(bad); })); }; step(); })`);
    ok(lag === 0, `${tag}: перетаскивание — каждая правка ушла движку не позже следующего кадра`, lag);
    await B.ev(`__s3.ed.SC.set(__red, 'pos', [0, 2, 0]); __s3.select(null); 1`);
    await sleep(800);
    const before = await png(B, 'before-play');
    // кадров в секунду редактора (страница, 3 с)
    const fps = await B.ev(`new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); })`);
    console.log(`  кадров в секунду редактора: ${fps.toFixed(1)}`);
    // 4) ▶ и ■
    await B.ev(`document.querySelector('.s3-play').click(); 1`);
    ok(await B.until(`${ST}?.playing === true && ${ST}?.engine === true && !document.querySelector('.s3d-wait:not([hidden])')`, 120000), `${tag}: ▶ Играть — на нашем движке`, await B.ev(ST));
    await sleep(2500);
    const pg = await B.ev(`(() => { const s = document.querySelector('.s3d-stage'); return { full: s.classList.contains('s3d-full'), under: s.classList.contains('s3d-under') }; })()`);
    ok(pg.full && !pg.under, `${tag}: в игре окно движка на весь экран`, pg);
    await png(B, 'play');
    await B.ev(`document.querySelector('.s3-play').click(); 1`);
    ok(await B.until(`${ST}?.playing === false && ${ST}?.ev === 'on' && !!__s3.ed.overlay && document.querySelector('.s3d-stage').classList.contains('s3d-under')`, 20000), `${tag}: ■ Стоп — снова картинка движка в редакторе`, await B.ev(ST));
    ok(await same(), `${tag}: после игры у движка снова мир редактора`, await B.ev(ST));
    await sleep(2500);
    const after = await png(B, 'after-play');
    const d = py(DIFF, [before, after, ...proj.view.map(Math.round)]);
    ok(d.over24 < 0.01, `${tag}: редактор после игры как до неё (средняя разница ${d.mean.toFixed(2)}, сильно отличных ${(d.over24 * 100).toFixed(2)} %)`, d);
    const errs = realErrors(B.errs);
    ok(errs.length === 0, `${tag}: ошибок в консоли нет`, errs.slice(0, 6));
    const m = { gpu: B.gpuMem(), fps };
    console.log('  память с картинкой движка', JSON.stringify(m));
    return m;
  } finally { await B.close(); }
}

(async () => {
  const port = 8700 + Math.floor(Math.random() * 200);
  const srv = startServe(port);
  try {
    if (!await waitPort(port)) throw new Error('serve.py не поднялся');
    const a = await run(port, true);
    const b = await run(port, false);
    console.log(`  память GPU: с движком ${JSON.stringify(a?.gpu)}, только three.js ${JSON.stringify(b?.gpu)}`);
  } catch (e) { ok(false, 'прогон', String(e && e.stack || e).slice(0, 600)); }
  finally { srv.kill(); }
  const { pass, fail } = H.counts();
  console.log(`\nstudio-ev-e2e ${tag}: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
