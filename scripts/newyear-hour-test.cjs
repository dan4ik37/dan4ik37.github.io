// Салют каждый час во дворе (newyear.js): по часам, раз в час, запускает только хозяин двора, две полночи движка не трогает. node scripts/newyear-hour-test.cjs
const fs = require('fs'), assert = require('assert'), src = fs.readFileSync(__dirname + '/../js/features/newyear.js', 'utf8').replace(/\r/g, '');
const a = src.indexOf('  const DAY1 ='), b = src.indexOf('  function when(){'); assert(a > 0 && b > a);
const make = new Function('W', `const clock = W.clock, J = () => ({ state: W.join }), say = t => W.said.push(t), amHost = () => W.host, run = w => W.ran.push(w), setTimeout = (f, ms) => W.later.push([ms, f]); let s = W.s; ${src.slice(a, b)} return { hourly, land };`);
const world = o => Object.assign({ clock: { known: true }, join: { target: null, online: false }, host: true, said: [], ran: [], later: [], s: { timers: [] } }, o), D = 1798761600000, H = 3600000;
let w = world(), f = make(w); const flush = () => { for (const [, g] of w.later.splice(0)) g(); };
f.hourly(D - 6 * H - 30000); assert.deepEqual([w.said.length, w.ran.length], [1, 0]);   // за минуту — слово
for (let t = 0; t < 120000; t += 1000) f.hourly(D - 6 * H + t);
flush(); assert.deepEqual(w.ran, ['volley', 'fire year', 'finale']); assert.equal(w.said.length, 2); assert.match(w.said[1], /Омск/);
for (const h of [-5, -3]) { w = world(); f = make(w); for (let t = -60000; t < 60000; t += 1000) f.hourly(D + h * H + t); assert.equal(w.said.length + w.later.length, 0, 'полночь движка'); }
w = world({ host: false }); f = make(w); f.hourly(D + 500); assert.equal(w.said.length, 1); assert.equal(w.later.length, 0);   // гость видит слово, запускает хозяин
w = world({ join: { target: {}, online: false } }); f = make(w); f.hourly(D); assert.equal(w.said.length, 0); w.join.online = true; f.hourly(D + 9000); assert.equal(w.said.length, 1);
w = world(); f = make(w); f.hourly(D + 13 * H); f.hourly(D - 20 * H); assert.equal(w.said.length, 0);   // день прошёл
w = world({ clock: { known: false } }); make(w).hourly(D); assert.equal(w.said.length, 0);
let n = 0; for (let h = -6; h <= 12; h++) if (f.land(D + h * H)) n++; assert.equal(n, 17);
console.log('newyear-hour-test: всё хорошо');
