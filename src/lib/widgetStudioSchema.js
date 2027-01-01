/**
 * Canonical Dynamic Engine v2 Schema, Token Catalog, Presets, Normalizer & Starter Templates
 * Used by Vitrify Admin Visual Widget Studio and consumed by Vitrify Android v3.2.0+ (min_version_code >= 11).
 */

export const ENGINE_V2_VERSION = 2;
export const DEFAULT_NEW_WIDGET_MIN_VERSION = 11;
export const DEFAULT_NEW_WIDGET_AUDIENCE = 'dev';

export const ALLOWED_ASPECTS = ['2x2', '4x2', '4x1', '4x4'];
export const ALLOWED_LAYER_TYPES = [
  'text',
  'analog_clock',
  'progress_ring',
  'progress_bar',
  'image',
  'weather_icon',
  'shape',
];

export const BG_STYLE_PRESETS = [
  {
    id: 'liquid_glass',
    labelAr: 'زجاج سائل',
    labelEn: 'Liquid Glass',
    previewSwatch: 'linear-gradient(135deg, rgba(255,255,255,0.28), rgba(255,255,255,0.08))',
    defaultColor: '#1E2330',
    defaultTintOpacity: 0.24,
    defaultBorderOpacity: 0.36,
  },
  {
    id: 'frosted_blur',
    labelAr: 'زجاج بلوري',
    labelEn: 'Frosted Blur',
    previewSwatch: 'linear-gradient(135deg, rgba(236,242,255,0.24), rgba(180,196,226,0.12))',
    defaultColor: '#252B37',
    defaultTintOpacity: 0.32,
    defaultBorderOpacity: 0.28,
  },
  {
    id: 'clear_glass',
    labelAr: 'زجاج شفاف',
    labelEn: 'Clear Glass',
    previewSwatch: 'linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.03))',
    defaultColor: '#FFFFFF',
    defaultTintOpacity: 0.1,
    defaultBorderOpacity: 0.38,
  },
  {
    id: 'dark_glass',
    labelAr: 'زجاج داكن',
    labelEn: 'Dark Glass',
    previewSwatch: 'linear-gradient(135deg, rgba(16,18,24,0.82), rgba(28,31,42,0.68))',
    defaultColor: '#0E1016',
    defaultTintOpacity: 0.68,
    defaultBorderOpacity: 0.22,
  },
  {
    id: 'light_glass',
    labelAr: 'زجاج فاتح',
    labelEn: 'Light Glass',
    previewSwatch: 'linear-gradient(135deg, rgba(255,255,255,0.74), rgba(226,232,244,0.52))',
    defaultColor: '#F5F7FA',
    defaultTintOpacity: 0.64,
    defaultBorderOpacity: 0.52,
  },
  {
    id: 'siri_glass',
    labelAr: 'سيري متوهج',
    labelEn: 'Siri Glass',
    previewSwatch: 'linear-gradient(135deg, rgba(56,189,248,0.34), rgba(168,85,247,0.32), rgba(244,114,182,0.28))',
    defaultColor: '#1B1F36',
    defaultTintOpacity: 0.34,
    defaultBorderOpacity: 0.42,
  },
  {
    id: 'crystal_glass',
    labelAr: 'كريستال لامع',
    labelEn: 'Crystal Glass',
    previewSwatch: 'linear-gradient(135deg, rgba(255,255,255,0.34), rgba(147,197,253,0.16), rgba(255,255,255,0.14))',
    defaultColor: '#1E293B',
    defaultTintOpacity: 0.28,
    defaultBorderOpacity: 0.46,
  },
  {
    id: 'gelatin_glass',
    labelAr: 'الزجاج الجلاتيني',
    labelEn: 'Gelatin Glass',
    previewSwatch: 'linear-gradient(145deg, rgba(255,255,255,0.42), rgba(165,243,252,0.22), rgba(196,181,253,0.18))',
    defaultColor: '#25324B',
    defaultTintOpacity: 0.26,
    defaultBorderOpacity: 0.5,
  },
  {
    id: 'solid',
    labelAr: 'لون صلب',
    labelEn: 'Solid',
    previewSwatch: '#1E222A',
    defaultColor: '#1E222A',
    defaultTintOpacity: 1,
    defaultBorderOpacity: 0.16,
  },
  {
    id: 'gradient',
    labelAr: 'تدرج لوني',
    labelEn: 'Gradient',
    previewSwatch: 'linear-gradient(135deg, #2B3550, #121622)',
    defaultColor: '#2B3550',
    defaultTintOpacity: 1,
    defaultBorderOpacity: 0.2,
  },
  {
    id: 'transparent',
    labelAr: 'شفاف بالكامل',
    labelEn: 'Transparent',
    previewSwatch: 'repeating-conic-gradient(#2c303a 0% 25%, #1d2027 0% 50%) 50% / 12px 12px',
    defaultColor: '#000000',
    defaultTintOpacity: 0,
    defaultBorderOpacity: 0,
  },
];

export const WALLPAPER_BACKDROPS = [
  {
    id: 'aurora',
    labelAr: 'أورورا زجاجية',
    background:
      'radial-gradient(circle at 18% 22%, rgba(56,189,248,0.52), transparent 48%), radial-gradient(circle at 82% 28%, rgba(168,85,247,0.48), transparent 46%), radial-gradient(circle at 52% 84%, rgba(16,185,129,0.42), transparent 52%), linear-gradient(145deg, #090D18 0%, #151B2E 52%, #0B1220 100%)',
  },
  {
    id: 'sunset',
    labelAr: 'غروب دافئ',
    background:
      'radial-gradient(circle at 22% 20%, rgba(251,146,60,0.62), transparent 46%), radial-gradient(circle at 78% 72%, rgba(236,72,153,0.52), transparent 50%), linear-gradient(155deg, #1E1024 0%, #3A1A36 48%, #161426 100%)',
  },
  {
    id: 'ocean',
    labelAr: 'محيط سماوي',
    background:
      'radial-gradient(circle at 75% 18%, rgba(125,211,252,0.55), transparent 44%), radial-gradient(circle at 20% 82%, rgba(37,99,235,0.58), transparent 52%), linear-gradient(150deg, #07172C 0%, #0E2A47 50%, #081523 100%)',
  },
  {
    id: 'obsidian',
    labelAr: 'داكن هادئ',
    background:
      'radial-gradient(circle at 50% 0%, rgba(255,255,255,0.12), transparent 52%), linear-gradient(160deg, #121418 0%, #1C2027 55%, #0F1115 100%)',
  },
];

/**
 * Canonical Vitrify Built-in Font Catalog — matches Android ClockDigitFontCatalog.kt exact IDs.
 * 1 Default + 17 Arabic Google Fonts + 17 English/Clock Digit Display Google Fonts = 35 entries.
 * Single-weight display fonts deliberately omit :wght@... to avoid Google Fonts CSS2 HTTP 400.
 */
export const VITRIFY_FONT_CATALOG = [
  // Default
  {
    id: 'DEFAULT',
    group: 'default',
    labelAr: 'الخط الافتراضي للتطبيق',
    labelEn: 'App Default',
    sampleText: '12:30 — فيتريفاي',
    cssFamily: "'IBM Plex Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif",
    googleFamily: null,
  },

  // 17 Arabic Fonts (exact Android IDs)
  {
    id: 'ar_cairo',
    group: 'ar',
    labelAr: 'القاهرة',
    labelEn: 'Cairo',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Cairo', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Cairo:wght@400;600;700;800',
  },
  {
    id: 'ar_alexandria',
    group: 'ar',
    labelAr: 'الإسكندرية',
    labelEn: 'Alexandria',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Alexandria', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Alexandria:wght@400;600;700;800',
  },
  {
    id: 'ar_almarai',
    group: 'ar',
    labelAr: 'المراعي',
    labelEn: 'Almarai',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Almarai', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Almarai:wght@400;700;800',
  },
  {
    id: 'ar_amiri',
    group: 'ar',
    labelAr: 'أميري (نسخ تراثي)',
    labelEn: 'Amiri',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Amiri', serif",
    googleFamily: 'Amiri:wght@400;700',
  },
  {
    id: 'ar_aref_ruqaa',
    group: 'ar',
    labelAr: 'عارف رقعة',
    labelEn: 'Aref Ruqaa',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Aref Ruqaa', serif",
    googleFamily: 'Aref+Ruqaa:wght@400;700',
  },
  {
    id: 'ar_reem_kufi',
    group: 'ar',
    labelAr: 'ريم كوفي',
    labelEn: 'Reem Kufi',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Reem Kufi', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Reem+Kufi:wght@400;600;700',
  },
  {
    id: 'ar_noto_kufi',
    group: 'ar',
    labelAr: 'نوتو كوفي',
    labelEn: 'Noto Kufi Arabic',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Noto Kufi Arabic', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Noto+Kufi+Arabic:wght@400;600;700;800',
  },
  {
    id: 'ar_lalezar',
    group: 'ar',
    labelAr: 'لاليزار (عريض فني)',
    labelEn: 'Lalezar',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Lalezar', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Lalezar',
    singleWeight: true,
  },
  {
    id: 'ar_rakkas',
    group: 'ar',
    labelAr: 'رقاص (عربي كلاسيك)',
    labelEn: 'Rakkas',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Rakkas', serif",
    googleFamily: 'Rakkas',
    singleWeight: true,
  },
  {
    id: 'ar_el_messiri',
    group: 'ar',
    labelAr: 'المسيري',
    labelEn: 'El Messiri',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'El Messiri', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'El+Messiri:wght@400;600;700',
  },
  {
    id: 'ar_marhey',
    group: 'ar',
    labelAr: 'مرحي',
    labelEn: 'Marhey',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Marhey', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Marhey:wght@400;600;700',
  },
  {
    id: 'ar_baloo',
    group: 'ar',
    labelAr: 'بالو بهيجان',
    labelEn: 'Baloo Bhaijaan 2',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Baloo Bhaijaan 2', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Baloo+Bhaijaan+2:wght@400;600;700;800',
  },
  {
    id: 'ar_kufam',
    group: 'ar',
    labelAr: 'كوفام',
    labelEn: 'Kufam',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Kufam', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Kufam:wght@400;600;700;800',
  },
  {
    id: 'ar_vazirmatn',
    group: 'ar',
    labelAr: 'وزير متن',
    labelEn: 'Vazirmatn',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Vazirmatn', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Vazirmatn:wght@400;600;700;800',
  },
  {
    id: 'ar_ibm_plex',
    group: 'ar',
    labelAr: 'آي بي إم بليكس',
    labelEn: 'IBM Plex Sans Arabic',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'IBM+Plex+Sans+Arabic:wght@400;500;600;700',
    preloadedInIndex: true,
  },
  {
    id: 'ar_jomhuria',
    group: 'ar',
    labelAr: 'الجمهورية (طويل جريء)',
    labelEn: 'Jomhuria',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Jomhuria', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Jomhuria',
    singleWeight: true,
  },
  {
    id: 'ar_harmattan',
    group: 'ar',
    labelAr: 'هارماتان',
    labelEn: 'Harmattan',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'Harmattan', 'IBM Plex Sans Arabic', sans-serif",
    googleFamily: 'Harmattan:wght@400;600;700',
  },
  {
    id: 'ar_thmanyah_sans',
    group: 'ar',
    labelAr: 'ثمانية',
    labelEn: 'Thmanyah Sans',
    sampleText: 'الخميس ١٢:٣٠ — فيتريفاي',
    cssFamily: "'IBM Plex Sans Arabic', sans-serif",
    googleFamily: null,
  },

  // 17 English / Clock Digit Display Fonts (exact Android IDs)
  {
    id: 'en_bebas_neue',
    group: 'en',
    labelAr: 'Bebas Neue (أرقام طويلة)',
    labelEn: 'Bebas Neue',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Bebas Neue', sans-serif",
    googleFamily: 'Bebas+Neue',
    singleWeight: true,
  },
  {
    id: 'en_anton',
    group: 'en',
    labelAr: 'Anton (عريض قوي)',
    labelEn: 'Anton',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Anton', sans-serif",
    googleFamily: 'Anton',
    singleWeight: true,
  },
  {
    id: 'en_unbounded',
    group: 'en',
    labelAr: 'Unbounded (عصري عريض)',
    labelEn: 'Unbounded',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Unbounded', sans-serif",
    googleFamily: 'Unbounded:wght@400;600;700;800',
  },
  {
    id: 'en_syne',
    group: 'en',
    labelAr: 'Syne (جريء فني)',
    labelEn: 'Syne',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Syne', sans-serif",
    googleFamily: 'Syne:wght@400;600;700;800',
  },
  {
    id: 'en_orbitron',
    group: 'en',
    labelAr: 'Orbitron (رقمي تقني)',
    labelEn: 'Orbitron',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Orbitron', sans-serif",
    googleFamily: 'Orbitron:wght@400;600;700;800',
  },
  {
    id: 'en_doto',
    group: 'en',
    labelAr: 'Doto (نقطي Matrix)',
    labelEn: 'Doto',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Doto', 'JetBrains Mono', monospace",
    googleFamily: 'Doto:wght@400;600;700;800',
  },
  {
    id: 'en_silkscreen',
    group: 'en',
    labelAr: 'Silkscreen (بيكسل)',
    labelEn: 'Silkscreen',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Silkscreen', monospace",
    googleFamily: 'Silkscreen:wght@400;700',
  },
  {
    id: 'en_instrument_serif',
    group: 'en',
    labelAr: 'Instrument Serif (تحريري)',
    labelEn: 'Instrument Serif',
    sampleText: '12:30 • Vitrify',
    cssFamily: "'Instrument Serif', serif",
    googleFamily: 'Instrument+Serif',
    singleWeight: true,
  },
  {
    id: 'en_space_grotesk',
    group: 'en',
    labelAr: 'Space Grotesk (هندسي)',
    labelEn: 'Space Grotesk',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Space Grotesk', sans-serif",
    googleFamily: 'Space+Grotesk:wght@400;600;700',
  },
  {
    id: 'en_outfit',
    group: 'en',
    labelAr: 'Outfit (نظيف حديث)',
    labelEn: 'Outfit',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Outfit', sans-serif",
    googleFamily: 'Outfit:wght@400;600;700;800',
  },
  {
    id: 'en_cinzel',
    group: 'en',
    labelAr: 'Cinzel (كلاسيك فاخر)',
    labelEn: 'Cinzel',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Cinzel', serif",
    googleFamily: 'Cinzel:wght@400;600;700;800',
  },
  {
    id: 'en_abril_fatface',
    group: 'en',
    labelAr: 'Abril Fatface (عرض فاخر)',
    labelEn: 'Abril Fatface',
    sampleText: '12:30 • Vitrify',
    cssFamily: "'Abril Fatface', serif",
    googleFamily: 'Abril+Fatface',
    singleWeight: true,
  },
  {
    id: 'en_audiowide',
    group: 'en',
    labelAr: 'Audiowide (مستقبلي)',
    labelEn: 'Audiowide',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Audiowide', sans-serif",
    googleFamily: 'Audiowide',
    singleWeight: true,
  },
  {
    id: 'en_chakra_petch',
    group: 'en',
    labelAr: 'Chakra Petch (رياضي حاد)',
    labelEn: 'Chakra Petch',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Chakra Petch', sans-serif",
    googleFamily: 'Chakra+Petch:wght@400;600;700',
  },
  {
    id: 'en_righteous',
    group: 'en',
    labelAr: 'Righteous (مستدير عصري)',
    labelEn: 'Righteous',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Righteous', sans-serif",
    googleFamily: 'Righteous',
    singleWeight: true,
  },
  {
    id: 'en_black_ops',
    group: 'en',
    labelAr: 'Black Ops One (عسكري)',
    labelEn: 'Black Ops One',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Black Ops One', sans-serif",
    googleFamily: 'Black+Ops+One',
    singleWeight: true,
  },
  {
    id: 'en_bungee_inline',
    group: 'en',
    labelAr: 'Bungee Inline (مخطط فني)',
    labelEn: 'Bungee Inline',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'Bungee Inline', sans-serif",
    googleFamily: 'Bungee+Inline',
    singleWeight: true,
  },
  {
    id: 'en_thmanyah_sans',
    group: 'en',
    labelAr: 'ثمانية (إنجليزي)',
    labelEn: 'Thmanyah Sans',
    sampleText: '12:30 • VITRIFY',
    cssFamily: "'IBM Plex Sans Arabic', -apple-system, sans-serif",
    googleFamily: null,
  },
];

// Backward-compatible alias for any callers importing STUDIO_BUNDLED_FONTS
export const STUDIO_BUNDLED_FONTS = VITRIFY_FONT_CATALOG;

export const LEGACY_FONT_ID_MAP = {
  thmanyah_sans: 'ar_thmanyah_sans',
  cairo_bold: 'ar_cairo',
  alexandria_bold: 'ar_alexandria',
  amiri_bold: 'ar_amiri',
  reem_kufi: 'ar_reem_kufi',
  el_messiri_bold: 'ar_el_messiri',
  tajawal_bold: 'ar_almarai',
  marhey_bold: 'ar_marhey',
  bebas_neue: 'en_bebas_neue',
  orbitron: 'en_orbitron',
  cinzel: 'en_cinzel',
  space_grotesk: 'en_space_grotesk',
  syne: 'en_syne',
  unbounded: 'en_unbounded',
  doto: 'en_doto',
  instrument_serif: 'en_instrument_serif',
  abril_fatface: 'en_abril_fatface',
  outfit: 'en_outfit',
};

export function normalizeFontId(fontId) {
  if (!fontId || typeof fontId !== 'string') return 'DEFAULT';
  const trimmed = fontId.trim();
  if (!trimmed) return 'DEFAULT';
  if (VITRIFY_FONT_CATALOG.some((f) => f.id === trimmed)) return trimmed;
  if (LEGACY_FONT_ID_MAP[trimmed]) return LEGACY_FONT_ID_MAP[trimmed];
  return 'DEFAULT';
}

export function resolveVitrifyFont(fontId) {
  const canonicalId = normalizeFontId(fontId);
  return VITRIFY_FONT_CATALOG.find((f) => f.id === canonicalId) || VITRIFY_FONT_CATALOG[0];
}

export const STUDIO_TOKEN_GROUPS = [
  {
    id: 'time',
    labelAr: 'الوقت',
    tokens: [
      { token: '{{time_24}}', labelAr: 'الوقت 24س' },
      { token: '{{time_12}}', labelAr: 'الوقت 12س' },
      { token: '{{ampm}}', labelAr: 'AM/PM' },
      { token: '{{ampm_ar}}', labelAr: 'ص / م' },
      { token: '{{hour}}', labelAr: 'الساعة' },
      { token: '{{minute}}', labelAr: 'الدقيقة' },
      { token: '{{seconds}}', labelAr: 'الثواني' },
    ],
  },
  {
    id: 'date',
    labelAr: 'التاريخ',
    tokens: [
      { token: '{{day_ar}}', labelAr: 'اليوم عربي' },
      { token: '{{day_en}}', labelAr: 'اليوم EN' },
      { token: '{{day_num}}', labelAr: 'رقم اليوم' },
      { token: '{{month_ar}}', labelAr: 'الشهر عربي' },
      { token: '{{month_en}}', labelAr: 'الشهر EN' },
      { token: '{{date_ar}}', labelAr: 'تاريخ عربي' },
      { token: '{{date_en}}', labelAr: 'تاريخ EN' },
      { token: '{{year}}', labelAr: 'السنة' },
    ],
  },
  {
    id: 'hijri',
    labelAr: 'الهجري',
    tokens: [
      { token: '{{hijri_date}}', labelAr: 'تاريخ هجري' },
      { token: '{{hijri_day}}', labelAr: 'يوم هجري' },
      { token: '{{hijri_month}}', labelAr: 'شهر هجري' },
      { token: '{{hijri_year}}', labelAr: 'سنة هجرية' },
    ],
  },
  {
    id: 'weather',
    labelAr: 'الطقس',
    tokens: [
      { token: '{{temp}}', labelAr: 'الحرارة °' },
      { token: '{{temp_num}}', labelAr: 'رقم الحرارة' },
      { token: '{{weather_cond_ar}}', labelAr: 'الحالة عربي' },
      { token: '{{weather_cond_en}}', labelAr: 'الحالة EN' },
      { token: '{{city}}', labelAr: 'المدينة' },
      { token: '{{high_low}}', labelAr: 'العظمى/الصغرى' },
      { token: '{{humidity}}', labelAr: 'الرطوبة' },
    ],
  },
  {
    id: 'prayer',
    labelAr: 'الصلاة',
    tokens: [
      { token: '{{next_prayer_ar}}', labelAr: 'الصلاة القادمة' },
      { token: '{{next_prayer_en}}', labelAr: 'Next Prayer' },
      { token: '{{next_prayer_time}}', labelAr: 'وقت القادمة' },
      { token: '{{next_prayer_countdown}}', labelAr: 'العد التنازلي' },
      { token: '{{fajr}}', labelAr: 'الفجر' },
      { token: '{{dhuhr}}', labelAr: 'الظهر' },
      { token: '{{asr}}', labelAr: 'العصر' },
      { token: '{{maghrib}}', labelAr: 'المغرب' },
      { token: '{{isha}}', labelAr: 'العشاء' },
    ],
  },
  {
    id: 'device',
    labelAr: 'البطارية والتقدم',
    tokens: [
      { token: '{{battery_pct}}', labelAr: 'البطارية %' },
      { token: '{{battery_num}}', labelAr: 'رقم البطارية' },
      { token: '{{storage_pct}}', labelAr: 'التخزين %' },
      { token: '{{storage_free}}', labelAr: 'المساحة المتاحة' },
      { token: '{{day_progress_pct}}', labelAr: 'تقدم اليوم %' },
      { token: '{{year_progress_pct}}', labelAr: 'تقدم السنة %' },
      { token: '{{days_left_year}}', labelAr: 'المتبقي من السنة' },
    ],
  },
  {
    id: 'quote',
    labelAr: 'اقتباس وآية',
    tokens: [
      { token: '{{daily_quote}}', labelAr: 'حكمة اليوم' },
      { token: '{{daily_ayah}}', labelAr: 'آية اليوم' },
    ],
  },
];

export const PROGRESS_BINDINGS = [
  { value: 'battery', labelAr: 'نسبة البطارية', defaultPreview: 0.84 },
  { value: 'storage', labelAr: 'مساحة التخزين', defaultPreview: 0.62 },
  { value: 'day_progress', labelAr: 'تقدم اليوم', defaultPreview: 0.58 },
  { value: 'year_progress', labelAr: 'تقدم السنة', defaultPreview: 0.74 },
  { value: 'prayer_progress', labelAr: 'تقدم وقت الصلاة', defaultPreview: 0.68 },
];

export const ANALOG_DIAL_STYLES = [
  { value: 'minimal', labelAr: 'مينيمال (4 علامات)' },
  { value: 'ticks_12', labelAr: '12 شرطة' },
  { value: 'ticks_60', labelAr: '60 شرطة دقيقة' },
  { value: 'dots', labelAr: 'نقاط ناعمة' },
  { value: 'arabic_numerals', labelAr: 'أرقام عربية' },
  { value: 'roman_numerals', labelAr: 'أرقام رومانية' },
  { value: 'none', labelAr: 'بدون ميناء' },
];

export const ANALOG_HAND_STYLES = [
  { value: 'classic', labelAr: 'كلاسيكي' },
  { value: 'modern_pill', labelAr: 'كبسولة عصرية' },
  { value: 'thin_needle', labelAr: 'إبرة رفيعة' },
  { value: 'swiss_railway', labelAr: 'سويسري' },
];

export const IMAGE_MASK_SHAPES = [
  { value: 'none', labelAr: 'بدون قص' },
  { value: 'rounded', labelAr: 'زوايا ناعمة' },
  { value: 'circle', labelAr: 'دائري' },
  { value: 'squircle', labelAr: 'مربع منحني' },
  { value: 'heart', labelAr: 'قلب' },
  { value: 'arch', labelAr: 'قوس معماري' },
];

export const WEATHER_CONDITIONS = [
  { value: 'sunny', labelAr: 'مشمس' },
  { value: 'partly_cloudy', labelAr: 'غائم جزئياً' },
  { value: 'cloudy', labelAr: 'غائم' },
  { value: 'rain', labelAr: 'ممطر' },
  { value: 'storm', labelAr: 'عاصف' },
  { value: 'night_clear', labelAr: 'ليل صافي' },
  { value: 'snow', labelAr: 'ثلجي' },
];

export const WEATHER_ICON_STYLES = [
  { value: 'glass_color', labelAr: 'ملوّن زجاجي' },
  { value: 'monochrome', labelAr: 'أحادي نقي' },
  { value: 'outline', labelAr: 'خطوط رفيعة' },
];

export const SHAPE_KINDS = [
  { value: 'subcard', labelAr: 'بطاقة فرعية زجاجية' },
  { value: 'pill', labelAr: 'كبسولة (Pill)' },
  { value: 'rect', labelAr: 'مستطيل' },
  { value: 'circle', labelAr: 'دائرة' },
  { value: 'line', labelAr: 'خط فاصل' },
];

export const LAYER_TYPES_META = {
  text: { labelAr: 'نص حي / توكن', shortAr: 'نص' },
  analog_clock: { labelAr: 'ساعة عقارب', shortAr: 'عقارب' },
  progress_ring: { labelAr: 'حلقة تقدم', shortAr: 'حلقة' },
  progress_bar: { labelAr: 'شريط تقدم', shortAr: 'شريط' },
  image: { labelAr: 'صورة / زخرفة PNG', shortAr: 'صورة' },
  weather_icon: { labelAr: 'أيقونة طقس', shortAr: 'طقس' },
  shape: { labelAr: 'شكل / بطاقة', shortAr: 'شكل' },
};

const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
const EN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function pad2(num) {
  return String(num).padStart(2, '0');
}

function getHijriParts(date) {
  try {
    const parts = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).formatToParts(date);
    const day = parts.find((p) => p.type === 'day')?.value || '14';
    const month = parts.find((p) => p.type === 'month')?.value || 'رجب';
    const year = parts.find((p) => p.type === 'year')?.value || '1448';
    return { day, month, year, full: `${day} ${month} ${year} هـ` };
  } catch {
    return { day: '14', month: 'رجب', year: '1448', full: '14 رجب 1448 هـ' };
  }
}

export function getBindingPreviewValue(binding, now = new Date(), customMetrics = {}) {
  if (typeof customMetrics[binding] === 'number' && Number.isFinite(customMetrics[binding])) {
    return Math.max(0, Math.min(1, customMetrics[binding]));
  }
  if (binding === 'day_progress') {
    const mins = now.getHours() * 60 + now.getMinutes();
    return Math.max(0.02, Math.min(1, mins / 1440));
  }
  if (binding === 'year_progress') {
    const start = new Date(now.getFullYear(), 0, 1);
    const end = new Date(now.getFullYear() + 1, 0, 1);
    return Math.max(0.01, Math.min(1, (now - start) / (end - start)));
  }
  const found = PROGRESS_BINDINGS.find((b) => b.value === binding);
  return found ? found.defaultPreview : 0.72;
}

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/**
 * Converts ASCII digits 0-9 into Arabic-Indic digits ٠١٢٣٤٥٦٧٨٩ for live preview rendering.
 */
export function toArabicIndicDigits(value) {
  return String(value ?? '').replace(/[0-9]/g, (d) => ARABIC_INDIC_DIGITS[Number(d)]);
}

/**
 * Converts Arabic-Indic digits ٠-٩ back to Latin 0-9 (useful when Intl Hijri emits Arabic-Indic while 123 mode is active).
 */
export function toLatinDigits(value) {
  return String(value ?? '').replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
}

export function formatNumeralPreview(value, numeralSystem = 'latin') {
  const str = String(value ?? '');
  return numeralSystem === 'arabic_indic' ? toArabicIndicDigits(str) : toLatinDigits(str);
}

const CLOCK_OR_DIGIT_TOKEN_RE =
  /\{\{\s*(time_24|time_12|hour|minute|seconds|ampm|temp|temp_num|high_low|humidity|next_prayer_countdown|battery_pct|battery_num|storage_pct|storage_free|day_progress_pct|year_progress_pct|day_num|year)\s*\}\}/i;

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF]/;
const ARABIC_TOKEN_RE =
  /\{\{\s*(day_ar|month_ar|date_ar|hijri_date|hijri_day|hijri_month|hijri_year|weather_cond_ar|city|next_prayer_ar|ampm_ar|daily_quote|daily_ayah|days_left_year)\s*\}\}/i;

/**
 * Classifies whether a text layer is primarily a Clock / Numeric Display layer vs an Arabic Text layer.
 * Used by the 1-tap "الخط الافتراضي للودجيت" applicator in Widget Studio Settings.
 */
export function isClockOrDigitTextLayer(layer) {
  if (!layer || layer.type !== 'text') return false;
  const text = String(layer.text || '');
  if (ARABIC_TOKEN_RE.test(text) || ARABIC_SCRIPT_RE.test(text)) {
    return false;
  }
  if (CLOCK_OR_DIGIT_TOKEN_RE.test(text)) {
    return true;
  }
  const resolvedFont = resolveVitrifyFont(layer.fontId);
  if (resolvedFont.group === 'en') return true;
  return /^[\s0-9:./%°+\-A-Za-z⚡💧•]+$/.test(text.trim());
}

/**
 * Resolves all Dynamic Engine v2 {{token}} placeholders into live realistic preview values.
 * Never mutates the underlying {{token}} string in layout_json.
 */
export function resolvePreviewTokens(
  rawText,
  now = new Date(),
  previewMetrics = {},
  { numeralSystem = 'latin' } = {},
) {
  if (typeof rawText !== 'string') return '';

  if (!rawText.includes('{{')) {
    return numeralSystem === 'arabic_indic' ? toArabicIndicDigits(rawText) : rawText;
  }

  const hours24 = now.getHours();
  const hours12 = hours24 % 12 || 12;
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const isPm = hours24 >= 12;

  const dayIdx = now.getDay();
  const dayNum = now.getDate();
  const monthIdx = now.getMonth();
  const year = now.getFullYear();

  const hijri = getHijriParts(now);

  const batteryPct = Math.round(getBindingPreviewValue('battery', now, previewMetrics) * 100);
  const storagePct = Math.round(getBindingPreviewValue('storage', now, previewMetrics) * 100);
  const dayPct = Math.round(getBindingPreviewValue('day_progress', now, previewMetrics) * 100);
  const yearPct = Math.round(getBindingPreviewValue('year_progress', now, previewMetrics) * 100);

  const endOfYear = new Date(year + 1, 0, 1);
  const daysLeftYear = Math.max(0, Math.ceil((endOfYear - now) / (1000 * 60 * 60 * 24)));

  const tokenMap = {
    time_24: `${pad2(hours24)}:${pad2(minutes)}`,
    time_12: `${pad2(hours12)}:${pad2(minutes)}`,
    ampm: isPm ? 'PM' : 'AM',
    ampm_ar: isPm ? 'م' : 'ص',
    hour: pad2(hours24),
    minute: pad2(minutes),
    seconds: pad2(seconds),

    day_ar: AR_DAYS[dayIdx],
    day_en: EN_DAYS[dayIdx],
    day_num: String(dayNum),
    month_ar: AR_MONTHS[monthIdx],
    month_en: EN_MONTHS[monthIdx],
    date_ar: `${AR_DAYS[dayIdx]}، ${dayNum} ${AR_MONTHS[monthIdx]}`,
    date_en: `${EN_DAYS[dayIdx].slice(0, 3)}, ${EN_MONTHS[monthIdx].slice(0, 3)} ${dayNum}`,
    year: String(year),

    hijri_date: hijri.full,
    hijri_day: hijri.day,
    hijri_month: hijri.month,
    hijri_year: hijri.year,

    temp: '24°',
    temp_num: '24',
    weather_cond_ar: 'غائم جزئياً',
    weather_cond_en: 'Partly Cloudy',
    city: 'القاهرة',
    high_low: '27° / 16°',
    humidity: '48%',

    next_prayer_ar: 'العصر',
    next_prayer_en: 'Asr',
    next_prayer_time: '03:18 م',
    next_prayer_countdown: '01:12',
    fajr: '05:14',
    dhuhr: '12:02',
    asr: '03:18',
    maghrib: '05:42',
    isha: '07:04',

    battery_pct: `${batteryPct}%`,
    battery_num: String(batteryPct),
    storage_pct: `${storagePct}%`,
    storage_free: '48 GB',
    day_progress_pct: `${dayPct}%`,
    year_progress_pct: `${yearPct}%`,
    days_left_year: `${daysLeftYear} يوم`,

    daily_quote: 'الإتقان في التفاصيل يصنع الفارق',
    daily_ayah: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
  };

  const resolved = rawText.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (match, key) => {
    const normalized = String(key).toLowerCase();
    return Object.prototype.hasOwnProperty.call(tokenMap, normalized)
      ? tokenMap[normalized]
      : match;
  });

  return formatNumeralPreview(resolved, numeralSystem);
}

export function clamp01(val, fallback = 0) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(1, Number(num.toFixed(4))));
}

export function clampRange(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

let layerCounter = 1;
export function createLayerId(prefix = 'layer') {
  layerCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${layerCounter}`;
}

export function createDefaultBackground(overrides = {}) {
  const styleId = BG_STYLE_PRESETS.some((s) => s.id === overrides.style)
    ? overrides.style
    : 'liquid_glass';
  const preset = BG_STYLE_PRESETS.find((s) => s.id === styleId) || BG_STYLE_PRESETS[0];

  const grad = Array.isArray(overrides.gradientColors) && overrides.gradientColors.length >= 2
    ? [String(overrides.gradientColors[0]), String(overrides.gradientColors[1])]
    : ['#2C3344', '#151821'];

  return {
    style: styleId,
    cornerRadius: clampRange(overrides.cornerRadius, 0, 48, 28),
    color: typeof overrides.color === 'string' && overrides.color ? overrides.color : preset.defaultColor,
    gradientColors: grad,
    gradientAngle: clampRange(overrides.gradientAngle, 0, 360, 135),
    tintOpacity: clamp01(
      overrides.tintOpacity !== undefined ? overrides.tintOpacity : preset.defaultTintOpacity,
      preset.defaultTintOpacity,
    ),
    borderOpacity: clamp01(
      overrides.borderOpacity !== undefined ? overrides.borderOpacity : preset.defaultBorderOpacity,
      preset.defaultBorderOpacity,
    ),
  };
}

export function createDefaultLayer(type = 'text', overrides = {}) {
  const safeType = ALLOWED_LAYER_TYPES.includes(type) ? type : 'text';
  const base = {
    id: overrides.id || createLayerId(safeType),
    type: safeType,
    name: overrides.name || LAYER_TYPES_META[safeType]?.labelAr || 'طبقة جديدة',
    visible: overrides.visible !== undefined ? Boolean(overrides.visible) : true,
    x: clamp01(overrides.x, 0.1),
    y: clamp01(overrides.y, 0.15),
    w: clampRange(overrides.w, 0.04, 1, 0.45),
    h: clampRange(overrides.h, 0.02, 1, 0.28),
    opacity: clamp01(overrides.opacity !== undefined ? overrides.opacity : 1, 1),
    rotation: clampRange(overrides.rotation, -180, 180, 0),
  };

  switch (safeType) {
    case 'text':
      return {
        ...base,
        w: clampRange(overrides.w, 0.06, 1, 0.62),
        h: clampRange(overrides.h, 0.06, 1, 0.28),
        text: typeof overrides.text === 'string' ? overrides.text : '{{time_24}}',
        fontId: normalizeFontId(overrides.fontId),
        fontUrl: typeof overrides.fontUrl === 'string' ? overrides.fontUrl : '',
        fontSize: clampRange(overrides.fontSize, 8, 96, 28),
        fontWeight: clampRange(overrides.fontWeight, 300, 900, 700),
        color: typeof overrides.color === 'string' && overrides.color ? overrides.color : '#FFFFFF',
        align: ['right', 'center', 'left'].includes(overrides.align) ? overrides.align : 'right',
        shadow: overrides.shadow !== undefined ? Boolean(overrides.shadow) : true,
        shadowColor:
          typeof overrides.shadowColor === 'string' && overrides.shadowColor
            ? overrides.shadowColor
            : 'rgba(0,0,0,0.45)',
        shadowBlur: clampRange(overrides.shadowBlur, 0, 28, 8),
        letterSpacing: clampRange(overrides.letterSpacing, -3, 12, 0),
        maxLines: clampRange(overrides.maxLines, 1, 6, 1),
      };

    case 'analog_clock':
      return {
        ...base,
        x: clamp01(overrides.x, 0.14),
        y: clamp01(overrides.y, 0.1),
        w: clampRange(overrides.w, 0.14, 1, 0.72),
        h: clampRange(overrides.h, 0.14, 1, 0.72),
        dialStyle: ANALOG_DIAL_STYLES.some((d) => d.value === overrides.dialStyle)
          ? overrides.dialStyle
          : 'ticks_12',
        handStyle: ANALOG_HAND_STYLES.some((h) => h.value === overrides.handStyle)
          ? overrides.handStyle
          : 'modern_pill',
        dialColor: overrides.dialColor || 'rgba(255,255,255,0.82)',
        dialBgColor: overrides.dialBgColor || 'rgba(255,255,255,0.06)',
        hourHandColor: overrides.hourHandColor || '#FFFFFF',
        minuteHandColor: overrides.minuteHandColor || '#E5E7EB',
        secondHandColor: overrides.secondHandColor || '#34D399',
        centerDotColor: overrides.centerDotColor || '#FFFFFF',
        showSeconds: overrides.showSeconds !== undefined ? Boolean(overrides.showSeconds) : true,
      };

    case 'progress_ring':
      return {
        ...base,
        x: clamp01(overrides.x, 0.12),
        y: clamp01(overrides.y, 0.16),
        w: clampRange(overrides.w, 0.12, 1, 0.34),
        h: clampRange(overrides.h, 0.12, 1, 0.62),
        binding: PROGRESS_BINDINGS.some((b) => b.value === overrides.binding)
          ? overrides.binding
          : 'battery',
        trackColor: overrides.trackColor || 'rgba(255,255,255,0.16)',
        fillColor: overrides.fillColor || '#34D399',
        strokeWidth: clampRange(overrides.strokeWidth, 2, 20, 8),
        startAngle: clampRange(overrides.startAngle, -180, 180, -90),
        lineCap: overrides.lineCap === 'butt' ? 'butt' : 'round',
        showLabel: overrides.showLabel !== undefined ? Boolean(overrides.showLabel) : true,
        labelColor: overrides.labelColor || '#FFFFFF',
      };

    case 'progress_bar':
      return {
        ...base,
        x: clamp01(overrides.x, 0.08),
        y: clamp01(overrides.y, 0.72),
        w: clampRange(overrides.w, 0.12, 1, 0.84),
        h: clampRange(overrides.h, 0.03, 0.4, 0.1),
        binding: PROGRESS_BINDINGS.some((b) => b.value === overrides.binding)
          ? overrides.binding
          : 'day_progress',
        trackColor: overrides.trackColor || 'rgba(255,255,255,0.16)',
        fillColor: overrides.fillColor || '#38BDF8',
        cornerRadius: clampRange(overrides.cornerRadius, 0, 24, 999),
        direction: overrides.direction === 'ltr' ? 'ltr' : 'rtl',
        showLabel: overrides.showLabel !== undefined ? Boolean(overrides.showLabel) : false,
        labelColor: overrides.labelColor || '#FFFFFF',
      };

    case 'image':
      return {
        ...base,
        x: clamp01(overrides.x, 0.08),
        y: clamp01(overrides.y, 0.12),
        w: clampRange(overrides.w, 0.1, 1, 0.36),
        h: clampRange(overrides.h, 0.1, 1, 0.74),
        imageUrl: typeof overrides.imageUrl === 'string' ? overrides.imageUrl : '',
        fit: ['cover', 'contain', 'fill'].includes(overrides.fit) ? overrides.fit : 'contain',
        tintColor: typeof overrides.tintColor === 'string' ? overrides.tintColor : '',
        maskShape: IMAGE_MASK_SHAPES.some((m) => m.value === overrides.maskShape)
          ? overrides.maskShape
          : 'rounded',
        cornerRadius: clampRange(overrides.cornerRadius, 0, 48, 16),
      };

    case 'weather_icon':
      return {
        ...base,
        x: clamp01(overrides.x, 0.08),
        y: clamp01(overrides.y, 0.16),
        w: clampRange(overrides.w, 0.1, 1, 0.28),
        h: clampRange(overrides.h, 0.1, 1, 0.56),
        iconStyle: WEATHER_ICON_STYLES.some((s) => s.value === overrides.iconStyle)
          ? overrides.iconStyle
          : 'glass_color',
        conditionPreview: WEATHER_CONDITIONS.some((c) => c.value === overrides.conditionPreview)
          ? overrides.conditionPreview
          : 'partly_cloudy',
        color: overrides.color || '#FFFFFF',
        accentColor: overrides.accentColor || '#FBBF24',
      };

    case 'shape':
    default:
      return {
        ...base,
        x: clamp01(overrides.x, 0.06),
        y: clamp01(overrides.y, 0.66),
        w: clampRange(overrides.w, 0.04, 1, 0.88),
        h: clampRange(overrides.h, 0.01, 1, 0.24),
        shapeKind: SHAPE_KINDS.some((s) => s.value === overrides.shapeKind)
          ? overrides.shapeKind
          : 'subcard',
        fillColor: overrides.fillColor || 'rgba(255,255,255,0.12)',
        borderColor: overrides.borderColor || 'rgba(255,255,255,0.22)',
        borderWidth: clampRange(overrides.borderWidth, 0, 8, 1),
        cornerRadius: clampRange(overrides.cornerRadius, 0, 48, 16),
        blur: overrides.blur !== undefined ? Boolean(overrides.blur) : true,
      };
  }
}

export function createDefaultWidgetMeta(overrides = {}) {
  return {
    id: overrides.id || null,
    widget_key: overrides.widget_key || '',
    title_ar: overrides.title_ar || 'ويدجيت زجاجي جديد',
    title_en: overrides.title_en || 'New Glass Widget',
    category: overrides.category || 'digital_glass',
    aspect_ratio: ALLOWED_ASPECTS.includes(overrides.aspect_ratio) ? overrides.aspect_ratio : '4x2',
    is_pro: overrides.is_pro !== undefined ? Boolean(overrides.is_pro) : false,
    is_new: overrides.is_new !== undefined ? Boolean(overrides.is_new) : true,
    is_visible: overrides.is_visible !== undefined ? Boolean(overrides.is_visible) : true,
    target_audience: ['all', 'lab', 'dev'].includes(overrides.target_audience)
      ? overrides.target_audience
      : DEFAULT_NEW_WIDGET_AUDIENCE,
    min_version_code:
      Number.isFinite(Number(overrides.min_version_code)) && Number(overrides.min_version_code) >= 0
        ? Math.floor(Number(overrides.min_version_code))
        : DEFAULT_NEW_WIDGET_MIN_VERSION,
    sort_order: Number.isFinite(Number(overrides.sort_order)) ? Number(overrides.sort_order) : 100,
  };
}

/**
 * Normalizes any Engine v2 layout JSON, and gracefully upgrades legacy v1 `elements[]` payloads.
 */
export function normalizeEngineV2Layout(raw, fallbackAspect = '4x2') {
  const safeAspect = ALLOWED_ASPECTS.includes(raw?.aspect)
    ? raw.aspect
    : ALLOWED_ASPECTS.includes(fallbackAspect)
      ? fallbackAspect
      : '4x2';

  if (!raw || typeof raw !== 'object') {
    return {
      version: ENGINE_V2_VERSION,
      aspect: safeAspect,
      background: createDefaultBackground(),
      layers: [],
    };
  }

  // Upgrade legacy v1 { background, cornerRadius, elements: [...] } to canonical v2
  if (!Array.isArray(raw.layers) && Array.isArray(raw.elements)) {
    const legacyBgStyle =
      raw.background === 'glass_dark'
        ? 'dark_glass'
        : raw.background === 'glass_light'
          ? 'light_glass'
          : raw.background === 'solid'
            ? 'solid'
            : raw.background === 'gradient'
              ? 'gradient'
              : 'liquid_glass';

    const background = createDefaultBackground({
      style: legacyBgStyle,
      cornerRadius: raw.cornerRadius ?? 28,
      color: raw.backgroundColor,
    });

    const visibleEls = raw.elements.filter((el) => el && el.type !== 'spacer');
    const step = visibleEls.length > 0 ? 0.78 / visibleEls.length : 0.25;
    const layers = visibleEls.map((el, idx) => {
      const y = clamp01(0.11 + idx * step, 0.12);
      if (el.type === 'divider') {
        return createDefaultLayer('shape', {
          name: 'خط فاصل',
          shapeKind: 'line',
          x: 0.08,
          y,
          w: 0.84,
          h: 0.015,
          fillColor: el.color || 'rgba(255,255,255,0.22)',
          borderWidth: 0,
        });
      }
      const textVal =
        el.type === 'clock_time'
          ? '{{time_24}}'
          : el.type === 'date_text'
            ? '{{date_ar}}'
            : el.text || 'نص';
      return createDefaultLayer('text', {
        name: el.type === 'clock_time' ? 'الوقت' : el.type === 'date_text' ? 'التاريخ' : 'نص',
        x: 0.08,
        y,
        w: 0.84,
        h: Math.max(0.14, step * 0.9),
        text: textVal,
        fontSize: el.size || 20,
        fontWeight: el.weight === 'bold' ? 700 : el.weight === 'medium' ? 500 : 400,
        color: el.color || '#FFFFFF',
        align: ['left', 'center', 'right'].includes(el.align) ? el.align : 'center',
      });
    });

    return {
      version: ENGINE_V2_VERSION,
      aspect: safeAspect,
      background,
      layers,
    };
  }

  const background = createDefaultBackground(
    typeof raw.background === 'object' && raw.background !== null
      ? raw.background
      : { style: typeof raw.background === 'string' ? raw.background : 'liquid_glass' },
  );

  const layers = Array.isArray(raw.layers)
    ? raw.layers
        .filter((layer) => layer && typeof layer === 'object')
        .map((layer) => createDefaultLayer(layer.type, layer))
    : [];

  const normalized = {
    version: ENGINE_V2_VERSION,
    aspect: safeAspect,
    background,
    layers,
  };

  const defaultAr = normalizeFontId(raw.defaultArabicFontId);
  if (defaultAr !== 'DEFAULT') normalized.defaultArabicFontId = defaultAr;
  const defaultDigit = normalizeFontId(raw.defaultDigitFontId);
  if (defaultDigit !== 'DEFAULT') normalized.defaultDigitFontId = defaultDigit;

  return normalized;
}

/**
 * Parses and validates either a standalone layout_json or a full widget blueprint JSON string/object.
 */
export function parseImportedBlueprint(jsonInput, fallbackAspect = '4x2') {
  let parsed = jsonInput;
  if (typeof jsonInput === 'string') {
    const trimmed = jsonInput.trim();
    if (!trimmed) {
      return { ok: false, error: 'الرجاء لصق كود JSON صالح أولاً' };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      return { ok: false, error: `صيغة JSON غير صالحة: ${err.message}` };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'يجب أن يكون JSON كائناً (Object) وليس مصفوفة' };
  }

  const hasWrappedLayout = parsed.layout_json && typeof parsed.layout_json === 'object';
  const rawLayout = hasWrappedLayout ? parsed.layout_json : parsed;

  if (!Array.isArray(rawLayout.layers) && !Array.isArray(rawLayout.elements)) {
    return {
      ok: false,
      error: 'يجب أن يحتوي JSON على مصفوفة الطبقات "layers" (أو "layout_json.layers")',
    };
  }

  const aspect = parsed.aspect_ratio || rawLayout.aspect || fallbackAspect;
  const layout = normalizeEngineV2Layout(
    parsed.aspect_ratio && ALLOWED_ASPECTS.includes(parsed.aspect_ratio)
      ? { ...rawLayout, aspect: parsed.aspect_ratio }
      : rawLayout,
    aspect,
  );

  const metaPatch = {};
  if (typeof parsed.title_ar === 'string' && parsed.title_ar.trim()) metaPatch.title_ar = parsed.title_ar.trim();
  if (typeof parsed.title_en === 'string' && parsed.title_en.trim()) metaPatch.title_en = parsed.title_en.trim();
  if (typeof parsed.widget_key === 'string' && parsed.widget_key.trim()) {
    metaPatch.widget_key = slugifyWidgetKey(parsed.widget_key);
  }
  if (typeof parsed.category === 'string' && parsed.category.trim()) metaPatch.category = parsed.category.trim();
  if (ALLOWED_ASPECTS.includes(aspect)) metaPatch.aspect_ratio = aspect;
  if (typeof parsed.is_pro === 'boolean') metaPatch.is_pro = parsed.is_pro;
  if (typeof parsed.is_new === 'boolean') metaPatch.is_new = parsed.is_new;
  if (typeof parsed.is_visible === 'boolean') metaPatch.is_visible = parsed.is_visible;
  if (['all', 'lab', 'dev'].includes(parsed.target_audience)) {
    metaPatch.target_audience = parsed.target_audience;
  }
  if (Number.isFinite(Number(parsed.min_version_code))) {
    metaPatch.min_version_code = Math.max(0, Math.floor(Number(parsed.min_version_code)));
  }

  return { ok: true, layout, metaPatch };
}

export function slugifyWidgetKey(input) {
  const cleaned = String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned;
}

/**
 * 5 Polished Built-in Arabic Starter Templates for Visual Widget Studio (Dynamic Engine v2)
 */
export const STARTER_TEMPLATES = [
  {
    id: 'glass_clock',
    title_ar: 'ساعة زجاجية',
    title_en: 'Liquid Glass Clock',
    subtitleAr: 'ساعة رقمية فاخرة + تاريخ عربي + كبسولة هجرية',
    category: 'digital_glass',
    aspect_ratio: '4x2',
    suggestedKey: 'studio_liquid_clock',
    layout: {
      version: 2,
      aspect: '4x2',
      background: createDefaultBackground({
        style: 'liquid_glass',
        cornerRadius: 28,
        color: '#1D2434',
        tintOpacity: 0.26,
        borderOpacity: 0.4,
      }),
      layers: [
        createDefaultLayer('shape', {
          id: 'tpl_clock_pill',
          name: 'كبسولة الهجري',
          shapeKind: 'pill',
          x: 0.06,
          y: 0.14,
          w: 0.42,
          h: 0.2,
          fillColor: 'rgba(255,255,255,0.14)',
          borderColor: 'rgba(255,255,255,0.26)',
          borderWidth: 1,
          cornerRadius: 999,
          blur: true,
        }),
        createDefaultLayer('text', {
          id: 'tpl_clock_hijri',
          name: 'التاريخ الهجري',
          x: 0.08,
          y: 0.16,
          w: 0.38,
          h: 0.16,
          text: '{{hijri_day}} {{hijri_month}}',
          fontId: 'ar_cairo',
          fontSize: 12,
          fontWeight: 600,
          color: '#E5ECF8',
          align: 'center',
          shadow: false,
        }),
        createDefaultLayer('text', {
          id: 'tpl_clock_time',
          name: 'الساعة الرئيسية',
          x: 0.42,
          y: 0.14,
          w: 0.52,
          h: 0.46,
          text: '{{time_24}}',
          fontId: 'en_outfit',
          fontSize: 48,
          fontWeight: 800,
          color: '#FFFFFF',
          align: 'right',
          shadow: true,
          shadowBlur: 12,
        }),
        createDefaultLayer('shape', {
          id: 'tpl_clock_line',
          name: 'خط فاصل ناعم',
          shapeKind: 'line',
          x: 0.06,
          y: 0.65,
          w: 0.88,
          h: 0.015,
          fillColor: 'rgba(255,255,255,0.22)',
          borderWidth: 0,
          blur: false,
        }),
        createDefaultLayer('text', {
          id: 'tpl_clock_date',
          name: 'التاريخ العربي',
          x: 0.34,
          y: 0.72,
          w: 0.6,
          h: 0.18,
          text: '{{date_ar}}',
          fontId: 'ar_cairo',
          fontSize: 14,
          fontWeight: 600,
          color: '#F3F6FA',
          align: 'right',
          shadow: false,
        }),
        createDefaultLayer('text', {
          id: 'tpl_clock_bat',
          name: 'البطارية',
          x: 0.06,
          y: 0.72,
          w: 0.24,
          h: 0.18,
          text: '⚡ {{battery_pct}}',
          fontId: 'en_outfit',
          fontSize: 13,
          fontWeight: 600,
          color: '#34D399',
          align: 'left',
          shadow: false,
        }),
      ],
    },
  },
  {
    id: 'minimal_analog',
    title_ar: 'ساعة عقارب مينيمال',
    title_en: 'Minimal Analog Glass',
    subtitleAr: 'ساعة عقارب حيّة + كبسولة اليوم والرقم',
    category: 'analog',
    aspect_ratio: '2x2',
    suggestedKey: 'studio_minimal_analog',
    layout: {
      version: 2,
      aspect: '2x2',
      background: createDefaultBackground({
        style: 'frosted_blur',
        cornerRadius: 30,
        color: '#1E2430',
        tintOpacity: 0.3,
        borderOpacity: 0.36,
      }),
      layers: [
        createDefaultLayer('analog_clock', {
          id: 'tpl_analog_dial',
          name: 'عقارب الساعة',
          x: 0.11,
          y: 0.06,
          w: 0.78,
          h: 0.78,
          dialStyle: 'ticks_12',
          handStyle: 'modern_pill',
          dialColor: 'rgba(255,255,255,0.88)',
          dialBgColor: 'rgba(255,255,255,0.07)',
          hourHandColor: '#FFFFFF',
          minuteHandColor: '#D6DFEE',
          secondHandColor: '#34D399',
          centerDotColor: '#FFFFFF',
          showSeconds: true,
        }),
        createDefaultLayer('shape', {
          id: 'tpl_analog_pill',
          name: 'شريط اليوم',
          shapeKind: 'pill',
          x: 0.2,
          y: 0.82,
          w: 0.6,
          h: 0.13,
          fillColor: 'rgba(255,255,255,0.14)',
          borderColor: 'rgba(255,255,255,0.24)',
          borderWidth: 1,
          cornerRadius: 999,
        }),
        createDefaultLayer('text', {
          id: 'tpl_analog_day',
          name: 'اليوم والرقم',
          x: 0.2,
          y: 0.82,
          w: 0.6,
          h: 0.13,
          text: '{{day_ar}} {{day_num}}',
          fontId: 'ar_cairo',
          fontSize: 12,
          fontWeight: 700,
          color: '#FFFFFF',
          align: 'center',
          shadow: false,
        }),
      ],
    },
  },
  {
    id: 'prayer_times',
    title_ar: 'مواقيت الصلاة',
    title_en: 'Crystal Prayer Times',
    subtitleAr: 'الصلاة القادمة + عداد تنازلي + شريط المواقيت الخمسة',
    category: 'lifestyle',
    aspect_ratio: '4x2',
    suggestedKey: 'studio_prayer_crystal',
    layout: {
      version: 2,
      aspect: '4x2',
      background: createDefaultBackground({
        style: 'crystal_glass',
        cornerRadius: 28,
        color: '#122230',
        tintOpacity: 0.34,
        borderOpacity: 0.44,
      }),
      layers: [
        createDefaultLayer('text', {
          id: 'tpl_prayer_label',
          name: 'تسمية الصلاة القادمة',
          x: 0.48,
          y: 0.1,
          w: 0.46,
          h: 0.16,
          text: 'الصلاة القادمة',
          fontId: 'ar_cairo',
          fontSize: 12,
          fontWeight: 600,
          color: '#A7F3D0',
          align: 'right',
          shadow: false,
        }),
        createDefaultLayer('text', {
          id: 'tpl_prayer_next',
          name: 'اسم الصلاة ووقتها',
          x: 0.4,
          y: 0.24,
          w: 0.54,
          h: 0.28,
          text: '{{next_prayer_ar}} • {{next_prayer_time}}',
          fontId: 'ar_el_messiri',
          fontSize: 22,
          fontWeight: 700,
          color: '#FFFFFF',
          align: 'right',
        }),
        createDefaultLayer('shape', {
          id: 'tpl_prayer_cd_pill',
          name: 'بطاقة العد التنازلي',
          shapeKind: 'pill',
          x: 0.06,
          y: 0.14,
          w: 0.3,
          h: 0.28,
          fillColor: 'rgba(52,211,153,0.18)',
          borderColor: 'rgba(52,211,153,0.45)',
          borderWidth: 1,
          cornerRadius: 14,
        }),
        createDefaultLayer('text', {
          id: 'tpl_prayer_cd_txt',
          name: 'العد التنازلي',
          x: 0.06,
          y: 0.17,
          w: 0.3,
          h: 0.22,
          text: '-{{next_prayer_countdown}}',
          fontId: 'en_orbitron',
          fontSize: 15,
          fontWeight: 700,
          color: '#6EE7B7',
          align: 'center',
          shadow: false,
        }),
        createDefaultLayer('progress_bar', {
          id: 'tpl_prayer_bar',
          name: 'شريط تقدم الصلاة',
          x: 0.06,
          y: 0.56,
          w: 0.88,
          h: 0.06,
          binding: 'prayer_progress',
          trackColor: 'rgba(255,255,255,0.16)',
          fillColor: '#34D399',
          cornerRadius: 999,
          direction: 'rtl',
          showLabel: false,
        }),
        createDefaultLayer('shape', {
          id: 'tpl_prayer_strip_bg',
          name: 'بطاقة المواقيت الخمسة',
          shapeKind: 'subcard',
          x: 0.06,
          y: 0.68,
          w: 0.88,
          h: 0.23,
          fillColor: 'rgba(255,255,255,0.10)',
          borderColor: 'rgba(255,255,255,0.18)',
          borderWidth: 1,
          cornerRadius: 12,
        }),
        createDefaultLayer('text', {
          id: 'tpl_prayer_strip_txt',
          name: 'أوقات الصلوات الخمس',
          x: 0.08,
          y: 0.71,
          w: 0.84,
          h: 0.17,
          text: 'فجر {{fajr}}  •  ظهر {{dhuhr}}  •  عصر {{asr}}  •  مغرب {{maghrib}}  •  عشاء {{isha}}',
          fontId: 'ar_almarai',
          fontSize: 10.5,
          fontWeight: 600,
          color: '#F1F5F9',
          align: 'center',
          shadow: false,
        }),
      ],
    },
  },
  {
    id: 'battery_day_progress',
    title_ar: 'بطارية وتقدم اليوم',
    title_en: 'Battery & Day Progress',
    subtitleAr: 'حلقتا تقدم للبطارية وتقدم اليوم + شريط التخزين',
    category: 'lifestyle',
    aspect_ratio: '4x2',
    suggestedKey: 'studio_battery_day_rings',
    layout: {
      version: 2,
      aspect: '4x2',
      background: createDefaultBackground({
        style: 'dark_glass',
        cornerRadius: 28,
        color: '#0F131B',
        tintOpacity: 0.72,
        borderOpacity: 0.28,
      }),
      layers: [
        createDefaultLayer('progress_ring', {
          id: 'tpl_bat_ring',
          name: 'حلقة البطارية',
          x: 0.66,
          y: 0.12,
          w: 0.27,
          h: 0.54,
          binding: 'battery',
          trackColor: 'rgba(255,255,255,0.14)',
          fillColor: '#34D399',
          strokeWidth: 8,
          showLabel: true,
          labelColor: '#FFFFFF',
        }),
        createDefaultLayer('text', {
          id: 'tpl_bat_caption',
          name: 'عنوان البطارية',
          x: 0.64,
          y: 0.69,
          w: 0.31,
          h: 0.16,
          text: 'البطارية',
          fontId: 'ar_cairo',
          fontSize: 11.5,
          fontWeight: 600,
          color: '#A7F3D0',
          align: 'center',
          shadow: false,
        }),
        createDefaultLayer('progress_ring', {
          id: 'tpl_day_ring',
          name: 'حلقة تقدم اليوم',
          x: 0.36,
          y: 0.12,
          w: 0.27,
          h: 0.54,
          binding: 'day_progress',
          trackColor: 'rgba(255,255,255,0.14)',
          fillColor: '#38BDF8',
          strokeWidth: 8,
          showLabel: true,
          labelColor: '#FFFFFF',
        }),
        createDefaultLayer('text', {
          id: 'tpl_day_caption',
          name: 'عنوان تقدم اليوم',
          x: 0.34,
          y: 0.69,
          w: 0.31,
          h: 0.16,
          text: 'تقدم اليوم',
          fontId: 'ar_cairo',
          fontSize: 11.5,
          fontWeight: 600,
          color: '#BAE6FD',
          align: 'center',
          shadow: false,
        }),
        createDefaultLayer('text', {
          id: 'tpl_storage_title',
          name: 'عنوان التخزين',
          x: 0.06,
          y: 0.16,
          w: 0.27,
          h: 0.16,
          text: 'التخزين',
          fontId: 'ar_cairo',
          fontSize: 12,
          fontWeight: 700,
          color: '#FFFFFF',
          align: 'right',
          shadow: false,
        }),
        createDefaultLayer('text', {
          id: 'tpl_storage_free',
          name: 'المساحة المتاحة',
          x: 0.06,
          y: 0.34,
          w: 0.27,
          h: 0.2,
          text: '{{storage_free}}',
          fontId: 'en_outfit',
          fontSize: 17,
          fontWeight: 700,
          color: '#FBBF24',
          align: 'right',
          shadow: false,
        }),
        createDefaultLayer('progress_bar', {
          id: 'tpl_storage_bar',
          name: 'شريط التخزين',
          x: 0.06,
          y: 0.59,
          w: 0.26,
          h: 0.08,
          binding: 'storage',
          trackColor: 'rgba(255,255,255,0.16)',
          fillColor: '#FBBF24',
          cornerRadius: 999,
          direction: 'rtl',
        }),
        createDefaultLayer('text', {
          id: 'tpl_year_left',
          name: 'المتبقي من السنة',
          x: 0.06,
          y: 0.72,
          w: 0.27,
          h: 0.15,
          text: 'السنة {{year_progress_pct}}',
          fontId: 'ar_almarai',
          fontSize: 10.5,
          fontWeight: 600,
          color: '#94A3B8',
          align: 'right',
          shadow: false,
        }),
      ],
    },
  },
  {
    id: 'glass_weather',
    title_ar: 'طقس زجاجي',
    title_en: 'Siri Glass Weather',
    subtitleAr: 'أيقونة طقس + الحرارة + الحالة + المدينة والعظمى/الصغرى',
    category: 'weather',
    aspect_ratio: '4x2',
    suggestedKey: 'studio_siri_weather',
    layout: {
      version: 2,
      aspect: '4x2',
      background: createDefaultBackground({
        style: 'siri_glass',
        cornerRadius: 28,
        color: '#19223B',
        tintOpacity: 0.34,
        borderOpacity: 0.44,
      }),
      layers: [
        createDefaultLayer('weather_icon', {
          id: 'tpl_wx_icon',
          name: 'أيقونة الطقس',
          x: 0.06,
          y: 0.14,
          w: 0.28,
          h: 0.56,
          iconStyle: 'glass_color',
          conditionPreview: 'partly_cloudy',
          color: '#FFFFFF',
          accentColor: '#FBBF24',
        }),
        createDefaultLayer('text', {
          id: 'tpl_wx_temp',
          name: 'درجة الحرارة',
          x: 0.42,
          y: 0.1,
          w: 0.52,
          h: 0.44,
          text: '{{temp}}',
          fontId: 'en_outfit',
          fontSize: 48,
          fontWeight: 800,
          color: '#FFFFFF',
          align: 'right',
          shadow: true,
        }),
        createDefaultLayer('text', {
          id: 'tpl_wx_cond',
          name: 'حالة الطقس والمدينة',
          x: 0.36,
          y: 0.56,
          w: 0.58,
          h: 0.18,
          text: '{{weather_cond_ar}} • {{city}}',
          fontId: 'ar_cairo',
          fontSize: 13.5,
          fontWeight: 700,
          color: '#F1F5F9',
          align: 'right',
          shadow: false,
        }),
        createDefaultLayer('shape', {
          id: 'tpl_wx_hl_pill',
          name: 'كبسولة العظمى والصغرى',
          shapeKind: 'pill',
          x: 0.06,
          y: 0.74,
          w: 0.4,
          h: 0.16,
          fillColor: 'rgba(255,255,255,0.16)',
          borderColor: 'rgba(255,255,255,0.28)',
          borderWidth: 1,
          cornerRadius: 999,
        }),
        createDefaultLayer('text', {
          id: 'tpl_wx_hl_txt',
          name: 'العظمى والصغرى',
          x: 0.07,
          y: 0.75,
          w: 0.38,
          h: 0.14,
          text: '{{high_low}} • 💧{{humidity}}',
          fontId: 'en_outfit',
          fontSize: 11,
          fontWeight: 600,
          color: '#FFFFFF',
          align: 'center',
          shadow: false,
        }),
      ],
    },
  },
];
