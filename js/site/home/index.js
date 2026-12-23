// js/site/home/index.js — поведение главной (модуль; без него страница остаётся рабочей: карточки и ссылки уже в разметке).
// Ролики — js/features/youtube.js, эфир — js/features/hero-live.js, Shorts — js/features/shorts.js; здесь — кнопки главной и её новые
// разделы: «С возвращением» (back.js), «Задания на сегодня» (today.js), «Сейчас играют» (rooms.js).
import { url } from '../html.js';
import { onAction } from '../kit.js';
import { initToday } from './today.js';
import { initBack } from './back.js';
import { initRooms } from './rooms.js';
import { articleIn } from '../updates.js';

const W = window, D = document;
const safe = fn => { try { fn(); } catch (e) { console.warn('[home]', e); } };
export const onHome = () => (D.body.dataset.route || 'home') === 'home';

// ── нажатия: разметка несёт data-action, работу делают прежние функции ──
const act = (name, fn) => onAction(name, fn);
act('feature', (a, e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || typeof W.openVid !== 'function') return; W.openVid(a.dataset.id, D.getElementById('heroFeatureTitle').textContent, '', ''); return false; });
act('beacon', () => W.easterClick?.());
act('tw-player', () => W.toggleTwitchPlayer?.());
act('vid-sort', b => W.setVidSort?.(b.dataset.sort));
act('vid-view', () => W.toggleViewMode?.());
act('vid-clear', () => W.clearVideoSearch?.());
act('vid-more', () => W.showMoreVids?.());
act('vid-select', () => W.toggleSel?.());
act('vid-cancel', () => W.cancelSel?.());
act('vid-all', () => W.selectAllVids?.());
act('vid-play', () => W.playSelected?.());
act('shorts-prev', () => W.scrollShortsRow?.(-1));
act('shorts-next', () => W.scrollShortsRow?.(1));
act('surprise', b => W.d37Surprise?.(b));
act('register', () => W.openGlobalAuth?.('register'));
D.addEventListener('input', e => { if (e.target.dataset?.input === 'vid-search') W.filterVids?.(e.target.value); });

// ── хребты плывут, только пока горизонт на экране ──
const hero = D.getElementById('hero');
if (hero && 'IntersectionObserver' in W) new IntersectionObserver(l => hero.classList.toggle('is-seen', l[0].isIntersecting)).observe(hero);
// …и чуть следуют за мышью: дальнее — меньше, ближнее — больше (css/site/home.css, --n-px от −1 до 1)
if (hero && W.matchMedia?.('(pointer: fine)').matches) hero.addEventListener('pointermove', e => hero.style.setProperty('--n-px', (e.clientX / W.innerWidth * 2 - 1).toFixed(2)), { passive: true });

// Другой язык: карточки статей запечены по-русски (scripts/make-home.mjs). Есть перевод и он уже вышел — показываем его,
// нет — карточки нет; не осталось ни одной — раздела нет (лента новостей ведётся только по-русски).
const lang = (D.documentElement.lang || 'ru').slice(0, 2);
if (lang !== 'ru') safe(() => {
  const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' });
  D.querySelectorAll('.n-main time[datetime]').forEach(t => { t.textContent = day(t.dateTime); });
  D.querySelectorAll('[data-a]').forEach(el => {
    const a = articleIn(el.dataset.a, lang), link = el.matches('a') ? el : el.querySelector('a');
    if (!a) { el.hidden = true; return; }
    link.href = url(a.href);
    const t = el.querySelector('.n-ct') || (el.matches('li') && link.firstChild), x = el.querySelector('.n-cx'), d = el.querySelector('time');
    if (t) t.textContent = a.title;
    if (x) x.textContent = a.text;
    if (d) { d.dateTime = a.date; d.textContent = day(a.date); }
  });
  const sec = D.getElementById('home-read');
  if (sec && !sec.querySelector('[data-a]:not([hidden])')) sec.hidden = true;
});

safe(initToday); safe(initBack); safe(initRooms);
