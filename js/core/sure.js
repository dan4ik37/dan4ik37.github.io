// sure.js — «Точно?»: одно подтверждение на весь сайт и все игры (владелец 25.12: «подтверждение надо сделать чтобы случайно не нажать»).
// await D37Sure({ title, text, yes: 'Сдаться', no: 'Играть дальше', bad: true, host }) → true / false.
//   • кнопка «да» никогда не встаёт под палец или курсор, которым нажали первую: тогда кнопки меняются местами и окно сдвигается;
//   • первые 600 мс «да» не срабатывает ничем; сначала выбрано «нет»;
//   • мышь, касание, клавиатура (← → Tab, Enter, Esc) и геймпад (крестовина или стик, A — выбранное, B — нет);
//   • игру не останавливает: окно поверх, матч идёт. Открыли второе — первое закрылось как «нет».
(() => {
  'use strict';
  const HOLD = 600;
  let last = { x: -1, y: -1 }, open = null;
  addEventListener('pointerdown', e => { last = { x: e.clientX, y: e.clientY }; }, true);
  const near = b => { const r = b.getBoundingClientRect(); return last.x >= r.left - 28 && last.x <= r.right + 28 && last.y >= r.top - 28 && last.y <= r.bottom + 28; };
  const pads = () => { try { return [...navigator.getGamepads()].filter(Boolean); } catch (e) { return []; } };
  const btnOf = (cls, t) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = t; return b; };
  window.D37Sure = o => new Promise(res => {
    o = o || {};
    if (open) open(false);
    const was = document.activeElement, bg = document.createElement('div'), box = document.createElement('div'), row = document.createElement('div');
    bg.className = 'sure-bg'; box.className = 'sure'; row.className = 'sure-row';
    box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
    const h = document.createElement('b'); h.className = 'sure-h'; h.textContent = o.title || 'Точно?'; h.id = 'sure-h'; box.setAttribute('aria-labelledby', 'sure-h');
    box.appendChild(h);
    if (o.text) { const p = document.createElement('p'); p.className = 'sure-p'; p.textContent = o.text; box.appendChild(p); }
    const no = btnOf('hub-btn hub-btn3 sure-no', o.no || 'Нет'), yes = btnOf('hub-btn sure-yes' + (o.bad ? ' bad' : ''), o.yes || 'Да');
    yes.disabled = true;
    row.append(no, yes); box.appendChild(row); bg.appendChild(box);
    (o.host && o.host.isConnected ? o.host : document.body).appendChild(bg);
    if (near(yes)) { row.insertBefore(yes, no); if (near(yes)) { const up = last.y > innerHeight / 2; bg.classList.add(up ? 'up' : 'down'); } }
    const at = performance.now(), ready = () => performance.now() - at >= HOLD;
    const t = setTimeout(() => { yes.disabled = false; }, HOLD);
    let raf = 0, held = pads().map(p => p.buttons.some(b => b.pressed)), axis = true;
    const done = v => {
      if (v && !ready()) return;
      if (open !== done) return;
      open = null; clearTimeout(t); cancelAnimationFrame(raf);
      removeEventListener('keydown', key, true); removeEventListener('keyup', eat, true);
      bg.remove();
      try { was && was.isConnected && was.focus({ preventScroll: true }); } catch (e) {}
      res(v);
    };
    open = done;
    const pick = () => document.activeElement === yes ? yes : no;
    const swap = () => { const b = pick() === yes ? no : yes; if (!b.disabled) b.focus(); };
    const eat = e => { e.stopImmediatePropagation(); };
    const key = e => {
      // остальные клавиши — игре: матч не стоит
      if (!['Escape', 'Enter', ' ', 'Tab', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.stopImmediatePropagation(); e.preventDefault();
      if (e.repeat) return;
      if (e.key === 'Escape') done(false);
      else if (e.key === 'Enter' || e.key === ' ') done(pick() === yes);
      else swap();
    };
    const pad = () => {
      raf = requestAnimationFrame(pad);
      const ps = pads(), any = ps.map(p => p.buttons.some(b => b.pressed)), x = Math.max(...ps.map(p => Math.abs(p.axes[0] || 0)), 0);
      if (ps.some((p, i) => p.buttons.some(b => b.pressed) && !held[i])) {
        const on = i => ps.some((p, k) => !held[k] && p.buttons[i] && p.buttons[i].pressed);
        if (on(1)) done(false); else if (on(0)) done(pick() === yes); else if (on(14) || on(15)) swap();
      }
      if (x > 0.6 && !axis) swap();
      axis = x > 0.35; held = any;
    };
    no.addEventListener('click', () => done(false));
    yes.addEventListener('click', () => done(true));
    bg.addEventListener('click', e => { if (e.target === bg && ready()) done(false); });
    addEventListener('keydown', key, true);
    no.focus({ preventScroll: true });
    raf = requestAnimationFrame(pad);
  });
})();
