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
} from 'lucide-react';
import { supabase, triggerSilentSync } from '../lib/supabase';
import {
  BOTTOM_BAR_AUDIENCE_OPTIONS,
  BOTTOM_BAR_BADGE_PRESETS,
  BOTTOM_BAR_COLOR_PRESETS,
  BOTTOM_BAR_TAB_DEFS,
  DEFAULT_BOTTOM_BAR_CONFIG,
  getBadgeTextColor,
  isTabVisibleForPreviewRole,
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

export function BottomBarConfigPanel({ config, onRefresh, notify }) {
  const [draft, setDraft] = useState(() => normalizeBottomBarConfig(config?.bottom_bar_config));
  const [saving, setSaving] = useState(false);
  const [previewLang, setPreviewLang] = useState('ar'); // 'ar' | 'en'
  const [previewRole, setPreviewRole] = useState('all'); // 'all' | 'free' | 'pro' | 'admin'
  const [activeTabId, setActiveTabId] = useState('design');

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

  const visibleCount = useMemo(
    () => BOTTOM_BAR_TAB_DEFS.filter((def) => draft.tabs[def.id]?.visible !== false).length,
    [draft.tabs],
  );

  function updateTab(tabId, patch) {
    setDraft((prev) => ({
      tabs: {
        ...prev.tabs,
        [tabId]: {
          ...prev.tabs[tabId],
          ...patch,
        },
      },
    }));
  }

  function handleResetDefaults() {
    setDraft(normalizeBottomBarConfig(DEFAULT_BOTTOM_BAR_CONFIG));
    notify('تمت استعادة الإعدادات الافتراضية للشريط السفلي — اضغط حفظ للاعتماد', 'info');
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header & Save Toolbar */}
      <div className="glass-panel section-card" style={{ marginBottom: 0 }}>
        <div className="section-heading" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <PanelBottom size={18} color="var(--sky)" />
              التحكم في أزرار الشريط السفلي (Bottom Bar Tabs)
            </span>
            <span className="field-hint" style={{ fontSize: '0.78rem' }}>
              تحكم عن بُعد في ظهور وأسماء وشارات أزرار الشريط السفلي الـ 5 دون الحاجة لتحديث التطبيق — تُحفظ في{' '}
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

        {/* Live Miniature Floating 5-Tab Glass Bottom Bar Preview */}
        <div className="bb-preview-stage">
          <div className="bb-preview-toolbar">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <span className="badge badge-white">
                <Eye size={11} /> معاينة مباشرة ({visibleCount}/5 ظاهر)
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
                  عربي
                </button>
                <button
                  type="button"
                  className={`bb-mini-seg-btn${previewLang === 'en' ? ' active' : ''}`}
                  onClick={() => setPreviewLang('en')}
                >
                  EN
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

          <div
            className="bb-preview-dock"
            dir={previewLang === 'ar' ? 'rtl' : 'ltr'}
            role="tablist"
            aria-label="معاينة الشريط السفلي الزجاجي"
          >
            {BOTTOM_BAR_TAB_DEFS.map((def) => {
              const Icon = TAB_ICONS[def.id] || LayoutGrid;
              const tabCfg = draft.tabs[def.id] || DEFAULT_BOTTOM_BAR_CONFIG.tabs[def.id];
              const isSelected = activeTabId === def.id;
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
                  key={def.id}
                  type="button"
                  className={`bb-preview-item${isSelected ? ' active' : ''}${shownForRole ? '' : ' is-dimmed'}`}
                  onClick={() => {
                    setActiveTabId(def.id);
                    const el = document.getElementById(`bb-tab-card-${def.id}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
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
                    <Icon size={19} />
                  </span>
                  <span className="bb-preview-label">{label}</span>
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

          <div className="bb-preview-hint">
            اضغط على أي زر في المعاينة للانتقال مباشرة إلى بطاقة تعديله بالأسفل
          </div>
        </div>
      </div>

      {/* 5 Editable Tab Cards */}
      <div className="bb-tabs-grid">
        {BOTTOM_BAR_TAB_DEFS.map((def) => {
          const Icon = TAB_ICONS[def.id] || LayoutGrid;
          const tabCfg = draft.tabs[def.id] || DEFAULT_BOTTOM_BAR_CONFIG.tabs[def.id];
          const isSelected = activeTabId === def.id;
          const activeHex = normalizeHexColor(tabCfg.badgeColorHex) || '#0A84FF';
          const badgeFg = getBadgeTextColor(activeHex);
          const audOption =
            BOTTOM_BAR_AUDIENCE_OPTIONS.find((o) => o.value === tabCfg.audience) ||
            BOTTOM_BAR_AUDIENCE_OPTIONS[0];

          return (
            <article
              key={def.id}
              id={`bb-tab-card-${def.id}`}
              className={`glass-panel bb-tab-card${isSelected ? ' is-selected' : ''}${tabCfg.visible === false ? ' is-hidden' : ''}`}
              onClick={() => setActiveTabId(def.id)}
            >
              {/* Card Header */}
              <div className="bb-tab-card-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span className="bb-tab-card-icon">
                    <Icon size={18} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.96rem', color: '#fff' }}>
                        {def.defaultAr}
                      </strong>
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
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      {def.descAr}
                    </div>
                  </div>
                </div>

                <div
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <span style={{ fontSize: '0.74rem', color: tabCfg.visible ? 'var(--emerald)' : 'var(--text-muted)', fontWeight: 600 }}>
                    {tabCfg.visible ? 'ظاهر' : 'مخفي'}
                  </span>
                  <ToggleSwitch
                    checked={Boolean(tabCfg.visible)}
                    tone="emerald"
                    onChange={(next) => updateTab(def.id, { visible: next })}
                    ariaLabel={`إظهار زر ${def.defaultAr}`}
                  />
                </div>
              </div>

              {/* Audience Selector */}
              <div className="field">
                <span className="field-label">
                  <span>الجمهور المسموح له برؤية الزر</span>
                  <span className="badge badge-neutral">{audOption.label}</span>
                </span>
                <div className="bb-audience-group" role="radiogroup" aria-label={`جمهور ${def.defaultAr}`}>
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
                    const isActive = preset.value === ''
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
                      aria-label={`اختر لون شارة ${def.defaultAr}`}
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
        })}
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
