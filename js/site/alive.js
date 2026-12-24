// js/site/alive.js — сайт отвечает на мышь и палец (модуль; грузит js/site/shell-client.js). Вид — css/site/parts.css.
// Один обработчик на страницу: карточка под мышью или пальцем чуть наклоняется, под курсором — свет цвета части сайта, хребты за
// заголовком едут следом. Пишем только переменные CSS, раз в кадр и только пока мышь движется. «Слабое», «меньше движения» —
// остаётся один свет (оттенок), ничего не едет.
// Кнопка «Включить движение» — на каждой странице, если движение выключил не человек: в Windows сняты «Эффекты анимации» или сайт
// сам счёл устройство слабым. Нажал — это его выбор (⚙️ «Режим сайта» → «Мощное»), действует на всём сайте.
import { html } from './html.js';
import { icon } from './icons.js';
import { tr, onAction } from './kit.js';

const W = window, D = document, H = D.documentElement, B = D.body, KEY = 'd37_perf';
const app = !!D.getElementById('bottomTabbar'), less = matchMedia('(prefers-reduced-motion: reduce)');
const own = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
if (!app) { const v = own(); if (v === 'low' || v === 'high') B.classList.add(v); }   // в приложении это делает performance-mode.js
export const canMove = () => !B.classList.contains('low') && (B.classList.contains('high') || !less.matches);
const paint = () => H.classList.toggle('n-can-move', canMove());
paint(); less.addEventListener('change', paint);
new MutationObserver(paint).observe(B, { attributes: true, attributeFilter: ['class'] });

// ── свет и наклон ──
const LIT = '.n-card,.hv-card,.hv-cont,.vcard,.gm-card,.nh-card,.md-pic,.md-thumb,.st-card,.hc-card';
let cur = null, ev = null, raf = 0;
const drop = () => { if (cur) { cur.classList.remove('is-lean'); for (const p of ['--rx', '--ry']) cur.style.removeProperty(p); cur = null; } };
function step() {
  raf = 0; const e = ev; if (!e) return;
  const el = e.target?.closest?.(LIT) || null;
  if (el !== cur) { drop(); cur = el; if (el) el.classList.add('n-lit', 'is-lean'); }
  if (el) {
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, k = r.width > 520 ? 3 : 6;
    el.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    el.style.setProperty('--rx', ((x - .5) * k).toFixed(2)); el.style.setProperty('--ry', ((.5 - y) * k).toFixed(2));
  }
  if (e.pointerType === 'mouse' && canMove() && scrollY < 520) {
    const s = D.querySelector('.n-scene'); if (s) { s.style.setProperty('--mx', (e.clientX / innerWidth * 2 - 1).toFixed(3)); s.style.setProperty('--my', (Math.min(1, e.clientY / 600) * 2 - 1).toFixed(3)); }
  }
}
const see = e => { ev = e; if (!raf) raf = requestAnimationFrame(step); };
D.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') see(e); }, { passive: true });
D.addEventListener('pointerdown', see, { passive: true });
for (const n of ['pointerup', 'pointercancel']) D.addEventListener(n, e => { if (e.pointerType !== 'mouse') { ev = null; setTimeout(drop, 180); } }, { passive: true });
D.addEventListener('pointerleave', () => { ev = null; drop(); });

// ── «Включить движение» ──
const button = cls => { const b = D.createElement('button'); b.type = 'button'; b.className = 'n-move ' + cls; b.dataset.action = 'move-on'; b.insertAdjacentHTML('afterbegin', String(html`${icon('play')}<span>${tr('Включить движение')}</span>`)); return b; };
function offer() {
  D.querySelectorAll('.n-move').forEach(b => b.remove());
  if (own() || canMove()) return;
  D.querySelector('.n-foot-brand')?.append(button(''));
  // сверху — на страницах со сценой; на главной своя кнопка стоит под заголовком (holiday.js)
  if (H.dataset.part) D.querySelector('.n-top')?.after(button('is-top'));
}
onAction('move-on', () => {
  if (typeof W.setPerf === 'function') W.setPerf('high');
  else { try { localStorage.setItem(KEY, 'high'); } catch (e) { /* хранилище закрыто */ } B.classList.remove('low'); B.classList.add('high'); }
  paint(); offer(); D.dispatchEvent(new Event('d37:motion'));
});
offer();
W.addEventListener('d37:route', () => setTimeout(offer, 0));
