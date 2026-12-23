-- Rollback 04 (run first): reverses 20261223104000_storage_banners_bucket.sql
-- Note: Storage objects inside the bucket must be emptied via Supabase Storage API
--       before deleting the bucket row if objects exist.

delete from storage.buckets
 where id = 'banners';
