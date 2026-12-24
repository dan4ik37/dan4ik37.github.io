// node scripts/make-shell.mjs — кладёт шапку, нижнюю панель и подвал (js/site/shell.js) в index.html, 404.html и privacy.html между метками
//   <!-- shell:header --> … <!-- /shell:header -->, так же tabbar и footer. После любой правки menu.js / shell.js / icons.js.
// node scripts/make-shell.mjs --check — код 1, если что-то отстало (проверяет scripts/site-next-test.mjs).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { header, tabbar, footer, skipLink, scene } from '../js/site/shell.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const parts = () => ({ skip: skipLink() + '\n' + scene(), header: header({ app: true }), tabbar: tabbar({ app: true }), footer: footer({ app: true }) });
const plain = () => ({ skip: skipLink(), header: header({ path: '' }), tabbar: tabbar({ path: '' }), footer: footer({}) });   // 404.html — обычная страница, не приложение
export function fill(src, list = parts()) {
  const nl = src.includes('\r\n') ? '\r\n' : '\n';
  for (const [k, v] of Object.entries(list)) {
    const a = `<!-- shell:${k} -->`, b = `<!-- /shell:${k} -->`, i = src.indexOf(a), j = src.indexOf(b);
    if (i < 0 || j < i) throw new Error('нет меток ' + a);
    src = src.slice(0, i + a.length) + nl + String(v).replace(/\r?\n/g, nl) + nl + src.slice(j);
  }
  return src;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  let late = 0;
  for (const [name, list] of [['index.html', parts()], ['404.html', plain()], ['privacy.html', plain()]]) {
    const FILE = path.join(ROOT, name), old = fs.readFileSync(FILE, 'utf8'), now = fill(old, list);
    if (process.argv.includes('--check')) { if (now !== old) { console.error(name + ' отстал: node scripts/make-shell.mjs'); late = 1; } }
    else { fs.writeFileSync(FILE, now); console.log(name + (now === old ? ': без изменений' : ': шапка, панель и подвал записаны')); }
  }
  process.exit(late);
}
