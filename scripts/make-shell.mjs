// node scripts/make-shell.mjs — кладёт шапку, нижнюю панель и подвал (js/site/shell.js) в index.html между метками
//   <!-- shell:header --> … <!-- /shell:header -->, так же tabbar и footer. После любой правки menu.js / shell.js / icons.js.
// node scripts/make-shell.mjs --check — код 1, если index.html отстал (проверяет scripts/site-next-test.mjs).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { header, tabbar, footer, skipLink } from '../js/site/shell.js';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html');
export const parts = () => ({ skip: skipLink(), header: header({ app: true }), tabbar: tabbar({ app: true }), footer: footer({ app: true }) });
export function fill(src, list = parts()) {
  const nl = src.includes('\r\n') ? '\r\n' : '\n';
  for (const [k, v] of Object.entries(list)) {
    const a = `<!-- shell:${k} -->`, b = `<!-- /shell:${k} -->`, i = src.indexOf(a), j = src.indexOf(b);
    if (i < 0 || j < i) throw new Error('index.html: нет меток ' + a);
    src = src.slice(0, i + a.length) + nl + String(v).replace(/\r?\n/g, nl) + nl + src.slice(j);
  }
  return src;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const old = fs.readFileSync(FILE, 'utf8'), now = fill(old);
  if (process.argv.includes('--check')) { if (now !== old) { console.error('index.html отстал: node scripts/make-shell.mjs'); process.exit(1); } console.log('оболочка index.html свежая'); }
  else { fs.writeFileSync(FILE, now); console.log(now === old ? 'без изменений' : 'index.html: шапка, панель и подвал записаны'); }
}
