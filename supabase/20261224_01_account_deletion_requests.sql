begin;

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email_snapshot text not null,
  name_snapshot text,
  role_snapshot text,
  reason text check (reason is null or char_length(reason) <= 500),
  status text not null default 'pending'
    check (status in ('pending','completed','cancelled','refused')),
  requested_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_note text check (handled_note is null or char_length(handled_note) <= 500)
);

create unique index if not exists account_deletion_one_open
  on public.account_deletion_requests (user_id) where status = 'pending';

alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from anon;
revoke insert, update, delete on public.account_deletion_requests from authenticated;

drop policy if exists adr_own_select on public.account_deletion_requests;
drop policy if exists adr_admin_select on public.account_deletion_requests;
drop policy if exists adr_admin_update on public.account_deletion_requests;
create policy adr_own_select on public.account_deletion_requests for select to authenticated using (user_id = auth.uid());
create policy adr_admin_select on public.account_deletion_requests for select to authenticated using (public.is_admin());
create policy adr_admin_update on public.account_deletion_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant update on public.account_deletion_requests to authenticated;

create or replace function public.eb_request_account_deletion(p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid(); em text; nm text; rl text; rid uuid;
begin
  if uid is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  select email into em from auth.users where id = uid;
  select full_name, role into nm, rl from public.profiles where id = uid;
  if exists (select 1 from public.account_deletion_requests where user_id = uid and status = 'pending') then
    raise exception 'You already have a deletion request waiting.' using errcode = '22023';
  end if;
  insert into public.account_deletion_requests (user_id, email_snapshot, name_snapshot, role_snapshot, reason)
  values (uid, coalesce(em, ''), nm, rl, nullif(left(btrim(coalesce(p_reason, '')), 500), ''))
  returning id into rid;
  return jsonb_build_object('id', rid);
end $$;

create or replace function public.eb_cancel_account_deletion()
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); n int;
begin
  if uid is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  update public.account_deletion_requests
     set status = 'cancelled', handled_at = now()
   where user_id = uid and status = 'pending';
  get diagnostics n = row_count;
  if n = 0 then raise exception 'No waiting request to cancel.' using errcode = 'P0002'; end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.eb_my_account_deletion()
returns jsonb language sql security definer set search_path = public as $$
  select coalesce((
    select jsonb_build_object('id', id, 'status', status, 'requested_at', requested_at)
    from public.account_deletion_requests
    where user_id = auth.uid() order by requested_at desc limit 1
  ), 'null'::jsonb)
$$;

revoke all on function public.eb_request_account_deletion(text) from public, anon;
revoke all on function public.eb_cancel_account_deletion() from public, anon;
revoke all on function public.eb_my_account_deletion() from public, anon;
grant execute on function public.eb_request_account_deletion(text) to authenticated;
grant execute on function public.eb_cancel_account_deletion() to authenticated;
grant execute on function public.eb_my_account_deletion() to authenticated;

commit;￼Enter file contents here
 
