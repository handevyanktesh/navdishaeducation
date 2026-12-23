-- Migration: 20261223104000_storage_banners_bucket.sql
-- Purpose: Public Storage bucket for promotional/announcement banners.
--          No storage.objects policies for anon or authenticated; uploads/deletes
--          happen server-side via service role with random UUID file names.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'banners',
  'banners',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
