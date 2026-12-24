// js/site/menu.js — ОДИН список разделов сайта (Node и браузер): шапка, нижняя панель и подвал берут отсюда.
// Поля пункта: href, name, note (пояснение в меню), icon (js/site/icons.js);
//   app    — раздел приложения с этим адресом (js/ui/router.js PAGES): пункт подсвечивается по нему;
//   langs  — часть языкового пакета (api/_lib/i18n/<код>): есть — у страницы есть версия на языке; нет — только по-русски;
//   server — в приложении открыть обычным переходом (у адреса есть и раздел приложения, и серверная страница);
//   ext    — чужой сайт; hub: 'on' | 'alt' — «Играть» есть, пока платформа включена (js/features/hub.js), 'alt' — запасной пункт;
//   badge  — id счётчика, который ставят старые скрипты; who: 'all' (по умолчанию).
import { SOCIAL, DONATE } from './links.js';

export const GROUPS = [
  { id: 'play', name: 'Играть', icon: 'gamepad', items: [
    { href: '/hub', name: 'Большие режимы', note: 'Гонки, арены и планета на нашем движке', icon: 'gamepad', app: 'hub', langs: 'spa', hub: 'on' },
    { href: '/hub/mode/e-play', name: 'Планета', note: 'Копай, строй и гуляй с друзьями', icon: 'planet', langs: 'spa' },   // планета движка; /play/world — это старый «Мир Денчика»
    { href: '/play', name: 'Мини-игры', note: 'Слова, шахматы, карты, аркады', icon: 'dice', app: 'games', langs: 'spa' },
    { href: '/play/words', name: 'Слово дня', note: 'Пять букв, шесть попыток', icon: 'keyboard', langs: 'spa' },
    { href: '/games', name: 'Правила и советы', note: 'Все игры: как играть и побеждать', icon: 'list', langs: 'games' },
    { href: '/quiz', name: 'Тесты', note: 'Проверь, что помнишь об играх', icon: 'puzzle' },
    { href: '/invite', name: 'Позвать друзей', note: 'Ссылка, по которой вас найдут', icon: 'users', app: 'invite', langs: 'spa' },
  ] },
  { id: 'video', name: 'Видео', icon: 'video', items: [
    { href: '/', name: 'Новые видео', note: 'Свежие ролики и записи стримов', icon: 'video', app: 'home', langs: 'spa', badge: 'navNewCount' },
    { href: '/shorts', name: 'Shorts', note: 'Короткие ролики подряд', icon: 'bolt', app: 'shorts', langs: 'spa' },
    { href: '/videos', name: 'Весь архив', note: 'Все видео канала по порядку', icon: 'archive' },
    { href: '/topics', name: 'По играм', note: 'Выбери игру — покажем ролики', icon: 'tag' },
    { href: '/top', name: 'Самые популярные', note: 'Что смотрели чаще всего', icon: 'trophy' },
    { href: '/history', name: 'История канала', note: 'С чего всё начиналось', icon: 'history' },
  ] },
  { id: 'talk', name: 'Общение', icon: 'chat', items: [
    { href: '/chat', name: 'Чат', note: 'Общий чат и сообщества', icon: 'chat', app: 'chat', langs: 'spa', badge: 'navChatBadge' },
    { href: '/forum', name: 'Форум', note: 'Гайды и обсуждения', icon: 'forum', app: 'forum', langs: 'spa' },
    { href: '/lfg', name: 'Тиммейты', note: 'Найди, с кем поиграть', icon: 'users', app: 'lfg', langs: 'spa' },
    { href: '/ideas', name: 'Идеи для видео', note: 'Предложи и проголосуй', icon: 'bulb', app: 'ideas', langs: 'spa' },
    { href: '/poll', name: 'Опрос', note: 'Что думают зрители', icon: 'poll', app: 'poll', langs: 'spa' },
    { href: '/soundboard', name: 'Саундборд', note: 'Звуки со стримов', icon: 'sound', app: 'soundboard', langs: 'spa' },
    { href: '/donate', name: 'Топ донатеров', note: 'Кто поддержал стрим', icon: 'heart', app: 'donate', langs: 'spa' },
  ] },
  { id: 'make', name: 'Создать', icon: 'blocks', items: [
    { href: '/studio', name: 'Студия игр', note: 'Собери свой режим и позови играть', icon: 'blocks', langs: 'studio' },
    { href: '/photo', name: 'Фоторедактор', note: 'Превью, мемы, надписи, слои', icon: 'image', app: 'photo', langs: 'spa' },
    { href: '/tools/nick', name: 'Генератор ников', note: 'Придумает ник под игру', icon: 'tag' },
    { href: '/tools/fonts', name: 'Шрифты для ника', note: 'Необычные буквы — скопируй', icon: 'text' },
    { href: '/tools/wheel', name: 'Колесо фортуны', note: 'Свои варианты, честный выбор', icon: 'wheel' },
    { href: '/tools/random', name: 'Случайные числа', note: 'Для розыгрышей и споров', icon: 'dice' },
    { href: '/tools/cps', name: 'CPS тест', note: 'Сколько кликов в секунду', icon: 'cursor' },
    { href: '/tools/typing', name: 'Тест печати', note: 'Скорость и ошибки', icon: 'keyboard' },
  ] },
  { id: 'read', name: 'Журнал', icon: 'news', items: [
    { href: '/news', name: 'Новости', note: 'Дневник разработки сайта и игр', icon: 'news', server: true },
    { href: '/articles', name: 'Статьи', note: 'Как устроен движок, гайды по играм', icon: 'book', langs: 'articles', server: true },
    { href: '/about', name: 'О Денчике', note: 'Кто ведёт канал и сайт', icon: 'info', langs: 'about', server: true },
    { href: '/contacts', name: 'Контакты', note: 'Кому и куда написать', icon: 'megaphone', server: true },
    { href: '/sitemap', name: 'Карта сайта', note: 'Все страницы одним списком', icon: 'list', server: true },
  ] },
];

// Чья это страница: часть сайта по адресу — свой цвет и сцена (css/site/tokens.css data-part, parts.css). '' — главная и документы: базовые цвета.
// В приложении та же таблица по разделам — в <head> index.html (D37Part); scripts/site-next-test.mjs сверяет.
export const PART = { hub: 'play', play: 'play', games: 'play', g: 'play', quiz: 'play', invite: 'play', clicker: 'play', shorts: 'video', videos: 'video', v: 'video', topics: 'video', topic: 'video', top: 'video', history: 'video',
  chat: 'talk', forum: 'talk', lfg: 'talk', ideas: 'talk', poll: 'talk', soundboard: 'talk', c: 'talk', studio: 'make', photo: 'make', tools: 'make',
  news: 'read', articles: 'read', about: 'read', contacts: 'read', sitemap: 'read', ads: 'read', adv: 'read', reklama: 'read', shop: 'shop', vip: 'shop', donate: 'shop', profile: 'me', phone: 'me', u: 'me' };
export function partOf(path) { const p = String(path || '').split(/[?#]/)[0].split('/').filter(Boolean); if (/^(?:en|uk|kk|be|uz|ky|tg|az|hy|ka)$/.test(p[0])) p.shift(); return Object.hasOwn(PART, p[0]) ? PART[p[0]] : ''; }

// Стоят в шапке сами по себе — как было: VIP, магазин, донат (сделать из них одну кнопку решает владелец)
export const EXTRA = [
  { href: '/vip', name: 'VIP', icon: 'crown', cls: 'nav-vip' },
  { href: '/shop', name: 'Магазин', icon: 'gem', cls: 'nav-shop', app: 'shop', langs: 'spa' },
  { href: DONATE, name: 'Донат', icon: 'heart', cls: 'nav-donate', ext: true },
];
// «Ещё»: сюда же старые скрипты добавляют «Настройки» и «Установить приложение»
export const MORE = [
  { href: '/profile', name: 'Профиль', note: 'Уровень, друзья, достижения', icon: 'user', app: 'profile', langs: 'spa' },
  { href: '/ads', name: 'Реклама', icon: 'megaphone', app: 'ads', langs: 'spa' },
  { href: '/adv', name: 'Разместить рекламу', icon: 'megaphone', app: 'adv', langs: 'spa' },
];

export const TABS = [
  { href: '/', name: 'Главная', icon: 'home', app: 'home', langs: 'spa', dot: 'btNewDot' },
  { href: '/hub', name: 'Играть', icon: 'gamepad', app: 'hub', also: 'games world', langs: 'spa', hub: 'on', dot: 'btGamesDot' },
  { href: '/play', name: 'Играть', icon: 'gamepad', app: 'games', also: 'world', langs: 'spa', hub: 'alt' },
  { href: '/videos', name: 'Видео', icon: 'video', also: 'shorts' },
  { href: '/chat', name: 'Чат', icon: 'chat', app: 'chat', langs: 'spa', badge: 'btChatBadge' },
];

const L = (href, name, o) => ({ href, name, ...o });
// Подвал: ссылки по столбцам; law — строка «доверия» (кто ведёт сайт, данные, реклама) — есть на всех языках
export const FOOTER = [
  { name: 'Играть', items: [L('/hub', 'Большие режимы', { langs: 'spa' }), L('/play', 'Мини-игры', { langs: 'spa' }), L('/games', 'Игры онлайн', { langs: 'games' }), L('/play/words', 'Слово дня', { langs: 'spa' }), L('/quiz', 'Тесты'), L('/studio', 'Студия игр', { langs: 'studio' })] },
  { name: 'Видео', items: [L('/', 'Новые видео', { langs: 'spa' }), L('/shorts', 'Shorts', { langs: 'spa' }), L('/videos', 'Все видео'), L('/top', 'Самые популярные видео'), L('/topics', 'Игры канала'), L('/history', 'История канала')] },
  { name: 'Общение', items: [L('/chat', 'Чат', { langs: 'spa' }), L('/forum', 'Форум', { langs: 'spa' }), L('/ideas', 'Идеи для видео', { langs: 'spa' }), L('/lfg', 'Тиммейты', { langs: 'spa' }), L('/donate', 'Топ донатеров', { langs: 'spa' }), L('/vip', 'VIP'), L('/shop', 'Магазин', { langs: 'spa' })] },
  { name: 'Инструменты', items: [L('/photo', 'Фоторедактор', { langs: 'spa' }), L('/tools/photo', 'Фоторедактор онлайн'), L('/tools/nick', 'Генератор ников'), L('/tools/fonts', 'Шрифты для ника'), L('/tools/cps', 'CPS тест'), L('/tools/wheel', 'Колесо фортуны'), L('/tools/random', 'Генератор случайных чисел'), L('/tools/typing', 'Тест скорости печати')] },
];
export const LAW = [
  L('/about', 'О сайте и авторе', { langs: 'about', server: true }), L('/sitemap', 'Карта сайта', { server: true }), L('/news', 'Дневник разработки', { server: true }), L('/articles', 'Статьи', { langs: 'articles', server: true }),
  L('/contacts', 'Контакты', { server: true }), L('/privacy', 'Конфиденциальность', { server: true }), L('/privacy#ads', 'Реклама и cookie', { server: true }),
];
// Документы и реклама на сайте — только по-русски (тексты владельца)
export const DOCS = [L('/reklama', 'Реклама у Денчика'), L('/adv', 'Реклама на сайте'), L('/ads-terms', 'Правила рекламы'), L('/terms', 'Пользовательское соглашение'), L('/refund', 'Возврат')];
export const FOLLOW = [...SOCIAL, { name: 'Донат', href: DONATE, icon: 'heart' }];
