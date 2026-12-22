// Azerbaijani texts of the games pages: /az/games (hub) and /az/games/<id>. Per-game texts are in games-a…d.js (same shape as
// api/_lib/games-seo.js GAME_PAGES); a game missing here simply has no Azerbaijani page (no hreflang, no sitemap line).
import a from './games-a.js';
import b from './games-b.js';
import c from './games-c.js';
import d from './games-d.js';

export const HUB = {
  title: 'Dostla pulsuz onlayn oyunlar — Dəniz döyüşü, Dama, İlan və başqaları',
  h1: 'Onlayn oyunlar — botla və ya dostla link ilə oyna',
  description: 'Qeydiyyatsız pulsuz brauzer oyunları: Dəniz döyüşü, Dama, İlan, X və O, 2048 və daha 70 oyun. Botla oyna və ya dostuna link göndər, birlikdə oynayın.',
  lead: 'Strimçi dan4ik37-nin saytında mini-oyunlar. Heç nə yükləmək və qeydiyyatdan keçmək lazım deyil: açdın — oynayırsan. Oyunların çoxunu dostla onlayn oynamaq olar — link göndərirsən, dostun açır və siz eyni oyundasınız. Sayta daxil olsan, qələbələr üçün XP qazanırsan, günün tapşırığı və rekord cədvəli də var.',
};
// [href, icon, name, about] — the same tools as the Russian hub (those pages are in Russian for now)
export const MORE = [
  ['/quiz', '🧩', 'Testlər: oyunlardan kimsən? (rus dilində)', 'Sən hansı Minecraft mobusan, FNAF və Roblox-dan kimsən — nəticəni paylaş'],
  ['/tools/wheel', '🎡', 'Bəxt çarxı (rus dilində)', 'Nə oynamaq, kim birinci başlayır, dostlar arasında hədiyyə püşkü'],
  ['/tools/random', '🔢', 'Təsadüfi seçim (rus dilində)', 'Təsadüfi rəqəm, yazı-tura, zər'],
  ['/tools/cps', '🖱', 'CPS testi (rus dilində)', 'Saniyədə neçə klik edə bilərsən?'],
  ['/tools/typing', '⌨️', 'Yazı sürəti testi (rus dilində)', 'Dəqiqədə neçə simvol yazırsan?'],
  ['/tools/photo', '🖼', 'Onlayn foto redaktoru (rus dilində)', 'Şorts və ya önizləmə üçün fotonu kəs, yazı, filtrlər, qatlar'],
  ['/tools/fonts', '✒️', 'Nik üçün şriftlər (rus dilində)', 'Oyundakı nik üçün gözəl hərflər və simvollar'],
  ['/tools/nick', '🏷', 'Nik generatoru (rus dilində)', 'Sərin, şirin, anime nikləri'],
];
export const PAGES = { ...a, ...b, ...c, ...d };
