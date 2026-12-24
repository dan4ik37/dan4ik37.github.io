// make-engine-games.mjs — список игр движка, в которые играют вместе: js/core/engine-games.js. Его пишет САМ движок (d37-core/spec/
// NET_ENGINE.md §9): автор режима пишет в движке правила, сборка кладёт рядом с wasm свой games.json, а сайт по нему сам делает плитку,
// страницу, «Играть с людьми», комнаты и ссылки. Руками на сайте для новой игры не дописывается ничего.
//   Какая сборка подаёт игру: закреплённая в её d37-config/games/<игра>.json (engine.build), иначе канал (d37/ или d37-preview/).
//   Сборки до 24.12.2026 своего списка не несут — их строки в d37-config/games-old.json и уходят вместе с ними.
//   Руками можно: своё название — "title" в d37-config/games/<игра>.json; старый адрес страницы и «без плитки» — SITE ниже.
// Запуск: node scripts/make-engine-games.mjs [--check] [--root <папка сайта>]. Сам вызывается из scripts/engine-import.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// знак игры из движка → значок на сайте; нет такого — 🎮
const ICONS = { cell: '🟢', hole: '🕳️', worm: '🪱', grid: '❌', blocks: '🏟️', car: '🚗', ball: '⚽', gun: '🎯', run: '🏃' };
// page — адрес страницы, который у игры был раньше (/hub/mode/<page>; без строки — e-<игра>); menu: false — без плитки: режим из файла открывают со
// страницы арены, а не из меню
const SITE = { klet2: { page: 'e-klet' }, umode: { menu: false } };
const ID = /^[a-z0-9]{2,16}$/, BUILD = /^[0-9a-f]{6,16}$/;
const json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw new Error(f + ': ' + e.message); } };
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);

export function make(root) {
  const cfg = path.join(root, 'd37-config'), packs = {}, bad = [], stale = [];
  for (const f of fs.existsSync(path.join(cfg, 'games')) ? fs.readdirSync(path.join(cfg, 'games')) : []) if (f.endsWith('.json')) packs[f.slice(0, -5)] = json(path.join(cfg, 'games', f));
  const lists = new Map();   // папка сборки → её строки (null — сборка старая, списка нет)
  const listOf = dir => { if (!lists.has(dir)) { const l = json(path.join(root, dir, 'games.json')); lists.set(dir, l && Array.isArray(l.games) ? l.games : null); } return lists.get(dir); };
  const folder = id => { const e = packs[id]?.engine || {}; return BUILD.test(String(e.build || '')) ? 'd37-builds/' + e.build : e.channel === 'preview' ? 'd37-preview' : 'd37'; };
  // закреплённая сборка может лежать и в общей папке: hub.js resolveGame ищет её там же
  const real = dir => { const b = /^d37-builds\/(.+)$/.exec(dir); if (!b || fs.existsSync(path.join(root, dir))) return dir; return ['d37', 'd37-preview'].find(d => json(path.join(root, d, 'build.json'))?.id === b[1]) || dir; };
  const old = new Map((json(path.join(cfg, 'games-old.json'))?.games || []).map(g => [g.id, g]));
  const builds = new Set(['d37', ...Object.keys(packs).map(folder).map(real)]), ids = [...old.keys()];
  for (const b of builds) for (const g of listOf(b) || []) if (!ids.includes(g.id)) ids.push(g.id);
  const rows = [];
  for (const id of ids) {
    if (!ID.test(id)) { bad.push('странное имя игры: ' + text(id, 40)); continue; }
    const dir = real(folder(id)), list = listOf(dir), pack = packs[id] || {};
    const g = list ? list.find(x => x.id === id) : old.get(id);
    if (list && old.has(id)) stale.push(id), bad.push(`${id}: у сборки ${dir} уже есть свой games.json — убери строку из d37-config/games-old.json`);
    if (!g || !(+g.people > 1)) continue;   // эта сборка такой игры не знает (или она на одного)
    const game = String(g.game || id), scene = String(g.scene || id);
    if (!ID.test(game) || !/^[a-z0-9_]{1,32}$/.test(scene)) { bad.push(id + ': странное имя в сети или сцена'); continue; }
    rows.push({ id, game, title: text(pack.title || g.title, 40) || id, icon: ICONS[g.icon] || '🎮', about: text(g.about, 160), people: Math.min(16, Math.floor(+g.people)), age: Math.max(0, Math.floor(+g.age) || 0), scene, page: SITE[id]?.page || 'e-' + id, menu: SITE[id]?.menu !== false });
  }
  for (const k of ['id', 'game', 'page']) { const seen = new Set(); for (const r of rows) { if (seen.has(r[k])) bad.push(`два раза ${k} ${r[k]}`); seen.add(r[k]); } }
  const out = `// Сделано scripts/make-engine-games.mjs из списков, которые движок кладёт в свои сборки (games.json) — руками НЕ править.
// Игры движка, в которые играют вместе: id — имя на сайте, game — имя в сети, people — сколько людей пускает комната, page — её страница, menu — плитка в меню.
var D37_ENGINE_GAMES = [
${rows.map(r => '  ' + JSON.stringify(r)).join(',\n')}
];
`;
  return { out, rows, bad, stale };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const i = process.argv.indexOf('--root'), root = i > 0 ? path.resolve(process.argv[i + 1]) : HERE;
  const { out, rows, bad } = make(root), file = path.join(root, 'js', 'core', 'engine-games.js');
  for (const b of bad) console.error('make-engine-games: ' + b);
  if (process.argv.includes('--check')) {
    const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : '';
    if (now !== out) { console.error('make-engine-games: js/core/engine-games.js не совпадает со списками сборок — node scripts/make-engine-games.mjs'); process.exit(1); }
  } else { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, out); }
  console.log(`make-engine-games: ${rows.length} игр: ${rows.map(r => r.id).join(', ')}`);
  process.exit(bad.length ? 1 : 0);
}
