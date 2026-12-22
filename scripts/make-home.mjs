// node scripts/make-home.mjs — кладёт в index.html настоящие карточки главной между метками <!-- home:… -->: свежие ролики из снимка,
// игры и чтение (api/_lib/home-picks.js). Их видно до скриптов и роботам; скрипты потом только освежают ролики.
// Запускать после снимка роликов (scripts/snapshot-uploads.mjs), новой записи в новостях или правки home-picks.js. --check — как у make-shell.
// Слов, которые стареют («сегодня», «новое»), здесь нет: даты напечатаны.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { html, raw } from '../js/site/html.js';
import { icon } from '../js/site/icons.js';
import { gameCard, newsCard, date, short, clock } from '../js/site/ui.js';
import { SNAPSHOT } from '../api/_lib/uploads-snapshot.js';
import { hiddenVideo, isShortVideo, snapDetails } from '../api/_lib/yt.js';
import { videoAge } from '../api/_lib/age.js';
import { GAME_PAGES } from '../api/_lib/games-seo.js';
import { POSTS } from '../api/_lib/news-posts.js';
import { ARTICLES } from '../api/_lib/articles.js';
import { langOf } from '../api/_lib/i18n/langs.js';
import { HOME_MODES, HOME_GAMES, HOME_CARDS, HOME_READS } from '../api/_lib/home-picks.js';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html');
const T = langOf('ru').pack.articles;

// Ролики: обычные (не Shorts), без кейсов и промокодов, без 16+ — карточки видят все, и дети тоже
function videos(n) {
  const D = snapDetails().v, out = [];
  for (const line of SNAPSHOT.split('\n')) {
    const [id, at, title] = line.split('\t'), [duration = '', views = 0, , maxres = 0] = D[id] || [];
    if (!id || hiddenVideo(id, title) || isShortVideo(title, at, duration) || +videoAge(title) >= 16) continue;
    out.push({ id, at, title, duration, views, maxres }); if (out.length === n * 3) break;
  }
  return noTwins(out).slice(0, n);
}
// Вертикальная копия стрима («… #shorts») рядом с обычной — один и тот же эфир: оставляем обычный (как js/features/youtube.js noTwins)
const key = t => t.toLowerCase().replace(/#\S+/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '');
const noTwins = list => list.filter(v => !/#shorts/i.test(v.title) || !list.some(x => x !== v && !/#shorts/i.test(x.title) && key(x.title) === key(v.title) && Math.abs(new Date(x.at) - new Date(v.at)) < 36 * 36e5));
const thumb = (id, q) => `https://i.ytimg.com/vi/${id}/${q}.jpg`;
// та же разметка, что рисует js/features/youtube.js renderFeatured() и renderVids(): карточки не прыгают, когда придут свежие
const feature = v => html`<a class="nh-card" id="heroFeature" href="/v/${v.id}" data-action="feature" data-id="${v.id}">
        <span class="nh-thumb"><img id="heroFeatureImg" src="${thumb(v.id, 'hqdefault')}"${v.maxres ? html` srcset="${thumb(v.id, 'hqdefault')} 480w, ${thumb(v.id, 'maxresdefault')} 1280w" sizes="(min-width:1000px) 560px, 160px"` : ''} width="480" height="270" alt="" fetchpriority="high" decoding="async"><span class="nh-play">${icon('play')}</span><span class="n-dur" id="heroFeatureDur"${clock(v.duration) ? '' : html` hidden`}>${clock(v.duration)}</span></span>
        <span class="nh-info"><span class="nh-over" id="heroFeatureLabel">Свежее видео</span><span class="nh-title" id="heroFeatureTitle" translate="no">${v.title}</span><span class="nh-meta" id="heroFeatureMeta">${when(v.at)}</span></span>
      </a>`;
// дата — <time> (на другом языке её перепишет js/site/home/index.js), просмотры — целым числом: «тыс.» есть только в русском
const when = d => html`<time datetime="${new Date(d).toISOString().slice(0, 10)}">${date(d)}</time>`;
const views = n => (n ? html`<span><span>${Number(n).toLocaleString('ru')}</span> <span>${plural(+n, 'просмотр', 'просмотра', 'просмотров')}</span></span>` : '');
const plural = (n, a, b, c) => (n % 100 > 10 && n % 100 < 20 ? c : n % 10 === 1 ? a : n % 10 > 1 && n % 10 < 5 ? b : c);
const vcard = v => html`
      <div class="vcard" data-id="${v.id}"><div class="vthumb"><img src="${thumb(v.id, 'mqdefault')}" alt="" loading="lazy" decoding="async" width="320" height="180">${clock(v.duration) ? html`<div class="vduration">${clock(v.duration)}</div>` : ''}</div>
      <div class="vinfo"><a class="vtitle" href="/v/${v.id}" translate="no">${v.title}</a><div class="vmeta">${when(v.at)}${views(v.views)}</div></div></div>`;

const cover = slug => ({ art: `/img/cover/${slug}.webp`, w: 640, h: 360 });
const article = slug => { const a = ARTICLES.find(x => x.slug === slug), x = T[slug]; if (!a || !x) throw new Error('home-picks.js: нет статьи ' + slug); return newsCard({ href: '/articles/' + slug, title: x.title, text: x.lead || x.description, date: a.date, tag: 'Статья', ...cover(slug) }); };
export function parts() {
  const [first, ...rest] = videos(9), post = POSTS.find(p => p.shots[0]);
  return {
    feature: feature(first),
    videos: rest.map(vcard),
    games: html`${[...HOME_MODES.map((m, i) => gameCard(m, { size: i ? '' : 'big' })), ...HOME_GAMES.map(g => gameCard({ ...g, cut: `/img/hub/art/${g.id}.webp` }))].map(c => html`
      <li>${c}</li>`)}`,
    count: html`Все ${GAME_PAGES.length} игр`,
    cards: html`
      ${HOME_CARDS.slice(0, 2).map(s => html`<li data-a="${s}">${article(s)}</li>
      `)}<li data-ru>${newsCard({ href: '/news/' + post.slug, title: post.title, text: post.lead, date: post.date, tag: 'Дневник', ...cover(post.slug) })}</li>
      ${HOME_CARDS.slice(2).map(s => html`<li data-other data-a="${s}">${article(s)}</li>`)}`,
    reads: HOME_READS.map(s => html`
      <li data-a="${s}"><a href="/articles/${s}" data-server>${T[s].title}${icon('right')}</a></li>`),
  };
}
export function fill(src, list = parts()) {
  const nl = src.includes('\r\n') ? '\r\n' : '\n';
  for (const [k, v] of Object.entries(list)) {
    const a = `<!-- home:${k} -->`, b = `<!-- /home:${k} -->`, i = src.indexOf(a), j = src.indexOf(b);
    if (i < 0 || j < i) throw new Error('index.html: нет меток ' + a);
    src = src.slice(0, i + a.length) + String(html`${v}`).replace(/\r?\n/g, nl) + src.slice(j);
  }
  return src;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const old = fs.readFileSync(FILE, 'utf8'), now = fill(old);
  if (process.argv.includes('--check')) { if (now !== old) { console.error('index.html отстал: node scripts/make-home.mjs'); process.exit(1); } console.log('главная index.html свежая'); }
  else { fs.writeFileSync(FILE, now); console.log(now === old ? 'без изменений' : 'index.html: карточки главной записаны'); }
}
