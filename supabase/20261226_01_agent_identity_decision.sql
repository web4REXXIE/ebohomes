-- EboHomes 20261226_01: lets an administrator decide an AGENT's identity verification.
-- WHAT: new function admin_decide_agent_verification(p_agent, p_decision, p_reason).
-- WHY: admin_decide_landlord_verification only accepts role 'landlord', so an agent's ID and selfie could never be approved.
-- RULES (same shape as the landlord function):
--   - admin only; decision is 'verify' or 'reject'; a rejection needs a reason.
--   - only an agent still awaiting review can be decided.
--   - required on file: ID type, ID photo, selfie. Company registrations also need CAC number and representative details.
--   - business name and address are NOT required for agents.
--   - sets verification_status + verified together, exactly like the landlord decision.
-- DOES NOT: touch the landlord function, listings, payments, policies or triggers. It does not approve the professional profile
--   (that is professional_decide / the Professionals admin page) and it never approves a property.
-- REQUIRES: the agent role already exists in profiles_role_check (20261225_01_agent_role.sql).
-- ROLLBACK: drop function if exists public.admin_decide_agent_verification(uuid, text, text);
begin;

create or replace function public.admin_decide_agent_verification(p_agent uuid, p_decision text, p_reason text default null)
returns jsonb language plpgsql security definer set search_path to 'public','pg_temp'
as $f$
declare
  r record;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only an administrator can decide agent verification' using errcode = '42501';
  end if;
  if p_decision not in ('verify', 'reject') then
    raise exception 'Decision must be verify or reject' using errcode = '22023';
  end if;
  if p_decision = 'reject' and v_reason is null then
    raise exception 'A rejection reason is required' using errcode = '22023';
  end if;

  select * into r from public.profiles where id = p_agent for update;
  if not found or r.role <> 'agent' then
    raise exception 'Agent not found' using errcode = 'P0002';
  end if;

  if r.verified is true or r.verification_status in ('verified', 'approved', 'rejected') then
    raise exception 'This agent is not awaiting review' using errcode = '22023';
  end if;

  if coalesce(r.id_document_type, '') = ''
     or r.id_document_url is null
     or r.selfie_url is null
     or (r.account_type = 'company'
         and (coalesce(trim(r.cac_number), '') = ''
              or coalesce(trim(r.representative_name), '') = ''
              or coalesce(trim(r.representative_role), '') = '')) then
    raise exception 'This agent has not submitted every required item' using errcode = '22023';
  end if;

  if p_decision = 'verify' then
    update public.profiles
       set verification_status = 'verified', verified = true, rejection_reason = null
     where id = p_agent;
  else
    update public.profiles
       set verification_status = 'rejected', verified = false, rejection_reason = v_reason
     where id = p_agent;
  end if;

  return jsonb_build_object('ok', true, 'agent_id', p_agent,
    'status', case when p_decision = 'verify' then 'verified' else 'rejected' end);
end $f$;

revoke all on function public.admin_decide_agent_verification(uuid, text, text) from public, anon;
grant execute on function public.admin_decide_agent_verification(uuid, text, text) to authenticated;

commit;

-- CHECK after running (should return 1 row):
--   select proname from pg_proc where proname = 'admin_decide_agent_verification';
