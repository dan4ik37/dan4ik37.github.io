// Українська: інтерфейс сайту (ui, games, about, studio, spa — застосунок index.html: /uk/, /uk/chat…) + перекладені статті.
// Решти статей українською поки немає — для них немає сторінки, hreflang і рядка в sitemap; посилання ведуть на російську версію.
import ui from './ui.js';
import * as games from './games.js';   // /uk/games, /uk/games/<id>
import about from './about.js';        // /uk/about
import studio from './studio.js';      // /uk/studio
import * as spa from './spa.js';       // застосунок: /uk/, /uk/chat… (js/i18n/uk.js)
import a1 from './a-svoy-dvizhok-na-rust.js';
import a5 from './a-5-bukv-strategiya.js';
import a8 from './a-svoy-rezhim-v-studii.js';

export default { ui, games, about, studio, spa, articles: { 'svoy-dvizhok-na-rust': a1, '5-bukv-strategiya': a5, 'svoy-rezhim-v-studii': a8 } };
