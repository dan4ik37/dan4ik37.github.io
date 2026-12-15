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
// Fields: code — ISO 639-1 (also the URL prefix /<code>/…; the default language has no prefix), name — in its own language,
// hreflang — value for <link rel=alternate hreflang>, locale — og:locale, ads — may Google ads appear on these pages:
// only for AdSense-supported languages (support.google.com/adsense/answer/9727; Kazakh is NOT supported → false).
import ru from './ru/index.js';
import en from './en/index.js';
import kk from './kk/index.js';
import uk from './uk/index.js';

export const DEFAULT_LANG = 'ru';
export const LANGS = [
  { code: 'ru', name: 'Русский', hreflang: 'ru', locale: 'ru_RU', ads: true, pack: ru },
  { code: 'en', name: 'English', hreflang: 'en', locale: 'en_US', ads: true, pack: en },
  { code: 'kk', name: 'Қазақша', hreflang: 'kk', locale: 'kk_KZ', ads: false, pack: kk },
  { code: 'uk', name: 'Українська', hreflang: 'uk', locale: 'uk_UA', ads: true, pack: uk },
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
