-- Test 04: 20261223104000_storage_banners_bucket.sql
-- Live-DB safe: verifies banners bucket configuration and confirms storage.objects has
-- no policy granting anon or authenticated access to the banners bucket.

begin;

do $$
declare
  v_public boolean;
  v_limit bigint;
  v_mimes text[];
  v_pol_count integer;
begin
  select public, file_size_limit, allowed_mime_types
    into v_public, v_limit, v_mimes
    from storage.buckets
   where id = 'banners';

  assert found, 'banners bucket must exist';
  assert v_public = true, 'banners bucket must be public';
  assert v_limit = 2097152, format('banners file_size_limit must be 2097152, got %s', v_limit);
  assert v_mimes @> array['image/png','image/jpeg','image/webp'], 'banners allowed_mime_types mismatch';

  select count(*)
    into v_pol_count
    from pg_policies
   where schemaname = 'storage'
     and tablename = 'objects'
     and (
       coalesce(qual, '') ilike '%banners%'
       or coalesce(with_check, '') ilike '%banners%'
     );

  assert v_pol_count = 0, format('storage.objects must have 0 policies referencing banners, found %s', v_pol_count);
end $$;

do $$ begin raise notice 'ALL TESTS PASSED'; end $$;

rollback;
