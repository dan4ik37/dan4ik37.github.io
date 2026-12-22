// «Что нового» — записи о том, что изменилось на сайте и в движке D37: /news (список), /news/<slug> (запись), /news/rss.xml (RSS).
// Данные — api/_lib/news-posts.js (новая запись — scripts/news-add.py). Всё на сервере: роботу без JS видно всё.
// Реклама (правила 05.11, docs/areas/seo-ads.md): на списке — нет (там только анонсы); на записи — одно место под текстом и только
// если своего текста ≥ ADS_MIN_WORDS слов (как у /v/<id>: тонкая страница — без рекламы). Вернуть «без рекламы везде» — NEWS_ADS = false.
// Вид — образец внутренней страницы нового сайта (docs/SITE_NEXT.md): разметка — js/site/ui.js и html`…` (экранирует сам),
// стили — css/site/read.css, кнопка «Поделиться» и полоска чтения — js/site/read.js (без него страница целая).
import { SITE, esc } from '../yt.js';
import { page } from '../page.js';
import { POSTS, TAGS } from '../news-posts.js';
import { ARTICLES } from '../articles.js';
import { langOf } from '../i18n/langs.js';
import { html, url as href } from '../../../js/site/html.js';
import { pageHead, newsCard, row, more, btn, chip, date } from '../../../js/site/ui.js';

export const NEWS_ADS = true;
export const ADS_MIN_WORDS = 300;   // 18.12 (adscontent2): 150 → 300 — запись короче 300 своих слов без рекламы (AdSense «малоценный контент»)
const AD = '<div data-ad="forum_article" hidden></div>';   // блок «статья» (ads-core.js forum_article): такое же место под своим текстом
const RSS = `<link rel="alternate" type="application/rss+xml" title="dan4ik37 — что нового" href="${SITE}/news/rss.xml">`;

const ruDate = d => date(iso(d));
const iso = d => `${d}T12:00:00+03:00`;   // дата записи — день по МСК
const sorted = () => POSTS.map((p, i) => ({ p, i })).sort((a, b) => (a.p.date < b.p.date ? 1 : a.p.date > b.p.date ? -1 : a.i - b.i)).map(x => x.p);
const textOf = p => [p.lead, ...(p.body || []).flatMap(b => b.p ? [b.p] : b.h ? [b.h] : b.ul ? b.ul : [])].join(' ');
export const wordCount = p => (textOf(p).match(/[\p{L}\p{N}]+/gu) || []).length;
const adsOn = p => NEWS_ADS && wordCount(p) >= ADS_MIN_WORDS;
const abs = src => (/^https?:\/\//.test(src) ? src : SITE + src);
const safeHref = h => (/^\/[\w\-/]*$/.test(h) || /^https:\/\/[\w.-]+\/[\w\-./?=&%#]*$/.test(h) ? h : '/');

const READ_CSS = ['/css/site/read.css'];
const READ_JS = '<script type="module" src="/js/site/read.js"></script>';
const minutes = p => Math.max(1, Math.round(wordCount(p) / 180));
const minText = n => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'минута' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'минуты' : 'минут') + ' чтения';
// обложка 640×360 (scripts/make-covers.py): первая картинка записи; картинки нет — значок
const cover = p => (p.shots?.[0] ? { art: `/img/cover/${p.slug}.webp` } : { icon: p.tag === 'site' ? 'chat' : 'planet' });
const card = (p, o) => newsCard({ href: '/news/' + p.slug, title: p.title, text: p.lead, date: p.date, tag: TAGS[p.tag], ...cover(p) }, o);
// свежие статьи — рядом с новостями: их пишут чаще
const RU = langOf('ru').pack.articles;
const fresh = (n, tag) => ARTICLES.filter(a => RU[a.slug] && (!tag || a.tag === tag)).map((a, i) => ({ a, i }))
  .sort((x, y) => (x.a.date < y.a.date ? 1 : x.a.date > y.a.date ? -1 : x.i - y.i)).slice(0, n)
  .map(({ a }) => newsCard({ href: '/articles/' + a.slug, title: RU[a.slug].title, text: RU[a.slug].lead || RU[a.slug].description, date: a.date, tag: 'Статья', ...cover(a) }));

const slugOf = i => 'chast-' + (i + 1);
function bodyHtml(blocks) {
  let h = 0;
  return html`${(blocks || []).map(b => (b.h ? html`<h2 class="n-h2" id="${slugOf(h++)}">${b.h}</h2>
    ` : b.ul ? html`<ul>${b.ul.map(x => html`<li>${x}</li>`)}</ul>
    ` : b.p ? html`<p>${b.p}</p>
    ` : ''))}`;
}
const shotHtml = (s, first) => html`<figure class="rd-shot"><img src="${href(s.src)}" width="${+s.w || 1280}" height="${+s.h || 720}" alt="${s.alt || ''}"${first ? html` fetchpriority="high"` : html` loading="lazy"`} decoding="async">${s.cap ? html`<figcaption>${s.cap}</figcaption>` : ''}</figure>
    `;

function listPage(res){
  const url = `${SITE}/news`, list = sorted(), [top, ...rest] = list;
  const ld = { '@context': 'https://schema.org', '@type': 'Blog', name: 'Что нового на dan4ik37', url, inLanguage: 'ru',
    blogPost: list.map(p => ({ '@type': 'BlogPosting', headline: p.title, url: `${url}/${p.slug}`, datePublished: iso(p.date) })) };
  const body = String(html`
<main class="n-main">
<div class="n-wrap">
  ${pageHead({ crumbs: [['/', 'Главная'], [null, 'Что нового']], title: 'Что нового на сайте и в движке D37',
    lead: 'Здесь — записи о том, что изменилось: новые выпуски нашего движка D37 (на нём сделана игра в разделе «Играть»), форум, чат и другие разделы сайта. В каждой записи — что сделано, снимки из игры и что пока работает слабо. Новые записи — сверху.',
    actions: [chip({ text: 'RSS', href: '/news/rss.xml', icon: 'news' }), chip({ text: 'Играть', href: '/hub', icon: 'gamepad' }), chip({ text: 'Рассказать об идее', href: '/ideas', icon: 'bulb' })] })}
  ${top ? html`<div class="rd-top">${card(top, { big: true, eager: true })}</div>` : ''}
  <ul class="n-grid rd-list">${rest.map(p => html`<li>${card(p)}</li>
  `)}</ul>
</div>
<section class="n-layer" data-l="1"><div class="n-wrap n-sec">
  ${row({ title: 'Свежие статьи', lead: 'Длиннее и подробнее: как устроен движок и как играть в наши игры.', more: { text: 'Все статьи', href: '/articles' }, cols: 3, items: fresh(3) })}
</div></section>
</main>`);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(page({
    title: 'Что нового — выпуски движка D37 и обновления сайта | dan4ik37',
    description: 'Записи об обновлениях сайта dan4ik37: выпуски собственного движка D37 со снимками из игры, форум, чат и другие разделы — что сделано и что пока слабо.',
    url, image: abs(list.find(p => p.shots?.length)?.shots[0].src || '/og-image.jpg'), ld, body, styles: READ_CSS, noAds: true, head: RSS,
  }));
}

function postPage(res, p){
  const list = sorted(), k = list.indexOf(p), newer = list[k - 1], older = list[k + 1];
  const url = `${SITE}/news/${p.slug}`, ads = adsOn(p);
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.lead, url, mainEntityOfPage: url,
    datePublished: iso(p.date), dateModified: iso(p.date), inLanguage: 'ru',
    ...(p.shots?.length ? { image: p.shots.map(s => abs(s.src)) } : {}),
    author: { '@type': 'Person', name: 'dan4ik37', url: SITE + '/about' }, publisher: { '@type': 'Organization', name: 'dan4ik37', url: SITE + '/', logo: { '@type': 'ImageObject', url: SITE + '/icon-512.png' } } };
  const shots = p.shots || [], parts = (p.body || []).filter(b => b.h).map(b => b.h);
  const step = (q, word, cls) => (q ? html`<a class="n-card rd-step${cls}" href="/news/${q.slug}"><span class="n-cm">${word}</span><span class="n-ct">${q.title}</span></a>` : '');
  const top = html`
<main class="n-main">
<article class="n-read rd">
  <div class="rd-bar" id="rdBar" aria-hidden="true"><i></i></div>
  ${pageHead({ crumbs: [['/', 'Главная'], ['/news', 'Что нового'], [null, p.title]],
    over: html`<time datetime="${p.date}">${ruDate(p.date)}</time>${TAGS[p.tag] ? html`<span>${TAGS[p.tag]}</span>` : ''}<span>${minText(minutes(p))}</span>`,
    title: p.title, lead: p.lead })}
  ${shots[0] ? shotHtml(shots[0], true) : ''}
  ${parts.length > 2 ? html`<nav class="rd-toc" aria-label="Содержание"><b>В этой записи</b><ol>${parts.map((h, i) => html`<li><a href="#${slugOf(i)}">${h}</a></li>`)}</ol></nav>` : ''}
  <div class="rd-body">
    ${bodyHtml(p.body)}</div>
  ${shots.length > 1 ? html`<div class="rd-shots">${shots.slice(1).map(s => shotHtml(s, false))}</div>` : ''}
  <div class="n-btns rd-links">${(p.links || []).map(([h, t]) => btn({ text: t, href: safeHref(h) }))}${btn({ text: 'Поделиться', action: 'share', kind: 'quiet', icon: 'share', attrs: { hidden: true } })}</div>
</article>`;
  const end = html`
<div class="n-read"><nav class="rd-steps" aria-label="Соседние записи">${step(newer, 'Позже', '')}${step(older, 'Раньше', '')}</nav>
  ${more({ text: 'Все записи «Что нового»', href: '/news' })}</div>
<section class="n-layer rd-more" data-l="1"><div class="n-wrap n-sec">
  ${row({ title: p.tag === 'engine' ? 'Подробнее о движке' : 'Ещё почитать', more: { text: 'Все статьи', href: '/articles' }, cols: 3, items: fresh(3, p.tag === 'engine' ? 'engine' : 'community') })}
</div></section>
</main>
`;
  // место рекламы — то же, что было: одно, сразу под текстом записи
  const body = String(top) + (ads ? `<div class="n-read">${AD}</div>` : '') + String(end) + READ_JS;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(page({
    title: `${p.title} | dan4ik37`, description: p.lead, url, image: abs(shots[0]?.src || '/og-image.jpg'),
    ld, body, styles: READ_CSS, ogType: 'article', noAds: !ads, head: RSS,
  }));
}

function rss(res){
  const list = sorted().slice(0, 30);
  const x = s => esc(s);
  const items = list.map(p => `<item><title>${x(p.title)}</title><link>${SITE}/news/${x(p.slug)}</link><guid isPermaLink="true">${SITE}/news/${x(p.slug)}</guid>`
    + `<pubDate>${new Date(iso(p.date)).toUTCString()}</pubDate><category>${x(TAGS[p.tag] || '')}</category><description>${x(p.lead)}</description>`
    + (p.shots?.[0] ? `<enclosure url="${x(abs(p.shots[0].src))}" type="image/webp" length="0"/>` : '') + '</item>').join('\n');
  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>dan4ik37 — что нового</title><link>${SITE}/news</link><language>ru</language>
<description>Выпуски движка D37 и обновления сайта dan4ik37</description>
<atom:link href="${SITE}/news/rss.xml" rel="self" type="application/rss+xml"/>
${list[0] ? `<lastBuildDate>${new Date(iso(list[0].date)).toUTCString()}</lastBuildDate>` : ''}
${items}
</channel></rss>
`);
}

function notFound(res){
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=600');
  res.status(404).send(page({ title: 'Запись не найдена | dan4ik37', url: '', noindex: true, styles: READ_CSS,
    body: String(html`<main class="n-main"><div class="n-read">${pageHead({ crumbs: [['/', 'Главная'], ['/news', 'Что нового'], [null, 'Записи нет']], title: 'Такой записи нет',
      lead: 'Возможно, адрес изменился. Загляни в общий список: новые записи сверху.', actions: [btn({ text: 'Все записи «Что нового»', href: '/news', kind: 'main' })] })}</div></main>`) }));
}

// Для карты сайта (api/sitemap.js)
export const newsUrls = () => sorted().map(p => ({ path: '/news/' + p.slug, date: p.date }));

export default function handler(req, res){
  if (req.query.rss) return rss(res);
  const slug = String(req.query.slug || '');
  if (!slug) return listPage(res);
  const p = POSTS.find(x => x.slug === slug);
  return p ? postPage(res, p) : notFound(res);
}
