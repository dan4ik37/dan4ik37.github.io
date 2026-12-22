// Tajik: the site interface (ui, games, about, studio, spa — the app index.html: /tg/, /tg/chat…). No articles in this language yet:
// they have no page, no hreflang and no sitemap line here; links lead to the Russian (or English) version (docs/I18N.md).
import ui from './ui.js';
import * as games from './games.js';   // /tg/games, /tg/games/<id>
import about from './about.js';        // /tg/about
import studio from './studio.js';      // /tg/studio
import * as spa from './spa.js';       // the app: /tg/, /tg/chat… (js/i18n/tg.js)

export default { ui, games, about, studio, spa, articles: {} };
