// js/site/shell-client.js — поведение шапки, меню и подвала на любой странице (модуль, грузится после разметки).
// Приложение даёт свои функции (поиск, телефон, уведомления, вход) — кнопки только зовут их; на серверных страницах их нет.
import { url } from './html.js';
import { onAction } from './kit.js';
import { onMe } from './me.js';

const W = window, D = document, H = D.documentElement;
const nav = D.getElementById('navLinks'), app = !!D.getElementById('bottomTabbar');
H.classList.add('n-js');

// ── лист «Меню» (телефон, планшет) ──
const openers = () => D.querySelectorAll('[data-action="menu"]');
let back = null;
function menu(on) {
  if (!nav || nav.classList.contains('open') === on) return;
  nav.classList.toggle('open', on);
  H.classList.toggle('n-lock', on);
  openers().forEach(b => b.setAttribute('aria-expanded', String(on)));
  if (on) { back = D.activeElement; nav.scrollTop = 0; nav.querySelector('[data-action="menu-close"]')?.focus({ preventScroll: true }); }
  else if (back?.isConnected) { back.focus({ preventScroll: true }); back = null; }
}
if (app) W.toggleNav = () => menu(!nav.classList.contains('open'));   // зовут старые скрипты (окно приложения, роутер)
onAction('menu', () => { menu(!nav.classList.contains('open')); return false; });
onAction('menu-close', () => menu(false));
// роутер и окно настроек закрывают меню сами, снимая .open, — замок прокрутки уходит вместе с ним
if (nav) new MutationObserver(() => { if (!nav.classList.contains('open')) { H.classList.remove('n-lock'); openers().forEach(b => b.setAttribute('aria-expanded', 'false')); } }).observe(nav, { attributes: true, attributeFilter: ['class'] });

// ── списки в шапке (компьютер): наведение, нажатие, клавиши ──
const groups = [...D.querySelectorAll('.n-group')], wide = matchMedia('(min-width:1000px)'), fine = matchMedia('(hover:hover) and (pointer:fine)');
const setGroup = (g, on) => { g.classList.toggle('is-open', on); g.querySelector('.n-group-b').setAttribute('aria-expanded', String(on)); };
const shut = except => groups.forEach(g => { if (g !== except) setGroup(g, false); });
let hoverAt = 0;
for (const g of groups) {
  let out = 0;
  g.addEventListener('mouseenter', () => { if (!wide.matches || !fine.matches) return; clearTimeout(out); shut(g); hoverAt = Date.now(); setGroup(g, true); });
  g.addEventListener('mouseleave', () => { if (wide.matches && fine.matches) out = setTimeout(() => setGroup(g, false), 160); });
  g.querySelector('.n-pop').addEventListener('click', e => { if (e.target.closest('a,button')) setGroup(g, false); });
  g.addEventListener('focusout', e => { if (wide.matches && e.relatedTarget && !g.contains(e.relatedTarget)) setGroup(g, false); });
}
onAction('nav-group', b => { const g = b.closest('.n-group'), on = Date.now() - hoverAt < 500 || !g.classList.contains('is-open'); shut(g); setGroup(g, on); });
D.addEventListener('click', e => { if (!e.target.closest('.n-group')) shut(); });
D.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const g = groups.find(x => x.classList.contains('is-open'));
    if (g) { setGroup(g, false); g.querySelector('.n-group-b').focus(); } else menu(false);
  }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && wide.matches) {
    const g = e.target.closest?.('.n-group'); if (!g) return;
    const list = [...g.querySelectorAll('.n-pop :is(a,button)')], i = list.indexOf(D.activeElement);
    if (!g.classList.contains('is-open')) setGroup(g, true);
    e.preventDefault(); list[(i + (e.key === 'ArrowDown' ? 1 : i < 0 ? list.length : -1) + list.length) % list.length]?.focus();
  }
});

// ── шапка всегда в одну строку: вход, эфир, алмазы и язык меняют ширину кусков, поэтому место меряем, а не угадываем ──
const extra = nav?.querySelector('.n-extra'), tools = D.querySelector('.n-tools'), FIT = ['n-fit1', 'n-fit2', 'n-fit3', 'n-fit4'];
if (extra && tools && groups.length) {
  const right = el => el.getBoundingClientRect().right, left = el => el.getBoundingClientRect().left;
  const roomy = () => {
    const names = right(groups.at(-1)), icons = extra.lastElementChild;
    return icons.offsetWidth ? left(tools) - right(icons) >= 14 && left(extra) - names >= 10 : left(tools) - names >= 10;
  };
  const fit = () => {
    H.classList.remove(...FIT);
    if (wide.matches) for (const c of FIT) { if (roomy()) break; H.classList.add(c); }
  };
  const ro = new ResizeObserver(fit);
  [nav, tools, ...groups].forEach(el => ro.observe(el));
}

// ── тема ──
onAction('theme', () => {
  const light = H.getAttribute('data-theme') !== 'light', v = light ? 'light' : 'dark';
  if (W.D37Settings?.set) { W.D37Settings.set('theme', v); if ((H.getAttribute('data-theme') === 'light') === light) return; }
  try { if (v === (H.getAttribute('data-theme-def') || 'dark')) localStorage.removeItem('d37_theme'); else localStorage.setItem('d37_theme', v); } catch (e) {}
  if (light) H.setAttribute('data-theme', 'light'); else H.removeAttribute('data-theme');
  W.dispatchEvent(new CustomEvent('d37:theme', { detail: v }));
});

// ── кнопки приложения ──
const call = (name, fn) => onAction(name, (el, e) => fn(el, e));
if (app) {
  call('search', () => W.openCmdPalette?.());
  call('phone', () => W.D37Phone?.toggle());
  call('lang', (el, e) => W.toggleLang?.(e));
  call('notif', (el, e) => W.toggleNotifPanel?.(e));
  call('notif-read', () => W.markAllNotifsRead?.());
  call('auth', () => W.openGlobalAuth?.());
  D.addEventListener('input', e => { if (e.target.dataset?.input === 'lang-filter') W.filterLangs?.(e.target.value); });
} else {
  // серверная страница: ник и картинка вошедшего (только для вида — js/site/me.js)
  onMe(m => D.querySelectorAll('[data-me]').forEach(a => {
    a.querySelector('img')?.remove();
    const svg = a.querySelector('svg'), s = a.querySelector('span');
    if (!a.dataset.guest) a.dataset.guest = s.textContent;
    s.textContent = m ? m.nick : a.dataset.guest; s.translate = !m;
    svg.style.display = m?.avatar ? 'none' : '';
    if (m?.avatar) { const i = new Image(26, 26); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onerror = () => { i.remove(); svg.style.display = ''; }; i.src = url(m.avatar); a.prepend(i); }
  }));
}

// Приложение на другом языке: пункты, у которых есть страница на нём (data-tr), ведут на неё, а не на русскую
if (app) { const c = W.D37I18n?.code; if (c && c !== 'ru') D.querySelectorAll('a[data-tr]').forEach(a => { const p = a.getAttribute('href'); if (p[0] === '/' && !p.startsWith('/' + c + '/')) a.setAttribute('href', '/' + c + p); }); }

// ── маяк: красный, только когда /api/live подтвердил эфир. В приложении на главной это же делает hero-live.js ──
const KEY = 'd37_live2', TTL = 180e3;
function beacon(d) {
  const y = d?.yt?.live, on = !!(y || d?.tw?.live === true);
  if (on) H.setAttribute('data-live', y ? 'yt' : 'tw'); else H.removeAttribute('data-live');
  const a = D.querySelector('[data-live-link]');
  if (a && on) a.href = y && /^[\w-]{11}$/.test(y.id) ? 'https://www.youtube.com/watch?v=' + y.id : 'https://www.twitch.tv/dan4ik37';
}
async function look() {
  if (D.hidden) return;
  try { const c = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (c && Date.now() - c.t < TTL) return beacon(c.d); } catch (e) {}
  try {
    const r = await fetch('/api/live'); if (!r.ok) return;
    const d = await r.json(); beacon(d);
    try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d })); } catch (e) {}
  } catch (e) {}
}
W.addEventListener('d37:live', e => beacon(e.detail));   // приложение: hero-live.js уже спросил — второй раз не спрашиваем
if (!app || D.body.dataset.route !== 'home') setTimeout(look, 1200);
setInterval(look, TTL);

// ── ответ на мышь и палец, «Включить движение» ──
import('./alive.js').catch(() => {});

// ── Новый год: 15 декабря – 14 января по часам игрока (?ng=1 / ?ng=0, раньше ?ny= — показать или спрятать в любой день) ──
// С 25 декабря по 10 января — ещё шапочка, еловые лапы, поздравление и выключатель в подвале (ny-party.js); выбор человека — d37_ny.
const nyUrl = new URLSearchParams(location.search), nyAsk = nyUrl.get('ng') ?? nyUrl.get('ny'), nyDay = (d => d.getMonth() * 100 + d.getDate())(new Date());
let nyOwn = null, nyUp = false; try { nyOwn = localStorage.getItem('d37_ny'); } catch (e) { /* хранилище закрыто */ }
const nyShow = v => {
  H.classList.toggle('ny', v);
  if (v && !nyUp) { nyUp = true; import('./holiday.js').then(m => m.start()).catch(() => H.classList.remove('ny')); }
  D.dispatchEvent(new Event('d37:motion'));
};
const nyNow = nyAsk ? nyAsk === '1' : (nyDay >= 1115 || nyDay <= 14) && (nyOwn ? nyOwn === '1' : W.D37Settings?.get?.('holidays') !== false);
if (nyNow) nyShow(true);
if (nyAsk || nyDay >= 1125 || nyDay <= 10) import('./ny-party.js').then(m => m.start(nyNow, nyShow)).catch(() => {});
