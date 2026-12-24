// api/game.js — страницы игр для поисковиков: /games (все игры) и /games/<id> (rewrite в vercel.json)
//
// Зачем: сами игры живут в SPA на /play/<id> (раньше #/games/<id>) — там почти нет текста для поиска. Здесь на каждую
// игру готовый HTML с правилами, советами, FAQ и JSON-LD под запросы вида
// «играть в города онлайн», «шашки с другом». Кнопка «Играть» ведёт в SPA (/play/<id>; js/ui/router.js).
// Тексты — api/_lib/games-seo.js.
import { SITE, esc } from './_lib/yt.js';
import { tmNote, TM_CSS, trademarksIn } from './_lib/trademarks.js';   // «X» — товарный знак владельца (игры «как X»)
// весь видимый текст страницы игры (названия чужих игр бывают и в правилах, советах, вопросах — «Это Block Blast?»)
const gameTexts = g => [g.name, g.title, g.h1, g.description, g.lead, ...[g.features, g.rules, g.tips, g.faq, g.controls, g.score, g.tipsMore, g.faqMore].filter(Boolean).flat(2)];
// гайд (api/_lib/games-guide.js): вопросы и советы страницы = из games-seo.js + дополнительные
const faqOf = g => [...g.faq, ...(g.faqMore || [])];
const tipsOf = g => [...g.tips, ...(g.tipsMore || [])];
import { page } from './_lib/page.js';
import { GAME_PAGES, HUB, scoreLabel } from './_lib/games-seo.js';
import { GAME_AGE, ageBadge } from './_lib/age.js';
import { langOf, pageLang, prefix, tr as S, DEFAULT_LANG, LANGS } from './_lib/i18n/langs.js';
import { ARTICLES } from './_lib/articles.js';
import { textFor } from './_lib/routes/articles.js';   // статья на языке страницы, только если уже выпущена (pub)   // /en/games…: тексты — i18n/<lang>/games*.js, подписи — ui.js 'g.*'
import { icon } from '../js/site/icons.js';
// Возрастная метка игры (как GAMES[].age в js/features/games.js); причина — на языке страницы, если переведена
const ageOf = (id, code) => { const a = GAME_AGE[id] || [0, '']; const w = code && code !== DEFAULT_LANG ? langOf(code)?.pack?.games?.PAGES?.[id]?.ageWhy : ''; return w ? [a[0], w] : a; };
// Игра на языке страницы: русские поля + переведённые (у языка без перевода игры страницы нет — 404)
const textOf = (g, code) => code === DEFAULT_LANG ? g : { ...g, ...langOf(code).pack.games.PAGES[g.id], id: g.id, icon: g.icon };
const pagesIn = code => code === DEFAULT_LANG ? GAME_PAGES : GAME_PAGES.filter(g => langOf(code)?.pack?.games?.PAGES?.[g.id]).map(g => textOf(g, code));
const gUrl = (code, id) => `${prefix(code)}/games${id ? '/' + id : ''}`;
// версии страницы на всех языках, где она есть (hreflang, переключатель)
const altOf = id => Object.fromEntries(LANGS.map(l => l.code).filter(c => c === DEFAULT_LANG || (id ? langOf(c)?.pack?.games?.PAGES?.[id] : langOf(c)?.pack?.games)).map(c => [c, gUrl(c, id)]));
const playUrl = (code, id) => `${prefix(code)}/play${id ? '/' + id : ''}`;   // раздел игр SPA; /en/play… — тот же раздел с английским интерфейсом

// Картинки-превью — img/games/<id>.png (рисует img/games/_make-cards.py)
const cardImage = id => `${SITE}/img/games/${id}.png`;
// Картинка карточки — кадр самой игры 480×360 (img/hub/shot, та же на /play и в меню /hub); у инструментов без кадра — линейный значок
const shot = (id, eager) => `<img class="gshot" src="/img/hub/shot/${esc(id)}.webp" alt="" width="480" height="360" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const TOOL_IC = { quiz: 'puzzle', wheel: 'wheel', random: 'dice', cps: 'cursor', typing: 'keyboard', photo: 'image', fonts: 'text', nick: 'tag', wardrobe: 'shirt', clicker: 'cursor' };
const picture = (id, eager) => Object.hasOwn(TOOL_IC, id) && id !== 'photo' ? `<span class="gshot gic">${icon(TOOL_IC[id])}</span>` : shot(id, eager);

export default function handler(req, res) {
  const id = String(req.query.id || '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const code = pageLang(req.query.lang, 'games');
  const nf = c => {
    res.setHeader('Cache-Control', 'public, s-maxage=3600');
    return res.status(404).send(page({
      title: S(c, 'g.nfTitle', 'Игра не найдена — dan4ik37'),
      body: `<main class="wrap narrow"><h1>${esc(S(c, 'g.nfH1', 'Такой игры нет'))}</h1>
        <p class="muted">${esc(S(c, 'g.nfText', 'Возможно, ссылка неполная.'))}</p>
        <p><a class="btn btn-acc" href="${esc(gUrl(c))}">${esc(S(c, 'g.all', 'Все игры →'))}</a></p></main>`,
      noindex: true, css: GAME_CSS, lang: c
    }));
  };
  if (!code) return nf(DEFAULT_LANG);

  if (!id) return sendPage(res, hubPage(code));
  const g0 = GAME_PAGES.find(x => x.id === id);
  if (!g0 || (code !== DEFAULT_LANG && !langOf(code).pack.games.PAGES[id])) return nf(code);
  const g = textOf(g0, code);
  // Ссылка-вызов: /games/<id>?s=<очки>&n=<ник> — в превью мессенджера «Ник набрал N — побьёшь?»
  // 05.11.2026 (как /tools/cps): вызов — не в поиск (canonical — чистый /games/<id>), ник из ссылки — чужой текст без проверки,
  // поэтому с ним без рекламы; без ника («Друг») — своё содержимое целиком, реклама можно (page.js SHARE_ADS)
  const s = Number(req.query.s);
  const nick = String(req.query.n || '').replace(/[<>"'\u0000-\u001f]/g, '').trim().slice(0, 24);
  const ch = Number.isInteger(s) && s > 0 && s <= 1000000 ? { score: s, nick: nick || S(code, 'g.friend', 'Друг'), fromUrl: !!nick } : null;
  return sendPage(res, gamePage(g, ch, code));
}

function sendPage(res, html) {
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  return res.status(200).send(html);
}

function card(g, code = DEFAULT_LANG, i = 99) {
  const [a, why] = ageOf(g.id, code);
  return `<a class="gcard" href="${esc(gUrl(code, g.id))}">
    ${ageBadge(a, { title: why || S(code, 'g.ageAll', 'Без ограничений') })}
    ${picture(g.id, i < 4)}
    <b>${esc(g.name)}</b>
    <span>${esc(g.description)}</span>
  </a>`;
}

// Не игры, но то же настроение: тесты и инструменты (серверные страницы) — перелинковка с сильной страницы /games
const MORE = [
  ['/quiz', '🧩', 'Тесты: кто ты из игр?', 'Какой ты моб из Майнкрафта, кто ты из FNAF и Роблокса — делись результатом'],
  ['/tools/wheel', '🎡', 'Колесо фортуны', 'Во что поиграть, кто первый ходит, розыгрыш среди друзей'],
  ['/tools/random', '🔢', 'Рандомайзер', 'Случайное число, монетка «орёл или решка», кубики'],
  ['/tools/cps', '🖱', 'CPS тест', 'Сколько кликов в секунду ты успеешь?'],
  ['/tools/typing', '⌨️', 'Тест скорости печати', 'Сколько знаков в минуту ты печатаешь?'],
  ['/tools/photo', '🖼', 'Фоторедактор онлайн', 'Обрезать фото под шортс или превью, надпись, фильтры, слои'],
  ['/tools/fonts', '✒️', 'Шрифты для ника', 'Красивые буквы и символы для ника в игре'],
  ['/tools/nick', '🏷', 'Генератор ников', 'Крутые, милые, аниме и русские ники'],
];

function hubPage(code = DEFAULT_LANG) {
  const ru = code === DEFAULT_LANG, P = ru ? null : langOf(code).pack.games;
  const HUB_ = ru ? HUB : { ...HUB, ...P.HUB }, MORE_ = ru ? MORE : P.MORE || MORE, LIST = pagesIn(code);
  const url = SITE + gUrl(code), alt = altOf('');
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', name: HUB_.h1, description: HUB_.description, url, inLanguage: langOf(code).hreflang,
        isPartOf: { '@type': 'WebSite', name: 'dan4ik37', url: SITE + '/' }
      },
      {
        '@type': 'ItemList',
        itemListElement: LIST.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + gUrl(code, g.id), name: g.name }))
      }
    ]
  };
  const home = ru ? '/' : prefix(code) + '/';
  const body = `
<main class="wrap">
  <nav class="crumbs"><a href="${esc(home)}">${esc(S(code, 'nav.home', 'Главная'))}</a> › <span>${esc(S(code, 'nav.games', 'Игры'))}</span></nav>
  <h1>${esc(HUB_.h1)}</h1>
  <p class="lead">${esc(HUB_.lead)}</p>
  <div class="cta"><a class="btn btn-acc big" href="${esc(playUrl(code))}">${esc(S(code, 'g.open', '▶ Открыть игры'))}</a></div>
  <section class="more"><h2>${esc(S(code, 'g.what', 'Во что поиграть'))}</h2><div class="ggrid">${LIST.map((g, i) => card(g, code, i)).join('')}</div></section>
  <div data-ad="seo_game" hidden></div>
  <section class="more"><h2>${esc(S(code, 'g.more', 'Ещё на сайте'))}</h2><div class="ggrid">${MORE_.map(([href, , name, about]) =>
    `<a class="gcard" href="${href}"${ru ? '' : ' hreflang="ru"'}>${picture(href.split('/').pop())}<b>${esc(name)}</b><span>${esc(about)}</span></a>`).join('')}</div></section>
  <section class="box">
    <h2>${esc(S(code, 'g.howFriend', 'Как играть с другом'))}</h2>
    <ol>
      <li>${esc(S(code, 'g.how1', 'Открой игру и нажми «Играть с другом онлайн» (или «⚔️ Соревнование» — в одиночных играх).'))}</li>
      <li>${esc(S(code, 'g.how2', 'Скопируй ссылку и отправь другу в Telegram, ВКонтакте или любой мессенджер.'))}</li>
      <li>${esc(S(code, 'g.how3', 'Друг открывает ссылку — и партия начинается. Регистрация не нужна ни тебе, ни ему.'))}</li>
    </ol>
  </section>
  ${joinBlock(code)}
</main>`;
  const tm = ru ? tmNote('игры', HUB.title, HUB.h1, HUB.lead, HUB.description, ...GAME_PAGES.map(x => x.description), ...MORE.map(m => m[3]))
    : tmNoteEn(code, 'games', HUB_.title, HUB_.h1, HUB_.lead, HUB_.description, ...LIST.map(x => x.description), ...MORE_.map(m => m[3]));
  return page({ noAds: true,   /* 18.12 adscontent2: каталог — своего текста < 300 слов, без рекламы */ title: HUB_.title, description: HUB_.description, url, image: cardImage('games'), ld, body: body.replace(/<\/main>\s*$/, () => `  ${tm}\n</main>`), css: GAME_CSS, lang: code, alt });
}
// Строка о чужих товарных знаках на языке страницы (тот же список знаков, что trademarks.js)
function tmNoteEn(code, what, ...texts) {
  const list = trademarksIn(...texts);
  if (!list.length) return '';
  const one = list.length === 1, names = list.map(n => `“${esc(n)}”`).join(', ');
  const k = `g.tm.${what}.${one ? 'one' : 'many'}`;
  return `<p class="tm-note">${esc(S(code, k, '')).replace('{names}', () => names)}</p>`;
}

// 18.12 (adscontent2, R-LATE-1214-07): AdSense «малоценный контент». Реклама на странице игры — только если своего гайда
// (вступление, «что есть», правила, управление, советы, очки, вопросы) ≥ GUIDE_ADS_MIN слов; короче — страница остаётся в
// поиске, но без рекламы. И блок «Подробный разбор»: статьи /articles, которые ссылаются на эту игру (/games/<id> или /play/<id>
// в links статьи) и есть на языке страницы.
const GUIDE_ADS_MIN = 325;   // 325 по своему гайду ≈ 300 «своих» слов по аудиту (общие заголовки и карточки не считаются)
const wordsIn = s => (String(s).match(/[\p{L}\p{N}]+/gu) || []).length;
const guideWords = g => wordsIn([g.lead, ...g.features, ...g.rules, ...(g.controls || []), ...tipsOf(g), ...(g.score || []), ...faqOf(g).flat()].join(' '));
const articlesOf = id => ARTICLES.filter(a => (a.links || []).some(h => h === '/games/' + id || h === '/play/' + id)).map(a => a.slug);
function deepBlock(id, code) {
  const arts = Object.fromEntries(articlesOf(id).map(s => [s, textFor(code, s)]));
  // на латинских языках (en) — без заголовков с кириллицей (там название игры по-русски, «5 букв»): страница должна быть вся на своём языке
  const list = articlesOf(id).filter(s => arts[s]?.title && (['ru', 'uk', 'kk'].includes(code) || !/[Ѐ-ӿ]/.test(arts[s].title)));
  if (!list.length) return '';
  return `<section class="box"><h2>${esc(S(code, 'g.deep', 'Подробный разбор'))}</h2><ul>${list.map(s => `<li><a href="${esc(prefix(code) + '/articles/' + s)}">${esc(arts[s].title)}</a></li>`).join('')}</ul></section>`;
}

function relatedGames(id, n) {
  const i = GAME_PAGES.findIndex(x => x.id === id), len = GAME_PAGES.length, out = [];
  for (let k = 1; out.length < Math.min(n, len - 1); k++) {
    for (const j of [i + k, i - k]) {
      const x = GAME_PAGES[((j % len) + len) % len];
      if (x.id !== id && !out.includes(x) && out.length < n) out.push(x);
    }
  }
  return out;
}

function gamePage(g, ch, code = DEFAULT_LANG) {
  const ru = code === DEFAULT_LANG, home = ru ? '/' : prefix(code) + '/';
  const url = SITE + gUrl(code, g.id), alt = altOf(g.id);
  const play = playUrl(code, g.id);   // раздел игр сайта (js/ui/router.js); /games/<id> — эта страница для поиска
  // «Другие игры» — 8 соседей по списку (4 до и 4 после, по кругу), а не все 76: иначе общий список ≈ 2000 слов
  // повторяется на каждой странице и забивает уникальный гайд (AdSense «Бесполезный контент», 14.11). Кольцо даёт
  // каждой странице 8 входящих ссылок; полный список — на /games.
  const others = relatedGames(g.id, 8).filter(x => ru || langOf(code).pack.games.PAGES[x.id]).map(x => textOf(x, code));
  const [age, ageWhy] = ageOf(g.id, code);
  const inL = langOf(code).hreflang;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'VideoGame', name: g.name, description: g.description, url, image: cardImage(g.id), inLanguage: inL,
        contentRating: `${age}+`,
        genre: 'Browser game', gamePlatform: 'Web browser', applicationCategory: 'Game', operatingSystem: 'Any',
        playMode: ['SinglePlayer', 'MultiPlayer'],
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'RUB' },
        author: { '@type': 'Person', name: 'dan4ik37', url: SITE + '/' }
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqOf(g).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
      },
      // HowTo — шаги из правил (те же, что видны на странице)
      {
        '@type': 'HowTo', name: S(code, 'g.howTo', 'Как играть в «{name}»').replace('{name}', () => g.name), inLanguage: inL,
        step: g.rules.map((r, i) => ({ '@type': 'HowToStep', position: i + 1, text: r }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: S(code, 'nav.home', 'Главная'), item: SITE + home },
          { '@type': 'ListItem', position: 2, name: S(code, 'nav.games', 'Игры'), item: SITE + gUrl(code) },
          { '@type': 'ListItem', position: 3, name: g.name, item: url }
        ]
      }
    ]
  };
  const score = ch ? (ru ? scoreLabel(g.id, ch.score) : ch.score.toLocaleString('en')) : '';
  const nm = S(code, 'g.q', '«{name}»').replace('{name}', () => g.name);
  const body = `
<main class="wrap">
  <nav class="crumbs"><a href="${esc(home)}">${esc(S(code, 'nav.home', 'Главная'))}</a> › <a href="${esc(gUrl(code))}">${esc(S(code, 'nav.games', 'Игры'))}</a> › <span>${esc(g.name)}</span></nav>
  ${ch ? (ru ? `<div class="challenge">⚔️ <b>${esc(ch.nick)}</b> ${g.id === 'words' ? 'угадал слово' : 'набрал'} ${esc(score)} в «${esc(g.name)}». <span>Сможешь лучше?</span></div>`
    : `<div class="challenge">⚔️ <b>${esc(ch.nick)}</b> ${esc(S(code, 'g.chScored', 'набрал {score} в {name}.').replace('{score}', () => score).replace('{name}', () => nm))} <span>${esc(S(code, 'g.chBeat', 'Сможешь лучше?'))}</span></div>`) : ''}
  <div class="ghero">
    <a class="gbig" href="${esc(play)}" tabindex="-1" aria-hidden="true">${picture(g.id, true)}</a>
    <div>
      <h1>${esc(g.h1)}</h1>
      <p class="lead">${esc(g.lead)}</p>
      <div class="cta">
        <a class="btn btn-acc big" href="${esc(play)}">${esc(S(code, 'g.playFree', '▶ Играть бесплатно'))}</a>
        <button type="button" class="btn btn-ghost" id="share">${esc(S(code, 'g.share', '🔗 Поделиться'))}</button>
      </div>
      <p class="muted small">${ageBadge(age, { title: ageWhy || S(code, 'g.ageAll', 'Без ограничений') })} ${ageWhy ? esc(ageWhy) + ' · ' : ''}${esc(S(code, 'g.noReg', 'Без регистрации и скачивания · телефон и компьютер'))}</p>
    </div>
  </div>

  <section class="box"><h2>${esc(S(code, 'g.features', 'Что есть в игре'))}</h2><ul class="feat">${g.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul></section>
  <section class="box"><h2>${esc(g.rulesTitle || S(code, 'g.rules', 'Правила'))}</h2><ol>${g.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ol></section>
  ${g.controls ? `<section class="box"><h2>${esc(S(code, 'g.controls', 'Управление'))}</h2><ul class="ctl"><li><b>${esc(S(code, 'g.pc', '🖥 Компьютер.'))}</b> ${esc(g.controls[0])}</li><li><b>${esc(S(code, 'g.phone', '📱 Телефон.'))}</b> ${esc(g.controls[1])}</li></ul></section>` : ''}
  <section class="box"><h2>${esc(g.tipsTitle || S(code, 'g.tips', 'Советы'))}</h2><ul>${tipsOf(g).map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
  ${g.score?.length ? `<section class="box"><h2>${esc(S(code, 'g.scoreH', 'Очки, победа и рекорды'))}</h2><ul>${g.score.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
  ${deepBlock(g.id, code)}
  <div data-ad="seo_game" hidden></div>
  <section class="box faq"><h2>${esc(S(code, 'g.faq', 'Частые вопросы'))}</h2>
    ${faqOf(g).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
  </section>
  <div class="cta center"><a class="btn btn-acc big" href="${esc(play)}">${esc(S(code, 'g.playIn', '▶ Играть в «{name}»').replace('{name}', () => g.name))}</a></div>

  <section class="more"><h2>${esc(S(code, 'g.others', 'Другие игры'))}</h2><div class="ggrid">${others.map(x => card(x, code)).join('')}</div>
    <p class="all"><a href="${esc(gUrl(code))}">${esc(S(code, 'g.allN', 'Все {n} игр →').replace('{n}', () => String(pagesIn(code).length)))}</a></p></section>
  ${joinBlock(code)}
  ${ru ? tmNote('игра', ...gameTexts(g)) : tmNoteEn(code, 'game', ...gameTexts(g))}
</main>`;
  // canonical — всегда чистый /games/<id>, чтобы вызовы не плодили дубли в поиске
  const verb = g.id === 'words' ? 'угадал слово' : 'набрал';
  const title = ch ? (ru ? `${ch.nick} ${verb} ${score} в «${g.name}» — побьёшь?` : S(code, 'g.chTitle', '').replace('{nick}', () => ch.nick).replace('{score}', () => score).replace('{name}', () => g.name))
    : `${g.title} | dan4ik37`;
  const description = ch ? (ru ? `Сыграй в «${g.name}» бесплатно и без регистрации и побей результат. ${g.description}` : S(code, 'g.chDesc', '').replace('{name}', () => g.name) + ' ' + g.description) : g.description;
  return page({ title, description, url, image: cardImage(g.id), ld, body, css: GAME_CSS, script: shareJs(code), noindex: !!ch, share: !!ch && !ch.fromUrl, noAds: guideWords(g) < GUIDE_ADS_MIN, lang: code, alt: ch ? null : alt });
}

function joinBlock(code = DEFAULT_LANG) {
  const home = code === DEFAULT_LANG ? '/' : prefix(code) + '/';
  return `<aside class="join">
    <div>
      <b>${esc(S(code, 'g.joinH', 'Играешь с аккаунтом — получаешь больше'))}</b>
      <span>${esc(S(code, 'g.joinT', 'Опыт за победы, задание дня на +50 XP, таблица рекордов и ачивки. А ещё — видео, стримы и живой чат dan4ik37.'))}</span>
    </div>
    <a class="btn btn-acc" href="${esc(home)}">${esc(S(code, 'g.toSite', 'На сайт →'))}</a>
  </aside>`;
}

// подписи кнопки «Поделиться» — на языке страницы (JSON.stringify: строки из ui.js, без чужого текста)
const shareJs = code => `
(function(){
  var s=document.getElementById('share');if(!s)return;var L=${JSON.stringify([S(code, 'g.copied', '✓ Ссылка скопирована'), S(code, 'g.share', '🔗 Поделиться'), S(code, 'g.copy', 'Скопируй ссылку:')]).replace(/</g, '\\u003c')};
  s.addEventListener('click',function(){
    var u=location.origin+location.pathname,t=document.title;
    if(navigator.share){navigator.share({title:t,url:u}).catch(function(){});return;}
    (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){s.textContent=L[0];setTimeout(function(){s.textContent=L[1]},1800)},function(){prompt(L[2],u)});
  });
})();`;

const GAME_CSS = TM_CSS + `
.challenge{margin-bottom:1.2rem;padding:.9rem 1.1rem;border-radius:14px;background:linear-gradient(90deg,rgba(255,45,85,.22),rgba(255,107,53,.12));border:1px solid rgba(255,45,85,.45);font-size:.95rem}
.challenge span{color:var(--gold-t);font-weight:800}
.crumbs{font-size:.78rem;color:var(--muted);margin-bottom:1rem}
.crumbs a{text-decoration:none}
.crumbs a:hover{color:var(--text-hi)}
.ghero{display:flex;gap:2rem;align-items:center}
.gbig{display:block;flex:0 1 400px;min-width:0;border-radius:20px;overflow:hidden;border:1px solid color-mix(in srgb,var(--n-part) 45%,var(--n-line));box-shadow:var(--n-shadow)}
.ghero>div{flex:1 1 380px;min-width:0}
.ghero h1{margin-top:0}
.lead{margin-top:.8rem;font-size:1rem;color:rgba(var(--text-rgb),.85);max-width:720px}
.btn.big{padding:.95rem 1.6rem;font-size:.95rem}
.cta.center{justify-content:center;margin:2rem 0 0}
.small{font-size:.75rem;margin-top:.7rem}
.box{margin-top:1.4rem;padding:1.2rem 1.4rem;border-radius:16px;background:var(--card);border:1px solid var(--line)}
.box ol,.box ul{padding-left:1.3rem;display:flex;flex-direction:column;gap:.45rem;font-size:.92rem;color:rgba(var(--text-rgb),.86)}
.box ul.feat{list-style:none;padding-left:0}
.box ul.feat li::before{content:'✓ ';color:var(--ok-t);font-weight:800}
.faq details{border-top:1px solid var(--line);padding:.75rem 0}
.faq details:first-of-type{border-top:0;padding-top:0}
.faq summary{cursor:pointer;font-weight:700;font-size:.92rem}
.faq p{margin-top:.5rem;font-size:.9rem;color:rgba(var(--text-rgb),.8)}
.ggrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:1rem}
.gcard{position:relative;display:flex;flex-direction:column;gap:.4rem;padding:0 0 1.1rem;border-radius:18px;overflow:hidden;background:var(--card);border:1px solid var(--line);text-decoration:none}
.gshot{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;background:var(--n-s2)}
.gshot.gic{display:grid;place-items:center;color:var(--n-part);background:radial-gradient(90% 90% at 80% 0%,color-mix(in srgb,var(--n-part) 34%,transparent),transparent 70%),var(--n-s2)}
.gshot.gic .n-i{width:34%;height:auto}
.gcard>b{padding:.6rem 1.1rem 0}
.gcard>span:last-child{padding:0 1.1rem}
.gcard>.age-b{position:absolute;top:.8rem;right:.8rem}
.gcard:hover{border-color:var(--n-part)}
.gcard b{font-size:1.05rem}
.gcard span:last-child{font-size:.78rem;color:var(--muted)}
@media(max-width:700px){.ghero{flex-direction:column;gap:1rem;align-items:stretch}.gbig,.ghero>div{flex:none}}
`;
