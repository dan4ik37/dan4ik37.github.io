// Қазақша: сайт интерфейсі (ui, games, about, studio, spa — index.html қосымшасы: /kk/, /kk/chat…) + мақалалар. Мұнда жоқ slug-тың қазақша беті жоқ (hreflang та, sitemap жолы да жоқ).
import uiBase from './ui.js';
import * as games from './games.js';   // /kk/games, /kk/games/<id>
import about from './about.js';        // /kk/about
import studio from './studio.js';      // /kk/studio
import * as spaBase from './spa.js';       // қосымша: /kk/, /kk/chat… (js/i18n/kk.js)
// Parts of the new site (spec/SITE_NEXT.md §3.5): each piece keeps its own strings in next-<piece>.js — { spa: {Russian: translation}, ui: {key: text} }.
// A new part: one import here and its name in the list. Texts of the parts win over the old dictionary.
import nextShell from './next-shell.js';
import nextHome from './next-home.js';
import { mergeParts, homeReads } from '../next.js';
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

// round 2 (adscontent2, 18.12.2026)
import b1 from './a-shahmaty-gaid.js';
import b2 from './a-shashki-gaid.js';
import b3 from './a-nardy-gaid.js';
import b4 from './a-odna-uno-gaid.js';
import b5 from './a-pasyansy-gaid.js';
import b6 from './a-balda-gaid.js';
import b7 from './a-filvord-i-goroda.js';
import b8 from './a-krokodil-gaid.js';
import b9 from './a-podzemye-gaid.js';
import b10 from './a-kubomir-gaid.js';
import b11 from './a-nabegi-gaid.js';
import b12 from './a-igry-dlya-strima.js';
import b13 from './a-derevo-ot-semechka.js';
import b14 from './a-zhurnal-sobytiy.js';
import b15 from './a-brosok-i-ballistika.js';
import b16 from './a-razrusheniya.js';
import b17 from './a-odin-dvizhok-vse-ustroystva.js';
import b18 from './a-studiya-3d-gaid.js';
import b19 from './a-ot-unity-k-rust.js';
import b20 from './a-kak-my-proveryaem.js';

const articles = {
  'svoy-dvizhok-na-rust': a1, 'kak-rozhdaetsya-planeta': a2, 'fizicheskaya-voda': a3, 'derevya-i-skorost': a4,
  '5-bukv-strategiya': a5, 'kletochki-gaid': a6, 'durak-gaid': a7, 'svoy-rezhim-v-studii': a8,
  'soobshchestvo-sajta': a9, 'strimy-i-sajt': a10,
  'shahmaty-gaid': b1, 'shashki-gaid': b2, 'nardy-gaid': b3, 'odna-uno-gaid': b4, 'pasyansy-gaid': b5, 'balda-gaid': b6, 'filvord-i-goroda': b7, 'krokodil-gaid': b8, 'podzemye-gaid': b9, 'kubomir-gaid': b10, 'nabegi-gaid': b11, 'igry-dlya-strima': b12, 'derevo-ot-semechka': b13, 'zhurnal-sobytiy': b14, 'brosok-i-ballistika': b15, 'razrusheniya': b16, 'odin-dvizhok-vse-ustroystva': b17, 'studiya-3d-gaid': b18, 'ot-unity-k-rust': b19, 'kak-my-proveryaem': b20,
};
// homeReads: the cards and links of the home page take article titles from the translations above
const { ui, spa } = mergeParts(uiBase, spaBase, [nextShell, nextHome, homeReads(articles)]);
export default { ui, games, about, studio, spa, articles };
