-- =============================================================================
-- Migration: Style Controls, Pre-Cutout Depth Wallpaper Columns & 5 New Widgets
-- Project: Vitrify / Glassyfi (dqxsyknngkiyfnaeornd)
-- Date: 2026-12-05
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. public.style_controls table (themes, clock digits, AR/EN fonts, glass styles)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.style_controls (
  category text NOT NULL,
  item_key text NOT NULL,
  label_ar text NOT NULL,
  label_en text NOT NULL,
  is_pro boolean NOT NULL DEFAULT false,
  is_hidden boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (category, item_key)
);

CREATE INDEX IF NOT EXISTS idx_style_controls_category_sort
  ON public.style_controls (category, sort_order, item_key);

ALTER TABLE public.style_controls ENABLE ROW LEVEL SECURITY;

-- Table grants matching public.widgets_config
GRANT SELECT ON TABLE public.style_controls TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.style_controls TO authenticated;
GRANT ALL ON TABLE public.style_controls TO service_role;

-- RLS Policies (public SELECT for Android app, admin writes via public.is_admin())
DROP POLICY IF EXISTS style_controls_public_select ON public.style_controls;
CREATE POLICY style_controls_public_select
  ON public.style_controls
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS style_controls_admin_insert ON public.style_controls;
CREATE POLICY style_controls_admin_insert
  ON public.style_controls
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS style_controls_admin_update ON public.style_controls;
CREATE POLICY style_controls_admin_update
  ON public.style_controls
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS style_controls_admin_delete ON public.style_controls;
CREATE POLICY style_controls_admin_delete
  ON public.style_controls
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Auto-update updated_at and bump app_config.config_revision (matching widgets_config)
DROP TRIGGER IF EXISTS trg_style_controls_updated_at ON public.style_controls;
CREATE TRIGGER trg_style_controls_updated_at
  BEFORE UPDATE ON public.style_controls
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_style_controls_bump_rev ON public.style_controls;
CREATE TRIGGER trg_style_controls_bump_rev
  AFTER INSERT OR UPDATE OR DELETE ON public.style_controls
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.touch_app_config_revision();

-- Enable Supabase Realtime on public.style_controls (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'style_controls'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.style_controls;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. Seed initial rows into public.style_controls (ON CONFLICT DO NOTHING)
-- -----------------------------------------------------------------------------
INSERT INTO public.style_controls (category, item_key, label_ar, label_en, is_pro, is_hidden, sort_order)
VALUES
  -- 2.1 theme (WidgetGlassCardStyle — 25 themes)
  ('theme', 'CLEAR_GLASS', 'شفاف', 'Clear', false, false, 1),
  ('theme', 'BRIGHT_GLASS', 'ساطع', 'Bright', false, false, 2),
  ('theme', 'SIRI_GLOW', 'سيري', 'Siri', false, false, 3),
  ('theme', 'FROSTED', 'ضبابي', 'Frosted', false, false, 4),
  ('theme', 'LIGHT_FROSTED', 'ضبابي فاتح', 'Light Frosted', false, false, 5),
  ('theme', 'DARK_FROSTED', 'ضبابي داكن', 'Dark Frosted', false, false, 6),
  ('theme', 'FROSTED_BLUR', 'زجاج ضبابي', 'Frosted Glass', false, false, 7),
  ('theme', 'LIGHT_GLASS', 'زجاج فاتح', 'Light Glass', false, false, 8),
  ('theme', 'DARK_GLASS', 'زجاج داكن', 'Dark Glass', false, false, 9),
  ('theme', 'LIQUID_GLASS', 'سائل', 'Liquid', false, false, 10),
  ('theme', 'CRYSTAL_GLASS', 'كريستال', 'Crystal', false, false, 11),
  ('theme', 'SATIN_GLASS', 'ساتان', 'Satin', false, false, 12),
  ('theme', 'CLOUD_GLASS', 'غيمة', 'Cloud', false, false, 13),
  ('theme', 'MIST_GLASS', 'ضباب', 'Mist', false, false, 14),
  ('theme', 'ICE_GLASS', 'جليد', 'Ice', false, false, 15),
  ('theme', 'SMOKE_GLASS', 'دخان', 'Smoke', false, false, 16),
  ('theme', 'NIGHT_GLASS', 'ليل', 'Night', false, false, 17),
  ('theme', 'MIRAGE_GLASS', 'سراب', 'Mirage', false, false, 18),
  ('theme', 'AURORA_GLASS', 'شفق', 'Aurora', false, false, 19),
  ('theme', 'PRISM_GLASS', 'منشور', 'Prism', false, false, 20),
  ('theme', 'VELVET_GLASS', 'مخمل', 'Velvet', false, false, 21),
  ('theme', 'DUSK_GLASS', 'غسق', 'Dusk', false, false, 22),
  ('theme', 'ONYX_GLASS', 'أونيكس', 'Onyx', false, false, 23),
  ('theme', 'GLOW_GLASS', 'وهج', 'Glow', false, false, 24),
  ('theme', 'SMOKED_OBSIDIAN', 'زجاج داكن فخم', 'Smoked Obsidian', false, false, 25),

  -- 2.2 glass_clock_style (GlassStyle — 8 styles)
  ('glass_clock_style', 'ORIGINAL_GLASSIFY', 'فيتريفاي الأصلي', 'Original Vitrify', false, false, 1),
  ('glass_clock_style', 'LIQUID_GLOW', 'زجاج مضيء', 'Liquid Frosted', false, false, 2),
  ('glass_clock_style', 'SMOKY_BEVEL', 'زجاج دخاني محفور', 'Smoky Bevel', false, false, 3),
  ('glass_clock_style', 'LIQUID_CHROME', 'زجاج كرومي', 'Liquid Chrome', false, false, 4),
  ('glass_clock_style', 'PRISMATIC_GLASS', 'زجاج منشوري', 'Prismatic Glass', false, false, 5),
  ('glass_clock_style', 'FROSTED_ICE', 'زجاج ثلجي', 'Frosted Ice', false, false, 6),
  ('glass_clock_style', 'SMOKED_OBSIDIAN_GLASS', 'زجاج دخاني', 'Smoked Obsidian', false, false, 7),
  ('glass_clock_style', 'CHAMPAGNE_GOLD', 'ذهبي شامبين', 'Champagne Gold', false, false, 8),

  -- 2.3 digit_font_ar (Arabic-Indic clock digits — 18 fonts)
  ('digit_font_ar', 'DEFAULT', 'الافتراضي', 'Default Calligraphic', false, false, 1),
  ('digit_font_ar', 'ar_lalezar', 'لاليزار عريض', 'Lalezar Poster', false, false, 2),
  ('digit_font_ar', 'ar_reem_kufi', 'ريم كوفي', 'Reem Kufi', false, false, 3),
  ('digit_font_ar', 'ar_noto_kufi', 'نوتو كوفي', 'Noto Kufi Bold', false, false, 4),
  ('digit_font_ar', 'ar_cairo', 'كايرو سميك', 'Cairo Black', false, false, 5),
  ('digit_font_ar', 'ar_rakkas', 'رقّاص فني', 'Rakkas Display', false, false, 6),
  ('digit_font_ar', 'ar_el_messiri', 'المسيري', 'El Messiri Bold', false, false, 7),
  ('digit_font_ar', 'ar_marhey', 'مرحي عصري', 'Marhey Playful', false, false, 8),
  ('digit_font_ar', 'ar_baloo', 'بالو دائري', 'Baloo Rounded', false, false, 9),
  ('digit_font_ar', 'ar_kufam', 'كوفام هندسي', 'Kufam Geometric', false, false, 10),
  ('digit_font_ar', 'ar_alexandria', 'الإسكندرية', 'Alexandria Bold', false, false, 11),
  ('digit_font_ar', 'ar_amiri', 'أميري نسخ', 'Amiri Naskh', false, false, 12),
  ('digit_font_ar', 'ar_aref_ruqaa', 'عارف رقعة', 'Aref Ruqaa', false, false, 13),
  ('digit_font_ar', 'ar_vazirmatn', 'وزيرمتن فخم', 'Vazirmatn Black', false, false, 14),
  ('digit_font_ar', 'ar_almarai', 'المراعي عريض', 'Almarai Bold', false, false, 15),
  ('digit_font_ar', 'ar_ibm_plex', 'آي بي إم عصري', 'IBM Plex Arabic', false, false, 16),
  ('digit_font_ar', 'ar_jomhuria', 'جمهورية بوستر', 'Jomhuria Poster', false, false, 17),
  ('digit_font_ar', 'ar_harmattan', 'هرمتان نسخي', 'Harmattan Naskh', false, false, 18),

  -- 2.4 digit_font_en (English/Latin clock digits — 18 fonts)
  ('digit_font_en', 'DEFAULT', 'الافتراضي', 'Bodoni Editorial', false, false, 1),
  ('digit_font_en', 'en_bebas_neue', 'بيباس مضغوط', 'Bebas Neue', false, false, 2),
  ('digit_font_en', 'en_anton', 'أنتون عريض', 'Anton Impact', false, false, 3),
  ('digit_font_en', 'en_unbounded', 'عريض حديث', 'Unbounded Wide', false, false, 4),
  ('digit_font_en', 'en_syne', 'ساين جريء', 'Syne Bold', false, false, 5),
  ('digit_font_en', 'en_orbitron', 'أوربيترون تقني', 'Orbitron Tech', false, false, 6),
  ('digit_font_en', 'en_doto', 'دوتو نقطي', 'Doto Matrix', false, false, 7),
  ('digit_font_en', 'en_silkscreen', 'بكسل رقمي', 'Silkscreen Pixel', false, false, 8),
  ('digit_font_en', 'en_instrument_serif', 'سيريف رفيع', 'Instrument Serif', false, false, 9),
  ('digit_font_en', 'en_space_grotesk', 'سبيس هندسي', 'Space Grotesk', false, false, 10),
  ('digit_font_en', 'en_outfit', 'أوتفيت ناعم', 'Outfit Rounded', false, false, 11),
  ('digit_font_en', 'en_cinzel', 'سينزل كلاسيكي', 'Cinzel Roman', false, false, 12),
  ('digit_font_en', 'en_abril_fatface', 'أبريل فاخر', 'Abril Luxury', false, false, 13),
  ('digit_font_en', 'en_audiowide', 'أوديوايد مستقبلي', 'Audiowide Aero', false, false, 14),
  ('digit_font_en', 'en_chakra_petch', 'شاكرا تقني', 'Chakra Petch', false, false, 15),
  ('digit_font_en', 'en_righteous', 'رايتشس دائري', 'Righteous Retro', false, false, 16),
  ('digit_font_en', 'en_black_ops', 'ستنسل جريء', 'Black Ops Stencil', false, false, 17),
  ('digit_font_en', 'en_bungee_inline', 'بانجي مزدوج', 'Bungee Inline', false, false, 18),

  -- 2.5 arabic_font (Arabic calligraphy/display fonts — 18 fonts)
  ('arabic_font', 'DEFAULT', 'ثلث كلاسيكي', 'Classic Thuluth', false, false, 1),
  ('arabic_font', 'amiri_bold', 'أميري نسخ', 'Amiri Naskh', false, false, 2),
  ('arabic_font', 'noto_naskh_arabic_bold', 'نوتو نسخ', 'Noto Naskh', false, false, 3),
  ('arabic_font', 'scheherazade_new_bold', 'شهرزاد', 'Scheherazade', false, false, 4),
  ('arabic_font', 'mirza_bold', 'ميرزا خطّي', 'Mirza Naskh', false, false, 5),
  ('arabic_font', 'katibeh_regular', 'كاتبة فني', 'Katibeh Artistic', false, false, 6),
  ('arabic_font', 'rakkas_regular', 'رقّاص بوستر', 'Rakkas Poster', false, false, 7),
  ('arabic_font', 'reem_kufi', 'ريم كوفي', 'Reem Kufi', false, false, 8),
  ('arabic_font', 'el_messiri_bold', 'المسيري', 'El Messiri', false, false, 9),
  ('arabic_font', 'cairo_bold', 'كايرو عريض', 'Cairo Bold', false, false, 10),
  ('arabic_font', 'alexandria_bold', 'الإسكندرية', 'Alexandria Bold', false, false, 11),
  ('arabic_font', 'tajawal_bold', 'تجوّل عريض', 'Tajawal Bold', false, false, 12),
  ('arabic_font', 'readex_pro_bold', 'ريدكس برو', 'Readex Pro', false, false, 13),
  ('arabic_font', 'marhey_bold', 'مرحي عصري', 'Marhey Modern', false, false, 14),
  ('arabic_font', 'harmattan_bold', 'هرمتان خطّي', 'Harmattan Naskh', false, false, 15),
  ('arabic_font', 'lateef_bold', 'لطيف نسخي', 'Lateef Naskh', false, false, 16),
  ('arabic_font', 'almarai_extrabold', 'المراعي عريض', 'Almarai Bold', false, false, 17),
  ('arabic_font', 'zain_bold', 'زين عصري', 'Zain Modern', false, false, 18),

  -- 2.6 english_font (English "HELLO" display fonts — 20 fonts)
  ('english_font', 'DEFAULT', 'بودوني كلاسيكي', 'Bodoni Editorial', false, false, 1),
  ('english_font', 'cinzel', 'سينزل روماني', 'Cinzel Roman', false, false, 2),
  ('english_font', 'poiret_one', 'بواريه ديكو', 'Poiret Deco', false, false, 3),
  ('english_font', 'outfit', 'أوتفيت عصري', 'Outfit Modern', false, false, 4),
  ('english_font', 'space_grotesk', 'سبيس هندسي', 'Space Grotesk', false, false, 5),
  ('english_font', 'syne', 'ساين جريء', 'Syne Avant-Garde', false, false, 6),
  ('english_font', 'unbounded', 'عريض حديث', 'Unbounded Wide', false, false, 7),
  ('english_font', 'doto', 'دوتو نقطي', 'Doto Matrix', false, false, 8),
  ('english_font', 'codystar', 'كوديستار منقّط', 'Codystar Dotted', false, false, 9),
  ('english_font', 'monoton', 'مونوتون مخطّط', 'Monoton Striped', false, false, 10),
  ('english_font', 'tourney', 'تورني مفرّغ', 'Tourney Inline', false, false, 11),
  ('english_font', 'bungee_shade', 'بانجي ثلاثي الأبعاد', 'Bungee 3D Shade', false, false, 12),
  ('english_font', 'bebas_neue', 'بيباس مضغوط', 'Bebas Condensed', false, false, 13),
  ('english_font', 'anton', 'أنتون عريض', 'Anton Poster', false, false, 14),
  ('english_font', 'orbitron', 'أوربيترون تقني', 'Orbitron Tech', false, false, 15),
  ('english_font', 'major_mono', 'ميجور أحادي', 'Major Mono', false, false, 16),
  ('english_font', 'instrument_serif', 'سيريف رفيع', 'Instrument Serif', false, false, 17),
  ('english_font', 'abril_fatface', 'أبريل فاخر', 'Abril Fatface', false, false, 18),
  ('english_font', 'bungee_outline', 'بانجي مفرّغ', 'Bungee Outline', false, false, 19),
  ('english_font', 'michroma', 'ميكروما عريض', 'Michroma Wide', false, false, 20)
ON CONFLICT (category, item_key) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. Pre-cutout transparent PNG columns on public.wallpapers
-- -----------------------------------------------------------------------------
ALTER TABLE public.wallpapers ADD COLUMN IF NOT EXISTS foreground_url text;
ALTER TABLE public.wallpapers ADD COLUMN IF NOT EXISTS night_foreground_url text;

-- -----------------------------------------------------------------------------
-- 4. Upsert 5 new widgets into public.widgets_config (lowercase_snake_case)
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
  ('weekdays_editorial_en', 'أيام إنجليزي', 'Editorial Day', 'dates', false, true, true, 'all', 54),
  ('months_editorial_en', 'شهور إنجليزي', 'Editorial Month', 'dates', false, true, true, 'all', 55),
  ('app_folder_bar', 'مجلد شريط', 'App Bar Folder', 'apps', false, true, true, 'all', 56),
  ('app_folder_square', 'مجلد مربع', 'App Square Folder', 'apps', false, true, true, 'all', 57),
  ('app_folder_wide', 'مجلد عريض', 'App Wide Folder', 'apps', false, true, true, 'all', 58)
ON CONFLICT (widget_key) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 5. Reload PostgREST schema cache
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
