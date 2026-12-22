// Uzbek: the site interface (ui, games, about, studio, spa — the app index.html: /uz/, /uz/chat…). No articles in this language yet:
// they have no page, no hreflang and no sitemap line here; links lead to the Russian (or English) version (docs/I18N.md).
import ui from './ui.js';
import * as games from './games.js';   // /uz/games, /uz/games/<id>
import about from './about.js';        // /uz/about
import studio from './studio.js';      // /uz/studio
import * as spa from './spa.js';       // the app: /uz/, /uz/chat… (js/i18n/uz.js)

export default { ui, games, about, studio, spa, articles: {} };
