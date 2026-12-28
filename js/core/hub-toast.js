// hub-toast.js — короткие подсказки поверх игры (.hub-gtoast) в очереди: на экране всегда одна (28.12: «Плывёшь…» и «Нырнул!» ложились друг на друга).
// Одна очередь на картинку игры, общая для всех режимов: hub.js, join.js и room-panel.js зовут D37Toast(box, текст, мс, про_что).
//   — та же подсказка второй раз не встаёт: ни пока она видна, ни пока ждёт;
//   — про_что ('water'): о том же самом верна только последняя, она меняет прежнюю на месте; ждала дольше STALE — уже неправда, не показываем;
//   — пока кто-то ждёт, видимая уходит, как только её успели прочитать (READ мс и по LETTER мс на букву), но не раньше.
((root) => {
  'use strict';
  const READ = 1500, LETTER = 35, STALE = 6000, MOST = 6;
  const lines = new WeakMap();
  const now = () => Date.now();
  function show(q, t){
    const x = root.document.createElement('div'); x.className = 'hub-gtoast'; x.textContent = t.text;
    q.box.appendChild(x);
    q.on = Object.assign(t, { x, since: now() });
    plan(q);
  }
  // когда уйти видимой: своё время, а если ждут — время на прочтение
  function plan(q){
    root.clearTimeout(q.timer);
    const t = q.on, need = q.wait.length ? Math.min(t.ms, READ + LETTER * t.text.length) : t.ms;
    q.timer = root.setTimeout(() => next(q), Math.max(0, t.since + need - now()));
  }
  function next(q){
    if (q.on) { q.on.x.remove(); q.on = null; }
    if (q.box.isConnected === false) { q.wait.length = 0; return; }   // игру закрыли: говорить некому
    let t;
    do t = q.wait.shift(); while (t && t.about && now() - t.asked > STALE);
    if (t) show(q, t);
  }
  root.D37Toast = (box, text, ms, about) => {
    if (!box) return;
    let q = lines.get(box); if (!q) lines.set(box, q = { box, wait: [], on: null, timer: 0 });
    const t = { text: String(text), ms: ms || 3200, about: about || '', asked: now() };
    if (q.on && (q.on.text === t.text || t.about && q.on.about === t.about)) {
      if (t.about) q.wait = q.wait.filter(w => w.about !== t.about);
      q.on.x.textContent = t.text; Object.assign(q.on, { text: t.text, ms: t.ms, since: now() }); plan(q); return;
    }
    const k = q.wait.findIndex(w => w.text === t.text || t.about && w.about === t.about);
    if (k >= 0) q.wait[k] = t; else q.wait.push(t);
    // длинная очередь отстаёт от игры: первыми выпадают слова о том, что уже прошло
    if (q.wait.length > MOST) { const old = q.wait.findIndex(w => w.about); q.wait.splice(old >= 0 ? old : 0, 1); }
    if (q.on) plan(q); else next(q);
  };
})(typeof window !== 'undefined' ? window : globalThis);
