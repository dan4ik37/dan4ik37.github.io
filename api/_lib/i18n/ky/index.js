// Kyrgyz: the site interface (ui, games, about, studio, spa — the app index.html: /ky/, /ky/chat…). No articles in this language yet:
// they have no page, no hreflang and no sitemap line here; links lead to the Russian (or English) version (docs/I18N.md).
import ui from './ui.js';
import * as games from './games.js';   // /ky/games, /ky/games/<id>
import about from './about.js';        // /ky/about
import studio from './studio.js';      // /ky/studio
import * as spa from './spa.js';       // the app: /ky/, /ky/chat… (js/i18n/ky.js)

export default { ui, games, about, studio, spa, articles: {} };
