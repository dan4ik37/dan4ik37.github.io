// engine-import.mjs — новая сборка движка D37 (Rust → wasm) на сайт: папка dist/web движка + его web/engine-host.js → d37/ сайта
// (её открывают и тестовая страница /d37/, и раздел /hub — js/features/hub.js, HUB_ENGINE в js/core/config.js) и d37/build.json:
// { id — первые 10 знаков sha256 (wasm + js), bridge — версия моста, wasm_raw — размер wasm без сжатия (полоса загрузки), files }.
// Только Node, без зависимостей. Запуск: node scripts/engine-import.mjs [папка движка, по умолчанию M:/d37/d37-engine]
// Репозиторий сайта ПУБЛИЧНЫЙ, каждый wasm остаётся в истории — только релизные сборки (pack.cmd), не чаще раза в день.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// --preview: в папку d37-preview/ (предварительный канал: /d37-preview/ и игры с "engine": { "channel": "preview" }); основная
// сборка d37/ и таблица ключей d37-config/keys.json при этом не трогаются.
const PREVIEW = process.argv.includes('--preview');
// --pin <игра[,игра…]>: сборка только для этих игр — d37-builds/<id>/, и её id пишется в d37-config/games/<игра>.json ("engine": { "build" });
// остальные игры остаются на d37/. Сборки в d37-builds/, которые больше не держит ни одна игра, удаляются.
const PIN = process.argv.includes('--pin') ? String(process.argv[process.argv.indexOf('--pin') + 1] || '') : '';
if (PIN && !/^[a-z0-9_]{1,32}(,[a-z0-9_]{1,32})*$/.test(PIN)) { console.error('engine-import: --pin <игра>'); process.exit(1); }
const OTHER = PREVIEW || !!PIN;
let OUT_NAME = PREVIEW ? 'd37-preview' : PIN ? 'd37-builds/.new' : 'd37';
const engine = path.resolve(process.argv.slice(2).find((a) => !a.startsWith('--') && a !== PIN) || 'M:/d37/d37-engine');
const dist = path.join(engine, 'dist', 'web');
let out = path.join(site, OUT_NAME);
if (PIN) fs.rmSync(out, { recursive: true, force: true });
const die = (m) => { console.error('engine-import: ' + m); process.exit(1); };
for (const f of ['d37_web.js', 'd37_web_bg.wasm', 'd37-page.js', 'd37-terrain-worker.js', 'index.html', 'LICENSES.txt']) if (!fs.existsSync(path.join(dist, f))) die(`${dist}/${f} нет — сначала pack.cmd в движке`);
const hostSrc = [path.join(dist, 'engine-host.js'), path.join(engine, 'web', 'engine-host.js')].find((f) => fs.existsSync(f));
if (!hostSrc) die('нет web/engine-host.js в движке (мост v1)');
const glue = fs.readFileSync(path.join(dist, 'd37_web.js'), 'utf8');
if (!/export function bridge_version\b/.test(glue) || !/host_in\(/.test(glue)) die('в сборке нет моста v1 (bridge_version / host_in) — это старая сборка');
const wasm = fs.readFileSync(path.join(dist, 'd37_web_bg.wasm'));
// owner-side limit is load time; 14.11 coordinator raised for w12 content (was 16 MiB); binaryen wasm-opt would need the owner yes
// 19.12 coordinator: 26 MiB for the pre-demo (kolesoboy + pzh guns); websize q16 (05578597) brings it back under 24 MiB next
// 25.12: считаем то, что человек качает: сжатый файл не больше 12 МБ (владелец: «без разницы, можешь ужать»; записка RESUME-1230); без сжатия — не больше 34 МБ
// 27.12 (координатор): 12 МБ считаем по .br — его браузер и качает (заголовок в vercel.json; после выкладки проверить curl -I). Предел 34 МБ без
// сжатия прежний: превышение не останавливает импорт, но печатается и остаётся в build.json (raw_over) — ужимать в следующей сборке
const zlib = await import('node:zlib'), RAW_MAX = 34 * 1048576;
const br = zlib.brotliCompressSync(wasm, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: wasm.length } });
if (br.length > 12 * 1048576) die(`wasm ${wasm.length} байт, brotli ${br.length} — больше 12 МБ, так не выкладываем`);
console.log(`engine-import: wasm ${wasm.length} байт, brotli ${br.length}`);
if (wasm.length > RAW_MAX) console.error(`engine-import: ВНИМАНИЕ: без сжатия ${(wasm.length / 1048576).toFixed(1)} МБ — больше предела 34 МБ на ${((wasm.length - RAW_MAX) / 1048576).toFixed(1)} МБ`);

fs.mkdirSync(path.join(out, 'scenes'), { recursive: true });
const copied = {};
const copy = (from, rel) => { fs.copyFileSync(from, path.join(out, rel)); copied[rel] = fs.statSync(from).size; };
for (const f of fs.readdirSync(dist)) if (fs.statSync(path.join(dist, f)).isFile()) copy(path.join(dist, f), f);
// папки пакета (scenes, materials/… — текстуры лежат рядом с wasm, не внутри) — целиком
const copyDir = (rel) => { fs.mkdirSync(path.join(out, rel), { recursive: true }); for (const f of fs.readdirSync(path.join(dist, rel))) { const r = rel + '/' + f; if (fs.statSync(path.join(dist, r)).isDirectory()) copyDir(r); else copy(path.join(dist, r), r); } };
for (const f of fs.readdirSync(dist)) if (fs.statSync(path.join(dist, f)).isDirectory()) copyDir(f);
copy(hostSrc, 'engine-host.js');
// ORACLE шаг 1: d37_web_bg.wasm.br — brotli-11 ЭТОГО wasm, при каждом импорте заново (старый .br рядом с новым wasm отдал бы
// чужую сборку). Его отдаёт наш сервер game.dan4ik37.com (Caddy precompressed: ≈7 МБ вместо ≈10 МБ gzip); Vercel его не трогает.
{   // и для закреплённой папки (27.12): загрузчик берёт .br сам, если сайт отдаёт его с Content-Encoding: br (vercel.json), иначе обычный wasm
  fs.writeFileSync(path.join(out, 'd37_web_bg.wasm.br'), br);
  copied['d37_web_bg.wasm.br'] = br.length;
  console.log(`engine-import: d37_web_bg.wasm.br ${(br.length / 1048576).toFixed(2)} МБ (brotli-11)`);
}
const id = crypto.createHash('sha256').update(wasm).update(glue).update(fs.readFileSync(hostSrc)).digest('hex').slice(0, 10);
if (PIN) {   // папка получает имя сборки
  const to = path.join(site, 'd37-builds', id);
  fs.rmSync(to, { recursive: true, force: true }); fs.renameSync(out, to); OUT_NAME = 'd37-builds/' + id; out = to;
}
// тестовая страница открывается и как /d37 (без «/» в конце): свои файлы она ищет относительно <base href="/d37/">
const idx = path.join(out, 'index.html');
let html = fs.readFileSync(idx, 'utf8');
if (!/<base href=/.test(html)) { html = html.replace(/(<meta charset="utf-8">\r?\n)/, '$1<base href="/' + OUT_NAME + '/">\n'); fs.writeFileSync(idx, html); }
const bridge = +((/export const BRIDGE = (\d+)/.exec(fs.readFileSync(hostSrc, 'utf8')) || [])[1] || 0);
// T-166: таблица ключей настроек этой сборки — d37-config/keys.json (её читает scripts/engine-config-test.cjs) и справочник
// d37-config/REFERENCE.md; оба делает сам wasm (config_dump_json / config_dump_md), руками не правим. Сборка без EP14-config — пропуск.
// Все игры переходят на новый движок этим одним импортом в d37/ (их файлы в /d37-config/ не трогаются); вернуть одну игру — строка
// "engine": { "channel": "preview" } или { "build": "<id>" } в её /d37-config/games/<id>.json (docs/D37_CONFIG.md).
let configBuild = 0;
if (!OTHER && /export function config_dump_json\b/.test(glue)) {
  const { pathToFileURL } = await import('node:url');
  const mod = await import(pathToFileURL(path.join(out, 'd37_web.js')).href);
  await mod.default({ module_or_path: wasm });
  const table = mod.config_dump_json();
  configBuild = JSON.parse(table).build | 0;
  const cfgDir = path.join(site, 'd37-config');
  fs.mkdirSync(path.join(cfgDir, 'games'), { recursive: true });
  fs.writeFileSync(path.join(cfgDir, 'keys.json'), table);
  fs.writeFileSync(path.join(cfgDir, 'REFERENCE.md'), mod.config_dump_md());
  console.log(`engine-import: d37-config/keys.json и REFERENCE.md — таблица ключей поколения ${configBuild}`);
}
const info = { id, bridge, config_build: configBuild, wasm_raw: wasm.length, ...(wasm.length > RAW_MAX ? { raw_over: wasm.length - RAW_MAX } : {}), made: new Date().toISOString(), files: copied };
fs.writeFileSync(path.join(out, 'build.json'), JSON.stringify(info, null, 1) + '\n');
console.log(`engine-import: ${OUT_NAME}/ ← ${dist} (id ${id}, мост v${bridge}, wasm ${(wasm.length / 1048576).toFixed(2)} МБ, файлов ${Object.keys(copied).length})`);
if (PIN) {
  const dir = path.join(site, 'd37-config', 'games'), read = (n) => JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8'));
  // игра, которой на сайте ещё не было: её файл — из списка этой сборки (games.json пишет движок)
  const said = fs.existsSync(path.join(out, 'games.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'games.json'), 'utf8')).games || [] : [];
  for (const one of PIN.split(',')) {
    const x = said.find((g) => g.id === one);
    if (x && !fs.existsSync(path.join(dir, one + '.json'))) fs.writeFileSync(path.join(dir, one + '.json'), JSON.stringify({ format: 1, id: one, title: x.title, scene: x.scene, engine: { channel: 'stable' }, values: {} }, null, 2) + '\n');
    const g = read(one + '.json');
    g.engine = { channel: 'stable', build: id };
    fs.writeFileSync(path.join(dir, one + '.json'), JSON.stringify(g, null, 2) + '\n');
  }
  const held = new Set(fs.readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => (read(n).engine || {}).build).filter(Boolean));
  for (const n of fs.readdirSync(path.join(site, 'd37-builds'))) if (/^[0-9a-f]{6,16}$/.test(n) && !held.has(n)) fs.rmSync(path.join(site, 'd37-builds', n), { recursive: true, force: true });
  // Студия идёт за творческой планетой: одна сборка, чтобы новое появлялось в ней само
  if (PIN.split(',').includes('creative')) {
    const cf = path.join(site, 'js', 'core', 'config.js'), c = fs.readFileSync(cf, 'utf8'), n = c.replace(/(const STUDIO_ENGINE = ')[^']*(';)/, `$1/d37-builds/${id}/$2`);
    if (!n.includes(`/d37-builds/${id}/`)) die('js/core/config.js: нет строки STUDIO_ENGINE');
    fs.writeFileSync(cf, n);
  }
  console.log(`engine-import: ${PIN} — на сборке ${id}, остальные игры на своих`);
}
// игры, в которые играют вместе: список сайта — из списков сборок (плитка, страница, комнаты новой игры появляются сами)
{
  const { make } = await import('./make-engine-games.mjs');
  const oldFile = path.join(site, 'd37-config', 'games-old.json');
  if (fs.existsSync(oldFile)) {   // сборка принесла свой список — её строка «старых» больше не нужна
    const old = JSON.parse(fs.readFileSync(oldFile, 'utf8')), done = make(site).stale;
    if (done.length) { old.games = old.games.filter((g) => !done.includes(g.id)); fs.writeFileSync(oldFile, JSON.stringify(old, null, 2) + '\n'); }
  }
  const { out: text, rows, bad } = make(site);
  fs.writeFileSync(path.join(site, 'js', 'core', 'engine-games.js'), text);
  for (const b of bad) console.error('make-engine-games: ' + b);
  console.log(`engine-import: играть вместе можно в ${rows.map((r) => r.id).join(', ')}`);
}
