-- =============================================================================
-- Migration: Vitrify v3.1.1 Live Football Widgets & Pro Grant Type Tracking
-- Project: Vitrify / Glassyfi (dqxsyknngkiyfnaeornd)
-- Date: 2026-12-23
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Remove retired duplicate sports widget if present
-- -----------------------------------------------------------------------------
DELETE FROM public.widgets_config
WHERE widget_key = 'sports_match_center_large';

-- -----------------------------------------------------------------------------
-- 2. Idempotently register the 7 canonical v3.1.1 Live Football widgets
--    (Matches live widgets_config columns: is_visible, is_pro, is_new, target_audience)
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
  ('sports_ticker_bar',      'شريط المباراة',        'Match Ticker',          'sports', false, true, true, 'all', 59),
  ('sports_match_wide',      'المباراة المباشرة',     'Live Match Card',       'sports', false, true, true, 'all', 60),
  ('sports_goals_wide',      'أحداث وأهداف المباراة', 'Match Events & Goals',  'sports', false, true, true, 'all', 61),
  ('sports_fixtures_wide',   'مباريات اليوم',        'Today''s Fixtures',     'sports', false, true, true, 'all', 62),
  ('sports_standings_large', 'جدول الترتيب',         'League Standings',      'sports', false, true, true, 'all', 63),
  ('sports_my_team_square',  'فريقي المفضل',         'My Team',               'sports', false, true, true, 'all', 64),
  ('sports_scorers_wide',    'الهدافين',             'Top Scorers',           'sports', false, true, true, 'all', 65)
ON CONFLICT (widget_key) DO UPDATE
SET
  title_ar   = EXCLUDED.title_ar,
  title_en   = EXCLUDED.title_en,
  category   = EXCLUDED.category,
  updated_at = now();

-- -----------------------------------------------------------------------------
-- 3. Track Pro grant source ('paid' vs 'free') on public.app_users
-- -----------------------------------------------------------------------------
ALTER TABLE public.app_users
  ADD COLUMN IF NOT EXISTS pro_grant_type text DEFAULT NULL;

-- -----------------------------------------------------------------------------
-- 4. Reload PostgREST schema cache
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
