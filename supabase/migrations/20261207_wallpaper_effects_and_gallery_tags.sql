-- =============================================================================
-- Migration: Seed Wallpaper Effects & Gallery Mood/Category Filter Tags
-- Project: Vitrify / Glassyfi (dqxsyknngkiyfnaeornd)
-- Date: 2026-12-07
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Seed wallpaper_effect controls into public.style_controls
-- -----------------------------------------------------------------------------
INSERT INTO public.style_controls (category, item_key, label_ar, label_en, is_pro, is_hidden, sort_order)
VALUES
  ('wallpaper_effect', 'ORIGINAL', 'أصلي', 'Original', false, false, 0),
  ('wallpaper_effect', 'FLUTED_VERTICAL', 'زجاج مضلّع عمودي', 'Vertical Fluted', false, false, 1),
  ('wallpaper_effect', 'FLUTED_WIDE', 'مضلّع عريض', 'Wide Ribbed', true, false, 2),
  ('wallpaper_effect', 'FLUTED_FROSTED', 'مخطط بلوري', 'Frosted Lines', true, false, 3),
  ('wallpaper_effect', 'FLUTED_WAVY', 'زجاج متموج', 'Wavy Fluted', true, false, 4),
  ('wallpaper_effect', 'FLUTED_DIAGONAL', 'مضلّع مائل', 'Diagonal Ribbed', true, false, 5),
  ('wallpaper_effect', 'MOSAIC_GLASS', 'موزاييك زجاجي', 'Prism Mosaic', true, false, 6),
  ('wallpaper_effect', 'GAUSSIAN_BLUR', 'تمويه ناعم', 'Soft Blur', false, false, 7),
  ('wallpaper_effect', 'GRAIN_TEXTURE', 'الحبيبات', 'Film Grain', true, false, 8)
ON CONFLICT (category, item_key) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. Seed gallery mood/category tags into public.categories (preserving existing)
-- -----------------------------------------------------------------------------
INSERT INTO public.categories (slug, name_ar, name_en, sort_order, is_active)
VALUES
  ('nature', 'طبيعة', 'Nature', 3, true),
  ('dark', 'داكنة', 'Dark', 4, true),
  ('light', 'فاتحة', 'Light', 6, true),
  ('colorful', 'ملونة', 'Colorful', 7, true)
ON CONFLICT (slug) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. Reload PostgREST schema cache
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
