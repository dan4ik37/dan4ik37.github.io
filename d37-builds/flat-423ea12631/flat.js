// ═══════════════════════════════════════
//  ПЛОСКИЕ ИГРЫ НА НАШЕМ ДВИЖКЕ — сторона страницы (движок: crates/d37-flat, crates/d37-flat-web)
// ═══════════════════════════════════════
// Страница даёт холст, пальцы, клавиши и время; маленькая программа движка (flat.wasm) возвращает список фигур, числа и звуки.
// Здесь: видеокарта (WebGL2, один вызов на кадр; шейдеры — из самой программы), буквы (настоящий шрифт страницы), звук (синтез,
// без файлов), мышь / палец / клавиатура / геймпад. Правил игры, списков предметов и сети здесь нет.
//   const F = await D37Flat.open(canvas, { url })   — программа и холст;   F.call({ do: 'ready', id: 'winter' }) — команда;
//   F.on = { ui, play, words, over, lost }   F.controls(box) — кнопки для пальцев   F.dispose()
(() => {
  const mods = new Map();   // адрес → Promise<WebAssembly.Module>: программа качается один раз
  function program(url){
    if (!mods.has(url)) {
      const p = (async () => {
        const r = await fetch(url);
        if (!r.ok) throw new Error('flat ' + r.status);
        if (WebAssembly.compileStreaming && /wasm/.test(r.headers.get('content-type') || '')) return WebAssembly.compileStreaming(r);
        return WebAssembly.compile(await r.arrayBuffer());
      })();
      p.catch(() => mods.delete(url));
      mods.set(url, p);
    }
    return mods.get(url);
  }

  // ── Звук: короткие тона; удар звучит материалом вещи (высота и длина приходят из движка) ──
  function sounds(){
    let ac = null, out = null, on = true, noise = null;
    const wake = () => {
      if (!on) return null;
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
        try { ac = new A(); } catch (e) { return null; }
        out = ac.createGain(); out.gain.value = 0.32;
        const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const chain = (pan, vol, len) => {
      const g = ac.createGain(), t = ac.currentTime;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan * 0.7)); g.connect(p); p.connect(out); } else g.connect(out);
      return g;
    };
    const tone = (f0, f1, len, vol, type, pan, late = 0) => {
      const o = ac.createOscillator(), t = ac.currentTime + late, g = chain(pan, vol, len + late);
      if (late) { g.gain.cancelScheduledValues(0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); }
      o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len);
      o.connect(g); o.start(t); o.stop(t + len + 0.02);
    };
    const hiss = (freq, len, vol, pan, q = 0.8) => {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = chain(pan, vol, len);
      s.buffer = noise; s.playbackRate.value = 0.8 + Math.random() * 0.4; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      s.connect(f); f.connect(g); s.start(); s.stop(ac.currentTime + len + 0.02);
    };
    const play = [
      p => tone(230, 430, 0.13, 0.16, 'triangle', p),                                                    // прыжок
      p => { hiss(900, 0.14, 0.12, p); tone(300, 520, 0.12, 0.10, 'triangle', p); },                      // взмах
      (p, hz, ring, v) => { hiss(260, 0.09, 0.28 * v, p); if (hz > 60) tone(hz, hz * 0.9, Math.min(ring, 0.16), 0.10 * v, 'sine', p); },
      p => { tone(988, 988, 0.08, 0.14, 'triangle', p); tone(1319, 1319, 0.24, 0.14, 'triangle', p, 0.07); },
      p => { tone(784, 784, 0.10, 0.14, 'triangle', p); tone(1175, 1175, 0.12, 0.14, 'triangle', p, 0.09); tone(1568, 1568, 0.25, 0.12, 'triangle', p, 0.18); },
      p => { hiss(420, 0.30, 0.16, p); tone(120, 190, 0.30, 0.12, 'triangle', p); },
      (p, hz, ring, v) => tone(v > 0.5 ? 340 : 260, v > 0.5 ? 420 : 200, 0.07, 0.16, 'square', p),
      p => tone(190, 720, 0.26, 0.20, 'sine', p),
      p => { tone(330, 150, 0.22, 0.18, 'sawtooth', p); hiss(700, 0.12, 0.12, p); },
      p => { tone(420, 90, 0.42, 0.18, 'triangle', p); },
      p => { tone(392, 784, 0.22, 0.12, 'sine', p); },
      p => { tone(520, 160, 0.12, 0.20, 'square', p); hiss(500, 0.08, 0.14, p); },
      p => [523, 659, 784].forEach((f, i) => tone(f, f, 0.20, 0.12, 'triangle', p, i * 0.08)),
      p => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.34, 0.14, 'triangle', p, i * 0.11)),
      p => [392, 330, 262].forEach((f, i) => tone(f, f * 0.97, 0.34, 0.13, 'triangle', p, i * 0.16)),
      (p, hz, ring, v) => { tone(hz, hz * 0.94, ring, 0.26 * v, 'sine', p); tone(hz * 2.76, hz * 2.6, ring * 0.45, 0.09 * v, 'sine', p); hiss(Math.min(2400, hz * 4), 0.05, 0.20 * v, p); },
      (p, hz, ring, v) => { hiss(1300, 0.34, 0.24, p, 0.5); tone(260, 90, 0.20, 0.08, 'sine', p); },
      p => hiss(1500, 0.18, 0.16, p, 1.5),
      () => {},
      // блок ломается: треск его материала, осколки звенят вразнобой
      (p, hz, ring, v) => { hiss(Math.min(3200, hz * 3), 0.24, 0.34 * v, p, 0.4); tone(hz, hz * 0.6, 0.12, 0.22 * v, 'square', p); for (let i = 1; i < 5; i++) tone(hz * (1.4 + Math.random() * 1.6), hz, Math.min(ring, 0.12), 0.07 * v, 'triangle', p, 0.05 * i + Math.random() * 0.03); },
    ];
    return {
      wake, set on(v){ on = !!v; if (!on && ac) ac.suspend().catch(() => {}); else if (on) wake(); }, get on(){ return on; },
      run(a, n){ if (!on || !ac || ac.state !== 'running') return; for (let i = 0, k = 0; i < n && k < 5; i++) { const f = play[a[i * 5] | 0]; if (f) { f(a[i * 5 + 4], a[i * 5 + 1], a[i * 5 + 2], a[i * 5 + 3]); k++; } } },
      close(){ if (ac) ac.close().catch(() => {}); ac = null; },
    };
  }

  async function painter(canvas, W, wait){
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    const text = (p, l) => new TextDecoder().decode(new Uint8Array(W.memory.buffer, W.fl_ptr(p), W.fl_len(p)));
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const vs = sh(gl.VERTEX_SHADER, text(5)), fs = sh(gl.FRAGMENT_SHADER, text(6)), pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    const par = gl.getExtension('KHR_parallel_shader_compile');
    // the first time a browser meets this shader Direct3D builds it for half a minute: asking LINK_STATUS at once stops the whole page for that long, so wait for the answer beside it
    for (const t0 = performance.now(); par && !gl.isContextLost() && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR);) { wait?.((performance.now() - t0) / 1000); await new Promise(r => setTimeout(r, 50)); }
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + (gl.getShaderInfoLog(vs) || '') + (gl.getShaderInfoLog(fs) || '') + (gl.getProgramInfoLog(pr) || ''));
    const U = n => gl.getUniformLocation(pr, n), u = { cam: U('cam'), px: U('px'), time: U('time'), day: U('day'), lamps: U('lamps'), at: U('lampAt[0]'), of: U('lampOf[0]'), letters: U('letters') };
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const rows = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rows);
    const B = W.fl_len(0);
    const at = (i, n, type, norm, off) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, B, off); gl.vertexAttribDivisor(i, 1); };
    at(1, 4, gl.FLOAT, false, 0); at(2, 4, gl.FLOAT, false, 16);
    at(3, 4, gl.UNSIGNED_BYTE, true, 32); at(4, 4, gl.UNSIGNED_BYTE, true, 36); at(5, 4, gl.UNSIGNED_BYTE, true, 40);
    gl.enableVertexAttribArray(6); gl.vertexAttribIPointer(6, 2, gl.UNSIGNED_SHORT, B, 44); gl.vertexAttribDivisor(6, 1);
    const tex = gl.createTexture();
    let room = 0;
    return {
      gl,
      letters(cv){
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      },
      draw(n, info, part, back){
        const mem = W.memory.buffer, v = part || [0, 0, canvas.width, canvas.height], b0 = back || [0.05, 0.05, 0.10];
        gl.viewport(...v); if (part) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...v); } else gl.disable(gl.SCISSOR_TEST);
        gl.clearColor(b0[0], b0[1], b0[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
        if (!n) return;
        gl.useProgram(pr); gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, rows);
        if (n * B > room) { room = Math.ceil(n * 1.5) * B; gl.bufferData(gl.ARRAY_BUFFER, room, gl.DYNAMIC_DRAW); }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(mem, W.fl_ptr(0), n * B));
        gl.uniform4f(u.cam, info[0], info[1], info[2], info[3]); gl.uniform1f(u.px, info[4]); gl.uniform1f(u.time, info[5]);
        gl.uniform3f(u.day, info[6], info[7], info[8]);
        const k = info[9] | 0; gl.uniform1i(u.lamps, k);
        if (k) {
          const f = new Float32Array(mem, W.fl_ptr(1), k * 8), a = new Float32Array(k * 4), b = new Float32Array(k * 4);
          for (let i = 0; i < k; i++) for (let j = 0; j < 4; j++) { a[i * 4 + j] = f[i * 8 + j]; b[i * 4 + j] = f[i * 8 + 4 + j]; }
          gl.uniform4fv(u.at, a); gl.uniform4fv(u.of, b);
        }
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.letters, 0);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      },
      close(){ try { gl.deleteBuffer(rows); gl.deleteBuffer(quad); gl.deleteTexture(tex); gl.deleteProgram(pr); gl.deleteVertexArray(vao); } catch (e) {} },
    };
  }

  // один человек — любые из этих кнопок; двое рядом: первому буквы и пробел, второму стрелки и Enter
  const KEYS2 = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', Enter: 'j', NumpadEnter: 'j', Numpad0: 'j', ShiftRight: 'j' };
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'j', KeyR: 'b' };

  async function open(canvas, o = {}){
    const inst = await WebAssembly.instantiate(await program(o.url), {});
    const W = inst.exports;
    const enc = new TextEncoder(), dec = new TextDecoder();
    const call = ask => {
      const b = enc.encode(JSON.stringify(ask)), p = W.fl_alloc(b.length);
      new Uint8Array(W.memory.buffer, p, b.length).set(b);
      const n = W.fl_call(p, b.length);
      return JSON.parse(dec.decode(new Uint8Array(W.memory.buffer, W.fl_ptr(3), n)));
    };
    const kit = call({ do: 'kit' });
    if (!kit.ok) throw new Error('kit');
    // буквы: kit.row в ряд, клетка — 1.3 высоты буквы (draw.rs LETTERS)
    const FACE = o.font || "Montserrat, 'Segoe UI', Arial, sans-serif", CELL = 64, EM = CELL / 1.3;
    try { await Promise.race([document.fonts?.load?.(`800 ${EM}px ${FACE}`, 'АбвABC'), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    const sheet = document.createElement('canvas'), chars = [...kit.letters];
    sheet.width = CELL * kit.row; sheet.height = CELL * kit.row;
    {
      const g = sheet.getContext('2d'); g.font = `800 ${EM}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
      const wide = chars.map((c, i) => { g.fillText(c, (i % kit.row + 0.5) * CELL, (Math.floor(i / kit.row) + 0.54) * CELL); return +(g.measureText(c).width / EM).toFixed(3); });
      call({ do: 'font', wide });
    }
    let P = await painter(canvas, W, o.wait); P.letters(sheet);
    const S = sounds();
    const F = {
      kit: kit.kit, shelf: kit.shelf, ready: kit.ready, call, on: {}, sound: S, canvas, info: new Float32Array(40), playing: false, frames: 0, ms: 0,
      hands: true, near: 1, shared: false, who: { realm: 'kids', band: 'u' },
    };
    const info = () => new Float32Array(W.memory.buffer, W.fl_ptr(2), 40);
    // ── размер холста ──
    let dead = false, raf = 0, last = 0, ui = -1, words = 0, over = 0, news = 0;
    const fit = () => {
      const r = canvas.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, o.dpr || 2);
      const w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k));
      if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; }
    };
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null; ro?.observe(canvas); fit();
    // ── ввод игры ──
    const held = new Set(), held2 = new Set(), touch = { x: 0, y: 0, j: false, b: false };
    const which = e => { const two = F.near > 1 && KEYS2[e.code]; return two ? [held2, two] : [held, KEYS[e.code]]; };
    const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable;
    const key = (e, down) => {
      const [h, k] = which(e);
      if (!F.playing || !k || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      // (на карточке конца игры Enter нажимает кнопку, а не прыгает)
      if (over && k === 'j' && e.target?.tagName === 'BUTTON') return;
      if (down) h.add(k); else h.delete(k);
      e.preventDefault();
    };
    const kd = e => key(e, true), ku = e => { const [h, k] = which(e); if (k) h.delete(k); key(e, false); }, blur = () => { held.clear(); held2.clear(); touch.x = touch.y = 0; touch.j = touch.b = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur);
    const wish = h => ({ x: (h.has('r') ? 1 : 0) - (h.has('l') ? 1 : 0), y: (h.has('u') ? 1 : 0) - (h.has('d') ? 1 : 0), j: h.has('j'), b: h.has('b') });
    function pad(){
      const w = [wish(held)]; for (let i = 1; i < F.near; i++) w.push(i === 1 ? wish(held2) : wish(new Set()));
      if (touch.x || touch.y) { w[0].x = touch.x; w[0].y = touch.y; }
      w[0].j ||= touch.j; w[0].b ||= touch.b;
      // геймпады: один — у того, кто играет один, или у второго; больше одного — по порядку, каждый своему
      let gs = []; try { gs = [...(navigator.getGamepads?.() || [])].filter(Boolean); } catch (e) {}
      gs.forEach((g, n) => {
        const p = w[gs.length === 1 && F.near > 1 ? 1 : n]; if (!p) return;
        const ax = Math.abs(g.axes[0]) > 0.25 ? g.axes[0] : 0, ay = Math.abs(g.axes[1]) > 0.35 ? -g.axes[1] : 0, B = i => !!g.buttons[i]?.pressed;
        if (ax || ay || B(12) || B(13) || B(14) || B(15)) { p.x = ax || (B(15) ? 1 : 0) - (B(14) ? 1 : 0); p.y = ay || (B(12) ? 1 : 0) - (B(13) ? 1 : 0); }
        p.j ||= B(0); p.b ||= B(2);
      });
      for (let i = w.length - 1; i > 0; i--) W.fl_pad(i, w[i].x, w[i].y, w[i].j ? 1 : 0, 0);
      W.fl_pad(0, w[0].x, w[0].y, w[0].j ? 1 : 0, w.some(p => p.b) ? 1 : 0);
    }
    // ── рука редактора: мышь рисует, правая / средняя кнопка и два пальца двигают поле, колесо приближает ──
    const pts = new Map(); let pan = null, pinch = null, space = false;
    const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1]; };
    const hand = (w, e) => { const [x, y] = at(e); W.fl_hand(w, x, y, e.shiftKey ? 1 : 0, e.altKey ? 1 : 0, e.pointerType === 'touch' ? 1 : 0); };
    const two = () => { const [a, b] = [...pts.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot((a[0] - b[0]) * canvas.width, (a[1] - b[1]) * canvas.height) }; };
    const pd = e => {
      if (F.playing || !F.hands) return;
      canvas.focus?.({ preventScroll: true });
      try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
      pts.set(e.pointerId, at(e)); e.preventDefault();
      if (pts.size === 2) { W.fl_hand(3, 0, 0, 0, 0, 1); pinch = two(); pan = null; return; }
      if (pts.size > 2) return;
      if (e.button === 1 || e.button === 2 || space) { pan = at(e); canvas.style.cursor = 'grabbing'; return; }
      hand(0, e);
    };
    const pm = e => {
      if (F.playing || !F.hands) return;
      if (pts.has(e.pointerId)) pts.set(e.pointerId, at(e));
      if (pinch && pts.size >= 2) { const q = two(); W.fl_pan(q.x - pinch.x, q.y - pinch.y); W.fl_zoom(q.d / Math.max(1, pinch.d), q.x, q.y); pinch = q; return; }
      if (pan) { const p = at(e); W.fl_pan(p[0] - pan[0], p[1] - pan[1]); pan = p; return; }
      if (pinch) return;
      for (const q of (e.getCoalescedEvents?.() || [e])) hand(1, q.clientX === undefined ? e : q);
    };
    const pu = e => {
      const was = pts.delete(e.pointerId);
      if (F.playing || !F.hands || !was) return;
      if (pinch) { if (!pts.size) pinch = null; return; }
      if (pan) { pan = null; canvas.style.cursor = ''; return; }
      if (e.type === 'pointercancel') W.fl_hand(3, 0, 0, 0, 0, 1); else hand(2, e);
    };
    const pl = () => { if (!F.playing) W.fl_hand(4, 0, 0, 0, 0, 0); };
    const wh = e => {
      if (F.playing || !F.hands) return;
      e.preventDefault();
      if (e.shiftKey) { W.fl_pan(-(e.deltaX || e.deltaY) / canvas.clientWidth * 2, 0); return; }
      const [x, y] = at(e); W.fl_zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * 0.0022), x, y);
    };
    const no = e => e.preventDefault();
    const sp = e => { if (e.code === 'Space' && !F.playing && !typing(e) && document.activeElement === canvas) { space = e.type === 'keydown'; canvas.style.cursor = space ? 'grab' : ''; e.preventDefault(); } };
    canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointermove', pm); canvas.addEventListener('pointerup', pu); canvas.addEventListener('pointercancel', pu);
    canvas.addEventListener('pointerleave', pl); canvas.addEventListener('wheel', wh, { passive: false }); canvas.addEventListener('contextmenu', no);
    window.addEventListener('keydown', sp); window.addEventListener('keyup', sp);
    canvas.style.touchAction = 'none'; if (!canvas.hasAttribute('tabindex')) canvas.tabIndex = 0;
    const first = () => S.wake(); window.addEventListener('pointerdown', first); window.addEventListener('keydown', first);

    const lost = e => { e.preventDefault(); P = null; F.on.lost?.(true); };
    const back = async () => { try { P = await painter(canvas, W); P.letters(sheet); F.on.lost?.(false); } catch (e) {} };
    canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', back);

    // ── играть вместе: игра — комната движка (d37_net::party) ──
    // Соединения держит страница (js/features/join-p2p.js сайта); здесь двери программы, те же, что у большого движка
    // (engine-host.js handle.net): host / join / peerJoined / peerLeft / deliver / failed, наружу — onSend и onEvent.
    const line = { send: null, event: null, at: 0, timer: 0 };
    function carry(){
      const n = W.fl_lines(); if (!n) return;
      for (const l of dec.decode(new Uint8Array(W.memory.buffer, W.fl_ptr(3), n)).split('\n')) {
        let d; try { d = JSON.parse(l); } catch (e) { continue; }
        if (d.ev !== 'send') { try { line.event?.(d); } catch (e) {} continue; }
        if (!line.send) continue;
        const bin = atob(d.b), b = Uint8Array.from(bin, x => x.charCodeAt(0)), v = new DataView(b.buffer);
        for (let o = 0; o + 4 <= b.length;) { const k = v.getUint32(o, true); o += 4; if (o + k > b.length) break; const f = b.slice(o, o + k); /* третье слово: этот кусок можно потерять (engine-host.js onSend) */ try { line.send(d.link, f, k > 6 && f[0] === 0 && f[1] === 30 && f[6] === 0); } catch (e) {} o += k; }
      }
    }
    // окно закрыто другим (хозяин ушёл отправить ссылку): картинки нет, а комната живёт — по часам и по каждому пришедшему слову
    function breathe(){
      if (dead || !F.shared || !document.hidden) return;
      const t = performance.now(); if (t - line.at < 15) return;
      W.fl_now(t / 1000); W.fl_breathe(line.at ? Math.min(1, (t - line.at) / 1000) : 0); line.at = t; carry();
    }
    const net = {
      ok: () => !!W.fl_lines && !dead && F.shared,
      host: (game, code, nick, tag) => call({ do: 'line', code, tag, ...F.who }).ok,
      join: (game, code, nick, tag, host) => call({ do: 'line', code, tag, host, ...F.who }).ok,
      peerJoined: (link, tag) => { if (!dead) call({ do: 'up', link, tag }); }, peerLeft: link => { if (!dead) call({ do: 'down', link }); }, failed: tag => { if (!dead) call({ do: 'failed', tag }); },
      deliver(link, b){ if (dead) return; b = b instanceof Uint8Array ? b : new Uint8Array(b); const p = W.fl_alloc(b.length); new Uint8Array(W.memory.buffer, p, b.length).set(b); W.fl_deliver(p, b.length, link); breathe(); },
      quickUp(link){ this.deliver(link, Uint8Array.of(0x51)); },
      onSend(f){ line.send = f; }, onEvent(f){ line.event = f; },
    };
    // место в комнате узнаёт эту вкладку по 128 случайным битам (тот же ключ, что у большого движка): перезагрузил — сел на своё место
    function seat(){
      let t = ''; try { t = sessionStorage.getItem('d37_seat') || ''; } catch (e) {}
      if (!/^[0-9a-f]{32}$/.test(t)) { t = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('d37_seat', t); } catch (e) {} }
      return t;
    }

    function paint(dt){
      W.fl_now?.(performance.now() / 1000);
      const n = W.fl_frame(dt, canvas.width, canvas.height);
      F.info.set(info());
      P?.draw(n, F.info);
      F.shapes = n;
    }
    function tick(t){
      if (dead) return;
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
      if (document.hidden) return;
      const t0 = performance.now();
      if (F.playing) pad();
      paint(dt);
      if (F.shared) { carry(); line.at = performance.now(); }
      const i = F.info, k = i[23] | 0;
      if (i[32] !== news) { news = i[32]; if (F.shared) F.on.news?.(call({ do: 'news' }).say || ''); }
      if (k) { S.run(new Float32Array(W.memory.buffer, W.fl_ptr(4), k * 5), k); W.fl_heard(); }
      F.frames++; F.ms = F.ms * 0.95 + (performance.now() - t0) * 0.05;
      if (i[21] !== ui && !F.playing) { ui = i[21]; F.on.ui?.(); }
      if (F.playing) {
        F.on.play?.(i);
        if (i[20] !== words) { words = i[20]; F.on.words?.(call({ do: 'words' }).say || ''); }
        if ((i[11] | 0) !== over) { over = i[11] | 0; if (over) F.on.over?.(over, i); else F.on.again?.(); }
      }
    }
    raf = requestAnimationFrame(tick);

    const own = () => { F.shared = false; clearInterval(line.timer); line.send = line.event = null; };
    Object.assign(F, {
      net,
      // комната: играем сразу, друзья приходят в идущую игру. guest — игра придёт от того, кто дал ссылку
      room(a = {}){
        if (!W.fl_lines) return { ok: false, error: 'old' };
        blur(); F.near = 1; const r = call({ do: 'room', ticket: seat(), guest: !!a.guest });
        if (r.ok) { F.playing = F.shared = true; over = 0; ui = -1; line.at = 0; clearInterval(line.timer); line.timer = setInterval(breathe, 250); S.wake(); canvas.focus?.({ preventScroll: true }); }
        return r;
      },
      play(a = {}){ blur(); own(); const r = call({ do: 'play', ...a }); if (r.ok) { F.playing = true; over = 0; ui = -1; S.wake(); canvas.focus?.({ preventScroll: true }); } return r; },
      again(){ blur(); over = 0; return call({ do: 'again' }); },
      beside(n){ blur(); F.near = Math.max(1, Math.min(4, n | 0)); return call({ do: 'near', n: F.near }); },   // сколько человек за этим экраном
      zoom(k){ W.fl_zoom(k, 0, 0); },   // the middle of the picture stays where it is
      stop(){ blur(); F.playing = false; ui = -1; const r = call({ do: 'stop' }); if (F.shared) carry(); own(); return r; },
      // картинка кадра: рисуем кадр ещё раз в тот же холст и сразу читаем (буфер не хранится между кадрами)
      shot(w = 480, h = 270, type = 'image/webp', q = 0.82){
        paint(0); const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'), k = Math.max(w / canvas.width, h / canvas.height); g.imageSmoothingQuality = 'high';
        g.drawImage(canvas, (w - canvas.width * k) / 2, (h - canvas.height * k) / 2, canvas.width * k, canvas.height * k);
        return c.toDataURL(type, q);
      },
      // картинки полки: каждую вещь рисует сама игра; один лист, клетка 96, восемь в ряд. back — цвет фона [r, g, b] 0…1
      icons(look, view, back){
        const N = kit.shelf.reduce((a, g) => a + g.items.length, 0), C = 96, cols = 8, rows2 = Math.ceil(N / cols);
        const w = canvas.width, h = canvas.height, out = document.createElement('canvas'); out.width = C * cols; out.height = C * rows2;
        canvas.width = out.width; canvas.height = out.height;
        const g = out.getContext('2d');
        for (let i = 0; i < N; i++) {
          if (!call({ do: 'icon', i, look, view }).ok) continue;
          const n = W.fl_frame(0, C, C), x = i % cols * C, y = Math.floor(i / cols) * C;
          P?.draw(n, info(), [x, out.height - y - C, C, C], back);
        }
        g.drawImage(canvas, 0, 0);
        canvas.width = w; canvas.height = h; paint(0);
        return out;
      },
      // кнопки для пальцев: слева — круг, справа — прыжок и «назад во времени». box — слой поверх холста
      controls(box, T = x => x){
        box.classList.add('fl-touch');
        // круг встаёт под большой палец, где бы он ни лёг на левой половине, и возвращается на место, когда палец убран
        box.innerHTML = '<div class="fl-zone"></div><div class="fl-stick"><i></i></div><button type="button" class="fl-b fl-jump"></button><button type="button" class="fl-b fl-back"></button>';
        const zone = box.querySelector('.fl-zone'), st = box.querySelector('.fl-stick'), nub = st.firstChild, J = box.querySelector('.fl-jump'), R = box.querySelector('.fl-back');
        J.setAttribute('aria-label', T('Прыжок')); J.textContent = '⤒'; R.setAttribute('aria-label', T('Назад во времени')); R.textContent = '⟲';
        let id = null, c = null;
        const mv = e => {
          const r = 46; let x = (e.clientX - c[0]) / r, y = (e.clientY - c[1]) / r; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
          nub.style.transform = `translate(${x * 34}px,${y * 34}px)`;
          touch.x = Math.abs(x) > 0.22 ? (Math.abs(x) > 0.55 ? Math.sign(x) : x) : 0; touch.y = Math.abs(y) > 0.45 ? -y : 0;
        };
        const end = e => { if (e.pointerId !== id) return; id = null; touch.x = touch.y = 0; nub.style.transform = st.style.transform = ''; st.classList.remove('on'); };
        zone.addEventListener('pointerdown', e => {
          if (id !== null) return;
          id = e.pointerId; try { zone.setPointerCapture(id); } catch (er) {}
          st.style.transform = ''; const b = st.getBoundingClientRect(), v = box.getBoundingClientRect(), r = b.width / 2;
          c = [Math.max(v.left + r * 0.8, e.clientX), Math.min(v.bottom - r * 0.8, e.clientY)];
          st.style.transform = `translate(${c[0] - b.left - r}px,${c[1] - b.top - r}px)`; st.classList.add('on');
          mv(e); e.preventDefault(); S.wake();
        });
        zone.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('contextmenu', no);
        for (const [b, k] of [[J, 'j'], [R, 'b']]) {
          b.addEventListener('pointerdown', e => { touch[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); S.wake(); });
          for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { touch[k] = false; b.classList.remove('on'); });
          b.addEventListener('contextmenu', no);
        }
      },
      // для проверок: руками программы, без окна
      _pad(x, y, j, b){ touch.x = x; touch.y = y; touch.j = !!j; touch.b = !!b; }, _step(dt){ if (F.playing) pad(); paint(dt); },
      dispose(){
        if (dead) return; if (F.shared) { try { F.stop(); } catch (e) {} }
        dead = true; cancelAnimationFrame(raf); ro?.disconnect(); S.close();
        for (const [n, f] of [['keydown', kd], ['keyup', ku], ['blur', blur], ['keydown', sp], ['keyup', sp], ['pointerdown', first], ['keydown', first]]) window.removeEventListener(n, f);
        for (const [n, f] of [['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['pointerleave', pl], ['wheel', wh], ['contextmenu', no], ['webglcontextlost', lost], ['webglcontextrestored', back]]) canvas.removeEventListener(n, f);
        P?.close(); const x = P?.gl.getExtension('WEBGL_lose_context'); P = null; try { x?.loseContext(); } catch (e) {}
      },
    });
    return F;
  }
  window.D37Flat = { open, program };
})();
