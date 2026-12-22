// js/site/home/rooms.js — «Сейчас играют»: открытые комнаты игр сайта, куда можно войти прямо сейчас (js/features/hub-rooms.js).
// Канал слушаем, только пока открыта главная и вкладка видна; никого нет — раздела нет. Ник хозяина — из профиля сайта, не из канала.
import { html } from '../html.js';
import { onAction, tr } from '../kit.js';

export function initRooms() {
  const sec = document.getElementById('home-rooms'), list = document.getElementById('nhRooms');
  if (!sec || !list) return;
  let stop = null;
  const draw = () => {
    const R = window.D37SiteRooms, rows = R.list().filter(r => !r.mine).slice(0, 6);
    sec.hidden = !rows.length;
    list.innerHTML = String(html`${rows.map(r => {
      const g = R.gameOf(r.game), nick = R.nickOf(r);
      return html`<li><span aria-hidden="true">${g.icon || ''}</span><p>${tr(g.title)}<small>${nick ? html`<span translate="no">${nick}</span> · ` : ''}${tr('мест занято')}: ${r.n} / ${r.max}</small></p>
        <button type="button" class="n-btn" data-action="room-join" data-g="${r.game}" data-c="${r.code}">${tr('Войти')}</button></li>`;
    })}`);
  };
  const sync = () => {
    const want = (document.body.dataset.route || 'home') === 'home' && !document.hidden && window.D37SiteRooms?.avail();
    if (want && !stop) { stop = window.D37SiteRooms.watch(draw); draw(); }
    if (!want && stop) { stop(); stop = null; }
  };
  onAction('room-join', b => { window.D37SiteRooms.join(b.dataset.g, b.dataset.c); });
  setTimeout(sync, 4000);   // после первых экранов: список комнат не должен спорить с загрузкой страницы
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('d37:route', () => setTimeout(sync, 400));
}
