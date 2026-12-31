// game-bar.js — кнопки режима поверх картинки движка, одни на все режимы (31.12.2026). Вид — .gb* в css/hub.css.
// ПК: узкий столбик значков, слово видно под мышью. Палец: одна кнопка в верхнем углу, за ней плитки с теми же кнопками;
// под большими пальцами остаются джойстик и кнопки самого движка.
//   const g = D37GameBar.make(box, { icon, text, cls })   box — экран игры; icon и text — кнопка для пальца
//   g.add(icon, text, key, f, stay) → кнопка (stay — плитки после неё не закрывать)
//   g.sheet(el, b)     — раскрытый набор, который открывает кнопка b
//   g.open(el | null)  — показать этот набор / убрать всё;  g.show(on);  g.remove()
//   D37GameBar.btn(cls, text, f) — кнопка, которая слышит и второй палец
(() => {
  'use strict';
  const root = window, doc = document;
  if (root.D37GameBar) return;
  const el = (t, c, x) => { const n = doc.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  // Пока палец лежит на джойстике, браузер не шлёт «click» от второго пальца: такое нажатие ловим сами
  const btn = (c, x, f) => {
    const b = el('button', c, x); let id = -1, own = 0; b.type = 'button';
    b.addEventListener('pointerdown', e => { id = e.pointerType === 'touch' && !e.isPrimary ? e.pointerId : -1; });
    b.addEventListener('pointercancel', () => { id = -1; });
    b.addEventListener('pointerup', e => {
      if (e.pointerId !== id) return;
      id = -1; const r = b.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      own = performance.now(); f(e);
    });
    b.addEventListener('click', e => { if (performance.now() - own > 600) f(e); });
    return b;
  };
  function make(box, o){
    const bar = el('div', 'gb'), sheets = []; let now = null;
    const fab = btn('gb-fab ' + (o.cls || ''), o.icon, () => open(now ? null : bar));
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', o.text);
    function open(what){
      now = what || null;
      for (const s of sheets) { const on = s.el === now; s.el.hidden = !on; s.b.setAttribute('aria-expanded', String(on)); }
      bar.classList.toggle('is-open', now === bar);
      box.classList.toggle('gb-open', !!now && now !== bar);
      fab.textContent = now ? '✕' : o.icon; fab.setAttribute('aria-expanded', String(!!now)); fab.setAttribute('aria-label', now ? 'Свернуть' : o.text);
    }
    // Короткое касание картинки убирает плитки и набор. Ведут палец (идут, смотрят) или жмут кнопки движка в нижних углах — не убирает
    let tap = null;
    const down = e => {
      const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (!now || e.pointerType === 'mouse' || !(e.target instanceof Element) || !e.target.closest('.hub-stage')) return;
      if (y > r.height - 200 && (x < 170 || x > r.width - 170)) return;
      tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    };
    const up = e => { const t = tap; if (!t || t.id !== e.pointerId) return; tap = null; if (e.type === 'pointerup' && performance.now() - t.t < 300 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 12) open(null); };
    box.addEventListener('pointerdown', down, true); box.addEventListener('pointerup', up, true); box.addEventListener('pointercancel', up, true);
    box.append(bar, fab); open(null);
    return {
      bar, fab, open, get now(){ return now; },
      add(icon, text, key, f, stay){
        const b = btn('gb-b', '', e => { f(e); if (now === bar && !stay) open(null); });
        const i = el('span', 'gb-i', icon); i.setAttribute('aria-hidden', 'true');
        b.append(i, el('span', 'gb-t', text)); if (key) b.append(el('kbd', '', key));
        b.title = text; b.setAttribute('aria-label', text); bar.append(b); return b;
      },
      sheet(e, b){ e.classList.add('gb-sheet'); e.hidden = true; b.setAttribute('aria-expanded', 'false'); sheets.push({ el: e, b }); box.append(e); return e; },
      show(on){ bar.hidden = fab.hidden = !on; if (!on) open(null); },
      remove(){
        box.removeEventListener('pointerdown', down, true); box.removeEventListener('pointerup', up, true); box.removeEventListener('pointercancel', up, true);
        bar.remove(); fab.remove(); sheets.forEach(s => s.el.remove()); box.classList.remove('gb-open');
      },
    };
  }
  root.D37GameBar = { make, btn };
})();
