// api/_lib/articles.js — the articles section (/articles, /<lang>/articles/<slug>; routes/articles.js). Language-neutral facts
// only: address, dates, topic, pictures and link targets. The words live per language in api/_lib/i18n/<lang>/a-<slug>.js
// (title, lead, body, picture alt + captions, link labels — same order as here). An article exists in a language only when
// that language has its file. Rules (AdSense «Бесполезный контент», 14.11 and 14.12): only own text, only facts from our code,
// measurements and real shots; what is weak is said; no filler. Pictures: img/articles/*.webp < 200 KB, our own frames only.
// Fields: slug (latin, digits, dash; same in every language), date / updated (YYYY-MM-DD), tag (engine | guide | studio |
// community), shots [{ src, w, h }], links [href…] (local paths or https), related [slug…].
export const ARTICLE_TAGS = ['engine', 'guide', 'studio', 'community'];

export const ARTICLES = [
  { slug: 'svoy-dvizhok-na-rust', date: '2026-12-14', tag: 'engine',
    shots: [{ src: '/img/articles/engine-orbit.webp', w: 1280, h: 720 }, { src: '/img/articles/engine-forest-hud.webp', w: 1280, h: 720 }],
    links: ['/hub', '/news', '/articles/kak-rozhdaetsya-planeta'], related: ['kak-rozhdaetsya-planeta', 'fizicheskaya-voda', 'derevya-i-skorost'] },
  { slug: 'kak-rozhdaetsya-planeta', date: '2026-12-14', tag: 'engine',
    shots: [{ src: '/img/articles/planet-globe.webp', w: 1104, h: 618 }, { src: '/img/articles/planet-ridge.webp', w: 1280, h: 720 }],
    links: ['/hub', '/articles/fizicheskaya-voda'], related: ['fizicheskaya-voda', 'svoy-dvizhok-na-rust'] },
  { slug: 'fizicheskaya-voda', date: '2026-12-14', tag: 'engine',
    shots: [{ src: '/img/articles/water-coast.webp', w: 1280, h: 720 }, { src: '/img/articles/water-ledger.webp', w: 1280, h: 720 }, { src: '/img/articles/water-sunset.webp', w: 1280, h: 720 }],
    links: ['/hub', '/articles/kak-rozhdaetsya-planeta'], related: ['kak-rozhdaetsya-planeta', 'derevya-i-skorost'] },
  { slug: 'derevya-i-skorost', date: '2026-12-14', tag: 'engine',
    shots: [{ src: '/img/articles/trees-forest.webp', w: 1280, h: 720 }, { src: '/img/articles/trees-sunset.webp', w: 1104, h: 618 }],
    links: ['/hub', '/news'], related: ['svoy-dvizhok-na-rust', 'fizicheskaya-voda'] },
  { slug: '5-bukv-strategiya', date: '2026-12-14', tag: 'guide',
    shots: [{ src: '/img/articles/words-game.webp', w: 1280, h: 720 }],
    links: ['/play/words', '/games/words'], related: ['durak-gaid', 'kletochki-gaid'] },
  { slug: 'kletochki-gaid', date: '2026-12-14', tag: 'guide',
    shots: [{ src: '/img/articles/kletochki-game.webp', w: 1280, h: 720 }],
    links: ['/play/kletochki', '/games/kletochki'], related: ['5-bukv-strategiya', 'durak-gaid'] },
  { slug: 'durak-gaid', date: '2026-12-14', tag: 'guide',
    shots: [{ src: '/img/articles/durak-game.webp', w: 1280, h: 720 }],
    links: ['/play/durak', '/games/durak'], related: ['5-bukv-strategiya', 'kletochki-gaid'] },
  { slug: 'svoy-rezhim-v-studii', date: '2026-12-14', tag: 'studio',
    shots: [{ src: '/img/articles/studio-home.webp', w: 1280, h: 720 }],
    links: ['/studio/guide', '/studio'], related: ['svoy-dvizhok-na-rust', 'soobshchestvo-sajta'] },
  { slug: 'soobshchestvo-sajta', date: '2026-12-14', tag: 'community',
    shots: [{ src: '/img/articles/chat.webp', w: 1280, h: 720 }],
    links: ['/chat', '/forum', '/about#safety', '/privacy', 'https://discord.gg/Z2Thp46WvR'], related: ['strimy-i-sajt', 'svoy-rezhim-v-studii'] },
  { slug: 'strimy-i-sajt', date: '2026-12-14', tag: 'community',
    shots: [{ src: '/img/articles/home.webp', w: 1280, h: 720 }],
    links: ['/', '/about', 'https://www.twitch.tv/dan4ik37', 'https://www.youtube.com/@Dan4ik37Yt'], related: ['soobshchestvo-sajta', '5-bukv-strategiya'] },
];
