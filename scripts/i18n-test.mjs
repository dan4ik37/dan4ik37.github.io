// Статьи и языки (R-LATE-1214-07) без сети: api/_lib/i18n/langs.js + api/_lib/articles.js + api/_lib/routes/articles.js.
// Проверяет каждый язык и каждую статью: структура текста совпадает с фактами (снимки, ссылки), снимки есть и < 200 КБ, страницы 200,
// hreflang в обе стороны + x-default, переключатель языка, <html lang>, og:locale, нет рекламы на языке без AdSense и на коротких
// текстах, 404 для чужого языка / неизвестной статьи, «у языка по умолчанию нет приставки», запасные строки интерфейса, карта сайта
// с xhtml:link, rewrites vercel.json, чужой текст только через esc(). Запуск из корня сайта: node scripts/i18n-test.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (c) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } };
const imp = f => import(pathToFileURL(path.join(ROOT, f)).href);

const { LANGS, DEFAULT_LANG, t, langOf } = await imp('api/_lib/i18n/langs.js');
const { ARTICLES, ARTICLE_TAGS } = await imp('api/_lib/articles.js');
const A = await imp('api/_lib/routes/articles.js');
const call = async query => {
  const r = { code: 0, headers: {}, body: '' };
  const res = { setHeader: (k, v) => { r.headers[k.toLowerCase()] = v; }, status(c) { r.code = c; return res; }, send(b) { r.body = String(b); return res; } };
  await A.default({ query }, res);
  return r;
};
const SITE = 'https://www.dan4ik37.com';

// ── список языков ──
ok(LANGS.some(l => l.code === DEFAULT_LANG), 'default language in list');
ok(new Set(LANGS.map(l => l.code)).size === LANGS.length, 'language codes unique');
for (const L of LANGS) {
  ok(/^[a-z]{2}$/.test(L.code) && L.name && /^[a-z]{2}(-[A-Z]{2})?$/.test(L.hreflang) && /^[a-z]{2}_[A-Z]{2}$/.test(L.locale), 'language fields', L.code);
  ok(L.pack && typeof L.pack.ui === 'object' && typeof L.pack.articles === 'object', 'language pack shape', L.code);
  ok(fs.existsSync(path.join(ROOT, 'api/_lib/i18n', L.code, 'ui.js')), 'language folder with ui.js', L.code);
}
ok(langOf('kk').ads === false, 'kk: no Google ads (not an AdSense language)');
// запасные строки: ключ из ru, которого нет в другом языке, берётся из en/ru, а не показывается как ключ
const keys = Object.keys(langOf(DEFAULT_LANG).pack.ui);
for (const L of LANGS) for (const k of keys) ok(t(L.code, k) !== k, 'ui string resolves (own or fallback)', [L.code, k]);
ok(t('xx', 'articles.title') === langOf('en').pack.ui['articles.title'], 'unknown language falls back to English');

// ── факты статей ──
const slugs = new Set();
for (const m of ARTICLES) {
  ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(m.slug) && !slugs.has(m.slug), 'slug format + unique', m.slug); slugs.add(m.slug);
  ok(/^20\d\d-\d\d-\d\d$/.test(m.date) && !isNaN(Date.parse(m.date)), 'date', m.slug);
  ok(ARTICLE_TAGS.includes(m.tag), 'tag', m.slug);
  for (const s of m.shots || []) {
    const f = path.join(ROOT, s.src.replace(/^\//, ''));
    ok(/^\/img\/articles\/[a-z0-9-]+\.webp$/.test(s.src) && fs.existsSync(f), 'shot exists', s.src);
    ok(fs.existsSync(f) && fs.statSync(f).size < 200 * 1024, 'shot < 200 KB', s.src);
  }
  for (const h of m.links || []) ok(/^\/[\w\-/#]*$/.test(h) || /^https:\/\//.test(h), 'link local or https', [m.slug, h]);
  for (const h of (m.links || []).filter(h => h.startsWith('/articles/'))) ok(slugs.has(h.slice(10)) || ARTICLES.some(x => '/articles/' + x.slug === h), 'article link alive', h);
  for (const r of m.related || []) ok(ARTICLES.some(x => x.slug === r), 'related exists', [m.slug, r]);
  ok(langOf(DEFAULT_LANG).pack.articles[m.slug], 'every article exists in the default language', m.slug);
}

// ── тексты по языкам ──
for (const L of LANGS) for (const [slug, a] of Object.entries(L.pack.articles)) {
  const m = ARTICLES.find(x => x.slug === slug), id = L.code + ':' + slug;
  ok(m, 'text has facts in articles.js', id);
  if (!m) continue;
  ok(typeof a.title === 'string' && a.title.length >= 20 && a.title.length <= 140, 'title length', [id, a.title?.length]);
  ok(typeof a.lead === 'string' && a.lead.length >= 80 && a.lead.length <= 420, 'lead length', [id, a.lead?.length]);
  ok((a.shots || []).length === (m.shots || []).length && a.shots.every(s => s.alt && s.alt.length >= 10 && s.cap), 'shot texts match pictures', id);
  ok((a.links || []).length === (m.links || []).length, 'link labels match links', id);
  ok(Array.isArray(a.body) && a.body.every(b => ['h', 'p', 'tip'].some(k => typeof b[k] === 'string') || Array.isArray(b.ul) || Array.isArray(b.ol) || (Array.isArray(b.table) && b.table.every(r => r.length === b.table[0].length)) || (Number.isInteger(b.img) && b.img < (m.shots || []).length)), 'body blocks valid', id);
  const w = A.wordCount(a);
  ok(w >= 400, 'article is long-form (>= 400 words)', [id, w]);
  // текст статьи на нужном языке: доля кириллицы/латиницы
  const txt = [a.title, a.lead, ...a.body.flatMap(b => b.p ? [b.p] : [])].join(' ');
  const cyr = (txt.match(/[а-яёәғқңөұүһіїєґ]/gi) || []).length, lat = (txt.match(/[a-z]/gi) || []).length;
  ok(L.code === 'en' ? lat > cyr * 3 : cyr > lat, 'text script matches language', [id, cyr, lat]);
  if (L.code === 'kk') ok(/[әғқңөұүһі]/i.test(txt), 'kk text has Kazakh letters', id);
  if (L.code === 'uk') ok(/[їєґі]/i.test(txt), 'uk text has Ukrainian letters', id);
}

// ── страницы ──
const pathOf = (c, s) => (c === DEFAULT_LANG ? '' : '/' + c) + '/articles' + (s ? '/' + s : '');
for (const L of LANGS) {
  const q = L.code === DEFAULT_LANG ? {} : { lang: L.code };
  const own = Object.keys(L.pack.articles);
  const H = await call(q);
  if (!own.length) { ok(H.code === 404, 'empty language: hub 404', L.code); continue; }
  ok(H.code === 200, 'hub 200', L.code);
  ok(H.body.includes(`<html lang="${L.hreflang}"`), 'hub html lang', L.code);
  ok(H.body.includes(`og:locale" content="${L.locale}"`), 'hub og:locale', L.code);
  ok(!/adsbygoogle\.js/.test(H.body) && !/data-ad=/.test(H.body), 'hub has no ads', L.code);
  ok(own.every(s => H.body.includes(`href="${pathOf(L.code, s)}"`)), 'hub links every own article', L.code);
  ok(H.body.includes(`rel="canonical" href="${SITE}${pathOf(L.code, '')}"`), 'hub canonical', L.code);
  for (const slug of own) {
    const r = await call({ ...q, slug }), id = L.code + ':' + slug;
    ok(r.code === 200, 'article 200', id);
    ok(r.body.includes(`<html lang="${L.hreflang}"`), 'html lang', id);
    ok(r.body.includes(`rel="canonical" href="${SITE}${pathOf(L.code, slug)}"`), 'canonical self', id);
    const codes = LANGS.filter(x => x.pack.articles[slug]).map(x => x.code);
    for (const c of codes) ok(r.body.includes(`hreflang="${langOf(c).hreflang}" href="${SITE}${pathOf(c, slug)}"`), 'hreflang to every version (both ways)', [id, c]);
    for (const c of LANGS.map(x => x.code).filter(c => !codes.includes(c))) ok(!r.body.includes(`href="${SITE}${pathOf(c, slug)}"`), 'no hreflang to a missing translation', [id, c]);
    ok(r.body.includes(`hreflang="x-default" href="${SITE}${pathOf(DEFAULT_LANG, slug)}"`), 'x-default -> default language', id);
    if (codes.length > 1) ok(codes.filter(c => c !== L.code).every(c => r.body.includes(`href="${pathOf(c, slug)}" hreflang=`)), 'language switch links', id);
    ok(/"@type":"Article"/.test(r.body) && r.body.includes(`"inLanguage":"${L.hreflang}"`) && /"datePublished"/.test(r.body) && /"author"/.test(r.body), 'Article JSON-LD with language, date, author', id);
    ok(/rel="author"/.test(r.body) && /<time datetime="20/.test(r.body), 'visible author + date', id);
    const words = A.wordCount(L.pack.articles[slug]), adsAllowed = A.ARTICLES_ADS && L.ads && words >= A.ADS_MIN_WORDS;
    ok(/adsbygoogle\.js/.test(r.body) === adsAllowed && /data-ad="forum_article"/.test(r.body) === adsAllowed, 'ads only for AdSense language + enough words', [id, adsAllowed]);
    ok(!/<script>[^<]*(title|lead)/.test(r.body), 'no article text inside scripts');
  }
}
// неизвестная статья, неизвестный язык, /ru/articles, язык без статьи
ok((await call({ slug: 'net-takoy' })).code === 404, '404 unknown slug');
const nf = await call({ lang: 'xx' });
ok(nf.code === 404 && /noindex/.test(nf.body), '404 unknown language (noindex)');
ok((await call({ lang: DEFAULT_LANG })).code === 404, '/ru/articles is 404 (default has no prefix)');
const missing = ARTICLES.find(m => !langOf('uk').pack.articles[m.slug]);
if (missing) { const r = await call({ lang: 'uk', slug: missing.slug }); ok(r.code === 404 && r.body.includes('lang="uk"') && /noindex/.test(r.body), 'missing translation: localized 404, not a broken page'); }
// ссылка на другую статью ведёт на версию языка страницы
const en1 = await call({ lang: 'en', slug: 'svoy-dvizhok-na-rust' });
ok(en1.body.includes('href="/en/articles/kak-rozhdaetsya-planeta"'), 'article links stay in the page language');
const uk1 = await call({ lang: 'uk', slug: 'svoy-dvizhok-na-rust' });
ok(uk1.body.includes('href="/articles/kak-rozhdaetsya-planeta"'), 'link to an untranslated article falls back to Russian');
// XSS: текст статьи только через esc()
const ru = langOf(DEFAULT_LANG).pack.articles;
const k0 = Object.keys(ru)[0], saved = ru[k0].title;
ru[k0].title = '<img src=x onerror=alert(1)>"\'&';
const x = await call({ slug: k0 });
ok(!x.body.includes('<img src=x') && x.body.includes('&lt;img src=x'), 'title is escaped');
ru[k0].title = saved;

// ── карта сайта ──
const sm = A.articleSitemap();
const total = LANGS.reduce((n, L) => n + Object.keys(L.pack.articles).length + (Object.keys(L.pack.articles).length ? 1 : 0), 0);
ok(sm.length === total, 'sitemap: every language hub + every translation', [sm.length, total]);
for (const e of sm) ok(e.alts.some(([, p]) => p === e.path) && e.alts.every(([, p]) => sm.some(o => o.path === p)), 'sitemap alternates point to listed pages (both ways)', e.path);
const smSrc = fs.readFileSync(path.join(ROOT, 'api/sitemap.js'), 'utf8');
ok(/xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/.test(smSrc) && /articleSitemap\(\)/.test(smSrc), 'sitemap.js uses articleSitemap with xhtml namespace');
// ── vercel.json ──
const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const rw = s => v.rewrites.find(r => r.source === s)?.destination || '';
ok(rw('/articles') === '/api/pages?page=articles', 'rewrite /articles');
ok(rw('/articles/:slug').includes('slug=:slug'), 'rewrite /articles/:slug');
ok(rw('/:lang([a-z]{2})/articles').includes('lang=:lang'), 'rewrite /<lang>/articles');
ok(rw('/:lang([a-z]{2})/articles/:slug').includes('lang=:lang&slug=:slug'), 'rewrite /<lang>/articles/:slug');
const pages = fs.readFileSync(path.join(ROOT, 'api/pages.js'), 'utf8');
ok(/\barticles\b.*routes\/articles\.js/.test(pages) && /news, articles,/.test(pages), 'route registered in api/pages.js');

console.log(`i18n-test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
