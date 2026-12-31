// mode-music.js — музыка режима по настроениям, одна на все режимы (31.12.2026). Несколько вещей на настроение, плавная смена, одна и та же
// вещь подряд не звучит; под салют или взрыв музыка отступает. Список вещей — файл .json рядом с записями: его читаем заново каждые пять минут,
// поэтому новая музыка появляется без новой сборки игры и без перезагрузки страницы.
//   const m = D37ModeMusic.make({ list: '/d37-config/newyear/music.json', off: () => выключена, mine: () => только что сам начал });
//   m.set(настроение, { at, t, from, round }) — слово движка; m.quiet() — рядом грохнуло; m.check() — выключатель нажат; m.close()
// Список: { bpm, fade, loud, moods: { имя: { kind, pieces: [{ file, title, len, bpm, first, loud }] } } }
//   kind  own — у каждого свой черёд (первая вещь — наугад), вещь продолжается с места, где её прервали;  beat — под танец: у всех в комнате одно место, такт к такту;
//         once — вещи подряд один раз, пока они идут, остальное ждёт
//   now — это настроение всегда своё (хоккей, гонка): вещь сменится сразу. Чужое настроение (жители двора начали танец) ждёт, пока вещь доиграет
//   len — сколько секунд вещи играть (потом 2–3 секунды она затихает); bpm, first — темп записи и секунда первой доли: по ним вещь
//   подгоняется под танец; без bpm играет, как записана. loud — громче или тише соседей (1 — как есть)
(() => {
  'use strict';
  const root = window, doc = document;
  if (root.D37ModeMusic) return;
  const TICK = 250, FRESH = 5 * 60000, BAR = 12;   // двенадцать долей: целые такты и на три, и на четыре
  const VOL = 'd37_music_vol', volume = () => { try { const v = localStorage.getItem(VOL); return v == null ? 50 : Math.max(0, Math.min(100, +v || 0)); } catch (e) { return 50; } };
  const mod = (a, n) => ((a % n) + n) % n;

  function make(o){
    let list = null, ctx = null, all = null, back = null, dead = false, decks = [], want = null, hold = null, held = 0, now = null, busy = '', seekAt = 0, wait = null, turns = 0, tone = null, ears = null;
    let said = null, entered = false, lastLevel = -1;
    const own = {}, files = new Map(), bad = new Map();
    const mood = n => list && list.moods && list.moods[n] || null;
    const good = m => (m && m.pieces || []).filter(p => p && p.file && !(bad.get(p.file) > performance.now()));
    const fade = () => list && list.fade || 2.5;
    const silent = () => dead || doc.hidden || o.off();

    async function read(){
      try {
        const r = await fetch(o.list, { cache: 'no-cache' }); if (!r.ok) return;
        const l = await r.json(); if (l && l.moods) { list = l; level(); }
      } catch (e) { /* нет связи: играем то, что есть */ }
    }
    // файл берём целиком: тогда по нему можно ходить, даже если сервер не умеет отдавать куски (без этого вещь каждый раз начиналась заново)
    function file(f){
      let p = files.get(f);
      if (!p) {
        p = fetch(new URL(f, new URL(o.list, location.href))).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b));
        p.catch(() => { files.delete(f); bad.set(f, performance.now() + 20000); });
        files.set(f, p);
        if (files.size > 5) for (const [k, u] of files) { if (files.size <= 5) break; if (k !== f && !decks.some(d => d.p.file === k)) { files.delete(k); u.then(x => URL.revokeObjectURL(x), () => {}); } }
      }
      return p;
    }
    function rig(){
      if (ctx) return;
      ctx = new (root.AudioContext || root.webkitAudioContext)(); all = ctx.createGain(); back = ctx.createGain();
      // дальше — уши: слева, справа и насколько глухо, если движок говорит, откуда играет (m.heard)
      tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 20000; tone.Q.value = 0.5;
      const cut = ctx.createChannelSplitter(2), join = ctx.createChannelMerger(2); ears = [0, 1].map(k => { const g = ctx.createGain(); g.channelCount = 1; cut.connect(g, k); g.connect(join, 0, k); return g; });
      tone.channelCount = 2; tone.channelCountMode = 'explicit';
      all.gain.value = 0; all.connect(back); back.connect(tone); tone.connect(cut); join.connect(ctx.destination); level(); hear();
    }
    // громкость: ползунок музыки (один на все режимы) и общая громкость из настроек сайта. Ползунок по слуху: половина — это вчетверо слабее
    function level(){
      if (!ctx) return;
      const O = root.D37Opt, v = volume() / 100, g = (list.loud || 0.6) * v * v * (O ? O.mute ? 0 : Number.isFinite(O.vol) ? O.vol : 1 : 1);
      if (Math.abs(g - lastLevel) > 1e-4) { lastLevel = g; all.gain.setTargetAtTime(g, ctx.currentTime, 0.08); }
    }
    function hear(){
      if (!ctx || !said) return;
      const t = ctx.currentTime; ears.forEach((g, k) => g.gain.setTargetAtTime(said[k], t, 0.15)); tone.frequency.setTargetAtTime(said[2], t, 0.15);
    }
    // новая вещь поверх старой: одна затихает, другая выходит
    async function play(key, p, place, rate){
      if (busy === key) return;
      busy = key;
      let u; try { u = await file(p.file); } catch (e) { if (busy === key) busy = ''; return; }
      if (busy !== key) return;
      busy = '';
      if (silent()) return;
      rig();
      const a = doc.createElement('audio'), g = ctx.createGain(), t = ctx.currentTime, f = now ? fade() : entered ? 1.5 : list.enter || 8;   // вошёл: музыка подходит издалека
      entered = true;
      a.src = u; a.preload = 'auto'; a.preservesPitch = true; a.playbackRate = rate;
      ctx.createMediaElementSource(a).connect(g); g.connect(all);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p.loud || 1, t + f);
      const d = { a, g, p, key, rate, place };
      a.addEventListener('loadedmetadata', () => { try { a.currentTime = Math.max(0, place()); } catch (e) {} }, { once: true });
      if (now) away(now, f);
      now = d; decks.push(d); go(d);
    }
    function away(d, f){
      const t = ctx.currentTime, v = d.g.gain.value;
      d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(v, t); d.g.gain.linearRampToValueAtTime(0, t + f);
      setTimeout(() => { d.a.pause(); d.a.removeAttribute('src'); d.a.load(); d.g.disconnect(); decks = decks.filter(x => x !== d); }, f * 1000 + 200);
    }
    // до первого нажатия браузер звука не даёт: пробуем снова на каждом шаге
    function go(d){ if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (d.a.paused && !d.a.ended) d.a.play().catch(() => {}); }

    // место под танец: какая вещь и какая её секунда. Начало вещи выбрано один раз и потом не меняется: доиграет до конца, за ней следующая
    const clock = w => w.t + (performance.now() - w.got) / 1000, unit = () => 60 / (list && list.bpm || 132);
    function begin(w){
      const bar = BAR * unit(), t = clock(w);
      w.base = w.raw ? 0 : Math.floor(t / bar) * bar; w.i = w.raw ? 0 : Math.floor(t / 37); w.id = ++turns;
      return w;
    }
    function beat(m, w){
      const ps = good(m), n = ps.length; if (!n) return null;
      let p = clock(w) - w.base, i = mod(w.i, n), c = 0;
      while (p >= ps[i].len && c < 50) { p -= ps[i].len; i = (i + 1) % n; c++; }
      const x = ps[i], rate = x.bpm ? (list.bpm || 132) / x.bpm : 1;
      return { key: w.name + w.id + '/' + c, p: x, rate, at: (x.first || 0) + Math.max(0, p) * rate, next: ps[(i + 1) % n], left: x.len - p };
    }
    // новое настроение: та же вещь прежнего продолжится с места, если её прервали в начале
    function change(w){
      const s = want && own[want.name], m = want && mood(want.name);
      if (s && m && now && now.key === want.name + '#' + s.n) { const ps = good(m), p = ps[s.i % ps.length]; s.n++; if (p && s.at > p.len * 0.45) { s.i++; s.at = 0; } }
      want = begin(w); wait = null;
    }
    const over = () => now.a.ended || now.a.currentTime >= now.p.len + (now.p.first || 0) - 0.3;
    function step(){
      if (list) level();
      if (dead || !list || !want) return;
      if (silent()) { decks.forEach(d => d.a.pause()); if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); return; }
      if (now) go(now);
      if (hold) {
        const ps = good(mood(hold.name)), p = ps[hold.i];
        if (p) {
          const key = 'once' + hold.id + '/' + hold.i;
          if (!now || now.key !== key) { const at = hold.at, got = hold.got; play(key, p, () => at + (performance.now() - got) / 1000, 1); }
          else if (now.a.currentTime >= p.len || now.a.ended) { hold.i++; hold.at = 0; hold.got = performance.now(); held = performance.now(); if (ps[hold.i]) return step(); }
          if (ps[hold.i + 1]) file(ps[hold.i + 1].file).catch(() => {});
          if (hold && ps[hold.i]) return;
        }
        hold = null;
      }
      // двор сменил настроение сам: вещь сначала доиграет
      if (wait && (!now || over())) { const w = wait, s = own[want.name]; if (s && now) { s.at = 1e9; } change({ ...w, t: clock(w), got: performance.now() }); }
      if (wait) { const p = mood(wait.name); if (p && now.p.len - now.a.currentTime < 30) { const ps = good(p), s = own[wait.name]; if (ps.length && s) file(ps[s.i % ps.length].file).catch(() => {}); } }
      const m = mood(want.name); if (!m) return;
      if (m.kind === 'beat') {
        const b = beat(m, want); if (!b) return;
        if (b.left < 30 && b.next) file(b.next.file).catch(() => {});
        if (!now || now.key !== b.key) { const w = want; play(b.key, b.p, () => { const q = beat(m, w); return q && q.key === b.key ? q.at : b.at; }, b.rate); return; }
        // не в такт: догоняем темпом, прыжком — только если разошлись совсем, и не чаще раза в двадцать секунд
        const off = b.at + (ctx.outputLatency || 0) * b.rate - now.a.currentTime, t = performance.now();
        if (Math.abs(off) > 0.8 && t - seekAt > 20000) {
          seekAt = t; const g = now.g.gain, c = ctx.currentTime, d = now;
          g.cancelScheduledValues(c); g.setValueAtTime(g.value, c); g.linearRampToValueAtTime(0.0001, c + 0.25); g.linearRampToValueAtTime(b.p.loud || 1, c + 0.9);
          setTimeout(() => { const q = beat(m, want); if (now === d && q && q.key === d.key) d.a.currentTime = q.at; }, 260);
        } else now.a.playbackRate = b.rate * (Math.abs(off) < 0.03 ? 1 : 1 + Math.max(-0.04, Math.min(0.04, off * 0.25)));
        return;
      }
      const ps = good(m); if (!ps.length) return;
      const s = own[want.name] || (own[want.name] = { i: Math.floor(Math.random() * ps.length), at: 0, n: 0 }), key = () => want.name + '#' + s.n;
      if (now && now.key === key()) {
        s.at = now.a.currentTime;
        const p = ps[s.i % ps.length], left = p.len - s.at;
        if (left < 30) file(ps[(s.i + 1) % ps.length].file).catch(() => {});
        if (left > 0 && !now.a.ended) return;
        s.i++; s.at = 0; s.n++;
      }
      const at = s.at; play(key(), ps[s.i % ps.length], () => at, 1);
    }

    const timer = setInterval(step, TICK), again = setInterval(read, FRESH);
    doc.addEventListener('visibilitychange', step);
    read().then(step);
    return {
      set(name, d){
        const t = performance.now(), m = mood(name), n = v => Number.isFinite(+v) ? +v : 0;
        if (m && m.kind === 'once') {
          if (hold || t - held < 120000 && held) return;
          const ps = good(m); if (ps.length && n(d.at) < ps[0].len) { held = t; hold = { name, id: Math.round(t), i: 0, at: n(d.at), got: t }; step(); }
          return;
        }
        // движок постарше говорит только место в своей записи (at)
        const raw = d.t == null, w = { name, raw, t: raw ? n(d.at) : n(d.t), got: t, base: null }, mine = typeof d.own === 'boolean' ? d.own : !!(m && m.now) || !!(o.mine && o.mine());
        // часы комнаты прыгнули (вышли в сеть, вошли к другу): вещь идёт дальше, доля к доле
        if (want && !raw) { const off = w.t - clock(want); if (Math.abs(off) > 2) want.base += Math.round(off / unit()) * unit(); want.t = w.t; want.got = t; }
        if (!want) want = begin(w);
        else if (want.name === name) wait = null;
        else if (mine || !now) change(w);
        else wait = w;
        step();
      },
      quiet(){
        if (!ctx || silent()) return;
        const g = back.gain, t = ctx.currentTime;
        g.cancelScheduledValues(t); g.setTargetAtTime(list.quiet || 0.4, t, 0.12); g.setTargetAtTime(1, t + 2.2, 0.9);
      },
      // откуда играет: громкость слева и справа (0…1) и выше какой частоты не слышно, Гц
      heard(l, r, hz){ const v = (x, a, b) => Math.max(a, Math.min(b, +x || 0)); said = [v(l, 0, 1), v(r, 0, 1), v(hz, 200, 20000)]; hear(); },
      stop(){ want = wait = hold = null; busy = ''; if (now) { away(now, 0.6); now = null; } },
      check: step,
      close(){ dead = true; clearInterval(timer); clearInterval(again); doc.removeEventListener('visibilitychange', step); decks.forEach(d => d.a.pause()); for (const u of files.values()) u.then(x => URL.revokeObjectURL(x), () => {}); if (ctx) ctx.close().catch(() => {}); },
      get state(){ return { mood: hold ? hold.name : want && want.name, title: now && now.p.title, file: now && now.p.file, at: now && now.a.currentTime, rate: now && now.a.playbackRate, decks: decks.length, duck: back && back.gain.value, wait: wait && wait.name, vol: all && all.gain.value, out: now && now.g.gain.value, ear: said, late: ctx && ctx.outputLatency || 0, ctx: ctx && ctx.state }; }
    };
  }
  root.D37ModeMusic = { make, volume, setVolume(v){ try { localStorage.setItem(VOL, String(Math.round(v))); } catch (e) {} } };
})();
