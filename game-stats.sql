-- ═══════════════════════════════════════════════════════════════════
--  СЧЁТЧИК ИГР 📈 — сколько человек зашли и играли в каждую игру по дням (каталог /hub, js/features/hub-find.js)
--  Выполнить целиком в Supabase → SQL Editor. Идемпотентно (можно запускать повторно). Старые таблицы не меняет.
--  Нужны (уже есть): ugc_games, unity_games.
--
--  Считаются ЛЮДИ за день: один человек в одной игре — один раз в день, сколько бы раз он ни открыл страницу. Вошёл по прямой
--  ссылке сразу в игру — это и заход, и игра. Свои игры автору не засчитываются. Поисковые роботы не считаются.
--  game_days — итоги (хранятся). game_day_seen — кого сегодня уже посчитали: вместо человека отпечаток, свой у каждой игры и дня,
--  через 2 дня стирается. Напрямую таблицы закрыты всем, только функции ниже:
--    game_hit(игра, 'view' | 'play') — засчитать;  game_top(дней) — сколько играли, всем;  game_mine() — автору про его игры.
--  Монеты и рейтинги от этих чисел не зависят.
--  Проверка после запуска: /rpc/game_hit гостем {"p_game":"ugc-x","p_kind":"view"} → {"ok":false,"reason":"not_found"}
-- ═══════════════════════════════════════════════════════════════════

create table if not exists public.game_days (
  game text not null,
  day date not null,
  views int not null default 0,
  plays int not null default 0,
  primary key (game, day)
);
create index if not exists game_days_day on public.game_days (day);
create table if not exists public.game_day_seen (
  day date not null,
  seen text not null,
  primary key (day, seen)
);
alter table public.game_days enable row level security;
alter table public.game_day_seen enable row level security;
revoke all on public.game_days, public.game_day_seen from anon, authenticated;

create or replace function public.game_day_now() returns date language sql stable set search_path = public as $$
  select (now() at time zone 'Europe/Moscow')::date
$$;

-- ── Засчитать заход или игру ──
create or replace function public.game_hit(p_game text, p_kind text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); hdr json; v_who text; v_day date := public.game_day_now(); v_id text; v_author uuid; v_status text;
  v_view int := 0; v_play int := 0; v_n int;
begin
  if p_game is null or p_game !~ '^[A-Za-z0-9][A-Za-z0-9_-]{1,39}$' or p_kind is null or p_kind not in ('view', 'play') then
    return jsonb_build_object('ok', false, 'reason', 'bad');
  end if;
  if p_game like 'ugc-%' or p_game like 'unity-%' then
    v_id := substring(p_game from '^[a-z]+-(.*)$');
    if p_game like 'ugc-%' then select g.author, g.status into v_author, v_status from public.ugc_games g where g.id = v_id;
    else select g.author, g.status into v_author, v_status from public.unity_games g where g.id = v_id; end if;
    if v_status is null or v_status not in ('link', 'review', 'public') then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
    if uid is not null and uid = v_author then return jsonb_build_object('ok', true, 'counted', false, 'own', true); end if;
  end if;
  begin hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then hdr := null; end;
  if lower(coalesce(hdr ->> 'user-agent', '')) ~ '(bot|crawl|spider|slurp|headless|lighthouse|preview|curl|wget|python|scrapy|httpclient)' then
    return jsonb_build_object('ok', true, 'counted', false);
  end if;
  v_who := coalesce(uid::text, 'ip:' || coalesce(hdr ->> 'cf-connecting-ip', hdr ->> 'x-real-ip', split_part(coalesce(hdr ->> 'x-forwarded-for', ''), ',', 1), ''));
  -- игры сайта и движка списком здесь не заданы (новый режим считается сам), поэтому незнакомых имён — не больше 60 в день
  if v_id is null and not exists (select 1 from public.game_days d where d.game = p_game) then
    select count(*) into v_n from public.game_days d where d.day = v_day and d.game !~ '^(ugc|unity)-'
      and not exists (select 1 from public.game_days o where o.game = d.game and o.day < v_day);
    if v_n >= 60 then return jsonb_build_object('ok', true, 'counted', false); end if;
  end if;
  insert into public.game_day_seen (day, seen) values (v_day, md5(v_day || '|' || p_game || '|view|' || v_who)) on conflict do nothing;
  get diagnostics v_view = row_count;
  if p_kind = 'play' then
    insert into public.game_day_seen (day, seen) values (v_day, md5(v_day || '|' || p_game || '|play|' || v_who)) on conflict do nothing;
    get diagnostics v_play = row_count;
  end if;
  if v_view + v_play > 0 then
    insert into public.game_days as d (game, day, views, plays) values (p_game, v_day, v_view, v_play)
      on conflict (game, day) do update set views = d.views + excluded.views, plays = d.plays + excluded.plays;
  end if;
  if random() < .01 then delete from public.game_day_seen where day < v_day - 1; end if;
  return jsonb_build_object('ok', true, 'counted', v_view + v_play > 0);
end $$;

-- ── «Популярные»: сколько играли за последние дни. Всем; игры игроков — только те, что в каталоге ──
create or replace function public.game_top(p_days int default 7)
returns table (game text, plays bigint) language sql stable security definer set search_path = public as $$
  select d.game, sum(d.plays)::bigint from public.game_days d
  where d.day > public.game_day_now() - least(greatest(coalesce(p_days, 7), 1), 31) and d.plays > 0
    and (d.game !~ '^(ugc|unity)-'
      or exists (select 1 from public.ugc_games g where d.game = 'ugc-' || g.id and g.status = 'public')
      or exists (select 1 from public.unity_games g where d.game = 'unity-' || g.id and g.status = 'public'))
  group by d.game order by 2 desc, 1 limit 300
$$;

-- ── Автору: его игры, за 7 дней и за всё время счётчика ──
create or replace function public.game_mine()
returns table (game text, views7 bigint, plays7 bigint, views bigint, plays bigint) language sql stable security definer set search_path = public as $$
  select d.game, coalesce(sum(d.views) filter (where d.day > public.game_day_now() - 7), 0)::bigint, coalesce(sum(d.plays) filter (where d.day > public.game_day_now() - 7), 0)::bigint,
    sum(d.views)::bigint, sum(d.plays)::bigint
  from public.game_days d
  where d.game in (select 'ugc-' || g.id from public.ugc_games g where g.author = auth.uid() union all select 'unity-' || g.id from public.unity_games g where g.author = auth.uid())
  group by d.game
$$;

revoke all on function public.game_day_now() from public, anon, authenticated;
revoke all on function public.game_hit(text, text), public.game_top(int), public.game_mine() from public;
grant execute on function public.game_hit(text, text), public.game_top(int) to anon, authenticated;
revoke execute on function public.game_mine() from anon;
grant execute on function public.game_mine() to authenticated;
notify pgrst, 'reload schema';
