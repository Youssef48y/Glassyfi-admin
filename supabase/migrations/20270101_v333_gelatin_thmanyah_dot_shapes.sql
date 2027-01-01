-- =============================================================================
-- Migration: v3.3.3 Additive Style Controls (Gelatin Glass, Thmanyah Sans, Dot Shapes)
-- Project: Vitrify / Glassyfi (dqxsyknngkiyfnaeornd)
-- Date: 2027-01-01
--
-- Strictly additive & 100% backwards-compatible:
--   - Does NOT touch public.app_config release/version columns.
--   - Uses ON CONFLICT (category, item_key) DO NOTHING so existing Pro/Hide
--     settings are never overwritten.
-- =============================================================================

BEGIN;

INSERT INTO public.style_controls (
  category,
  item_key,
  label_ar,
  label_en,
  is_pro,
  is_hidden,
  sort_order
)
VALUES
  -- Widget Glass Theme
  ('theme',         'GELATIN_GLASS',    'الزجاج الجلاتيني', 'Gelatin Glass',    false, false, 26),

  -- Thmanyah Sans Fonts
  ('arabic_font',   'thmanyah_sans',    'ثمانية',           'Thmanyah Sans',    false, false, 19),
  ('digit_font_ar', 'ar_thmanyah_sans', 'ثمانية',           'Thmanyah Sans AR', false, false, 19),
  ('digit_font_en', 'en_thmanyah_sans', 'ثمانية',           'Thmanyah Sans EN', false, false, 19),

  -- Progress Dot Shapes (all unlocked/Free by default)
  ('dot_shape',     'CIRCLE',           'دائرة',            'Circle',           false, false, 1),
  ('dot_shape',     'SQUARE',           'مربع',             'Square',           false, false, 2),
  ('dot_shape',     'DIAMOND',          'معين',             'Diamond',          false, false, 3),
  ('dot_shape',     'RING',             'حلقة',             'Ring',             false, false, 4),
  ('dot_shape',     'CROSS',            'إكس',              'Cross',            false, false, 5),
  ('dot_shape',     'PLUS',             'زائد',             'Plus',             false, false, 6)
ON CONFLICT (category, item_key) DO NOTHING;

COMMIT;

NOTIFY pgrst, 'reload schema';
