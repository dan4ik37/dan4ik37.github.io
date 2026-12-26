// 👥 Друзья и кто играет (js/features/people.js): страница /hub/people на ПК и телефоне, порядок списка, поиск, карточка чужого профиля.
// Настоящий Chrome, движок не грузится, друзья подставные, наружу ничего.   node scripts/people-e2e.cjs   (SHOTS=<папка> — картинки)
process.env.D37_BLOCK = [process.env.D37_BLOCK, '*supabase.co*', '*discord*', '*googlesyndication*', '*yandex*'].filter(Boolean).join(',');
const fs = require('fs'), path = require('path'), { rtHub, startSite, chrome, READY, sleep } = require('./t175-e2e.cjs');
const SHOTS = process.env.SHOTS || '', id = i => '00000000-0000-4000-8000-0000000001' + String(i).padStart(2, '0'), ME = '00000000-0000-4000-8000-000000000001';
let fails = 0, n = 0; const ok = (c, m, x) => { n++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 400))); if (!c) fails++; };
// [ник, где сейчас, дней назад играли, минут вместе, игра]
const F = [['Тимур', 'd:kolesoboy.HKQMNP.f.5.8', 0, 610, 'kolesoboy'], ['Алина', 'd:kolesoboy.HKQMNP.f.5.8', 1, 95, 'pzh2'], ['Санжар', 'd:klet2.ABCDEF.f.16.16', 4, 1240, 'klet2'], ['Мира', 'site', 0, 35, 'kolesoboy'], ['Костя', '', 12, 180, 'klet2'],
  ['Арсен', 'g:chess', -1, 0, ''], ['<b>Злой</b>', '', -1, 0, ''], ['Ваня', '', -1, 0, ''], ['Лиза', 'site', 2, 60, 'klet2'], ['Борис', '', -1, 0, '']];
const LOGIN = `(() => { const F = ${JSON.stringify(F)}, ids = F.map((x, i) => '00000000-0000-4000-8000-0000000001' + String(i).padStart(2, '0')), p = D37Phone, m = {};
  currentUser = { id: '${ME}' }; currentProfile = { id: '${ME}', nick: 'Денчик' }; p.me = () => '${ME}'; p.friends = async () => ({ list: ids, incoming: [] }); p.prof = u => { const i = ids.indexOf(u); return i < 0 ? null : { id: u, nick: F[i][0] }; };
  p.friendStatus = async l => new Map(l.map(u => [u, F[ids.indexOf(u)]]).filter(x => x[1] && x[1][1]).map(([u, x]) => [u, { online: true, a: p.actParse(x[1]) }]));
  if (window.D37Age) { D37Age.contacts = async () => new Map([[ids[7], 'chat']]); D37Age.friendBlock = async () => null; }
  F.forEach((x, i) => { if (x[2] >= 0) m[ids[i]] = { t: Date.now() - x[2] * 864e5, min: x[3], g: { [x[4]]: x[3] } }; }); localStorage.setItem('d37_mates_${ME}', JSON.stringify(m));
  dispatchEvent(new Event('d37:auth')); return true; })()`;
(async () => {
  const site = await startSite(rtHub());
  try {
    for (const [name, phone, theme] of [['ПК', false, 'dark'], ['телефон', true, 'dark'], ['ПК-день', false, 'light']]) {
      console.log('— ' + name);
      const p = await chrome({ phone, theme, adult: true, uid: ME });
      const shot = async s => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name + '-' + s + '.png'), Buffer.from((await p.send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
      const nicks = () => p.ev(`[...document.querySelectorAll('.pl-list .ent-nick')].map(x => x.textContent)`), press = t => p.ev(`([...document.querySelectorAll('.pl-tabs button')].find(b => b.textContent === ${JSON.stringify(t)}).click(), 1)`);
      try {
        if (!phone) await p.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
        await p.send('Page.navigate', { url: site.base + '/hub/people' }); await p.until(READY, 60000);
        ok(await p.until(`/Войти в аккаунт/.test((document.querySelector('.pl') || {}).innerText || '')`), 'гость: просит войти'); ok(await p.ev(`(() => { const b = [...document.querySelectorAll('.pl-guest button')].find(x => /Войти в аккаунт/.test(x.innerText)), r = b && b.getBoundingClientRect(); let hit = 0; const was = window.openGlobalAuth; window.openGlobalAuth = () => { hit = 1; }; if (b) b.click(); window.openGlobalAuth = was; return !!hit && r.bottom < innerHeight && /Режим стримера/.test(document.querySelector('.pl-guest').innerText); })()`), 'гость: «Войти в аккаунт» сразу на экране и работает, режим стримера назван'); await sleep(1200); await shot('гость');
        await p.ev(LOGIN); ok(await p.until(`document.querySelectorAll('.pl-card').length === 4`), 'сейчас играют четверо', await p.ev(`(document.querySelector('.ent-ppl') || document.body).innerText.slice(0, 300)`));
        ok(await p.ev(`/Тимур[^]*Колесобой, 5 из 8[^]*Войти/.test(document.querySelector('.pl-cards').innerText) && document.querySelector('.pl-card a').getAttribute('href') === '/hub/play/kolesoboy/HKQMNP' && /Мест нет/.test(document.querySelector('.pl-cards').innerText)`), 'карточка: игра, места, «Войти»; в полную войти нельзя', await p.ev(`document.querySelector('.pl-cards').innerText`));
        ok(await p.ev(`!document.querySelector('.pl b b') && [...document.querySelectorAll('.pl .ent-nick')].some(x => x.textContent === '<b>Злой</b>')`), 'чужой ник показан текстом');
        await press('Недавние'); let l = await nicks(); ok(l[2] === 'Алина' && new Set(l.slice(0, 2)).has('Мира') && l[5] === 'Костя', 'недавние', l); await sleep(1200); await shot('друзья');
        await press('Чаще вместе'); l = await nicks(); ok(l.slice(0, 3).join() === 'Санжар,Тимур,Костя', 'с кем чаще', l);
        await press('По играм'); ok(await p.ev(`(() => { const t = [...document.querySelectorAll('.pl-g')].map(x => x.textContent); return t[0] === 'Колесобой' && t.includes('Клеточки') && t[t.length - 1] === 'Ещё не играли вместе'; })()`), 'по играм', await p.ev(`[...document.querySelectorAll('.pl-g')].map(x => x.textContent)`)); await shot('по-играм');
        await press('По алфавиту'); l = await nicks(); ok(l.indexOf('Алина') < l.indexOf('Арсен') && l.indexOf('Арсен') < l.indexOf('Борис') && l.indexOf('Санжар') < l.indexOf('Тимур'), 'по алфавиту', l);
        await p.ev(`(() => { const i = document.querySelector('.pl-find'); i.value = 'тим'; i.dispatchEvent(new Event('input')); return 1; })()`); ok((await nicks()).join() === 'Тимур', 'поиск');
        ok(await p.ev(`document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('.pl-tabs button, .pl-find, .pl-list .ent-fr')].every(x => x.getBoundingClientRect().right <= innerWidth)`), 'страница не шире экрана');
        // тот же список в своём профиле и карточка чужого
        await p.ev(`(() => { const x = document.createElement('div'); x.id = 'probe'; x.style.cssText = 'position:fixed;inset:80px auto auto 20px;width:min(560px,calc(100vw - 40px));z-index:9999;padding:16px;background:var(--n-bg)'; document.body.append(x);
          return D37Phone.friendStatus(['${id(0)}']).then(m => { x.append(D37People.nowCard('${id(0)}', m.get('${id(0)}'), null)); return 1; }); })()`);
        ok(await p.ev(`/Играет сейчас[^]*Колесобой[^]*5 из 8[^]*Войти[^]*Вместе 10 ч 10 мин[^]*сегодня|только что/.test(document.querySelector('#probe').innerText)`), 'чужой профиль: во что играет и сколько играли вместе', await p.ev(`document.querySelector('#probe').innerText`)); await sleep(600); await shot('карточка');
        // режим стримера: наружу другой ник и номер, друзья узнают по своей строке «где я»
        await p.ev(`(document.querySelector('#probe').remove(), D37Streamer.set({ on: true }), 1)`); ok(await p.until(`!!document.querySelector('.str-n input') && document.querySelector('.pl-who h1').textContent === D37Streamer.nick()`), 'режим стримера: свой ник для чужих на экране');
        ok(await p.ev(`(() => { const u = D37JoinP2P.pubInfo().uid, a = D37Phone.activity(), pr = D37Phone.actCode(a), pub = D37Phone.actCode(a, 'pub'), m = D37Phone.actParse(pr).m; return u !== '${ME}' && u === m && pub === '' && !pr.includes('${ME}') && D37Streamer.nick() !== 'Денчик' && !/ДЕ/.test(document.querySelector('.pl-who .ent-av').textContent); })()`), 'режим стримера: номера и ника в исходящем нет', await p.ev(`[D37JoinP2P.pubInfo(), D37Phone.actCode(D37Phone.activity())]`));
        ok(await p.ev(`(async () => { const x = '11111111-2222-4333-8444-555555555555', was = D37Phone.friendStatus; const no = await D37JoinP2P.judge({ uid: x }, 'friends', false); D37Phone.friendStatus = async () => new Map([['${id(3)}', { online: true, a: D37Phone.actParse('site|m:' + x) }]]); const yes = await D37JoinP2P.judge({ uid: x }, 'friends', false); D37Phone.friendStatus = was; return no === 'friends' && yes === ''; })()`), 'друга в режиме стримера комната «только друзья» впускает, чужого с подменой нет');
        ok(await p.ev(`(() => { const m = onlineMeta(), t = JSON.stringify(m); return m.nick === 'Гость' && !m.u && !t.includes('${ME}') && !t.includes(currentProfile.nick); })()`), 'режим стримера: в списке «В сети» он гость', await p.ev('JSON.stringify(onlineMeta())'));
        ok(await p.ev(`(async () => { if (!window.GameRoom) await new Promise((r, j) => { const e = document.createElement('script'); e.src = '/js/games/room.js'; e.onload = r; e.onerror = j; document.head.append(e); }); return GameRoom.nick() === D37Streamer.nick(); })()`), 'режим стримера: в старых играх тоже ник-подмена');
        await sleep(400); await shot('стример'); await p.ev(`(D37Streamer.set({ on: false }), 1)`); ok(await p.ev(`D37JoinP2P.pubInfo().uid === '${ME}' && D37Phone.activity().m === undefined`), 'выключил: всё как было');
        ok(!p.errs.length, 'без ошибок страницы', p.errs.slice(0, 3));
      } finally { await p.close(); }
    }
  } catch (e) { ok(false, 'прогон дошёл до конца', String(e && e.stack || e)); } finally { site.stop(); }
  console.log(`people-e2e: ${n - fails} из ${n}`); process.exit(fails ? 1 : 0);
})();
