// Armenian: the site interface (ui, games, about, studio, spa — the app index.html: /hy/, /hy/chat…). No articles in this language yet:
// they have no page, no hreflang and no sitemap line here; links lead to the Russian (or English) version (docs/I18N.md).
import ui from './ui.js';
import * as games from './games.js';   // /hy/games, /hy/games/<id>
import about from './about.js';        // /hy/about
import studio from './studio.js';      // /hy/studio
import * as spa from './spa.js';       // the app: /hy/, /hy/chat… (js/i18n/hy.js)

export default { ui, games, about, studio, spa, articles: {} };
