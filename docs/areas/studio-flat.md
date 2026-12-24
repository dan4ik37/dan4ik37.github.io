## The Studio's 2D games (`#/games/studio/flat/…`, `js/games/studio-flat.js`), from 24.12.2026
Order: R-LATE-1223-24, owner 23.12: «надо наш движок сделать и для 2 д игр нормальным». Flags in `js/core/config.js`: `STUDIO_FLAT` (false = off), `HUB_FLAT` (folder of the
program), `STUDIO_FLAT_LINK` (a game inside the link).

- **Where things live.** Rules, contact, weights, picture, the editor's actions and the check of a file: the engine's crate `crates/d37-flat`
  (engine repository). Its small program is packed here as `d37-builds/flat-<hash>/flat.wasm + flat.js` (`node scripts/flat-pack.mjs <wasm> <site>`
  in the engine repository; it writes `HUB_FLAT` too). The page holds only buttons, shelf, fields and the window «Другу».
- **No lists on the page.** Blocks, things, settings, «когда … то» come from the engine's answer to `kit`. A new thing in the engine appears
  here by itself; only its words need a line in every `api/_lib/i18n/<code>/spa.js` (then `node scripts/make-i18n.mjs`).
- **One door for all hands.** Mouse, finger, buttons and an AI helper send the same `ops`; each list is one step of «Отменить». The helper's
  door is `scripts/flat-mcp.mjs` in the engine repository.
- **Addresses.** `flat/new/<ready id>`, `flat/open/<project>`, `flat/play/<id>` (saved on the site through the arena functions `ugc_arena_*`,
  no SQL of its own), `/play/studio/flat/g#<0|1><base64url>`: the whole game after the hash, it never reaches the server. Such a game is
  not checked by anybody, the page says so.
- **Blocks break by the blow** (setting `crash`): `phys.rs` `tear()` = what the shared material table needs to break a cubic metre over the share
  of the blow the block takes; no numbers of its own. Broken cells travel in the state (`Sim::broken`), go back with the rewind.
- **Foreign files are never trusted.** Names and signs go to the page only by `textContent` or `esc()`; the engine bounds sizes, numbers and
  the count of things and answers what it repaired.
- **Ready games** are ordinary files (`crates/d37-flat/games/*.json`), the cards are `READY` in `studio-flat.js` + `img/studio/flat/<id>.webp`.
  They open in the reader's language (`readyGame`), after that the words are the maker's own.
- **People.** «Вдвоём» = two at one computer (`F.beside(2)`; keys A/D/Space and arrows/Enter, or two gamepads). Playing over the net is the
  engine's work (team net-in-engine). The mode for the engine's room is written: `crates/d37-flat-room` (engine), rules and state only;
  it stands the room's own trial (2 and 8 people, 60 to 200 ms, 2 % lost, the host leaves). Missing: who carries the bytes to a page
  without the big engine. Do not write a network in the page.
- **The editor's box hangs on `document.body`**, not in `#games-page`: the page's own layer lies under the site's head.
- **Ready 3D places** on the studio's home (`PLACES` in `studio-home.js`): templates of `studio3d.js` (`camp`, `winter`, `island`, `grass`), the
  pictures `img/studio/places/<id>.webp` are cut from the game itself. The start is turned to what there is to see.
- **Storage** in the browser: `d37_flat_index`, `d37_flat_<id>`, picture `d37_flat_pic_<id>`.
- **Check:** `node scripts/studio-flat-test.cjs` (cards, words in ten languages, links, hostile names).

## Играть вместе по ссылке (ветка studio-one-room, выключено: `ROOMS_ON.flat = false`)
- Кнопка «Играть вместе сейчас» — в окне «Другу» редактора. Игра начинается сразу, у хозяина в комнате пока он один; ссылка `/play/studio/flat/r/<КОД>` уже скопирована, кнопка «Ссылка другу» с числом людей остаётся сверху.
- Правил сети здесь нет. Комната — движок (`d37-room` + `d37-net`, ветка net-engine), режим — `d37-flat-room`, в программе страницы — `d37-flat-web/src/room.rs`; соединяет страницы общий `js/features/join-p2p.js` (`GAMES.flat`). Файл игры приходит гостю от хозяина вместе с миром; сайт его не хранит и не проверяет — об этом надпись сверху.
- В комнате нет паузы, отмотки назад и «Вдвоём» за одной клавиатурой; окно хозяина может быть закрыто другим окном — игра идёт. Хозяин ушёл — игра продолжается у остальных.
- Проверка без браузера: `node scripts/studio-flat-test.cjs` (две отдельные программы) и в движке `node scripts/flat-room-check.mjs <flat.wasm>` (три программы, задержка `DELAY`, соединение через `LINE` секунд).
- Включать, когда: две живые страницы сыграли в браузере; правка движка «линия поднялась прямо перед полной секундой» принята (иначе после ухода хозяина примерно одна комната из десяти распадается на две).
