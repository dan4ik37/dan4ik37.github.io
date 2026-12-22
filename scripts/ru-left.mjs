// scripts/ru-left.mjs — "is there Russian left?" for a translated page or string (R-LATE-1215-04, docs/I18N.md).
// Languages in another script (en, uz, az — Latin; hy — Armenian; ka — Georgian): any Cyrillic letter is Russian left.
// Cyrillic languages: letters the language never uses (uk: ы э ъ ё; be: и щ ъ; tg: щ ы ь ц) and words that exist only in Russian
// (что, это, или, игра…). Text in «…» (or “…” in English) is skipped (Russian game names / words of Russian word games are quoted on purpose).
// Used by scripts/i18n-test.mjs (server pages, dictionaries) and the browser scan (same source, inlined).
const CYR = '[\\u0400-\\u04FF]';
const KK_WORDS = 'и|что|это|для|или|как|нет|есть|только|можно|нужно|если|когда|сейчас|через|чтобы|который|которые|здесь|ещё|игра|игры|играть|играй|ты|твой|твоя|все|всё|уже|друг|друзья|в|войти|сообщение|сообщения|пожалуйста|спасибо|теперь|после|свой|своя|при|из|под';
const RU_WORDS = {
  uk: 'что|это|или|как|нет|есть|только|можно|нужно|если|когда|сейчас|чтобы|который|которые|здесь|ещё|игра|игры|играть|играй|войти|сообщение|сообщения|пожалуйста|спасибо|друзья|теперь|всего|после',
  kk: KK_WORDS,
  ky: KK_WORDS,
  be: 'что|это|как|нет|есть|сейчас|ещё|теперь|друг|друзья|все|всё|уже|когда|чтобы|тоже|очень',
  tg: 'что|это|или|как|нет|есть|только|можно|нужно|если|когда|сейчас|через|чтобы|который|здесь|ещё|игра|игры|играть|ты|твой|все|всё|уже|друг|друзья|войти|пожалуйста|спасибо|теперь|после|для|в|с',
};
const LETTERS = { en: CYR, uz: CYR, az: CYR, hy: CYR, ka: CYR, uk: '[ыэъёЫЭЪЁ]', be: '[иИщЩъЪ]', tg: '[щЩыЫьЬцЦ]' };
export const RU_LEFT_SRC = { letters: LETTERS, words: RU_WORDS };
export function ruLeft(text, code){
  const t = String(text || '').replace(/«[^»]*»|“[^”]*”/g, ' ').replace(/Денчик/g, ' ');   // the nick is read «Денчик37» in every Cyrillic language (owner)
  if (LETTERS[code] && new RegExp(LETTERS[code]).test(t)) return true;
  const w = RU_WORDS[code]; if (!w) return false;
  return new RegExp(`(^|[^\\p{L}-])(${w})(?=[^\\p{L}-]|$)`, 'iu').test(t);
}
