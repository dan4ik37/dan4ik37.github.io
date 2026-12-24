// scripts/site-next-test.mjs — правила нового сайта, которые проверяются без браузера (docs/SITE_NEXT.md):
//   цвета читаются в обеих темах, нет мелкого текста и цветов мимо токенов, html`…` не пропускает чужую разметку,
//   значки существуют, собранные куски index.html свежие, на всех языках нет русских слов.
// Запуск: node scripts/site-next-test.mjs
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { html, raw, attr, url, join } from '../js/site/html.js';
import { icon, ICONS } from '../js/site/icons.js';
import { LANGS } from '../api/_lib/i18n/langs.js';
import { collect, missing } from './i18n-gate.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const list = (dir, ext) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? list(dir + '/' + e.name, ext) : e.name.endsWith(ext) ? [dir + '/' + e.name] : []));
let ok = 0, bad = 0;
const t = (name, cond, note = '') => { if (cond) ok++; else { bad++; console.log('FAIL ' + name + (note ? ' — ' + note : '')); } };

// ── цвета ──
const tokens = read('css/site/tokens.css').replace(/\/\*[\s\S]*?\*\//g, '');
const vars = body => Object.fromEntries([...body.matchAll(/(--[\w-]+):([^;}]+)/g)].map(m => [m[1], m[2].trim()]));
const block = re => { const m = re.exec(tokens); if (!m) throw new Error('tokens.css: нет блока ' + re); return vars(m[1]); };
const dark = block(/:root,:root\[data-theme="light"\] :is\([^)]*\)\{([^}]+)\}/), light = { ...dark, ...block(/\n:root\[data-theme="light"\]\{\n([^}]+)\}/) };
const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const BACK = ['--n-bg', '--n-s1', '--n-s2', '--n-l1', '--n-l2', '--n-l3', '--n-l4'];
const TEXT = ['--n-text', '--n-muted', '--n-link', '--n-accent', '--n-ok', '--n-gold'];
for (const [name, v] of [['тёмная', dark], ['светлая', light]]) {
  for (const f of TEXT) for (const b of BACK) { const r = ratio(v[f], v[b]); t(`${name}: ${f} на ${b} ≥ 4,5`, r >= 4.5, r.toFixed(2)); }
  for (const b of ['--n-fill', '--n-fill-h']) { const r = ratio(v['--n-on-fill'], v[b]); t(`${name}: текст кнопки на ${b} ≥ 4,5`, r >= 4.5, r.toFixed(2)); }
  for (const b of ['--n-bg', '--n-s1']) { const r = ratio(v['--n-edge'], v[b]); t(`${name}: рамка полей на ${b} ≥ 3`, r >= 3, r.toFixed(2)); }
}

// ── свой цвет у каждой части сайта (html[data-part]): та же читаемость на всех своих поверхностях; таблица в index.html = js/site/menu.js ──
const { partOf, PART } = await import('../js/site/menu.js');
const parts = [...new Set(Object.values(PART))];
const shared = { dark: pick(':root[data-part]:not([data-theme="light"])'), light: pick(':root[data-theme="light"][data-part]') };
function pick(sel) { const i = tokens.indexOf('\n' + sel + '{'); return i < 0 ? {} : Object.fromEntries([...tokens.slice(i, tokens.indexOf('}', i)).matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(m => [m[1], m[2]])); }
for (const p of parts) for (const [name, base, own] of [['ночь', dark, { ...shared.dark, ...pick(`:root[data-part="${p}"]:not([data-theme="light"])`) }], ['день', light, { ...shared.light, ...pick(`:root[data-theme="light"][data-part="${p}"]`) }]]) {
  const v = { ...base, '--n-on-part': name === 'ночь' ? '#0b1220' : '#ffffff', ...own };
  t(`часть ${p}, ${name}: палитра есть`, !!own['--n-part'] && !!own['--n-bg'] && !!own['--n-l4']);
  const weak = [];
  for (const f of [...TEXT, '--n-part']) for (const b of BACK) { const r = ratio(v[f], v[b]); if (!(r >= 4.5)) weak.push(`${f} на ${b} ${r.toFixed(2)}`); }
  if (!(ratio(v['--n-on-part'], v['--n-part']) >= 4.5)) weak.push('--n-on-part');
  for (const b of ['--n-bg', '--n-s1']) if (!(ratio(v['--n-edge'], v[b]) >= 3)) weak.push('рамка на ' + b);
  t(`часть ${p}, ${name}: текст ≥ 4,5, рамка ≥ 3`, !weak.length, weak.slice(0, 4).join(' | '));
}
{
  const H = { dataset: {} }, w = {}, code = (/<script>(window\.D37Part=[\s\S]*?)<\/script>/.exec(read('index.html')) || [])[1] || '';
  Function('window', 'document', 'D37Part', code.replace(/D37Part\(document[\s\S]*$/, ''))(w, { documentElement: { dataset: H.dataset, setAttribute(k, x) { H.dataset[k.replace('data-', '')] = x; }, removeAttribute(k) { delete H.dataset[k.replace('data-', '')]; } } }, null);
  const routes = Object.keys(PART), bad = routes.filter(r => { w.D37Part?.(r); const app = H.dataset.part || ''; return app && app !== partOf('/' + r); });
  t('index.html: части разделов — как в js/site/menu.js partOf', typeof w.D37Part === 'function' && !bad.length, bad.join(', '));
}

// ── стили: css/site/ ──
const known = new Set([...tokens.matchAll(/(--[\w-]+):/g)].map(m => m[1]));
for (const f of list('css/site', '.css')) {
  const css = read(f).replace(/\/\*[\s\S]*?\*\//g, ''), plain = css.replace(/url\("data:[^"]*"\)/g, 'url()');
  t(`${f}: без @layer и light-dark()`, !/@layer|light-dark\(/.test(css));
  if (!f.endsWith('tokens.css')) {
    const raws = [...plain.matchAll(/[:,\s(](#[0-9a-f]{3,8}\b|(?:rgba?|hsla?)\([^)]*\))/gi)].map(m => m[1]).filter(c => !/var\(/.test(c));
    t(`${f}: цвета только из токенов`, !raws.length, [...new Set(raws)].slice(0, 5).join(' '));
  }
  const small = [...plain.matchAll(/(?:font-size:|font:[^;}]*?\s)(\d*\.?\d+)(px|rem)\b/g)].filter(m => +m[1] * (m[2] === 'rem' ? 16 : 1) < 12).map(m => m[0]);
  t(`${f}: шрифт не мельче 12px`, !small.length, small.slice(0, 3).join(' | '));
  const own = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
  const lost = [...css.matchAll(/var\((--[\w-]+)\)/g)].map(m => m[1]).filter(n => !known.has(n) && !own.has(n) && !/^--n-c$/.test(n));
  t(`${f}: у каждой переменной есть значение`, !lost.length, [...new Set(lost)].join(' '));
}

// ── html`…`: чужой текст не становится разметкой ──
const evil = `"><img src=x onerror=alert(1)>'`;
t('html`…` экранирует текст', !/<img/.test(String(html`<b title="${evil}">${evil}</b>`)));
t('html`…` экранирует массив', !/<img/.test(String(html`<i>${[evil, [evil]]}</i>`)));
t('join экранирует', !/<img/.test(String(join([evil, evil], evil))));
t('вложенный html`…` проходит как есть', String(html`<p>${html`<b>1</b>`}</p>`) === '<p><b>1</b></p>');
t('пустые значения не печатаются', String(html`<p>${null}${undefined}${false}${true}</p>`) === '<p></p>');
t('поддельный объект не проходит', !/<img/.test(String(html`${{ toString: () => evil }}`)) && !/<img/.test(String(html`${JSON.parse('{"d37.html":"<img>"}')}`)));
for (const f of [() => raw(evil), () => attr('onclick', 'x'), () => attr('style', 'x'), () => attr('srcdoc', 'x'), () => attr('a b', 'x')]) { let threw = false; try { f(); } catch (e) { threw = true; } t('опасное место бросает ошибку: ' + f, threw); }
for (const u of ['javascript:alert(1)', ' java\nscript:alert(1)', 'data:text/html,x', '//evil.example', '/\\evil.example', 'https://user@evil.example/', 'vbscript:x', '']) t('url() не пускает ' + JSON.stringify(u), url(u) === '#', url(u));
for (const u of ['/news', '/v/abc?t=1', '#top', '?q=1', 'https://discord.gg/Z2Thp46WvR']) t('url() пропускает ' + u, url(u) === u);

// ── код нового сайта ──
const mods = [...list('js/site', '.js'), 'api/_lib/routes/news.js', 'scripts/make-home.mjs', 'scripts/make-shell.mjs'];
const names = new Set(ICONS), used = new Set();
for (const f of mods) {
  const src = read(f);
  if (f.startsWith('js/site/')) {
    t(`${f}: без on…= в разметке`, !/[\s"']on[a-z]+=\\?["'`]/.test(src.replace(/\/\/.*$/gm, '')));
    t(`${f}: без prompt / alert`, !/(?:^|[^.\w])(?:prompt|alert)\(/m.test(src.replace(/\/\/.*$/gm, '')));
  }
  if (!/js\/site\/(?:updates|icons)\.js$/.test(f)) for (const m of src.matchAll(/(?:\bicon\(|\bicon: ?|\bic: ?)'([a-z][\w-]*)'/g)) used.add(m[1] + ' (' + f + ')');
}
const none = [...used].filter(u => !names.has(u.split(' ')[0]));
t('все значки есть в js/site/icons.js', used.size > 20 && !none.length, none.join(', '));
t('значок — <svg> без подписи для экранного диктора', /^<svg[^>]+aria-hidden="true"/.test(String(icon('play'))));

{
  const { GLYPH } = await import('../js/site/icons.js'), src = /const GLYPH = (\{[\s\S]*?\});/.exec(read('js/core/ic.js')), own = src ? Function('return ' + src[1])() : {};
  t('эмодзи → значок: таблицы js/core/ic.js и js/site/icons.js равны', JSON.stringify(own) === JSON.stringify(GLYPH));
  const bad = Object.values(GLYPH).filter(n => !names.has(n) && !/^(?:live|idle)$/.test(n));
  t('эмодзи → значок: все имена есть', !bad.length, bad.join(', '));
}

// ── экран загрузки: чем бы он ни кончился, матч не остаётся на паузе (24.12: «Колесобой» на медленном ПК встал навсегда) ──
{
  const hub = read('js/features/hub.js'), body = /function uncover\(\)\{[\s\S]*?\n  \}\r?\n(?=  function showError)/.exec(hub);
  const run = ({ gone = false, goneAt = Infinity, paintTill = 0, opt = 'kolesoboy' }) => {
    let now = 1000; const q = [], calls = [], load = { hidden: gone, classList: { add(){ } } }, ui = { load, barI: { style: {} }, pct: {}, ph: {} };
    const st = { gen: 1, mode: 'play', opt, sub: '', h: { pauseMenu: on => calls.push(on), state: { pool: [{ busy: true, ground: true }], app: { planet_stats: () => '{"queued":0}' } } } };
    new Function('ui', 'st', 'GROUND_WAIT', 'GROUND_MAX', 'QUIET', 'SOLO', 'performance', 'setTimeout', 'document', body[0] + ';uncover();')(ui, st, () => true, { pzh: 3000, kolesoboy: 7000 }, 700, { kolesoboy: 1, pzh: 1 },
      { now: () => now }, (f, ms) => q.push([now + ms, f]), { documentElement: { classList: { contains: () => false } } });
    while (q.length && now < 60000) { const [at, f] = q.shift(); now = Math.max(now, at); st.h.state.pool[0].busy = now < paintTill; if (now >= goneAt) load.hidden = true; f(); }
    return { calls, hidden: load.hidden, at: now - 1000 };
  };
  t('экран загрузки: код найден', !!body);
  const usual = run({ paintTill: 3000 }), early = run({ gone: true }), mid = run({ paintTill: 1e9, goneAt: 3000 }), slow = run({ paintTill: 1e9 });
  t('обычный вход: пауза, потом матч идёт, экран снят', usual.calls.join() === 'true,false' && usual.hidden && usual.at < 4000, JSON.stringify(usual));
  t('экран снят раньше: матч не ставится на паузу', !early.calls.length, JSON.stringify(early));
  t('экран снят посреди ожидания: матч отпущен', mid.calls.join() === 'true,false', JSON.stringify(mid));
  t('земля красится бесконечно: ждём не дольше срока', slow.hidden && slow.calls.join() === 'true,false' && slow.at <= 7200, JSON.stringify(slow));
}

// ── index.html собран из свежих данных ──
for (const s of ['make-shell', 'make-home', 'make-updates']) { let out = ''; try { execFileSync(process.execPath, [path.join(ROOT, 'scripts', s + '.mjs'), '--check'], { stdio: 'pipe' }); } catch (e) { out = String(e.stdout || '') + String(e.stderr || ''); } t(`node scripts/${s}.mjs --check`, !out, out.trim().split('\n')[0]); }

// ── языки ──
const strings = collect();
t('строки нового сайта находятся', strings.size > 200, String(strings.size));
for (const l of LANGS) if (l.code !== 'ru') { const m = missing(l.code, strings); t(`${l.code}: без непереведённых строк`, !m.length, m.length + ': ' + m.slice(0, 3).map(x => x[0]).join(' | ')); }

console.log(`site-next-test: ${ok} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
