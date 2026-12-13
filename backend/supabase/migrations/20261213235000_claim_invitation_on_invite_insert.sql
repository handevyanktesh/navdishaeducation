-- Migration: 20261213235000_claim_invitation_on_invite_insert.sql
-- Purpose: When an invitation is inserted for an email that already has a
--          verified auth.users account, claim it immediately (without ever
--          modifying an admin profile).

create or replace function public.handle_invitation_inserted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  select id
    into v_user_id
    from auth.users
   where lower(trim(email)) = lower(trim(new.email))
     and email_confirmed_at is not null
   order by created_at desc
   limit 1;

  if v_user_id is not null then
    -- Only claim if the user is not an admin.
    if not exists (
      select 1
        from public.profiles
       where id = v_user_id
         and role = 'admin'
    ) then
      perform public.claim_invitation_for_user(v_user_id, new.email);
    end if;
  end if;

  return new;
end;
$$;

create trigger on_invitation_inserted
  after insert on public.invitations
  for each row execute function public.handle_invitation_inserted();

revoke all on function public.handle_invitation_inserted() from public, anon, authenticated;
