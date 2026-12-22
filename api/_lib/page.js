// api/_lib/page.js — общий HTML-шаблон серверных страниц (/v/<id>, /games, /games/<id>):
// шапка, подвал, мета-теги, JSON-LD, AdSense и стили. Своё у страницы — body, script и css.
import { esc } from './yt.js';
import { ERR_HEAD } from './errlog.js';
import { langOf, t, DEFAULT_LANG, prefix, altLinks } from './i18n/langs.js';   // языки серверных страниц (статьи /<lang>/articles): шапка, подвал, lang, og:locale   // мониторинг ошибок сайта, этап 1 (docs/OPS.md): ~1 КБ в <head>, ничего не делает, пока нет ошибок

export const YT_CHANNEL = 'https://www.youtube.com/channel/UCztYAfPrieiG6kI93yE-Hdg';
// Возраст (js/core/age.js): несовершеннолетнему ролики 18+ спрятаны с первого кадра (d37-h18), возраст не указан — 18+ под
// обложкой «Мне есть 18» (d37-c18). Год — только в браузере посетителя, сервер его не видит. Тот же код — в <head> index.html
export const AGE_HEAD = `<script>(function(){try{var a=JSON.parse(localStorage.getItem('d37_age')||'null')||{},Y=new Date(Date.now()+108e5).getUTCFullYear(),g=a.y>=Y-100&&a.y<=Y-3?Y-a.y-(a.bd==Y?0:1):null,M={child:12,teen:15,teen16:17}[a.fg];if(M&&a.fu>Date.now()&&(g==null||g>M))g=M;var c=g==null?(a.c18?'':'d37-c18'):g<18?'d37-h18':'';if(c)document.documentElement.classList.add(c)}catch(e){}})()</script>`;
// Тема (T-086): светлая / тёмная / «Авто» — до первого кадра (localStorage d37_theme; выбор — ⚙️ «Сайт» → «Тема» в SPA). D — тема
// по умолчанию: поменять здесь И в <head> index.html (тот же код; scripts/ui-test.cjs сверяет). Светлые цвета — CSS ниже (:root[data-theme])
export const THEME_HEAD = `<script>(function(){try{var d=document.documentElement,D='dark',t=localStorage.getItem('d37_theme')||D;d.setAttribute('data-theme-def',D);if(t==='auto')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';if(t==='light')d.setAttribute('data-theme','light')}catch(e){}})()</script>`;
// 👥 Приглашения: ?ref=<код> на любой серверной странице (игра, ролик, /g/, /c/) — запомнить, как js/core/ref.js (первое касание,
// 30 дней, свой код — нет), и убрать из адреса. d37RefStore — и для страницы /r/<код> (routes/ref.js). Код уходит в браузер через
// toString() — снаружи функции ничего не видно; scripts/referral-test.cjs сверяет поведение с D37Ref
function refHead(){
  try {
    var K = 2592e6, C = /^[2-9bcdfghjkmnpqrstvwz]{6}$/, N;
    try { N = new RegExp('^[\\p{L}\\p{N} _.-]{1,24}$', 'u'); } catch (e) { N = /^[\wЀ-ӿ _.-]{1,24}$/; }
    var g = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
    var s = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
    var j = function (k) { try { return JSON.parse(g(k) || 'null'); } catch (e) { return null; } };
    var src = function (p) {
      p = p.replace(/^play(\/|$)/, 'games$1');   // /play/… — настоящий адрес игр (js/ui/router.js)
      return /^games\/world(\/|$)/.test(p) ? 'world' : /^(games\/studio3?d?\/play\/|g\/)/.test(p) ? 'studio'
        : /^games\/[a-z0-9_-]+\/(coop\/)?[a-z0-9]{4,12}$/.test(p) ? 'room' : /^games(\/|$)/.test(p) ? 'game'
        : /^v\//.test(p) ? 'video' : /^(c|chat\/join)\//.test(p) ? 'community' : 'link';
    };
    window.d37RefStore = function (raw, from, place) {
      var c = String(raw == null ? '' : raw).trim().toLowerCase(), x = c.replace(/[\s-]/g, ''), k;
      if (C.test(x)) { c = x; k = 'code'; } else if (N.test(c)) k = 'nick'; else return null;
      var m = j('d37_ref_my');
      if (m && m.c === c) return null;
      var r = j('d37_ref2'), t = Date.now();
      if (r && typeof r.c === 'string' && r.t && t - r.t < K && t >= r.t - 864e5) return r;
      place = /^[A-Za-z0-9/_-]{1,80}$/.test(place || '') ? place : '';
      r = { c: c, k: k, t: t, s: /^[a-z0-9_]{1,16}$/.test(from || '') ? from : src(place), p: place };
      s('d37_ref2', JSON.stringify(r)); s('d37_ref', c);
      return r;
    };
    var u = new URL(location.href), v = u.searchParams.get('ref');
    if (v != null) {
      var p = ((u.hash || '').replace(/^#\/?/, '') || u.pathname.replace(/^\/+/, '')).replace(/^play(\/|$)/, 'games$1').replace(/[^A-Za-z0-9/_-]/g, '').slice(0, 80);
      window.d37RefStore(v, src(p), p);
      u.searchParams.delete('ref');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    }
  } catch (e) {}
}
export const REF_HEAD = `<script>(${refHead.toString()})()</script>`;
// Метка всего сайта (подвал): чат и «Мир Денчика» — общение с незнакомыми; что старше — помечено отдельно (js/core/age.js SITE_AGE)
export const SITE_AGE = 12;
export const AGE_MARK = `<span class="age-mark" title="Сайт для ${SITE_AGE}+: игры, видео и разделы помечены своей меткой (0+…18+)">${SITE_AGE}+</span>`;

// Доверие (AdSense «Бесполезный контент», 14.11.2026): на каждой странице — строка «кто ведёт сайт, карта сайта, новости
// разработки, контакты, данные и реклама» над общим списком ссылок. DEVLOG — адрес «Дневника разработки» (ветка ads-devlog);
// другой адрес — поменять здесь; пусто — ссылка не показывается.
export const DEVLOG_URL = '/news';
export const TRUST_LINKS = [
  ['/about', 'О сайте и авторе'], ['/sitemap', 'Карта сайта'], ...(DEVLOG_URL ? [[DEVLOG_URL, 'Дневник разработки']] : []), ['/articles', 'Статьи'],
  ['/contacts', 'Контакты'], ['/privacy', 'Конфиденциальность'], ['/privacy#ads', 'Реклама и cookie'],
];
// Кто выпускает сайт — для поисковиков (schema.org Organization + WebSite). Те же @id — в <head> index.html и на /about.
const SITE_URL = 'https://www.dan4ik37.com';
export const SAME_AS = [YT_CHANNEL, 'https://www.twitch.tv/dan4ik37', 'https://www.tiktok.com/@.dan4ik37', 'https://vk.com/dan4ik37', 'https://t.me/+LE25p4pQojkyYjli', 'https://discord.gg/Z2Thp46WvR'];
export const SITE_LD = [
  { '@type': 'Organization', '@id': SITE_URL + '/#org', name: 'dan4ik37', alternateName: ['Денчик37', 'Сайт dan4ik37'], url: SITE_URL + '/',
    logo: SITE_URL + '/icon-512.png', email: 'dan4ik37k@gmail.com', founder: { '@id': SITE_URL + '/#person' }, sameAs: SAME_AS },
  { '@type': 'WebSite', '@id': SITE_URL + '/#website', name: 'dan4ik37', alternateName: ['Денчик37', 'Сайт dan4ik37'], url: SITE_URL + '/',
    inLanguage: 'ru', publisher: { '@id': SITE_URL + '/#org' } },
];

// noAds — без рекламы на странице: ни скрипта AdSense, ни мест, ни полоски РСЯ (ролики про кейсы/промокоды на депозит —
// AdSense запрещает рекламу рядом с азартными играми; ad-places.js получает контекст «gambling»)
// spa — у страницы есть раздел сайта-приложения с тем же адресом (/forum/42 ↔ '#/forum/42', js/ui/router.js): вкладка, где сайт уже
// открыт как приложение (sessionStorage d37_spa ставит роутер), сразу уходит в раздел — перезагрузка не выкидывает из приложения.
// Поисковики и новые посетители видят эту страницу. ld — объект или массив объектов JSON-LD
// 05.11.2026: noindex — и без рекламы (404, «временно недоступно», служебные страницы: AdSense не разрешает рекламу на экранах
// ошибок и без своего содержимого — support.google.com/publisherpolicies/answer/11112688).
// share — ссылка-вызов от друга (/tools/cps?s=…, /tools/typing?s=…, /quiz/<тест>?r=…): noindex, чтобы в поиске не было дублей
// (canonical — чистый адрес), но на странице то же своё содержимое (тест, правила, вопросы) — реклама там можно. Только для своих
// страниц: чужой текст из ссылки (варианты колеса, отклонённые идеи) — без рекламы, как раньше. Вернуть как было — SHARE_ADS = false.
export const SHARE_ADS = true;
// Язык страницы (R-LATE-1215-04, docs/I18N.md): переключатель (localStorage d37_lang) → префикс адреса (/en/…) → язык браузера.
// Страница с другими языками (alt) получает hreflang и этот скрипт: выбран другой язык и у страницы он есть — сразу туда; ничего
// не выбрано, страница русская без префикса, а браузер не на языке СНГ — английская версия. Роботов (Googlebot и др.) не уводим.
// Тот же код — в <head> index.html (scripts/i18n-test.mjs сверяет). Выбор языка в шапке — ссылки data-setlang.
export const LANG_HEAD = `<script>(function(){try{var A={},l=document.querySelectorAll('link[rel=alternate][hreflang]'),i,s=null;for(i=0;i<l.length;i++)A[l[i].hreflang]=l[i].href;var c=document.documentElement.lang||'ru',w;try{s=localStorage.getItem('d37_lang')}catch(e){}w=s;if(!w){if(c!=='ru'||/bot|crawl|spider|slurp|lighthouse|preview|headless/i.test(navigator.userAgent))return;var b=String(navigator.languages&&navigator.languages[0]||navigator.language||'').slice(0,2).toLowerCase();if(!b||b==='ru')return;w=/^(uk|kk|be|uz|ky|tg|az|hy|ka)$/.test(b)?b:'en'}if(w!==c&&A[w])location.replace(A[w]+location.search+location.hash)}catch(e){}})()</script>`;
const SETLANG_JS = `<script>document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-setlang]');if(a)try{localStorage.setItem('d37_lang',a.getAttribute('data-setlang'))}catch(er){}});</script>`;
// Ссылка-переключатель на другую версию страницы (в шапке): RU / EN
function langSwitch(cur, alt){
  const o = Object.keys(alt || {}).filter(c => c !== cur && langOf(c));
  return o.map(c => `<a class="lang-sw" href="${esc(alt[c])}" hreflang="${esc(langOf(c).hreflang)}" lang="${esc(c)}" data-setlang="${esc(c)}" title="${esc(langOf(c).name)}">${esc(langOf(c).short || c.toUpperCase())}</a>`).join('');
}
// Реклама на списках роликов (/videos, /top, /topics, /topic/<slug>, /history): там только данные YouTube (названия и превью) —
// для AdSense это «скопированное без своего текста», для YouTube API — III.G.1.d. false — без рекламы; вернуть как было — true.
export const VIDEO_LIST_ADS = false;
// Индекс-диета (14.11.2026): AdSense отклонил сайт за «Бесполезный контент» — Google судит весь сайт, а в поиске были в основном
// страницы без своего текста (2651 /v/<id> с копией описания YouTube, списки роликов, пустые оболочки приложения). Теперь такие
// страницы открываются как раньше, но с noindex (ссылки по ним робот проходит: «noindex» без «nofollow» = follow) и не попадают в карты сайта (api/sitemap.js):
// /v/<id> без ≥ VIDEO_OWN_WORDS слов своего текста, /videos /top /topics /topic/<slug> /history, /ideas*, /forum/t/<метка>,
// статьи форума короче FORUM_MIN_CHARS, игры игроков /g/<id>; оболочки /chat /shorts /profile… — X-Robots-Tag в vercel.json.
// Вернуть как было — INDEX_DIET = false (и убрать заголовки X-Robots-Tag оболочек в vercel.json).
export const INDEX_DIET = true;
// Статья форума в поиске — от стольких знаков своего текста (forum_threads.chars, forum.sql) ≈ 150 слов
export const FORUM_MIN_CHARS = 1000;
// Место рекламы на первом экране (05.11.2026). Место <div data-ad> встаёт, только когда подъезжает снизу (ad-places.js lazyBelow:
// блок не сдвигает видимый текст), — а у тестов /quiz/<тест>, рандомайзера, теста печати и генератора ников оно уже на первом
// экране, и рекламы там не было вовсе. Теперь сразу за местом — крошечный скрипт (SLOT_JS): место на первом экране и не VIP —
// держим его, пока страница рисуется (подпись «Реклама» и высота блока; текста под ним ещё нет — сдвигать нечего), ad-places.js
// заполняет такое место сразу, пусто — своя подсказка той же высоты. Скрипты рекламы не пришли совсем (блокировщик вырезал
// ad-places.js) — через 2 с после загрузки страницы на месте своя ссылка той же высоты, без «Реклама». Ниже экрана — как раньше.
// Вернуть как было — SLOT_RSV = false.
export const SLOT_RSV = true;
const RSV_HEAD = `<script>window.__d37Rsv=function(){try{var s=document.currentScript,el=s&&s.previousElementSibling;if(!el||!el.hasAttribute('data-ad')||el.classList.contains('d37-feed'))return;var c=null;try{c=JSON.parse(localStorage.getItem('d37_noads')||'null')}catch(e){}if(c&&c.until>Date.now())return;el.hidden=false;if(el.getBoundingClientRect().top>=(innerHeight||document.documentElement.clientHeight)){el.hidden=true;return}el.className='d37-ad';el.setAttribute('data-ad-rsv','');el.innerHTML='<span class="d37-ad-label">Реклама</span><div class="d37-rsv"></div>';el.style.minHeight=el.getBoundingClientRect().height+'px';addEventListener('load',function(){setTimeout(function(){if(el.getAttribute('data-ad-done')||!el.isConnected)return;el.classList.add('d37-rsv-off');el.innerHTML='<a class="d37-rsv-own" href="/games">🎮 <b>Игры онлайн с друзьями</b><small>«5 букв», морской бой, шашки и города — бесплатно, без регистрации</small></a>'},2000)})}catch(e){}}</script>`;
const SLOT_JS = '<script>window.__d37Rsv&&__d37Rsv()</script>';
// обычное место (не карточка ленты): <div data-ad="ключ" hidden></div> → и скрипт сразу за ним ($& — само найденное место)
const withRsv = body => String(body).replace(/<div data-ad="[\w-]+" hidden><\/div>/g, '$&' + SLOT_JS);
export function page({ title, description = '', url = '', image = '', ld = null, body, noindex = false, script = '', ogType = 'website', css = '', noAds = false, spa = '', share = false, head = '', lang = DEFAULT_LANG, alt = null }) {
  if (noindex && !(share && SHARE_ADS)) noAds = true;
  const L = langOf(lang) || langOf(DEFAULT_LANG), foreign = L.code !== DEFAULT_LANG;
  if (!L.ads) noAds = true;   // язык без поддержки AdSense (казахский) — без рекламы Google
  const rsv = SLOT_RSV && !noAds;
  return `<!DOCTYPE html>
<html lang="${esc(L.hreflang)}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${/^#\/[\w/-]+$/.test(spa) ? `<script>try{if(sessionStorage.getItem('d37_spa'))location.replace(${JSON.stringify('/' + spa)})}catch(e){}</script>` : ''}
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">` : ''}
<meta name="robots" content="${noindex ? 'noindex' : 'max-image-preview:large'}">
${url ? `<link rel="canonical" href="${esc(url)}">` : ''}
<meta name="theme-color" content="#ff2d55">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.json">
${url ? `<meta property="og:type" content="${esc(ogType)}">
<meta property="og:site_name" content="dan4ik37">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:locale" content="${esc(L.locale)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(image)}">` : ''}
${head}
${alt ? altLinks(SITE_URL, alt) + '\n' + LANG_HEAD : ''}
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Montserrat:wght@400;600;700;800&family=Oswald:wght@500;600&display=swap" rel="stylesheet">
${/^(hy|ka)$/.test(L.code) ? '<link rel="stylesheet" href="/css/i18n-fonts.css">\n' : ''}${AGE_HEAD}
${THEME_HEAD}
${REF_HEAD}
${ERR_HEAD}
${rsv ? (foreign ? RSV_HEAD.replace('>Реклама<', () => '>' + esc(t(L.code, 'ad.label')) + '<') : RSV_HEAD) : ''}
${noAds ? '' : `<script>try{window.__d37Paused=true;(window.adsbygoogle=window.adsbygoogle||[]).pauseAdRequests=1}catch(e){}</script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7940480593743401" crossorigin="anonymous"></script>`}
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script>
<script defer src="/_vercel/insights/script.js"></script>
<script>(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,'script','https://mc.yandex.ru/metrika/tag.js?id=113596397','ym');ym(113596397,'init',{ssr:true,clickmap:true,referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});</script>
<style>${CSS}${css}</style>
</head>
<body>
${foreign ? foreignHeader(L.code, alt) : `<header class="top">
  <a class="logo" href="/">DAN4IK<span>37</span></a>
  <nav>
    <a href="/">Видео</a>
    <a href="/games">Игры</a>
    <a href="/chat">Чат</a>
    <a href="/forum">Форум</a>
    <a class="vip" href="/vip">✨ VIP</a>
    ${langSwitch(L.code, alt)}
    <a class="sub" href="${YT_CHANNEL}?sub_confirmation=1" target="_blank" rel="noopener" title="Подписаться на канал — на YouTube">▶ Подписаться<span class="sub-yt"> на YouTube</span></a>
  </nav>
  <details class="mmenu"><summary aria-label="Меню">☰</summary><div class="mm">
    <a href="/">🏠 Главная</a>
    <a href="/videos">🎬 Все видео</a>
    <a href="/topics">🗂 Игры канала</a>
    <a href="/games">🎮 Игры онлайн</a>
    <a href="/quiz">🧩 Тесты</a>
    <a href="/studio">🛠️ Сделать свою игру</a>
    <a href="/play/words">🔤 Слово дня</a>
    <a href="/chat">💬 Чат</a>
    <a href="/forum">📋 Форум</a>
    <a href="/news">📰 Что нового</a>
    <a href="/articles">📚 Статьи</a>
    <a href="/ideas">💡 Идеи для видео</a>
    <a href="/vip">✨ VIP</a>
    <a href="/shop">💎 Магазин</a>
    <a href="/adv">📣 Реклама на сайте</a>
    <a href="/donate">💝 Поддержать dan4ik37</a>
    <a href="/profile">👤 Профиль / Войти</a>
  </div></details>
</header>`}
${rsv ? withRsv(body) : body}
${foreign ? foreignFooter(L.code) : `<footer class="foot">
  <nav class="foot-trust" aria-label="О сайте">${TRUST_LINKS.map(([u, n]) => `<a href="${u}">${n}</a>`).join('')}</nav>
  <a href="/">dan4ik37 (Денчик37)</a> · <a href="/about">Кто такой dan4ik37</a> · <a href="/videos">Все видео</a> · <a href="/top">Популярное</a> · <a href="/topics">Игры канала</a> · <a href="/history">История канала</a> · <a href="/games">Игры онлайн</a> · <a href="/tools/nick">Генератор ников</a> · <a href="/tools/fonts">Шрифты для ника</a> · <a href="/tools/cps">CPS тест</a> · <a href="/quiz">Тесты</a> · <a href="/studio">Студия игр</a> · <a href="/forum">Форум</a> · <a href="/ideas">Идеи для видео</a> · <a href="/tools/wheel">Колесо фортуны</a> · <a href="/tools/random">Рандомайзер</a> · <a href="/tools/typing">Тест печати</a> · <a href="/tools/photo">Фоторедактор</a> · <a href="/vip">VIP</a> · <a href="/shop">💎 Магазин</a> · <a href="/donate">💝 Поддержать</a> · <a href="/reklama">Реклама</a> · <a href="/adv">Разместить рекламу</a> · <a href="/ads-terms">Правила рекламы</a> · <a href="/terms">Соглашение</a> · <a href="/refund">Возврат</a> · <a href="/contacts">Реквизиты и контакты</a> ·<a href="${YT_CHANNEL}" target="_blank" rel="noopener">YouTube</a> ·
  <a href="https://www.twitch.tv/dan4ik37" target="_blank" rel="noopener">Twitch</a> ·
  <a href="https://t.me/+LE25p4pQojkyYjli" target="_blank" rel="noopener">Telegram</a> ·
  <a href="https://discord.gg/Z2Thp46WvR" target="_blank" rel="noopener">Discord</a> ·
  <a href="https://vk.com/dan4ik37" target="_blank" rel="noopener">ВКонтакте</a>
  <div class="foot-age">${AGE_MARK} <a href="/privacy">Конфиденциальность</a></div>
</footer>`}
${script ? `<script>${script}</script>` : ''}
${alt ? SETLANG_JS : ''}
<script>document.addEventListener('click',function(e){var d=document.querySelector('details.mmenu[open]');if(d&&!d.contains(e.target))d.open=false});</script>
<script src="/js/core/age.js"></script>
<script src="/js/core/ads-core.js"></script>
<script src="/js/core/ad-places.js"></script>
<script src="/js/core/ad-direct.js"></script>
<script src="/js/core/surprise.js" defer></script>
${foreign && L.pack?.spa ? `<script src="/js/i18n/${esc(L.code)}.js" defer></script>
<script src="/js/core/i18n.js" defer></script>` : ''}
<script src="/js/core/live-badge.js" defer></script>
<script src="/js/features/secrets.js" defer></script>
<script>${noAds ? 'window.D37AdPlaces&&D37AdPlaces.ctx("gambling",true);' : ''}(function(f){window.D37AdDirect?D37AdDirect.ready(f):f()})(function(){window.D37Ads&&D37Ads.fillAll()});setTimeout(function(){window.D37Ads&&D37Ads.floor()},15000);</script>
</body>
</html>`;
}

// Шапка и подвал страниц на других языках (i18n/<lang>/ui.js; нет строки — английский, потом русский). Разделы сайта пока
// по-русски — ссылки ведут туда с пометкой языка в ui ('nav.ruNote'); статьи и их список — на языке страницы.
const has = (c, part) => !!langOf(c)?.pack?.[part];
// ссылка на раздел: своя версия на языке страницы, если она есть (часть пакета part), иначе русская с hreflang="ru"
const lk = (c, path, part) => has(c, part) ? `href="${esc(prefix(c) + path)}"` : `href="${esc(path || '/')}" hreflang="ru"`;
function foreignHeader(c, alt){
  const A = prefix(c) + '/articles';
  return `<header class="top">
  <a class="logo" ${lk(c, '/', 'spa')}>DAN4IK<span>37</span></a>
  <nav>
    <a ${lk(c, '/games', 'games')}>${esc(t(c, 'nav.games'))}</a>
    <a href="${A}">${esc(t(c, 'articles.title'))}</a>
    <a ${lk(c, '/studio', 'studio')}>${esc(t(c, 'nav.studio'))}</a>
    <a ${lk(c, '/about', 'about')}>${esc(t(c, 'nav.about'))}</a>
    ${langSwitch(c, alt)}
    <a class="sub" href="${YT_CHANNEL}?sub_confirmation=1" target="_blank" rel="noopener">▶ YouTube</a>
  </nav>
  <details class="mmenu"><summary aria-label="${esc(t(c, 'nav.menu'))}">☰</summary><div class="mm">
    <a href="${A}">📰 ${esc(t(c, 'articles.title'))}</a>
    <a ${lk(c, '/', 'spa')}>🏠 ${esc(t(c, 'nav.home'))}</a>
    <a ${lk(c, '/games', 'games')}>🎮 ${esc(t(c, 'nav.games'))}</a>
    <a ${lk(c, '/studio', 'studio')}>🛠️ ${esc(t(c, 'nav.studio'))}</a>
    <a ${lk(c, '/chat', 'spa')}>💬 ${esc(t(c, 'nav.chat'))}</a>
    <a ${lk(c, '/about', 'about')}>ℹ️ ${esc(t(c, 'nav.about'))}</a>
    ${has(c, 'spa') ? '' : `<small class="mm-note">${esc(t(c, 'nav.ruNote'))}</small>`}
  </div></details>
</header>`;
}
function foreignFooter(c){
  const A = prefix(c) + '/articles';
  return `<footer class="foot">
  <nav class="foot-trust" aria-label="${esc(t(c, 'foot.about'))}"><a href="${A}">${esc(t(c, 'articles.title'))}</a><a ${lk(c, '/games', 'games')}>${esc(t(c, 'nav.games'))}</a><a ${lk(c, '/about', 'about')}>${esc(t(c, 'nav.about'))}</a><a href="/sitemap" hreflang="ru">${esc(t(c, 'foot.sitemap'))}</a><a href="/contacts" hreflang="ru">${esc(t(c, 'foot.contacts'))}</a><a href="/privacy" hreflang="ru">${esc(t(c, 'foot.privacy'))}</a><a href="/privacy#ads" hreflang="ru">${esc(t(c, 'foot.ads'))}</a></nav>
  <a href="${YT_CHANNEL}" target="_blank" rel="noopener">YouTube</a> ·
  <a href="https://www.twitch.tv/dan4ik37" target="_blank" rel="noopener">Twitch</a> ·
  <a href="https://t.me/+LE25p4pQojkyYjli" target="_blank" rel="noopener">Telegram</a> ·
  <a href="https://discord.gg/Z2Thp46WvR" target="_blank" rel="noopener">Discord</a> ·
  <a href="https://vk.com/dan4ik37" target="_blank" rel="noopener">VK</a>
  <div class="foot-age"><span class="age-mark">${SITE_AGE}+</span> ${esc(t(c, 'foot.legalNote'))}</div>
</footer>`;
}

export const CSS = `
:root{--bg:#08080e;--card:#111119;--line:rgba(255,255,255,.08);--text:#f0f0f8;--muted:#8d8daa;--accent:#ff2d55;--accent2:#ff6b35;--yt:#ff4040;
  --fg-rgb:255,255,255;--bg-rgb:8,8,14;--text-rgb:240,240,248;--panel:#16161f;--text-hi:#fff;--link:#7cc4ff;--gold-t:#ffd166;--gold-hi:#ffe08a;--accent-t:var(--accent);
  --ok-t:#22c55e;--ok-hi:#4ade80;--pink-t:#ff8fa8;--gem-t:#cfeaff}
:root[data-theme="light"]{--bg:#f2f3f8;--card:#ffffff;--line:rgba(23,25,50,.12);--text:#14141e;--muted:#585b70;
  --fg-rgb:23,25,50;--bg-rgb:242,243,248;--text-rgb:20,20,30;--panel:#ffffff;--text-hi:#0a0b12;--link:#1d64c8;--gold-t:#855700;--gold-hi:#7a5200;--accent-t:#b8203d;
  --ok-t:#166534;--ok-hi:#166534;--pink-t:#be123c;--gem-t:#0369a1;color-scheme:light}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg);color:var(--text);font-family:Montserrat,system-ui,sans-serif;line-height:1.6;
  background-image:radial-gradient(60% 40% at 10% 0%,rgba(255,45,85,.14),transparent 70%),radial-gradient(50% 40% at 95% 10%,rgba(145,71,255,.12),transparent 70%);background-repeat:no-repeat}
a{color:inherit}
.top{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.8rem 1.2rem;background:rgba(var(--bg-rgb),.85);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.logo{font-family:'Bebas Neue',sans-serif;font-size:1.7rem;letter-spacing:.06em;text-decoration:none}
.logo span{color:var(--accent)}
.top nav{display:flex;gap:1rem;align-items:center;font-size:.8rem;font-weight:700}
.top nav a{text-decoration:none;color:rgba(var(--text-rgb),.75)}
.top nav a:hover{color:var(--text-hi)}
.top nav .sub{padding:.45rem .9rem;border-radius:10px;background:var(--yt);color:#fff}
@media(max-width:400px){.top nav .sub .sub-yt{display:none}}
.top nav .vip{color:var(--gold-t)}
.top nav{margin-left:auto}
.mmenu{display:none;position:relative;margin-left:.5rem}
.mmenu summary{list-style:none;cursor:pointer;width:42px;height:42px;display:flex;align-items:center;justify-content:center;border-radius:12px;border:1px solid var(--line);background:rgba(var(--fg-rgb),.04);font-size:1.15rem;user-select:none}
.mmenu summary::-webkit-details-marker{display:none}
.mmenu[open] summary{border-color:var(--accent)}
.mm{position:absolute;right:0;top:calc(100% + 8px);min-width:230px;display:flex;flex-direction:column;padding:.4rem;border-radius:16px;background:var(--panel);border:1px solid var(--line);box-shadow:0 18px 50px rgba(0,0,0,.65)}
.mm a{display:flex;align-items:center;min-height:44px;padding:.5rem .9rem;border-radius:10px;font-size:.9rem;font-weight:700;text-decoration:none;color:var(--text)}
.mm a:hover{background:rgba(var(--fg-rgb),.06)}
.lang-sw{padding:.3rem .55rem;border-radius:8px;border:1px solid var(--line);font-size:.72rem;font-weight:800;letter-spacing:.04em}
@media(max-width:600px){.top nav a.lang-sw{display:inline-flex}}
.mm-note{display:block;padding:.4rem .9rem .5rem;font-size:.72rem;color:var(--muted)}
.wrap{max-width:1000px;margin:0 auto;padding:1.6rem 1.2rem 3rem}
.narrow{max-width:640px;text-align:center;padding-top:5rem}
.narrow h1{margin-bottom:.8rem}
.narrow p{margin-top:1rem}
.player{position:relative;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#000;cursor:pointer;border:1px solid var(--line);box-shadow:0 30px 70px -30px rgba(0,0,0,.9),0 20px 60px -30px rgba(255,45,85,.5)}
.player img,.player iframe{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:0}
.play{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:0;cursor:pointer;font-size:1.8rem;color:#fff;padding-left:6px;background:linear-gradient(135deg,#ff4040,#d90429);box-shadow:0 12px 34px -6px rgba(255,64,64,.85),0 0 0 10px rgba(255,64,64,.18);transition:transform .25s}
.player:hover .play{transform:scale(1.08)}
.dur{position:absolute;right:.8rem;bottom:.8rem;padding:.2rem .55rem;border-radius:6px;background:rgba(0,0,0,.8);font-size:.8rem;font-weight:800}
h1{font-family:Oswald,sans-serif;font-weight:600;font-size:clamp(1.4rem,3.4vw,2.2rem);line-height:1.2;margin-top:1.2rem}
h2{font-family:Oswald,sans-serif;font-weight:600;font-size:1.3rem;text-transform:uppercase;letter-spacing:.06em;margin-bottom:.8rem}
.meta{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem;margin-top:.5rem;font-size:.82rem;color:var(--muted)}
.cta{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1.2rem}
.btn{display:inline-flex;align-items:center;gap:.4rem;padding:.75rem 1.2rem;border-radius:12px;font:inherit;font-size:.8rem;font-weight:800;text-decoration:none;cursor:pointer;border:1px solid transparent;color:#fff}
.btn-yt{background:linear-gradient(135deg,#ff4040,#d90429);box-shadow:0 12px 30px -12px rgba(255,64,64,.8)}
.btn-acc{background:linear-gradient(135deg,var(--accent),var(--accent2))}
.btn-ghost{background:rgba(var(--fg-rgb),.04);border-color:var(--line);color:var(--text)}
.btn-ghost:hover{border-color:rgba(var(--fg-rgb),.25)}
.desc{margin-top:1.8rem;padding:1.2rem 1.3rem;border-radius:16px;background:var(--card);border:1px solid var(--line)}
.desc p{font-size:.9rem;color:rgba(var(--text-rgb),.82);word-break:break-word}
.desc a{color:var(--link)}
.tags{display:flex;flex-wrap:wrap;gap:.4rem;list-style:none;margin-top:1rem}
.tags li{padding:.25rem .6rem;border-radius:999px;background:rgba(var(--fg-rgb),.05);font-size:.72rem;color:var(--muted)}
.next3{display:grid;grid-template-columns:repeat(3,1fr);gap:.7rem;margin-top:2rem}
.next3 a{display:flex;flex-direction:column;gap:.2rem;padding:1rem 1.1rem;border-radius:16px;background:var(--card);border:1px solid var(--line);text-decoration:none;transition:border-color .2s,transform .2s}
.next3 a:hover{border-color:rgba(255,45,85,.5);transform:translateY(-2px)}
.next3 span{font-size:1.6rem;line-height:1.2}
.next3 b{font-size:.95rem}
.next3 small{color:var(--muted);font-size:.78rem;line-height:1.4}
@media(max-width:700px){.next3{grid-template-columns:1fr}.next3 a{flex-direction:row;align-items:center;gap:.7rem}.next3 a b{min-width:0}.next3 a small{display:none}}
.join{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-top:2rem;padding:1.2rem 1.4rem;border-radius:16px;background:linear-gradient(90deg,rgba(255,45,85,.16),rgba(255,107,53,.1));border:1px solid rgba(255,45,85,.3)}
.join div{display:flex;flex-direction:column;gap:.2rem}
.join span{font-size:.85rem;color:rgba(var(--text-rgb),.75)}
.more{margin-top:2.5rem}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:1rem}
.card{display:flex;flex-direction:column;gap:.5rem;text-decoration:none;border-radius:14px;overflow:hidden;background:var(--card);border:1px solid var(--line);transition:transform .25s,border-color .25s}
.card:hover{transform:translateY(-3px);border-color:rgba(255,64,64,.5)}
.card img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
.card span{padding:0 .8rem .8rem;font-size:.8rem;font-weight:700;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.all{margin-top:1rem;text-align:center;font-size:.85rem;font-weight:700}
.all a{color:var(--accent)}
.muted{color:var(--muted)}
.d37-ad{display:block;margin:1.6rem auto 0;min-height:90px;text-align:center}
.d37-ad[hidden]{display:none}
.d37-ad-label{display:block;font-size:.62rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:.3rem;opacity:.7}
.d37-rsv{min-height:280px}
@media(max-width:768px){.d37-rsv{min-height:300px}}
.d37-rsv-own{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.35rem;min-height:inherit;box-sizing:border-box;padding:1rem;border-radius:18px;border:1px solid var(--line);background:var(--card);color:var(--text);text-decoration:none}
.d37-rsv-own small{color:var(--muted);font-size:.8rem}
.topics{margin-top:1.2rem;font-size:.85rem;color:var(--muted)}
.topics a{display:inline-block;margin:.2rem .3rem 0 0;padding:.3rem .75rem;border-radius:999px;border:1px solid var(--line);text-decoration:none;font-weight:700;color:var(--text)}
.topics a:hover{border-color:var(--accent)}
.d37-secret{border:0;background:none;padding:.2rem .35rem;font-size:.9rem;line-height:1;color:rgba(255,209,102,.4);cursor:pointer;vertical-align:middle}
.d37-secret:hover{color:var(--gold-t)}
.d37-secret.found{display:none}
.secret-spot{text-align:center;margin-top:1.4rem}
#d37SecretToast{position:fixed;left:50%;bottom:1.4rem;transform:translate(-50%,20px);padding:.75rem 1.2rem;border-radius:14px;background:var(--panel);border:1px solid rgba(255,209,102,.45);color:var(--text-hi);font-size:.85rem;font-weight:700;opacity:0;pointer-events:none;transition:opacity .3s,transform .3s;z-index:50;max-width:90vw;text-align:center}
#d37SecretToast.show{opacity:1;transform:translate(-50%,0)}
.foot{padding:2rem 1rem;text-align:center;font-size:.78rem;color:var(--muted);border-top:1px solid var(--line)}
.foot a{text-decoration:none}
.foot-age{margin-top:.8rem}
.foot-trust{display:flex;flex-wrap:wrap;justify-content:center;gap:.35rem 1.1rem;margin-bottom:.9rem;font-weight:700;font-size:.82rem}
.foot-trust a{color:var(--text);display:inline-flex;align-items:center;min-height:32px}
.age-mark{display:inline-flex;align-items:center;justify-content:center;min-width:2.4em;height:1.6em;padding:0 .4em;border-radius:6px;border:1.5px solid rgba(var(--text-rgb),.45);font-weight:800;font-size:.72rem;color:var(--text);vertical-align:middle;margin-right:.4rem}
.age-b{display:inline-flex;align-items:center;justify-content:center;min-width:2.15em;height:1.5em;padding:0 .38em;border-radius:6px;font:800 .66rem/1 Montserrat,system-ui,sans-serif;color:#fff;background:#475569;border:1px solid rgba(var(--fg-rgb),.28);vertical-align:middle;white-space:nowrap}
.age-b0{background:#15803d}.age-b6{background:#0e7490}.age-b12{background:#a16207}.age-b16{background:#c2410c}.age-b18{background:#b91c1c}
html.d37-h18 [data-age="18"]{display:none!important}
html.d37-h18 [data-age-page="18"]>:not(.age-page-cover),html.d37-c18 [data-age-page="18"]>:not(.age-page-cover){visibility:hidden}
.card{position:relative}
.card>.age-b{position:absolute;top:.45rem;right:.45rem}
@media(max-width:600px){.top nav a:not(.sub){display:none}.mmenu{display:block}.top{gap:.5rem;padding:.6rem .9rem}.play{width:68px;height:68px;margin:-34px 0 0 -34px}.cta .btn{flex:1 1 100%;justify-content:center}}
`;
