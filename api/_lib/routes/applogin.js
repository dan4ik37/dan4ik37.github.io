// Вход в лаунчер тем же аккаунтом, что на сайте → api/pages.js?page=applogin. Пароль через лаунчер не проходит, SQL не нужен.
//   лаунчер: секрет f (32 байта) только у него → открывает /hub/launcher?lc=<base64url(SHA-256(f))>&lp=<порт на этом же ПК>
//   страница (js/features/launcher-login.js): человек вошёл и САМ нажал «Войти в лаунчер»
//   POST ?a=give {c} + Bearer  → { k } — шифрованный пропуск: один раз, 3 минуты, откроется только тому, у кого f
//   страница уходит на http://127.0.0.1:<lp>/?k=… (телефон — d37launcher://login?k=…): адрес всегда этого же устройства
//   POST ?a=take {k, f}        → сеанс { access_token, refresh_token, expires_in, id, nick, avatar }
//   POST ?a=more {r}           → продлить сеанс;   POST ?a=out + Bearer → закончить только этот сеанс
import { config, safeEq, shaB64, shaHex, seal, unseal, userFromBearer, sqlReady, onceUse, adminGetUser, adminMagicHash, TTL } from '../social.js';
import { sbSelect, timedFetch } from '../store.js';

const C_RE = /^[A-Za-z0-9_-]{43}$/;
const base = () => String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const key = () => String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.end(JSON.stringify(obj));
}
async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let s = typeof req.body === 'string' ? req.body : '';
  if (!s && typeof req.on === 'function') s = await new Promise(done => {
    let t = '', n = 0;
    req.on('data', d => { n += d.length; if (n <= 16384) t += d; });
    req.on('end', () => done(n <= 16384 ? t : ''));
    req.on('error', () => done(''));
  });
  try { const o = s ? JSON.parse(s) : {}; return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
}
async function auth(path, body, bearer) {
  const r = await timedFetch(`${base()}/auth/v1${path}`, { method: 'POST', headers: { apikey: key(), 'Content-Type': 'application/json', ...(bearer ? { Authorization: bearer } : {}) },
    body: JSON.stringify(body) }, { timeoutMs: 8000, retries: 0 });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { status: r.status, j };
}
async function session(j) {
  const id = j?.user?.id;
  if (!j?.access_token || !j?.refresh_token || !id) return null;
  let p = null;
  try { p = (await sbSelect('profiles', `id=eq.${encodeURIComponent(id)}&select=nick,avatar_url&limit=1`))?.[0]; } catch (e) {}
  return { ok: true, access_token: j.access_token, refresh_token: j.refresh_token, expires_in: +j.expires_in || 3600, id, nick: String(p?.nick || ''), avatar: String(p?.avatar_url || '') };
}

export default async function applogin(req, res) {
  const c = config(), a = String((req.query || {}).a || ''), h = req.headers || {};
  if (req.method !== 'POST' || !/^application\/json\b/i.test(String(h['content-type'] || ''))) return send(res, 403, { ok: false, reason: 'bad' });
  const o = String(h.origin || '');
  // пропуск просит только своя страница; остальное — программа (у неё Origin нет): чужой сайт не пройдёт
  if (a === 'give' ? o !== c.site : o) return send(res, 403, { ok: false, reason: 'bad' });
  try {
    if (!c.store || !(await sqlReady())) return send(res, 200, { ok: false, reason: 'off' });
    const b = await readBody(req);
    if (a === 'give') {
      if (!C_RE.test(String(b.c || ''))) return send(res, 200, { ok: false, reason: 'bad' });
      const who = await userFromBearer(req);
      if (!who) return send(res, 401, { ok: false, reason: 'auth' });
      return send(res, 200, { ok: true, k: seal(c, { u: who.id, b: b.c, w: 'app', e: Date.now() / 1000 + TTL.HANDOFF_TTL }) });
    }
    if (a === 'take') {
      const k = String(b.k || ''), f = String(b.f || ''), t = unseal(c, k);
      if (!t || t.w !== 'app') return send(res, 200, { ok: false, reason: 'expired' });
      if (!f || f.length > 100 || !safeEq(shaB64(f), t.b)) return send(res, 200, { ok: false, reason: 'other' });
      if (!(await onceUse('ap:' + shaHex(k), 900))) return send(res, 200, { ok: false, reason: 'used' });
      const email = (await adminGetUser(t.u))?.email;
      if (!email) return send(res, 200, { ok: false, reason: 'auth' });
      const s = await session((await auth('/verify', { type: 'magiclink', token_hash: await adminMagicHash(email) })).j);
      return send(res, 200, s || { ok: false, reason: 'server' });
    }
    if (a === 'more') {
      const r = String(b.r || '');
      if (!r || r.length > 512) return send(res, 200, { ok: false, reason: 'auth' });
      const x = await auth('/token?grant_type=refresh_token', { refresh_token: r });
      const s = x.status === 200 ? await session(x.j) : null;
      // «выйди» — только когда сам вход отказал; сервер занят или нет связи — сеанс цел
      return send(res, 200, s || { ok: false, reason: x.status >= 400 && x.status < 500 && x.status !== 429 ? 'auth' : 'server' });
    }
    if (a === 'out') {
      const t = String(h.authorization || '');
      if (/^Bearer [\w.-]{20,8192}$/.test(t)) await auth('/logout?scope=local', {}, t);
      return send(res, 200, { ok: true });
    }
  } catch (e) {
    console.error('[applogin]', a, String(e?.message || e).slice(0, 160));
    return send(res, 500, { ok: false, reason: 'server' });
  }
  return send(res, 404, { ok: false, reason: 'not_found' });
}
