-- NEXORA V1.2: rankings + estados. No destructiva: no borra tablas ni registros.
create table if not exists public.game_scores(
 id uuid primary key default gen_random_uuid(),
 game_id uuid not null references public.games(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 score integer not null check(score>=0 and score<=10000),
 created_at timestamptz not null default now()
);
create index if not exists game_scores_game_score_idx on public.game_scores(game_id,score desc,created_at desc);
create index if not exists game_scores_user_game_idx on public.game_scores(user_id,game_id,score desc);
alter table public.game_scores enable row level security;
drop policy if exists scores_read on public.game_scores;
create policy scores_read on public.game_scores for select using(true);
-- Sin políticas de insert/update/delete: solo se escribe vía RPC validada.

create or replace function public.submit_game_score(p_game_id uuid,p_score integer)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_status text;
begin
 if auth.uid() is null then raise exception 'Login required'; end if;
 if p_score is null or p_score<0 or p_score>10000 then raise exception 'Invalid score'; end if;
 select status into v_status from public.games where id=p_game_id;
 if v_status is null then raise exception 'Game not found'; end if;
 if v_status not in ('OPERATIONAL','DEGRADED') then raise exception 'Game not playable'; end if;
 if (select count(*) from public.game_scores where user_id=auth.uid() and created_at>now()-interval '1 minute')>=20 then
  raise exception 'Score rate limit exceeded'; end if;
 if exists(select 1 from public.game_scores where user_id=auth.uid() and game_id=p_game_id and score=p_score and created_at>now()-interval '2 seconds') then
  raise exception 'Duplicate score submission'; end if;
 insert into public.game_scores(game_id,user_id,score) values(p_game_id,auth.uid(),p_score) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.submit_game_score(uuid,integer) from public;
grant execute on function public.submit_game_score(uuid,integer) to authenticated;

create or replace view public.game_leaderboard with (security_invoker=true) as
select s.game_id,s.user_id,coalesce(p.nickname,'Jugador') as nickname,
 max(s.score) as best_score,max(s.created_at) as updated_at
from public.game_scores s left join public.profiles p on p.id=s.user_id
group by s.game_id,s.user_id,p.nickname;
grant select on public.game_leaderboard to anon,authenticated;
alter publication supabase_realtime add table public.game_scores;

-- Estados sin UNKNOWN permanente (conserva valores legacy en incidencias).
alter table public.games drop constraint if exists games_status_check;
alter table public.games add constraint games_status_check
 check(status in('OPERATIONAL','DEGRADED','MAINTENANCE','DEVELOPMENT','RETIRED','OFFLINE','INVESTIGATING','UNKNOWN'));
update public.games set status='OPERATIONAL' where slug='skyhop' and status='UNKNOWN';
