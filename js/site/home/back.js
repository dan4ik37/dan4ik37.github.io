// js/site/home/back.js — «С возвращением»: до трёх недавних игр и одна строка о том, что вышло с прошлого захода.
// Недавние игры — тот же список, что в «Больших режимах» (js/features/hub2.js, localStorage d37_hub_recent); время прошлого захода —
// d37_home_last. Первый раз на сайте или вернуться не к чему — раздела нет.
import { html, url } from '../html.js';
import { icon } from '../icons.js';
import { store, tr } from '../kit.js';
import { me } from '../me.js';
import { latestUpdates } from '../updates.js';

const LAST = 'd37_home_last', KEEP = 'd37_home_prev';
// начало этого визита: вкладку перезагрузили — «прошлый заход» остаётся прежним
function prevVisit() {
  try {
    const s = sessionStorage.getItem(KEEP); if (s != null) return +s || 0;
    const p = +store.get(LAST, 0) || 0; sessionStorage.setItem(KEEP, String(p)); store.set(LAST, Date.now()); return p;
  } catch (e) { return +store.get(LAST, 0) || 0; }
}

export function initBack() {
  const sec = document.getElementById('home-back'), box = document.getElementById('nhBack');
  if (!sec || !box) return;
  const prev = prevVisit(), H = window.D37Hub2, lang = (document.documentElement.lang || 'ru').slice(0, 2);
  const games = (H?.recent?.() || []).map(id => { try { return H.item(id); } catch (e) { return null; } }).filter(g => g && g.play).slice(0, 3);
  const fresh = prev ? latestUpdates(8, lang).filter(u => Date.parse(u.date) > prev) : [];
  if (!games.length && !fresh.length) return;
  const nick = me()?.nick || '';
  box.innerHTML = String(html`<p><b>${tr('С возвращением')}${nick ? html`, <span translate="no">${nick}</span>` : ''}!</b>${
    fresh.length ? html`${tr('Пока тебя не было, вышло')}: <a class="n-link" href="${url(fresh[0].href)}" data-server>${fresh[0].title}</a>` : tr('Продолжим с того места, где остановились?')}</p>
    ${games.length ? html`<div class="n-chips">${games.map(g => html`<a class="n-chip" href="${url(g.play)}">${icon('play')}<span>${tr(g.title)}</span></a>`)}</div>` : ''}`);
  sec.hidden = false;
}
