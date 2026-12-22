// Статьи — /articles (список), /articles/<slug> (статья по-русски), /<lang>/articles[/<slug>] — другие языки.
// Факты статьи (адрес, даты, снимки, ссылки) — api/_lib/articles.js; слова — api/_lib/i18n/<lang>/a-<slug>.js; языки — i18n/langs.js.
// hreflang в обе стороны + x-default, переключатель языка, <html lang>, og:locale — из списка языков (добавить язык: docs/I18N.md).
// Реклама: одно место под текстом, только если язык поддерживается AdSense (LANGS[].ads) и своего текста ≥ ADS_MIN_WORDS слов;
// на списках статей и 404 — нет. Откат «без рекламы в статьях» — ARTICLES_ADS = false. Чужого текста здесь нет: всё через esc().
import { SITE, esc } from '../yt.js';
import { page } from '../page.js';
import { ARTICLES, ARTICLE_TAGS } from '../articles.js';
import { LANGS, DEFAULT_LANG, langOf, prefix, t } from '../i18n/langs.js';

export const ARTICLES_ADS = true;
export const ADS_MIN_WORDS = 300;
const AD = '<div data-ad="forum_article" hidden></div>';

const textOf = a => [a.title, a.lead, ...(a.body || []).flatMap(b => b.p ? [b.p] : b.h ? [b.h] : b.tip ? [b.tip] : b.ul || b.ol || (b.table ? b.table.flat() : []))].join(' ');
export const wordCount = a => (textOf(a).match(/[\p{L}\p{N}]+/gu) || []).length;
// статья на языке: { meta, a } или null
// Выпуск по языкам (18.12, критик adscontent2): у статьи может быть pub: { en: 'ГГГГ-ММ-ДД', … } — до этого дня (время Алматы)
// версии на этом языке нет нигде: ни страницы, ни hreflang, ни карты сайта, ни ссылок. С этого дня она появляется сама, с этой
// датой публикации. Будущих дат на видимых страницах не бывает. ARTICLES_TODAY (ГГГГ-ММ-ДД) — подмена «сегодня» для тестов.
export const today = () => (/^\d{4}-\d{2}-\d{2}$/.test(process.env.ARTICLES_TODAY || '') ? process.env.ARTICLES_TODAY : new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10));
const META = new Map(ARTICLES.map(m => [m.slug, m]));
export const pubDate = (m, code) => (code !== DEFAULT_LANG && m?.pub?.[code]) || m?.date || '';
export const textFor = (code, slug) => { const a = langOf(code)?.pack?.articles?.[slug]; return a && pubDate(META.get(slug), code) <= today() ? a : null; };
export const langsFor = slug => LANGS.filter(l => textFor(l.code, slug));
export const pathOf = (code, slug) => `${prefix(code)}/articles${slug ? '/' + slug : ''}`;
const listFor = code => ARTICLES.filter(m => textFor(code, m.slug)).sort((x, y) => { const a = pubDate(x, code), b = pubDate(y, code); return a < b ? 1 : a > b ? -1 : 0; });
const abs = src => (/^https?:\/\//.test(src) ? src : SITE + src);
const safeHref = h => (/^\/[\w\-/#]*$/.test(h) || /^https:\/\/[\w.-]+\/[\w\-./?=&%#@]*$/.test(h) ? h : '/');
// ссылка на другую статью ведёт на её версию на языке страницы, если она есть (иначе — на русскую)
const localHref = (code, h) => { const m = /^\/articles\/([a-z0-9-]+)$/.exec(h); return m && textFor(code, m[1]) ? pathOf(code, m[1]) : h; };
const isoDay = d => `${d}T12:00:00+05:00`;
// дата словами: Intl знает все языки списка; если нет — ГГГГ-ММ-ДД
function dateText(code, d){
  try { return new Intl.DateTimeFormat(langOf(code)?.hreflang || code, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z')); }
  catch (e) { return d; }
}
const readMin = a => Math.max(2, Math.round(wordCount(a) / 180));

// <link rel=alternate hreflang> для набора языков (каждая версия ссылается на все, включая себя) + x-default (язык по умолчанию)
export function hreflangLinks(slug, codes){
  const out = codes.map(c => `<link rel="alternate" hreflang="${esc(langOf(c).hreflang)}" href="${esc(SITE + pathOf(c, slug))}">`);
  const def = codes.includes(DEFAULT_LANG) ? DEFAULT_LANG : codes[0];
  if (def) out.push(`<link rel="alternate" hreflang="x-default" href="${esc(SITE + pathOf(def, slug))}">`);
  return out.join('\n');
}
function switcher(code, slug, codes){
  if (codes.length < 2) return '';
  return `<nav class="ar-langs" aria-label="${esc(t(code, 'lang.switch'))}">${codes.map(c => c === code
    ? `<span aria-current="true" lang="${esc(c)}">${esc(langOf(c).name)}</span>`
    : `<a href="${esc(pathOf(c, slug))}" hreflang="${esc(langOf(c).hreflang)}" lang="${esc(c)}">${esc(langOf(c).name)}</a>`).join('')}</nav>`;
}

const shotHtml = (m, s, first) => `<figure class="ar-shot"><img src="${esc(m.src)}" width="${+m.w || 1280}" height="${+m.h || 720}" alt="${esc(s?.alt || '')}"${first ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">${s?.cap ? `<figcaption>${esc(s.cap)}</figcaption>` : ''}</figure>`;
// текст уже прошёл esc(); ссылкой становится только приглашение в Discord сайта (один точный адрес), больше ничего
export const DISCORD = 'https://discord.gg/Z2Thp46WvR';
const linkify = html => html.split(DISCORD).join(`<a href="${DISCORD}" target="_blank" rel="noopener">${DISCORD.replace('https://', '')}</a>`);
function bodyHtml(meta, a){
  const used = new Set();
  const html = (a.body || []).map(b => {
    if (b.h) return `<h2>${esc(b.h)}</h2>`;
    if (b.p) return `<p>${linkify(esc(b.p))}</p>`;
    if (b.tip) return `<p class="ar-tip">${linkify(esc(b.tip))}</p>`;
    if (b.ul) return `<ul>${b.ul.map(x => `<li>${linkify(esc(x))}</li>`).join('')}</ul>`;
    if (b.ol) return `<ol>${b.ol.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
    if (b.table) { const [head, ...rows] = b.table; return `<div class="ar-tw"><table><thead><tr>${head.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
    if (Number.isInteger(b.img) && meta.shots?.[b.img]) { used.add(b.img); return shotHtml(meta.shots[b.img], a.shots?.[b.img], false); }
    return '';
  }).join('\n');
  return { html, used };
}
const tagHtml = (code, tag) => ARTICLE_TAGS.includes(tag) ? `<span class="ar-tag ar-${esc(tag)}">${esc(t(code, 'tag.' + tag))}</span>` : '';
const crumbs = (code, title) => `<nav class="crumbs"><a href="${code === DEFAULT_LANG ? '/' : esc(pathOf(code, ''))}">${esc(t(code, 'nav.home'))}</a> › ${title ? `<a href="${esc(pathOf(code, ''))}">${esc(t(code, 'articles.title'))}</a> › <span>${esc(title)}</span>` : `<span>${esc(t(code, 'articles.title'))}</span>`}</nav>`;
const send = (res, code, html) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', code === 200 ? 'public, s-maxage=3600, stale-while-revalidate=86400' : 'public, s-maxage=600');
  res.status(code).send(html);
};
const AUTHOR = { '@type': 'Person', '@id': SITE + '/#person', name: 'dan4ik37', url: SITE + '/about' };
const PUBLISHER = { '@type': 'Organization', '@id': SITE + '/#org', name: 'dan4ik37', url: SITE + '/', logo: { '@type': 'ImageObject', url: SITE + '/icon-512.png' } };

function hubPage(res, code){
  const L = langOf(code), list = listFor(code), url = SITE + pathOf(code, '');
  const codes = LANGS.filter(l => listFor(l.code).length).map(l => l.code);
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: t(code, 'articles.title'), url, inLanguage: L.hreflang,
    hasPart: list.map(m => ({ '@type': 'Article', headline: textFor(code, m.slug).title, url: SITE + pathOf(code, m.slug), datePublished: isoDay(pubDate(m, code)) })) };
  const groups = ARTICLE_TAGS.map(tag => [tag, list.filter(m => m.tag === tag)]).filter(([, l]) => l.length);
  // статьи, которых на этом языке нет (18.12, координатор): видны только отдельным блоком «пока только на русском» и с пометкой
  // «на русском» на языке страницы на каждой карточке; ссылка — на русский оригинал (lang="ru", hreflang="ru"). Без пометки — никогда.
  const ruOnly = code === DEFAULT_LANG ? [] : listFor(DEFAULT_LANG).filter(m => !textFor(code, m.slug));
  const ruBadge = `<span class="ar-ru" lang="${esc(L.hreflang)}">${esc(t(code, 'lang.ruBadge'))}</span>`;
  const body = `
<main class="wrap ar-hub" lang="${esc(L.hreflang)}">
  ${crumbs(code, '')}
  ${switcher(code, '', codes)}
  <h1>${esc(t(code, 'articles.h1'))}</h1>
  ${String(t(code, 'articles.intro')).split('\n\n').map(p => `<p class="ar-intro">${esc(p)}</p>`).join('')}
  ${groups.map(([tag, l]) => `<section class="ar-group"><h2>${esc(t(code, 'tag.' + tag))}</h2><ul class="ar-list">${l.map(m => { const a = textFor(code, m.slug); return `
    <li><a class="ar-card" href="${esc(pathOf(code, m.slug))}">
      ${m.shots?.[0] ? `<img src="${esc(m.shots[0].src)}" width="320" height="180" alt="" loading="lazy" decoding="async">` : ''}
      <span class="ar-meta"><time datetime="${esc(pubDate(m, code))}">${esc(dateText(code, pubDate(m, code)))}</time> · ${esc(t(code, 'read.min').replace('{n}', readMin(a)))}</span>
      <b>${esc(a.title)}</b><span class="ar-lead">${esc(a.lead)}</span></a></li>`; }).join('')}</ul></section>`).join('')}
  ${ruOnly.length ? `<section class="ar-group ar-ruonly"><h2>${esc(t(code, 'articles.ruOnly'))}</h2><ul class="ar-list">${ruOnly.map(m => { const a = textFor(DEFAULT_LANG, m.slug); return `
    <li><a class="ar-card" href="${esc(pathOf(DEFAULT_LANG, m.slug))}" hreflang="ru">
      <span class="ar-meta">${ruBadge}<time datetime="${esc(pubDate(m, DEFAULT_LANG))}">${esc(dateText(code, pubDate(m, DEFAULT_LANG)))}</time></span>
      <b lang="ru">${esc(a.title)}</b></a></li>`; }).join('')}</ul></section>` : ''}
  <p class="ar-note">${esc(t(code, 'articles.note'))}</p>
</main>`;
  send(res, 200, page({ lang: code, head: list.length ? hreflangLinks('', codes) : '', noindex: !list.length,
    title: t(code, 'articles.metaTitle'), description: t(code, 'articles.metaDesc'), url,
    image: abs((list[0] || ruOnly[0])?.shots?.[0]?.src || '/og-image.jpg'), ld, body, css: CSS, noAds: true }));
}

function articlePage(res, code, meta){
  const L = langOf(code), a = textFor(code, meta.slug), url = SITE + pathOf(code, meta.slug);
  const codes = langsFor(meta.slug).map(l => l.code);
  const words = wordCount(a), ads = ARTICLES_ADS && L.ads && words >= ADS_MIN_WORDS;
  const pd = pubDate(meta, code), upd = meta.updated && meta.updated > pd ? meta.updated : pd;
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.lead, url, mainEntityOfPage: url,
    datePublished: isoDay(pd), dateModified: isoDay(upd), inLanguage: L.hreflang, wordCount: words,
    ...(meta.shots?.length ? { image: meta.shots.map(s => abs(s.src)) } : {}), author: AUTHOR, publisher: PUBLISHER };
  const { html, used } = bodyHtml(meta, a);
  const shots = meta.shots || [];
  const rel = (meta.related || []).filter(s => textFor(code, s));
  const body = `
<main class="wrap ar-post" lang="${esc(L.hreflang)}">
  ${crumbs(code, a.title)}
  ${switcher(code, meta.slug, codes)}
  <article>
    <p class="ar-meta">${tagHtml(code, meta.tag)}<span>${esc(t(code, 'by'))} <a href="/about" rel="author">dan4ik37</a></span><span>${esc(t(code, 'published'))} <time datetime="${esc(pd)}">${esc(dateText(code, pd))}</time></span>${upd !== pd ? `<span>${esc(t(code, 'updated'))} <time datetime="${esc(upd)}">${esc(dateText(code, upd))}</time></span>` : ''}<span>${esc(t(code, 'read.min').replace('{n}', readMin(a)))}</span></p>
    <h1>${esc(a.title)}</h1>
    <p class="ar-leadp">${esc(a.lead)}</p>
    ${shots[0] && !used.has(0) ? shotHtml(shots[0], a.shots?.[0], true) : ''}
    <div class="ar-body">${html}</div>
    ${shots.map((s, i) => (i === 0 || used.has(i)) ? '' : shotHtml(s, a.shots?.[i], false)).join('')}
    ${(meta.links || []).length ? `<p class="ar-links">${meta.links.map((h, i) => `<a href="${esc(localHref(code, safeHref(h)))}"${/^https:/.test(h) ? ' target="_blank" rel="noopener"' : ''}>${esc(a.links?.[i] || h)} →</a>`).join('')}</p>` : ''}
    <p class="ar-basis">${esc(t(code, 'basis'))}</p>
  </article>
  ${ads ? AD : ''}
  ${rel.length ? `<section class="ar-rel"><h2>${esc(t(code, 'related'))}</h2><ul class="ar-list">${rel.map(s => { const m = ARTICLES.find(x => x.slug === s), r = textFor(code, s); return `<li><a class="ar-card" href="${esc(pathOf(code, s))}"><b>${esc(r.title)}</b><span class="ar-lead">${esc(r.lead)}</span></a></li>`; }).join('')}</ul></section>` : ''}
  <p class="ar-all"><a href="${esc(pathOf(code, ''))}">${esc(t(code, 'articles.all'))}</a></p>
</main>`;
  send(res, 200, page({ lang: code, head: hreflangLinks(meta.slug, codes),
    title: `${a.title} | dan4ik37`, description: a.lead, url, image: abs(shots[0]?.src || '/og-image.jpg'),
    ld, body, css: CSS, ogType: 'article', noAds: !ads }));
}

function notFound(res, code){
  const c = langOf(code) ? code : DEFAULT_LANG;
  send(res, 404, page({ lang: c, title: `${t(c, 'nf.title')} | dan4ik37`, url: '', noindex: true, css: CSS,
    body: `<main class="wrap"><h1>${esc(t(c, 'nf.title'))}</h1><p class="ar-intro">${esc(t(c, 'nf.text'))} <a href="${esc(pathOf(c, ''))}">${esc(t(c, 'articles.all'))}</a></p>
    <p class="ar-intro">${LANGS.filter(l => listFor(l.code).length).map(l => `<a href="${esc(pathOf(l.code, ''))}" lang="${esc(l.code)}">${esc(l.name)}</a>`).join(' · ')}</p></main>` }));
}

// для карты сайта (api/sitemap.js): каждая страница со всеми своими языковыми версиями
export function articleSitemap(){
  const hubCodes = LANGS.filter(l => listFor(l.code).length).map(l => l.code);
  const out = hubCodes.map(c => ({ path: pathOf(c, ''), date: pubDate(listFor(c)[0], c), alts: hubCodes.map(x => [langOf(x).hreflang, pathOf(x, '')]) }));
  for (const m of ARTICLES) {
    const codes = langsFor(m.slug).map(l => l.code);
    for (const c of codes) out.push({ path: pathOf(c, m.slug), date: (m.updated && m.updated > pubDate(m, c) ? m.updated : pubDate(m, c)), alts: codes.map(x => [langOf(x).hreflang, pathOf(x, m.slug)]) });
  }
  return out;
}

export default function handler(req, res){
  const code = String(req.query.lang || DEFAULT_LANG);
  // /ru/articles… — у языка по умолчанию нет приставки: 404 (тот же текст живёт по адресу без /ru)
  if (!langOf(code) || (req.query.lang && code === DEFAULT_LANG)) return notFound(res, DEFAULT_LANG);
  const slug = String(req.query.slug || '');
  if (!slug) return listFor(code).length || listFor(DEFAULT_LANG).length ? hubPage(res, code) : notFound(res, code);   // язык без своих статей — список «на русском» (noindex), не 404: на него ведут шапка и подвал
  const meta = ARTICLES.find(m => m.slug === slug);
  return meta && textFor(code, slug) ? articlePage(res, code, meta) : notFound(res, code);
}

const CSS = `
.crumbs{font-size:.78rem;color:var(--muted);margin-bottom:1rem}
.crumbs a{text-decoration:none}
.ar-langs{display:flex;flex-wrap:wrap;gap:.4rem;margin:-.3rem 0 1rem;font-size:.8rem}
.ar-langs a,.ar-langs span{padding:.25rem .65rem;border-radius:999px;border:1px solid var(--line);text-decoration:none;color:var(--text);min-height:32px;display:inline-flex;align-items:center}
.ar-langs span{background:rgba(var(--fg-rgb),.08);font-weight:700}
.ar-intro{margin-top:.8rem;max-width:820px;color:rgba(var(--text-rgb),.88);font-size:.95rem;line-height:1.6}
.ar-intro a,.ar-body a,.ar-all a,.ar-meta a{color:var(--link)}
.ar-group{margin-top:1.6rem}
.ar-group h2,.ar-rel h2{font-size:1.1rem}
.ar-list{list-style:none;padding:0;margin-top:.8rem;display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:.9rem}
.ar-card{display:flex;flex-direction:column;gap:.45rem;height:100%;padding:.8rem;border-radius:16px;background:var(--card);border:1px solid var(--line);color:var(--text);text-decoration:none}
.ar-card img{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:10px;background:rgba(var(--fg-rgb),.05)}
.ar-card b{font-size:1rem;line-height:1.3}
.ar-lead{font-size:.84rem;color:rgba(var(--text-rgb),.78)}
.ar-meta{display:flex;flex-wrap:wrap;gap:.35rem .8rem;align-items:center;font-size:.75rem;color:var(--muted)}
.ar-ru{padding:.1rem .5rem;border-radius:999px;background:rgba(var(--fg-rgb),.1);font-weight:700;color:var(--text)}
.ar-tag{padding:.1rem .5rem;border-radius:999px;border:1px solid var(--line);font-weight:700}
.ar-engine{color:#3d9be0}.ar-guide{color:#2ea36b}.ar-studio{color:#c77a1f}.ar-community{color:#b35bd6}
.ar-post article{max-width:820px}
.ar-post h1{margin-top:.5rem;line-height:1.2}
.ar-leadp{margin-top:.7rem;font-size:1.04rem;line-height:1.55;color:rgba(var(--text-rgb),.94)}
.ar-shot{margin:1.2rem 0}
.ar-shot img{display:block;width:100%;height:auto;border-radius:14px;border:1px solid var(--line)}
.ar-shot figcaption{margin-top:.4rem;font-size:.8rem;color:var(--muted)}
.ar-body h2{margin-top:1.6rem;font-size:1.18rem}
.ar-body p{margin-top:.75rem;font-size:.97rem;line-height:1.65;color:rgba(var(--text-rgb),.92)}
.ar-body ul,.ar-body ol{margin-top:.6rem;padding-left:1.3rem;display:flex;flex-direction:column;gap:.4rem;font-size:.95rem;line-height:1.55;color:rgba(var(--text-rgb),.92)}
.ar-tip{padding:.7rem .9rem;border-left:4px solid #2ea36b;background:rgba(46,163,107,.09);border-radius:0 10px 10px 0}
.ar-tw{overflow-x:auto;margin-top:.8rem}
.ar-tw table{border-collapse:collapse;font-size:.88rem;min-width:100%}
.ar-tw th,.ar-tw td{border:1px solid var(--line);padding:.4rem .6rem;text-align:left;vertical-align:top}
.ar-tw th{background:rgba(var(--fg-rgb),.06)}
.ar-links{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1.4rem}
.ar-links a{display:inline-flex;align-items:center;min-height:40px;padding:.45rem .9rem;border-radius:10px;border:1px solid var(--line);background:rgba(var(--fg-rgb),.04);text-decoration:none;font-weight:700;font-size:.85rem;color:var(--link)}
.ar-basis{margin-top:1.2rem;font-size:.8rem;color:var(--muted)}
.ar-note{margin-top:1.6rem;font-size:.82rem;color:var(--muted);max-width:820px}
.ar-rel{margin-top:1.8rem;max-width:820px}
.ar-all{margin-top:1rem;font-size:.88rem}
`;
