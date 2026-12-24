// api/_lib/page.js — общий HTML-шаблон серверных страниц (/v/<id>, /games, /games/<id>):
// шапка, подвал, мета-теги, JSON-LD, AdSense и стили. Своё у страницы — body, script и css.
import { esc } from './yt.js';
import { icon, GLYPH } from '../../js/site/icons.js';
import { partOf } from '../../js/site/menu.js';   // часть сайта по адресу: свой цвет и сцена
import { ERR_HEAD } from './errlog.js';
import { header, tabbar, footer, skipLink, scene } from '../../js/site/shell.js';   // шапка, нижняя панель, подвал — одни на весь сайт (docs/SITE_NEXT.md)
import { langOf, t, trText, DEFAULT_LANG, prefix, altLinks } from './i18n/langs.js';   // языки серверных страниц (статьи /<lang>/articles): шапка, подвал, lang, og:locale   // мониторинг ошибок сайта, этап 1 (docs/OPS.md): ~1 КБ в <head>, ничего не делает, пока нет ошибок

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

// Строка «кто ведёт сайт, карта сайта, новости, контакты, данные и реклама» (AdSense, 14.11.2026) — js/site/menu.js LAW: одна на
// серверных страницах и в приложении.
export const DEVLOG_URL = '/news';   // адрес «Дневника разработки» (о сайте, карта сайта)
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
// Другие версии страницы — для переключателя языка в шапке (js/site/shell.js): [{ code, short, name, href, hreflang }]
const langLinks = (cur, alt) => Object.keys(alt || {}).filter(c => c !== cur && langOf(c))
  .map(c => ({ code: c, short: langOf(c).short || c.toUpperCase(), name: langOf(c).name, href: alt[c], hreflang: langOf(c).hreflang }));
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
// «🏆 Рекорды» в подзаголовках и кнопках страниц → линейный значок сайта и слово (таблица — js/site/icons.js GLYPH). Тексты и скрипты — как были
const LEAD = /(<(?:h1|h2|h3|button|summary)\b[^>]*>|<a\b[^>]*\bclass="(?:[^"]* )?btn\b[^"]*"[^>]*>)\s*([^\s<]+?)\uFE0F?\s+(?=\S)/g;
const lined = s => s.split(/(<script\b[\s\S]*?<\/script>)/).map((x, i) => (i % 2 ? x : x.replace(LEAD, (m, tag, g) => (Object.hasOwn(GLYPH, g) ? `${tag}<span class="ic is-lead" aria-hidden="true">${icon(GLYPH[g])}</span>` : m)))).join('');

export function page({ title, description = '', url = '', image = '', ld = null, body, noindex = false, script = '', ogType = 'website', css = '', noAds = false, spa = '', share = false, head = '', lang = DEFAULT_LANG, alt = null, styles = [], part = null }) {
  if (noindex && !(share && SHARE_ADS)) noAds = true;
  const L = langOf(lang) || langOf(DEFAULT_LANG), foreign = L.code !== DEFAULT_LANG;
  if (!L.ads) noAds = true;   // язык без поддержки AdSense (казахский) — без рекламы Google
  const rsv = SLOT_RSV && !noAds;
  const sh = shellOpts(L.code, url), mine = part ?? partOf(sh.path);   // part — своя часть у страницы без адреса (или '' — без сцены)
  return `<!DOCTYPE html>
<html lang="${esc(L.hreflang)}"${mine ? ` data-part="${esc(mine)}"` : ''}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${/^#\/[\w/-]+$/.test(spa) ? `<script>try{if(sessionStorage.getItem('d37_spa'))location.replace(${JSON.stringify('/' + spa)})}catch(e){}</script>` : ''}
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">` : ''}
<meta name="robots" content="${noindex ? 'noindex' : 'max-image-preview:large'}">
${url ? `<link rel="canonical" href="${esc(url)}">` : ''}
<meta name="theme-color" content="#0d1420">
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
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&family=Oswald:wght@500;600&display=swap" rel="stylesheet">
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
${SITE_CSS}
<style>${CSS}${css}</style>
${styles.map(f => `<link rel="stylesheet" href="/css/${esc(f.replace(/^\/css\//, ''))}">`).join('\n')}
</head>
<body>
${skipLink(L.code, sh.t)}
${scene()}
${header({ ...sh, langs: langLinks(L.code, alt) })}
${lined(withMain(rsv ? withRsv(body) : body))}
${footer(sh)}
${tabbar(sh)}
${script ? `<script>${script}</script>` : ''}
${alt ? SETLANG_JS : ''}
<script type="module" src="/js/site/shell-client.js"></script>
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

// Настройки оболочки (js/site/shell.js) для языка страницы: слова — словарь приложения (i18n/<код>/spa.js + next-*.js); адрес пункта —
// своя версия на языке страницы, если она есть (часть пакета langs: 'games', 'about', 'spa'…); нет — пункт не показываем, а строка
// «О сайте» (данные, контакты, реклама) ведёт на русскую страницу с hreflang="ru".
function shellOpts(code, url){
  const foreign = code !== DEFAULT_LANG, pack = langOf(code)?.pack || {};
  const own = foreign ? prefix(code) : '', full = String(url || '').replace(SITE_URL, '').replace(/[?#].*$/, '');
  const path = (own && (full === own || full.startsWith(own + '/')) ? full.slice(own.length) : full) || (url ? '/' : '');
  return { path, lang: code, t: trText(code),
    link: it => (it.ext || !foreign ? { href: it.href } : it.langs && pack[it.langs] ? { href: prefix(code) + it.href } : null) };
}
// Цель ссылки «Перейти к содержанию»: у <main> страницы — id n-main (своего id нет)
const withMain = body => String(body).replace(/<main(?![^>]*\bid=)([^>]*)>/, '<main id="n-main" tabindex="-1"$1>');
// Стили сайта: токены, основа, детали, оболочка. Те же файлы — в <head> index.html
export const SITE_CSS = ['tokens', 'base', 'ui', 'shell', 'parts'].map(f => `<link rel="stylesheet" href="/css/site/${f}.css">`).join('\n')
  + ['html', 'kit', 'icons', 'me'].map(f => `\n<link rel="modulepreload" href="/js/site/${f}.js">`).join('');   // то, что берёт shell-client.js: сразу, а не по цепочке

export const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--n-bg);color:var(--n-text);font-family:var(--n-font);line-height:1.6;-webkit-font-smoothing:antialiased}
main:focus{outline:0}
a{color:inherit}
.wrap{max-width:1000px;margin:0 auto;padding:1.6rem 1.2rem 3rem}
.narrow{max-width:640px;text-align:center;padding-top:5rem}
.narrow h1{margin-bottom:.8rem}
.narrow p{margin-top:1rem}
.player{position:relative;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#000;cursor:pointer;border:1px solid var(--n-line);box-shadow:var(--n-shadow)}
.player img,.player iframe{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:0}
.play{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:0;cursor:pointer;font-size:1.8rem;color:#fff;padding-left:6px;background:var(--n-fill);transition:transform var(--n-t2) var(--n-ease),background-color var(--n-t2) var(--n-ease)}
.player:hover .play{transform:scale(1.06);background:var(--n-fill-h)}
.dur{position:absolute;right:.8rem;bottom:.8rem;padding:.2rem .55rem;border-radius:6px;background:rgba(0,0,0,.8);font-size:.8rem;font-weight:800}
h1{font-family:var(--n-font-title);font-weight:600;font-size:clamp(1.6rem,3.4vw,2.5rem);line-height:1.18;margin-top:1.2rem;text-wrap:balance}
h2{font-family:var(--n-font);font-weight:800;font-size:1.25rem;line-height:1.3;letter-spacing:-.01em;margin-bottom:.8rem}
.meta{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem;margin-top:.5rem;font-size:.82rem;color:var(--muted)}
.cta{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1.2rem}
.btn{display:inline-flex;align-items:center;gap:.5rem;min-height:44px;padding:.6rem 1.15rem;border-radius:var(--n-r2);font:inherit;font-size:.875rem;font-weight:700;line-height:1.25;text-decoration:none;cursor:pointer;border:1px solid transparent;color:var(--n-on-fill);transition:background-color var(--n-t1) var(--n-ease),border-color var(--n-t1) var(--n-ease)}
.btn-yt,.btn-acc{background:var(--n-fill)}
:is(.btn-yt,.btn-acc):hover{background:var(--n-fill-h)}
.btn-ghost{background:transparent;border-color:var(--n-edge);color:var(--n-text)}
.btn-ghost:hover{background:var(--n-tint-h)}
.desc{margin-top:1.8rem;padding:1.2rem 1.3rem;border-radius:16px;background:var(--card);border:1px solid var(--line)}
.desc p{font-size:.9rem;color:rgba(var(--text-rgb),.82);word-break:break-word}
.desc a{color:var(--link)}
.tags{display:flex;flex-wrap:wrap;gap:.4rem;list-style:none;margin-top:1rem}
.tags li{padding:.25rem .6rem;border-radius:999px;background:rgba(var(--fg-rgb),.05);font-size:.72rem;color:var(--muted)}
.next3{display:grid;grid-template-columns:repeat(3,1fr);gap:.7rem;margin-top:2rem}
.next3 a{display:flex;flex-direction:column;gap:.2rem;padding:1rem 1.1rem;border-radius:16px;background:var(--card);border:1px solid var(--line);text-decoration:none;transition:border-color .2s,transform .2s}
.next3 a:hover{border-color:var(--n-edge);transform:translateY(-2px)}
.next3 span{font-size:1.6rem;line-height:1.2}
.next3 b{font-size:.95rem}
.next3 small{color:var(--muted);font-size:.78rem;line-height:1.4}
@media(max-width:700px){.next3{grid-template-columns:1fr}.next3 a{flex-direction:row;align-items:center;gap:.7rem}.next3 a b{min-width:0}.next3 a small{display:none}}
.join{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-top:2rem;padding:1.2rem 1.4rem;border-radius:16px;background:var(--n-s1);border:1px solid var(--n-line);border-left:4px solid var(--n-fill)}
.join div{display:flex;flex-direction:column;gap:.2rem}
.join span{font-size:.85rem;color:rgba(var(--text-rgb),.75)}
.more{margin-top:2.5rem}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:1rem}
.card{display:flex;flex-direction:column;gap:.5rem;text-decoration:none;border-radius:14px;overflow:hidden;background:var(--card);border:1px solid var(--line);transition:transform .25s,border-color .25s}
.card:hover{transform:translateY(-3px);border-color:var(--n-edge)}
.card img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
.card span{padding:0 .8rem;margin-bottom:.8rem;font-size:.8rem;font-weight:700;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.all{margin-top:1rem;text-align:center;font-size:.85rem;font-weight:700}
.all a{color:var(--n-link)}
.muted{color:var(--muted)}
.d37-ad{display:block;margin:1.6rem auto 0;min-height:90px;text-align:center}
.d37-ad[hidden]{display:none}
.d37-ad-label{display:block;font-size:.75rem;color:var(--muted);margin-bottom:.3rem}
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
.age-b{display:inline-flex;align-items:center;justify-content:center;min-width:2.15em;height:1.5em;padding:0 .38em;border-radius:6px;font:800 .66rem/1 Montserrat,system-ui,sans-serif;color:#fff;background:#475569;border:1px solid rgba(var(--fg-rgb),.28);vertical-align:middle;white-space:nowrap}
.age-b0{background:#15803d}.age-b6{background:#0e7490}.age-b12{background:#a16207}.age-b16{background:#c2410c}.age-b18{background:#b91c1c}
html.d37-h18 [data-age="18"]{display:none!important}
html.d37-h18 [data-age-page="18"]>:not(.age-page-cover),html.d37-c18 [data-age-page="18"]>:not(.age-page-cover){visibility:hidden}
.card{position:relative}
.card>.age-b{position:absolute;top:.45rem;right:.45rem}
@media(max-width:600px){.play{width:68px;height:68px;margin:-34px 0 0 -34px}.cta .btn{flex:1 1 100%;justify-content:center}}
`;
