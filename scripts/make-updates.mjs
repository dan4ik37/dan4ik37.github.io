// node scripts/make-updates.mjs — js/site/updates.js: последние записи новостей и статей для строки «пока тебя не было» и статьи
// главной на других языках (перевод статьи выходит в свой день — pub в articles.js; раньше этого дня её на языке нет).
// Запускать после новой записи (api/_lib/news-posts.js, api/_lib/articles.js). --check — отстал ли файл.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { POSTS } from '../api/_lib/news-posts.js';
import { ARTICLES } from '../api/_lib/articles.js';
import { LANGS, langOf } from '../api/_lib/i18n/langs.js';
import { HOME_CARDS, HOME_READS } from '../api/_lib/home-picks.js';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'site', 'updates.js'), N = 10;
const art = (code, slug) => langOf(code).pack?.articles?.[slug];
const titles = slug => Object.fromEntries(LANGS.map(L => [L.code, art(L.code, slug)?.title]).filter(x => x[1]));
const days = a => Object.fromEntries(Object.entries(a.pub || {}).filter(([c, d]) => art(c, a.slug) && d !== a.date));
export function build() {
  const list = [...POSTS.map(p => ({ d: p.date, h: '/news/' + p.slug, t: { ru: p.title } })), ...ARTICLES.map(a => ({ d: a.date, h: '/articles/' + a.slug, t: titles(a.slug), ...(a.pub ? { p: days(a) } : {}) }))]
    .filter(x => x.t.ru).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)).slice(0, N);
  // статьи главной: [день выхода, заголовок, текст карточки] на каждом языке, где перевод есть
  const picks = [...new Set([...HOME_CARDS, ...HOME_READS, 'svoy-dvizhok-na-rust'])].map(slug => {
    const a = ARTICLES.find(x => x.slug === slug);
    return [slug, Object.fromEntries(LANGS.filter(L => L.code !== 'ru' && art(L.code, slug)).map(L => { const b = art(L.code, slug); return [L.code, [a.pub?.[L.code] || a.date, b.title, ...(HOME_CARDS.includes(slug) ? [b.lead || b.description] : [])]]; }))];
  });
  return `// СОБРАНО scripts/make-updates.mjs из новостей и статей — руками не править.
const LIST = [
${list.map(x => '  ' + JSON.stringify(x)).join(',\n')}
];
const PICKS = {
${picks.map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n')}
};
const today = () => new Date().toISOString().slice(0, 10);
// последние n записей на языке: { date, href, title }; нет перевода или его день ещё не настал — записи нет
export function latestUpdates(n = 3, lang = 'ru') {
  return LIST.map(x => ({ x, date: x.p?.[lang] || x.d })).filter(({ x, date }) => x.t[lang] && date <= today()).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, n)
    .map(({ x, date }) => ({ date, href: (lang === 'ru' ? '' : '/' + lang) + x.h, title: x.t[lang] }));
}
// статья главной на другом языке: { date, href, title, text } или null
export function articleIn(slug, lang) {
  const a = PICKS[slug]?.[lang];
  return a && a[0] <= today() ? { date: a[0], href: '/' + lang + '/articles/' + slug, title: a[1], text: a[2] || '' } : null;
}
`;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const now = build(), old = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n') : '';
  if (process.argv.includes('--check')) { if (now !== old) { console.error('js/site/updates.js отстал: node scripts/make-updates.mjs'); process.exit(1); } console.log('updates.js свежий'); }
  else { fs.writeFileSync(FILE, now); console.log(now === old ? 'без изменений' : 'js/site/updates.js записан'); }
}
