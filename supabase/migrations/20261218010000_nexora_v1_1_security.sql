-- NEXORA V1.1: endurecimiento no destructivo. No borra tablas ni registros.
-- Un autor solo puede editar el cuerpo dentro de 5 minutos (hora del servidor).
-- hidden/moderación, autor, juego y fechas quedan fuera de su control.
create or replace function public.enforce_comment_edit_window()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not public.is_admin() then
    if auth.uid() is distinct from old.user_id then
      raise exception 'Cannot modify another user comment';
    end if;
    if new.hidden is distinct from old.hidden then
      raise exception 'Moderation fields are admin-only';
    end if;
    if new.body is distinct from old.body and now() > old.created_at + interval '5 minutes' then
      raise exception 'Comment edit window expired';
    end if;
  end if;
  if new.body is distinct from old.body then
    new.edited_at = now();
  else
    new.edited_at = old.edited_at;
  end if;
  new.created_at = old.created_at;
  new.user_id = old.user_id;
  new.game_id = old.game_id;
  new.id = old.id;
  return new;
end $$;

drop trigger if exists comments_edit_window on public.game_comments;
create trigger comments_edit_window
before update on public.game_comments
for each row execute function public.enforce_comment_edit_window();

-- Al insertar, nadie puede nacer oculto ni con fecha/edición manipuladas.
create or replace function public.enforce_comment_insert()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is distinct from new.user_id and not public.is_admin() then
    raise exception 'Cannot comment as another user';
  end if;
  new.hidden := false;
  new.created_at := now();
  new.edited_at := null;
  if (select count(*) from public.game_comments
      where user_id = new.user_id and created_at > now() - interval '1 minute') >= 5
     and not public.is_admin() then
    raise exception 'Comment rate limit exceeded';
  end if;
  return new;
end $$;

drop trigger if exists comments_insert_guard on public.game_comments;
create trigger comments_insert_guard
before insert on public.game_comments
for each row execute function public.enforce_comment_insert();

-- Políticas explícitas: insertar solo como uno mismo y sin hidden.
drop policy if exists comments_insert_own on public.game_comments;
create policy comments_insert_own on public.game_comments
for insert with check (auth.uid() = user_id and hidden = false);

drop policy if exists comments_update_own_or_admin on public.game_comments;
create policy comments_update_own_or_admin on public.game_comments
for update using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

drop policy if exists comments_delete_own_or_admin on public.game_comments;
create policy comments_delete_own_or_admin on public.game_comments
for delete using (auth.uid() = user_id or public.is_admin());

-- El perfil propio solo puede cambiar su apodo, nunca su id ni fecha.
create or replace function public.enforce_profile_update()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not public.is_admin() and auth.uid() is distinct from old.id then
    raise exception 'Cannot modify another profile';
  end if;
  new.id := old.id;
  new.created_at := old.created_at;
  return new;
end $$;

drop trigger if exists profiles_update_guard on public.profiles;
create trigger profiles_update_guard
before update on public.profiles
for each row execute function public.enforce_profile_update();

-- Denuncias: una por usuario/comentario ya existe; no denunciar el propio comentario.
create or replace function public.enforce_report_insert()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is distinct from new.reporter_id and not public.is_admin() then
    raise exception 'Cannot report as another user';
  end if;
  if exists (select 1 from public.game_comments
             where id = new.comment_id and user_id = new.reporter_id) then
    raise exception 'Cannot report your own comment';
  end if;
  new.created_at := now();
  return new;
end $$;

drop trigger if exists reports_insert_guard on public.comment_reports;
create trigger reports_insert_guard
before insert on public.comment_reports
for each row execute function public.enforce_report_insert();

-- Portada local de SKYHOP en metadatos (sin tocar votos/comentarios/datos).
update public.games
set cover_url = '/assets/skyhop/cover.webp'
where slug = 'skyhop' and (cover_url is null or cover_url = '');
