// site-local.mjs — the whole site on this PC, server pages included (docs/SITE_NEXT.md). No packages, Node 20+.
//   node scripts/site-local.mjs [port] [--root <folder of another checkout>]      →  http://localhost:5600/
// Order as on Vercel: redirects → file → rewrites → 404.html; headers from vercel.json. Rewrites into /api/* run the real functions
// of api/ (scripts/serve.py answers 404 there).
// SAFE BY DESIGN: a function may only READ the outside world. Every request that is not GET / HEAD is refused here (the page gets an
// empty answer), and secrets of the environment are dropped before the functions load, so nothing can reach the production database.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const DROP = /^(SUPABASE_|DA_|VAPID_|CRON_|TIPTOP_|FREEDOM_|KASPI_|CF_TURN|YT_API)/;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webm': 'video/webm', '.mp4': 'video/mp4', '.xml': 'application/xml; charset=utf-8' };

// Vercel path pattern (path-to-regexp subset used in vercel.json) → RegExp with named groups
export function compile(src) {
  let out = '', i = 0;
  while (i < src.length) {
    if (src[i] === '/' && src[i + 1] === ':' || src[i] === ':') {
      const slash = src[i] === '/';
      let j = i + (slash ? 2 : 1), name = '';
      while (/\w/.test(src[j] || '')) name += src[j++];
      let rx = '[^/]+';
      if (src[j] === '(') {                                   // own pattern, brackets may nest
        let d = 0, k = j;
        do { if (src[k] === '(') d++; if (src[k] === ')') d--; k++; } while (d);
        rx = src.slice(j + 1, k - 1); j = k;
      }
      const mod = /[*+?]/.test(src[j] || '') ? src[j++] : '';
      const s = slash ? '/' : '';
      out += mod === '*' ? `(?:${s}(?<${name}>.*))?` : mod === '+' ? `${s}(?<${name}>.+)` : mod === '?' ? `(?:${s}(?<${name}>${rx}))?` : `${s}(?<${name}>${rx})`;
      i = j;
    } else if (src[i] === '(') {
      let d = 0, k = i;
      do { if (src[k] === '(') d++; if (src[k] === ')') d--; k++; } while (d);
      out += src.slice(i, k); i = k;
    } else out += src[i++].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + out + '$');
}
const fill = (dest, m) => dest.replace(/:([A-Za-z_]\w*)[*+?]?/g, (_, n) => encodeURI(m.groups?.[n] || ''));

export async function makeSite(root = path.join(here, '..')) {
  root = path.resolve(root);
  for (const k of Object.keys(process.env)) if (DROP.test(k)) delete process.env[k];
  const VJ = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const RED = (VJ.redirects || []).filter(r => !r.has).map(r => ({ rx: compile(r.source), to: r.destination, code: r.permanent === false ? 307 : 308 }));
  const REW = (VJ.rewrites || []).filter(r => !r.has).map(r => ({ rx: compile(r.source), to: r.destination }));
  const HDR = (VJ.headers || []).map(h => ({ rx: compile(h.source), hs: h.headers }));
  const fileOf = p => {
    let f; try { f = path.normalize(path.join(root, decodeURIComponent(p))); } catch (e) { return ''; }
    if (!f.startsWith(root) || /[\\/]\.git([\\/]|$)/.test(f)) return '';
    try { return fs.statSync(f).isFile() ? f : ''; } catch (e) { return ''; }
  };
  // what an address leads to: { kind: 'redirect' | 'file' | 'api' | '404', … }
  function resolve(p) {
    if (p !== '/' && p.endsWith('/') && VJ.trailingSlash === false) return { kind: 'redirect', to: p.replace(/\/+$/, ''), code: 308 };
    for (const r of RED) { const m = r.rx.exec(p); if (m) return { kind: 'redirect', to: fill(r.to, m), code: r.code }; }
    if (p === '/') return { kind: 'file', file: fileOf('/index.html') };
    if (!p.startsWith('/api/')) { const f = fileOf(p); if (f) return { kind: 'file', file: f }; }
    else if (fileOf(p + '.js')) return { kind: 'api', fn: p, query: {} };
    for (const r of REW) {
      const m = r.rx.exec(p); if (!m) continue;
      const [to, q] = fill(r.to, m).split('?');
      if (to.startsWith('/api/')) return { kind: 'api', fn: to, query: Object.fromEntries(new URLSearchParams(q || '')) };
      const f = fileOf(to); if (f) return { kind: 'file', file: f };
    }
    return { kind: '404' };
  }
  // functions read only
  const realFetch = globalThis.fetch;
  globalThis.fetch = (u, o = {}) => {
    const m = String(o.method || (u && u.method) || 'GET').toUpperCase();
    if (m !== 'GET' && m !== 'HEAD') return Promise.resolve(new Response('null', { status: 200, headers: { 'content-type': 'application/json' } }));
    return realFetch(u, o);
  };
  const fns = new Map();
  const load = fn => { if (!fns.has(fn)) fns.set(fn, import(pathToFileURL(path.join(root, fn + '.js')).href).then(m => m.default)); return fns.get(fn); };

  async function runApi(fn, query, req) {
    const h = await load(fn);
    return new Promise((done, fail) => {
      const head = {}; let status = 200;
      const end = body => done({ status, head, body: body == null ? '' : body });
      const res = {
        setHeader(k, v) { head[k.toLowerCase()] = v; return res; }, getHeader: k => head[k.toLowerCase()], removeHeader(k) { delete head[k.toLowerCase()]; return res; },
        status(c) { status = c; return res; }, writeHead(c, h2) { status = c; for (const k in h2 || {}) head[k.toLowerCase()] = h2[k]; return res; },
        send(b) { if (typeof b === 'object' && !Buffer.isBuffer(b)) return res.json(b); if (!head['content-type']) head['content-type'] = 'text/html; charset=utf-8'; end(b); return res; },
        json(b) { head['content-type'] = 'application/json; charset=utf-8'; end(JSON.stringify(b)); return res; },
        redirect(c, to) { if (typeof c === 'string') { to = c; c = 307; } status = c; head.location = to; end(''); return res; },
        end(b) { end(b); return res; }, get statusCode() { return status; }, set statusCode(c) { status = c; },
      };
      Promise.resolve(h({ method: req.method || 'GET', headers: req.headers || {}, query, url: req.url, body: undefined, socket: {} }, res)).catch(fail);
    });
  }
  // one page without a network socket — also used by tests: { status, head, body }
  async function get(url, req = {}) {
    const u = new URL(url, 'http://localhost');
    const r = resolve(u.pathname);
    const q = Object.fromEntries(u.searchParams);
    if (r.kind === 'redirect') return { status: r.code, head: { location: r.to + u.search }, body: '' };
    if (r.kind === 'file') return { status: 200, head: { 'content-type': TYPES[path.extname(r.file).toLowerCase()] || 'application/octet-stream' }, body: fs.readFileSync(r.file) };
    if (r.kind === 'api') {
      try { return await runApi(r.fn, { ...q, ...r.query }, { method: 'GET', headers: { host: 'localhost' }, url, ...req }); }
      catch (e) { return { status: 500, head: { 'content-type': 'text/plain; charset=utf-8' }, body: String(e && e.stack || e) }; }
    }
    const f404 = fileOf('/404.html');
    return { status: 404, head: { 'content-type': 'text/html; charset=utf-8' }, body: f404 ? fs.readFileSync(f404) : '404' };
  }
  return { root, resolve, get, headersFor: p => HDR.filter(h => h.rx.test(p)).flatMap(h => h.hs) };
}

export async function serve(port = 5600, root) {
  const site = await makeSite(root);
  const srv = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://localhost');
    let r;
    if (req.method !== 'GET' && req.method !== 'HEAD') r = { status: 405, head: {}, body: '' };
    else r = await site.get(req.url, { method: req.method, headers: req.headers });
    res.statusCode = r.status;
    for (const h of site.headersFor(u.pathname)) res.setHeader(h.key, h.value);
    for (const k in r.head) res.setHeader(k, r.head[k]);
    res.setHeader('Cache-Control', 'no-cache');
    res.end(req.method === 'HEAD' ? '' : r.body);
  });
  await new Promise(ok => srv.listen(port, ok));
  return { site, srv, port: srv.address().port };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), i = a.indexOf('--root');
  const { site, port } = await serve(+(a.find(x => /^\d+$/.test(x)) || 5600), i >= 0 ? a[i + 1] : undefined);
  console.log(`site-local: http://localhost:${port}/  (${site.root}) — server pages work, writes are refused`);
}
