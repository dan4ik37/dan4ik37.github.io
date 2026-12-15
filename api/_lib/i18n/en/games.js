// English texts of the games pages: /en/games (hub) and /en/games/<id>. Per-game texts are in games-a…d.js (same shape as
// api/_lib/games-seo.js GAME_PAGES); a game missing here simply has no English page (no hreflang, no sitemap line).
import a from './games-a.js';
import b from './games-b.js';
import c from './games-c.js';
import d from './games-d.js';

export const HUB = {
  title: 'Free online games with friends — Battleship, Checkers, Snake and more',
  h1: 'Online games — play a bot or a friend by link',
  description: 'Free browser games, no sign-up: Battleship, Checkers, Snake, Tic-tac-toe, 2048 and 70 more. Play a bot or send a friend a link and play together.',
  lead: 'Mini-games on the site of the streamer dan4ik37. Nothing to download and no account needed: open a game and play. Most games can be played with a friend online — you send a link, your friend opens it, and you are in the same match. Sign in and you also earn XP for wins, get a daily quest and a high-score table.',
};
// [href, icon, name, about] — the same tools as the Russian hub (those pages are in Russian for now)
export const MORE = [
  ['/quiz', '🧩', 'Quizzes: which game character are you?', 'Which Minecraft mob, which FNAF or Roblox character are you — share the result'],
  ['/tools/wheel', '🎡', 'Wheel of fortune', 'What to play, who goes first, a giveaway among friends'],
  ['/tools/random', '🔢', 'Randomizer', 'Random number, coin flip, dice'],
  ['/tools/cps', '🖱', 'CPS test', 'How many clicks per second can you do?'],
  ['/tools/typing', '⌨️', 'Typing speed test', 'How many characters per minute do you type?'],
  ['/tools/photo', '🖼', 'Online photo editor', 'Crop a photo for a short or a thumbnail, text, filters, layers'],
  ['/tools/fonts', '✒️', 'Fonts for your nickname', 'Fancy letters and symbols for an in-game nick'],
  ['/tools/nick', '🏷', 'Nickname generator', 'Cool, cute, anime nicknames'],
];
export const PAGES = { ...a, ...b, ...c, ...d };
