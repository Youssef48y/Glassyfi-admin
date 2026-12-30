/**
 * Remote Bottom-Bar Tab Configuration schema & helpers matching Android
 * BottomBarRemoteConfig / BottomBarTabRemoteConfig verbatim.
 *
 * Stored in public.app_config.bottom_bar_config (jsonb):
 * {
 *   "tabs": {
 *     "widgets":   { "visible": true, "audience": "all", "labelAr": null, "labelEn": null, "badgeText": null,   "badgeColorHex": null },
 *     "design":    { "visible": true, "audience": "all", "labelAr": null, "labelEn": null, "badgeText": "Beta", "badgeColorHex": "#0A84FF" },
 *     "depth":     { "visible": true, "audience": "all", "labelAr": null, "labelEn": null, "badgeText": null,   "badgeColorHex": null },
 *     "templates": { "visible": true, "audience": "all", "labelAr": null, "labelEn": null, "badgeText": null,   "badgeColorHex": null },
 *     "walls":     { "visible": true, "audience": "all", "labelAr": null, "labelEn": null, "badgeText": null,   "badgeColorHex": null }
 *   }
 * }
 */

export const BOTTOM_BAR_TAB_DEFS = [
  {
    id: 'widgets',
    defaultAr: 'الودجات',
    defaultEn: 'Widgets',
    descAr: 'معرض الويدجيت الأساسية والجديدة والأكثر استخداماً',
  },
  {
    id: 'design',
    defaultAr: 'تصميم',
    defaultEn: 'Design',
    descAr: 'محرر وتخصيص تصميم الويدجيت والألوان والخطوط',
  },
  {
    id: 'depth',
    defaultAr: 'العمق',
    defaultEn: 'Depth',
    descAr: 'استوديو العمق وساعات خلفية شاشة القفل',
  },
  {
    id: 'templates',
    defaultAr: 'قوالبي',
    defaultEn: 'Templates',
    descAr: 'القوالب المحفوظة وإعدادات المستخدم الجاهزة',
  },
  {
    id: 'walls',
    defaultAr: 'خلفيات',
    defaultEn: 'Walls',
    descAr: 'معرض خلفيات العمق والخلفيات السحابية',
  },
];

export const BOTTOM_BAR_TAB_IDS = BOTTOM_BAR_TAB_DEFS.map((t) => t.id);

export const BOTTOM_BAR_AUDIENCE_OPTIONS = [
  { value: 'all', label: 'الكل' },
  { value: 'pro', label: 'Pro فقط' },
  { value: 'free', label: 'مجاني فقط' },
  { value: 'admin', label: 'أدمن فقط' },
];

export const ALLOWED_BOTTOM_BAR_AUDIENCES = BOTTOM_BAR_AUDIENCE_OPTIONS.map((o) => o.value);

export const BOTTOM_BAR_BADGE_PRESETS = [
  { value: 'Beta', label: 'Beta' },
  { value: 'جديد', label: 'جديد' },
  { value: 'New', label: 'New' },
  { value: 'Pro', label: 'Pro' },
  { value: '', label: 'بدون' },
];

export const BOTTOM_BAR_COLOR_PRESETS = [
  { value: '#0A84FF', label: 'أزرق iOS' },
  { value: '#10B981', label: 'زمردي' },
  { value: '#F59E0B', label: 'ذهبي' },
  { value: '#EF4444', label: 'أحمر' },
  { value: '#8B5CF6', label: 'بنفسجي' },
  { value: '#EC4899', label: 'وردي' },
  { value: '#FFFFFF', label: 'أبيض' },
];

export const DEFAULT_BOTTOM_BAR_CONFIG = {
  tabs: {
    widgets: { visible: true, audience: 'all', labelAr: null, labelEn: null, badgeText: null, badgeColorHex: null },
    design: { visible: true, audience: 'all', labelAr: null, labelEn: null, badgeText: 'Beta', badgeColorHex: '#0A84FF' },
    depth: { visible: true, audience: 'all', labelAr: null, labelEn: null, badgeText: null, badgeColorHex: null },
    templates: { visible: true, audience: 'all', labelAr: null, labelEn: null, badgeText: null, badgeColorHex: null },
    walls: { visible: true, audience: 'all', labelAr: null, labelEn: null, badgeText: null, badgeColorHex: null },
  },
};

const HEX_COLOR_RE = /^#(?:[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;

function normalizeOptionalText(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeHexColor(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return HEX_COLOR_RE.test(withHash) ? withHash.toUpperCase() : null;
}

export function normalizeBottomBarTab(rawTab, fallbackTab) {
  const src = rawTab && typeof rawTab === 'object' ? rawTab : {};
  const fallback = fallbackTab || {
    visible: true,
    audience: 'all',
    labelAr: null,
    labelEn: null,
    badgeText: null,
    badgeColorHex: null,
  };

  const visible = typeof src.visible === 'boolean' ? src.visible : fallback.visible;
  const audience = ALLOWED_BOTTOM_BAR_AUDIENCES.includes(src.audience)
    ? src.audience
    : fallback.audience;

  const hasLabelAr = Object.prototype.hasOwnProperty.call(src, 'labelAr');
  const hasLabelEn = Object.prototype.hasOwnProperty.call(src, 'labelEn');
  const hasBadgeText = Object.prototype.hasOwnProperty.call(src, 'badgeText');
  const hasBadgeColor = Object.prototype.hasOwnProperty.call(src, 'badgeColorHex');

  return {
    visible,
    audience,
    labelAr: hasLabelAr ? normalizeOptionalText(src.labelAr) : fallback.labelAr,
    labelEn: hasLabelEn ? normalizeOptionalText(src.labelEn) : fallback.labelEn,
    badgeText: hasBadgeText ? normalizeOptionalText(src.badgeText) : fallback.badgeText,
    badgeColorHex: hasBadgeColor
      ? normalizeHexColor(src.badgeColorHex)
      : fallback.badgeColorHex,
  };
}

/**
 * Normalizes raw public.app_config.bottom_bar_config into the canonical 5-tab shape.
 */
export function normalizeBottomBarConfig(raw) {
  const rawTabs = raw && typeof raw === 'object' && raw.tabs && typeof raw.tabs === 'object'
    ? raw.tabs
    : {};

  const tabs = {};
  for (const id of BOTTOM_BAR_TAB_IDS) {
    const hasEntry = Object.prototype.hasOwnProperty.call(rawTabs, id);
    tabs[id] = hasEntry
      ? normalizeBottomBarTab(rawTabs[id], DEFAULT_BOTTOM_BAR_CONFIG.tabs[id])
      : { ...DEFAULT_BOTTOM_BAR_CONFIG.tabs[id] };
  }
  return { tabs };
}

/**
 * Serializes a draft config into the exact verbatim JSON structure expected by Android.
 * Empty strings become null, invalid audiences become 'all', invalid hex colors become null.
 */
export function serializeBottomBarConfig(draft) {
  const rawTabs = draft && typeof draft === 'object' && draft.tabs && typeof draft.tabs === 'object'
    ? draft.tabs
    : {};

  const tabs = {};
  for (const id of BOTTOM_BAR_TAB_IDS) {
    const entry = rawTabs[id] && typeof rawTabs[id] === 'object' ? rawTabs[id] : {};
    tabs[id] = {
      visible: entry.visible !== false,
      audience: ALLOWED_BOTTOM_BAR_AUDIENCES.includes(entry.audience) ? entry.audience : 'all',
      labelAr: normalizeOptionalText(entry.labelAr),
      labelEn: normalizeOptionalText(entry.labelEn),
      badgeText: normalizeOptionalText(entry.badgeText),
      badgeColorHex: normalizeHexColor(entry.badgeColorHex),
    };
  }
  return { tabs };
}

/**
 * Evaluates whether a tab is visible for a given simulated preview user role.
 * previewRole: 'all' | 'free' | 'pro' | 'admin'
 */
export function isTabVisibleForPreviewRole(tabCfg, previewRole = 'all') {
  if (!tabCfg || tabCfg.visible === false) return false;
  if (previewRole === 'all') return true;
  if (tabCfg.audience === 'all') return true;
  if (previewRole === 'admin') return true;
  if (previewRole === 'pro') return tabCfg.audience === 'pro';
  if (previewRole === 'free') return tabCfg.audience === 'free';
  return true;
}

/**
 * Picks crisp readable text color (#111318 or #FFFFFF) for a given badge background hex.
 */
export function getBadgeTextColor(hex) {
  const clean = normalizeHexColor(hex);
  if (!clean) return '#FFFFFF';
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.68 ? '#111318' : '#FFFFFF';
}
