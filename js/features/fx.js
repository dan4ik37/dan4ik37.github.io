// ═══════════════════════════════════════════════════════════════════
//  FX — проверка плавности, появление карточек старых разделов, конфетти цели доната.
//  Шапка — js/site/shell-client.js, главная — js/site/home/. Созвездие, искры, кольцо у курсора, бегущая строка и плавающие
//  кнопки убраны (docs/SITE_NEXT.md): страница не спорит сама с собой, а батарея телефона цела.
//  Каждый модуль обёрнут в safe(): упал один — чат, вход и роли работают.
// ═══════════════════════════════════════════════════════════════════
(function () {
  'use strict';

  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const isHigh   = () => document.body.classList.contains('high');
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[fx] ' + name + ':', e); } };

  // ── Индексы для «каскада» карточек + подчёркивание заголовков при появлении ──
  function initStaggerAndTitles() {
    ['.stats-row', '.about-grid', '.hub-grid', '.donate-grid', '.sched-grid', '.soundboard']
      .forEach(sel => $$(sel).forEach(box => Array.from(box.children).forEach((c, i) => c.style.setProperty('--i', i))));

    const titles = $$('.sec-title');
    if (!('IntersectionObserver' in window)) { titles.forEach(t => t.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .6 });
    titles.forEach(t => io.observe(t));
  }

  // ── Страховка: если режим выбран АВТОМАТИЧЕСКИ и устройство тянет <28 fps —
  //    тихо переключаемся на Low и запоминаем это ──
  function initPerfGuard() {
    if (!window.__perfAuto || !isHigh() || typeof window.setPerf !== 'function') return;
    let frames = 0, t0 = 0, slow = 0, secs = 0;
    function tick(t) {
      if (document.hidden) { t0 = 0; frames = 0; return requestAnimationFrame(tick); }
      if (!t0) t0 = t;
      frames++;
      if (t - t0 >= 1000) {
        const fps = frames * 1000 / (t - t0);
        frames = 0; t0 = t; secs++;
        slow = fps < 28 ? slow + 1 : 0;
        if (slow >= 3) {
          window.setPerf('low');
          const el = document.createElement('div');
          el.className = 'fx-toast'; el.setAttribute('role', 'status');
          el.textContent = 'Включён лёгкий режим — так сайт работает плавнее. Вернуть эффекты можно в Настройках.';
          document.body.appendChild(el);
          requestAnimationFrame(() => el.classList.add('show'));
          setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 500); }, 6000);
          return;
        }
        if (secs >= 8) return;   // устройство справляется — больше не проверяем
      }
      requestAnimationFrame(tick);
    }
    setTimeout(() => requestAnimationFrame(tick), 2500);
  }

  safe('stagger', initStaggerAndTitles);
  safe('perfGuard', initPerfGuard);
})();

// ── Конфетти: цель доната собрана (js/features/donation-goal.js), новый уровень ──
function fireConfetti(){
  const cv = document.createElement('canvas');
  cv.id = 'fxConfetti';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9998;pointer-events:none';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const COLORS = ['#ff2d55', '#ff6b35', '#9147ff', '#29b6f6', '#ffd93d', '#ffffff'];
  let parts = [];
  for (let i = 0; i < 140; i++) {
    parts.push({
      x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .3,
      vx: (Math.random() - .5) * 3, vy: Math.random() * 2 + 2,
      rot: Math.random() * 6.2832, vr: (Math.random() - .5) * .3,
      w: Math.random() * 6 + 4, h: Math.random() * 10 + 6,
      c: COLORS[(Math.random() * COLORS.length) | 0], life: 1
    });
  }
  let raf = 0, t0 = 0;
  function tick(t){
    if (!t0) t0 = t;
    const dt = Math.min((t - t0) / 16.6, 2); t0 = t;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.y < innerHeight + 40 && p.life > 0);
    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .04 * dt; p.rot += p.vr * dt;
      if (p.y > innerHeight * .75) p.life -= .012 * dt;
      ctx.save();
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (parts.length) raf = requestAnimationFrame(tick);
    else { cv.remove(); }
  }
  raf = requestAnimationFrame(tick);
  setTimeout(() => { if (cv.isConnected) cv.remove(); }, 6000); // страховка, даже если tick не долетел до 0
}

function showGoalToast(){
  const el = document.createElement('div');
  el.className = 'fx-toast'; el.setAttribute('role', 'status');
  el.textContent = `🎉 Цель «${(typeof goalTitleText !== 'undefined' && goalTitleText) || 'доната'}» достигнута — спасибо всем, кто донатил!`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 500); }, 7000);
}

// Салютуем только один раз для КОНКРЕТНОЙ комбинации цели (анти-спам),
// а не при каждой загрузке страницы, если цель уже давно выполнена.
function checkGoalCelebration(pct){
  if (pct < 100) return;
  const key = 'd37_goal_celebrated';
  const sig = `${(typeof goalTitleText !== 'undefined' ? goalTitleText : '')}|${(typeof goalMaxVal !== 'undefined' ? goalMaxVal : '')}|${(typeof goalSinceISO !== 'undefined' ? goalSinceISO : '')}`;
  let already = '';
  try { already = localStorage.getItem(key) || ''; } catch(e) {}
  if (already === sig) return;
  try { localStorage.setItem(key, sig); } catch(e) {}
  fireConfetti();
  showGoalToast();
}
