-- =============================================================================
-- Migration: Add per-wallpaper allow_user_cutout_edit flag
-- Project: Vitrify / Glassyfi (dqxsyknngkiyfnaeornd)
-- Date: 2026-12-06
-- =============================================================================

ALTER TABLE public.wallpapers
  ADD COLUMN IF NOT EXISTS allow_user_cutout_edit boolean NOT NULL DEFAULT false;

NOTIFY pgrst, 'reload schema';
