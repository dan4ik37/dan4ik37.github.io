// Belarusian: the site interface (ui, games, about, studio, spa — the app index.html: /be/, /be/chat…). No articles in this language yet:
// they have no page, no hreflang and no sitemap line here; links lead to the Russian (or English) version (docs/I18N.md).
import ui from './ui.js';
import * as games from './games.js';   // /be/games, /be/games/<id>
import about from './about.js';        // /be/about
import studio from './studio.js';      // /be/studio
import * as spa from './spa.js';       // the app: /be/, /be/chat… (js/i18n/be.js)

export default { ui, games, about, studio, spa, articles: {} };
