// js/site/home/index.js — поведение главной (модуль; без него страница остаётся рабочей: карточки и ссылки уже в разметке).
// Ролики — js/features/youtube.js, эфир — js/features/hero-live.js, Shorts — js/features/shorts.js; здесь — кнопки главной и её новые
// разделы: «С возвращением» (back.js), «Задания на сегодня» (today.js), «Сейчас играют» (rooms.js).
import { onAction } from '../kit.js';
import { initToday } from './today.js';
import { initBack } from './back.js';
import { initRooms } from './rooms.js';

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

// даты запечены по-русски (scripts/make-home.mjs) — на другом языке пишем их на нём
const lang = (D.documentElement.lang || 'ru').slice(0, 2);
if (lang !== 'ru') D.querySelectorAll('#home-read time[datetime]').forEach(t => { t.textContent = new Date(t.dateTime + 'T12:00:00Z').toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' }); });

safe(initToday); safe(initBack); safe(initRooms);
