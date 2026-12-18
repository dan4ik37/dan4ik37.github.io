// Georgian: the site interface (ui, games, about, studio, spa — the app index.html: /ka/, /ka/chat…). No articles in this language yet:
// they have no page, no hreflang and no sitemap line here; links lead to the Russian (or English) version (docs/I18N.md).
import ui from './ui.js';
import * as games from './games.js';   // /ka/games, /ka/games/<id>
import about from './about.js';        // /ka/about
import studio from './studio.js';      // /ka/studio
import * as spa from './spa.js';       // the app: /ka/, /ka/chat… (js/i18n/ka.js)

export default { ui, games, about, studio, spa, articles: {} };
