// api/_lib/i18n/pages.js — which site pages exist in which languages (besides the articles: routes/articles.js articleSitemap).
// One source for the sitemap alternates (api/sitemap.js) and the tests. A language has a page when its pack has the part:
//   spa — home and app sections through the client dictionary (/<code>/, js/i18n/<code>.js), about — /<code>/about,
//   studio — /<code>/studio, games — /<code>/games and /<code>/games/<id> for each translated game.
import { LANGS, DEFAULT_LANG, prefix } from './langs.js';
import { GAME_PAGES } from '../games-seo.js';

const has = (l, part) => l.code === DEFAULT_LANG || !!l.pack?.[part];
// { ru: '/about', en: '/en/about' } for one page
export function altsOf(path, part, ok = () => true){
  return Object.fromEntries(LANGS.filter(l => has(l, part) && (l.code === DEFAULT_LANG || ok(l))).map(l => [l.code, prefix(l.code) + (path === '/' && l.code !== DEFAULT_LANG ? '/' : path)]));
}
// every multi-language page: [{ alts, freq, prio }]
export function sitePages(){
  return [
    { alts: altsOf('/', 'spa'), freq: 'daily', prio: '1.0' },
    { alts: altsOf('/about', 'about'), freq: 'weekly', prio: '0.9' },
    { alts: altsOf('/games', 'games'), freq: 'weekly', prio: '0.9' },
    ...GAME_PAGES.map(g => ({ alts: altsOf('/games/' + g.id, 'games', l => !!l.pack.games.PAGES?.[g.id]), freq: 'monthly', prio: '0.9' })),
    { alts: altsOf('/studio', 'studio'), freq: 'weekly', prio: '0.8' },
  ];
}
