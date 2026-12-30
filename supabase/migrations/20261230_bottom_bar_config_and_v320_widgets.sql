-- =============================================================================
-- Migration: Remote Bottom-Bar Tab Controls & 16 New v3.2.0/v3.3.0 Native Widgets
-- Project: Vitrify / Glassyfi (dqxsyknngkiyfnaeornd)
-- Date: 2026-12-30
--
-- Strictly additive & 100% backward-compatible with live users:
--   - Does NOT touch latest_version_name, latest_version_code,
--     public_latest_version_code, or is_force_update on public.app_config.
--   - Uses ADD COLUMN IF NOT EXISTS and ON CONFLICT (widget_key) DO NOTHING.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Add bottom_bar_config jsonb column to public.app_config
-- -----------------------------------------------------------------------------
ALTER TABLE public.app_config
  ADD COLUMN IF NOT EXISTS bottom_bar_config jsonb;

UPDATE public.app_config
SET bottom_bar_config = '{
  "tabs": {
    "widgets":   { "visible": true, "audience": "all", "labelAr": null, "labelEn": null, "badgeText": null,   "badgeColorHex": null },
    "design":    { "visible": true, "audience": "all", "labelAr": null, "labelEn": null, "badgeText": "Beta", "badgeColorHex": "#0A84FF" },
    "depth":     { "visible": true, "audience": "all", "labelAr": null, "labelEn": null, "badgeText": null,   "badgeColorHex": null },
    "templates": { "visible": true, "audience": "all", "labelAr": null, "labelEn": null, "badgeText": null,   "badgeColorHex": null },
    "walls":     { "visible": true, "audience": "all", "labelAr": null, "labelEn": null, "badgeText": null,   "badgeColorHex": null }
  }
}'::jsonb
WHERE id = 1 AND bottom_bar_config IS NULL;

-- -----------------------------------------------------------------------------
-- 2. Register all 16 new v3.2.0/v3.3.0 native widgets (exact lowercase id keys
--    matching existing widgets_config convention, ON CONFLICT DO NOTHING)
-- -----------------------------------------------------------------------------
INSERT INTO public.widgets_config (
  widget_key,
  title_ar,
  title_en,
  category,
  is_pro,
  is_visible,
  is_new,
  target_audience,
  sort_order
)
VALUES
  ('thuluth_depth_prayer_wide',    'ساعة الثلث والصلوات',       'Thuluth Depth Prayer',  'dates',         false, true, true, 'all', 66),
  ('mashrabiya_prayer_wide',       'مشربية',                    'Mashrabiya Prayer',     'dates',         false, true, true, 'all', 67),
  ('royal_thuluth_calendar_large', 'النتيجة الزجاجية الشاملة',   'Royal Glass Calendar',  'dates',         false, true, true, 'all', 68),
  ('pharaoh_gold_clock',           'الفرعون الذهبي',            'Pharaoh Gold',          'digital_glass', false, true, true, 'all', 69),
  ('pharaoh_side_thuluth',         'جانبي فرعون مع يوم ثلث',     'Side Pharaoh Thuluth',  'digital_glass', false, true, true, 'all', 70),
  ('pharaoh_front_thuluth',        'فرعون مع يوم ثلث',          'Front Pharaoh Thuluth', 'digital_glass', false, true, true, 'all', 71),
  ('pharaoh_royal_gold',           'فرعون ملكي',                'Royal Gold Pharaoh',    'digital_glass', false, true, true, 'all', 72),
  ('liquid_tall_wide_clock',       'ساعة زجاجية مطولة عريضة',    'Tall Wide Glass',       'digital_glass', false, true, true, 'all', 73),
  ('liquid_tall_stacked_clock',    'ساعة زجاجية مطولة مكدسة',    'Tall Stacked Glass',    'digital_glass', false, true, true, 'all', 74),
  ('photo_calendar_square',        'تقويم بصورة',               'Photo Calendar',        'photos',        false, true, true, 'all', 75),
  ('photo_collage_grid',           'شبكة صور',                  'Photo Grid',            'photos',        false, true, true, 'all', 76),
  ('photo_story_banner',           'شريط صورة',                 'Photo Story',           'photos',        false, true, true, 'all', 77),
  ('photo_collage_triple',         'ثلاث صور',                  'Triple Photos',         'photos',        false, true, true, 'all', 78),
  ('photo_analog_clock',           'ساعة عقارب بالصورة',        'Photo Analog Clock',    'photos',        false, true, true, 'all', 79),
  ('photo_editorial_clock',        'ساعة عصرية بالصورة',        'Photo Editorial Clock', 'photos',        false, true, true, 'all', 80),
  ('photo_weather_clock_wide',     'ساعة وطقس بالصورة',         'Photo Weather Clock',   'photos',        false, true, true, 'all', 81)
ON CONFLICT (widget_key) DO NOTHING;

COMMIT;

-- -----------------------------------------------------------------------------
-- 3. Reload PostgREST schema cache
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
