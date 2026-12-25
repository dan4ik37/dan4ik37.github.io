// ═══════════════════════════════════════
//  ДРУЗЬЯ + ЛИЧНЫЕ СООБЩЕНИЯ
//  ЛС можно писать только подтверждённому другу — проверяется не
//  только здесь, но и в RLS-политике на direct_messages (friends-dm.sql),
//  так что даже прямой запрос в обход интерфейса ничего не даст.
// ═══════════════════════════════════════

let dmChannel = null;
let dmCurrentFriendId = null;
let dmUnreadCount = 0;

// ─── ДРУЗЬЯ ───

// Безопасность детей (js/core/age.js → community.sql): ребёнку до 13 — не со взрослыми и не с теми, кто не указал возраст
const kidSafeMsg = k => (window.D37Age?.kidMsg ? window.D37Age.kidMsg(k) : '🚫 Нельзя написать этому игроку');

// → { ok, msg }. o.quiet — без alert (мини-карточка js/features/minicard.js пишет ответ сама); иначе — как раньше, окошком
async function sendFriendRequest(targetId, o = {}){
  const say = (ok, msg) => { if (!o.quiet && msg) alert(msg); return { ok, msg }; };
  if (!currentUser) { openGlobalAuth(); return { ok: false, msg: '' }; }
  if (targetId === currentUser.id) return { ok: false, msg: '' };
  try {
    if (await window.D37Age?.friendBlock?.(targetId)) return say(false, kidSafeMsg('agefriend'));
    const { error } = await sbClient.from('friendships').insert([{ requester_id: currentUser.id, addressee_id: targetId }]);
    if (error) {
      // Отказ базы (progression.sql): уровень, лимит друзей или человек не принимает заявки
      if (/row-level security/i.test(error.message || '') && typeof friendBlockReason === 'function') {
        const why = await friendBlockReason();
        return say(false, why || '🚫 Этот человек не принимает заявки в друзья');
      }
      if (/[а-яё]/i.test(error.message || '')) return say(false, error.message);   // отказ сервера по-русски (возраст — community.sql)
      throw error;
    }
    const r = say(true, 'Заявка в друзья отправлена');
    if (typeof profileViewedId !== 'undefined' && profileViewedId === targetId && document.body.dataset.route === 'profile') renderProfilePage(targetId);
    return r;
  } catch(e) {
    return say(false, String(e.message||'').includes('duplicate') ? 'Заявка уже отправлена или вы уже друзья' : 'Не удалось отправить заявку: ' + humanErr(e));
  }
}

async function acceptFriendRequest(requesterId, o = {}){
  const say = (ok, msg) => { if (!o.quiet && msg && !ok) alert(msg); return { ok, msg }; };
  let r;
  try {
    const { error } = await sbClient.from('friendships').update({ status: 'accepted' }).eq('requester_id', requesterId).eq('addressee_id', currentUser.id);
    r = error ? say(false, /row-level security/i.test(error.message || '')
        ? '👥 Не получилось: у тебя или у него уже максимум друзей (лимит растёт с уровнем и VIP) — или эту заявку принять нельзя'
        : /[а-яё]/i.test(error.message || '') ? error.message : 'Не получилось: ' + humanErr(error)) : { ok: true, msg: '✅ Теперь друзья' };
    if (typeof myFriendStatusCache !== 'undefined') myFriendStatusCache = null;
    renderFriendsPanel();
  } catch(e) { r = say(false, 'Не получилось: ' + humanErr(e)); }
  return r;
}

async function removeFriendship(otherId){
  if (!confirm('Удалить из друзей / отменить заявку?')) return;
  try {
    await sbOk(sbClient.from('friendships').delete().or(`and(requester_id.eq.${currentUser.id},addressee_id.eq.${otherId}),and(requester_id.eq.${otherId},addressee_id.eq.${currentUser.id})`));
    renderFriendsPanel();
  } catch(e) { alert('Не получилось: ' + humanErr(e)); }
}

async function getFriendshipStatus(otherId){
  if (!currentUser || otherId === currentUser.id) return 'self';
  try {
    const { data } = await sbClient.from('friendships').select('*')
      .or(`and(requester_id.eq.${currentUser.id},addressee_id.eq.${otherId}),and(requester_id.eq.${otherId},addressee_id.eq.${currentUser.id})`)
      .maybeSingle();
    if (!data) return 'none';
    if (data.status === 'accepted') return 'friends';
    return data.requester_id === currentUser.id ? 'pending_sent' : 'pending_received';
  } catch(e) { return 'none'; }
}

async function renderFriendsPanel(){
  const listEl = document.getElementById('friendsList');
  const reqEl = document.getElementById('friendRequestsList');
  if (!currentUser || !listEl) return;
  try {
    // requester_id/addressee_id ссылаются на auth.users, а не на profiles, поэтому
    // встроенный select профилей PostgREST отвергает (400) — профили берём вторым запросом.
    const { data: rows } = await sbClient.from('friendships').select('*')
      .or(`requester_id.eq.${currentUser.id},addressee_id.eq.${currentUser.id}`);
    const ids = [...new Set((rows||[]).flatMap(r => [r.requester_id, r.addressee_id]))];
    if (ids.length) {
      const { data: profs } = await (await sbProfiles())
        .select('id, nick, avatar_url, role, is_vip, vip_until, total_donated').in('id', ids);
      const byId = new Map((profs||[]).map(p => [p.id, p]));
      for (const r of rows) { r.requester = byId.get(r.requester_id); r.addressee = byId.get(r.addressee_id); }
    }

    const limitEl = document.getElementById('friendsLimitNote');
    if (limitEl && typeof myFriendStatus === 'function') myFriendStatus(true).then(st => {
      limitEl.textContent = st ? `${st.count} / ${st.limit ?? '∞'}` : '';
    });
    const friends = (rows||[]).filter(r => r.status === 'accepted').map(r => {
      const isMe = r.requester_id === currentUser.id;
      const p = isMe ? r.addressee : r.requester;
      return { id: isMe ? r.addressee_id : r.requester_id, profile: p || {} };
    });
    const incoming = (rows||[]).filter(r => r.status === 'pending' && r.addressee_id === currentUser.id)
      .map(r => ({ id: r.requester_id, nick: r.requester?.nick || '?' }));

    reqEl.innerHTML = incoming.length ? incoming.map(f => `
      <div class="role-result-row">
        <span class="role-result-nick">${esc(f.nick)}</span>
        <button class="role-result-save" onclick="acceptFriendRequest('${f.id}')">✅ Принять</button>
        <button onclick="removeFriendship('${f.id}')" style="background:none;border:1px solid var(--border);color:var(--muted);border-radius:8px;padding:.4rem .6rem;font-size:.72rem;cursor:pointer">✕</button>
      </div>`).join('') : '<div style="color:var(--muted);font-size:.78rem">Заявок нет</div>';

    // один список друзей на весь сайт: кто играет, недавние, частые, по играм, по алфавиту (js/features/people.js)
    if (window.D37People?.ON()) {
      const prev = document.getElementById('pf2FriendsPrev'); if (prev) prev.hidden = true;
      window.D37Phone?.dropFriends?.();   // сюда приходят и после «Принять» и «Убрать»: список берём заново
      const old = listEl.querySelector('.pl');
      if (old) old.refresh(); else listEl.replaceChildren(D37People.people({ short: 8, edit: true }));
      return;
    }

    // VIP и стафф — наверх списка (роль важнее уровня VIP, оба важнее
    // обычных друзей), дальше по алфавиту — самое ценное видно сразу,
    // не листая весь список.
    const ROLE_RANK = { admin: 3, moderator: 2, helper: 1 };
    const rank = (p) => {
      if (ROLE_RANK[p.role]) return 10 + ROLE_RANK[p.role];
      const tier = typeof getVipTier === 'function' ? getVipTier(p) : null;
      if (tier) return tier.key === 'gold' ? 9 : tier.key === 'silver' ? 8 : 7;
      return 0;
    };
    friends.sort((a, b) => rank(b.profile) - rank(a.profile) || (a.profile.nick||'').localeCompare(b.profile.nick||''));
    // профиль 2.0: первые друзья кружками (нажал — мини-карточка); без UI_V2 блок скрыт стилями (css/ui2.css)
    const prev = document.getElementById('pf2FriendsPrev');
    if (prev) {
      prev.innerHTML = friends.slice(0, 8).map(f => {
        const p = f.profile, nick = p.nick || '?', url = p.avatar_url ? safeImgUrl(p.avatar_url) : '';
        return `<button type="button" class="pf2-fr" data-mini-uid="${esc(f.id)}" data-mini-nick="${esc(nick)}" title="${esc(nick)}"><span class="pf2-fr-a"${url ? ` style="background-image:url('${url}')"` : ''}>${url ? '' : esc(nick.substring(0, 2).toUpperCase())}</span><small>${esc(nick)}</small></button>`;
      }).join('') + (friends.length > 8 ? `<span class="pf2-fr-more">+${friends.length - 8}</span>` : '');
      prev.hidden = !friends.length;
    }

    listEl.innerHTML = friends.length ? friends.map(f => {
      const p = f.profile;
      const nick = p.nick || '?';
      const nickHtml = (typeof renderNickWithVip === 'function') ? renderNickWithVip(nick, p, ROLE_BADGE_HTML[p.role] || '') : esc(nick);
      const avatarStyle = p.avatar_url ? `background-image:url('${safeImgUrl(p.avatar_url)}')` : '';
      return `
      <div class="role-result-row card-fade-in" style="display:flex;align-items:center;gap:.6rem">
        <div data-mini-uid="${esc(f.id)}" data-mini-nick="${esc(nick)}" style="width:32px;height:32px;border-radius:50%;background:var(--tw) center/cover;${avatarStyle};display:flex;align-items:center;justify-content:center;font-size:.65rem;font-weight:800;color:var(--on-tw,#fff);cursor:pointer;flex-shrink:0">${p.avatar_url ? '' : esc(nick.substring(0,2).toUpperCase())}</div>
        <span class="role-result-nick" style="cursor:pointer;flex:1;min-width:0" data-mini-uid="${esc(f.id)}" data-mini-nick="${esc(nick)}">${nickHtml}</span>
        <button class="role-result-save" onclick="openDmWith('${f.id}',${jsAttr(nick)})">✉</button>
        <button onclick="removeFriendship('${f.id}')" style="background:none;border:1px solid var(--border);color:var(--muted);border-radius:8px;padding:.4rem .6rem;font-size:.72rem;cursor:pointer">✕</button>
      </div>`;
    }).join('') : '<div style="color:var(--muted);font-size:.78rem">Пока нет друзей — найди кого-нибудь через мини-профиль в чате или на странице профиля</div>';
    window.D37Join?.decorate?.(listEl);   // T-174: «▶ Присоединиться», если друг в комнате и к нему можно
  } catch(e) {
    listEl.innerHTML = '<div style="color:var(--accent);font-size:.78rem">Ошибка загрузки</div>';
  }
}

// ─── ЛИЧНЫЕ СООБЩЕНИЯ ───

let dmKidBlock = null;   // ребёнку со взрослым / до 9: переписку видно, писать нельзя (js/core/age.js)
function openDmWith(friendId, nick){
  dmCurrentFriendId = friendId;
  document.getElementById('dmModal').style.display = 'flex';
  document.getElementById('dmModalNick').textContent = nick;
  const input = document.getElementById('dmInput');
  dmKidBlock = null; input.disabled = false; input.placeholder = 'Сообщение...';
  Promise.resolve(window.D37Age?.contact?.(friendId)).then(b => {
    if (!b || dmCurrentFriendId !== friendId) return;
    dmKidBlock = b; input.disabled = true; input.placeholder = kidSafeMsg(b); input.title = kidSafeMsg(b);
  }).catch(() => {});
  loadDmConversation(friendId);
  trapModalFocus(document.getElementById('dmModal'));
}
function closeDmModal(){
  document.getElementById('dmModal').style.display = 'none';
  dmCurrentFriendId = null;
  releaseModalFocus();
}

async function loadDmConversation(friendId){
  const listEl = document.getElementById('dmMessages');
  listEl.innerHTML = '<div style="text-align:center;color:var(--muted);font-size:.8rem;padding:1rem">Загружаем...</div>';
  try {
    const { data } = await sbClient.from('direct_messages').select('*')
      .or(`and(sender_id.eq.${currentUser.id},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${currentUser.id})`)
      .order('created_at', { ascending: true })
      .limit(100);
    renderDmMessages(data || []);
    // Отмечаем прочитанным то, что нам написали
    await sbClient.from('direct_messages').update({ read_at: new Date().toISOString() })
      .eq('sender_id', friendId).eq('recipient_id', currentUser.id).is('read_at', null);
    updateDmUnreadBadge();
  } catch(e) {
    listEl.innerHTML = '<div style="color:var(--accent);font-size:.8rem;text-align:center">Не удалось загрузить переписку</div>';
  }
}

function renderDmMessages(messages){
  const listEl = document.getElementById('dmMessages');
  if (!messages.length) { listEl.innerHTML = '<div style="text-align:center;color:var(--muted);font-size:.8rem;padding:1rem">Пока пусто — напиши первым</div>'; return; }
  listEl.innerHTML = messages.map(m => {
    const isOwn = m.sender_id === currentUser.id;
    return `<div style="display:flex;justify-content:${isOwn?'flex-end':'flex-start'};margin-bottom:.5rem">
      <div style="max-width:75%;background:${isOwn?'linear-gradient(135deg,var(--accent),var(--accent2))':'rgba(var(--fg-rgb),.06)'};color:${isOwn?'#fff':'var(--text)'};padding:.5rem .8rem;border-radius:12px;font-size:.82rem;word-break:break-word">
        ${esc(m.text)}
        <div style="font-size:.6rem;opacity:.7;margin-top:.2rem">${new Date(m.created_at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</div>
      </div>
    </div>`;
  }).join('');
  listEl.scrollTop = listEl.scrollHeight;
}

async function sendDm(){
  const input = document.getElementById('dmInput');
  const text = input.value.trim();
  if (!text || !dmCurrentFriendId) return;
  if (dmKidBlock) { alert(kidSafeMsg(dmKidBlock)); return; }
  try {
    const { error } = await sbClient.from('direct_messages').insert([{ sender_id: currentUser.id, recipient_id: dmCurrentFriendId, text }]);
    if (error) throw error;
    input.value = '';
    loadDmConversation(dmCurrentFriendId);
  } catch(e) {
    const m = String(e?.message || '');
    alert(/row-level|42501/i.test(m) || e?.code === '42501' ? kidSafeMsg('no')
      : /[а-яё]/i.test(m) ? m : 'Не удалось отправить: ' + humanErr(e));
  }
}

function subscribeDmRealtime(){
  if (!sbClient || !currentUser || dmChannel) return;
  dmChannel = sbClient.channel('public:direct_messages')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'direct_messages' }, payload => {
      const m = payload.new;
      if (m.recipient_id !== currentUser.id) return; // не нам — игнор (RLS и так не отдаст чужое, но на всякий)
      window.dispatchEvent(new CustomEvent('d37:dm', { detail: m }));   // телефон 📱 (phone-apps.js): переписка вживую
      if (dmCurrentFriendId === m.sender_id && document.getElementById('dmModal').style.display === 'flex') {
        loadDmConversation(m.sender_id);
      } else {
        updateDmUnreadBadge();
      }
    })
    .subscribe();
}

async function updateDmUnreadBadge(){
  if (!sbClient || !currentUser) return;
  try {
    const { count } = await sbClient.from('direct_messages').select('id', { count: 'exact', head: true })
      .eq('recipient_id', currentUser.id).is('read_at', null);
    dmUnreadCount = count || 0;
    window.dispatchEvent(new CustomEvent('d37:dm-unread', { detail: dmUnreadCount }));   // значок на телефоне 📱
    document.querySelectorAll('.dm-unread-badge').forEach(el => {
      el.style.display = dmUnreadCount > 0 ? 'inline-flex' : 'none';
      el.textContent = dmUnreadCount > 9 ? '9+' : dmUnreadCount;
    });
  } catch(e) {}
}
