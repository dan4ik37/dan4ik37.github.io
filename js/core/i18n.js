// js/core/i18n.js — the site app (index.html) in other languages, part of the ONE language system (docs/I18N.md, R-LATE-1215-04).
// Strings live in api/_lib/i18n/<code>/spa.js (Russian text of the interface → translation); node scripts/make-i18n.mjs turns
// them into js/i18n/<code>.js, which this file loads only for that language (Russian pages load nothing extra).
// Language: the switch (localStorage d37_lang) → the URL prefix /<code>/ → the browser (not for robots; a browser in a site language
// → that language: uk, kk since 18.12; other CIS languages → Russian; anything else → English).
// How it works: every text node and the attributes placeholder / title / aria-label / alt of the interface are looked up in the
// dictionary by their exact Russian text (spaces trimmed) or by a pattern with {n} (a number) / {x} (any text). A string missing
// in the dictionary stays Russian — the page never breaks. New elements (chat, profile, forum…) are translated as they appear
// (MutationObserver). User content is never translated: subtrees matching SKIP (messages, nicks, posts, video titles, forms
// people type into) and anything marked translate="no" / data-no-i18n are left alone. Text is set only via textContent / nodeValue
// and setAttribute — never as HTML.
(function () {
  var W = window, D = document;
  var LANGS = ['ru', 'en', 'uk', 'kk', 'be', 'uz', 'ky', 'tg', 'az', 'hy', 'ka'];   // languages that have js/i18n/<code>.js (ru = the source, nothing to load)
  var DEF = 'ru';
  var BOT = /bot|crawl|spider|slurp|lighthouse|preview|headless/i;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function pathLang(p) { var m = /^\/([a-z]{2})(?=\/|$)/.exec(p || ''); return m && m[1] !== DEF && LANGS.indexOf(m[1]) >= 0 ? m[1] : null; }
  function browserLang() {
    if (BOT.test(navigator.userAgent || '')) return null;
    var b = String((navigator.languages && navigator.languages[0]) || navigator.language || '').slice(0, 2).toLowerCase();
    if (!b) return null;
    if (LANGS.indexOf(b) >= 0) return b === DEF ? null : b;
    return /^(be|ky|uz|tg|hy|az|ka)$/.test(b) ? null : 'en';
  }
  var saved = get('d37_lang'); if (LANGS.indexOf(saved) < 0) saved = null;
  // the app (index.html sets D37_SPA) picks the language; a server page (/en/games…) already is in its language (<html lang>)
  var SPA = !!W.D37_SPA, hl = String(D.documentElement.lang || DEF).slice(0, 2);
  var code = SPA ? saved || pathLang(location.pathname) || browserLang() || DEF : (LANGS.indexOf(hl) >= 0 ? hl : DEF);

  // address: /en/…, /uk/…, /kk/… for other languages, no prefix for Russian (the router keeps it on every move: js/ui/router.js)
  function strip(p) { return p.replace(/^\/[a-z]{2}(?=\/|$)/, function (m) { return pathLang(m) ? '' : m; }) || '/'; }
  function withLang(p, c) { p = strip(p); return c === DEF ? p : '/' + c + (p === '/' ? '' : p); }   // home: /<code>, no slash (no 308)
  if (SPA) try {
    var want = withLang(location.pathname, code);
    if (want !== location.pathname) history.replaceState(history.state, '', want + location.search + location.hash);
  } catch (e) {}

  var dict = null, exact = null, pats = [], skipSel = '';
  var I = W.D37I18n = {
    code: code, langs: LANGS, strip: strip, withLang: withLang,
    // string through the dictionary (exact → pattern → the Russian text itself)
    tr: function (s) {
      if (!exact || s == null) return s;
      var t = String(s), k = t.replace(/\s+/g, ' ').trim();   // the key: spaces collapsed (markup line breaks), ends trimmed
      if (!k || !/[Ѐ-ӿ]/.test(k)) return t;
      var v = exact[k];
      if (v == null) for (var i = 0; i < pats.length && v == null; i++) { var m = pats[i][0].exec(k); if (m) v = fillPat(pats[i][1], m); }
      // a leading icon / bullet («🪐 Планета…», «· через…») is not part of the key: translate the rest, keep the prefix
      if (v == null) { var pm = /^([^A-Za-z0-9Ѐ-ӿ«"(]+)([\s\S]*[Ѐ-ӿ][\s\S]*)$/.exec(k); if (pm) { var r2 = I.tr(pm[2]); if (r2 !== pm[2]) v = pm[1] + r2.trim(); } }
      if (v == null) return t;
      var lead = /^\s*/.exec(t)[0], tail = /\s*$/.exec(t)[0];   // keep the spaces around the text (they separate it from links, icons)
      return (lead ? ' ' : '') + v + (tail && tail.length < t.length ? ' ' : '');
    },
    set: function (c) {   // the switch: remember and reload on the matching address
      try { localStorage.setItem('d37_lang', c); } catch (e) {}
      location.href = withLang(location.pathname, c) + location.search + location.hash;
    },
    apply: function (root) { if (exact) walk(root || D.body); },
  };
  if (code === DEF) return;
  // Armenian / Georgian letters: the site fonts have none — Noto faces under the same family names (css/i18n-fonts.css; the font
  // files, ~27 / ~42 KB, are fetched only when such letters are on the page: unicode-range). Only on /hy/ and /ka/.
  if (/^(hy|ka)$/.test(code)) try { var fl = D.createElement('link'); fl.rel = 'stylesheet'; fl.href = '/css/i18n-fonts.css'; (D.head || D.documentElement).appendChild(fl); } catch (e) {}
  D.documentElement.lang = code;
  D.documentElement.setAttribute('translate', 'no');   // no browser auto-translate on top of ours
  // Google Translate cookie from the old menu would translate a second time — drop it for our own languages
  try { if (/googtrans=/.test(D.cookie)) { D.cookie = 'googtrans=;expires=Thu,01 Jan 1970 00:00:00 UTC;path=/'; D.cookie = 'googtrans=;expires=Thu,01 Jan 1970 00:00:00 UTC;path=/;domain=.' + location.hostname.replace(/^www\./, ''); } } catch (e) {}

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function fillPat(out, m) { var i = 1; return out.replace(/\{(n|x)\}/g, function (_, t) { var g = m[i++] || ''; return t === 'x' ? String(I.tr(g)).trim() : g; }); }   // {x} is translated too
  function init(d) {
    dict = d || {}; exact = dict.texts || {};
    // «🏆 Рекорды» → слово без эмодзи в начале переводится так же: значок на сайте теперь рисуется отдельно (js/core/ic.js)
    var bare = function (s) { return s.replace(/^[^\p{L}\p{N}{«"„“(]+/u, '').replace(/[^\x00-ӿ԰-֏Ⴀ-ჿ‐-⁞№₽]+$/, '').trim(); };
    Object.keys(exact).forEach(function (k) { var b = bare(k); if (b !== k && /[Ѐ-ӿ]/.test(b) && exact[b] == null) exact[b] = bare(String(exact[k])); });
    pats = (dict.patterns || []).reduce(function (l, p) { l.push(p); var b = bare(p[0]); if (b !== p[0] && /[Ѐ-ӿ]/.test(b)) l.push([b, bare(p[1])]); return l; }, []).map(function (p) {
      var re = '^' + esc(p[0]).replace(/\\\{n\\\}/g, '([\\d\\s.,+−-]+)').replace(/\\\{x\\\}/g, '(.+?)') + '$';
      return [new RegExp(re), p[1]];
    });
    skipSel = ['script', 'style', 'textarea', 'code', 'pre', '[contenteditable]', ':not(html)[translate="no"]', '[data-no-i18n]'].concat(dict.skip || []).join(',');
    start();
  }
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'data-tip'];
  function skip(el) { try { return !!(el && el.closest && el.closest(skipSel)); } catch (e) { return false; } }
  // Turkic casing (critic 19.12): under <html lang="az"> CSS uppercase turns the Latin «i» of a brand into «İ» (DAN4İK37, TWİTCH).
  // Brand names in a text node are wrapped in <span lang="en" translate="no">, so they stay DAN4IK37 / TWITCH; Azerbaijani words keep İ.
  var TURKIC = code === 'az', BRAND = /(dan4ik37|denchik37|twitch|discord|tiktok|minecraft|wordle)/i;
  function brand(n) {
    var v = n.nodeValue, p = n.parentNode; if (!p || !BRAND.test(v) || (p.closest && p.closest('[lang="en"]'))) return;
    var parts = v.split(new RegExp(BRAND.source, 'ig')), f = D.createDocumentFragment();
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      if (i % 2) { var s = D.createElement('span'); s.lang = 'en'; s.translate = false; s.setAttribute('translate', 'no'); s.textContent = parts[i]; f.appendChild(s); }
      else f.appendChild(D.createTextNode(parts[i]));
    }
    p.replaceChild(f, n);
  }
  function doText(n) {
    var v = n.nodeValue; if (!v) return;
    if (/[Ѐ-ӿ]/.test(v)) { var t = I.tr(v); if (t !== v) n.nodeValue = t; }
    // later, never during the walk: replacing the node the TreeWalker stands on ends the walk (scan 19.12: az pages stayed Russian)
    if (TURKIC && BRAND.test(n.nodeValue)) (W.queueMicrotask || setTimeout)(function () { if (n.isConnected) brand(n); });
  }
  function doEl(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = el.getAttribute(ATTRS[i]); if (!a || !/[Ѐ-ӿ]/.test(a)) continue;
      var t = I.tr(a); if (t !== a) el.setAttribute(ATTRS[i], t);
    }
    if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && /[Ѐ-ӿ]/.test(el.value)) { var t2 = I.tr(el.value); if (t2 !== el.value) el.value = t2; }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!skip(root.parentElement)) doText(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    doEl(root);
    var tw = D.createTreeWalker(root, 5, { acceptNode: function (n) { return n.nodeType === 1 && n.matches(skipSel) ? 2 : 1; } });
    for (var n = tw.nextNode(); n; n = tw.nextNode()) n.nodeType === 3 ? doText(n) : doEl(n);
  }
  var queue = [], pend = false, metaPend = false;
  function flush() {
    pend = false; var q = queue; queue = [];
    for (var i = 0; i < q.length; i++) { var n = q[i]; if (n.isConnected) walk(n); }
  }
  // page description for search / sharing (critic 19.12): the router may set it before the dictionary arrives — translate it here too,
  // and again whenever <title> changes (the router sets the title and the meta tags together)
  function metas() {
    var m = D.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[name="twitter:title"],meta[name="twitter:description"]');
    for (var i = 0; i < m.length; i++) { var c = m[i].getAttribute('content'); if (c && /[Ѐ-ӿ]/.test(c)) { var t = I.tr(c); if (t !== c) m[i].setAttribute('content', t); } }
  }
  function notes() {   // shown only on other languages (e.g. «legal pages are in Russian» under the footer links): data-i18n-note
    var n = D.querySelectorAll('[data-i18n-note]'); for (var k = 0; k < n.length; k++) n[k].hidden = false;
  }
  // The dictionary may arrive while the page is still being parsed: translate what exists, then every node the parser or the
  // scripts add (the observer watches <html>, so it sees the parser too), and only then show the text layer again.
  function start() {
    walk(D.body);
    if (D.title) D.title = I.tr(D.title);
    metas();
    notes(); if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', notes);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (r.type === 'childList') { for (var j = 0; j < r.addedNodes.length; j++) queue.push(r.addedNodes[j]); if (r.target.nodeName === 'TITLE') metaPend = true; }
        else if (r.type === 'characterData') queue.push(r.target);
        else if (r.type === 'attributes') queue.push(r.target);
      }
      if (metaPend) { metaPend = false; (W.queueMicrotask || setTimeout)(metas); }
      if (queue.length && !pend) { pend = true; (W.queueMicrotask || setTimeout)(flush); }
    }).observe(D.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    show();
  }
  // Device budget (DEVICES.md): the dictionary (~200 KB, ~45 KB brotli) never blocks parsing or the first paint. It loads async;
  // until it is applied only the TEXT layer is transparent (layout, colours, pictures paint at once), so no Russian flashes.
  // Never longer than WAIT_MS: then the text shows as it is (Russian) and is translated the moment the dictionary arrives.
  var WAIT_MS = 2500, timer = 0;
  function show() { clearTimeout(timer); D.documentElement.classList.remove('d37-i18n-wait'); }
  W.__d37I18nInit = function (d) { if (!exact) init(d); };
  if (W.D37_I18N && W.D37_I18N[code]) init(W.D37_I18N[code]);
  else {
    D.documentElement.classList.add('d37-i18n-wait');
    var st = D.createElement('style');
    st.textContent = 'html.d37-i18n-wait body *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important}html.d37-i18n-wait ::placeholder{color:transparent!important}';
    (D.head || D.documentElement).appendChild(st);
    timer = setTimeout(show, WAIT_MS);
    // a failed fetch (flaky phone network, a busy server) is retried twice before the page gives up and stays Russian; the text
    // layer is shown after WAIT_MS anyway, and the dictionary still applies whenever it arrives (critic 18.12)
    var tries = 0;
    (function load() {
      var sc = D.createElement('script');
      sc.src = '/js/i18n/' + code + '.js?v=' + (W.D37_I18N_VER || '1') + (tries ? '&r=' + tries : ''); sc.async = true;
      sc.onerror = function () { if (sc.parentNode) sc.parentNode.removeChild(sc); if (exact) return; if (++tries <= 2) setTimeout(load, 700 * tries); else show(); };
      (D.head || D.documentElement).appendChild(sc);
    })();
  }
})();
