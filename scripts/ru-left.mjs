// scripts/ru-left.mjs — "is there Russian left?" for a translated page or string (R-LATE-1215-04, docs/I18N.md).
// en: any Cyrillic letter. uk / kk are Cyrillic languages, so there: letters Ukrainian never uses (ы э ъ ё) for uk, and words that
// exist only in Russian (что, это, или, игра…) for both. Text in «…» is skipped (Russian game names / words of Russian word games
// are quoted on purpose). Used by scripts/i18n-test.mjs (server pages, dictionaries) and the browser scan (same source, inlined).
const RU_WORDS = {
  uk: 'что|это|или|как|нет|есть|только|можно|нужно|если|когда|сейчас|чтобы|который|которые|здесь|ещё|игра|игры|играть|играй|войти|сообщение|сообщения|пожалуйста|спасибо|друзья|теперь|всего|после',
  kk: 'и|что|это|для|или|как|нет|есть|только|можно|нужно|если|когда|сейчас|через|чтобы|который|которые|здесь|ещё|игра|игры|играть|играй|ты|твой|твоя|все|всё|уже|друг|друзья|в|войти|сообщение|сообщения|пожалуйста|спасибо|теперь|после|свой|своя|при|из|под',
};
export const RU_LEFT_SRC = { letters: { uk: '[ыэъёЫЭЪЁ]' }, words: RU_WORDS };
export function ruLeft(text, code){
  const t = String(text || '').replace(/«[^»]*»/g, ' ');
  if (code === 'en') return /[Ѐ-ӿ]/.test(t);
  if (code === 'uk' && /[ыэъёЫЭЪЁ]/.test(t)) return true;
  const w = RU_WORDS[code]; if (!w) return false;
  return new RegExp(`(^|[^\\p{L}-])(${w})(?=[^\\p{L}-]|$)`, 'iu').test(t);
}
