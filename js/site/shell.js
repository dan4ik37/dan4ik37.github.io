// js/site/shell.js — шапка, нижняя панель и подвал: одна разметка на весь сайт (Node и браузер).
//   серверные страницы: api/_lib/page.js зовёт header() / tabbar() / footer() сам;
//   приложение (index.html): те же строки кладёт scripts/make-shell.mjs между метками <!-- shell:… --> (--check ловит устаревшее).
// Поведение (меню, тема, «в эфире») — js/site/shell-client.js; вид — css/site/shell.css. id и классы старых скриптов — §3.3 плана.
// t(текст) — перевод строки, link(пункт) → { href, hreflang } | null — адрес на языке страницы (null — пункта на этом языке нет).
import { html, attr, join, url } from './html.js';
import { icon } from './icons.js';
import { GROUPS, EXTRA, MORE, TABS, FOOTER, LAW, DOCS, FOLLOW } from './menu.js';
import { YT_SUB_URL, YT_LIVE_URL } from './links.js';

const same = s => s;
const plain = it => ({ href: it.href });
const isHere = (path, href) => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/'));

// Знак сайта: край планеты с маяком. Маяк серый; красный — только когда эфир идёт (html[data-live])
export const mark = () => html`<svg class="n-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path class="n-mark-p" d="M1 25.500C6 20.400 11 18 16 18s10 2.400 15 7.500V32H1z"/><path class="n-mark-m" d="M16 9v9.500"/><circle class="n-mark-g" cx="16" cy="7" r="5.500"/><circle class="n-mark-l" cx="16" cy="7" r="3"/></svg>`;

const badge = (it, app) => (app && it.badge ? (it.badge === 'navNewCount' ? html`<span class="new-count" id="navNewCount" hidden></span>` : html`<span class="chat-badge" id="${it.badge}"></span>`) : '');

function item(it, o, cls = '') {
  const to = o.link(it); if (!to) return '';
  const here = !o.app && !it.ext && isHere(o.path, it.href);
  return html`<a href="${url(to.href)}"${attr('class', [cls, it.cls].filter(Boolean).join(' ') || null)}${attr('hreflang', to.hreflang)}${o.app ? attr('data-route', it.app) : ''}${o.app ? attr('data-server', it.server) : ''}${o.app ? attr('data-tr', !!it.langs && it.langs !== 'spa') : ''}${
    o.app && it.hub === 'on' ? attr('data-hub-nav', true) : ''}${o.app && it.hub === 'alt' ? html` data-hub-alt hidden` : ''}${it.ext ? html` target="_blank" rel="noopener"` : ''}${here ? html` aria-current="page"` : ''}>${
    icon(it.icon)}<span class="n-in"><b>${o.t(it.name)}</b>${it.note ? html`<small>${o.t(it.note)}</small>` : ''}</span>${badge(it, o.app)}</a>`;
}

// «Ещё» в приложении: настройки (js/core/settings.js) и установка (js/features/app.js: установлено — станет «Обновить страницу»)
const APP_MORE = html`
        <button type="button" class="gs-navset">${icon('gear')}<span class="n-in"><b>Настройки</b></span></button>
        <button type="button" class="nav-app" id="navApp" data-app-act="install" data-from="menu" data-app-install hidden>${icon('down')}<span class="n-in"><b>Установить приложение</b></span></button>`;

function group(g, items, o, attrs = '') {
  const list = items.map(it => item(it, o)).filter(String); if (!list.length) return '';
  const on = !o.app && items.some(it => !it.ext && it.href !== '/' && isHere(o.path, it.href));
  return html`<div class="n-group${on ? ' is-on' : ''}${attrs ? ' nav-more' : ''}" data-group="${g.id}">
      <button type="button" class="n-group-b" data-action="nav-group" aria-expanded="false" aria-controls="${attrs || 'n-pop-' + g.id}">${icon(g.icon)}<span>${o.t(g.name)}</span>${icon('down')}</button>
      <div class="n-pop" id="${attrs || 'n-pop-' + g.id}">${join(list, html`
        `)}${attrs && o.app ? APP_MORE : ''}</div>
    </div>`;
}

// Сцена за заголовком: небо и три хребта цвета своей части сайта (css/site/parts.css; у главной и документов её не видно)
export const scene = () => html`<div class="n-scene" aria-hidden="true"><i></i><i></i><i></i></div>`;
export function skipLink(lang, t = same) { return html`<a class="n-skip" href="#n-main">${t('Перейти к содержанию')}</a>`; }

export function header({ path = '/', lang = 'ru', langs = [], app = false, t = same, link = plain } = {}) {
  const o = { path, app, t, link };
  const home = link({ href: '/', langs: 'spa' }) || { href: '/' };
  const right = app ? html`
    <button type="button" class="n-tool site-search-btn" data-action="search" aria-label="Поиск по сайту" title="Поиск по сайту (Ctrl+K или /)">${icon('search')}</button>
    <button type="button" class="n-tool phone-btn" id="phoneBtn" data-action="phone" aria-label="Телефон" title="Телефон: сообщения, звонки, друзья, сообщества">${icon('phone')}<em class="ph-bdg" data-ph-badge="total" hidden></em></button>
    <a id="navGems" class="nav-gems" href="/shop" hidden title="Магазин: кристаллы" aria-label="Магазин кристаллов">${icon('gem')}<b class="js-gems"></b></a>
    <div class="lang-wrap notranslate" id="langWrap" translate="no">
      <button type="button" class="n-tool lang-btn" data-action="lang" aria-label="Язык сайта">${icon('globe')}<span id="langLabel">RU</span></button>
      <div class="lang-dropdown" id="langDropdown">
        <input class="lang-search" type="text" aria-label="Поиск языка" placeholder="Найти язык" data-input="lang-filter">
        <div id="langList"></div>
      </div>
    </div>
    <div class="notif-wrap" id="notifWrap" hidden>
      <button type="button" class="n-tool notif-btn" id="notifBtn" data-action="notif" aria-label="Уведомления" aria-haspopup="true" aria-expanded="false">${icon('bell')}<span class="notif-count" id="notifCount" hidden></span></button>
      <div class="notif-panel" id="notifPanel" role="dialog" aria-label="Уведомления">
        <div class="notif-head"><b>Уведомления</b><button type="button" class="notif-readall" id="notifReadAll" data-action="notif-read">Прочитать все</button></div>
        <div class="notif-list" id="notifList"></div>
      </div>
    </div>
    <button type="button" id="globalAuthBtn" class="n-me global-auth-btn" data-action="auth" title="Войти"><span id="globalAuthIcon">${icon('user')}</span><span id="globalAuthLabel">Войти</span></button>
    <button type="button" class="n-tool n-burger" id="burger" data-action="menu" aria-label="Открыть меню" aria-expanded="false" aria-controls="navLinks">${icon('menu')}</button>`
    : html`
    ${langs.length ? html`<details class="n-langs notranslate" translate="no"><summary class="n-tool lang-btn" aria-label="${t('Язык сайта')}">${icon('globe')}</summary><span class="n-langs-in">${langs.map(l => html`<a class="lang-sw" href="${url(l.href)}" hreflang="${l.hreflang}" lang="${l.code}" data-setlang="${l.code}" title="${l.name}">${l.name}</a>`)}</span></details>` : ''}
    <a class="n-btn is-main n-sub" href="${YT_SUB_URL}" target="_blank" rel="noopener" title="${t('Подписаться на канал — на YouTube')}">${icon('youtube')}<span>${t('Подписаться')}</span></a>
    ${(l => l && html`<a class="n-me" href="${url(l.href)}" data-me>${icon('user')}<span>${t('Войти')}</span></a>`)(link({ href: '/profile', langs: 'spa' }))}
    <a class="n-tool n-burger" href="/sitemap" data-action="menu" role="button" aria-label="${t('Меню')}" aria-expanded="false" aria-controls="navLinks">${icon('menu')}</a>`;
  return html`<header class="n-top${app ? ' is-app' : ''}" id="nav">
  <div class="n-top-in">
    <a class="n-logo nav-logo" href="${url(home.href)}"${attr('hreflang', home.hreflang)} aria-label="${t('dan4ik37 — на главную')}">${mark()}<b lang="en" translate="no">dan4ik<i>37</i></b></a>
    <a class="n-live" href="${YT_LIVE_URL}" target="_blank" rel="noopener" data-live-link><i aria-hidden="true"></i>${t('В эфире')}</a>
    <nav class="n-nav nav-links" id="navLinks" aria-label="${t('Разделы сайта')}">
    <div class="n-nav-h"><b>${t('Меню')}</b><button type="button" class="n-tool" data-action="menu-close" aria-label="${t('Закрыть меню')}">${icon('close')}</button></div>
    ${join(GROUPS.map(g => group(g, g.items, o)), html`
    `)}
    ${group({ id: 'more', name: 'Ещё', icon: 'more' }, MORE, o, 'navMorePanel')}
    <div class="n-extra">${EXTRA.map(it => item(it, o))}</div>
    <button type="button" class="n-theme" data-action="theme">${icon('sun')}${icon('moon')}<span class="n-th-l">${t('Светлая тема')}</span><span class="n-th-d">${t('Тёмная тема')}</span></button>
    </nav>
    <div class="n-tools">${right}
    </div>
  </div>
</header>`;
}

export function tabbar({ path = '/', app = false, t = same, link = plain } = {}) {
  const tab = it => {
    if (!app && it.hub === 'alt') return '';
    const to = link(it); if (!to) return '';
    const here = !app && (isHere(path, it.href) || (it.icon === 'gamepad' && /^\/(games|quiz|play)(\/|$)/.test(path)) || (it.icon === 'video' && /^\/(v|topics?|top|history)(\/|$)/.test(path)));
    return html`<a href="${url(to.href)}" class="n-tab${app ? ' bt-item' : ''}"${attr('hreflang', to.hreflang)}${app ? attr('data-route', it.app) : ''}${app ? attr('data-also', it.also) : ''}${
      app && it.hub === 'on' ? attr('data-hub-nav', true) : ''}${app && it.hub === 'alt' ? html` data-hub-alt hidden` : ''}${here ? html` aria-current="page"` : ''}><span class="n-tab-i">${icon(it.icon)}${
      app && it.dot ? html`<span class="new-dot" id="${it.dot}" hidden></span>` : ''}${app && it.badge ? html`<span class="chat-badge" id="${it.badge}"></span>` : ''}</span><span class="bt-label">${t(it.name)}</span></a>`;
  };
  return html`<nav class="n-tabbar${app ? ' bottom-tabbar' : ''}"${app ? html` id="bottomTabbar"` : ''} aria-label="${t('Главные разделы')}">
  ${join(TABS.map(tab).filter(String), html`
  `)}
  ${app ? html`<button type="button" class="n-tab bt-item" id="btMore" data-action="menu"><span class="n-tab-i">${icon('menu')}</span><span class="bt-label">${t('Ещё')}</span></button>`
    : html`<a class="n-tab" href="/sitemap" data-action="menu" role="button"><span class="n-tab-i">${icon('menu')}</span><span class="bt-label">${t('Ещё')}</span></a>`}
</nav>`;
}

export function footer({ lang = 'ru', app = false, t = same, link = plain, year = 2026 } = {}) {
  const a = it => { const to = link(it); return to ? html`<a href="${url(to.href)}"${attr('hreflang', to.hreflang)}${app ? attr('data-server', it.server) : ''}${app ? attr('data-tr', !!it.langs && it.langs !== 'spa') : ''}>${t(it.name)}</a>` : ''; };
  const law = it => a(it) || html`<a href="${url(it.href)}" hreflang="ru">${t(it.name)}</a>`;   // «кто мы и где данные» — на каждой странице, хоть и по-русски
  const cols = FOOTER.map(c => ({ name: c.name, list: c.items.map(a).filter(String) })).filter(c => c.list.length);
  const foreign = lang !== 'ru';
  return html`<footer class="n-foot n-layer" data-l="4">
  <div class="n-wrap">
    <div class="n-foot-top">
      <div class="n-foot-brand">
        <a class="n-logo" href="/">${mark()}<b lang="en" translate="no">dan4ik<i>37</i></b></a>
        <p>${t('Сайт стримера Денчика: видео, стримы, игры с друзьями и свой игровой движок.')}</p>
        <nav class="n-social" aria-label="${t('Соцсети')}">${FOLLOW.map(s => html`<a href="${s.href}" target="_blank" rel="noopener">${icon(s.icon)}<span${/^[A-Za-z]+$/.test(s.name) ? html` lang="en" translate="no"` : ''}>${t(s.name)}</span></a>`)}</nav>
      </div>
      <div class="n-foot-cols">${cols.map(c => html`
        <nav aria-label="${t(c.name)}"><h2>${t(c.name)}</h2>${c.list}</nav>`)}
      </div>
    </div>
    <nav class="n-foot-law foot-trust footer-trust" aria-label="${t('О сайте')}">${LAW.map(law)}${foreign ? '' : DOCS.map(a)}</nav>
    <div class="n-foot-end">
      <span class="footer-age"><span class="age-mark" title="${t('Сайт для 12+: игры, видео и разделы помечены своей меткой (0+…18+)')}">12+</span> ${t('Игры, видео и разделы помечены своей меткой — от 0+ до 18+')}</span>
      <span>© ${year} dan4ik37 (${foreign ? 'Denchik37' : 'Денчик37'}) · ${t('Все права защищены')} · <a href="mailto:dan4ik37k@gmail.com">dan4ik37k@gmail.com</a></span>
      <button type="button" class="n-theme" data-action="theme">${icon('sun')}${icon('moon')}<span class="n-th-l">${t('Светлая тема')}</span><span class="n-th-d">${t('Тёмная тема')}</span></button>
      ${app ? html`<button type="button" class="d37-secret" data-secret="footer" aria-label="Секретный знак">✦</button>` : ''}
    </div>
    <p class="n-foot-note"${app ? html` data-i18n-note hidden` : ''}>${foreign || app ? t('Правила сайта, политика конфиденциальности, правовые страницы и правила для детей — только на русском языке.') : ''}</p>
  </div>
</footer>`;
}
