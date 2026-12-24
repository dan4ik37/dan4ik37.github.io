// ═══════════════════════════════════════
//  НАСТОЯЩИЕ ЗВУКИ ИГР САЙТА — записи вместо звуков, сделанных кодом (владелец 25.12: «звуки исправить не кодом»)
// ═══════════════════════════════════════
// Один файл sounds/real.mp3 на все звуки; таблица имя → [начало с, длина с, громкость, петля] — из scripts/real-sounds.py.
// Чьи записи и по каким лицензиям — sounds/SOURCES.md. Файл берётся один раз, при первом звуке; пока его нет — тишина, а не писк.
// D37Real.buffer(ctx, имя) → AudioBuffer | null;  D37Real.play(ctx, имя, громкость, скорость);  D37Real.has(имя)
(() => {
  const T = /*table*/{"ui_tick":[0.1,0.04,0.329],"ui_move":[0.24,0.05,0.425],"ui_ok":[0.39,0.0428,0.538],"ui_bad":[0.5328,0.4,0.434],"ui_win":[1.0328,0.68,0.478],"jump":[1.8128,0.3,0.29],"land":[2.2128,0.33,0.521],"roll":[2.6428,0.375,0.405],"grip":[3.1178,0.3,0.26],"scuff":[3.5178,0.4,1.135],"door_wood_open":[4.0178,0.5,0.495],"door_wood_close":[4.6178,0.4286,0.564],"door_metal_open":[5.1464,0.6,0.51],"door_metal_close":[5.1464,0.6,0.702],"build_wood":[5.8464,0.5555,0.872],"build_metal":[5.1464,0.6,0.638],"hit":[6.5019,0.1636,0.637],"break":[6.7655,1.0,0.834],"glass":[7.8655,0.33,1.089],"pickup":[1.8128,0.3,0.465],"keypad":[0.24,0.05,0.567],"buzz":[0.5328,0.4,0.434],"coin":[8.2955,0.6,0.506],"click":[0.1,0.04,0.395],"ph_pocket":[1.8128,0.3,0.29],"ph_tap":[0.1,0.04,0.395],"ph_shutter":[0.24,0.05,0.567],"wx_thunder":[8.9955,5.0,0.776],"fw_launch":[14.0955,0.26,0.623],"fw_boom":[14.4555,1.7,0.767],"fw_crackle":[16.2555,1.4,0.434],"flint_strike":[17.7555,0.26,1.104],"fire_ignite":[18.1155,0.6667,0.77],"fire_out":[18.8822,1.2,0.408],"whoosh":[14.0955,0.26,0.779],"arrow":[14.0955,0.26,0.468],"shot":[20.1822,0.24,0.889],"amb_fire":[20.5222,5.0,0.262,1],"fire_roar":[20.5222,5.0,0.393,1],"amb_rain":[25.6222,5.0,0.316,1],"amb_wind":[30.7222,6.0,0.182,1],"amb_water":[36.8222,5.0,0.289,1],"amb_magic":[41.9222,5.0,0.093,1],"veh_car":[47.0222,2.2667,0.298,1],"veh_boat":[49.3889,1.6666,0.309,1],"veh_rotor":[49.3889,1.6666,0.353,1],"veh_prop":[49.3889,1.6666,0.309,1],"step_carpet0":[51.1555,0.3428,0.227],"step_carpet1":[51.5983,0.3428,0.233],"step_carpet2":[52.0412,0.3428,0.191],"step_concrete0":[52.484,0.26,0.661],"step_concrete1":[52.844,0.26,0.65],"step_concrete2":[53.204,0.2727,0.524],"step_tile0":[52.484,0.26,0.587],"step_tile1":[52.844,0.26,0.578],"step_tile2":[53.204,0.2727,0.466],"step_metal0":[52.484,0.26,0.587],"step_metal1":[52.844,0.26,0.578],"step_metal2":[53.204,0.2727,0.466],"step_water0":[53.5767,0.42,0.462],"step_water1":[54.0968,0.42,0.633],"step_water2":[54.6168,0.45,0.419],"step_wood0":[55.1668,0.42,0.367],"step_wood1":[55.6868,0.4667,0.32],"step_wood2":[56.2534,0.375,0.527],"step_grass0":[51.1555,0.3428,0.409],"step_grass1":[51.5983,0.3428,0.42],"step_grass2":[52.0412,0.3428,0.344]}/*end*/;
  const URL_ = 'sounds/real.mp3?v=1';
  let whole = null, asked = null, triedAt = 0;
  const cut = new Map();
  function load(ctx){
    if (whole || asked || (triedAt && Date.now() - triedAt < 15000)) return;
    triedAt = Date.now();
    asked = fetch(URL_).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))
      .then(b => new Promise((ok, no) => { const p = ctx.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
      .then(b => { whole = b; }).catch(() => {}).then(() => { asked = null; });
  }
  function buffer(ctx, name){
    const t = T[name];
    if (!ctx || !t) return null;
    if (!whole) { load(ctx); return null; }
    if (cut.has(name)) return cut.get(name);
    const sr = whole.sampleRate, all = whole.getChannelData(0), a = Math.floor(t[0] * sr), n = Math.min(Math.floor(t[1] * sr), all.length - a), k = t[2];
    if (n < 16) return null;
    // петля: конец перетекает в начало (иначе щелчок на стыке)
    const x = t[3] ? Math.floor(Math.min(.4, t[1] / 4) * sr) : 0, m = n - x, b = ctx.createBuffer(1, m, sr), d = b.getChannelData(0);
    for (let i = 0; i < m; i++) d[i] = all[a + i] * k;
    for (let i = 0; i < x; i++) { const u = i / x; d[i] = (all[a + i] * Math.sqrt(u) + all[a + m + i] * Math.sqrt(1 - u)) * k; }
    cut.set(name, b);
    return b;
  }
  function play(ctx, name, vol, rate){
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const b = buffer(ctx, name); if (!b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = Math.max(.5, Math.min(2, rate || 1)); g.gain.value = vol ?? 1;
    s.connect(g); g.connect(ctx.destination); s.start();
  }
  window.D37Real = { has: n => !!T[n], buffer, play, load, names: () => Object.keys(T) };
})();
