// Azerbaijani: the site interface (ui, games, about, studio, spa — the app index.html: /az/, /az/chat…). No articles in this language yet:
// they have no page, no hreflang and no sitemap line here; links lead to the Russian (or English) version (docs/I18N.md).
import ui from './ui.js';
import * as games from './games.js';   // /az/games, /az/games/<id>
import about from './about.js';        // /az/about
import studio from './studio.js';      // /az/studio
import * as spa from './spa.js';       // the app: /az/, /az/chat… (js/i18n/az.js)

export default { ui, games, about, studio, spa, articles: {} };
