// Подсказки поверх игры встают в очередь (js/core/hub-toast.js): node scripts/hub-toast-test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
let T = 0, id = 0; const timers = new Map();
const node = () => ({ kids: [], className: '', textContent: '', appendChild(k){ k.up = this; this.kids.push(k); }, remove(){ this.up.kids = this.up.kids.filter(k => k !== this); } });
const w = { document: { createElement: node }, setTimeout: (f, ms) => (timers.set(++id, { f, at: T + ms }), id), clearTimeout: k => timers.delete(k), Date: { now: () => T }, WeakMap, Object, String, Math };
w.window = w; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js/core/hub-toast.js'), 'utf8'), w);
const run = ms => { const to = T + ms; for (;;) { const n = [...timers].filter(([, t]) => t.at <= to).sort((a, b) => a[1].at - b[1].at)[0]; if (!n) break; timers.delete(n[0]); T = n[1].at; n[1].f(); assert(box.kids.length <= 1, 'на экране одна'); } T = to; };
let box = node(); const say = (...a) => { w.D37Toast(box, ...a); assert(box.kids.length === 1, 'на экране одна'); }, on = () => box.kids.map(k => k.textContent).join('|');
// находка: «Плывёшь» и «Нырнул!» подряд
say('Плывёшь', 0, 'water'); run(300); say('Нырнул!', 0, 'water'); assert.strictEqual(on(), 'Нырнул!'); run(3100); assert.strictEqual(on(), 'Нырнул!'); run(200); assert.strictEqual(on(), '');
// разные: по очереди, ни одна не потеряна, каждую успевают прочитать
say('первая', 9000); say('вторая'); say('третья'); say('вторая'); const seen = []; for (let t = 0; t < 12000; t += 100) { if (on() && seen.at(-1)?.[0] !== on()) seen.push([on(), 0]); if (on()) seen.at(-1)[1] += 100; run(100); }
assert.deepStrictEqual(seen.map(s => s[0]), ['первая', 'вторая', 'третья']); assert(seen.every(s => s[1] >= 1500), JSON.stringify(seen)); assert(seen[0][1] < 9000, 'долгая уступает ждущим'); assert(seen[2][1] >= 3100, 'последняя стоит своё время');
// слова о прошедшем не показываем, важное ждёт сколько нужно
for (const t of ['длинное предупреждение '.repeat(6), 'другое предупреждение '.repeat(6)]) say(t, 9000); say('Нырнул!', 0, 'water'); say('важное'); const all = new Set(); for (let t = 0; t < 30000; t += 100) { if (on()) all.add(on()); run(100); }
assert(!all.has('Нырнул!') && all.has('важное'), [...all].join('|'));
// игру закрыли — очередь пуста, новая картинка со своей очередью
say('a'); say('b'); const old = box; old.isConnected = false; run(9000); assert.strictEqual(old.kids.length, 0); box = node(); say('c'); assert.strictEqual(on(), 'c');
console.log('hub-toast: ок');
