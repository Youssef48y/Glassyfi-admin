export const AUDIENCE_OPTIONS = [
  { value: 'all', label: 'الكل', shortLabel: 'الكل' },
  { value: 'lab', label: 'المختبر والمطورين', shortLabel: 'مختبر' },
  { value: 'dev', label: 'المطورين فقط', shortLabel: 'مطورين' },
];

export const POPUP_AUDIENCE_OPTIONS = [
  { value: 'all', label: 'الكل (جميع المستخدمين)' },
  { value: 'online', label: 'المتصلين الآن فقط (Online Now)' },
  { value: 'free', label: 'المجاني فقط' },
  { value: 'pro', label: 'مشتركو Pro' },
  { value: 'lab', label: 'أعضاء المختبر (Lab)' },
  { value: 'dev', label: 'المطورين (Dev)' },
  { value: 'specific', label: 'مستخدمين محددين (اختيار يدوي)' },
];

export const PUSH_TOPIC_OPTIONS = [
  { value: 'all_users', label: 'الكل (جميع المستخدمين)' },
  { value: 'online_now', label: 'المتصلين الآن فقط (Online Now)' },
  { value: 'pro_users', label: 'مشتركو Pro فقط' },
  { value: 'free_users', label: 'المستخدمون المجانيون فقط' },
  { value: 'lab_users', label: 'أعضاء المختبر (Lab)' },
  { value: 'dev_users', label: 'هواتف المطورين (Dev)' },
];

export const DEEP_LINK_PRESETS = [
  { value: '', label: 'بدون توجيه (فتح الرئيسية)' },
  { value: 'glassyfi://walls', label: 'قسم الخلفيات — glassyfi://walls' },
  { value: 'glassyfi://widgets', label: 'قسم الويدجيت — glassyfi://widgets' },
  { value: 'glassyfi://depth', label: 'استوديو العمق — glassyfi://depth' },
  { value: 'glassyfi://settings', label: 'الإعدادات — glassyfi://settings' },
  { value: 'glassyfi://pro', label: 'شاشة الاشتراك Pro — glassyfi://pro' },
  { value: 'glassyfi://lab', label: 'مختبر Vitrify — glassyfi://lab' },
  { value: 'vitrify://updates', label: 'صفحة التحديثات — vitrify://updates' },
  { value: '__custom__', label: 'رابط مخصص (خلفية محددة أو رابط خارجي)' },
];

export const WIDGET_CATEGORY_META = {
  all: { label: 'الكل', order: 0 },
  analog: { label: 'الساعات التناظرية', order: 1 },
  digital_glass: { label: 'الساعات الزجاجية والرقمية', order: 2 },
  dates: { label: 'التواريخ والخط العربي', order: 3 },
  weather: { label: 'ويدجيت الطقس', order: 4 },
  photos: { label: 'ويدجيت الصور', labelEn: 'Photos', order: 5 },
  apps: { label: 'مجلدات التطبيقات', order: 6 },
  sports: { label: 'الرياضة', labelEn: 'Sports', order: 7 },
  lifestyle: { label: 'أسلوب الحياة', labelEn: 'Lifestyle', order: 8 },
};

export const DYNAMIC_WIDGET_CATEGORIES = [
  { value: 'digital_glass', labelAr: 'ساعات زجاجية ورقمية', labelEn: 'Digital Glass' },
  { value: 'analog', labelAr: 'ساعات عقارب', labelEn: 'Analog' },
  { value: 'dates', labelAr: 'تواريخ وهجري', labelEn: 'Dates' },
  { value: 'weather', labelAr: 'الطقس', labelEn: 'Weather' },
  { value: 'photos', labelAr: 'الصور', labelEn: 'Photos' },
  { value: 'apps', labelAr: 'التطبيقات', labelEn: 'Apps' },
  { value: 'sports', labelAr: 'الرياضة', labelEn: 'Sports' },
  { value: 'lifestyle', labelAr: 'أسلوب الحياة والصلاة', labelEn: 'Lifestyle' },
];

export const DYNAMIC_ASPECT_OPTIONS = [
  { value: '2x2', label: 'مربع 2×2', ratio: '1 / 1', cols: 2, rows: 2, previewW: 232, previewH: 232 },
  { value: '4x2', label: 'عريض 4×2', ratio: '2 / 1', cols: 4, rows: 2, previewW: 360, previewH: 184 },
  { value: '4x1', label: 'شريط 4×1', ratio: '4 / 1', cols: 4, rows: 1, previewW: 360, previewH: 96 },
  { value: '4x4', label: 'كبير 4×4', ratio: '1 / 1', cols: 4, rows: 4, previewW: 312, previewH: 312 },
];

export const WIDGET_SIZE_META = {
  sports_ticker_bar: '4x1',
  sports_match_wide: '4x2',
  sports_goals_wide: '4x2',
  sports_fixtures_wide: '4x2',
  sports_standings_large: '4x4',
  sports_my_team_square: '4x2',
  sports_scorers_wide: '4x2',
  // v3.2.0 / v3.3.0 Flagship, Pharaoh & Photo Native Widgets
  thuluth_depth_prayer_wide: '4x2',
  mashrabiya_prayer_wide: '4x2',
  royal_thuluth_calendar_large: '4x4',
  pharaoh_gold_clock: '4x2',
  pharaoh_side_thuluth: '4x2',
  pharaoh_front_thuluth: '4x2',
  pharaoh_royal_gold: '4x2',
  liquid_tall_wide_clock: '4x2',
  liquid_tall_stacked_clock: '2x2',
  photo_calendar_square: '2x2',
  photo_collage_grid: '2x2',
  photo_story_banner: '4x2',
  photo_collage_triple: '4x4',
  photo_analog_clock: '2x2',
  photo_editorial_clock: '2x2',
  photo_weather_clock_wide: '4x2',
};

export const PRO_GRANT_OPTIONS = {
  paid: {
    value: 'paid',
    labelAr: 'مدفوع',
    labelEn: 'Paid',
    subtitleAr: 'اشتراك مدفوع تم تأكيد دفعه',
    badgeClass: 'badge-emerald',
    title: 'تم تفعيل اشتراك Vitrify PRO بنجاح ✨',
    body: 'شكراً لاشتراكك في Vitrify PRO! تم تفعيل حسابك بنجاح ويمكنك الآن الاستمتاع بجميع الودجيتات والمميزات الحصرية بالكامل.',
  },
  free: {
    value: 'free',
    labelAr: 'مجاني',
    labelEn: 'Free / Gift',
    subtitleAr: 'هدية مجانية من فريق Vitrify',
    badgeClass: 'badge-sky',
    title: 'هدية خاصة لك — تم تفعيل Vitrify PRO مجاناً 🎁',
    body: 'مبروك! تم تفعيل اشتراك Vitrify PRO لحسابك مجاناً كهدية من فريق Vitrify. استمتع بجميع الودجيتات والمميزات الحصرية الآن!',
  },
};

export const DEPTH_GROUP_META = {
  clocks: { label: 'ساعات استوديو العمق', order: 1 },
  tools: { label: 'أدوات وميزات استوديو العمق', order: 2 },
};

export const ROLE_META = {
  normal: { label: 'عادي', badgeClass: 'badge-neutral' },
  lab: { label: 'عضو مختبر', badgeClass: 'badge-emerald' },
  dev: { label: 'مطوّر', badgeClass: 'badge-white' },
};

export const MAX_SHOWS_OPTIONS = [
  { value: 1, label: 'مرة واحدة فقط (1)' },
  { value: 2, label: 'مرتان (2)' },
  { value: 3, label: '3 مرات' },
  { value: 5, label: '5 مرات' },
  { value: 0, label: 'كل مرة عند فتح التطبيق (0)' },
];

export const SCREEN_LABELS_AR = {
  home: 'الرئيسية',
  walls: 'الخلفيات',
  wallpapers: 'الخلفيات',
  widgets: 'الويدجيت',
  depth: 'استوديو العمق',
  depth_studio: 'استوديو العمق',
  editor: 'محرر العمق',
  settings: 'الإعدادات',
  pro: 'شاشة Pro',
  lab: 'مختبر Vitrify',
  favorites: 'المفضلة',
  search: 'البحث',
};

export function getAudienceBadge(audience) {
  if (audience === 'online') return { label: 'المتصلين الآن', className: 'badge-emerald' };
  if (audience === 'specific') return { label: 'مستخدمين محددين', className: 'badge-white' };
  if (audience === 'dev') return { label: 'مطورين فقط', className: 'badge-sky' };
  if (audience === 'lab') return { label: 'المختبر والمطورين', className: 'badge-emerald' };
  if (audience === 'pro') return { label: 'Pro فقط', className: 'badge-amber' };
  if (audience === 'free') return { label: 'المجاني فقط', className: 'badge-neutral' };
  return { label: 'الكل', className: 'badge-neutral' };
}

export function getTopicLabelAr(topic) {
  if (topic === 'online_now') return 'المتصلين الآن فقط';
  if (topic === 'pro_users') return 'Pro فقط';
  if (topic === 'free_users') return 'المجاني فقط';
  if (topic === 'lab_users') return 'المختبر';
  if (topic === 'dev_users') return 'المطورين';
  if (topic === 'direct_device') return 'إشعار مباشر لهاتف';
  return 'الكل';
}

export function getScreenLabelAr(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return SCREEN_LABELS_AR[key] || raw || 'غير معروف';
}
