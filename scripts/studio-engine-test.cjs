// Студия берёт ту же сборку движка, что творческая планета (R-LATE-1224-26). Запуск: node scripts/studio-engine-test.cjs
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
let bad = 0; const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) bad++; };
const own = (rd('js/core/config.js').match(/const STUDIO_ENGINE = '([^']*)'/) || [])[1] || '';
const pin = JSON.parse(rd('d37-config/games/creative.json')).engine?.build || '';
ok(own === `/d37-builds/${pin}/`, `Студия (${own}) на сборке творческой планеты (${pin})`);
for (const f of ['build.json', 'blocks.json', 'engine-host.js', 'd37_web.js', 'd37_web_bg.wasm']) ok(fs.existsSync(path.join(root, own, f)), own + f);
for (const f of ['js/games/studio3d-d37.js', 'js/games/studio-arena.js']) ok(rd(f).includes('STUDIO_ENGINE'), f + ' берёт её');
console.log(`studio-engine-test: ${bad ? bad + ' ✗' : 'ок'}`); process.exit(bad ? 1 : 0);
