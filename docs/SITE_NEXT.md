# The new site: how to build on it

Plan and reasons: `d37-core/spec/SITE_NEXT.md`. This page is only the working guide for people adding pages and features.
There is no build step: the browser and Node read the same files. Old pages keep running on the old `css/*.css` and the global
scripts; a page moves over when somebody rebuilds it. Undo of any step = revert of its commit.

## Where things are

| Path | What |
|---|---|
| `css/site/tokens.css` | the only place with raw colours, sizes, times; both themes; old names (`--bg`, `--card`…) point at the same colours |
| `css/site/base.css` | page width, headings, links, focus, the soil layers (`.n-layer data-l="1…4"`), reduced motion |
| `css/site/ui.css` + `js/site/ui.js` | components: `btn chip tag pageHead more panel row grid empty skeleton videoCard gameCard newsCard` |
| `css/site/shell.css` + `js/site/shell.js`, `menu.js`, `shell-client.js` | header, menu, bottom bar, footer: one list of sections (`menu.js`) for the app and server pages |
| `js/site/html.js` | `` html`…` `` escapes every value; `attr()`, `url()`, `join()`; `raw()` accepts only the result of `` html`…` `` |
| `js/site/kit.js` | browser only: `onAction toast sheet confirm latest store num short plural ago localTime` |
| `js/site/icons.js`, `links.js`, `me.js` | icons, addresses of channel and social networks, who is signed in |
| `css/site/home.css`, `js/site/home/*` | home page |
| `css/site/read.css`, `js/site/read.js`, `api/_lib/routes/news.js` | the pattern of an inner page (list, post, 404) |

Class prefixes: `n-` shared, `nh-` home, `rd-` reading pages; take your own two letters for a new page (`gm-` for games and so on).

## Rules that the tests check

`node scripts/site-next-test.mjs` (also in `ci-run.cjs`):
- text on every surface has contrast of 4.5 or more in both themes; nothing under 12 px;
- colours only through `var(--n-…)`; no `@layer`, no `light-dark()` (older phones);
- no `on…=` attributes: write `data-action="name"` and `onAction('name', (el, e) => …)`;
- every `icon('name')` exists; `index.html` parts are fresh; no string without a translation in any live language.

`node scripts/xss-test.cjs` knows `` html`…` ``. Put data into the template, never glue strings into `innerHTML`.

Rules that people check: one red button (`kind:'main'`) in a block; buttons are verbs; no emoji in menus and buttons; the page says
what it is for in the first two lines; on a phone the first video or game is visible without scrolling; the page is complete without
scripts, and scripts only add to it; dates are printed («22 декабря»), a baked card never says «сегодня» or «новое».

## Add or rebuild an inner page

1. Route in `api/_lib/routes/<name>.js`, body from `pageHead()` and the cards, returned through `page({ …, styles: ['/css/site/<file>.css'] })`.
   Header, footer, fonts, theme and ads come from `page()`. Do not write your own `<nav>`.
2. Keep address, `<title>`, description, canonical, hreflang, JSON-LD and ad slots exactly as they are. No page may lose text.
3. Browser extras: `<script type="module" src="/js/site/<file>.js">`; small, and the page must work when it does not load.
4. A module that is also imported by the server (`html ui icons shell menu links updates`) has no top-level `await`, no `import.meta`,
   no `window` at load time.

App sections in `index.html` use the same classes. Ids and `data-route` in the header stay: old scripts look for them.

## Generated parts: run after the change

| Changed | Run |
|---|---|
| `menu.js`, `shell.js`, `icons.js` | `node scripts/make-shell.mjs` |
| games, videos or articles on the home page (`api/_lib/home-picks.js`, the video snapshot) | `node scripts/make-home.mjs` |
| a news post or an article | `node scripts/make-updates.mjs`, then `make-home.mjs` |
| any string in `api/_lib/i18n/` | `node scripts/make-i18n.mjs`; raise `D37_I18N_VER` in `index.html` once per release |

All of them have `--check`.

## Languages

Russian is the source. Live languages are listed in `api/_lib/i18n/langs.js` (ten besides Russian).
- New strings: `api/_lib/i18n/<code>/next-<piece>.js`, `export default { spa: { 'Русский текст': 'перевод' }, patterns: [['Все {n} игр', 'All {n} games']] }`,
  joined in `<code>/index.js` by `mergeParts`. `{n}` is a number, `{x}` any text.
- In the browser a whole text node is looked up, so keep a sentence in one node and a number in its own `<span>`. Titles of videos,
  nicks and names get `translate="no"`; Latin names (`YouTube`, `dan4ik37`) also `lang="en"`.
- Translate once, when the Russian text is final. Prices, legal, privacy and children's rules are not translated.
- **Gate:** `node scripts/i18n-gate.mjs` lists strings of the shell, the home page and `js/site/` with no translation
  (`--list en` prints them) and must be empty for every language before a release. A new page module in `js/site/` is picked up by itself.
  Server pages and old sections are covered by `node scripts/i18n-test.mjs`.

## Text is never cut

- No fixed height on anything with text; `min-height` is fine. Grid and flex children get `min-width: 0`.
- Long words wrap (`overflow-wrap: break-word` is set for all `n-` areas), headings are hyphenated on phones. No `white-space: nowrap` except short numbers and icon buttons.
- Headings are sized by their block, not by the screen: `container-type: inline-size` on the block and `cqi` inside `clamp()` (see `.n-phead`, `.n-rowh`).
  Not on a block with `position: absolute` or `fixed` children: it becomes their frame.
- An ellipsis is only for the names of videos and posts, where the full name is one press away.
- **Check:** `node scripts/site-shots.mjs --fit 1 --langs all --pages "home=/,news=/news"` opens every page once per language at
  320, 390, 820, 1440 and 1920 px and prints each text that is wider than its box, and any sideways scroll.

## Look at it

`node scripts/site-local.mjs` serves the checkout; writes to the database are impossible there. Pictures:
`node scripts/site-shots.mjs --out <folder> --pages "home=/" --sizes pc,phone --themes dark,light`. Chrome goes through
`heavy-lock.mjs … --light`, one session for several rounds. Look at both themes, PC and phone, signed in and as a guest.
