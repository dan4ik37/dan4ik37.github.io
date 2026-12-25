// The card of a planet for a menu (the engine's own generator: crates/d37-globe). No game, no world, no WebGL here.
//   const G = await D37Globe.open('/…/globe.wasm');
//   const job = G.planet_card('cold', 4242, { w: 256, onMap(m) {} });   kind: any | ocean | temperate | cold | arid
//   job.card = { profile, radius_km, gravity, day_s, tilt_deg, temp, air: { colour, haze, height }, moon } at once;
//   onMap is called with a small sheet first (64 x 32), then with the whole one; await job.ready = the last of them; job.stop().
//   m = { w, h, ground, more, card }: ground = RGBA with water and ice painted; more = R open water, G clouds, B height over the sea;
//   both opaque, row 0 = north, the left edge = longitude -180 (they lie on THREE.SphereGeometry as they are);
//   m.card has besides: sea, ice, clouds = shares of the ball.
// Open the world by card.profile: it is this very planet.
(() => {
  const KINDS = ['any', 'ocean', 'temperate', 'cold', 'arid'];
  const SLICE = 6;   // ms of a frame
  async function open(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('globe ' + r.status);
    const x = (await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports;
    const text = id => { const n = x.gl_text(id); return new TextDecoder().decode(new Uint8Array(x.memory.buffer, x.gl_out(), n)); };
    const begin = (kind, seed, w) => {
      const id = x.gl_open(KINDS.indexOf(kind) >>> 0, seed | 0, w);
      if (id < 0) throw new Error(text(-1));
      return id;
    };
    function planet_card(kind, seed, { w = 256, onMap } = {}) {
      const sizes = w > 64 ? [64, w] : [w];
      let id = begin(kind, seed, sizes[0]), stopped = false;
      const card = JSON.parse(text(id));
      const breath = () => new Promise(f => setTimeout(f, 0));
      const ready = (async () => {
        let m = null;
        for (const [k, size] of sizes.entries()) {
          await breath();
          if (stopped) break;
          if (k) id = begin(kind, seed, size);
          for (;;) {
            const t = performance.now();
            let all = 0;
            while (!(all = x.gl_step(id, 64)) && performance.now() - t < SLICE);
            if (all) break;
            await breath();
            if (stopped) break;
          }
          if (!stopped) {
            const h = size / 2, take = i => new Uint8ClampedArray(x.memory.buffer, x.gl_sheet(id, i), size * h * 4).slice();
            m = { w: size, h, ground: take(0), more: take(1), card: JSON.parse(text(id)) };
          }
          x.gl_close(id);
          id = -1;
          if (stopped) break;
          if (onMap) onMap(m);
        }
        if (id >= 0) x.gl_close(id);
        return stopped ? null : m;
      })();
      return { card, ready, stop() { stopped = true; } };
    }
    return { planet_card, KINDS };
  }
  globalThis.D37Globe = { open };
})();
