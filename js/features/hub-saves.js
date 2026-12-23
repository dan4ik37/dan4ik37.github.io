// ═══════════════════════════════════════
//  🛟 КОПИИ СОХРАНЕНИЯ МИРА — кольцо до 5 штук на мир, «вернуть прошлое сохранение» («Fix first» 22.12.2026, GAME_FINISH online 12)
// ═══════════════════════════════════════
// Было: одна запись на мир. Испорченное сохранение движок отвергал, начинал пустой мир — и через минуту пустой мир писался поверх.
// Теперь (правила — здесь, запись и чтение — hub.js idbTx, всё одной транзакцией IndexedDB: или целиком, или никак):
//  • 'planet' (и другие слоты) — нынешнее сохранение, как раньше: старые записи и старые страницы его понимают;
//  • 'ring:<слот>' — список копий { id, at, gt, size, sum, cls, why, kept }, 'ring:<слот>:<id>' — сама копия { bytes, at, gt };
//  • cls 'auto' — сами, не чаще раза в 10 минут; лишние уходят так, чтобы остались свежая, около часа и старая (часы игры);
//  • cls 'pin' — перед тем, что меняет мир целиком (новый мир, «Начать заново», перелёт, облако, возврат копии): до 2, не вытесняются
//    автокопиями; третья вытесняет ту, где меньше всего наиграно (мир на 40 часов не пропадёт от трёх «Новых миров» подряд);
//  • cls 'bad' — испорченное или то, что движок не открыл: отдельно, до 3, никогда не затирается новым сохранением.
// Место кончилось — сначала уходят автокопии, новое сохранение важнее. Чужого текста нет, вывод — только textContent.
// Без этого файла hub.js работает как раньше (одна запись). Тест: node scripts/fix-first-test.cjs saves
(() => {
  const root = typeof window !== 'undefined' ? window : globalThis;
  if (root.D37HubSaves) return;
  const RULES = { total: 5, pin: 2, bad: 3, gap: 600000, firstGap: 120000, oldMs: 5 * 3600000 };
  const BEFORE_TRIP = 'cell-before-trip';   // копия мира клетки до перелёта (hub.js travelTo, старое имя) — показываем и её
  const idxKey = s => 'ring:' + s, copyKey = (s, id) => 'ring:' + s + ':' + id;
  const has = r => !!(r && r.bytes && r.bytes.length);
  const tail = b => Array.from(b.slice(-4)).join('.');   // контрольная сумма D37S — последние 4 байта: узнать ту же копию
  const list_ = v => (Array.isArray(v) ? v : []).filter(e => e && typeof e.id === 'string' && Number.isFinite(e.at) && /^(auto|pin|bad)$/.test(e.cls));

  // ── что убрать (чистая функция): list — копии с новой, now, gt — сколько наиграно сейчас ──
  function prune(list, now, gt, autoMax){
    const of = c => list.filter(e => e.cls === c);
    const drop = new Set();
    const bad = of('bad').sort((a, b) => b.kept - a.kept);
    bad.slice(RULES.bad).forEach(e => drop.add(e.id));
    let pins = of('pin').sort((a, b) => b.kept - a.kept);
    while (pins.length > RULES.pin) { const out = pins.slice(1).reduce((a, b) => ((+b.gt || 0) < (+a.gt || 0) ? b : a)); drop.add(out.id); pins = pins.filter(e => e !== out); }
    // насколько копия «давно»: по времени игры, если это тот же мир (наиграно меньше), иначе по часам
    const age = e => { const w = Math.max(0, now - e.at), g = ((+gt || 0) - (+e.gt || 0)) * 1000; return Math.max(RULES.gap, g > 0 ? Math.min(w, g) : w); };
    let autos = of('auto').sort((a, b) => b.at - a.at);
    const max = Math.min(autoMax, RULES.total - pins.length);
    while (autos.length > max) {
      let k = autos.length - 1;
      if (max > 1 && autos.length > 2 && age(autos[autos.length - 2]) < RULES.oldMs) {   // самая старая ещё нужна — убираем ту, у которой соседи ближе всего
        let best = Infinity;
        for (let i = 1; i < autos.length - 1; i++) { const r = age(autos[i + 1]) / age(autos[i - 1]); if (r < best) { best = r; k = i; } }
      }
      drop.add(autos[k].id); autos.splice(k, 1);
    }
    return drop;
  }

  // ═══ хранилище: tx(ключи, план) → { ok, mem } (hub.js idbTx), ok(bytes) — целое ли сохранение (hub.js okSave) ═══
  function make({ tx, ok }){
    // положить запись в копии; out — что записать этой транзакцией (null — удалить)
    function shelve(out, slot, list, rec, cls, why, now){
      const sum = tail(rec.bytes), at = Number.isFinite(rec.at) ? rec.at : now, gt = +rec.gt || 0;
      const same = list.find(e => e.at === at && e.size === rec.bytes.length && e.sum === sum);
      if (same) { if (same.cls === 'auto' && cls !== 'auto') Object.assign(same, { cls, why, kept: now }); return; }
      let id = Math.max(0, Math.round(at)).toString(36); while (list.some(e => e.id === id)) id += 'x';
      list.push({ id, at, gt, size: rec.bytes.length, sum, cls, why, kept: now });
      out.set(copyKey(slot, id), { bytes: rec.bytes, at, gt });
    }
    function done(out, slot, list, now, gt, autoMax){
      const drop = prune(list, now, gt, autoMax);
      for (const id of drop) out.set(copyKey(slot, id), null);
      out.set(idxKey(slot), list.filter(e => !drop.has(e.id)));
      return out;
    }
    const cloudOf = (head, dirty) => Object.assign({ on: false, ver: null }, head && head.cloud, { dirty });
    // нынешнее сохранение уходит в копии: испорченное — всегда, целое — по правилу. o.mine — время записи, которую эта вкладка сделала и
    // проверила сама: второй раз сумму всего файла не считаем (автосохранение идёт во время игры)
    function shelveHead(out, slot, list, head, o, now){
      if (!has(head)) return;
      if (!(o.mine && head.at === o.mine) && !ok(head.bytes)) { shelve(out, slot, list, head, 'bad', 'bad', now); return; }
      if (o.why) { shelve(out, slot, list, head, 'pin', o.why, now); return; }
      const good = list.filter(e => e.cls !== 'bad'), last = good.reduce((m, e) => Math.max(m, e.at), -Infinity), at = +head.at || 0;
      if (o.force || !good.length || at < last || at - last >= (o.first ? RULES.firstGap : RULES.gap)) shelve(out, slot, list, head, 'auto', 'auto', now);
    }

    // новое сохранение. o.mine — см. shelveHead; o.why — перед этим мир сменился целиком (прошлый — в копии 'pin'); o.first — первое за этот запуск.
    // Место кончилось — ещё две попытки: одна автокопия, потом ни одной. → { ok, mem, rec }
    async function put(slot, rec, o = {}){
      let r = null;
      for (const autoMax of [RULES.total, 1, 0]) {
        r = await tx([slot, idxKey(slot)], ([head, idx]) => {
          const out = new Map(), list = list_(idx), now = rec.at;
          shelveHead(out, slot, list, head, o, now);
          rec.cloud = cloudOf(head, true);
          if (o.why === 'new') rec.chosen = now; else if (head && head.chosen) rec.chosen = head.chosen;   // игрок сам выбрал этот мир — облако постарше его не заменит
          out.set(slot, rec);
          return done(out, slot, list, now, rec.gt, autoMax);
        });
        if (r.ok || r.mem) break;
      }
      return Object.assign({ rec }, r);
    }
    // записать готовую запись вместо нынешней (мир из облака); нынешняя — в копии
    const replace = (slot, rec, o = {}) => tx([slot, idxKey(slot)], ([head, idx]) => {
      const out = new Map(), list = list_(idx), now = Date.now();
      shelveHead(out, slot, list, head, Object.assign({ force: true }, o), now);
      out.set(slot, rec);
      return done(out, slot, list, now, rec.gt, RULES.total);
    });
    // положить в копии мир, который иначе пропал бы (вторая версия из облака)
    const stash = (slot, rec, why) => tx([idxKey(slot)], ([idx]) => {
      if (!has(rec) || !ok(rec.bytes)) return null;
      const out = new Map(), list = list_(idx), now = Date.now();
      shelve(out, slot, list, rec, 'pin', why, now);
      return done(out, slot, list, now, rec.gt, RULES.total);
    });
    // Нынешнее сохранение испорчено ('bad') или движок его не открыл ('refused'): отложить, взять последнюю целую копию.
    // o.blank или копий нет — слот пустой (записи о нём помнят облако). → новая запись слота
    async function setAside(slot, why, o = {}){
      let ids = [], next = null;
      await tx([idxKey(slot)], ([idx]) => { ids = list_(idx).filter(e => e.cls !== 'bad').sort((a, b) => b.at - a.at).map(e => e.id); return null; });
      await tx([slot, idxKey(slot), ...ids.map(id => copyKey(slot, id))], ([head, idx, ...copies]) => {
        next = head;
        if (!has(head) || (why === 'bad' && ok(head.bytes))) return null;   // другая вкладка уже исправила
        const out = new Map(), list = list_(idx), now = Date.now(), sum = tail(head.bytes);
        const same = list.find(e => e.cls !== 'bad' && e.size === head.bytes.length && e.sum === sum);
        if (same) Object.assign(same, { cls: 'bad', why, kept: now }); else shelve(out, slot, list, head, 'bad', why, now);
        const good = o.blank ? null : copies.find((c, i) => has(c) && ok(c.bytes) && list.some(e => e.id === ids[i] && e.cls !== 'bad'));
        next = good ? { bytes: good.bytes, at: good.at, gt: +good.gt || 0, cloud: cloudOf(head, true) }
          : { bytes: new Uint8Array(0), at: now, gt: 0, cloud: cloudOf(head, true) };
        if (!good && why === 'refused') next.chosen = now;
        out.set(slot, next);
        return done(out, slot, list, now, next.gt, RULES.total);
      });
      return next;
    }
    // «Начать заново»: мир — в копии, слот пустой
    const reset = slot => tx([slot, idxKey(slot)], ([head, idx]) => {
      const out = new Map(), list = list_(idx), now = Date.now();
      shelveHead(out, slot, list, head, { why: 'reset' }, now);
      out.set(slot, { bytes: new Uint8Array(0), at: now, gt: 0, cloud: { on: false, ver: null, dirty: false }, chosen: now });
      return done(out, slot, list, now, 0, RULES.total);
    });
    const keyOf = (from, id) => id === 'head' ? from : id === 'trip' ? BEFORE_TRIP : copyKey(from, id);
    // «Вернуть»: копия становится нынешним сохранением, нынешнее — в копии (передумал — верни и его). from — чья копия (общая планета)
    async function restore(slot, from, id){
      let good = false;
      const r = await tx([slot, idxKey(slot), keyOf(from, id)], ([head, idx, rec]) => {
        if (!has(rec) || !ok(rec.bytes)) return null;
        good = true;
        const out = new Map(), list = list_(idx), now = Date.now();
        shelveHead(out, slot, list, head, { why: 'restore' }, now);
        out.set(slot, { bytes: rec.bytes, at: now, gt: +rec.gt || 0, cloud: cloudOf(head, true), chosen: now });
        return done(out, slot, list, now, rec.gt, RULES.total);
      });
      return good && (r.ok || !!r.mem);
    }
    // список копий слота, свежие сверху. o.head — и нынешняя запись (у общей планеты)
    async function list(slot, o = {}){
      let L = [];
      await tx([slot, idxKey(slot), BEFORE_TRIP], ([head, idx, trip]) => {
        L = list_(idx).map(e => Object.assign({ slot }, e));
        if (o.head && has(head) && ok(head.bytes)) L.push({ slot, id: 'head', at: +head.at || 0, gt: +head.gt || 0, size: head.bytes.length, cls: 'pin', why: 'shared' });
        if (has(trip) && (trip.slot || 'planet') === slot && ok(trip.bytes) && !L.some(e => e.size === trip.bytes.length && e.sum === tail(trip.bytes))) L.push({ slot, id: 'trip', at: +trip.at || 0, gt: +trip.gt || 0, size: trip.bytes.length, cls: 'pin', why: 'travel' });
        return null;
      });
      return L.sort((a, b) => b.at - a.at);
    }
    return { put, replace, stash, setAside, reset, restore, list };
  }

  // ═══ Лист «Прошлые сохранения» ═══
  const WHY = { auto: 'сохранилось само', new: 'перед новым миром', reset: 'перед «Начать заново»', travel: 'до перелёта на новую планету', cloud: 'вторая версия мира (облако или другое устройство)',
    restore: 'до возврата копии', moved: 'до переезда на новую планету', shared: 'общая планета, где вы играли вместе', refused: 'игра не смогла его открыть', bad: 'повреждено — открыть нельзя' };
  const when = t => t > 1e11 ? new Date(t).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'давно';
  // ui — { el, sheet, fmtMin, toast, redraw } из hub.js; worlds — [{ slot, label, from?, head? }]
  async function sheet(api, ui, worlds){
    const { el } = ui, groups = [];
    for (const w of worlds) { const L = await api.list(w.from || w.slot, { head: !!w.head }).catch(() => []); if (L.length) groups.push([w, L]); }
    return ui.sheet('Прошлые сохранения', (box, close) => {
      box.appendChild(el('p', 'hub-sheet-p', groups.length ? 'Выбери, куда вернуться. Мир, который у тебя сейчас, не пропадёт — он тоже останется в этом списке.'
        : 'Копий пока нет. Они появляются сами: пока играешь — раз в несколько минут, и всегда перед новым миром и «Начать заново».'));
      for (const [w, L] of groups) {
        const sec = el('div', 'hub-copies'); sec.dataset.world = w.from || w.slot;
        if (groups.length > 1 || w.from) sec.appendChild(el('b', 'hub-copies-h', w.label));
        for (const e of L) {
          const row = el('div', 'hub-sheet-row hub-copy'); row.dataset.copy = e.id;
          const tx = el('span', 'hub-copy-t');
          tx.append(el('b', '', when(e.at)), el('span', 'hub-muted', ui.fmtMin(e.gt) + ' в игре · ' + (WHY[e.why] || WHY.auto)));
          row.appendChild(tx);
          if (e.why !== 'bad') {
            const b = el('button', 'hub-btn hub-btn3', 'Вернуть'); b.type = 'button';
            b.setAttribute('aria-label', 'Вернуть сохранение: ' + when(e.at));
            b.addEventListener('click', async () => {
              if (!confirm('Вернуть мир «' + w.label + '» — ' + when(e.at) + ', ' + ui.fmtMin(e.gt) + ' в игре? Нынешний мир останется в прошлых сохранениях.')) return;
              b.disabled = true;
              const okk = await api.restore(w.slot, w.from || w.slot, e.id).catch(() => false);
              if (!okk) { b.disabled = false; ui.toast('Не получилось: копия не открывается или в браузере нет места'); return; }
              close(); ui.redraw(); ui.toast('Готово — нажми «Продолжить», откроется мир от ' + when(e.at));
            });
            row.appendChild(b);
          }
          sec.appendChild(row);
        }
        box.appendChild(sec);
      }
      if (groups.length) box.appendChild(el('p', 'hub-sheet-p hub-muted', 'Копии лежат в этом браузере: до пяти на каждый мир. Очистишь данные сайта — пропадут и они, а мир в облаке останется.'));
    });
  }

  root.D37HubSaves = { RULES, make, sheet, prune, WHY };
})();
