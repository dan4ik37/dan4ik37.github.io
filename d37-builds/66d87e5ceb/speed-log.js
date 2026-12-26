// speed-log.js — the page's own speed record (R-LATE-1222-03). Every play counts its frames in a fixed table (no growth, no
// allocation per frame) and keeps ONE short record of itself in this browser (localStorage «d37.speed», the last 20 plays).
// NOTHING IS SENT ANYWHERE from here. Sending it would need the site's privacy text first.
// Read it: window.__d37speed() (newest first). The native twin with the same numbers: crates/d37-fps.
const KEY = 'd37.speed', KEEP = 20, LOADING_MS = 5000, MIN_FRAMES = 300;

// 2^-4 .. 2^12 ms, 128 bins per doubling (each under 0.8 % wide), the same table as d37-fps `Meter`
const BINS = 16 * 128, FIRST = (127 - 4) << 7;
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
const bin = (ms) => { f32[0] = ms; return Math.max(0, Math.min(BINS - 1, (u32[0] >>> 16) - FIRST)); };

export class SpeedLog {
  constructor() { this.n = new Uint32Array(BINS); this.sum = new Float64Array(BINS); this.frames = 0; this.leftOut = 0; this.ms = 0; this.max = 0; this.at0 = 0; }

  /// a frame came `ms` after the one before it; `count` false = left out (hidden page, paused, loading)
  frame(now, ms, count) {
    if (!this.at0) this.at0 = now;
    if (!count || !(ms > 0) || now - this.at0 < LOADING_MS) { this.leftOut++; return; }
    const k = bin(ms);
    this.n[k]++; this.sum[k] += ms; this.frames++; this.ms += ms;
    if (ms > this.max) this.max = ms;
  }

  quantile(q) {
    const want = Math.min(this.frames, Math.max(1, Math.ceil(this.frames * q)));
    for (let k = 0, seen = 0; k < BINS; k++) { seen += this.n[k]; if (seen >= want && this.n[k]) return this.sum[k] / this.n[k]; }
    return this.max;
  }

  /// the frame rate of the slowest 1 % of the frames
  low1() {
    const want = Math.max(1, Math.floor(this.frames / 100));
    let left = want, ms = 0;
    for (let k = BINS - 1; k >= 0 && left > 0; k--) if (this.n[k]) { const take = Math.min(left, this.n[k]); ms += this.sum[k] / this.n[k] * take; left -= take; }
    return ms > 0 ? 1000 * (want - left) / ms : 0;
  }

  /// the record in the ledger's own words (`d37_fps::Rec`), or null when the play was too short
  record(info) {
    if (this.frames < MIN_FRAMES) return null;
    const r = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
    return Object.assign({ v: 1, kind: 'web', t: new Date().toISOString().slice(0, 19) + 'Z', free_play: true, secs: r(this.ms / 1000), frames: this.frames, left_out: this.leftOut,
      avg: r(1000 * this.frames / this.ms), low1: r(this.low1()), p50: r(this.quantile(0.5), 2), p99: r(this.quantile(0.99), 2), max: r(this.max) }, info);
  }

  /// put this play's record into the browser's list (one entry per play: `id`), newest first
  keep(id, info) {
    const rec = this.record(info);
    if (!rec) return false;
    try {
      const list = saved().filter((x) => x.id !== id);
      list.unshift(Object.assign({ id }, rec));
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, KEEP)));
      return true;
    } catch (e) { return false; /* storage off or full: the play goes on */ }
  }
}

export function saved() {
  try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
}
