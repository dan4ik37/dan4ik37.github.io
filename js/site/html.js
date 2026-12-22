// js/site/html.js — безопасная сборка HTML (Node и браузер). spec/SITE_NEXT.md §3.2
//   html`<b>${nick}</b>`   — каждое значение экранируется; массивы склеиваются; null / undefined / true / false → пусто
//   html`<div>${html`<i>…</i>`}</div>` — вложенный html`…` проходит как есть
//   raw(x)                 — проверка: пропускает только то, что собрал html`…`; строку со стороны — ошибка
//   attr('title', x)       — « title="…"», пустое значение — без атрибута; обработчики on… запрещены
//   url(x)                 — ссылка: http(s) или адрес нашего сайта; всё остальное (javascript:, data:, //чужой) — '#'
// Модуль общий для сервера и браузера: без await на верхнем уровне и без import.meta.
const MARK = Symbol.for('d37.html');
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => MAP[c]);

const make = s => Object.freeze({ [MARK]: s, toString: () => s });
export const isHtml = v => !!v && typeof v === 'object' && typeof v[MARK] === 'string';
const put = v => (isHtml(v) ? v[MARK] : Array.isArray(v) ? v.map(put).join('') : v == null || typeof v === 'boolean' ? '' : esc(v));

export function html(parts, ...vals) {
  let out = parts[0];
  for (let i = 0; i < vals.length; i++) out += put(vals[i]) + parts[i + 1];
  return make(out);
}
export function raw(v) {
  if (isHtml(v)) return v;
  throw new TypeError('raw(): только результат html`…` — строка со стороны не проходит');
}
export const join = (list, sep = '') => make(list.map(put).join(put(sep)));

export function attr(name, value) {
  if (!/^[a-z][a-z0-9:-]*$/i.test(name) || /^on/i.test(name) || name === 'style' || name === 'srcdoc') throw new TypeError('attr(): нельзя ' + name);
  if (value == null || value === false) return make('');
  return make(value === true ? ' ' + name : ` ${name}="${esc(value)}"`);
}

export function url(v) {
  const s = String(v ?? '').replace(/[\u0000-\u0020\u007f-\u00a0]/g, '');
  if (!s) return '#';
  if (/^https?:\/\/[^/\\@]+(?:[/?#]|$)/i.test(s)) return s;
  if (/^\/(?![/\\])/.test(s) || /^[#?]/.test(s)) return s;
  return '#';
}
