// js/site/ny-party.js — праздничные детали поверх новогоднего вида (модуль; зовёт js/site/shell-client.js с 25 декабря по 10 января,
// проверка в любой день — ?ng=1 / ?ng=0): шапочка на логотипе, еловые лапы и поздравление на главной, снег за списком игр,
// выключатель «Новогодний вид» в подвале. Всё рисуем сами (SVG и холст), место на странице не занимаем, нажатий не ловим.
// Вид — css/site/ny-party.css. Убрать целиком: удалить два файла ny-party и строку в shell-client.js.
import { tr } from './kit.js';

const W = window, D = document, H = D.documentElement, KEY = 'd37_ny';
const svg = (cls, box, body) => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;
const put = (to, html, how = 'beforeend') => to?.insertAdjacentHTML(how, html);   // сюда идут только наши рисунки, чужого текста здесь нет

const HAT = svg('np-hat', '0 0 34 26', '<path class="np-red" d="M5 20C6 10 12 3.500 19 3.500c6 0 9.500 3.500 10.500 10-2-2.500-4.300-3.300-6.500-3 2.600 2.500 3.800 5.800 4 9.500z"/><path class="np-deep" d="M23 10.500c2.600 2.500 3.800 5.800 4 9.500h-5c.6-3.600.9-6.600 1-9.500z"/><rect class="np-fur" x="2.500" y="18" width="27" height="6.500" rx="3.250"/><circle class="np-fur" cx="29.800" cy="15" r="3.200"/>');

// ── еловая лапа: ветка — кривая, хвоинки растут с двух сторон и к концу короче; случайность своя, чтобы рисунок был всегда один ──
function fir() {
  let s = 37; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, f = v => v.toFixed(1);
  const needles = (B, n, len, spread) => {
    let d = '';
    for (const [x0, y0, cx, cy, x1, y1] of B) for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      const a = Math.atan2(2 * u * (cy - y0) + 2 * t * (y1 - cy), 2 * u * (cx - x0) + 2 * t * (x1 - cx));
      for (const k of [-1, 1]) { const b = a + k * (spread - t * .35 + rnd() * .22), l = len * (1.05 - t * .5) * (.8 + rnd() * .4); d += `M${f(x)} ${f(y)}l${f(Math.cos(b) * l)} ${f(Math.sin(b) * l)}`; }
    }
    return d;
  };
  const B = [[-6, 6, 90, 8, 196, 34], [-6, 2, 60, 40, 128, 92], [-8, -4, 14, 60, 48, 142], [60, 12, 100, 30, 160, 70], [18, 40, 40, 80, 88, 122]];
  const stem = B.map(b => `M${b[0]} ${b[1]}Q${b.slice(2).join(' ')}`).join('');
  const ball = (c, x, y, l, r) => `<path class="np-thread" d="M${x} ${y}v${l}"/><circle class="${c}" cx="${x}" cy="${y + l + r}" r="${r}"/><ellipse class="np-shine" cx="${x - r * .35}" cy="${y + l + r * .6}" rx="${r * .28}" ry="${r * .2}"/><path class="np-cap" d="M${x - 2.5} ${y + l - 1}h5v3h-5z"/>`;
  return svg('np-fir', '0 0 220 170', `<path class="np-n1" d="${needles(B, 30, 25, .95)}"/><path class="np-stem" d="${stem}"/><path class="np-n2" d="${needles(B, 26, 18, .7)}"/><path class="np-n3" d="${needles(B, 9, 11, .5)}"/>`
    + ball('np-red', 118, 84, 12, 11) + ball('np-gold', 172, 34, 10, 8.5) + ball('np-blue', 44, 128, 6, 7.5));
}

function dress() {
  D.querySelectorAll('.n-top .n-logo').forEach(l => put(l, HAT));
  const hero = D.getElementById('hero');
  if (!hero) return;
  const now = new Date(), y = now.getFullYear() + (now.getMonth() > 5 ? 1 : 0), b = fir();
  put(hero, `<div class="np-firs" aria-hidden="true">${b}${b}</div>`);
  const p = D.createElement('p'), i = D.createElement('span'); p.className = 'np-hello'; i.textContent = tr(`С Новым ${y} годом!`); p.append(i);
  hero.querySelector('.nh-word')?.before(p);
}

// ── выключатель: стоит в подвале и тогда, когда вид выключен, — чтобы его можно было вернуть ──
function button(on, flip) {
  const at = D.querySelector('.n-foot-end .n-theme'); if (!at) return;
  const b = D.createElement('button'); b.type = 'button'; b.className = 'n-theme np-sw'; b.setAttribute('role', 'switch');
  const l = D.createElement('span'); l.textContent = tr('Новогодний вид'); put(b, '<i aria-hidden="true"></i>'); b.append(l);
  const show = v => b.setAttribute('aria-checked', v);
  show(on); b.addEventListener('click', () => { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* хранилище закрыто */ } show(on); flip(on); });
  at.before(b);
}

export function start(on, flip) {
  const l = D.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/site/ny-party.css';
  let done = false; const go = () => { if (!done) { done = true; dress(); } };
  l.addEventListener('load', () => { button(on, v => { flip(v); if (v) go(); }); if (on) go(); }, { once: true });
  D.head.append(l);
}
