// node scripts/make-updates.mjs — js/site/updates.js: последние записи новостей и статей для строки «пока тебя не было» и других мест.
// Запускать после новой записи (api/_lib/news-posts.js, api/_lib/articles.js). --check — отстал ли файл.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { POSTS } from '../api/_lib/news-posts.js';
import { ARTICLES } from '../api/_lib/articles.js';
import { LANGS, langOf } from '../api/_lib/i18n/langs.js';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'site', 'updates.js'), N = 10;
const titles = slug => Object.fromEntries(LANGS.map(L => [L.code, langOf(L.code).pack?.articles?.[slug]?.title]).filter(x => x[1]));
export function build() {
  const list = [...POSTS.map(p => ({ d: p.date, h: '/news/' + p.slug, t: { ru: p.title } })), ...ARTICLES.map(a => ({ d: a.date, h: '/articles/' + a.slug, t: titles(a.slug) }))]
    .filter(x => x.t.ru).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)).slice(0, N);
  return `// СОБРАНО scripts/make-updates.mjs из новостей и статей — руками не править.
const LIST = [
${list.map(x => '  ' + JSON.stringify(x)).join(',\n')}
];
// последние n записей на языке: { date, href, title }; записи без перевода на другом языке не показываем
export function latestUpdates(n = 3, lang = 'ru') {
  return LIST.filter(x => x.t[lang]).slice(0, n).map(x => ({ date: x.d, href: (lang === 'ru' ? '' : '/' + lang) + x.h, title: x.t[lang] }));
}
`;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const now = build(), old = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n') : '';
  if (process.argv.includes('--check')) { if (now !== old) { console.error('js/site/updates.js отстал: node scripts/make-updates.mjs'); process.exit(1); } console.log('updates.js свежий'); }
  else { fs.writeFileSync(FILE, now); console.log(now === old ? 'без изменений' : 'js/site/updates.js записан'); }
}
