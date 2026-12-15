// English: UI strings + articles. A slug missing here simply has no English page (no hreflang, no sitemap line).
import ui from './ui.js';
import * as games from './games.js';
import about from './about.js';     // /en/about
import studio from './studio.js';   // /en/studio
import * as spa from './spa.js';    // the app (index.html): /en/, /en/chat… (js/i18n/en.js)   // /en/games, /en/games/<id>
import a1 from './a-svoy-dvizhok-na-rust.js';
import a2 from './a-kak-rozhdaetsya-planeta.js';
import a3 from './a-fizicheskaya-voda.js';
import a4 from './a-derevya-i-skorost.js';
import a5 from './a-5-bukv-strategiya.js';
import a6 from './a-kletochki-gaid.js';
import a7 from './a-durak-gaid.js';
import a8 from './a-svoy-rezhim-v-studii.js';
import a9 from './a-soobshchestvo-sajta.js';
import a10 from './a-strimy-i-sajt.js';

export default { ui, games, about, studio, spa, articles: {
  'svoy-dvizhok-na-rust': a1, 'kak-rozhdaetsya-planeta': a2, 'fizicheskaya-voda': a3, 'derevya-i-skorost': a4,
  '5-bukv-strategiya': a5, 'kletochki-gaid': a6, 'durak-gaid': a7, 'svoy-rezhim-v-studii': a8,
  'soobshchestvo-sajta': a9, 'strimy-i-sajt': a10,
} };
