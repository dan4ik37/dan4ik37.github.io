// Azerbaijani: the site interface (ui, games, about, studio, spa — the app index.html: /az/, /az/chat…). No articles in this language yet:
// they have no page, no hreflang and no sitemap line here; links lead to the Russian (or English) version (docs/I18N.md).
import uiBase from './ui.js';
import * as games from './games.js';   // /az/games, /az/games/<id>
import about from './about.js';        // /az/about
import studio from './studio.js';      // /az/studio
import * as spaBase from './spa.js';       // the app: /az/, /az/chat… (js/i18n/az.js)
// parts of the new site (spec/SITE_NEXT.md §3.5), one file per piece: { spa: { Russian: translation }, ui: { key: text } }
import nextShell from './next-shell.js';
import nextHome from './next-home.js';
import nextAlive from './next-alive.js';
import { mergeParts } from '../next.js';

const { ui, spa } = mergeParts(uiBase, spaBase, [nextShell, nextHome, nextAlive]);
export default { ui, games, about, studio, spa, articles: {} };
