// api/_lib/i18n/langs.js — the ONE list of site languages for server pages (articles /articles, the page shell in page.js,
// sitemap alternates, the language switch, hreflang, <html lang>, og:locale). Everything else is generated from this list.
//
// ADD A LANGUAGE (how-to: docs/I18N.md):
//   1. copy the folder api/_lib/i18n/en/ to api/_lib/i18n/<code>/ and translate ui.js and the article files you want;
//      an article you do not translate simply does not exist in that language (no page, no hreflang, no sitemap line);
//      a UI string you leave out falls back to English, then Russian (never an empty or broken page);
//   2. add ONE import line and ONE line in LANGS below;
//   3. run node scripts/i18n-test.mjs (checks every language, every article, hreflang both ways, sitemap, fallbacks).
//
// Fields: short — the label of the header switch (UA, not «UK», which reads as Britain), code — ISO 639-1 (also the URL prefix /<code>/…; the default language has no prefix), name — in its own language,
// hreflang — value for <link rel=alternate hreflang>, locale — og:locale, ads — may Google ads appear on these pages:
// only for AdSense-supported languages (support.google.com/adsense/answer/9727; Kazakh is NOT supported → false).
import ru from './ru/index.js';
import en from './en/index.js';
import kk from './kk/index.js';
import uk from './uk/index.js';
import be from './be/index.js';
import uz from './uz/index.js';
import ky from './ky/index.js';
import tg from './tg/index.js';
import az from './az/index.js';
import hy from './hy/index.js';
import ka from './ka/index.js';

export const DEFAULT_LANG = 'ru';
export const LANGS = [
  { code: 'ru', short: 'RU', name: 'Русский', hreflang: 'ru', locale: 'ru_RU', ads: true, pack: ru },
  { code: 'en', short: 'EN', name: 'English', hreflang: 'en', locale: 'en_US', ads: true, pack: en },
  { code: 'kk', short: 'KZ', name: 'Қазақша', hreflang: 'kk', locale: 'kk_KZ', ads: false, pack: kk },
  { code: 'uk', short: 'UA', name: 'Українська', hreflang: 'uk', locale: 'uk_UA', ads: true, pack: uk },
  // 18.12 (owner: «белорусский, узбекский, киргизский, таджикский, азербайджанский, армянский и грузинский можно»). None of them is
  // in AdSense's supported-language list (support.google.com/adsense/answer/9727, checked 18.12) → ads:false (no Google, Yandex/direct stay)
  { code: 'be', short: 'BY', name: 'Беларуская', hreflang: 'be', locale: 'be_BY', ads: false, pack: be },
  { code: 'uz', short: 'UZ', name: 'Oʻzbekcha', hreflang: 'uz', locale: 'uz_UZ', ads: false, pack: uz },
  { code: 'ky', short: 'KG', name: 'Кыргызча', hreflang: 'ky', locale: 'ky_KG', ads: false, pack: ky },
  { code: 'tg', short: 'TJ', name: 'Тоҷикӣ', hreflang: 'tg', locale: 'tg_TJ', ads: false, pack: tg },
  { code: 'az', short: 'AZ', name: 'Azərbaycanca', hreflang: 'az', locale: 'az_AZ', ads: false, pack: az },
  { code: 'hy', short: 'AM', name: 'Հայերեն', hreflang: 'hy', locale: 'hy_AM', ads: false, pack: hy },
  { code: 'ka', short: 'GE', name: 'ქართული', hreflang: 'ka', locale: 'ka_GE', ads: false, pack: ka },
];

const BY = Object.fromEntries(LANGS.map(l => [l.code, l]));
export const langOf = code => BY[code] || null;
export const isLang = code => !!BY[code];
export const prefix = code => (code === DEFAULT_LANG ? '' : '/' + code);
// UI string with fallback: the language → English → Russian → the key itself (a visible key is a bug the test catches)
export function t(code, key){
  for (const c of [code, 'en', DEFAULT_LANG]) { const v = BY[c]?.pack?.ui?.[key]; if (v != null && v !== '') return v; }
  return key;
}
// Site pages beyond the articles (games, about, Studio, the page shell): the Russian text stays in the code where it is used,
// other languages take ui.js[key]; a missing key → the Russian text (never English-by-accident on another language, never empty).
export function tr(code, key, ruText){
  if (!code || code === DEFAULT_LANG) return ruText;
  const v = BY[code]?.pack?.ui?.[key];
  return v != null && v !== '' ? v : ruText;
}
// The same Russian-text dictionary the app uses (spa.js + next-*.js), for shared markup on server pages (js/site/shell.js, ui.js):
// trText('en')('Играть') → 'Play'; no translation → the Russian text (scripts/site-next-test.mjs lists such strings).
export const trText = code => { const T = code && code !== DEFAULT_LANG ? BY[code]?.pack?.spa?.texts : null; return T ? s => T[s] ?? s : s => s; };
// Language of a server page from the URL prefix (vercel.json passes ?lang=<code> for /<code>/…): the default language, a known
// language that has `part` (e.g. 'games') in its pack, or null (unknown language / no such part → the page answers 404).
export function pageLang(q, part){
  const c = String(q || '').toLowerCase();
  if (!c || c === DEFAULT_LANG) return DEFAULT_LANG;
  const L = BY[c];
  return L && (!part || L.pack?.[part] || L.pack?.ui?.[part + '.on']) ? c : null;
}
// hreflang alternates of one page: { ru: '/games/x', en: '/en/games/x' } → <link rel=alternate …> both ways + x-default
export function altLinks(site, alt){
  const codes = Object.keys(alt || {}).filter(c => BY[c]);
  if (codes.length < 2) return '';
  const e = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return codes.map(c => `<link rel="alternate" hreflang="${e(BY[c].hreflang)}" href="${e(site + alt[c])}">`).join('\n')
    + (alt[DEFAULT_LANG] ? `\n<link rel="alternate" hreflang="x-default" href="${e(site + alt[DEFAULT_LANG])}">` : '');
}
