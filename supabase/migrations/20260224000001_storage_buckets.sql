-- =============================================================================
-- Migration: 20260224000001_storage_buckets.sql
-- Creates the Supabase Storage bucket for temporary document uploads.
-- Run this in the Supabase SQL editor or via: supabase db push
-- =============================================================================

-- Create the ephemeral documents bucket (private — no public URL access)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents-temp',
  'documents-temp',
  false,
  5242880, -- 5 MB in bytes
  '{image/jpeg,image/png,image/webp,image/tiff,application/pdf}'
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Storage RLS Policies
-- Authenticated users can only upload/read/delete their own folder (userId/*)
-- The NestJS service-role key bypasses these policies.
-- ---------------------------------------------------------------------------

-- Allow authenticated users to upload to their own folder
create policy "documents-temp: user can upload own files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'documents-temp'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow authenticated users to read their own files
create policy "documents-temp: user can read own files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'documents-temp'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow authenticated users to delete their own files
create policy "documents-temp: user can delete own files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'documents-temp'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
