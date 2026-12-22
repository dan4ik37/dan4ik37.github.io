// Oʻzbekcha (Uzbek, Latin) texts of the games pages: /uz/games (hub) and /uz/games/<id>. Per-game texts are in games-a…d.js
// (same shape as api/_lib/games-seo.js GAME_PAGES); a game missing here simply has no Uzbek page (no hreflang, no sitemap line).
import a from './games-a.js';
import b from './games-b.js';
import c from './games-c.js';
import d from './games-d.js';

export const HUB = {
  title: 'Doʻstlar bilan bepul onlayn oʻyinlar — Dengiz jangi, Shashka, Ilon va boshqalar',
  h1: 'Onlayn oʻyinlar — bot bilan yoki havola orqali doʻst bilan',
  description: 'Roʻyxatdan oʻtmasdan bepul brauzer oʻyinlari: Dengiz jangi, Shashka, Ilon, X va O, 2048 va yana 70 ta. Bot bilan oʻyna yoki doʻstingga havola yubor va birga oʻynanglar.',
  lead: 'Strimer dan4ik37 saytidagi mini-oʻyinlar. Hech narsa yuklab olish va roʻyxatdan oʻtish shart emas: ochding — oʻynayapsan. Koʻp oʻyinlarni doʻst bilan onlayn oʻynash mumkin — havola yuborasan, doʻsting kiradi va siz bitta partiyadasiz. Saytga kirsang, gʻalabalar uchun XP, kun topshirigʻi va rekordlar jadvali ham boʻladi.',
};
// [href, icon, name, about] — the same tools as the Russian hub (those pages are in Russian for now)
export const MORE = [
  ['/quiz', '🧩', 'Testlar: sen qaysi oʻyin qahramonisan? (rus tilida)', 'Sen Minecraftning qaysi mobisan, FNAF yoki Robloxning qaysi qahramonisan — natijang bilan boʻlish'],
  ['/tools/wheel', '🎡', 'Omad gʻildiragi (rus tilida)', 'Nima oʻynash, kim birinchi yuradi, doʻstlar orasida sovgʻa oʻyini'],
  ['/tools/random', '🔢', 'Tasodifiy son (rus tilida)', 'Tasodifiy son, tanga tashlash, zar'],
  ['/tools/cps', '🖱', 'CPS testi (rus tilida)', 'Bir soniyada necha marta bosa olasan?'],
  ['/tools/typing', '⌨️', 'Yozish tezligi testi (rus tilida)', 'Bir daqiqada nechta belgi yozasan?'],
  ['/tools/photo', '🖼', 'Onlayn foto muharrir (rus tilida)', 'Shorts yoki muqova uchun rasmni kesish, yozuv, filtrlar, qatlamlar'],
  ['/tools/fonts', '✒️', 'Nik uchun shriftlar (rus tilida)', 'Oʻyindagi nik uchun chiroyli harflar va belgilar'],
  ['/tools/nick', '🏷', 'Nik generatori (rus tilida)', 'Zoʻr, yoqimli, anime niklar'],
];
export const PAGES = { ...a, ...b, ...c, ...d };
