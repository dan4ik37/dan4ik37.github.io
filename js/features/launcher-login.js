// ═══════════════════════════════════════
//  ВХОД В ЛАУНЧЕР (D37LauncherLogin): /hub/launcher?lc=<отпечаток секрета лаунчера>&lp=<порт | app>
// ═══════════════════════════════════════
// Владелец 01.01.2027: «Лаунчер где вход как на сайте?». Лаунчер открывает эту страницу; человек вошёл (или входит обычным окном) и САМ
// жмёт «Войти в лаунчер»: без нажатия ничего не уходит. Пропуск — одноразовый, на 3 минуты, и годится только лаунчеру, который просил
// (api/_lib/routes/applogin.js). Уходит он только на это же устройство: 127.0.0.1 или d37launcher:// — другой адрес подставить нельзя.
(() => {
  'use strict';
  const root = window, doc = document, KEY = 'd37_launcher_ask', TTL = 10 * 60e3;
  if (root.D37LauncherLogin) return;
  const WHY = { off: 'Вход в лаунчер сейчас выключен', auth: 'Войди на сайт ещё раз', expired: 'Время вышло. Нажми «Войти» в лаунчере ещё раз' };
  const ask = s => {   // из адреса; после входа через Google страница открывается заново — тогда из этой вкладки
    const q = new URLSearchParams(s), c = q.get('lc') || '', p = q.get('lp') || '';
    return /^[A-Za-z0-9_-]{43}$/.test(c) && (p === 'app' || (/^\d{4,5}$/.test(p) && +p >= 1024 && +p <= 65535)) ? { c, p } : null;
  };
  const home = (p, k) => p === 'app' ? 'd37launcher://login?k=' + encodeURIComponent(k) : `http://127.0.0.1:${+p}/?k=${encodeURIComponent(k)}`;
  root.D37LauncherLogin = { ask, home };
  let w = null;
  try {
    w = /^\/(?:[a-z]{2}\/)?hub\/launcher\/?$/.test(location.pathname) ? ask(location.search) : null;
    if (w) sessionStorage.setItem(KEY, JSON.stringify({ ...w, t: Date.now() }));
    else { const o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (o && Date.now() - o.t < TTL) w = ask(`?lc=${o.c}&lp=${o.p}`); }
  } catch (e) {}
  if (!w) return;
  const user = () => { try { return typeof currentUser !== 'undefined' && currentUser || null; } catch (e) { return null; } };
  const nick = () => { try { return typeof currentProfile !== 'undefined' && currentProfile?.nick || ''; } catch (e) { return ''; } };
  const el = (t, css, text) => { const n = doc.createElement(t); n.style.cssText = css; if (text) n.textContent = text; return n; };
  const wrap = el('div', 'position:fixed;inset:0;z-index:9000;display:grid;place-items:center;padding:16px;background:rgba(6,8,13,.82)');
  const card = el('div', 'width:min(420px,100%);box-sizing:border-box;padding:28px;border-radius:20px;background:#151821;color:#f1f3f8;font:16px/1.45 system-ui,sans-serif;text-align:center');
  card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', 'Вход в лаунчер D37');
  const head = el('div', 'font-size:23px;font-weight:700;margin-bottom:8px', 'Вход в лаунчер D37');
  const text = el('div', 'color:#a9b0c0;margin-bottom:20px');
  const B = 'display:block;width:100%;min-height:50px;border:0;border-radius:14px;font:600 17px system-ui,sans-serif;cursor:pointer;';
  const yes = el('button', B + 'background:#7ddb57;color:#0c1408'), no = el('button', B + 'margin-top:10px;background:#242936;color:#f1f3f8', 'Не входить');
  yes.type = no.type = 'button'; card.append(head, text, yes, no); wrap.append(card);
  let busy = false, done = false;
  const end = () => { try { sessionStorage.removeItem(KEY); } catch (e) {} wrap.remove(); clearInterval(clock); };
  const draw = () => {
    if (busy || done) return;
    const u = user(), on = doc.querySelector('#globalAuthModal.open');
    wrap.style.display = on && !u ? 'none' : 'grid';   // открыто окно входа — не заслонять его
    text.textContent = u ? 'Нажимай, только если сам только что нажал «Войти» в лаунчере на этом устройстве.' : 'Сначала войди на сайт своим аккаунтом. Пароль лаунчер не увидит.';
    yes.textContent = u ? (nick() ? `Войти как ${nick()}` : 'Войти в лаунчер') : 'Войти на сайт';
  };
  yes.onclick = async () => {
    if (!user()) { if (typeof openGlobalAuth === 'function') openGlobalAuth('login'); wrap.style.display = 'none'; return; }
    busy = true; yes.disabled = true; yes.textContent = 'Секунду…';
    let r = null;
    try {
      const t = (await sbClient.auth.getSession()).data?.session?.access_token;
      r = await (await fetch('/api/pages?page=applogin&a=give', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ c: w.c }) })).json();
    } catch (e) {}
    busy = false; yes.disabled = false;
    if (!r?.ok) { draw(); text.textContent = WHY[r?.reason] || 'Не получилось. Проверь интернет и попробуй ещё раз.'; return; }
    done = true; text.textContent = 'Готово. Вернись в лаунчер.'; yes.hidden = true; no.textContent = 'Закрыть';
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    location.href = home(w.p, r.k);
  };
  no.onclick = end;
  const clock = setInterval(draw, 500);
  const go = () => { doc.body.append(wrap); draw(); yes.focus(); };
  doc.body ? go() : doc.addEventListener('DOMContentLoaded', go);
})();
