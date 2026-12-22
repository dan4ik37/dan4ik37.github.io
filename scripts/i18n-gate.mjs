// node scripts/i18n-gate.mjs [--list <код>] [--all] — ворота языков нового сайта: каких русских строк нет в словаре живых языков.
// Смотрит: шапку, меню, нижнюю панель и подвал (js/site/menu.js, shell.js), главную (index.html от <main> до #ad-top) и все строки
// модулей js/site/. --all — ещё и остальные разделы index.html (старые). Правило выпуска (docs/SITE_NEXT.md): у каждого языка 0.
// Строку-исключение (имя, марка, слово игры) в разметке закрываем translate="no" или data-no-i18n — здесь она тогда не считается.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { LANGS, DEFAULT_LANG } from '../api/_lib/i18n/langs.js';
import { header, tabbar, footer, skipLink } from '../js/site/shell.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CYR = /[Ѐ-ӿ]/, ATTR = /\s(?:placeholder|title|aria-label|alt|data-tip)="([^"]*)"/g;
const VOID = /^(?:img|input|br|hr|meta|link|source|path|circle|rect|use|area|base|col|wbr)$/;
const norm = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

// строки разметки: каждый кусок текста между метками и подписи; внутри translate="no" / data-no-i18n / script / style — мимо
export function htmlStrings(src, add) {
  const stack = []; let off = 0;
  for (const m of src.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>|([^<]+)/g)) {
    const [, close, name, attrs, self, text] = m;
    if (text != null) { if (!off && CYR.test(text)) add(norm(text)); continue; }
    if (close) { while (stack.length) { const t = stack.pop(); if (t.off) off--; if (t.name === name) break; } continue; }
    const skip = /^(script|style|textarea|code|pre)$/.test(name) || /\stranslate="no"|\sdata-no-i18n/.test(attrs);
    if (!off && !skip) for (const a of attrs.matchAll(ATTR)) if (CYR.test(a[1])) add(norm(a[1]));
    if (self || VOID.test(name)) continue;
    stack.push({ name, off: skip }); if (skip) off++;
  }
}
// строки кода: '…', "…" и `…` без комментариев; вставка ${…} — «{x}», её строки разбираем отдельно
export function codeStrings(src, out = []) {
  let i = 0;
  const str = q => { let s = ''; i++; while (i < src.length && src[i] !== q) { if (src[i] === '\\') { s += src[i + 1] === 'n' ? '\n' : src[i + 1]; i += 2; } else s += src[i++]; } i++; return s; };
  const tpl = () => { let s = ''; i++; while (i < src.length && src[i] !== '`') { if (src[i] === '\\') { s += src[i + 1]; i += 2; } else if (src[i] === '$' && src[i + 1] === '{') { i += 2; code('}'); s += '{x}'; } else s += src[i++]; } i++; return s; };
  function code(end) {
    let prev = '';
    while (i < src.length) {
      const c = src[i];
      if (c === end) { i++; return; }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
      if (c === '/' && /[=(,:;!&|?{}[\n]|^$/.test(prev)) { i++; let cls = false; while (src[i] !== '/' || cls) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; i++; } i++; prev = '/x'; continue; }
      if (c === "'" || c === '"') { out.push(str(c)); prev = 'x'; continue; }
      if (c === '`') { out.push(tpl()); prev = 'x'; continue; }
      if (c === '{') { i++; code('}'); prev = '}'; continue; }
      if (!/\s/.test(c)) prev = c;
      i++;
    }
  }
  code(null);
  return out;
}

export function collect({ all = false } = {}) {
  const S = new Map(), from = where => s => { if (CYR.test(s) && !S.has(s)) S.set(s, where); };
  const add = from('шапка и подвал'), t = s => (add(s), s);
  for (const app of [true, false]) for (const f of [header, tabbar, footer]) htmlStrings(String(f({ app, t, langs: [] })), add);
  skipLink('ru', t);
  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), a = idx.indexOf('<main id="n-main"'), b = idx.indexOf('id="ad-top"');
  htmlStrings(idx.slice(a, b), from('главная'));
  if (all) htmlStrings(idx.slice(b), from('другие разделы'));
  const dir = path.join(ROOT, 'js', 'site');
  for (const f of fs.readdirSync(dir, { recursive: true }).map(String).filter(f => f.endsWith('.js') && !/^(updates|menu|shell|icons|html|links)\.js$/.test(f)))
    for (const s of codeStrings(fs.readFileSync(path.join(dir, f), 'utf8'))) if (CYR.test(s)) { if (/[<>]/.test(s)) htmlStrings(s, from('js/site/' + f.replace(/\\/g, '/'))); else from('js/site/' + f.replace(/\\/g, '/'))(norm(s)); }
  // карточки статей главной на другом языке ставит js/site/updates.js; даты — js/site/home/index.js; ошибки разработчику — не текст страницы
  const own = new Set(); htmlStrings((idx.match(/<!-- home:(?:cards|reads) -->[\s\S]*?<!-- \/home:\1? ?-->|<!-- home:cards -->[\s\S]*?<!-- \/home:cards -->|<!-- home:reads -->[\s\S]*?<!-- \/home:reads -->/g) || []).join(''), s => own.add(s));
  for (const s of S.keys()) if (own.has(s) && s !== 'Статья' || /^\d{1,2} [а-я]+ \d{4}$/.test(s) || /^(html|icon|attr|raw|kit)\S*\(\)/.test(s)) S.delete(s);
  return S;
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function translator(spa) {   // те же правила, что в js/core/i18n.js
  const T = spa.texts, P = (spa.patterns || []).map(p => new RegExp('^' + esc(p[0]).replace(/\\\{n\\\}/g, '([\\d\\s.,+−-]+)').replace(/\\\{x\\\}/g, '(.+?)') + '$'));
  const has = s => s in T || P.some(r => r.test(s)) || (m => !!m && has(m[1]))(/^[^A-Za-z0-9Ѐ-ӿ«"(]+([\s\S]*[Ѐ-ӿ][\s\S]*)$/.exec(s));
  return has;
}
export function missing(code, S = collect()) {
  const has = translator(LANGS.find(l => l.code === code).pack.spa);
  return [...S].filter(([s]) => !has(s));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1] || ''; }, S = collect({ all: process.argv.includes('--all') });
  let bad = 0;
  for (const L of LANGS) { if (L.code === DEFAULT_LANG) continue; const m = missing(L.code, S); bad += m.length; console.log(L.code, m.length ? 'не переведено ' + m.length + ' из ' + S.size : 'всё переведено'); if (arg('--list') === L.code) for (const [s, w] of m) console.log('  ' + JSON.stringify(s) + '   ← ' + w); }
  process.exit(bad ? 1 : 0);
}
