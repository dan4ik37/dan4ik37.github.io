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
// the full matrix checks every translation as if all batches were already out (pub dates); the release gate is tested at the end
process.env.ARTICLES_TODAY = '2099-12-31';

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
  // Russian-only articles on another language's hub (coordinator 18.12): only in the «only in Russian» block, every card a link to the
  // Russian original marked hreflang="ru", its title lang="ru", and a «in Russian» badge in the page's language. Never unlabelled.
  if (L.code !== DEFAULT_LANG) {
    const main = H.body.slice(H.body.indexOf('<main'), H.body.indexOf('</main>'));
    const ruCards = main.match(/<a class="ar-card" href="\/articles\/[^"]+"[\s\S]*?<\/a>/g) || [];
    const ruCount = ARTICLES.filter(m => LANGS[0].pack.articles[m.slug] && !own.includes(m.slug)).length;
    ok(ruCards.length > 0 === ruCount > 0, 'hub lists Russian-only articles in their own block', [L.code, ruCards.length, ruCount]);
    ok(ruCards.every(c => /hreflang="ru"/.test(c) && /<b lang="ru">/.test(c) && c.includes(`class="ar-ru" lang="${L.hreflang}">${t(L.code, 'lang.ruBadge')}<`)), 'every Russian card is labelled in the page language', L.code);
    ok(!ruCards.length || main.includes(`<h2>${t(L.code, 'articles.ruOnly')}</h2>`), 'Russian-only block heading', L.code);
    ok(L.pack.ui['lang.ruBadge'] && L.pack.ui['articles.ruOnly'], 'own «in Russian» strings (no English fallback)', L.code);
  }
  if (!own.length) { ok(H.code === 200 && /noindex/.test(H.body) && !/rel="alternate" hreflang/.test(H.body), 'language without own articles: hub 200, noindex, no hreflang', L.code); continue; }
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


// ══ R-LATE-1215-04: the whole site (games, about, Studio, page shell, the app) through the same system ══
const CYR = /[\u0400-\u04FF]/;
const { ruLeft } = await imp('scripts/ru-left.mjs');   // en: any Cyrillic; uk / kk: Russian-only letters and words
const SITE_LANGS = LANGS.filter(l => l.code !== 'ru' && l.pack.spa);   // languages with the whole site (en, uk, kk)
const RU_WORD_GAMES = /^(words|cities|fillword|balda)$/;   // played in Russian: their uk/kk texts quote Russian letters and words
const strings = o => typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(strings) : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [];
const { GAME_PAGES } = await imp('api/_lib/games-seo.js');
const { tr, pageLang, altLinks } = await imp('api/_lib/i18n/langs.js');
ok(tr('ru', 'g.rules', 'Правила') === 'Правила' && tr('en', 'nope.key', 'Русский текст') === 'Русский текст', 'tr(): Russian page keeps its text; a missing key falls back to Russian');
ok(pageLang('', 'games') === 'ru' && pageLang('zz', 'games') === null, 'pageLang: default / unknown');
ok(altLinks(SITE, { ru: '/a', en: '/en/a' }).includes('hreflang="x-default" href="https://www.dan4ik37.com/a"'), 'altLinks: x-default = Russian');
const shapeEq = (a, b) => typeof a === 'string' ? typeof b === 'string' && b.trim() !== '' : Array.isArray(a) ? Array.isArray(b) && a.length === b.length && a.every((x, i) => shapeEq(x, b[i])) : true;
const F = ['name', 'title', 'h1', 'description', 'lead', 'features', 'rulesTitle', 'rules', 'tipsTitle', 'tips', 'faq', 'controls', 'score', 'tipsMore', 'faqMore'];
for (const L of LANGS.filter(l => l.pack.games)) {
  const P = L.pack.games.PAGES || {};
  ok(L.pack.games.HUB && ['title', 'h1', 'description', 'lead'].every(k => L.pack.games.HUB[k]), 'games hub texts', L.code);
  for (const id of Object.keys(P)) ok(GAME_PAGES.some(g => g.id === id), 'translated game exists', `${L.code}/${id}`);
  for (const g of GAME_PAGES) {
    const x = P[g.id]; if (!x) continue;
    ok(F.every(k => g[k] == null || shapeEq(g[k], x[k])), 'game text has the Russian shape (same keys, list lengths, faq pairs)', `${L.code}/${g.id}`);
    const ruG = L.code !== 'en' && RU_WORD_GAMES.test(g.id) ? [] : strings(x).filter(s => ruLeft(s, L.code));
    ok(ruG.length === 0, 'no Russian left in the game translation', `${L.code}/${g.id} ${ruG.slice(0, 2).join(' | ')}`);
    ok(!strings(x).some(s => /[<>]/.test(s)), 'no markup in game texts', `${L.code}/${g.id}`);
  }
  for (const part of ['about', 'studio']) if (L.pack[part]) ok(!strings(L.pack[part]).some(s => ruLeft(s, L.code)), `no Russian in ${part} texts`, L.code);
}
// pages render (node, no network): every English game page, the hub, about, Studio — 200, <html lang>, hreflang both ways, no Russian left
const gameH = (await imp('api/game.js')).default, pagesH = (await imp('api/pages.js')).default;
const run = (h, query) => new Promise(r => { const out = { code: 200, body: '' }; const res = { setHeader() { return res; }, status(c) { out.code = c; return res; }, send(b) { out.body = String(b); r(out); return res; }, end(b) { out.body = String(b || ''); r(out); } }; Promise.resolve(h({ query, headers: {} }, res)).catch(e => { out.code = 500; out.body = String(e && e.stack); r(out); }); });
const LANG_NAMES_RE = new RegExp(LANGS.map(l => l.name).join('|'), 'g');   // the switch names every language in its own script
const visibleText = html => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<div lang="ru">[\s\S]*?<\/section><\/div>/g, '').replace(LANG_NAMES_RE, '').split(/<[^>]*>/).map(x => x.trim()).filter(Boolean);
const visibleCyr = html => (html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<div lang="ru">[\s\S]*?<\/section><\/div>/g, '').replace(LANG_NAMES_RE, '').match(/[^<>"]{0,20}[\u0400-\u04FF][^<>"]{0,30}/g) || []);
// every whole-site language covers every game, every app string and pattern the English one does (uk, kk: 18.12)
const EN = LANGS.find(l => l.code === 'en').pack;
for (const L of SITE_LANGS) {
  ok(Object.keys(EN.games.PAGES).every(id => L.pack.games?.PAGES?.[id]), 'every game page translated', L.code);
  ok(Object.keys(EN.spa.texts).every(k => L.pack.spa.texts[k]), 'every app string translated', L.code + ' ' + Object.keys(EN.spa.texts).filter(k => !L.pack.spa.texts[k]).slice(0, 3).join(' | '));
  ok(EN.spa.patterns.every(([a], i) => L.pack.spa.patterns[i]?.[0] === a), 'every app pattern translated, same order', L.code);
  ok(Object.keys(EN.ui).every(k => L.pack.ui[k]), 'every page-shell string translated', L.code);
  ok(L.pack.about && L.pack.studio, 'about and Studio texts', L.code);
}
for (const L of SITE_LANGS) {
  const list = [[gameH, { lang: L.code }, '/games'], ...GAME_PAGES.filter(g => L.pack.games.PAGES[g.id]).map(g => [gameH, { lang: L.code, id: g.id }, '/games/' + g.id]),
    [pagesH, { page: 'about', lang: L.code }, '/about'], [pagesH, { page: 'ugc', lang: L.code }, '/studio']];
  for (const [h, q, p] of list) {
    const r = await run(h, q);
    const q2 = '/' + L.code + p;
    ok(r.code === 200, 'translated page 200', q2 + ' ' + r.code);
    ok(r.body.includes(`<html lang="${L.hreflang}">`), '<html lang> of the translated page', q2);
    ok(SITE_LANGS.every(o => r.body.includes(`hreflang="${o.hreflang}" href="${SITE}/${o.code}${p}"`)) && r.body.includes(`hreflang="ru" href="${SITE}${p}"`) && r.body.includes(`hreflang="x-default" href="${SITE}${p}"`), 'hreflang to every language + x-default', q2);
    ok(SITE_LANGS.every(o => o.code === L.code || r.body.includes(`data-setlang="${o.code}"`)) && r.body.includes('data-setlang="ru"'), 'language switch lists every other language', q2);
    const left = L.code !== 'en' && RU_WORD_GAMES.test(p.split('/')[2] || '') ? [] : visibleText(r.body).filter(x => ruLeft(x, L.code));
    ok(left.length === 0, 'no Russian left on the translated page (owner-only blocks excepted)', q2 + ' ' + left.slice(0, 3).join(' | '));
    if (L.code === 'en') ok(visibleCyr(r.body).length === 0, 'no Cyrillic on the English page', q2 + ' ' + visibleCyr(r.body).slice(0, 3).join(' | '));
  }
  const ruGame = await run(gameH, { id: 'chess' });
  ok(ruGame.body.includes(`hreflang="en" href="${SITE}/en/games/chess"`) && ruGame.body.includes('<html lang="ru">'), 'Russian game page links its English version');
}
ok((await run(gameH, { lang: 'zz' })).code === 404 && (await run(gameH, { lang: 'en', id: 'nope' })).code === 404, 'unknown language / game → 404');
// the app: generated js/i18n/<code>.js matches spa.js; dictionary values have no Cyrillic and no markup; index.html loads i18n.js
const MK = await imp('scripts/make-i18n.mjs');
for (const L of LANGS.filter(l => l.pack.spa)) {
  const gen = fs.existsSync(MK.clientPath(L.code)) ? fs.readFileSync(MK.clientPath(L.code), 'utf8').replace(/\r\n/g, '\n') : '';
  ok(gen === MK.clientFile(L), 'js/i18n/<code>.js is up to date (run node scripts/make-i18n.mjs)', L.code);
  const T = L.pack.spa.texts;
  ok(Object.values(T).every(v => typeof v === 'string' && v.trim() && !/[<>]/.test(v) && (L.code !== 'en' || !CYR.test(v))), 'app dictionary: no markup (en: no Cyrillic) in values', L.code);
  const ruV = Object.entries(T).filter(([k, v]) => ruLeft(v, L.code));
  ok(ruV.length === 0, 'app dictionary: no Russian left in values', L.code + ' ' + ruV.slice(0, 3).map(x => x[1]).join(' | '));
  ok(Object.keys(T).every(k => k === k.replace(/\s+/g, ' ').trim()), 'app dictionary keys are trimmed', L.code);
  ok((L.pack.spa.patterns || []).every(([a, b]) => (a.match(/\{[nx]\}/g) || []).join() === (b.match(/\{[nx]\}/g) || []).join()), 'patterns keep placeholders in order', L.code);
}
const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
ok(idx.indexOf('src="/js/core/i18n.js"') > 0 && idx.indexOf('src="/js/core/i18n.js"') < idx.indexOf('</head>'), 'index.html loads js/core/i18n.js in <head>');
for (const L of SITE_LANGS) ok(idx.includes(`hreflang="${L.hreflang}" href="https://www.dan4ik37.com/${L.code}"`) && !idx.includes(`href="https://www.dan4ik37.com/${L.code}/"`), 'index.html: hreflang → /<code> (no trailing slash: Vercel would 308)', L.code);
ok(idx.includes('hreflang="x-default" href="https://www.dan4ik37.com/"'), 'index.html: x-default');
const I18NJS = fs.readFileSync(path.join(ROOT, 'js/core/i18n.js'), 'utf8');
for (const L of SITE_LANGS) ok(new RegExp(`var LANGS = \\[[^\\]]*'${L.code}'`).test(I18NJS), 'js/core/i18n.js knows the language', L.code);
for (const s of ['/:lang([a-z]{2})/games', '/:lang([a-z]{2})/games/:id', '/:lang([a-z]{2})/about', '/:lang([a-z]{2})/studio', '/:lang(en|uk|kk|be|uz|ky|tg|az|hy|ka)']) ok(!!rw(s), 'rewrite ' + s);
ok(SITE_LANGS.every(l => /^(en|uk|kk|be|uz|ky|tg|az|hy|ka)$/.test(l.code)), 'every whole-site language has the app rewrites /:lang(en|uk|kk|be|uz|ky|tg|az|hy|ka) (vercel.json) — add a new one there', SITE_LANGS.map(l => l.code).join());
const { sitePages } = await imp('api/_lib/i18n/pages.js');
ok(sitePages().every(p => p.alts.ru) && sitePages().some(p => p.alts.en === '/en/games/chess') && sitePages()[0].alts.en === '/en', 'sitemap: multi-language pages (home, games, about, Studio)');
for (const pg of sitePages()) for (const [c, u] of Object.entries(pg.alts)) ok(!/^\/[a-z]{2}\/$/.test(u) && !/\/$/.test(u.length > 1 ? u : ''), 'sitemap alternates: no trailing slash (Vercel would 308)', [c, u]);


// ── staged release by language (pub: { <lang>: day }, critic 18.12) ──
{
  const staged = ARTICLES.filter(m => m.pub && Object.keys(m.pub).length);
  ok(staged.length > 0, 'some articles are released by language in batches');
  for (const m of staged) for (const [c, d] of Object.entries(m.pub)) {
    ok(langOf(c) && c !== DEFAULT_LANG && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= m.date, 'pub: known language, a real day, not before the Russian date', [m.slug, c, d]);
    const before = new Date(Date.parse(d + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
    process.env.ARTICLES_TODAY = before;
    const r0 = await call({ lang: c, slug: m.slug }), ru0 = await call({ slug: m.slug });
    ok(r0.code === 404 && !A.textFor(c, m.slug), 'translation hidden before its day', [m.slug, c, before]);
    ok(!ru0.body.includes(`hreflang="${langOf(c).hreflang}" href="${SITE}/${c}/articles/${m.slug}"`), 'no hreflang to a hidden translation', [m.slug, c]);
    ok(!A.articleSitemap().some(x => x.path === `/${c}/articles/${m.slug}`), 'hidden translation not in the sitemap', [m.slug, c]);
    process.env.ARTICLES_TODAY = d;
    const r1 = await call({ lang: c, slug: m.slug });
    ok(r1.code === 200 && r1.body.includes(`<time datetime="${d}">`) && r1.body.includes(`"datePublished":"${d}T`), 'translation visible on its day, dated that day', [m.slug, c]);
    ok(A.articleSitemap().some(x => x.path === `/${c}/articles/${m.slug}` && x.date >= d), 'released translation in the sitemap with its date', [m.slug, c]);
  }
  // no visible page carries a future date: on every day of the release window, every visible version is dated today or earlier
  for (const day of ['2026-12-18', '2026-12-22', '2026-12-26', '2026-12-30', '2027-01-02']) {
    process.env.ARTICLES_TODAY = day;
    const bad = A.articleSitemap().filter(x => x.date > day).map(x => x.path);
    ok(!bad.length, 'no future dates on visible pages', [day, bad.slice(0, 3)]);
  }
  process.env.ARTICLES_TODAY = '2099-12-31';
}


// Discord invite in article text is a real link, and only the site's own invite is ever linked
{
  const r = await call({ slug: 'razrusheniya' });
  ok(r.body.includes('<a href="https://discord.gg/Z2Thp46WvR" target="_blank" rel="noopener">discord.gg/Z2Thp46WvR</a>'), 'Discord invite in an article tip is a link');
  const other = [...r.body.matchAll(/href="https:\/\/discord\.gg\/([A-Za-z0-9]+)"/g)].map(m => m[1]).filter(x => x !== 'Z2Thp46WvR');
  ok(!other.length, 'no other Discord invite is linked', other);
}

// Armenian / Georgian fonts (18.12): only on /hy/ and /ka/, files small, families the site uses
{
  const css = fs.readFileSync(path.join(ROOT, 'css/i18n-fonts.css'), 'utf8');
  for (const fam of ['Montserrat', 'Oswald', 'Bebas Neue']) ok(css.includes("font-family:'" + fam + "'"), 'i18n-fonts.css covers ' + fam);
  // Chrome picks one weight group per family: the Noto faces must exist at every weight index.html loads from Google (19.12)
  const gf = (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/fonts\.googleapis\.com\/css2\?([^"]+)"/) || [])[1] || '';
  for (const m of gf.matchAll(/family=([^&:]+)(?::wght@([\d;]+))?/g)) {
    const fam = m[1].replace(/\+/g, ' '), ws = (m[2] || '400').split(';');
    for (const w of ws) for (const f of ['noto-armenian', 'noto-georgian']) ok(new RegExp(`font-family:'${fam}';font-style:normal;font-weight:${w};[^}]*${f}`).test(css), 'i18n-fonts.css: Noto face at the Google weight', [fam, w, f]);
  }
  for (const fn of ['noto-armenian', 'noto-georgian']) { const p = path.join(ROOT, 'fonts', fn + '.woff2'); ok(fs.existsSync(p) && fs.statSync(p).size < 60000, 'font file present and < 60 KB', fn); }
  const hy = await run(gameH, { lang: 'hy' }), ka = await run(gameH, { lang: 'ka', id: 'chess' }), en = await run(gameH, { lang: 'en' }), ru = await run(gameH, {});
  ok(hy.body.includes('/css/i18n-fonts.css') && ka.body.includes('/css/i18n-fonts.css') && !en.body.includes('/css/i18n-fonts.css') && !ru.body.includes('/css/i18n-fonts.css'), 'Armenian / Georgian fonts load only on hy / ka pages');
  ok(/(hy|ka)/.test(fs.readFileSync(path.join(ROOT, 'js/core/i18n.js'), 'utf8')) , 'the app adds the fonts for hy / ka');
}
// whole-pack static check (18.12): every translated language has the same strings (ui, games, about, Studio, app) as every other,
// and no value has Russian left (Russian words of Russian word games go in «…»); spa.patterns[i][0] is the Russian source, skipped
{
  const leaves = (o, pre, out = new Map()) => { if (typeof o === 'string') out.set(pre, o); else if (o && typeof o === 'object') for (const k of Object.keys(o)) leaves(o[k], pre + '.' + k, out); return out; };
  const packOf = L => { const m = new Map(); for (const part of ['ui', 'games', 'about', 'studio', 'spa']) leaves(L.pack[part], part, m); return m; };
  const others = LANGS.filter(L => L.code !== DEFAULT_LANG), packs = new Map(others.map(L => [L.code, packOf(L)]));
  const all = new Set([...packs.values()].flatMap(m => [...m.keys()]));
  for (const L of others) {
    const m = packs.get(L.code), miss = [...all].filter(k => !m.get(k));
    ok(!miss.length, 'pack has every string the other languages have', [L.code, miss.slice(0, 5)]);
    const left = [...m].filter(([k, v]) => !/^spa\.patterns\.\d+\.0$/.test(k) && ruLeft(v, L.code));
    ok(!left.length, 'pack: no Russian left in any string', [L.code, left.slice(0, 3).map(([k]) => k)]);
  }
}
// SEO meta (critic 19.12): page titles / descriptions of every non-Russian, non-English language have no Russian at all — the «…»
// exemption of ruLeft does not apply here (a search snippet shows «5 букв» as Russian whatever the quotes); same for the router titles
{
  // + Russian game names that read as Russian in a Cyrillic language too («5 букв» was left in tg)
  const RU_GAME = /(^|[^\p{L}])(букв|буквы|морской бой|клеточки|слово дня)(?=[^\p{L}]|$)/iu;
  const strict = (v, c) => ruLeft(String(v).replace(/«/g, ' ').replace(/»/g, ' '), c) || (c !== 'uk' && RU_GAME.test(v));   // uk keeps the game's own name «5 букв» (site rule)
  const leaves = (o, pre, out = []) => { if (typeof o === 'string') out.push([pre, o]); else if (o && typeof o === 'object') for (const k of Object.keys(o)) leaves(o[k], pre + '.' + k, out); return out; };
  const isMeta = k => /(^|\.)(title|description|metaTitle|metaDesc|seoTitle|seoDesc)$/.test(k) || /^ui\.[^.]*meta/i.test(k);
  const routerSrc = fs.readFileSync(path.join(ROOT, 'js/ui/router.js'), 'utf8'), ra = routerSrc.indexOf('const ROUTE_META');
  const ROUTE = Object.values((0, eval)('(' + routerSrc.slice(routerSrc.indexOf('{', ra), routerSrc.indexOf('};', ra) + 1) + ')')).flat();
  for (const L of LANGS.filter(l => l.code !== DEFAULT_LANG && l.code !== 'en')) {
    const bad = ['ui', 'games', 'about', 'studio'].flatMap(p => leaves(L.pack[p], p)).filter(([k, v]) => (isMeta(k) || k.startsWith('ui.articles.meta')) && strict(v, L.code));
    ok(!bad.length, 'SEO meta: no Russian (quotes do not excuse it)', [L.code, bad.slice(0, 3).map(([k, v]) => k + '=' + v.slice(0, 60))]);
    const tx = L.pack.spa.texts || {}, missing = ROUTE.filter(r => !tx[r]), ru = ROUTE.filter(r => tx[r] && strict(tx[r], L.code));
    ok(!missing.length && !ru.length, 'router page titles / descriptions translated, no Russian', [L.code, missing.length, ru.slice(0, 2)]);
  }
  for (const r of ROUTE) ok(langOf('en').pack.spa.texts[r] && !/[Ѐ-ӿ]/.test(langOf('en').pack.spa.texts[r]), 'en router title / description translated, no Cyrillic', r.slice(0, 40));
  ok(/metas\(\)/.test(fs.readFileSync(path.join(ROOT, 'js/core/i18n.js'), 'utf8')), 'the app translates the meta description / og tags too');
}
// brand names under Turkic casing (critic 19.12, az): logo, footer logo and the Twitch button are lang="en" translate="no";
// the app wraps brand names in text on az pages (DAN4IK37, not DAN4İK37)
{
  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok(/<a class="n-logo nav-logo"[^>]*>[\s\S]{0,900}?<b lang="en" translate="no">dan4ik<i>37<\/i><\/b>/.test(idx), 'nav logo lang="en" translate="no"');
  ok(/<footer class="n-foot[\s\S]*?<b lang="en" translate="no">dan4ik<i>37<\/i><\/b>/.test(idx), 'footer logo lang="en" translate="no"');
  ok(/<span lang="en" translate="no">Twitch<\/span>/.test(idx), 'Twitch button text lang="en"');
  // the coloured layers of the home title are drawn by CSS from data-text in the page's own language: a small i would become İ in az
  ok(/<h1 class="nh-word"><span lang="en" translate="no">dan4ik<i>37<\/i><\/span>/.test(idx), 'home title: the name is lang="en" (no DAN4İK37)');
  const i18nSrc = fs.readFileSync(path.join(ROOT, 'js/core/i18n.js'), 'utf8');
  ok(/if \(TURKIC && BRAND\.test\(n\.nodeValue\)\) \(W\.queueMicrotask \|\| setTimeout\)\(function \(\) \{ if \(n\.isConnected\) brand\(n\)/.test(i18nSrc), 'az brand wrap runs after the walk (replacing the walked node stopped translation)');
  ok(/TURKIC = code === 'az'/.test(i18nSrc) && /dan4ik37\|denchik37\|twitch\|discord\|tiktok/.test(i18nSrc), 'az: brand names wrapped in lang="en"');
}
// the YouTube channel is addressed by its permanent number: the @name changed on 22.12, every «Подписаться» led to 404 and the feed was empty
{
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const f of ['index.html', 'api/_lib/yt.js', 'api/_lib/page.js', 'api/_lib/articles.js', 'js/core/config.js', 'js/core/ytlike.js', 'js/features/youtube.js', 'js/features/hero-live.js', 'js/features/shorts.js', 'js/ui/modal.js'])
    ok(!/youtube\.com\/@|forHandle|listType=user_uploads/.test(rd(f)), 'YouTube by channel number, not by @name', f);
}
console.log(`i18n-test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
