// js/site/ui.js — готовые детали страниц (Node и браузер): чистые функции → html`…`. Вид — css/site/ui.css.
// Язык: lang — только для дат и чисел; слова переводит словарь (в браузере) или t() (на сервере: опция t).
import { html, attr, url, raw, isHtml, join } from './html.js';
import { icon } from './icons.js';

const same = s => s;
const cls = (...a) => a.filter(Boolean).join(' ');
export const date = (d, lang = 'ru', o = { day: 'numeric', month: 'long', year: 'numeric' }) => { const t = new Date(d); return isNaN(t) ? '' : t.toLocaleDateString(lang, { timeZone: 'Europe/Moscow', ...o }).replace(/ г\.$/, ''); };
export const short = (n, lang = 'ru') => new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(+n || 0);
// ISO 8601 от YouTube (PT1H2M3S) → «1:02:03»
export function clock(iso) {
  const m = /^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(iso || '')); if (!m) return '';
  const h = (+m[1] || 0) * 24 + (+m[2] || 0), mi = +m[3] || 0, s = +m[4] || 0;
  return !h && !mi && !s ? '' : (h ? h + ':' + String(mi).padStart(2, '0') : mi) + ':' + String(s).padStart(2, '0');
}

// Кнопка. kind: 'main' (красная — одна на блок) | 'quiet' | ''. С href — ссылка, с action — кнопка (kit.js onAction)
export function btn({ text, href, action, kind = '', icon: ic, big = false, ext = false, label, id, attrs = {} }) {
  const c = cls('n-btn', kind && 'is-' + kind, big && 'is-big');
  const extra = Object.entries(attrs).map(([k, v]) => attr(k, v));
  const inner = html`${ic ? icon(ic) : ''}<span>${text}</span>`;
  return href ? html`<a class="${c}"${attr('id', id)} href="${url(href)}"${ext ? html` target="_blank" rel="noopener"` : ''}${attr('data-action', action)}${attr('aria-label', label)}${extra}>${inner}</a>`
    : html`<button type="button" class="${c}"${attr('id', id)}${attr('data-action', action)}${attr('aria-label', label)}${extra}>${inner}</button>`;
}
export const btns = (...list) => html`<div class="n-btns">${list}</div>`;
export function chip({ text, href, action, icon: ic, on, attrs = {} }) {
  const inner = html`${ic ? icon(ic) : ''}<span>${text}</span>`, extra = Object.entries(attrs).map(([k, v]) => attr(k, v));
  return href ? html`<a class="n-chip" href="${url(href)}"${on ? html` aria-current="page"` : ''}${extra}>${inner}</a>`
    : action ? html`<button type="button" class="n-chip" data-action="${action}" aria-pressed="${on ? 'true' : 'false'}"${extra}>${inner}</button>` : html`<span class="n-chip"${extra}>${inner}</span>`;
}
export const tag = (text, kind = '') => html`<span class="${cls('n-tag', kind && 'is-' + kind)}">${text}</span>`;

// Начало страницы: путь, название, одно предложение, действия. crumbs: [[адрес, имя], …, [null, эта страница]]
export function pageHead({ title, lead, crumbs = [], actions = [], over }) {
  return html`<header class="n-phead">
  ${crumbs.length ? html`<nav aria-label="Путь"><ol class="n-crumbs">${crumbs.map(([h, n]) => html`<li>${h ? html`<a href="${url(h)}">${n}</a>` : html`<span aria-current="page">${n}</span>`}</li>`)}</ol></nav>` : ''}
  ${over ? html`<p class="n-cm">${over}</p>` : ''}
  <h1 class="n-h1">${title}</h1>
  ${lead ? html`<p class="n-lead">${lead}</p>` : ''}
  ${actions.length ? btns(...actions) : ''}
</header>`;
}
export const more = ({ text = 'Все', href, action, attrs = {} }) => (href ? html`<a class="n-more" href="${url(href)}"${Object.entries(attrs).map(([k, v]) => attr(k, v))}>${text}${icon('right')}</a>` : html`<button type="button" class="n-more n-btn is-quiet" data-action="${action}">${text}${icon('right')}</button>`);
export function panel({ title, body, more: m, id }) {
  return html`<section class="n-panel"${attr('id', id)}>${title ? html`<div class="n-panel-h"><h3 class="n-h3">${title}</h3>${m ? more(m) : ''}</div>` : ''}${isHtml(body) ? raw(body) : html`<p class="n-p">${body}</p>`}</section>`;
}
// Ряд: заголовок, ссылка «все» и карточки. cols — сколько в строке на ПК; на телефоне — лента вбок
export function row({ title, more: m, items, cols = 4, id, small = false, level = 2, lead }) {
  return html`${title ? html`<div class="n-rowh"><div>${level === 2 ? html`<h2 class="n-h2"${attr('id', id)}>${title}</h2>` : html`<h3 class="n-h3"${attr('id', id)}>${title}</h3>`}${lead ? html`<p class="n-small">${lead}</p>` : ''}</div>${m ? more(m) : ''}</div>` : ''}<ul class="${cls('n-row', small && 'is-small', 'is-c' + (+cols || 4))}">${items.map(i => html`<li>${i}</li>`)}</ul>`;
}
export const grid = items => html`<ul class="n-grid">${items.map(i => html`<li>${i}</li>`)}</ul>`;
export function empty({ picture, title, text, action }) {
  return html`<div class="n-empty"><div class="n-empty-p">${picture ? (/^\//.test(picture) ? html`<img src="${url(picture)}" alt="" loading="lazy">` : icon(picture)) : icon('planet')}</div><h3 class="n-h3">${title}</h3>${text ? html`<p class="n-small">${text}</p>` : ''}${action ? raw(action) : ''}</div>`;
}
export function skeleton(kind, n = 4) {
  const one = kind === 'video' || kind === 'game' ? html`<div class="n-card"><span class="n-skel is-pic"></span><span class="n-cbody"><span class="n-skel is-line"></span><span class="n-skel is-line"></span></span></div>`
    : html`<span class="n-skel is-line"></span>`;
  return html`<ul class="n-row" aria-hidden="true">${Array.from({ length: n }, () => html`<li>${one}</li>`)}</ul>`;
}

const img = (src, { w = 480, h = 270, eager = false, alt = '', srcset, sizes } = {}) => html`<img src="${url(src)}" width="${w}" height="${h}" alt="${alt}"${attr('srcset', srcset)}${attr('sizes', sizes)}${eager ? html` fetchpriority="high"` : html` loading="lazy"`} decoding="async">`;
const ytPic = id => `https://i.ytimg.com/vi/${id}/`;

// Ролик: { id, title, ts | date, views, duration, age }. watched — 0…1 (полоска «смотрел»). Дата — печатью, «сегодня» не пишем
export function videoCard(v, { lang = 'ru', size = '', watched = 0, t = same, eager = false } = {}) {
  const big = size === 'big', when = date(v.ts || v.date, lang), len = clock(v.duration);
  return html`<a class="${cls('n-card is-video', big && 'is-big is-wide')}" href="/v/${v.id}" data-vid="${v.id}"${v.age ? attr('data-age', v.age) : ''}>
<span class="n-pic">${img(ytPic(v.id) + (big ? 'hqdefault.jpg' : 'mqdefault.jpg'), { w: big ? 480 : 320, h: big ? 360 : 180, eager })}${v.tag ? tag(v.tag) : ''}${len ? html`<span class="n-dur">${len}</span>` : ''}${watched ? html`<span class="n-seen"><i style="width:${Math.round(Math.min(1, watched) * 100)}%"></i></span>` : ''}</span>
<span class="n-cbody"><span class="n-ct" translate="no">${v.title}</span><span class="n-cm">${when ? html`<time datetime="${new Date(v.ts || v.date).toISOString().slice(0, 10)}">${when}</time>` : ''}${v.views ? html`<span>${short(v.views, lang)} ${t('просмотров')}</span>` : ''}</span></span></a>`;
}
// Игра или режим: { id, title, text, href, tag, meta[], … } и картинка: art — кадр 16:9; cut — рисунок без фона на своём цвете color;
// ico — значок из icons.js; icon — эмодзи игры. record — свой рекорд строкой
export function gameCard(g, { size = '', record, t = same, eager = false } = {}) {
  const big = size === 'big', color = /^#[0-9a-f]{3,8}$/i.test(g.color || '') ? g.color : '';
  return html`<a class="${cls('n-card is-game', big ? 'is-big' : size === 's' && 'is-game-s')}" href="${url(g.href || '/play/' + g.id)}"${g.age >= 16 ? attr('data-age', g.age) : ''}>
<span class="${cls('n-pic', !g.art && 'is-icon', !g.art && g.cut && 'is-art')}"${!g.art && color ? html` style="--n-c:${color}"` : ''}>${g.art ? img(g.art, { w: g.w || 480, h: g.h || 270, alt: g.alt || '', eager }) : g.cut ? img(g.cut, { w: 220, h: 220, eager }) : g.ico ? icon(g.ico) : html`<span aria-hidden="true">${g.icon || ''}</span>`}${g.tag ? tag(t(g.tag)) : ''}</span>
<span class="n-cbody"><span class="n-ct">${t(g.title)}</span>${g.text ? html`<span class="n-cx">${t(g.text)}</span>` : ''}${g.meta?.length || record ? html`<span class="n-cm">${record ? html`<b>${record}</b>` : ''}${(g.meta || []).map(m => html`<span>${t(m)}</span>`)}</span>` : ''}</span></a>`;
}
// Новость или статья: { href, title, text, date, art, w, h, tag, alt }
export function newsCard(p, { lang = 'ru', big = false, t = same, eager = false } = {}) {
  return html`<a class="${cls('n-card is-news', big && 'is-big is-wide')}" href="${url(p.href)}">
<span class="${cls('n-pic', !p.art && 'is-icon')}">${p.art ? img(p.art, { w: p.w || 640, h: p.h || 360, alt: p.alt || '', eager }) : icon(p.icon || 'news', { size: 44 })}</span>
<span class="n-cbody"><span class="n-cm">${p.date ? html`<time datetime="${String(p.date).slice(0, 10)}">${date(p.date, lang)}</time>` : ''}${p.tag ? html`<span>${t(p.tag)}</span>` : ''}</span><span class="n-ct">${p.title}</span>${p.text ? html`<span class="n-cx">${p.text}</span>` : ''}</span></a>`;
}
export { join };
