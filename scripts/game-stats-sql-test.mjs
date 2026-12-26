// 📈 game-stats.sql на PGlite: люди за день, свои заходы, роботы, чужие статусы, лимит незнакомых имён, права, повторный запуск файла.
// Запуск из корня сайта: node scripts/game-stats-sql-test.mjs (PGLITE_PATH / DEPS_DIR)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
async function findPglite() {
  const cands = [process.env.PGLITE_PATH, process.env.DEPS_DIR, path.join(os.tmpdir(), 'd37-pglite'), path.join(SITE, '..', 'd37-pglite'), SITE].filter(Boolean);
  const pick = x => (typeof x === 'string' ? x : x && (pick(x.import) || pick(x.default) || pick(x.module)));
  for (const c of cands) {
    for (const dir of [c, path.join(c, '@electric-sql/pglite'), path.join(c, 'node_modules/@electric-sql/pglite')]) {
      try {
        const pj = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
        if (pj.name !== '@electric-sql/pglite') continue;
        const entry = path.join(dir, pick(pj.exports && pj.exports['.']) || pj.module || pj.main || 'dist/index.js');
        const m = await import(pathToFileURL(entry).href);
        if (m.PGlite) return m.PGlite;
      } catch (e) { /* дальше */ }
    }
  }
  return null;
}
const PGlite = await findPglite();
if (!PGlite) { console.log((process.env.CI_STRICT ? 'FAIL' : 'SKIP') + ' game-stats-sql-test: PGlite не найден (PGLITE_PATH=… или DEPS_DIR=…)'); process.exit(process.env.CI_STRICT ? 1 : 0); }
let n = 0, fails = 0; const ok = (c, m, x) => { n++; if (!c) { fails++; console.log('FAIL ' + m, x === undefined ? '' : JSON.stringify(x)); } };
const db = new PGlite(), A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b';
await db.exec(`create role anon; create role authenticated; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
create table public.ugc_games(id text primary key, author uuid, status text); create table public.unity_games(id text primary key, author uuid, status text);
insert into public.ugc_games values ('pub', '${A}', 'public'), ('lnk', '${A}', 'link'), ('drf', '${A}', 'draft'); insert into public.unity_games values ('uni', '${A}', 'public');`);
const sql = fs.readFileSync(path.join(SITE, 'game-stats.sql'), 'utf8');
await db.exec(sql);
const as = async (uid, ip, q, ua = 'Mozilla/5.0') => {
  await db.query(`select set_config('t.uid', $1, false), set_config('request.headers', $2, false)`, [uid || '', JSON.stringify({ 'cf-connecting-ip': ip, 'user-agent': ua })]);
  await db.exec('set role ' + (uid ? 'authenticated' : 'anon'));
  try { return (await db.query(q)).rows; } catch (e) { return String(e.message); } finally { await db.exec('reset role'); }
};
const hit = async (uid, ip, g, k, ua) => { const r = await as(uid, ip, `select public.game_hit('${g}', '${k}') r`, ua); return typeof r === 'string' ? r : r[0].r; };
const day = async g => (await db.query('select views, plays from public.game_days where game = $1', [g])).rows[0] || { views: 0, plays: 0 };
ok((await hit('', '1', 'ugc-pub', 'view')).counted === true, 'заход засчитан');
ok((await hit('', '1', 'ugc-pub', 'view')).counted === false, 'второй раз за день — нет');
await hit('', '1', 'ugc-pub', 'play'); await hit('', '1', 'ugc-pub', 'play'); let d = await day('ugc-pub'); ok(d.views === 1 && d.plays === 1, 'зашёл и сыграл — 1 и 1', d);
await hit(B, '1', 'ugc-pub', 'play'); d = await day('ugc-pub'); ok(d.views === 2 && d.plays === 2, 'прямая ссылка в игру — и заход, и игра', d);
ok((await hit(A, '3', 'ugc-pub', 'play')).own === true && (await day('ugc-pub')).plays === 2, 'автор себе не считается');
ok((await hit('', '4', 'e-klet', 'play', 'Googlebot/2.1')).counted === false && (await day('e-klet')).plays === 0, 'робот не считается');
for (const [g, k] of [['ugc-drf', 'play'], ['ugc-nope', 'view'], ['unity-nope', 'view']]) ok((await hit('', '5', g, k)).reason === 'not_found', g + ' — нет такой');
for (const [g, k] of [['x y', 'view'], ['e-klet', 'like'], ['a'.repeat(50), 'view']]) ok((await hit('', '5', g, k)).reason === 'bad', g.slice(0, 9) + ' / ' + k + ' — отказ');
await hit('', '5', 'ugc-lnk', 'play'); await hit('', '5', 'unity-uni', 'play'); await hit('', '6', 'e-klet', 'play'); await hit('', '7', 'e-klet', 'play'); await hit('', '8', 'e-klet', 'play');
let t = await as('', '9', 'select * from public.game_top(7)'); ok(t[0].game === 'e-klet' && +t[0].plays === 3 && t.some(x => x.game === 'unity-uni') && !t.some(x => x.game === 'ugc-lnk'), 'популярные: по числу игравших, игра «по ссылке» не выдана', t);
await db.exec(`insert into public.game_days values ('ugc-pub', public.game_day_now() - 10, 50, 40)`);
let m = await as(A, '3', 'select * from public.game_mine() order by game'); const p = m.find(x => x.game === 'ugc-pub'); ok(m.length === 3 && +p.views7 === 2 && +p.plays7 === 2 && +p.views === 52 && +p.plays === 42, 'автору: 7 дней и всё время', m);
ok((await as(B, '3', 'select * from public.game_mine()')).length === 0, 'чужие числа не видны');
ok((await as('', '9', `select * from public.game_top(7) where game = 'ugc-pub'`))[0].plays == 2, 'старые дни в неделю не входят');
for (const q of ['select * from public.game_days', 'select * from public.game_day_seen', 'select * from public.game_mine()']) ok(/permission denied/.test(await as('', '9', q)), 'гостю закрыто: ' + q);
ok(/permission denied/.test(await as(B, '9', `insert into public.game_days values ('e-klet', current_date, 1, 999)`)), 'писать в таблицу нельзя');
const e0 = await day('e-klet'); await db.exec(sql); ok((await day('e-klet')).plays === e0.plays, 'файл запущен второй раз — числа на месте');
for (let i = 0; i < 90; i++) await hit('', 'x' + i, 'junk' + i, 'view');
const junk = +(await db.query(`select count(*) c from public.game_days where game like 'junk%'`)).rows[0].c; ok(junk > 40 && junk <= 60, 'выдуманных имён не больше 60 в день', junk);
await hit('', '77', 'e-klet', 'play'); ok((await day('e-klet')).plays === e0.plays + 1, 'знакомая игра считается и тогда');
ok(!/\b(77|x1)\b/.test(JSON.stringify((await db.query('select * from public.game_day_seen')).rows.map(r => r.seen.length === 32 ? '' : r.seen))), 'вместо адреса — отпечаток');
console.log(`game-stats-sql-test: ${n - fails} из ${n}`); process.exit(fails ? 1 : 0);
