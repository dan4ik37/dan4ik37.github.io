// mode-music.js — музыка режима по настроениям, одна на все режимы (31.12.2026). Несколько вещей на настроение, плавная смена, одна и та же
// вещь подряд не звучит; под салют или взрыв музыка отступает. Список вещей — файл .json рядом с записями: его читаем заново каждые пять минут,
// поэтому новая музыка появляется без новой сборки игры и без перезагрузки страницы.
//   const m = D37ModeMusic.make({ list: '/d37-config/newyear/music.json', off: () => выключена });
//   m.set(настроение, { at, t, from, round }) — слово движка; m.quiet() — рядом грохнуло; m.check() — выключатель нажат; m.close()
// Список: { bpm, fade, loud, moods: { имя: { kind, pieces: [{ file, title, len, bpm, first, loud }] } } }
//   kind  own — у каждого свой черёд (первая вещь — наугад), вещь продолжается с места, где её прервали;  beat — под танец: у всех в комнате одно место, такт к такту;
//         once — вещи подряд один раз, пока они идут, остальное ждёт
//   len — сколько секунд вещи играть (потом 2–3 секунды она затихает); bpm, first — темп записи и секунда первой доли: по ним вещь
//   подгоняется под танец; без bpm играет, как записана. loud — громче или тише соседей (1 — как есть)
(() => {
  'use strict';
  const root = window, doc = document;
  if (root.D37ModeMusic) return;
  const TICK = 250, FRESH = 5 * 60000, BAR = 12;   // двенадцать долей: целые такты и на три, и на четыре
  const mod = (a, n) => ((a % n) + n) % n;

  function make(o){
    let list = null, ctx = null, all = null, back = null, dead = false, decks = [], want = null, hold = null, held = 0, now = null, busy = '', seekAt = 0;
    const own = {}, files = new Map(), bad = new Map();
    const mood = n => list && list.moods && list.moods[n] || null;
    const good = m => (m && m.pieces || []).filter(p => p && p.file && !(bad.get(p.file) > performance.now()));
    const fade = () => list && list.fade || 2.5;
    const silent = () => dead || doc.hidden || o.off();

    async function read(){
      try {
        const r = await fetch(o.list, { cache: 'no-cache' }); if (!r.ok) return;
        const l = await r.json(); if (l && l.moods) { list = l; if (all) all.gain.value = l.loud || 0.6; }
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
      all.gain.value = list.loud || 0.6; all.connect(back); back.connect(ctx.destination);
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
      const a = doc.createElement('audio'), g = ctx.createGain(), t = ctx.currentTime, f = now ? fade() : 1.5;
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

    // место под танец: какая вещь и какая её секунда. Со своим танцем двора (раз в round секунд) приходит следующая вещь
    function beat(m, w){
      const ps = good(m), n = ps.length; if (!n) return null;
      const bpm = list.bpm || 132, bar = BAR * 60 / bpm, t = w.t + (performance.now() - w.got) / 1000;
      // начало выбрано один раз, когда сменилось настроение: двор начал свой танец — чужая песня посреди куплета не рвётся, в такт она и так
      if (w.base == null || w.base > t + bar) w.base = Math.ceil((w.from + Math.floor((t - w.from) / w.round) * w.round) / bar - 1e-6) * bar;
      const base = w.base, k = Math.floor((base - w.from) / w.round + 1e-6);
      let p = t - base, i = mod(k, n), c = 0;
      while (p >= ps[i].len && c < 50) { p -= ps[i].len; i = (i + (n > 2 ? 2 : 1)) % n; c++; }
      const x = ps[i], rate = x.bpm ? bpm / x.bpm : 1;
      return { key: w.name + base.toFixed(2) + '/' + c, p: x, rate, at: (x.first || 0) + Math.max(0, p) * rate, next: ps[(i + (n > 2 ? 2 : 1)) % n], left: x.len - p };
    }
    function step(){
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
        const raw = d.t == null, w = { name, t: raw ? n(d.at) : n(d.t), from: n(d.from), round: raw ? 1e9 : n(d.round) || 1e9, got: t, base: null };
        if (want && want.name === name) w.base = want.base;
        else {
          // танец позвали гости, а не двор: вещь идёт с начала
          const bar = BAR * 60 / (list && list.bpm || 132);
          if (want && !raw && mod(w.t - w.from, w.round) > 8) w.base = Math.floor(w.t / bar) * bar;
          const s = want && own[want.name], m0 = want && mood(want.name);
          if (s && m0 && now && now.key === want.name + '#' + s.n) { const p = good(m0)[s.i % good(m0).length]; s.n++; if (p && s.at > p.len * 0.45) { s.i++; s.at = 0; } }
        }
        want = w; step();
      },
      quiet(){
        if (!ctx || silent()) return;
        const g = back.gain, t = ctx.currentTime;
        g.cancelScheduledValues(t); g.setTargetAtTime(list.quiet || 0.4, t, 0.12); g.setTargetAtTime(1, t + 2.2, 0.9);
      },
      stop(){ want = hold = null; busy = ''; if (now) { away(now, 0.6); now = null; } },
      check: step,
      close(){ dead = true; clearInterval(timer); clearInterval(again); doc.removeEventListener('visibilitychange', step); decks.forEach(d => d.a.pause()); for (const u of files.values()) u.then(x => URL.revokeObjectURL(x), () => {}); if (ctx) ctx.close().catch(() => {}); },
      get state(){ return { mood: hold ? hold.name : want && want.name, title: now && now.p.title, file: now && now.p.file, at: now && now.a.currentTime, rate: now && now.a.playbackRate, decks: decks.length, duck: back && back.gain.value, late: ctx && ctx.outputLatency || 0, ctx: ctx && ctx.state }; }
    };
  }
  root.D37ModeMusic = { make };
})();
