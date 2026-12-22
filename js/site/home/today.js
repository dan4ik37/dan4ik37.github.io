// js/site/home/today.js — «Задания на сегодня»: четыре коротких игры со счётом «сделано» и видео дня рядом.
// Данные даёт js/features/games.js (window.d37TodayTasks): что уже сыграно, помнит этот браузер, меняется в полночь по Москве.
import { html, url } from '../html.js';
import { icon } from '../icons.js';
import { tr, plural } from '../kit.js';

export function initToday() {
  const list = document.getElementById('nhDay'), bar = document.getElementById('nhDayBar'), text = document.getElementById('nhDayText');
  if (!list || typeof window.d37TodayTasks !== 'function') return;
  let was = '';
  const draw = () => {
    const tasks = window.d37TodayTasks(), need = tasks.filter(t => !t.extra), done = need.filter(t => t.done).length;
    const out = String(html`${tasks.map(t => html`<li${t.done ? html` class="is-done"` : ''}><a class="today-card" href="${url(t.href)}"${t.vid ? html` data-vid="${t.vid}"` : ''}>${icon(t.done ? 'check' : t.icon)}<b>${t.title}</b><small${t.user ? html` translate="no"` : ''}>${t.text}</small></a></li>`)}`);
    if (out === was) return;
    was = out; list.innerHTML = out;
    bar.firstElementChild.style.width = Math.round(100 * done / need.length) + '%';
    bar.setAttribute('aria-label', tr('Сделано') + ': ' + done + ' / ' + need.length);
    const left = need.length - done;
    text.textContent = !done ? tr('Слово, филворд, судоку и тест: минут на десять. Меняются в полночь по Москве.')
      : !left ? tr('Всё сделано. Новые задания в полночь по Москве.')
      : tr(plural(left, ['Осталось одно', 'Осталось два', 'Осталось три']));
  };
  // видео дня — в окне на месте, как остальные ролики
  list.addEventListener('click', e => {
    const a = e.target.closest('a[data-vid]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || typeof window.openVid !== 'function') return;
    e.preventDefault(); window.openVid(a.dataset.vid, a.querySelector('small').textContent, '', '');
  });
  window.addEventListener('d37:today', draw);
  window.addEventListener('focus', draw);
  draw();
}
