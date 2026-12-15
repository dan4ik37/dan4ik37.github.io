// /studio — «Студия игр»: страница для поиска («конструктор игр онлайн», «сделать свою игру») + лучшие игры игроков.
// /g/<id> — ссылка на игру игрока для друзей и мессенджеров: название, автор, запуски, «▶ Играть» (SPA /play/studio/play/<id>).
// Данные — ugc_games (ugc.sql) по service-ключу: только игры по ссылке / на проверке / в каталоге. В поиск (index) — только
// игры «в каталоге» (прошли модерацию); у остальных noindex и без рекламы. Пока ugc.sql не выполнен — студия без списка игр.
import { SITE, esc } from '../yt.js';
import { page, INDEX_DIET } from '../page.js';
import { langOf, pageLang, prefix, DEFAULT_LANG } from '../i18n/langs.js';   // /en/studio — тексты i18n/<lang>/studio.js (нет — русские)
import { altsOf } from '../i18n/pages.js';
import { sbSelect, sbRpc, storeConfigured } from '../store.js';
import { ageBadge, UGC_AGE, publicKids as kidsOf, publicNick, KID_NICK } from '../age.js';
// ники детей до 13 — «Игрок» (страницы индексирует поиск; age.sql: age_public_kids — только «прятать или нет»)
const publicKids = ids => kidsOf(ids, sbRpc, storeConfigured);
async function maskAuthors(rows){
  const kids = await publicKids(rows.map(g => g.author));
  for (const g of rows) if (g.profiles) g.profiles = { ...g.profiles, nick: publicNick(kids, g.author, g.profiles.nick, g.profiles.role) };
  return rows;
}

const TEMPLATES = [
  ['🏃', 'Раннер', 'беги, прыгай через препятствия и собирай монеты — как динозаврик в браузере'],
  ['🧺', 'Ловилка', 'лови падающие предметы и уворачивайся от бомб'],
  ['🐤', 'Летун', 'пролетай между столбами, как во Flappy Bird'],
  ['🐹', 'Тапалка', 'жми на тех, кто выглядывает из норок, — игра на время'],
  ['❓', 'Викторина', 'свои вопросы и ответы: про игры, друзей, стрим'],
  ['🚀', 'Космобой', 'корабль стреляет сам — уводи его от врагов'],
];
const num = n => Number(n || 0).toLocaleString('ru-RU');
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c;
const ROLE = { admin: 'админ сайта', moderator: 'модератор' };

async function safeSelect(table, q){
  if (!storeConfigured()) return null;
  try { return await sbSelect(table, q); } catch (e) { return null; }
}
const card = g => `<a class="ug-card" href="/g/${esc(g.id)}"><span class="ug-ic">${esc(g.icon || '🎮')}</span><b>${esc(g.title)}</b>
  <small>👤 ${esc(g.profiles?.nick || '—')} · 👁 ${num(g.plays)}</small></a>`;

export default async function handler(req, res) {
  const id = String(req.query.id || '');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  if (id) return gamePage(req, res, id);
  const code = pageLang(req.query.lang, 'studio');
  if (!code) return notFound(res);
  return studioPage(req, res, code);
}

async function gamePage(req, res, id){
  if (!/^[0-9a-f]{8}$/.test(id)) return notFound(res);
  const rows = await safeSelect('ugc_games', `id=eq.${id}&status=in.(link,review,public)&select=id,title,descr,icon,kind,tpl,status,plays,likes,created_at,author,profiles(nick,role)`);
  const g = rows && rows[0];
  if (!g) return notFound(res);
  const kid = publicNick(await publicKids([g.author]), g.author, '', g.profiles?.role) === KID_NICK;   // автор — ребёнок до 13: без ника и профиля
  const nick = kid ? KID_NICK : g.profiles?.nick || 'игрок';
  // Возрастная метка (age.sql: age_rating — выбрал автор, проверил модератор). Отдельным запросом: до age.sql колонки нет
  const ar = (await safeSelect('ugc_games', `id=eq.${id}&select=age_rating`))?.[0]?.age_rating;
  const age = [0, 6, 12, 16, 18].includes(+ar) ? +ar : UGC_AGE;
  const more = await maskAuthors((await safeSelect('ugc_games', `author=eq.${g.author}&status=eq.public&id=neq.${id}&select=id,title,icon,plays,author,profiles(nick,role)&order=plays.desc&limit=6`)) || []);
  const authorGames = (await safeSelect('ugc_games', `author=eq.${g.author}&status=eq.public&select=plays`)) || [];
  const totalPlays = authorGames.reduce((a, x) => a + (x.plays || 0), 0);
  const pub = g.status === 'public';
  const url = `${SITE}/g/${id}`, playUrl = g.kind === 'place' ? `/play/studio3d/play/${id}` : `/play/studio/play/${id}`;
  const title = kid ? `${g.title} — игра игрока` : `${g.title} — игра от ${nick}`;
  const description = (g.descr ? g.descr + ' ' : '') + `Играй онлайн бесплатно: «${g.title}» — игру сделал ${kid ? 'игрок сайта' : nick} в Студии игр на сайте dan4ik37. Сделай и свою — без кода!`;
  const since = new Date(g.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const ld = { '@context': 'https://schema.org', '@type': 'VideoGame', name: g.title, url, description, inLanguage: 'ru', genre: 'Казуальная игра', contentRating: `${age}+`,
    gamePlatform: 'Браузер', applicationCategory: 'Game', operatingSystem: 'Any', datePublished: String(g.created_at).slice(0, 10),
    author: { '@type': 'Person', name: nick }, offers: { '@type': 'Offer', price: '0', priceCurrency: 'RUB' },
    interactionStatistic: { '@type': 'InteractionCounter', interactionType: 'https://schema.org/PlayAction', userInteractionCount: g.plays || 0 } };
  const body = `
<main class="wrap" data-age-page="${age}" data-age-title="${esc(g.title)}" data-age-why="Игра игрока: метку выбрал автор, проверяет модератор.">
  <nav class="crumbs"><a href="/">Главная</a> › <a href="/games">Игры</a> › <a href="/studio">Студия игр</a> › <span>${esc(g.title)}</span></nav>
  <section class="ug-hero">
    <span class="ug-big">${esc(g.icon || '🎮')}</span>
    <div class="ug-hero-b">
      <h1>${esc(g.title)}</h1>
      <p class="ug-meta">${ageBadge(age, { title: 'Метку выбрал автор, проверяет модератор' })} 👁 ${num(g.plays)} ${plural(g.plays, 'запуск', 'запуска', 'запусков')} · ❤️ ${num(g.likes)} · ${g.kind === 'tpl' ? 'сделана на шаблоне' : g.kind === 'place' ? '3D-мир из «Студии 3D»' : 'своим кодом'} · ${esc(since)}</p>
      ${g.descr ? `<p class="lead">${esc(g.descr)}</p>` : ''}
      <a class="btn btn-acc ug-play" href="${playUrl}">▶ Играть</a>
    </div>
  </section>
  <section class="ug-author">
    <span class="ug-au-ava">👤</span>
    <div><span class="ug-au-lbl">Автор игры</span>${kid ? `<span class="ug-au-nick">${esc(nick)}</span>` : `<a class="ug-au-nick" href="/profile/${esc(g.author)}">${esc(nick)}</a>`}${ROLE[g.profiles?.role] ? ` <span class="ug-role">${ROLE[g.profiles.role]}</span>` : ''}
      <small>${authorGames.length ? `${num(authorGames.length)} ${plural(authorGames.length, 'игра', 'игры', 'игр')} в каталоге · ${num(totalPlays)} ${plural(totalPlays, 'запуск', 'запуска', 'запусков')}` : 'первая игра автора'}</small></div>
    ${kid ? '' : `<a class="btn btn-ghost" href="/profile/${esc(g.author)}">Профиль</a>`}
  </section>
  ${pub ? '<div data-ad="seo_game" hidden></div>' : ''}
  ${more.length ? `<section class="box"><h2>Ещё игры автора</h2><div class="ug-grid">${more.map(card).join('')}</div></section>` : ''}
  <aside class="join"><div><b>Сделай свою игру — без кода</b><span>Раннер, ловилка, викторина, космобой: выбери шаблон, поставь своего героя и цвета — и зови друзей по ссылке. Или опиши идею, и ИИ напишет код.</span></div><a class="btn btn-acc" href="/studio">🛠️ В студию</a></aside>
  <p class="ug-warn">Игру сделал игрок сайта. Никогда не вводи в играх пароли и личные данные. Нашёл нарушение — нажми ⚠️ на странице игры.</p>
</main>`;
  res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(page({ title, description, url, image: `${SITE}/img/share/studio.png`, ld, body, css: CSS, noindex: !pub || INDEX_DIET, noAds: !pub, ogType: 'website' }));   // индекс-диета 14.11: игра из шаблона + пара строк описания — не в поиск (page.js INDEX_DIET)
}

async function studioPage(req, res, code = DEFAULT_LANG){
  const X = code === DEFAULT_LANG ? null : langOf(code).pack.studio, x = (k, ru) => X?.[k] ?? ru;   // строка на языке страницы или русская
  const P = prefix(code);
  const top = (await safeSelect('ugc_games', 'status=eq.public&select=id,title,icon,plays,author,profiles(nick,role)&order=plays.desc&limit=12')) || [];
  const fresh = (await safeSelect('ugc_games', 'status=eq.public&select=id,title,icon,plays,author,profiles(nick,role)&order=created_at.desc&limit=6')) || [];
  await maskAuthors([...top, ...fresh]);
  const url = `${SITE}${P}/studio`;
  const faq = X?.faq || [
    ['Нужно ли уметь программировать?', 'Нет. Выбери шаблон — раннер, ловилку, летуна, тапалку, викторину или космобой — и поменяй героя, предметы, цвета, скорость и надписи. Игра собирается сама, а изменения видны сразу.'],
    ['Это бесплатно?', 'Да, полностью. Нужен только аккаунт на сайте, чтобы сохранить игру и дать ссылку друзьям. Без входа игра хранится в браузере.'],
    ['Как сделать игру с помощью ИИ?', 'В режиме «Свой код + ИИ» опиши идею игры и нажми «Скопировать задание для ИИ». Вставь его в DeepSeek, GigaChat, Алису или ChatGPT, скопируй ответ с кодом и вставь в студию — игра запустится. Если будет ошибка, студия подскажет, что переслать ИИ.'],
    ['Как позвать друзей поиграть?', 'Нажми «🔗 Ссылка для друзей» — ссылка скопируется. По ней игра открывается сразу, а рекорды и «Вызвать друга» помогут посоревноваться.'],
    ['Как попасть в каталог?', 'Нажми «🌍 В каталог». Модератор проверит игру (без оскорблений, взрослого контента и азартных игр) — и её увидят все игроки сайта.'],
    ['Что получает автор?', 'Монеты сайта 🪙: каждые 10 запусков твоей игры другими игроками приносят монету (до 100 в день). Монеты тратятся на героев, одежду и аксессуары персонажа.'],
  ];
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', name: x('ldName', 'Студия игр — конструктор игр онлайн'), url, applicationCategory: 'GameApplication', operatingSystem: 'Any', inLanguage: langOf(code).hreflang, offers: { '@type': 'Offer', price: '0', priceCurrency: 'RUB' } },
    { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ] };
  const body = `
<main class="wrap">
  <nav class="crumbs"><a href="${esc(P + '/')}">${esc(x('home', 'Главная'))}</a> › <a href="${esc(P + '/games')}">${esc(x('games', 'Игры'))}</a> › <span>${esc(x('crumb', 'Студия игр'))}</span></nav>
  <h1>${esc(x('h1', 'Конструктор игр онлайн: сделай свою игру бесплатно'))}</h1>
  <p class="lead">${esc(x('lead', 'Студия игр на сайте Денчика: выбери шаблон, поставь своего героя, предметы и цвета — и игра готова. Без кода и без скачивания, прямо в браузере, на телефоне и компьютере. А можно и своим кодом: опиши идею — ИИ напишет игру, студия её запустит.'))}</p>
  <a class="btn btn-acc ug-play" href="${esc(P + '/play/studio')}">${esc(x('open', '🛠️ Открыть студию'))}</a>
  <section class="box"><h2>${esc(x('howH', 'Как это работает'))}</h2><ol class="ug-steps">
    ${x('steps', [['Выбери шаблон', ' — или режим «Свой код + ИИ».'], ['Настрой игру', ': герой, враги, бонусы, цвета, скорость, жизни, свои вопросы в викторине.'], ['Позови друзей', ' по ссылке и соревнуйтесь в рекордах. Лучшие игры попадают в каталог.']]).map(([b, t]) => `<li><b>${esc(b)}</b>${esc(t)}</li>`).join('\n    ')}
  </ol></section>
  <section class="box"><h2>${esc(x('tplH', 'Шаблоны игр'))}</h2><div class="ug-tpls">${x('templates', TEMPLATES).map(([i, n, d]) => `<a class="ug-tpl" href="${esc(P + '/play/studio')}"><span>${i}</span><b>${esc(n)}</b><small>${esc(d)}</small></a>`).join('')}</div></section>
  ${top.length ? `<section class="box"><h2>${esc(x('topH', 'Популярные игры игроков'))}</h2><div class="ug-grid">${top.map(card).join('')}</div></section>` : ''}
  ${fresh.length ? `<section class="box"><h2>${esc(x('newH', 'Новые игры'))}</h2><div class="ug-grid">${fresh.map(card).join('')}</div></section>` : ''}
  <div data-ad="seo_game" hidden></div>
  <section class="box faq"><h2>${esc(x('faqH', 'Частые вопросы'))}</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>
  <aside class="join"><div><b>${esc(x('joinH', 'Играть в готовые игры'))}</b><span>${esc(x('joinT', 'Орда, Арена, шахматы, Дурак, «5 букв» и ещё 30 игр сайта — с ботами и с друзьями онлайн.'))}</span></div><a class="btn btn-acc" href="${esc(P + '/games')}">${esc(x('allGames', '🎮 Все игры'))}</a></aside>
</main>`;
  res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(page({ title: x('title', 'Конструктор игр онлайн — сделай свою игру бесплатно | Студия игр'), description: x('desc', 'Сделай свою игру онлайн без кода: раннер, ловилка, летун, викторина, космобой. Свой герой, цвета и правила — и ссылка для друзей. Или своим кодом с помощью ИИ. Бесплатно.'), url, image: `${SITE}/img/share/studio.png`, ld, body, css: CSS, lang: code, alt: altsOf('/studio', 'studio') }));
}

function notFound(res){
  res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(page({ title: 'Игра не найдена — Студия игр', description: 'Игра удалена, скрыта автором или ещё не опубликована.', body: `<main class="wrap"><h1>Игра не найдена</h1><p class="lead">Её удалили, скрыли или ещё не опубликовали по ссылке.</p><a class="btn btn-acc" href="/studio">🛠️ Студия игр</a> <a class="btn btn-ghost" href="/games">🎮 Все игры</a></main>`, noindex: true, css: CSS }));
}

const CSS = `
.ug-hero{display:flex;gap:1.2rem;align-items:center;flex-wrap:wrap;margin-top:.6rem}
.ug-big{font-size:5rem;line-height:1;filter:drop-shadow(0 10px 24px rgba(0,0,0,.4))}
.ug-hero-b{flex:1;min-width:240px}
.ug-hero h1{margin:0 0 .35rem}
.ug-meta{color:var(--muted);font-size:.85rem;font-weight:600;margin:0 0 .6rem}
.ug-play{margin-top:.6rem;font-size:1.05rem;padding:.8rem 1.6rem}
.ug-author{display:flex;align-items:center;gap:.9rem;flex-wrap:wrap;margin-top:1.2rem;padding:1rem 1.2rem;border-radius:16px;background:var(--card);border:1px solid var(--line)}
.ug-author>div{flex:1;min-width:180px;display:flex;flex-direction:column;gap:.15rem}
.ug-au-ava{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-size:1.6rem;background:rgba(155,109,255,.2)}
.ug-au-lbl{font-size:.68rem;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.ug-au-nick{font-weight:800;font-size:1.1rem;text-decoration:none}
.ug-role{font-size:.7rem;font-weight:800;padding:.1rem .45rem;border-radius:999px;background:rgba(255,45,85,.18);color:var(--pink-t)}
.ug-author small{color:var(--muted);font-size:.8rem}
.box{margin-top:1.4rem;padding:1.2rem 1.4rem;border-radius:16px;background:var(--card);border:1px solid var(--line)}
.ug-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:.7rem;margin-top:.7rem}
.ug-card{display:flex;flex-direction:column;align-items:center;gap:.25rem;padding:1rem .6rem;border-radius:14px;background:rgba(var(--fg-rgb),.04);border:1px solid var(--line);text-decoration:none;text-align:center}
.ug-card:hover{border-color:var(--accent)}
.ug-ic{font-size:2.3rem;line-height:1.1}
.ug-card b{font-size:.88rem;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ug-card small{color:var(--muted);font-size:.72rem}
.ug-steps{margin:.6rem 0 0;padding-left:1.3rem;display:flex;flex-direction:column;gap:.4rem;font-size:.92rem}
.ug-tpls{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.7rem;margin-top:.7rem}
.ug-tpl{display:flex;flex-direction:column;gap:.2rem;padding:.9rem;border-radius:14px;background:rgba(var(--fg-rgb),.04);border:1px solid var(--line);text-decoration:none}
.ug-tpl span{font-size:1.8rem}
.ug-tpl small{color:var(--muted);font-size:.78rem;line-height:1.4}
.ug-warn{color:var(--muted);font-size:.75rem;text-align:center;margin-top:1.2rem}
.faq details{border-top:1px solid var(--line);padding:.75rem 0}
.faq details:first-of-type{border-top:0;padding-top:0}
.faq summary{cursor:pointer;font-weight:700;font-size:.92rem}
.faq p{margin-top:.5rem;font-size:.9rem;color:rgba(var(--text-rgb),.8)}
`;
