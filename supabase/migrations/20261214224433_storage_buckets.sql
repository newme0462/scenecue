-- ==============================================================================
-- SCENECUE STORAGE BUCKETS & ACCESS POLICIES
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'protected-skills',
    'protected-skills',
    false,
    52428800, -- 50 MB
    ARRAY['text/markdown', 'text/plain', 'application/zip', 'application/x-zip-compressed', 'application/pdf']
  ),
  (
    'protected-assets',
    'protected-assets',
    false,
    209715200, -- 200 MB
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'application/zip', 'application/x-zip-compressed']
  ),
  (
    'public-media',
    'public-media',
    true,
    26214400, -- 25 MB
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'video/mp4', 'video/webm']
  )
ON CONFLICT (id) DO NOTHING;

-- Public read for public-media only
DROP POLICY IF EXISTS "Public read for public-media" ON storage.objects;
CREATE POLICY "Public read for public-media"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'public-media');

-- Admins can upload/update/delete in all 3 buckets
DROP POLICY IF EXISTS "Admins manage all scenecue storage" ON storage.objects;
CREATE POLICY "Admins manage all scenecue storage"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id IN ('protected-skills', 'protected-assets', 'public-media')
    AND EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid()))
  )
  WITH CHECK (
    bucket_id IN ('protected-skills', 'protected-assets', 'public-media')
    AND EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid()))
  );
