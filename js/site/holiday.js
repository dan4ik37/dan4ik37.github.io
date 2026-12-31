// js/site/holiday.js — новогодний вид (модуль; зовёт js/site/shell-client.js с 15 декабря по 14 января, проверка в любой день — ?ny=1).
// Гирлянда под шапкой; на главной — падающий снег над горизонтом и сугробы на карточках: провёл мышью или пальцем по кромке — смёл,
// снег осыпается и потом нападает снова. «Экономный» режим и «меньше движения» — без падения и осыпания, сугробы просто лежат.
// Вид — css/site/newyear.css, цвета — css/site/tokens.css. Выключить: ⚙️ «Погода» → «Праздники».
import { tr } from './kit.js';

const W = window, D = document, H = D.documentElement;
const calm = () => D.body.classList.contains('low') || (!D.body.classList.contains('high') && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
const still = () => calm() || !H.classList.contains('ny') || !!W.D37Streamer?.on?.();   // выключатель в подвале и режим стримера — снег не падает
const colour = () => getComputedStyle(H).getPropertyValue('--ny-snow').trim() || 'white';
const dpr = () => Math.min(2, W.devicePixelRatio || 1);

// ── Снегопад над горизонтом: 30 кадров в секунду и только пока горизонт на экране ──
function fall(hero) {
  const cv = D.createElement('canvas'), g = cv.getContext('2d');
  if (!g) return;
  cv.className = 'ny-fall'; cv.setAttribute('aria-hidden', 'true'); hero.append(cv);
  let w = 0, h = 0, on = false, last = 0, wind = 0, px = null, flakes = [];
  const size = () => {
    const k = dpr(); w = hero.clientWidth; h = hero.clientHeight; cv.width = w * k; cv.height = h * k; g.setTransform(k, 0, 0, k, 0, 0);
    const n = Math.round(Math.min(110, w * h / 9000));
    flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: .8 + Math.random() * 2.2, p: Math.random() * 6.28 }));
  };
  const step = t => {
    if (!on) return;
    requestAnimationFrame(step);
    if (t - last < 32) return;
    const dt = Math.min(.1, (t - last) / 1000); last = t; wind *= .97;
    g.clearRect(0, 0, w, h); g.fillStyle = colour();
    for (const f of flakes) {
      f.y += (18 + f.r * 16) * dt; f.x += (Math.sin(t / 1400 + f.p) * 10 + wind * f.r) * dt;
      if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
      if (f.x > w + 6) f.x = -6; else if (f.x < -6) f.x = w + 6;
      g.globalAlpha = .35 + f.r * .2; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.28); g.fill();
    }
    g.globalAlpha = 1;
  };
  const go = v => { v = v && !D.hidden && !still(); if (v === on) return; on = v; if (on) { last = performance.now(); requestAnimationFrame(step); } else g.clearRect(0, 0, w, h); };
  let seen = false;
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(l => { seen = l[0].isIntersecting; go(seen); }).observe(hero);
  D.addEventListener('visibilitychange', () => go(seen)); D.addEventListener('d37:motion', () => go(seen)); W.addEventListener('d37:streamer', () => go(seen));
  hero.addEventListener('pointermove', e => { if (px !== null) wind = Math.max(-60, Math.min(60, wind + (e.clientX - px) * .35)); px = e.clientX; }, { passive: true });   // мышь гонит снег
}

// ── Осыпающийся снег: один холст на страницу, живёт, только пока есть что рисовать ──
const dust = { cv: null, g: null, list: [], run: false };
function puff(x, y, n, dx) {
  if (calm()) return;
  if (!dust.cv) { dust.cv = D.createElement('canvas'); dust.cv.className = 'ny-dust'; dust.cv.setAttribute('aria-hidden', 'true'); dust.g = dust.cv.getContext('2d'); if (!dust.g) return; D.body.append(dust.cv); }
  for (let i = 0; i < n && dust.list.length < 180; i++) dust.list.push({ x: x + (Math.random() - .5) * 26, y: y - Math.random() * 6, vx: dx * 7 + (Math.random() - .5) * 50, vy: -20 - Math.random() * 55, r: .8 + Math.random() * 1.900, a: 1 });
  if (dust.run) return;
  dust.run = true; dust.cv.hidden = false;
  const k = dpr(); dust.cv.width = innerWidth * k; dust.cv.height = innerHeight * k; dust.g.setTransform(k, 0, 0, k, 0, 0);
  let last = performance.now();
  requestAnimationFrame(function step(t) {
    const dt = Math.min(.05, (t - last) / 1000), g = dust.g; last = t;
    g.clearRect(0, 0, innerWidth, innerHeight); g.fillStyle = colour();
    dust.list = dust.list.filter(p => { p.vy += 260 * dt; p.vx *= .98; p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * .9; if (p.a <= 0) return false; g.globalAlpha = p.a; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.28); g.fill(); return true; });
    if (dust.list.length) requestAnimationFrame(step); else { dust.run = false; dust.cv.hidden = true; }
  });
}

// ── Сугробы на верхних кромках ──
const CELL = 5, piles = new Set();
function pile(host, i) {
  if (!host || host.querySelector(':scope>.ny-pile')) return;
  const cv = D.createElement('canvas'), g = cv.getContext('2d');
  if (!g) return;
  cv.className = 'ny-pile'; cv.setAttribute('aria-hidden', 'true'); host.classList.add('ny-host'); host.append(cv);
  const p = { host, cv, seen: false, h: [], full: [], swept: 0 };
  p.draw = () => {
    const k = dpr(), w = host.clientWidth; if (!w) return;
    if (cv.width !== Math.round(w * k)) { cv.width = Math.round(w * k); cv.height = 26 * k; }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, 26); g.fillStyle = colour();
    g.beginPath(); g.moveTo(0, 20);
    p.h.forEach((v, n) => g.lineTo(n * CELL, 19 - v));
    for (let n = p.h.length - 1; n >= 0; n--) g.lineTo(n * CELL, 19 + Math.min(3.5, p.h[n] * .5) * (.55 + .45 * Math.sin(n * .7 + i)));
    g.closePath(); g.fill();
  };
  const size = () => {
    const w = host.clientWidth, n = Math.ceil(w / CELL) + 1; if (n === p.full.length || !w) return;
    p.full = Array.from({ length: n }, (_, a) => { const x = a * CELL, edge = Math.min(1, Math.max(0, Math.min(x, w - x) - 8) / 34);
      return Math.sqrt(edge) * (7.5 + 2.6 * Math.sin(x / 47 + i * 1.7) + 1.8 * Math.sin(x / 19 + i * 2.900)); });
    p.h = p.full.slice(); p.draw();
  };
  new ResizeObserver(size).observe(host);
  new IntersectionObserver(l => { p.seen = l[0].isIntersecting; }).observe(host);
  piles.add(p); size();
}
let growing = 0;
function grow() {   // через несколько секунд снег нападает снова
  let more = false; const t = performance.now();
  for (const p of piles) {
    if (!p.host.isConnected) { piles.delete(p); continue; }
    if (!p.swept) continue;
    if (t - p.swept < 5000) { more = true; continue; }
    let left = false;
    p.h.forEach((v, n) => { if (v < p.full[n]) { p.h[n] = Math.min(p.full[n], v + .22); left = true; } });
    if (left) { more = true; if (p.seen) p.draw(); } else p.swept = 0;
  }
  growing = more ? setTimeout(grow, 150) : 0;
}
let was = null, queued = null;
function sweep() {
  const e = queued; queued = null;
  const dx = was ? e.x - was.x : 0, far = Math.hypot(dx, was ? e.y - was.y : 0); was = e;
  if (far < 1) return;
  for (const p of piles) {
    if (!p.seen) continue;
    const r = p.host.getBoundingClientRect();
    if (e.y < r.top - 26 || e.y > r.top + 22 || e.x < r.left - 20 || e.x > r.right + 20) continue;
    const from = Math.min(e.x, e.x - dx) - r.left - 18, to = Math.max(e.x, e.x - dx) - r.left + 18; let gone = 0;
    for (let n = Math.max(0, Math.floor(from / CELL)); n < p.h.length && n * CELL <= to; n++) { gone += p.h[n] * .75; p.h[n] *= .25; }
    if (gone < 1) continue;
    p.swept = performance.now(); p.draw(); puff(e.x, r.top, Math.min(14, 2 + gone / 5), Math.max(-14, Math.min(14, dx)));
    if (!growing) growing = setTimeout(grow, 1000);
  }
}

// Движение выключено не человеком, а само (в Windows сняты «Эффекты анимации» или сайт счёл устройство слабым) — предлагаем включить
// одной кнопкой; нажал — это его выбор (как ⚙️ «Режим сайта» → «Мощное»), больше не спрашиваем.
function offer(hero) {
  let own = null; try { own = localStorage.getItem('d37_perf'); } catch (e) { /* хранилище закрыто */ }
  const at = hero.querySelector('.nh-text .n-btns');
  if (own || !calm() || !at || typeof W.setPerf !== 'function') return;
  const b = D.createElement('button'); b.type = 'button'; b.className = 'n-chip ny-on'; b.textContent = '❄️ ' + tr('Включить снег и движение');
  b.addEventListener('click', () => { W.setPerf('high'); b.remove(); D.dispatchEvent(new Event('d37:motion')); });
  at.after(b);
}

export function start() {
  const l = D.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/site/newyear.css';
  l.addEventListener('load', () => {
    const top = D.querySelector('.n-top');
    if (top) { const g = D.createElement('div'); g.className = 'ny-lights'; g.setAttribute('aria-hidden', 'true'); top.append(g); }
    const scene = D.querySelector('.n-scene'), hero = D.getElementById('hero');
    if (scene) fall(scene);   // остальные страницы: снег за заголовком; на главной и в открытой игре сцена скрыта — стоит и снег
    if (!hero) return;
    fall(hero); offer(hero);
    const lay = () => D.querySelectorAll('#heroVideo,#nhBack,.nh-play-grid>li,#content .tw-block,.cel-ban').forEach((h, i) => pile(h, i));
    lay(); setTimeout(lay, 2500);   // полоса задания и «С возвращением» появляются чуть позже
    D.addEventListener('pointermove', e => { if (!queued) requestAnimationFrame(sweep); queued = { x: e.clientX, y: e.clientY }; }, { passive: true });
  }, { once: true });
  D.head.append(l);
}
