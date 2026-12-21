-- Migration: 20261221101500_fix_invitation_claim_order.sql
-- Purpose: Ensure claim_invitation_for_user only marks an invitation accepted
--          after a matching non-admin profile row actually exists and is updated.
--          Does not modify any existing rows.

create or replace function public.claim_invitation_for_user(
  p_user_id uuid,
  p_email text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv record;
  v_updated_id uuid;
begin
  if p_email is null or trim(p_email) = '' then
    return;
  end if;

  select id, role, school_id
    into v_inv
    from public.invitations
   where lower(email) = lower(trim(p_email))
     and accepted_at is null
   order by created_at desc
   limit 1
   for update;

  if not found then
    return;
  end if;

  -- Only mark invitation accepted if a matching non-admin profile row exists and is updated.
  update public.profiles
     set role = v_inv.role,
         status = 'active',
         school_id = v_inv.school_id
   where id = p_user_id
     and lower(email) = lower(trim(p_email))
     and role <> 'admin'
  returning id into v_updated_id;

  if v_updated_id is not null then
    update public.invitations
       set accepted_at = now()
     where id = v_inv.id;
  end if;
end;
$$;

revoke all on function public.claim_invitation_for_user(uuid, text) from public, anon, authenticated;
