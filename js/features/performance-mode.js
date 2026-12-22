// ═══════════════════════════════════════
//  РЕЖИМ ПРОИЗВОДИТЕЛЬНОСТИ
// ═══════════════════════════════════════
const PERF_KEY = 'd37_perf';
let currentPerf = null;

// persist=false — режим подобран автоматически (см. autoDetectPerf), в localStorage
// не пишем: при следующем заходе определим заново. Явный выбор пользователя
// (⚙️ Настройки → «Сайт» → эффекты, js/core/settings.js) всегда сохраняется.
function setPerf(mode, persist = true) {
  currentPerf = mode;
  if (persist) {
    window.__perfAuto = false;
    try { localStorage.setItem(PERF_KEY, mode); } catch(e) {}
  }

  document.body.classList.remove('low','high');
  document.body.classList.add(mode);

  if (mode === 'high') initScrollReveal();
  else document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));   // всё видно сразу
}

function initPerfMode() {
  let saved = null;
  try { saved = localStorage.getItem(PERF_KEY); } catch(e) {}
  if (saved) {
    setPerf(saved);
  } else {
    // Первый заход. Раньше здесь висел блокирующий попап «Выбери режим» —
    // человек ещё ничего не увидел, а сайт уже просит настроек (и большинство
    // жмёт «Пропустить (слабое)» → видит самую плоскую версию сайта).
    // Теперь режим подбирается сам, а поменять его можно в настройках сайта.
    window.__perfAuto = true;
    setPerf(autoDetectPerf(), false);
  }
}

function autoDetectPerf() {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';
    if (navigator.connection && navigator.connection.saveData) return 'low';
    const cores  = navigator.hardwareConcurrency || 4;
    const mem    = navigator.deviceMemory || 4;   // есть только в Chromium; иначе считаем 4 ГБ
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768;
    if (mobile) return (cores >= 6 && mem >= 4) ? 'high' : 'low';
    return (cores >= 4 && mem >= 4) ? 'high' : 'low';
  } catch(e) { return 'low'; }
}

// ── SCROLL REVEAL ──
function initScrollReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if(e.isIntersecting){ e.target.classList.add('visible'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.01 });
  document.querySelectorAll('.reveal').forEach(el => {
    el.classList.remove('visible');
    obs.observe(el);
  });
}
