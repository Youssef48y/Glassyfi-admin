import { useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid,
  Wand2,
  Layers,
  Bookmark,
  Image as ImageIcon,
  Save,
  RotateCcw,
  Loader2,
  Eye,
  EyeOff,
  Check,
  X,
  PanelBottom,
  Globe,
  Users,
  ChevronUp,
  ChevronDown,
  Sparkles,
  ArrowLeftRight,
  Type,
} from 'lucide-react';
import { supabase, triggerSilentSync } from '../lib/supabase';
import {
  BOTTOM_BAR_AUDIENCE_OPTIONS,
  BOTTOM_BAR_BADGE_PRESETS,
  BOTTOM_BAR_COLOR_PRESETS,
  BOTTOM_BAR_DOCK_TAB_DEFS,
  BOTTOM_BAR_DOCK_TAB_IDS,
  BOTTOM_BAR_HERO_CARD_ID,
  BOTTOM_BAR_TAB_DEF_MAP,
  DEFAULT_BOTTOM_BAR_CONFIG,
  DEFAULT_BOTTOM_BAR_ORDER,
  getBadgeTextColor,
  isTabVisibleForPreviewRole,
  moveOrderItem,
  normalizeBottomBarConfig,
  normalizeHexColor,
  serializeBottomBarConfig,
} from '../lib/bottomBarConfig';
import { ToggleSwitch } from './ToggleSwitch';

const TAB_ICONS = {
  widgets: LayoutGrid,
  design: Wand2,
  depth: Layers,
  templates: Bookmark,
  walls: ImageIcon,
};

const PREVIEW_ROLE_OPTIONS = [
  { value: 'all', label: 'معاينة الكل' },
  { value: 'free', label: 'مستخدم مجاني' },
  { value: 'pro', label: 'مشترك Pro' },
  { value: 'admin', label: 'أدمن' },
];

function isOrderDefault(arr) {
  return (
    Array.isArray(arr) &&
    arr.length === DEFAULT_BOTTOM_BAR_ORDER.length &&
    arr.every((id, i) => id === DEFAULT_BOTTOM_BAR_ORDER[i])
  );
}

export function BottomBarConfigPanel({ config, onRefresh, notify }) {
  const [draft, setDraft] = useState(() => normalizeBottomBarConfig(config?.bottom_bar_config));
  const [saving, setSaving] = useState(false);
  const [previewLang, setPreviewLang] = useState('ar'); // 'ar' | 'en'
  const [previewRole, setPreviewRole] = useState('all'); // 'all' | 'free' | 'pro' | 'admin'
  const [activeTabId, setActiveTabId] = useState('widgets');

  const persistedCanonical = useMemo(
    () => serializeBottomBarConfig(normalizeBottomBarConfig(config?.bottom_bar_config)),
    [config?.bottom_bar_config],
  );

  useEffect(() => {
    setDraft(normalizeBottomBarConfig(config?.bottom_bar_config));
  }, [config?.bottom_bar_config]);

  const draftCanonical = useMemo(() => serializeBottomBarConfig(draft), [draft]);

  const isDirty = useMemo(
    () => JSON.stringify(draftCanonical) !== JSON.stringify(persistedCanonical),
    [draftCanonical, persistedCanonical],
  );

  const visibleDockCount = useMemo(
    () => BOTTOM_BAR_DOCK_TAB_IDS.filter((id) => draft.tabs[id]?.visible !== false).length,
    [draft.tabs],
  );

  const previewOrder = previewLang === 'ar' ? draft.orderAr : draft.orderEn;
  const designDef = BOTTOM_BAR_TAB_DEF_MAP[BOTTOM_BAR_HERO_CARD_ID];
  const designCfg =
    draft.tabs[BOTTOM_BAR_HERO_CARD_ID] || DEFAULT_BOTTOM_BAR_CONFIG.tabs[BOTTOM_BAR_HERO_CARD_ID];
  const designShownForRole = isTabVisibleForPreviewRole(designCfg, previewRole);
  const designLabel =
    previewLang === 'ar'
      ? (designCfg.labelAr && designCfg.labelAr.trim()) || designDef.defaultAr
      : (designCfg.labelEn && designCfg.labelEn.trim()) || designDef.defaultEn;
  const designBadgeText = designCfg.badgeText && designCfg.badgeText.trim();
  const designBadgeBg = normalizeHexColor(designCfg.badgeColorHex) || '#0A84FF';
  const designBadgeFg = getBadgeTextColor(designBadgeBg);

  function updateTab(tabId, patch) {
    setDraft((prev) => ({
      ...prev,
      tabs: {
        ...prev.tabs,
        [tabId]: {
          ...prev.tabs[tabId],
          ...patch,
        },
      },
    }));
  }

  function setShowLabels(next) {
    setDraft((prev) => ({
      ...prev,
      showLabels: Boolean(next),
    }));
  }

  function handleMoveOrder(langKey, index, delta) {
    setDraft((prev) => ({
      ...prev,
      [langKey]: moveOrderItem(prev[langKey], index, delta),
    }));
  }

  function handleResetOrder(langKey) {
    setDraft((prev) => ({
      ...prev,
      [langKey]: [...DEFAULT_BOTTOM_BAR_ORDER],
    }));
    notify(
      langKey === 'orderAr'
        ? 'تمت إعادة الترتيب العربي للوضع الافتراضي — اضغط حفظ للاعتماد'
        : 'تمت إعادة الترتيب الإنجليزي للوضع الافتراضي — اضغط حفظ للاعتماد',
      'info',
    );
  }

  function handleResetDefaults() {
    setDraft(normalizeBottomBarConfig(DEFAULT_BOTTOM_BAR_CONFIG));
    notify('تمت استعادة الإعدادات الافتراضية للشريط السفلي — اضغط حفظ للاعتماد', 'info');
  }

  function focusCard(tabId) {
    setActiveTabId(tabId);
    const el = document.getElementById(`bb-tab-card-${tabId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = serializeBottomBarConfig(draft);
      const { error } = await supabase
        .from('app_config')
        .update({ bottom_bar_config: payload })
        .eq('id', 1);

      if (error) throw error;

      triggerSilentSync({ topic: 'all_users' });
      notify('تم حفظ إعدادات الشريط السفلي ومزامنتها فوراً مع التطبيقات ✨', 'success');
      if (onRefresh) await onRefresh();
    } catch (err) {
      notify(`تعذر حفظ إعدادات الشريط السفلي: ${err?.message || 'خطأ غير معروف'}`, 'error');
    } finally {
      setSaving(false);
    }
  }

  function renderOrderBox(langKey, title, hintText, isArabicList) {
    const list = Array.isArray(draft[langKey]) ? draft[langKey] : DEFAULT_BOTTOM_BAR_ORDER;
    const atDefault = isOrderDefault(list);

    return (
      <div className="bb-order-box">
        <div className="bb-order-box-head">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '0.9rem', color: '#fff' }}>{title}</strong>
              <code className="widget-key-pill" style={{ marginTop: 0 }}>
                {langKey}
              </code>
            </div>
            <span className="field-hint" style={{ fontSize: '0.73rem' }}>
              {hintText}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={atDefault || saving}
            onClick={() => handleResetOrder(langKey)}
            style={{ flexShrink: 0, padding: '5px 9px', fontSize: '0.72rem' }}
          >
            <RotateCcw size={12} />
            إعادة للوضع الافتراضي
          </button>
        </div>

        <div className="bb-order-list" role="list" aria-label={title}>
          {list.map((tabId, idx) => {
            const def = BOTTOM_BAR_TAB_DEF_MAP[tabId];
            if (!def) return null;
            const Icon = TAB_ICONS[tabId] || LayoutGrid;
            const tabCfg = draft.tabs[tabId] || DEFAULT_BOTTOM_BAR_CONFIG.tabs[tabId];
            const isHidden = tabCfg.visible === false;
            const edgeLabel =
              idx === 0
                ? isArabicList
                  ? 'أقصى اليمين'
                  : 'Far Left'
                : idx === list.length - 1
                  ? isArabicList
                    ? 'أقصى اليسار'
                    : 'Far Right'
                  : null;

            return (
              <div
                key={tabId}
                role="listitem"
                className={`bb-order-row${isHidden ? ' is-hidden' : ''}`}
              >
                <div className="bb-order-row-main">
                  <span className="bb-order-rank">#{idx + 1}</span>
                  <span className="bb-order-icon">
                    <Icon size={15} />
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#fff' }}>
                        {isArabicList ? def.defaultAr : def.defaultEn}
                      </span>
                      <span className="widget-key-pill" style={{ marginTop: 0 }}>
                        {tabId}
                      </span>
                      {!isArabicList && (
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          ({def.defaultAr})
                        </span>
                      )}
                      {isHidden && (
                        <span className="badge badge-rose" style={{ fontSize: '0.62rem', padding: '1px 6px' }}>
                          مخفي
                        </span>
                      )}
                    </div>
                    {edgeLabel && (
                      <div className="bb-order-edge-hint">{edgeLabel}</div>
                    )}
                  </div>
                </div>

                <div className="bb-order-actions">
                  <button
                    type="button"
                    className="bb-order-move-btn"
                    title="تحريك لأعلى"
                    aria-label={`تحريك ${def.defaultAr} لأعلى`}
                    disabled={idx === 0 || saving}
                    onClick={() => handleMoveOrder(langKey, idx, -1)}
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    type="button"
                    className="bb-order-move-btn"
                    title="تحريك لأسفل"
                    aria-label={`تحريك ${def.defaultAr} لأسفل`}
                    disabled={idx === list.length - 1 || saving}
                    onClick={() => handleMoveOrder(langKey, idx, 1)}
                  >
                    <ChevronDown size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function renderTabCard(def, { isHeroCard = false } = {}) {
    const Icon = TAB_ICONS[def.id] || LayoutGrid;
    const tabCfg = draft.tabs[def.id] || DEFAULT_BOTTOM_BAR_CONFIG.tabs[def.id];
    const isSelected = activeTabId === def.id;
    const activeHex = normalizeHexColor(tabCfg.badgeColorHex) || '#0A84FF';
    const badgeFg = getBadgeTextColor(activeHex);
    const audOption =
      BOTTOM_BAR_AUDIENCE_OPTIONS.find((o) => o.value === tabCfg.audience) ||
      BOTTOM_BAR_AUDIENCE_OPTIONS[0];
    const displayTitle = def.cardTitleAr || def.defaultAr;

    return (
      <article
        key={def.id}
        id={`bb-tab-card-${def.id}`}
        className={`glass-panel bb-tab-card${isHeroCard ? ' is-hero-card' : ''}${isSelected ? ' is-selected' : ''}${tabCfg.visible === false ? ' is-hidden' : ''}`}
        onClick={() => setActiveTabId(def.id)}
      >
        {/* Card Header */}
        <div className="bb-tab-card-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <span className={`bb-tab-card-icon${isHeroCard ? ' is-hero' : ''}`}>
              <Icon size={18} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '0.96rem', color: '#fff' }}>
                  {displayTitle}
                </strong>
                {isHeroCard && (
                  <span className="badge badge-sky" style={{ fontSize: '0.66rem', padding: '2px 7px' }}>
                    <Sparkles size={11} />
                    كارت أعلى الرئيسية (Hero Card)
                  </span>
                )}
                <span className="widget-key-pill" style={{ marginTop: 0 }}>
                  {def.id}
                </span>
                {tabCfg.badgeText && tabCfg.badgeText.trim() && (
                  <span
                    className="bb-inline-badge"
                    style={{ backgroundColor: activeHex, color: badgeFg }}
                  >
                    {tabCfg.badgeText.trim()}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3, lineHeight: 1.45 }}>
                {def.descAr}
              </div>
            </div>
          </div>

          <div
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <span
              style={{
                fontSize: '0.74rem',
                color: tabCfg.visible ? 'var(--emerald)' : 'var(--text-muted)',
                fontWeight: 600,
              }}
            >
              {tabCfg.visible ? 'ظاهر' : 'مخفي'}
            </span>
            <ToggleSwitch
              checked={Boolean(tabCfg.visible)}
              tone="emerald"
              onChange={(next) => updateTab(def.id, { visible: next })}
              ariaLabel={`إظهار ${displayTitle}`}
            />
          </div>
        </div>

        {/* Audience Selector */}
        <div className="field">
          <span className="field-label">
            <span>{isHeroCard ? 'الجمهور المسموح له برؤية الكارت' : 'الجمهور المسموح له برؤية الزر'}</span>
            <span className="badge badge-neutral">{audOption.label}</span>
          </span>
          <div className="bb-audience-group" role="radiogroup" aria-label={`جمهور ${displayTitle}`}>
            {BOTTOM_BAR_AUDIENCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={tabCfg.audience === opt.value}
                className={`bb-audience-btn${tabCfg.audience === opt.value ? ` active-${opt.value}` : ''}`}
                onClick={() => updateTab(def.id, { audience: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Arabic & English Label Overrides */}
        <div className="form-grid cols-2">
          <div className="field">
            <label className="field-label" htmlFor={`bb-ar-${def.id}`}>
              <span>الاسم بالعربية (labelAr)</span>
            </label>
            <input
              id={`bb-ar-${def.id}`}
              type="text"
              className="input"
              placeholder={`الافتراضي: ${def.defaultAr}`}
              value={tabCfg.labelAr ?? ''}
              onChange={(e) => updateTab(def.id, { labelAr: e.target.value })}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor={`bb-en-${def.id}`}>
              <span>الاسم بالإنجليزية (labelEn)</span>
            </label>
            <input
              id={`bb-en-${def.id}`}
              type="text"
              className="input ltr"
              placeholder={`Default: ${def.defaultEn}`}
              value={tabCfg.labelEn ?? ''}
              onChange={(e) => updateTab(def.id, { labelEn: e.target.value })}
            />
          </div>
        </div>

        {/* Badge Text Quick Presets + Custom Input */}
        <div className="field">
          <label className="field-label" htmlFor={`bb-badge-${def.id}`}>
            <span>نص الشارة (badgeText)</span>
            <span className="field-hint">اتركه فارغاً لإخفاء الشارة</span>
          </label>

          <div className="bb-badge-presets">
            {BOTTOM_BAR_BADGE_PRESETS.map((preset) => {
              const currentBadge = (tabCfg.badgeText ?? '').trim();
              const isActive =
                preset.value === ''
                  ? currentBadge === ''
                  : currentBadge === preset.value;
              return (
                <button
                  key={preset.label}
                  type="button"
                  className={`chip${isActive ? ' active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.73rem' }}
                  onClick={() => updateTab(def.id, { badgeText: preset.value || null })}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <input
            id={`bb-badge-${def.id}`}
            type="text"
            className="input"
            placeholder="أو اكتب نص شارة مخصص (مثال: Beta أو جديد)"
            value={tabCfg.badgeText ?? ''}
            onChange={(e) => updateTab(def.id, { badgeText: e.target.value })}
          />
        </div>

        {/* Badge Color Presets + Hex Picker */}
        <div className="field">
          <span className="field-label">
            <span>لون الشارة (badgeColorHex)</span>
            <span className="mono" style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
              {tabCfg.badgeColorHex ? activeHex : 'تلقائي (#0A84FF)'}
            </span>
          </span>

          <div className="bb-color-row">
            <div className="bb-color-swatches">
              {BOTTOM_BAR_COLOR_PRESETS.map((swatch) => {
                const isPicked = activeHex === swatch.value && Boolean(tabCfg.badgeColorHex);
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    title={`${swatch.label} (${swatch.value})`}
                    aria-label={swatch.label}
                    className={`bb-color-swatch${isPicked ? ' active' : ''}`}
                    style={{ backgroundColor: swatch.value }}
                    onClick={() => updateTab(def.id, { badgeColorHex: swatch.value })}
                  />
                );
              })}
            </div>

            <div className="bb-color-inputs">
              <input
                type="color"
                aria-label={`اختر لون شارة ${displayTitle}`}
                className="studio-color-input"
                value={activeHex}
                onChange={(e) => updateTab(def.id, { badgeColorHex: e.target.value.toUpperCase() })}
              />
              <input
                type="text"
                dir="ltr"
                className="input mono"
                style={{ width: 106, padding: '7px 9px', fontSize: '0.78rem' }}
                placeholder="#0A84FF"
                value={tabCfg.badgeColorHex ?? ''}
                onChange={(e) => updateTab(def.id, { badgeColorHex: e.target.value })}
              />
              {tabCfg.badgeColorHex && (
                <button
                  type="button"
                  className="btn btn-ghost btn-icon btn-sm"
                  title="مسح اللون المخصص"
                  onClick={() => updateTab(def.id, { badgeColorHex: null })}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header & Live Preview Card */}
      <div className="glass-panel section-card" style={{ marginBottom: 0 }}>
        <div className="section-heading" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <PanelBottom size={18} color="var(--sky)" />
              التحكم في أزرار الشريط السفلي (Bottom Bar Config)
            </span>
            <span className="field-hint" style={{ fontSize: '0.78rem' }}>
              تحكم عن بُعد في ترتيب الأيقونات الـ 4 بالعربية والإنجليزية، إظهار أسماء الأيقونات، وكارت التصميم بأعلى الرئيسية (
              <code className="mono">design</code>) — تُحفظ في{' '}
              <code className="mono">app_config.bottom_bar_config</code>
            </span>
          </div>

          <div className="btn-row">
            {isDirty ? (
              <span className="badge badge-amber">تعديلات غير محفوظة</span>
            ) : (
              <span className="badge badge-emerald">
                <Check size={12} /> محفوظ ومزامَن
              </span>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={saving}
              onClick={handleResetDefaults}
            >
              <RotateCcw size={14} />
              استعادة الافتراضي
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={saving || !isDirty}
              onClick={handleSave}
            >
              {saving ? (
                <>
                  <Loader2 size={14} className="spinner" />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <Save size={14} />
                  حفظ ومزامنة الشريط السفلي
                </>
              )}
            </button>
          </div>
        </div>

        {/* Live Miniature Preview: Hero Card + 4-Icon Floating Glass Bottom Bar */}
        <div className="bb-preview-stage">
          <div className="bb-preview-toolbar">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <span className="badge badge-white">
                <Eye size={11} /> معاينة مباشرة ({visibleDockCount}/4 أزرار ظاهرة)
              </span>
              <span className={`badge ${draft.showLabels ? 'badge-sky' : 'badge-neutral'}`}>
                <Type size={11} />
                {draft.showLabels ? 'أيقونات + أسماء' : 'أيقونات فقط'}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <div className="bb-mini-seg" role="group" aria-label="لغة المعاينة">
                <Globe size={12} style={{ opacity: 0.7, marginInline: 4 }} />
                <button
                  type="button"
                  className={`bb-mini-seg-btn${previewLang === 'ar' ? ' active' : ''}`}
                  onClick={() => setPreviewLang('ar')}
                >
                  عربي (RTL)
                </button>
                <button
                  type="button"
                  className={`bb-mini-seg-btn${previewLang === 'en' ? ' active' : ''}`}
                  onClick={() => setPreviewLang('en')}
                >
                  EN (LTR)
                </button>
              </div>

              <div className="bb-mini-seg" role="group" aria-label="محاكاة فئة المستخدم">
                <Users size={12} style={{ opacity: 0.7, marginInline: 4 }} />
                {PREVIEW_ROLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`bb-mini-seg-btn${previewRole === opt.value ? ' active' : ''}`}
                    onClick={() => setPreviewRole(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mini preview of top Home Hero Card ('design') */}
          <button
            type="button"
            dir={previewLang === 'ar' ? 'rtl' : 'ltr'}
            className={`bb-preview-hero${activeTabId === BOTTOM_BAR_HERO_CARD_ID ? ' active' : ''}${designShownForRole ? '' : ' is-dimmed'}`}
            onClick={() => focusCard(BOTTOM_BAR_HERO_CARD_ID)}
            title="اضغط للانتقال إلى إعدادات كارت صمّم ويدجتك الخاص +"
          >
            <div className="bb-preview-hero-main">
              <span className="bb-preview-hero-icon">
                <Wand2 size={15} />
              </span>
              <span className="bb-preview-hero-text">
                <span className="bb-preview-hero-title">{designLabel}</span>
                <span className="bb-preview-hero-sub">
                  {previewLang === 'ar' ? 'كارت أعلى الرئيسية (design)' : 'Top Home Hero Card (design)'}
                </span>
              </span>
            </div>

            <div className="bb-preview-hero-side">
              {designBadgeText && (
                <span
                  className="bb-inline-badge"
                  style={{ backgroundColor: designBadgeBg, color: designBadgeFg }}
                >
                  {designBadgeText}
                </span>
              )}
              {!designShownForRole && (
                <span className="bb-preview-hidden-tag">
                  <EyeOff size={10} />
                  {designCfg.visible === false ? 'مخفي' : 'مقيد'}
                </span>
              )}
            </div>
          </button>

          {/* Direction indicator + 4-icon floating glass bottom bar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
            <div className="bb-preview-dir-pill" dir={previewLang === 'ar' ? 'rtl' : 'ltr'}>
              <ArrowLeftRight size={11} />
              {previewLang === 'ar'
                ? 'العربية (RTL): #1 أقصى اليمين ← #4 أقصى اليسار'
                : 'English (LTR): #1 Far Left → #4 Far Right'}
            </div>

            <div
              className={`bb-preview-dock${draft.showLabels ? '' : ' icons-only'}`}
              dir={previewLang === 'ar' ? 'rtl' : 'ltr'}
              role="tablist"
              aria-label="معاينة الشريط السفلي الزجاجي"
            >
              {previewOrder.map((tabId) => {
                const def = BOTTOM_BAR_TAB_DEF_MAP[tabId];
                if (!def) return null;
                const Icon = TAB_ICONS[tabId] || LayoutGrid;
                const tabCfg = draft.tabs[tabId] || DEFAULT_BOTTOM_BAR_CONFIG.tabs[tabId];
                const isSelected = activeTabId === tabId;
                const shownForRole = isTabVisibleForPreviewRole(tabCfg, previewRole);
                const label =
                  previewLang === 'ar'
                    ? (tabCfg.labelAr && tabCfg.labelAr.trim()) || def.defaultAr
                    : (tabCfg.labelEn && tabCfg.labelEn.trim()) || def.defaultEn;
                const badgeText = tabCfg.badgeText && tabCfg.badgeText.trim();
                const badgeBg = normalizeHexColor(tabCfg.badgeColorHex) || '#0A84FF';
                const badgeFg = getBadgeTextColor(badgeBg);

                return (
                  <button
                    key={tabId}
                    type="button"
                    title={label}
                    aria-label={label}
                    className={`bb-preview-item${isSelected ? ' active' : ''}${shownForRole ? '' : ' is-dimmed'}`}
                    onClick={() => focusCard(tabId)}
                  >
                    {badgeText && (
                      <span
                        className="bb-preview-badge"
                        style={{ backgroundColor: badgeBg, color: badgeFg }}
                      >
                        {badgeText}
                      </span>
                    )}
                    <span className="bb-preview-icon-wrap">
                      <Icon size={draft.showLabels ? 19 : 21} />
                    </span>
                    {draft.showLabels && (
                      <span className="bb-preview-label">{label}</span>
                    )}
                    {!shownForRole && (
                      <span className="bb-preview-hidden-tag">
                        <EyeOff size={10} />
                        {tabCfg.visible === false ? 'مخفي' : 'مقيد'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bb-preview-hint">
            اضغط على كارت التصميم أو أي أيقونة في المعاينة للانتقال مباشرة إلى بطاقة تعديلها بالأسفل
          </div>
        </div>
      </div>

      {/* Global Labels Toggle + RTL/LTR Tab Ordering Card */}
      <div className="glass-panel section-card" style={{ marginBottom: 0 }}>
        <div className="section-heading" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <ArrowLeftRight size={17} color="var(--sky)" />
              عرض الأسماء وترتيب البار السفلي (Phase 1)
            </span>
            <span className="field-hint" style={{ fontSize: '0.78rem' }}>
              يتحكم في إظهار أسماء الأيقونات والترتيب المستقل لكل لغة لأزرار الشريط السفلي الـ 4 فقط
            </span>
          </div>
        </div>

        {/* showLabels Toggle */}
        <div className="bb-show-labels-bar">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '0.92rem', color: '#fff' }}>
                إظهار أسماء الأيقونات في البار السفلي (
                <code className="mono" style={{ fontSize: '0.84rem' }}>showLabels</code>)
              </strong>
              <span className={`badge ${draft.showLabels ? 'badge-sky' : 'badge-neutral'}`}>
                {draft.showLabels ? 'مفعّل (أيقونات + أسماء)' : 'متوقف (أيقونات فقط)'}
              </span>
            </div>
            <span className="field-hint" style={{ fontSize: '0.76rem' }}>
              عند الإيقاف يعرض الشريط السفلي أيقونات نظيفة فقط بدون نصوص؛ وعند التفعيل تظهر أسماء التبويبات أسفل الأيقونات.
            </span>
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <ToggleSwitch
              checked={Boolean(draft.showLabels)}
              tone="sky"
              onChange={setShowLabels}
              ariaLabel="إظهار أسماء الأيقونات في البار السفلي"
            />
          </div>
        </div>

        {/* Side-by-Side Arabic RTL & English LTR Order Lists */}
        <div className="bb-order-grid">
          {renderOrderBox(
            'orderAr',
            'ترتيب البار بالعربية',
            'رقم #1 يظهر أقصى اليمين في العربية (RTL)',
            true,
          )}
          {renderOrderBox(
            'orderEn',
            'ترتيب البار بالإنجليزية',
            'رقم #1 يظهر أقصى اليسار في الإنجليزية (LTR)',
            false,
          )}
        </div>
      </div>

      {/* 4 Bottom-Bar Dock Tab Cards + Full-Width Design Hero Card */}
      <div className="bb-tabs-grid">
        {BOTTOM_BAR_DOCK_TAB_DEFS.map((def) => renderTabCard(def))}
        {renderTabCard(designDef, { isHeroCard: true })}
      </div>

      {/* Bottom Save Bar */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={saving}
          onClick={handleResetDefaults}
        >
          <RotateCcw size={15} />
          استعادة الافتراضي
        </button>
        <button
          type="button"
          className="btn btn-primary btn-submit-responsive"
          disabled={saving || !isDirty}
          onClick={handleSave}
        >
          {saving ? (
            <>
              <Loader2 size={17} className="spinner" />
              جاري الحفظ والمزامنة...
            </>
          ) : (
            <>
              <Save size={17} />
              حفظ ومزامنة الشريط السفلي
            </>
          )}
        </button>
      </div>
    </div>
  );
}
