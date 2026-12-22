// js/site/me.js — кто вошёл, для показа на любой странице: { nick, avatar, level } из localStorage d37_me или null.
// Это ТОЛЬКО для вида: ни токена, ни прав здесь нет, и доверять этой записи нельзя. Пишет её приложение при входе
// (js/features/global-auth.js), стирает при выходе. Ник — текстом, картинка — только https.
const KEY = 'd37_me';
export function me() {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!m || typeof m.nick !== 'string' || !m.nick.trim()) return null;
    return { nick: m.nick.slice(0, 40), avatar: /^https:\/\/[^\s"'<>\\]+$/.test(m.avatar || '') ? m.avatar : '', level: Number.isFinite(+m.level) ? +m.level : 0 };
  } catch (e) { return null; }
}
export function onMe(fn) {
  const run = () => fn(me());
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) run(); });
  addEventListener('d37:me', run);
  run();
}
