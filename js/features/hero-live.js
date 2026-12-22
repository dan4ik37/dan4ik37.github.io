// ═══════════════════════════════════════
//  ЭФИР В ГЕРОЕ ГЛАВНОЙ (владелец 02.12: «Сайт не показывает текущий стрим, запланированный в ютубе, и твич»)
// ═══════════════════════════════════════
// Данные — /api/live (api/_lib/routes/live.js): сервер раз в 3 мин спрашивает YouTube и decapi, CDN раздаёт всем — квота не
// зависит от числа посетителей. Что показываем (по важности):
//   1) идёт эфир на YouTube  → карточка «Сейчас в эфире», главная кнопка «Смотреть эфир» (плеер на сайте);
//   2) идёт эфир на Twitch   → то же, плеер Twitch ниже на странице;
//   3) запланирован эфир YouTube → «Скоро эфир»: дата и время по часам зрителя, обратный отсчёт, «🔔 Напомнить на YouTube»;
//   4) ничего            → карточка свежего видео.
// Ответ сервера уходит событием d37:live: маяк в шапке и в герое (js/site/shell-client.js) краснеет только по нему.
// /api/live не ответил — смотрим статус Twitch из twitch.js (window.__twLive), иначе — «Новое видео». Откат: HERO_LIVE = false.
(function(){
  const HERO_LIVE = true;
  const YT_STREAMS = 'https://www.youtube.com/channel/UCztYAfPrieiG6kI93yE-Hdg/streams';
  const TW = 'https://www.twitch.tv/dan4ik37';
  const box = document.getElementById('heroLive');
  if (!HERO_LIVE || !box) return;
  const $ = id => document.getElementById(id);
  let data = null, lastFetch = 0, tick = 0;

  async function load(){
    lastFetch = Date.now();
    try {
      const r = await fetch('/api/live');
      data = r.ok ? await r.json() : null;
    } catch (e) { data = null; }
    if (data) window.dispatchEvent(new CustomEvent('d37:live', { detail: data }));
    render();
  }

  // Что сейчас показать: { kind: 'yt' | 'tw' | 'next', ... } или null
  function pick(){
    const yt = data && data.yt, tw = data && data.tw;
    const twOn = tw ? tw.live === true : window.__twLive === true;
    if (yt && yt.live && yt.live.id) return { kind: 'yt', v: yt.live, twToo: twOn };
    if (twOn) return { kind: 'tw', title: (tw && tw.title) || '' };
    if (yt && yt.next && yt.next.id && Date.parse(yt.next.start) > Date.now() - 6 * 3600e3) return { kind: 'next', v: yt.next };
    return null;
  }

  const pad = n => String(n).padStart(2, '0');
  function dayWord(t){
    const d = new Date(t), now = new Date();
    const day0 = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day0(d) - day0(now)) / 864e5);
    if (diff === 0) return 'сегодня';
    if (diff === 1) return 'завтра';
    try { return d.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' }); }
    catch (e) { return d.getDate() + '.' + pad(d.getMonth() + 1); }
  }
  const hm = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  function left(ms){
    const m = Math.round(ms / 60000);
    if (m < 1) return 'вот-вот начнётся';
    if (m < 60) return 'через ' + m + ' мин';
    const h = Math.floor(m / 60), mm = m % 60;
    if (h < 24) return 'через ' + h + ' ч' + (mm ? ' ' + mm + ' мин' : '');
    const dd = Math.floor(h / 24);
    return 'через ' + dd + ' ' + (dd % 10 === 1 && dd % 100 !== 11 ? 'день' : (dd % 10 >= 2 && dd % 10 <= 4 && (dd % 100 < 10 || dd % 100 >= 20)) ? 'дня' : 'дней');
  }
  const fmtN = n => (typeof fmtCount === 'function') ? fmtCount(n) : String(n);

  function setImg(src){
    const img = $('heroLiveImg');
    if (!img) return;
    if (img.dataset.src === src) return;
    img.dataset.src = src;
    img.hidden = true;
    img.onload = () => { img.hidden = false; };
    img.onerror = () => { img.hidden = true; };
    img.src = src;
  }
  function setLink(a, href, ext){
    if (!a) return;
    a.href = href;
    if (ext) { a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); a.removeAttribute('rel'); }
  }
  function track(name){ try { if (window.va) window.va('event', { name }); } catch (e) {} }

  // Действие «смотреть»: YouTube — окно плеера на сайте (просмотр остаётся здесь), Twitch — плеер ниже на странице
  function watch(e){
    const s = pick();
    if (s && s.kind === 'next' && e.currentTarget && e.currentTarget.id === 'heroLiveBtn') {
      // Телефон: кнопка в начале героя ведёт к карточке эфира ниже
      e.preventDefault(); track('hero_next_btn');
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!s || s.kind === 'next') { track('hero_live_remind'); return; }
    track(s.kind === 'yt' ? 'hero_live_yt' : 'hero_live_tw');
    if (s.kind === 'yt' && typeof openVid === 'function') { e.preventDefault(); openVid(s.v.id, s.v.title); return; }
    if (s.kind === 'tw' && document.getElementById('autoStreamWrap')) {
      e.preventDefault();
      if (typeof setTwitchOpen === 'function') setTwitchOpen(true);
      document.getElementById('autoStreamWrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
  ['heroLiveCard', 'heroLiveGo', 'heroLiveBtn'].forEach(id => { const el = $(id); if (el) el.addEventListener('click', watch); });

  function render(){
    const s = pick();
    const video = $('heroVideo'), btn = $('heroLiveBtn');
    document.body.classList.toggle('hero-live-on', !!s && s.kind !== 'next');
    document.body.classList.toggle('hero-next-on', !!s && s.kind === 'next');
    box.hidden = !s;
    if (video) video.hidden = !!s;
    box.classList.toggle('is-next', !!s && s.kind === 'next');
    box.classList.toggle('is-tw', !!s && s.kind === 'tw');
    const on = !!s && s.kind !== 'next', st = $('nhStatusText'), stA = $('nhStatus');
    if (btn) { btn.hidden = !s; btn.classList.toggle('is-main', on); }
    document.querySelectorAll('.nh-go').forEach(b => b.classList.toggle('is-main', !on));   // красная кнопка одна: в эфире — «Смотреть эфир»
    if (st && !s) st.textContent = 'Маяк загорится красным, когда начнётся эфир';
    if (stA) stA.href = YT_STREAMS;
    clearInterval(tick);
    if (!s) return;

    const label = $('heroLiveLabel'), title = $('heroLiveTitle'), when = $('heroLiveWhen'), badge = $('heroLiveBadge');
    const go = $('heroLiveGo'), alt = $('heroLiveAlt'), card = $('heroLiveCard');
    if (s.kind === 'yt') {
      const url = 'https://www.youtube.com/watch?v=' + encodeURIComponent(s.v.id);
      label.textContent = 'Сейчас в эфире · YouTube';
      badge.textContent = 'В эфире';
      title.textContent = s.v.title || 'dan4ik37 в эфире';
      if (st) st.textContent = 'Маяк горит: я в эфире на YouTube';
      if (stA) stA.href = url;
      const t0 = Date.parse(s.v.started);
      const parts = [];
      if (t0) { const m = Math.max(0, Math.round((Date.now() - t0) / 60000)); parts.push(m < 1 ? 'только начался' : 'идёт ' + (m < 60 ? m + ' мин' : Math.floor(m / 60) + ' ч ' + pad(m % 60) + ' мин')); }
      if (s.v.viewers) parts.push(fmtN(s.v.viewers) + ' смотрят');
      when.textContent = parts.join(' · ');
      setImg('https://i.ytimg.com/vi/' + encodeURIComponent(s.v.id) + '/hqdefault_live.jpg');
      setLink(card, url, true); setLink(go, url, true);
      go.textContent = 'Смотреть эфир';
      card.setAttribute('aria-label', 'Смотреть эфир: ' + (s.v.title || ''));
      alt.hidden = !s.twToo;
      if (s.twToo) { setLink(alt, TW, true); alt.textContent = 'Twitch тоже в эфире'; }
      if (btn) { setLink(btn, url, true); $('heroLiveBtnText').textContent = 'Смотреть эфир'; }
    } else if (s.kind === 'tw') {
      label.textContent = 'Сейчас в эфире · Twitch';
      badge.textContent = 'В эфире';
      if (st) st.textContent = 'Маяк горит: я в эфире на Twitch';
      if (stA) stA.href = TW;
      title.textContent = s.title || 'dan4ik37 стримит на Twitch';
      when.textContent = 'Смотри прямо на сайте или на Twitch';
      // Превью эфира Twitch — публичная картинка, обновляется раз в 5 минут
      setImg('https://static-cdn.jtvnw.net/previews-ttv/live_user_dan4ik37-640x360.jpg?t=' + Math.floor(Date.now() / 300e3));
      setLink(card, TW, true); setLink(go, TW, true);
      go.textContent = 'Смотреть здесь';
      card.setAttribute('aria-label', 'Смотреть эфир на Twitch');
      alt.hidden = false; setLink(alt, TW, true); alt.textContent = 'Открыть Twitch';
      if (btn) { setLink(btn, TW, true); $('heroLiveBtnText').textContent = 'Смотреть эфир'; }
    } else {
      const url = 'https://www.youtube.com/watch?v=' + encodeURIComponent(s.v.id);
      const t = Date.parse(s.v.start);
      label.textContent = 'Скоро эфир · YouTube';
      title.textContent = s.v.title || 'Запланированный эфир';
      const upd = () => {
        badge.textContent = left(t - Date.now());
        when.textContent = dayWord(t) + ' в ' + hm(t) + ' (по твоему времени)';
        if (st) st.textContent = 'Следующий эфир ' + dayWord(t) + ' в ' + hm(t);
        if (btn) $('heroLiveBtnText').textContent = 'Эфир ' + dayWord(t) + ' в ' + hm(t);
      };
      upd();
      tick = setInterval(upd, 30000);
      setImg('https://i.ytimg.com/vi/' + encodeURIComponent(s.v.id) + '/hqdefault.jpg');
      setLink(card, url, true); setLink(go, url, true);
      go.textContent = 'Напомнить на YouTube';
      card.setAttribute('aria-label', 'Запланированный эфир на YouTube: ' + (s.v.title || ''));
      alt.hidden = false; setLink(alt, YT_STREAMS, true); alt.textContent = 'Все стримы';
      if (btn) setLink(btn, '#heroLive', false);
    }
  }

  const onHome = () => !document.body.dataset.route || document.body.dataset.route === 'home';
  function maybe(){ if (onHome() && !document.hidden && Date.now() - lastFetch > 150e3) load(); }
  load();
  setInterval(maybe, 60e3);
  document.addEventListener('visibilitychange', maybe);
  window.addEventListener('d37:route', () => setTimeout(maybe, 300));
  // twitch.js узнал статус раньше / без /api/live — перерисовать
  window.__heroLiveRender = render;
})();
