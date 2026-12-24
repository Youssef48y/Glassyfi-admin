-- =============================================================================
-- Vitrify Dynamic Engine v2 — Additive Schema & Public Widget Assets Storage
-- Strictly additive & 100% backward-compatible with Vitrify v3.1.1 & older.
-- Does NOT modify public.app_config or any live user release settings.
-- =============================================================================

BEGIN;

-- 1. Add min_version_code gate on public.dynamic_widgets (default 0 for legacy rows;
--    Widget Studio defaults new Engine v2 widgets to min_version_code = 11 & target_audience = 'dev').
ALTER TABLE public.dynamic_widgets
  ADD COLUMN IF NOT EXISTS min_version_code integer NOT NULL DEFAULT 0;

-- 2. Safely widen aspect_ratio check constraint to include '4x4' alongside '2x2', '4x2', '4x1'.
ALTER TABLE public.dynamic_widgets
  DROP CONSTRAINT IF EXISTS dynamic_widgets_aspect_ratio_check;

ALTER TABLE public.dynamic_widgets
  ADD CONSTRAINT dynamic_widgets_aspect_ratio_check
  CHECK (aspect_ratio = ANY (ARRAY['2x2'::text, '4x2'::text, '4x1'::text, '4x4'::text]));

-- 3. Provision dedicated public storage bucket for Dynamic Engine v2 widget assets
--    (images/ for transparent PNG/WebP decorations, fonts/ for .ttf/.otf cloud fonts).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('widget-assets', 'widget-assets', true, 20971520, NULL)
ON CONFLICT (id) DO UPDATE
SET
  public = true,
  file_size_limit = GREATEST(COALESCE(storage.buckets.file_size_limit, 0), 20971520),
  allowed_mime_types = NULL;

-- 4. Idempotent RLS policies on storage.objects for bucket_id = 'widget-assets'
--    (mirrors wallpapers_bucket_* policies: public SELECT, admin-only write/delete).
DROP POLICY IF EXISTS widget_assets_bucket_public_select ON storage.objects;
CREATE POLICY widget_assets_bucket_public_select
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'widget-assets'::text);

DROP POLICY IF EXISTS widget_assets_bucket_admin_insert ON storage.objects;
CREATE POLICY widget_assets_bucket_admin_insert
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK ((bucket_id = 'widget-assets'::text) AND public.is_admin());

DROP POLICY IF EXISTS widget_assets_bucket_admin_update ON storage.objects;
CREATE POLICY widget_assets_bucket_admin_update
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING ((bucket_id = 'widget-assets'::text) AND public.is_admin())
  WITH CHECK ((bucket_id = 'widget-assets'::text) AND public.is_admin());

DROP POLICY IF EXISTS widget_assets_bucket_admin_delete ON storage.objects;
CREATE POLICY widget_assets_bucket_admin_delete
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING ((bucket_id = 'widget-assets'::text) AND public.is_admin());

COMMIT;

-- 5. Reload PostgREST schema cache so min_version_code is immediately queryable.
NOTIFY pgrst, 'reload schema';
