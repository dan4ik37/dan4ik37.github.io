// /about — «Кто такой dan4ik37»: справка об авторе для людей, поисковиков и ИИ-помощников (ChatGPT, Алиса и др.
// отвечают по тому, что нашли в поиске). Только настоящие данные: цифры YouTube (getChannelStats), игры — по названиям
// всех роликов (TOPICS), первое/последнее видео — из списка загрузок. Ничего не выдумывать: личных фактов (имя,
// возраст, город) здесь нет, пока их не даст сам владелец.
import { SITE, ALL_UPLOADS, getUploads, getChannelStats, isGambling, esc, fmtCount, SNAPSHOT_AT } from '../yt.js';
import { videoFromSnapshot } from '../video-snap.js';
import { page, YT_CHANNEL, SITE_LD, SAME_AS, DEVLOG_URL } from '../page.js';
import { TOPICS } from '../topics.js';
import { GAME_PAGES } from '../games-seo.js';
import { QUIZZES } from '../quizzes.js';
import { TOOLS } from './sitemap-page.js';
import { langOf, pageLang, prefix, DEFAULT_LANG } from '../i18n/langs.js';   // /en/about — тексты i18n/<lang>/about.js
import { altsOf } from '../i18n/pages.js';   // инструменты для игроков — список карты сайта

const SOCIAL = ['YouTube', 'Twitch', 'TikTok', 'ВКонтакте', 'Telegram'].map((n, i) => [n, SAME_AS[i]]);   // адреса — page.js SAME_AS
const ruDate = d => new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Moscow' });
const num = n => Number(n || 0).toLocaleString('ru-RU');

export default async function handler(req, res) {
  const code = pageLang(req.query.lang, 'about');
  if (!code) { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.status(404).send(page({ title: 'Страница не найдена — dan4ik37', body: '<main class="wrap narrow"><h1>Страница не найдена</h1><p><a class="btn btn-acc" href="/about">О сайте →</a></p></main>', noindex: true })); return; }
  const url = `${SITE}/about`;
  let ch = null, vids = [];
  try { ch = await getChannelStats(); } catch (e) { /* без цифр — страница всё равно нужна */ }
  try { vids = await getUploads(ALL_UPLOADS); } catch (e) { /* без списка роликов */ }
  const since = ch?.publishedAt ? ruDate(ch.publishedAt) : '';
  const today = ruDate(Date.now());
  const games = TOPICS.map(t => ({ t, n: vids.filter(v => t.re.test(v.title)).length })).filter(x => x.n >= 30).sort((a, b) => b.n - a.n);
  const top = games.slice(0, 6).map(x => x.t.name);
  const first = vids[vids.length - 1], last = vids[0];
  // Самые просматриваемые ролики (просмотры — из снимка, без кейсов/депозита): кто ищет автора, хочет увидеть лучшее
  const best = vids.map(v => ({ v, views: +(videoFromSnapshot(v.id)?.statistics?.viewCount || 0) }))
    .filter(x => x.views && !isGambling(x.v.title)).sort((a, b) => b.views - a.views).slice(0, 5);
  const subs = ch ? num(ch.subscriberCount) : '', views = ch ? fmtCount(ch.viewCount) : '', count = ch ? num(ch.videoCount) : num(vids.length);

  if (code !== DEFAULT_LANG) return foreignAbout(res, code, { ch, vids, games, since: ch?.publishedAt || '', count, subs, views });
  const lead = `dan4ik37 (читается «Денчик37») — русскоязычный ютубер и стример, автор игрового YouTube-канала ${ch?.title || 'Dan4ik37'} (${ch?.handle || '@dan4ik37'}).`
    + (since ? ` Канал ведётся с ${since}: ${count} видео, ${subs} подписчиков и ${views} просмотров (данные YouTube на ${today}).` : '');
  const faq = [
    ['Кто такой dan4ik37?', lead],
    ['Как читается ник dan4ik37?', '«Денчик37»: цифра 4 заменяет букву «ч», как часто делают в никах.'],
    ...(ch ? [['Сколько подписчиков у dan4ik37?', `На YouTube-канале ${ch.title} — ${subs} подписчиков и ${views} просмотров (на ${today}).`]] : []),
    ...(top.length ? [['Во что играет dan4ik37?', `Больше всего роликов на канале по играм: ${top.join(', ')}. Ещё — хорроры, инди и шортсы с моментами со стримов.`]] : []),
    ['Где стримит dan4ik37?', 'Прямые эфиры — на Twitch (twitch.tv/dan4ik37), ролики и шортсы — на YouTube, клипы — в TikTok. Анонсы — в Telegram и ВКонтакте.'],
    ...(since ? [['Когда dan4ik37 создал канал?', `YouTube-канал создан ${since}.${first ? ` Самое раннее видео в списке загрузок — «${first.title}» (${ruDate(first.publishedAt)}).` : ''}`]] : []),
    ['Как связаться с dan4ik37?', 'По рекламе и сотрудничеству — почта dan4ik37k@gmail.com или раздел «Реклама» на сайте. Пообщаться — в чате на сайте www.dan4ik37.com и на стримах.'],
  ];
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'ProfilePage', url, name: 'Кто такой dan4ik37', inLanguage: 'ru', dateModified: new Date().toISOString().slice(0, 10), mainEntity: { '@id': SITE + '/#person' } },
    { '@type': 'Person', '@id': SITE + '/#person', name: 'dan4ik37', alternateName: ['Денчик37', 'Dan4ik37', ch?.handle || '@dan4ik37'], url: SITE + '/',
      image: ch?.thumb || SITE + '/icon-512.png', description: lead, jobTitle: 'Ютубер и стример', knowsLanguage: 'ru',
      sameAs: SOCIAL.map(s => s[1]),
      ...(ch ? { agentInteractionStatistic: { '@type': 'InteractionCounter', interactionType: 'https://schema.org/FollowAction', userInteractionCount: +ch.subscriberCount } } : {}) },
    ...SITE_LD,
    { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ] };
  const fact = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '';
  const body = `
<main class="wrap">
  <nav class="crumbs"><a href="/">Главная</a> › <span>Кто такой dan4ik37</span></nav>
  <h1>Кто такой dan4ik37 (Денчик37) и что есть на сайте</h1>
  <p class="lead">${esc(lead)}</p>
  <dl class="ab-facts">
    ${fact('YouTube-канал', `<a href="${YT_CHANNEL}" target="_blank" rel="noopener">${esc(ch?.title || 'Dan4ik37')} · ${esc(ch?.handle || '@dan4ik37')}</a>`)}
    ${fact('На YouTube с', esc(since))}
    ${fact('Видео', esc(count))}
    ${fact('Подписчики', esc(subs))}
    ${fact('Просмотры', ch ? esc(num(ch.viewCount)) : '')}
    ${fact('Стримы', '<a href="https://www.twitch.tv/dan4ik37" target="_blank" rel="noopener">Twitch — dan4ik37</a>')}
    ${fact('Сайт', '<a href="/">www.dan4ik37.com</a> — чат, игры с друзьями, все видео')}
  </dl>
  ${games.length ? `<section class="box"><h2>Во что играет</h2><p>Темы по названиям всех ${esc(num(vids.length))} роликов канала:</p>
    <ul class="ab-games">${games.slice(0, 12).map(x => `<li><a href="/topic/${x.t.slug}">${esc(x.t.name)}</a><span>${esc(num(x.n))} видео</span></li>`).join('')}</ul>
    <p class="muted">Все темы — <a href="/topics">«Игры канала»</a>, по годам — <a href="/history">«История канала»</a>.</p></section>` : ''}
  ${best.length ? `<section class="box"><h2>Самые популярные ролики</h2><ol class="ab-best">${best.map(x => `<li><a href="/v/${esc(x.v.id)}">${esc(x.v.title)}</a><span>👁 ${esc(fmtCount(x.views))}</span></li>`).join('')}</ol>
    <p class="muted">Просмотры — данные YouTube на ${esc(ruDate(Date.parse(SNAPSHOT_AT)))}. <a href="/top">Весь топ видео и шортсов →</a></p></section>` : ''}
  ${first && last ? `<section class="box"><h2>Первое и последнее видео</h2><ul class="ab-vids">
    <li><small>Самое раннее в списке загрузок · ${esc(ruDate(first.publishedAt))}</small><a href="/v/${esc(first.id)}">${esc(first.title)}</a></li>
    <li><small>Самое новое · ${esc(ruDate(last.publishedAt))}</small><a href="/v/${esc(last.id)}">${esc(last.title)}</a></li>
  </ul><p class="muted"><a href="/top">Самые популярные видео →</a> · <a href="/videos">Все видео по годам →</a></p></section>` : ''}
  <section class="box"><h2>Где найти dan4ik37</h2><div class="ab-soc">${SOCIAL.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</div></section>
  <section class="box"><h2>Сайт dan4ik37</h2><ul>
    <li><a href="/chat">Живой чат</a> — общий чат сайта и чат Twitch, уровни и XP за активность.</li>
    <li><a href="/games">Онлайн-игры с друзьями</a> — «5 букв» со словом дня, морской бой, города, шашки и другие, по ссылке без регистрации.</li>
    <li><a href="/quiz">Тесты</a> — какой ты моб из Майнкрафта, кто ты из FNAF и Роблокса, какой ты зритель.</li>
    <li>Полезное для игроков — <a href="/tools/nick">генератор ников</a>, <a href="/tools/fonts">шрифты для ника</a>, <a href="/tools/cps">CPS тест</a>, <a href="/tools/wheel">колесо фортуны</a>, <a href="/tools/random">генератор случайных чисел</a>, <a href="/tools/typing">тест скорости печати</a>, <a href="/tools/photo">фоторедактор онлайн</a>.</li>
    <li><a href="/vip">VIP</a> за поддержку — цветной ник, стикеры, своя тема сайта.</li>
  </ul></section>
  <section class="box" id="site"><h2>Что за сайт</h2>
    <p>www.dan4ik37.com — сайт Денчика37, автора канала. Здесь собраны его ролики и стримы, а ещё то, чего на YouTube нет:
    ${esc(String(GAME_PAGES.length))} браузерных игр, в которые можно играть одному, с ботом или с другом по ссылке, ${esc(String(QUIZZES.length))} тестов,
    ${TOOLS.length} инструментов для игроков, форум со статьями и гайдами, «Идеи для видео», где зрители предлагают темы роликов, и живой чат.
    Всё бесплатно, большинство разделов работает без регистрации. Полный список — <a href="/sitemap">«Карта сайта»</a>.</p></section>
  <section class="box" id="how"><h2>Как сделаны игры и инструменты</h2><ul>
    <li>Игры, тесты и инструменты написаны для этого сайта и открываются прямо в браузере — на телефоне и на компьютере, без установки.</li>
    <li>Правила в играх одинаковые на любом устройстве: игра считает ход с постоянным шагом, поэтому слабый телефон и мощный компьютер
      играют по одним и тем же законам — меняется только качество картинки.</li>
    <li>Рекорды проверяет сервер: у каждой игры есть предел очков за раунд, поэтому в таблицах лидеров нет «накрученных» результатов.
      Ничего купленного не даёт преимущества в рейтингах, турнирах и тестах.</li>
    <li>Для графики и физики используются открытые библиотеки с разрешительными лицензиями (например, three.js и Rapier).</li>
    <li>Шумоподавление микрофона в голосовых (пробное, по умолчанию выключено) — RNNoise в переводе на Rust, библиотека nnnoiseless,
      лицензия BSD-3-Clause: © 2020 Joe Neeman, © 2017 Mozilla, © 2007–2017 Jean-Marc Valin, © 2005–2017 Xiph.Org Foundation,
      © 2003–2004 Mark Borgerding. Звук обрабатывается только на устройстве и никуда дополнительно не отправляется.</li>
    <li>Для больших 3D-игр сайта делается новый движок на языке Rust: один и тот же код работает и как программа для компьютера, и в
      браузере через WebAssembly. Первая сборка — планета, по которой можно ходить и копать${DEVLOG_URL ? `; что сделано за неделю — в <a href="${DEVLOG_URL}">«Дневнике разработки»</a>` : ''}.</li>
  </ul></section>
${SAFETY_RU}
  <section class="box" id="contact"><h2>Как связаться</h2><ul>
    <li>Реклама, сотрудничество, вопросы о данных и покупках — почта <a href="mailto:dan4ik37k@gmail.com">dan4ik37k@gmail.com</a>; реквизиты — <a href="/contacts">«Контакты»</a>.</li>
    <li>Предложить тему ролика — <a href="/ideas">«Идеи для видео»</a>, обсудить игры — <a href="/forum">форум</a>, пообщаться — <a href="/chat">чат</a> и стримы на Twitch.</li>
    <li>Ошибка на сайте — напиши на почту или в чат, с адресом страницы и что случилось.</li>
  </ul></section>
  <section class="box faq"><h2>Частые вопросы</h2>${faq.map(([q, a]) => `<details${q.startsWith('Кто') ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>
</main>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', ch ? 'public, s-maxage=21600, stale-while-revalidate=604800' : 'public, s-maxage=600');
  res.status(200).send(page({
    title: 'Кто такой dan4ik37 (Денчик37) — ютубер и стример | dan4ik37',
    description: lead.slice(0, 300),
    url, image: SITE + '/img/share/about.png', ld, body, css: CSS, ogType: 'profile', alt: altsOf('/about', 'about')
  }));
}

// «Модерация и защита детей» — правила владельца: на других языках показываются по-русски с короткой пометкой, не переводятся
const SAFETY_RU = `  <section class="box" id="safety"><h2>Модерация и защита детей</h2><ul>
    <li>Сайт помечен как 12+. У каждой игры, раздела и темы роликов своя возрастная метка — от 0+ до 18+; ролики 18+ несовершеннолетним не показываются.</li>
    <li>Возраст спрашиваем только годом рождения, и указывать его необязательно. Год видит только сам человек — ни модераторы, ни администрация, ни другие игроки.</li>
    <li>Детям до 13 лет взрослые не могут писать в личные сообщения, звонить и отправлять заявки в друзья; до 9 лет чаты доступны
      только для чтения и реакций. В общем чате и сообществах ребёнку не видны чужие ссылки и контакты.</li>
    <li>В чате и сообществах работает автомодерация (мат, флуд, сообщения капсом), на любое сообщение можно пожаловаться. Модераторы
      удаляют нарушения, выдают мут и бан, каждое их действие записывается в журнал.</li>
    <li>Статьи форума и игры, которые сделали игроки, попадают в общий каталог только после проверки; возрастную метку игры ставит автор, а модератор её проверяет.</li>
    <li>Реклама стоит только рядом с собственным содержимым сайта — играми, тестами и инструментами: не на страницах ошибок и не во время игры,
      а после раунда. Детям и тем, кто не указал возраст, Google показывает только неперсонализированную рекламу. Подробно — <a href="/privacy">«Политика конфиденциальности»</a>.</li>
  </ul></section>`;

// /<lang>/about: те же настоящие данные (YouTube, темы роликов, число игр, тестов, инструментов), слова — i18n/<lang>/about.js.
// Названия роликов и тем по-русски (содержимое канала) здесь не выводятся; правила для детей — SAFETY_RU по-русски с пометкой.
function foreignAbout(res, code, { ch, vids, games, since, count, subs, views }){
  const A = langOf(code).pack.about, L = langOf(code), P = prefix(code);
  const loc = L.hreflang, url = SITE + P + '/about';
  const dt = d => new Date(d).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Moscow' });
  const n = v => Number(v || 0).toLocaleString(loc);
  const short = v => new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 1 }).format(+v || 0);
  const fill = (str, o) => String(str).replace(/\{(\w+)\}/g, (m, k) => o[k] != null ? String(o[k]) : m);
  const V = { title: ch?.title || 'Dan4ik37', handle: ch?.handle || '@dan4ik37', since: since ? dt(since) : '', today: dt(Date.now()),
    // числа — по правилам языка страницы (раньше на /en/about стояло «8,1 млн views»)
    count: ch ? n(ch.videoCount) : n(vids.length), subs: ch ? n(ch.subscriberCount) : '', views: ch ? short(ch.viewCount) : '',
    games: GAME_PAGES.length, quizzes: QUIZZES.length, tools: TOOLS.length };
  const lead = fill(A.lead, V) + (since ? ' ' + fill(A.leadStats, V) : '');
  const latin = games.map(x => x.t.name.replace(/\s*\([^)]*[\u0400-\u04FF][^)]*\)/g, '')).filter(x => !/[\u0400-\u04FF]/.test(x)).slice(0, 8);
  const faq = A.faq.filter(([, , need]) => !need || (need === 'ch' ? ch : need === 'top' ? latin.length : true)).map(([q, a]) => [q, fill(a, { ...V, lead, top: latin.join(', ') })]);
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'ProfilePage', url, name: A.h1, inLanguage: loc, dateModified: new Date().toISOString().slice(0, 10), mainEntity: { '@id': SITE + '/#person' } },
    ...SITE_LD,
    { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ] };
  const fact = (k, v) => v ? `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>` : '';
  const li = arr => arr.map(([href, label, rest]) => `<li>${href ? `<a href="${esc(href)}"${/^\/(en|kk|uk)\//.test(href) ? '' : ' hreflang="ru"'}>${esc(label)}</a>` : esc(label)}${esc(rest || '')}</li>`).join('');
  const body = `
<main class="wrap">
  <nav class="crumbs"><a href="${esc(P + '/')}">${esc(A.home)}</a> › <span>${esc(A.crumb)}</span></nav>
  <h1>${esc(A.h1)}</h1>
  <p class="lead">${esc(lead)}</p>
  <dl class="ab-facts">
    ${fact(A.fYt, `<a href="${YT_CHANNEL}" target="_blank" rel="noopener">${esc(V.title)} · ${esc(V.handle)}</a>`)}
    ${fact(A.fSince, esc(V.since))}
    ${fact(A.fVideos, esc(count))}
    ${fact(A.fSubs, esc(subs))}
    ${fact(A.fViews, ch ? esc(n(ch.viewCount)) : '')}
    ${fact(A.fStreams, '<a href="https://www.twitch.tv/dan4ik37" target="_blank" rel="noopener">Twitch — dan4ik37</a>')}
    ${fact(A.fSite, `<a href="${esc(P + '/')}">www.dan4ik37.com</a> — ${esc(A.fSiteT)}`)}
  </dl>
  ${latin.length ? `<section class="box"><h2>${esc(A.playsH)}</h2><p>${esc(fill(A.playsT, { n: n(vids.length) }))}</p><ul class="ab-games">${latin.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
  <section class="box"><h2>${esc(A.findH)}</h2><div class="ab-soc">${SOCIAL.map(([nm, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(nm === 'ВКонтакте' ? 'VK' : nm)}</a>`).join('')}<a href="https://discord.gg/Z2Thp46WvR" target="_blank" rel="noopener">Discord</a></div></section>
  <section class="box" id="site"><h2>${esc(A.siteH)}</h2><p>${esc(fill(A.siteT, V))}</p><ul>${li(A.siteList.map(([h, l, r]) => [h && h.replace(/^\{P\}/, P), l, r]))}</ul></section>
  <section class="box" id="how"><h2>${esc(A.howH)}</h2><ul>${A.how.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
  <div class="ab-ru"><p class="muted">${esc(A.safetyNote)}</p><div lang="ru">${SAFETY_RU}</div></div>
  <section class="box" id="contact"><h2>${esc(A.contactH)}</h2><ul>${A.contact.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
  <section class="box faq"><h2>${esc(A.faqH)}</h2>${faq.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>
</main>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', ch ? 'public, s-maxage=21600, stale-while-revalidate=604800' : 'public, s-maxage=600');
  res.status(200).send(page({ title: A.title, description: lead.slice(0, 300), url, image: SITE + '/img/share/about.png', ld, body, css: CSS + '.ab-ru{margin-top:1.4rem}.ab-ru>p{font-size:.8rem}.ab-ru .box{margin-top:.5rem}', ogType: 'profile', lang: code, alt: altsOf('/about', 'about') }));
}

const CSS = `
.crumbs{font-size:.78rem;color:var(--muted);margin-bottom:1rem}
.crumbs a{text-decoration:none}
.lead{margin-top:.8rem;color:rgba(var(--text-rgb),.9);max-width:820px;font-size:1rem}
.ab-facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:.6rem;margin-top:1.4rem}
.ab-facts div{padding:.8rem 1rem;border-radius:14px;background:var(--card);border:1px solid var(--line)}
.ab-facts dt{font-size:.68rem;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.ab-facts dd{margin-top:.2rem;font-weight:700;font-size:.95rem}
.ab-facts a,.box a{color:var(--link)}
.box{margin-top:1.4rem;padding:1.2rem 1.4rem;border-radius:16px;background:var(--card);border:1px solid var(--line)}
.box p{font-size:.9rem;color:rgba(var(--text-rgb),.86)}
.box ul{padding-left:1.2rem;display:flex;flex-direction:column;gap:.45rem;font-size:.9rem;color:rgba(var(--text-rgb),.86)}
.ab-games{list-style:none;padding:0!important;display:grid!important;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:.45rem!important;margin:.7rem 0}
.ab-games li{display:flex;justify-content:space-between;gap:.5rem;padding:.55rem .8rem;border-radius:10px;background:rgba(var(--fg-rgb),.04)}
.ab-games span{color:var(--muted);white-space:nowrap}
.ab-vids{list-style:none;padding:0!important;margin-top:.6rem}
.ab-vids li{display:flex;flex-direction:column;gap:.15rem;padding:.6rem .8rem;border-radius:10px;background:rgba(var(--fg-rgb),.04)}
.ab-vids small{color:var(--muted);font-size:.72rem}
.ab-best{padding-left:1.4rem!important;gap:.5rem!important}
.ab-best li{display:flex;justify-content:space-between;gap:.8rem;align-items:baseline}
.ab-best li span{color:var(--muted);white-space:nowrap;font-size:.8rem}
.ab-soc{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.6rem}
.ab-soc a{display:inline-flex;align-items:center;min-height:40px;padding:.45rem .9rem;border-radius:10px;border:1px solid var(--line);background:rgba(var(--fg-rgb),.04);color:var(--text)!important;text-decoration:none;font-weight:700;font-size:.85rem}
.faq details{border-top:1px solid var(--line);padding:.75rem 0}
.faq details:first-of-type{border-top:0;padding-top:0}
.faq summary{cursor:pointer;font-weight:700;font-size:.92rem}
.faq p{margin-top:.5rem}
`;
