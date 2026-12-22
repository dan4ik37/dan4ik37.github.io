// js/site/kit.js — общие мелочи браузера: нажатия, сообщения, окна, память, время и числа. spec/SITE_NEXT.md §3.2
//   onAction('имя', (el, event) => …)   — кнопки с data-action="имя"; один обработчик на всю страницу
//   toast('Скопировано', { kind: 'ok' | 'bad', action: { text, run } })
//   sheet({ title, body, actions: [{ text, main, run }] }) → { close, el, done }  — <dialog>: фокус, Esc и «назад» телефона работают
//   confirm({ title, text, yes, no }) → true | false
//   latest() → { next(), isCurrent(n) }  — ответ старого запроса не затирает новый
import { html, isHtml, raw } from './html.js';
import { icon } from './icons.js';

const W = window, D = document;
export const tr = s => (W.D37I18n ? W.D37I18n.tr(s) : s);
const lang = () => (D.documentElement.lang || 'ru').slice(0, 2);
const put = (el, body) => { if (isHtml(body)) el.innerHTML = String(raw(body)); else el.textContent = body == null ? '' : String(body); return el; };

// ── нажатия ──
const acts = W.__nActs || (W.__nActs = new Map());
export function onAction(name, fn) { if (!acts.has(name)) acts.set(name, new Set()); acts.get(name).add(fn); return () => acts.get(name).delete(fn); }
if (!W.__nClick) {
  W.__nClick = true;
  D.addEventListener('click', e => {
    const el = e.target.closest?.('[data-action]');
    const set = el && acts.get(el.dataset.action);
    if (!set || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    for (const fn of set) if (fn(el, e) === false) e.preventDefault();
  });
}

// ── сообщения ──
let box = null;
export function toast(text, { kind = '', action = null, ms = 4200 } = {}) {
  if (!box) { box = D.createElement('div'); box.className = 'n-toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); D.body.append(box); }
  const el = D.createElement('div');
  el.className = 'n-toast' + (kind ? ' is-' + kind : '');
  el.innerHTML = String(html`${kind ? icon(kind === 'ok' ? 'check' : 'alert') : ''}<span>${tr(text)}</span>`);
  const close = () => el.remove();
  if (action) { const b = D.createElement('button'); b.type = 'button'; b.textContent = tr(action.text); b.onclick = () => { close(); action.run?.(); }; el.append(b); }
  while (box.children.length > 1) box.firstChild.remove();
  box.append(el); setTimeout(close, action ? ms + 3000 : ms);
  return close;
}

// ── окна ──
export function sheet({ title = '', body = '', actions = [], cls = '' } = {}) {
  const el = D.createElement('dialog'), id = 'n-sh-' + Math.random().toString(36).slice(2, 8);
  el.className = 'n-sheet ' + cls; el.setAttribute('aria-labelledby', id);
  el.innerHTML = String(html`<div class="n-sheet-h"><h2 class="n-h3" id="${id}">${tr(title)}</h2><button type="button" class="n-btn is-quiet" data-close aria-label="${tr('Закрыть')}">${icon('close')}</button></div><div class="n-sheet-b"></div>`);
  put(el.querySelector('.n-sheet-b'), body);
  let out; const done = new Promise(r => { out = r; });
  let val, back = false;
  const close = v => { if (v !== undefined) val = v; if (el.open) el.close(); };
  if (actions.length) {
    const f = D.createElement('div'); f.className = 'n-sheet-f';
    actions.forEach(a => { const b = D.createElement('button'); b.type = 'button'; b.className = 'n-btn' + (a.main ? ' is-main' : ''); b.textContent = tr(a.text); b.onclick = async () => { if ((await a.run?.(el)) !== false) close(a.value); }; f.append(b); });
    el.append(f);
  }
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-close]')) close(); });
  const pop = () => { back = true; close(); };
  el.addEventListener('close', () => { W.removeEventListener('popstate', pop); if (!back && history.state?.nSheet === id) history.back(); el.remove(); out(val); });
  D.body.append(el); el.showModal();
  try { history.pushState({ ...(history.state || {}), nSheet: id }, ''); W.addEventListener('popstate', pop); } catch (e) {}
  return { close, el, done };
}
export const confirm = ({ title, text = '', yes = 'Да', no = 'Отмена' }) => sheet({ title, body: tr(text), actions: [{ text: no, value: false }, { text: yes, main: true, value: true }] }).done.then(v => v === true);

export function latest() { let n = 0; return { next: () => ++n, isCurrent: k => k === n }; }

// ── память браузера: только JSON, с отказом без ошибки (частный режим, память кончилась) ──
export const store = {
  get(k, def = null) { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};

// ── время и числа — по часам и языку посетителя ──
export const num = n => (Number(n) || 0).toLocaleString(lang());
export const short = n => new Intl.NumberFormat(lang(), { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n) || 0);
export function plural(n, forms) {   // forms: ['видео','видео','видео'] — один, два, много
  const a = Math.abs(Math.trunc(n)) % 100, b = a % 10;
  return a > 10 && a < 20 ? forms[2] : b === 1 ? forms[0] : b > 1 && b < 5 ? forms[1] : forms[2];
}
export function ago(d) {
  const s = (Date.now() - new Date(d).getTime()) / 1000; if (!isFinite(s)) return '';
  const f = new Intl.RelativeTimeFormat(lang(), { numeric: 'auto' });
  return s < 3600 ? f.format(-Math.max(1, Math.round(s / 60)), 'minute') : s < 86400 ? f.format(-Math.round(s / 3600), 'hour') : s < 86400 * 30 ? f.format(-Math.round(s / 86400), 'day')
    : new Date(d).toLocaleDateString(lang(), { day: 'numeric', month: 'long', year: 'numeric' });
}
export function localTime(d) {
  const t = new Date(d); if (isNaN(t)) return '';
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), k = Math.round((day(t) - day(new Date())) / 864e5);
  const hm = t.toLocaleTimeString(lang(), { hour: '2-digit', minute: '2-digit' });
  return Math.abs(k) <= 1 ? new Intl.RelativeTimeFormat(lang(), { numeric: 'auto' }).format(k, 'day') + ', ' + hm : t.toLocaleDateString(lang(), { weekday: 'short', day: 'numeric', month: 'long' }) + ', ' + hm;
}
