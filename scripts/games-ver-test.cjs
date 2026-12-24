// node scripts/games-ver-test.cjs — файлы игр поменялись, а GAMES_VER (js/features/games.js) прежний → красный.
// Зачем (R-LATE-1224-27): игры грузятся с ?v=GAMES_VER, sw.js отдаёт такой файл сразу из кэша. В v28 номер забыли поднять,
// и у тех, кто уже был в студии, первой открывалась старая. Смотрит файлы с коммита, где номер меняли, вместе с незаписанными.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), F = 'js/features/games.js';
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
const num = s => (/const GAMES_VER = '([^']+)'/.exec(s) || [])[1];
const now = num(fs.readFileSync(path.join(root, F), 'utf8'));
const last = git('log', '-1', '--format=%H', "-Gconst GAMES_VER = '", '--', F).trim();
if (!now || !last) { console.error('games-ver-test: не нашёл GAMES_VER'); process.exit(1); }
if (num(git('show', `${last}:${F}`)) !== now) { console.log(`games-ver-test: ок, новый номер ${now} (ещё не записан)`); process.exit(0); }
const files = git('diff', '--name-only', last, '--', 'js/games', 'js/engine', 'css/studio-one.css', 'css/studio-flat.css', 'css/studio-arena.css', 'css/kubomir.css', 'css/mir-zones.css').split('\n').filter(Boolean);
if (files.length) { console.error(`games-ver-test: FAIL — GAMES_VER всё ещё ${now}, а поменялись ${files.length}: ${files.slice(0, 8).join(', ')}. Подними номер в ${F}.`); process.exit(1); }
console.log(`games-ver-test: ок, ${now}`);
