/**
 * Canonical additive v3.3.3 style_controls defaults:
 * - theme: GELATIN_GLASS
 * - arabic_font: thmanyah_sans
 * - digit_font_ar: ar_thmanyah_sans
 * - digit_font_en: en_thmanyah_sans
 * - dot_shape: CIRCLE, SQUARE, DIAMOND, RING, CROSS, PLUS
 *
 * Strictly additive — always inserted with ON CONFLICT (category, item_key) DO NOTHING /
 * ignoreDuplicates: true so existing admin Pro/Hide settings are never overwritten.
 */
export const V333_STYLE_CONTROL_ITEMS = [
  {
    category: 'theme',
    item_key: 'GELATIN_GLASS',
    label_ar: 'الزجاج الجلاتيني',
    label_en: 'Gelatin Glass',
    is_pro: false,
    is_hidden: false,
    sort_order: 26,
  },
  {
    category: 'arabic_font',
    item_key: 'thmanyah_sans',
    label_ar: 'ثمانية',
    label_en: 'Thmanyah Sans',
    is_pro: false,
    is_hidden: false,
    sort_order: 19,
  },
  {
    category: 'digit_font_ar',
    item_key: 'ar_thmanyah_sans',
    label_ar: 'ثمانية',
    label_en: 'Thmanyah Sans AR',
    is_pro: false,
    is_hidden: false,
    sort_order: 19,
  },
  {
    category: 'digit_font_en',
    item_key: 'en_thmanyah_sans',
    label_ar: 'ثمانية',
    label_en: 'Thmanyah Sans EN',
    is_pro: false,
    is_hidden: false,
    sort_order: 19,
  },
  {
    category: 'dot_shape',
    item_key: 'CIRCLE',
    label_ar: 'دائرة',
    label_en: 'Circle',
    is_pro: false,
    is_hidden: false,
    sort_order: 1,
  },
  {
    category: 'dot_shape',
    item_key: 'SQUARE',
    label_ar: 'مربع',
    label_en: 'Square',
    is_pro: false,
    is_hidden: false,
    sort_order: 2,
  },
  {
    category: 'dot_shape',
    item_key: 'DIAMOND',
    label_ar: 'معين',
    label_en: 'Diamond',
    is_pro: false,
    is_hidden: false,
    sort_order: 3,
  },
  {
    category: 'dot_shape',
    item_key: 'RING',
    label_ar: 'حلقة',
    label_en: 'Ring',
    is_pro: false,
    is_hidden: false,
    sort_order: 4,
  },
  {
    category: 'dot_shape',
    item_key: 'CROSS',
    label_ar: 'إكس',
    label_en: 'Cross',
    is_pro: false,
    is_hidden: false,
    sort_order: 5,
  },
  {
    category: 'dot_shape',
    item_key: 'PLUS',
    label_ar: 'زائد',
    label_en: 'Plus',
    is_pro: false,
    is_hidden: false,
    sort_order: 6,
  },
];

/**
 * Returns only the v3.3.3 items not yet present in existing style_controls rows.
 */
export function findMissingStyleControlItems(existingRows = []) {
  const present = new Set(
    (Array.isArray(existingRows) ? existingRows : []).map(
      (row) => `${row.category}::${row.item_key}`,
    ),
  );
  return V333_STYLE_CONTROL_ITEMS.filter(
    (item) => !present.has(`${item.category}::${item.item_key}`),
  );
}
