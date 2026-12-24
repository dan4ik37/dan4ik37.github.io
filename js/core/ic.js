// js/core/ic.js — линейные значки сайта (js/site/icons.js) для обычных скриптов и старой разметки: вместо эмодзи в заголовках и кнопках.
//   D37Ic('trophy', 'класс')            → <span class="ic" data-ic="trophy">; в разметке — <span class="ic" data-ic="trophy"></span>
//   D37Ic.label(el, '🏆 Рекорды')        → в el: значок «кубок» и слово. Незнакомый эмодзи (содержимое игрока) остаётся как был.
// Рисунки берутся из модуля icons.js (он и так загружен): второй копии нет. Пока модуль не пришёл, место уже занято — ничего не прыгает.
// Перевод: словарь знает и «🏆 Рекорды», и «Рекорды» (js/core/i18n.js init).
(() => {
  'use strict';
  const D = document;
  // ключ — эмодзи без «цветного» хвоста U+FE0F; live / idle — точка «кто-то есть / никого» (css/site/parts.css)
  const GLYPH = { '▶': 'play', '🎮': 'gamepad', '🕹': 'gamepad', '🧱': 'blocks', '💻': 'code', '👥': 'users', '🤖': 'robot', '🖥': 'server', '🏆': 'trophy', '🎖': 'medal', '🏅': 'medal', '🔗': 'link', '✅': 'check', '✓': 'check', '⚠': 'alert', '📖': 'book', '👤': 'user',
    '🔔': 'bell', '🎬': 'video', '💾': 'save', '✨': 'spark', '🎓': 'help', '📸': 'camera', '＋': 'plus', '⚔': 'swords', '👕': 'shirt', '📍': 'pin', '⚡': 'bolt', '🔒': 'lock', '🌍': 'globe', '🎲': 'dice', 
    '🔥': 'flame', '🆕': 'spark', '⭐': 'star', '✍': 'pencil', '✏': 'pencil', '📝': 'pencil', '🔖': 'bookmark', '🛡': 'shield', '🗑': 'trash', '⚑': 'flag', '🎁': 'gift', '🎭': 'shirt', '🔍': 'search', '⚙': 'gear', '📅': 'calendar', '💬': 'chat', '💎': 'gem', '👑': 'crown', '📣': 'megaphone', '📊': 'poll', '💡': 'bulb', '🟢': 'live', '⚪': 'idle',
    '🏠': 'home', '📋': 'list', '🎡': 'wheel', '🔴': 'beacon', '✈': 'telegram', '🛠': 'tools', '📜': 'history', '🧩': 'puzzle', '🖱': 'cursor', '🖼': 'image', '👁': 'eye', '👀': 'eye', '📱': 'phone', '📲': 'phone', '🔊': 'sound', '🎵': 'sound', '💝': 'heart', '💛': 'heart', '🗳': 'poll', '🤝': 'users', '➕': 'plus', '🔐': 'lock', '🔑': 'lock', '📤': 'share', '🕐': 'clock', '📰': 'news', '⌨': 'keyboard', '✒': 'text', '🎯': 'flag' };
  let icon = null;
  const fill = s => { if (!s.firstChild && !/^(?:live|idle)$/.test(s.dataset.ic)) s.insertAdjacentHTML('afterbegin', icon(s.dataset.ic)); };
  const all = root => { if (icon) (root || D).querySelectorAll('[data-ic]:empty').forEach(fill); };
  const wait = new Set();
  const Ic = window.D37Ic = (name, cls) => {
    const s = D.createElement('span'); s.className = 'ic' + (cls ? ' ' + cls : ''); s.dataset.ic = name; s.setAttribute('aria-hidden', 'true');
    if (icon) fill(s); else wait.add(s);
    return s;
  };
  Ic.label = (el, text) => {
    const m = /^(\S+?)\uFE0F?\s+([\s\S]+)$/.exec(String(text == null ? '' : text)), name = m && Object.hasOwn(GLYPH, m[1]) ? GLYPH[m[1]] : '';
    if (!name) { el.textContent = text; return el; }
    const t = D.createElement('span'); t.className = 'ic-t'; t.textContent = m[2];
    el.replaceChildren(Ic(name), t);
    return el;
  };
  // пока список грузится — серые карточки на его месте, а не строка «Загружаем»
  Ic.wait = (el, n) => {
    el.replaceChildren(...Array.from({ length: n }, () => { const c = D.createElement('div'); c.className = 'n-wait'; c.setAttribute('aria-hidden', 'true'); c.append(...['', ' is-line', ' is-line'].map(k => { const s = D.createElement('span'); s.className = 'n-skel' + k; return s; })); return c; }));
  };
  // пустое место говорит, что здесь будет и что сделать: Ic.empty(el, 'users', 'Заголовок', 'Пояснение', ['Кнопка', действие])
  Ic.empty = (el, name, title, text, act) => {
    const box = D.createElement('div'), pic = D.createElement('div'), t = D.createElement('h3'), p = D.createElement('p');
    box.className = 'n-empty'; pic.className = 'n-empty-p'; pic.append(Ic(name)); t.className = 'n-h3'; t.textContent = title; p.className = 'n-small'; p.textContent = text;
    box.append(pic, t, p);
    if (act) { const b = D.createElement('button'); b.type = 'button'; b.className = 'n-btn is-main'; b.textContent = act[0]; b.addEventListener('click', act[1]); box.append(b); }
    el.replaceChildren(box);
    return box;
  };
  // заголовки и кнопки из готовой разметки index.html: «🏆 Рекорды» → значок и слово. Один раз при загрузке, до ников и сообщений;
  // чат, игры и телефон — не трогаем
  const OUT = '#chat,#gamesStage,#shorts-page,#phone-page,.ph,.s3,.hub-play,[data-user-text]';
  Ic.dress = root => root.querySelectorAll('h2,h3,h4,button,summary,label,b,a').forEach(e => {
    const t = e.firstChild; if (!t || t.nodeType !== 3 || e.closest(OUT)) return;
    const m = /^\s*(\S+?)\uFE0F?\s+(?=\S|$)/.exec(t.data); if (!m || !Object.hasOwn(GLYPH, m[1])) return;
    t.data = t.data.slice(m[0].length); e.insertBefore(Ic(GLYPH[m[1]], 'is-lead'), t);
  });
  Ic.fill = all;   // разметка из строк (карточки игр): заполнить пустые [data-ic]
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => Ic.dress(D.body)); else Ic.dress(D.body);
  import('/js/site/icons.js').then(m => {
    icon = n => String(m.icon(n));
    wait.forEach(fill); wait.clear();
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => all()); else all();
  }).catch(() => {});
})();
