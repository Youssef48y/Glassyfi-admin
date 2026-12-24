import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wand2,
  Plus,
  Save,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  Crown,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Code2,
  Download,
  Upload,
  Layers,
  Sliders,
  Palette,
  Settings2,
  Type,
  Clock,
  CircleDot,
  Minus,
  Image as ImageIcon,
  CloudSun,
  Square,
  Check,
  X,
  Search,
  Grid,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  ChevronRight,
  FileUp,
  LayoutGrid,
} from 'lucide-react';
import { supabase, triggerSilentSync } from '../lib/supabase';
import {
  AUDIENCE_OPTIONS,
  DYNAMIC_ASPECT_OPTIONS,
  DYNAMIC_WIDGET_CATEGORIES,
  getAudienceBadge,
} from '../lib/constants';
import { uploadWidgetAsset } from '../lib/imageUtils';
import {
  ANALOG_DIAL_STYLES,
  ANALOG_HAND_STYLES,
  BG_STYLE_PRESETS,
  DEFAULT_NEW_WIDGET_AUDIENCE,
  DEFAULT_NEW_WIDGET_MIN_VERSION,
  IMAGE_MASK_SHAPES,
  LAYER_TYPES_META,
  PROGRESS_BINDINGS,
  SHAPE_KINDS,
  STARTER_TEMPLATES,
  STUDIO_TOKEN_GROUPS,
  VITRIFY_FONT_CATALOG,
  WALLPAPER_BACKDROPS,
  WEATHER_CONDITIONS,
  WEATHER_ICON_STYLES,
  clamp01,
  clampRange,
  createDefaultBackground,
  createDefaultLayer,
  createDefaultWidgetMeta,
  createLayerId,
  isClockOrDigitTextLayer,
  normalizeEngineV2Layout,
  normalizeFontId,
  parseImportedBlueprint,
  resolveVitrifyFont,
  slugifyWidgetKey,
} from '../lib/widgetStudioSchema';
import { ensureVitrifyStudioFontsLoaded } from '../lib/vitrifyFontLoader';
import { WidgetStudioCanvas } from './WidgetStudioCanvas';

const QUICK_COLOR_SWATCHES = [
  '#FFFFFF',
  '#E5E7EB',
  '#94A3B8',
  '#111318',
  '#34D399',
  '#38BDF8',
  '#FBBF24',
  '#FB7185',
  '#A78BFA',
  '#FB923C',
];

const GLASS_FILL_SWATCHES = [
  { label: 'زجاج ناعم', value: 'rgba(255,255,255,0.12)' },
  { label: 'زجاج مضيء', value: 'rgba(255,255,255,0.22)' },
  { label: 'زجاج داكن', value: 'rgba(0,0,0,0.34)' },
  { label: 'زمردي زجاجي', value: 'rgba(52,211,153,0.22)' },
  { label: 'سماوي زجاجي', value: 'rgba(56,189,248,0.22)' },
  { label: 'ذهبي زجاجي', value: 'rgba(251,191,36,0.22)' },
];

const LAYER_TYPE_ICONS = {
  text: Type,
  analog_clock: Clock,
  progress_ring: CircleDot,
  progress_bar: Minus,
  image: ImageIcon,
  weather_icon: CloudSun,
  shape: Square,
};

const ARABIC_FONT_OPTIONS = VITRIFY_FONT_CATALOG.filter(
  (f) => f.group === 'default' || f.group === 'ar',
);

function getCategoryLabelAr(catId) {
  const found = DYNAMIC_WIDGET_CATEGORIES.find((c) => c.value === catId);
  return found ? found.labelAr : catId || 'مخصص';
}

export function WidgetStudioTab({ dynamicWidgets = [], onRefresh, notify }) {
  const [mode, setMode] = useState('library'); // 'library' | 'editor'
  const [searchQuery, setSearchQuery] = useState('');

  // Editor state
  const [meta, setMeta] = useState(() => createDefaultWidgetMeta());
  const [layout, setLayout] = useState(() => normalizeEngineV2Layout(STARTER_TEMPLATES[0].layout, '4x2'));
  const [selectedLayerId, setSelectedLayerId] = useState(null);
  const [inspectorTab, setInspectorTab] = useState('layers'); // 'layers' | 'props' | 'bg' | 'meta'
  const [backdropId, setBackdropId] = useState('aurora');
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [numeralSystem, setNumeralSystem] = useState('latin'); // 'latin' (123) | 'arabic_indic' (١٢٣)
  const [nudgeStep, setNudgeStep] = useState(0.02); // 0.01 fine or 0.03 fast
  const [tokenGroupId, setTokenGroupId] = useState('time');

  // Visual Font Picker & Default Widget Font state
  const [fontCategoryFilter, setFontCategoryFilter] = useState('all'); // 'all' | 'ar' | 'en'
  const [fontSearchQuery, setFontSearchQuery] = useState('');
  const [defaultArabicFontId, setDefaultArabicFontId] = useState('ar_cairo');
  const [defaultDigitFontId, setDefaultDigitFontId] = useState('en_outfit');

  // Async action states
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingFont, setUploadingFont] = useState(false);

  // Import / Export JSON Modal
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonModalTab, setJsonModalTab] = useState('export'); // 'export' | 'import'
  const [jsonIncludeMeta, setJsonIncludeMeta] = useState(true);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');

  const imageFileInputRef = useRef(null);
  const fontFileInputRef = useRef(null);

  // Lazy-load all 34 Google Fonts ONLY when Widget Studio opens (keeps all other admin tabs instant)
  useEffect(() => {
    ensureVitrifyStudioFontsLoaded();
  }, []);

  const selectedLayer = useMemo(
    () => layout.layers.find((l) => l.id === selectedLayerId) || null,
    [layout.layers, selectedLayerId],
  );

  const filteredFonts = useMemo(() => {
    const q = fontSearchQuery.trim().toLowerCase();
    return VITRIFY_FONT_CATALOG.filter((font) => {
      if (fontCategoryFilter === 'ar' && font.group !== 'ar' && font.group !== 'default') {
        return false;
      }
      if (fontCategoryFilter === 'en' && font.group !== 'en' && font.group !== 'default') {
        return false;
      }
      if (!q) return true;
      return (
        font.labelAr.toLowerCase().includes(q) ||
        font.labelEn.toLowerCase().includes(q) ||
        font.id.toLowerCase().includes(q)
      );
    });
  }, [fontCategoryFilter, fontSearchQuery]);

  const filteredSavedWidgets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dynamicWidgets;
    return dynamicWidgets.filter(
      (w) =>
        (w.title_ar || '').toLowerCase().includes(q) ||
        (w.title_en || '').toLowerCase().includes(q) ||
        (w.widget_key || '').toLowerCase().includes(q) ||
        (w.category || '').toLowerCase().includes(q),
    );
  }, [dynamicWidgets, searchQuery]);

  function syncDefaultFontPickersFromLayout(nextLayout) {
    setDefaultArabicFontId(normalizeFontId(nextLayout?.defaultArabicFontId || 'ar_cairo'));
    setDefaultDigitFontId(normalizeFontId(nextLayout?.defaultDigitFontId || 'en_outfit'));
  }

  function openNewBlankWidget() {
    const uniqueSuffix = Date.now().toString(36).slice(-4);
    const starterLayer = createDefaultLayer('text', {
      name: 'الساعة',
      x: 0.14,
      y: 0.24,
      w: 0.72,
      h: 0.42,
      text: '{{time_24}}',
      fontId: 'en_outfit',
      fontSize: 44,
      fontWeight: 800,
      align: 'center',
    });
    const newLayout = {
      version: 2,
      aspect: '4x2',
      background: createDefaultBackground({ style: 'liquid_glass', cornerRadius: 28 }),
      layers: [starterLayer],
    };
    setMeta(
      createDefaultWidgetMeta({
        id: null,
        widget_key: `studio_widget_${uniqueSuffix}`,
        title_ar: 'ويدجيت زجاجي جديد',
        title_en: 'New Glass Widget',
        category: 'digital_glass',
        aspect_ratio: '4x2',
        target_audience: DEFAULT_NEW_WIDGET_AUDIENCE,
        min_version_code: DEFAULT_NEW_WIDGET_MIN_VERSION,
        sort_order: 100 + dynamicWidgets.length,
      }),
    );
    setLayout(newLayout);
    syncDefaultFontPickersFromLayout(newLayout);
    setSelectedLayerId(starterLayer.id);
    setInspectorTab('props');
    setMode('editor');
  }

  function openFromTemplate(tpl) {
    const uniqueSuffix = Date.now().toString(36).slice(-4);
    const clonedLayout = normalizeEngineV2Layout(
      JSON.parse(JSON.stringify(tpl.layout)),
      tpl.aspect_ratio,
    );
    // Give layers fresh IDs so duplicating templates never collides
    clonedLayout.layers = clonedLayout.layers.map((l) => ({
      ...l,
      id: createLayerId(l.type),
    }));

    setMeta(
      createDefaultWidgetMeta({
        id: null,
        widget_key: `${tpl.suggestedKey}_${uniqueSuffix}`,
        title_ar: tpl.title_ar,
        title_en: tpl.title_en,
        category: tpl.category,
        aspect_ratio: tpl.aspect_ratio,
        is_pro: false,
        is_new: true,
        is_visible: true,
        target_audience: DEFAULT_NEW_WIDGET_AUDIENCE,
        min_version_code: DEFAULT_NEW_WIDGET_MIN_VERSION,
        sort_order: 100 + dynamicWidgets.length,
      }),
    );
    setLayout(clonedLayout);
    syncDefaultFontPickersFromLayout(clonedLayout);
    setSelectedLayerId(clonedLayout.layers[0]?.id || null);
    setInspectorTab('layers');
    setMode('editor');
    notify(`تم تحميل قالب "${tpl.title_ar}" — جاهز للتعديل`, 'info');
  }

  function openExistingWidget(widget) {
    const normalized = normalizeEngineV2Layout(widget.layout_json, widget.aspect_ratio || '4x2');
    setMeta(
      createDefaultWidgetMeta({
        id: widget.id,
        widget_key: widget.widget_key,
        title_ar: widget.title_ar,
        title_en: widget.title_en || '',
        category: widget.category || 'digital_glass',
        aspect_ratio: widget.aspect_ratio || normalized.aspect || '4x2',
        is_pro: Boolean(widget.is_pro),
        is_new: Boolean(widget.is_new),
        is_visible: widget.is_visible !== false,
        target_audience: widget.target_audience || DEFAULT_NEW_WIDGET_AUDIENCE,
        min_version_code:
          Number.isFinite(Number(widget.min_version_code))
            ? Number(widget.min_version_code)
            : DEFAULT_NEW_WIDGET_MIN_VERSION,
        sort_order: widget.sort_order ?? 100,
      }),
    );
    setLayout(normalized);
    syncDefaultFontPickersFromLayout(normalized);
    setSelectedLayerId(normalized.layers[0]?.id || null);
    setInspectorTab('layers');
    setMode('editor');
  }

  function handleDuplicateExistingWidget(widget) {
    const uniqueSuffix = Date.now().toString(36).slice(-4);
    const normalized = normalizeEngineV2Layout(widget.layout_json, widget.aspect_ratio || '4x2');
    setMeta(
      createDefaultWidgetMeta({
        id: null,
        widget_key: `${slugifyWidgetKey(widget.widget_key || 'widget')}_copy_${uniqueSuffix}`,
        title_ar: `${widget.title_ar || 'ويدجيت'} (نسخة)`,
        title_en: widget.title_en ? `${widget.title_en} Copy` : 'Widget Copy',
        category: widget.category || 'digital_glass',
        aspect_ratio: widget.aspect_ratio || '4x2',
        is_pro: Boolean(widget.is_pro),
        is_new: true,
        is_visible: true,
        target_audience: DEFAULT_NEW_WIDGET_AUDIENCE,
        min_version_code: Math.max(DEFAULT_NEW_WIDGET_MIN_VERSION, Number(widget.min_version_code) || 0),
        sort_order: (widget.sort_order ?? 100) + 1,
      }),
    );
    setLayout(normalized);
    syncDefaultFontPickersFromLayout(normalized);
    setSelectedLayerId(normalized.layers[0]?.id || null);
    setInspectorTab('meta');
    setMode('editor');
    notify('تم إنشاء نسخة جديدة — اضغط "حفظ ونشر" لاعتمادها', 'info');
  }

  // Layer mutation helpers
  function handleAddLayer(type) {
    const overrides =
      type === 'text'
        ? { fontId: defaultDigitFontId || 'DEFAULT' }
        : {};
    const newLayer = createDefaultLayer(type, overrides);
    setLayout((prev) => ({
      ...prev,
      layers: [...prev.layers, newLayer],
    }));
    setSelectedLayerId(newLayer.id);
    setInspectorTab('props');
  }

  function handleApplyDefaultWidgetFont(scope) {
    const arFont = normalizeFontId(defaultArabicFontId);
    const digitFont = normalizeFontId(defaultDigitFontId);
    const updatedCount = layout.layers.filter((layer) => {
      if (layer.type !== 'text') return false;
      const isDigit = isClockOrDigitTextLayer(layer);
      if (scope === 'ar') return !isDigit;
      if (scope === 'digit') return isDigit;
      return true;
    }).length;

    setLayout((prev) => ({
      ...prev,
      defaultArabicFontId: arFont,
      defaultDigitFontId: digitFont,
      layers: prev.layers.map((layer) => {
        if (layer.type !== 'text') return layer;
        const isDigit = isClockOrDigitTextLayer(layer);
        if (scope === 'ar' && !isDigit) return { ...layer, fontId: arFont };
        if (scope === 'digit' && isDigit) return { ...layer, fontId: digitFont };
        if (scope === 'all') return { ...layer, fontId: isDigit ? digitFont : arFont };
        return layer;
      }),
    }));

    if (scope === 'ar') {
      const name = resolveVitrifyFont(arFont).labelAr;
      notify(`تم تطبيق خط "${name}" على طبقات النصوص العربية (${updatedCount})`, 'success');
    } else if (scope === 'digit') {
      const name = resolveVitrifyFont(digitFont).labelAr;
      notify(`تم تطبيق خط "${name}" على الساعات والأرقام (${updatedCount})`, 'success');
    } else {
      notify(`تم توحيد خطوط الودجيت على جميع الطبقات النصية (${updatedCount}) ✨`, 'success');
    }
  }

  function handleUpdateLayer(layerId, patch) {
    setLayout((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
    }));
  }

  function handleDeleteLayer(layerId) {
    setLayout((prev) => {
      const next = prev.layers.filter((l) => l.id !== layerId);
      if (selectedLayerId === layerId) {
        setSelectedLayerId(next[next.length - 1]?.id || null);
      }
      return { ...prev, layers: next };
    });
  }

  function handleDuplicateLayer(layer) {
    const copy = {
      ...layer,
      id: createLayerId(layer.type),
      name: `${layer.name || 'طبقة'} (نسخة)`,
      x: clamp01((layer.x ?? 0.1) + 0.04, 0.1),
      y: clamp01((layer.y ?? 0.1) + 0.04, 0.1),
    };
    setLayout((prev) => ({
      ...prev,
      layers: [...prev.layers, copy],
    }));
    setSelectedLayerId(copy.id);
    setInspectorTab('props');
  }

  function handleMoveLayerZ(layerId, direction) {
    // direction: 'up' brings closer to front (higher index), 'down' sends back (lower index)
    setLayout((prev) => {
      const idx = prev.layers.findIndex((l) => l.id === layerId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= prev.layers.length) return prev;
      const copy = [...prev.layers];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return { ...prev, layers: copy };
    });
  }

  function handleNudgeSelected(dx, dy, dw = 0, dh = 0) {
    if (!selectedLayer) return;
    const nextW = clampRange(selectedLayer.w + dw, 0.04, 1, selectedLayer.w);
    const nextH = clampRange(selectedLayer.h + dh, 0.02, 1, selectedLayer.h);
    const nextX = clamp01(Math.min(selectedLayer.x + dx, Math.max(0, 1 - nextW)), selectedLayer.x);
    const nextY = clamp01(Math.min(selectedLayer.y + dy, Math.max(0, 1 - nextH)), selectedLayer.y);
    handleUpdateLayer(selectedLayer.id, {
      x: Number(nextX.toFixed(3)),
      y: Number(nextY.toFixed(3)),
      w: Number(nextW.toFixed(3)),
      h: Number(nextH.toFixed(3)),
    });
  }

  function handleCenterSelected(axis = 'both') {
    if (!selectedLayer) return;
    const patch = {};
    if (axis === 'x' || axis === 'both') {
      patch.x = Number(clamp01((1 - selectedLayer.w) / 2, 0).toFixed(3));
    }
    if (axis === 'y' || axis === 'both') {
      patch.y = Number(clamp01((1 - selectedLayer.h) / 2, 0).toFixed(3));
    }
    handleUpdateLayer(selectedLayer.id, patch);
  }

  function handleAspectChange(nextAspect) {
    setMeta((prev) => ({ ...prev, aspect_ratio: nextAspect }));
    setLayout((prev) => ({ ...prev, aspect: nextAspect }));
  }

  function handleBackgroundPatch(patch) {
    setLayout((prev) => ({
      ...prev,
      background: { ...prev.background, ...patch },
    }));
  }

  function handleSelectBgStyle(styleId) {
    const preset = BG_STYLE_PRESETS.find((p) => p.id === styleId);
    if (!preset) return;
    handleBackgroundPatch({
      style: styleId,
      tintOpacity: preset.defaultTintOpacity,
      borderOpacity: preset.defaultBorderOpacity,
      color:
        styleId === 'light_glass' || styleId === 'dark_glass' || styleId === 'solid'
          ? preset.defaultColor
          : layout.background.color || preset.defaultColor,
    });
  }

  function handleInsertToken(token) {
    if (!selectedLayer || selectedLayer.type !== 'text') return;
    const current = selectedLayer.text || '';
    const next = current ? `${current} ${token}` : token;
    handleUpdateLayer(selectedLayer.id, { text: next });
  }

  async function handleUploadLayerImage(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedLayer || selectedLayer.type !== 'image') return;
    setUploadingImage(true);
    try {
      const uploaded = await uploadWidgetAsset(file, { folder: 'images' });
      handleUpdateLayer(selectedLayer.id, { imageUrl: uploaded.publicUrl });
      notify('تم رفع الصورة الشفافة بنجاح إلى widget-assets', 'success');
    } catch (err) {
      notify(err?.message || 'فشل رفع الصورة', 'error');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleUploadLayerFont(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedLayer || selectedLayer.type !== 'text') return;
    setUploadingFont(true);
    try {
      const uploaded = await uploadWidgetAsset(file, { folder: 'fonts' });
      handleUpdateLayer(selectedLayer.id, { fontUrl: uploaded.publicUrl });
      notify(`تم رفع الخط "${uploaded.fileName}" وتطبيقه مباشرة`, 'success');
    } catch (err) {
      notify(err?.message || 'فشل رفع ملف الخط', 'error');
    } finally {
      setUploadingFont(false);
    }
  }

  async function handleSaveWidget() {
    const cleanKey = slugifyWidgetKey(meta.widget_key);
    const cleanTitleAr = (meta.title_ar || '').trim();
    if (!cleanKey || !cleanTitleAr) {
      setInspectorTab('meta');
      notify('الرجاء إدخال المفتاح البرمجي (widget_key) والاسم العربي في تبويب "الإعدادات"', 'error');
      return;
    }

    const finalLayout = normalizeEngineV2Layout(
      { ...layout, version: 2, aspect: meta.aspect_ratio },
      meta.aspect_ratio,
    );

    const payload = {
      widget_key: cleanKey,
      title_ar: cleanTitleAr,
      title_en: (meta.title_en || '').trim() || null,
      category: meta.category || 'digital_glass',
      aspect_ratio: meta.aspect_ratio || '4x2',
      layout_json: finalLayout,
      is_pro: Boolean(meta.is_pro),
      is_new: Boolean(meta.is_new),
      is_visible: Boolean(meta.is_visible),
      target_audience: meta.target_audience || DEFAULT_NEW_WIDGET_AUDIENCE,
      min_version_code: Math.max(0, Math.floor(Number(meta.min_version_code) || 0)),
      sort_order: Number(meta.sort_order) || 100,
    };

    setSaving(true);
    try {
      let savedRow = null;
      if (meta.id) {
        const { data, error } = await supabase
          .from('dynamic_widgets')
          .update(payload)
          .eq('id', meta.id)
          .select()
          .single();
        if (error) throw error;
        savedRow = data;
      } else {
        const { data, error } = await supabase
          .from('dynamic_widgets')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        savedRow = data;
      }

      if (savedRow?.id) {
        setMeta((prev) => ({
          ...prev,
          id: savedRow.id,
          widget_key: savedRow.widget_key,
        }));
      }

      const syncTopic =
        payload.target_audience === 'dev'
          ? 'dev_users'
          : payload.target_audience === 'lab'
            ? 'lab_users'
            : 'all_users';
      await triggerSilentSync({ topic: syncTopic });
      await onRefresh();
      notify(
        meta.id
          ? 'تم حفظ تحديثات الويدجيت ومزامنتها فوراً ⚡'
          : 'تم نشر الويدجيت في استوديو Vitrify ومزامنته فوراً ⚡',
        'success',
      );
    } catch (err) {
      const msg = err?.message || 'فشل حفظ الويدجيت';
      notify(
        msg.includes('duplicate key')
          ? 'المفتاح البرمجي (widget_key) مستخدم بالفعل — اختر مفتاحاً فريداً'
          : msg,
        'error',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickToggleSaved(widget, field) {
    setBusyId(widget.id);
    try {
      const nextVal = !widget[field];
      const { error } = await supabase
        .from('dynamic_widgets')
        .update({ [field]: nextVal })
        .eq('id', widget.id);
      if (error) throw error;
      const syncTopic =
        widget.target_audience === 'dev'
          ? 'dev_users'
          : widget.target_audience === 'lab'
            ? 'lab_users'
            : 'all_users';
      await triggerSilentSync({ topic: syncTopic });
      await onRefresh();
      notify('تم تحديث حالة الويدجيت ومزامنتها', 'success');
    } catch (err) {
      notify(err?.message || 'فشل تحديث الويدجيت', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteSaved(widget) {
    if (!window.confirm(`هل أنت متأكد من حذف الويدجيت "${widget.title_ar}" نهائياً؟`)) return;
    setBusyId(widget.id);
    try {
      const { error } = await supabase.from('dynamic_widgets').delete().eq('id', widget.id);
      if (error) throw error;
      await triggerSilentSync();
      await onRefresh();
      notify('تم حذف الويدجيت بنجاح', 'success');
    } catch (err) {
      notify(err?.message || 'فشل حذف الويدجيت', 'error');
    } finally {
      setBusyId(null);
    }
  }

  // Export / Import JSON helpers
  const exportedJsonString = useMemo(() => {
    const cleanLayout = normalizeEngineV2Layout(
      { ...layout, version: 2, aspect: meta.aspect_ratio },
      meta.aspect_ratio,
    );
    if (!jsonIncludeMeta) {
      return JSON.stringify(cleanLayout, null, 2);
    }
    return JSON.stringify(
      {
        widget_key: slugifyWidgetKey(meta.widget_key) || 'studio_custom_widget',
        title_ar: meta.title_ar,
        title_en: meta.title_en,
        category: meta.category,
        aspect_ratio: meta.aspect_ratio,
        is_pro: meta.is_pro,
        is_new: meta.is_new,
        is_visible: meta.is_visible,
        target_audience: meta.target_audience,
        min_version_code: meta.min_version_code,
        layout_json: cleanLayout,
      },
      null,
      2,
    );
  }, [layout, meta, jsonIncludeMeta]);

  function openJsonModal(initialTab = 'export', widgetToExport = null) {
    if (widgetToExport) {
      openExistingWidget(widgetToExport);
    }
    setJsonModalTab(initialTab);
    setImportError('');
    setJsonModalOpen(true);
  }

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(exportedJsonString);
      notify('تم نسخ كود JSON بنجاح 📋', 'success');
    } catch {
      notify('تعذر النسخ التلقائي — حدد النص وانسخه يدوياً', 'info');
    }
  }

  function handleDownloadJson() {
    const blob = new Blob([exportedJsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugifyWidgetKey(meta.widget_key) || 'vitrify_widget'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleApplyImportJson() {
    const res = parseImportedBlueprint(importText, meta.aspect_ratio);
    if (!res.ok) {
      setImportError(res.error);
      return;
    }
    setLayout(res.layout);
    syncDefaultFontPickersFromLayout(res.layout);
    setMeta((prev) => ({
      ...prev,
      ...res.metaPatch,
      // Keep safe defaults for new imports unless explicitly set in JSON
      target_audience: res.metaPatch.target_audience || prev.target_audience || DEFAULT_NEW_WIDGET_AUDIENCE,
      min_version_code:
        res.metaPatch.min_version_code !== undefined
          ? res.metaPatch.min_version_code
          : prev.min_version_code ?? DEFAULT_NEW_WIDGET_MIN_VERSION,
    }));
    setSelectedLayerId(res.layout.layers[0]?.id || null);
    setJsonModalOpen(false);
    setImportText('');
    setImportError('');
    setMode('editor');
    setInspectorTab('layers');
    notify(`تم استيراد المخطط بنجاح (${res.layout.layers.length} طبقة) ✨`, 'success');
  }

  const isSafeFromV311 =
    Number(meta.min_version_code) >= DEFAULT_NEW_WIDGET_MIN_VERSION ||
    meta.target_audience === 'dev';

  const activeTokenGroup =
    STUDIO_TOKEN_GROUPS.find((g) => g.id === tokenGroupId) || STUDIO_TOKEN_GROUPS[0];

  // ============================================================================
  // LIBRARY VIEW
  // ============================================================================
  if (mode === 'library') {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <Wand2 size={22} />
              استوديو الودجيت (Dynamic Engine v2)
            </h1>
            <p className="page-subtitle">
              صمّم ويدجيتات زجاجية احترافية بالطبقات والخطوط السحابية وانشرها فوراً — الافتراضي للودجيتات الجديدة:
              مطورين فقط + <span className="mono">vCode ≥ 11</span> لحماية مستخدمي v3.1.1.
            </p>
          </div>

          <div className="btn-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => openJsonModal('import')}
            >
              <Code2 size={16} />
              استيراد JSON
            </button>
            <button type="button" className="btn btn-primary" onClick={openNewBlankWidget}>
              <Plus size={16} />
              تصميم ويدجيت جديد
            </button>
          </div>
        </div>

        {/* Starter Templates Strip */}
        <section className="glass-panel panel-pad" style={{ marginBottom: 18 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: 14,
            }}
          >
            <div>
              <h2 className="section-title" style={{ marginBottom: 2 }}>
                <Sparkles size={17} />
                قوالب بداية جاهزة (Starter Templates)
              </h2>
              <p className="section-subtitle" style={{ marginBottom: 0 }}>
                ابدأ من قالب زجاجي جاهز وعدّله باللمس خلال ثوانٍ — يُنشأ تلقائياً بوضع المطورين (vCode ≥ 11).
              </p>
            </div>
            <span className="badge badge-sky">5 قوالب Engine v2</span>
          </div>

          <div className="studio-templates-grid">
            {STARTER_TEMPLATES.map((tpl) => (
              <div key={tpl.id} className="studio-template-card">
                <div className="studio-template-preview">
                  <WidgetStudioCanvas
                    layout={tpl.layout}
                    aspectRatio={tpl.aspect_ratio}
                    backdropId={
                      tpl.id === 'glass_weather'
                        ? 'sunset'
                        : tpl.id === 'prayer_times'
                          ? 'ocean'
                          : tpl.id === 'battery_day_progress'
                            ? 'obsidian'
                            : 'aurora'
                    }
                    interactive={false}
                    compact
                  />
                </div>
                <div className="studio-template-body">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <strong style={{ fontSize: '0.92rem' }}>{tpl.title_ar}</strong>
                    <span className="badge badge-neutral mono">{tpl.aspect_ratio}</span>
                  </div>
                  <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', margin: '4px 0 10px' }}>
                    {tpl.subtitleAr}
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%' }}
                    onClick={() => openFromTemplate(tpl)}
                  >
                    <Wand2 size={14} />
                    استخدام القالب
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Saved Cloud Dynamic Widgets */}
        <section className="glass-panel panel-pad">
          <div className="toolbar" style={{ marginBottom: 14 }}>
            <div>
              <h2 className="section-title" style={{ marginBottom: 2 }}>
                <Layers size={17} />
                الودجيتات السحابية المحفوظة ({dynamicWidgets.length})
              </h2>
              <p className="section-subtitle" style={{ marginBottom: 0 }}>
                مرتبطة مباشرة بجدول <span className="mono">public.dynamic_widgets</span> مع مزامنة Realtime.
              </p>
            </div>

            <div className="search-wrap" style={{ maxWidth: 320 }}>
              <Search size={15} className="search-icon" />
              <input
                type="search"
                className="input"
                placeholder="بحث بالاسم أو widget_key..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {filteredSavedWidgets.length === 0 ? (
            <div className="empty-state">
              <Wand2 size={32} />
              <div style={{ fontWeight: 700, color: '#fff' }}>
                {dynamicWidgets.length === 0
                  ? 'لا توجد ويدجيتات سحابية محفوظة بعد'
                  : 'لا توجد نتائج مطابقة للبحث'}
              </div>
              <p style={{ fontSize: '0.82rem', maxWidth: 420 }}>
                اختر أحد القوالب الجاهزة بالأعلى أو اضغط "تصميم ويدجيت جديد" لإنشاء أول ويدجيت Dynamic Engine v2
                وتجربته بأمان على جهاز المطوّر أولاً.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={openNewBlankWidget}>
                <Plus size={15} />
                إنشاء أول ويدجيت
              </button>
            </div>
          ) : (
            <div className="studio-saved-grid">
              {filteredSavedWidgets.map((w) => {
                const normalized = normalizeEngineV2Layout(w.layout_json, w.aspect_ratio || '4x2');
                const audBadge = getAudienceBadge(w.target_audience || 'all');
                const isBusy = busyId === w.id;
                return (
                  <article
                    key={w.id}
                    className="studio-saved-card"
                    style={{ opacity: w.is_visible === false ? 0.68 : 1 }}
                  >
                    <div
                      className="studio-saved-preview"
                      onClick={() => openExistingWidget(w)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') openExistingWidget(w);
                      }}
                    >
                      <WidgetStudioCanvas
                        layout={normalized}
                        aspectRatio={w.aspect_ratio || '4x2'}
                        backdropId="aurora"
                        interactive={false}
                        compact
                      />
                    </div>

                    <div className="studio-saved-body">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#fff' }}>
                            {w.title_ar}
                          </div>
                          <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                            {w.widget_key}
                          </div>
                        </div>
                        <span className="badge badge-neutral mono">{w.aspect_ratio || '4x2'}</span>
                      </div>

                      <div className="badge-row">
                        <span className={`badge ${audBadge.className}`}>{audBadge.label}</span>
                        <span className="badge badge-sky mono">
                          vCode ≥ {w.min_version_code ?? 0}
                        </span>
                        <span className="badge badge-neutral">{getCategoryLabelAr(w.category)}</span>
                        {w.is_pro && <span className="badge badge-amber">PRO</span>}
                        {w.is_new && <span className="badge badge-emerald">جديد</span>}
                      </div>

                      {/* Quick 1-tap state toggles */}
                      <div className="studio-quick-toggles">
                        <button
                          type="button"
                          className={`btn btn-sm ${w.is_visible !== false ? 'btn-emerald' : 'btn-secondary'}`}
                          disabled={isBusy}
                          onClick={() => handleQuickToggleSaved(w, 'is_visible')}
                        >
                          {w.is_visible !== false ? <Eye size={13} /> : <EyeOff size={13} />}
                          {w.is_visible !== false ? 'ظاهر' : 'مخفي'}
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${w.is_pro ? 'btn-amber' : 'btn-secondary'}`}
                          disabled={isBusy}
                          onClick={() => handleQuickToggleSaved(w, 'is_pro')}
                        >
                          <Crown size={13} />
                          {w.is_pro ? 'Pro' : 'مجاني'}
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${w.is_new ? 'btn-sky' : 'btn-secondary'}`}
                          disabled={isBusy}
                          onClick={() => handleQuickToggleSaved(w, 'is_new')}
                        >
                          <Sparkles size={13} />
                          جديد
                        </button>
                      </div>

                      {/* Card actions */}
                      <div className="btn-row" style={{ marginTop: 4 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ flex: 1 }}
                          onClick={() => openExistingWidget(w)}
                        >
                          <Wand2 size={14} />
                          تعديل
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-icon btn-sm"
                          title="نسخ الويدجيت"
                          onClick={() => handleDuplicateExistingWidget(w)}
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-icon btn-sm"
                          title="تصدير JSON"
                          onClick={() => openJsonModal('export', w)}
                        >
                          <Code2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-icon btn-sm"
                          title="حذف الويدجيت"
                          disabled={isBusy}
                          onClick={() => handleDeleteSaved(w)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* JSON Modal when opened from Library */}
        {jsonModalOpen && renderJsonModal()}
      </div>
    );
  }

  // ============================================================================
  // JSON IMPORT / EXPORT MODAL RENDERER
  // ============================================================================
  function renderJsonModal() {
    return (
      <div className="modal-backdrop" onClick={() => setJsonModalOpen(false)}>
        <div
          className="modal-box"
          style={{ maxWidth: 680 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="استيراد وتصدير JSON"
        >
          <div className="modal-head">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Code2 size={18} />
              استيراد / تصدير مخطط JSON (Engine v2)
            </h2>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={() => setJsonModalOpen(false)}
              aria-label="إغلاق"
            >
              <X size={18} />
            </button>
          </div>

          <div className="segment-group" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className={`segment-btn${jsonModalTab === 'export' ? ' active' : ''}`}
              onClick={() => setJsonModalTab('export')}
            >
              <Download size={14} />
              تصدير JSON الحالي
            </button>
            <button
              type="button"
              className={`segment-btn${jsonModalTab === 'import' ? ' active' : ''}`}
              onClick={() => setJsonModalTab('import')}
            >
              <Upload size={14} />
              استيراد مخطط JSON
            </button>
          </div>

          {jsonModalTab === 'export' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={jsonIncludeMeta}
                  onChange={(e) => setJsonIncludeMeta(e.target.checked)}
                />
                تضمين البيانات الوصفية الكاملة (widget_key, title_ar, target_audience, min_version_code)
              </label>

              <textarea
                className="textarea mono"
                dir="ltr"
                readOnly
                value={exportedJsonString}
                style={{ minHeight: 280, fontSize: '0.76rem', lineHeight: 1.5 }}
              />

              <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={handleDownloadJson}>
                  <Download size={15} />
                  تنزيل ملف .json
                </button>
                <button type="button" className="btn btn-primary" onClick={handleCopyJson}>
                  <Copy size={15} />
                  نسخ JSON
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                الصق كود JSON لمخطط ويدجيت Engine v2 (سواء <span className="mono">layout_json</span> فقط أو
                المخطط الكامل مع العنوان والمفتاح). سيتم معاينته فوراً على اللوحة البصرية لتعديله قبل النشر.
              </p>

              <textarea
                className="textarea mono"
                dir="ltr"
                placeholder='{"version": 2, "aspect": "4x2", "background": {"style": "liquid_glass"}, "layers": [...]}'
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  if (importError) setImportError('');
                }}
                style={{ minHeight: 240, fontSize: '0.78rem', lineHeight: 1.5 }}
              />

              {importError && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--rose-soft)',
                    border: '1px solid rgba(251,113,133,0.35)',
                    color: 'var(--rose)',
                    fontSize: '0.8rem',
                  }}
                >
                  {importError}
                </div>
              )}

              <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setJsonModalOpen(false)}
                >
                  إلغاء
                </button>
                <button type="button" className="btn btn-primary" onClick={handleApplyImportJson}>
                  <Check size={15} />
                  معاينة وتحميل في الاستوديو
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // VISUAL STUDIO EDITOR VIEW (2-PANE RESPONSIVE)
  // ============================================================================
  return (
    <div>
      {/* Editor Top Bar */}
      <div className="studio-editor-header glass-panel">
        <div className="studio-editor-title-wrap">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setMode('library')}
          >
            <ChevronRight size={15} />
            المكتبة
          </button>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '0.98rem', color: '#fff' }}>
                {meta.title_ar || 'ويدجيت بدون اسم'}
              </strong>
              <span className="badge badge-neutral mono">{meta.aspect_ratio}</span>
              {isSafeFromV311 ? (
                <span className="badge badge-emerald">
                  <ShieldCheck size={12} />
                  آمن عن v3.1.1 ({meta.target_audience === 'dev' ? 'مطورين' : `vCode ≥ ${meta.min_version_code}`})
                </span>
              ) : (
                <span className="badge badge-amber">
                  <AlertTriangle size={12} />
                  مرئي للجميع (vCode ≥ {meta.min_version_code})
                </span>
              )}
            </div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              {meta.widget_key || 'أدخل widget_key في الإعدادات'} • {layout.layers.length} طبقة
            </div>
          </div>
        </div>

        <div className="studio-editor-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openJsonModal('export')}
          >
            <Code2 size={15} />
            JSON
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={saving}
            onClick={handleSaveWidget}
          >
            {saving ? <Loader2 size={15} className="spinner" /> : <Save size={15} />}
            {meta.id ? 'حفظ التعديلات' : 'حفظ ونشر'}
          </button>
        </div>
      </div>

      {/* Main 2-Pane Studio Workspace (Side-by-side on Tablet Landscape >= 900px & Desktop, Stacked on Phone & Tablet Portrait) */}
      <div className="studio-workspace">
        {/* LEFT / TOP PANE: Live Canvas + Backdrop Switcher + Touch Nudge Pad */}
        <section className="glass-panel studio-canvas-pane">
          {/* Backdrop, Aspect & Live Numeral (123 / ١٢٣) quick bar */}
          <div className="studio-stage-controls">
            <div className="studio-pill-strip" aria-label="حجم الويدجيت ونظام الأرقام">
              {DYNAMIC_ASPECT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`studio-mini-pill mono${meta.aspect_ratio === opt.value ? ' active' : ''}`}
                  onClick={() => handleAspectChange(opt.value)}
                >
                  {opt.value}
                </button>
              ))}

              <div
                className="studio-numeral-toggle"
                role="group"
                aria-label="معاينة نظام الأرقام"
                title="تبديل معاينة الأرقام فقط (لا يغيّر كود JSON)"
              >
                <button
                  type="button"
                  className={`studio-numeral-btn mono${numeralSystem === 'latin' ? ' active' : ''}`}
                  onClick={() => setNumeralSystem('latin')}
                >
                  123
                </button>
                <button
                  type="button"
                  className={`studio-numeral-btn${numeralSystem === 'arabic_indic' ? ' active' : ''}`}
                  onClick={() => setNumeralSystem('arabic_indic')}
                >
                  ١٢٣
                </button>
              </div>
            </div>

            <div className="studio-pill-strip" aria-label="خلفية المعاينة">
              {WALLPAPER_BACKDROPS.map((wp) => (
                <button
                  key={wp.id}
                  type="button"
                  className={`studio-mini-pill${backdropId === wp.id ? ' active' : ''}`}
                  onClick={() => setBackdropId(wp.id)}
                >
                  {wp.labelAr}
                </button>
              ))}
              <button
                type="button"
                className={`studio-mini-pill${snapToGrid ? ' active' : ''}`}
                onClick={() => setSnapToGrid((prev) => !prev)}
                title="تفعيل شبكة المحاذاة 5%"
              >
                <Grid size={12} />
                محاذاة
              </button>
            </div>
          </div>

          {/* Interactive Live Canvas */}
          <WidgetStudioCanvas
            layout={layout}
            aspectRatio={meta.aspect_ratio}
            backdropId={backdropId}
            selectedLayerId={selectedLayerId}
            onSelectLayer={(id) => {
              setSelectedLayerId(id);
              if (id && inspectorTab === 'bg') setInspectorTab('props');
            }}
            onUpdateLayer={handleUpdateLayer}
            interactive
            snapToGrid={snapToGrid}
            numeralSystem={numeralSystem}
          />

          {/* Touch-Friendly D-Pad & Quick Size Nudge Bar */}
          <div className="studio-nudge-panel">
            {selectedLayer ? (
              <>
                <div className="studio-nudge-head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="badge badge-white">{selectedLayer.name}</span>
                    <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      X:{Math.round(selectedLayer.x * 100)}% Y:{Math.round(selectedLayer.y * 100)}% • W:
                      {Math.round(selectedLayer.w * 100)}% H:{Math.round(selectedLayer.h * 100)}%
                    </span>
                  </div>
                  <div className="studio-pill-strip">
                    <button
                      type="button"
                      className={`studio-mini-pill${nudgeStep === 0.01 ? ' active' : ''}`}
                      onClick={() => setNudgeStep(0.01)}
                    >
                      دقيق 1%
                    </button>
                    <button
                      type="button"
                      className={`studio-mini-pill${nudgeStep === 0.03 ? ' active' : ''}`}
                      onClick={() => setNudgeStep(0.03)}
                    >
                      سريع 3%
                    </button>
                  </div>
                </div>

                <div className="studio-nudge-controls">
                  {/* Directional touch buttons (LTR so left arrow moves left, right arrow moves right) */}
                  <div className="studio-dpad" dir="ltr">
                    <button
                      type="button"
                      className="btn btn-secondary studio-nudge-btn"
                      onClick={() => handleNudgeSelected(-nudgeStep, 0)}
                      aria-label="تحريك لليسار"
                    >
                      <ArrowLeft size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary studio-nudge-btn"
                      onClick={() => handleNudgeSelected(0, -nudgeStep)}
                      aria-label="تحريك للأعلى"
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary studio-nudge-btn"
                      onClick={() => handleCenterSelected('both')}
                      title="توسيط الطبقة"
                      aria-label="توسيط"
                    >
                      <Crosshair size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary studio-nudge-btn"
                      onClick={() => handleNudgeSelected(0, nudgeStep)}
                      aria-label="تحريك للأسفل"
                    >
                      <ArrowDown size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary studio-nudge-btn"
                      onClick={() => handleNudgeSelected(nudgeStep, 0)}
                      aria-label="تحريك لليمين"
                    >
                      <ArrowRight size={16} />
                    </button>
                  </div>

                  {/* Quick resize touch buttons */}
                  <div className="studio-size-nudges">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm studio-nudge-pill"
                      onClick={() => handleNudgeSelected(0, 0, -nudgeStep, 0)}
                    >
                      عرض −
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm studio-nudge-pill"
                      onClick={() => handleNudgeSelected(0, 0, nudgeStep, 0)}
                    >
                      عرض +
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm studio-nudge-pill"
                      onClick={() => handleNudgeSelected(0, 0, 0, -nudgeStep)}
                    >
                      ارتفاع −
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm studio-nudge-pill"
                      onClick={() => handleNudgeSelected(0, 0, 0, nudgeStep)}
                    >
                      ارتفاع +
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center', padding: '6px 0' }}>
                اضغط على أي طبقة على اللوحة لسحبها وتحريكها، أو اختر طبقة من تبويب «الطبقات».
              </div>
            )}
          </div>
        </section>

        {/* RIGHT / BOTTOM PANE: 4-Tab Inspector */}
        <section className="glass-panel studio-inspector-pane">
          <div className="studio-inspector-tabs">
            <button
              type="button"
              className={`studio-tab-btn${inspectorTab === 'layers' ? ' active' : ''}`}
              onClick={() => setInspectorTab('layers')}
            >
              <Layers size={15} />
              <span>الطبقات ({layout.layers.length})</span>
            </button>
            <button
              type="button"
              className={`studio-tab-btn${inspectorTab === 'props' ? ' active' : ''}`}
              onClick={() => setInspectorTab('props')}
            >
              <Sliders size={15} />
              <span>الخصائص</span>
            </button>
            <button
              type="button"
              className={`studio-tab-btn${inspectorTab === 'bg' ? ' active' : ''}`}
              onClick={() => setInspectorTab('bg')}
            >
              <Palette size={15} />
              <span>الخلفية</span>
            </button>
            <button
              type="button"
              className={`studio-tab-btn${inspectorTab === 'meta' ? ' active' : ''}`}
              onClick={() => setInspectorTab('meta')}
            >
              <Settings2 size={15} />
              <span>الإعدادات</span>
            </button>
          </div>

          <div className="studio-inspector-body">
            {/* ============================================================ */}
            {/* TAB 1: LAYERS STACK & ADD PALETTE                            */}
            {/* ============================================================ */}
            {inspectorTab === 'layers' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div className="field-label" style={{ marginBottom: 8 }}>
                    إضافة طبقة جديدة
                  </div>
                  <div className="studio-add-layer-grid">
                    {Object.entries(LAYER_TYPES_META).map(([typeKey, info]) => {
                      const Icon = LAYER_TYPE_ICONS[typeKey] || Square;
                      return (
                        <button
                          key={typeKey}
                          type="button"
                          className="studio-add-layer-btn"
                          onClick={() => handleAddLayer(typeKey)}
                        >
                          <Icon size={16} />
                          <span>{info.shortAr}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="field-label" style={{ marginBottom: 8 }}>
                    ترتيب الطبقات (الأعلى يظهر في المقدمة)
                  </div>

                  {layout.layers.length === 0 ? (
                    <div className="empty-state" style={{ padding: 24 }}>
                      <Layers size={24} />
                      <span>لا توجد طبقات — أضف أول طبقة من الأعلى</span>
                    </div>
                  ) : (
                    <div className="studio-layer-list">
                      {[...layout.layers].reverse().map((layer, revIdx) => {
                        const actualIdx = layout.layers.length - 1 - revIdx;
                        const Icon = LAYER_TYPE_ICONS[layer.type] || Square;
                        const isSelected = layer.id === selectedLayerId;
                        return (
                          <div
                            key={layer.id}
                            className={`studio-layer-row${isSelected ? ' selected' : ''}${layer.visible === false ? ' hidden-layer' : ''}`}
                            onClick={() => {
                              setSelectedLayerId(layer.id);
                            }}
                          >
                            <div className="studio-layer-row-main">
                              <span className="studio-layer-icon">
                                <Icon size={15} />
                              </span>
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div className="studio-layer-name">{layer.name || LAYER_TYPES_META[layer.type]?.labelAr}</div>
                                <div className="studio-layer-sub">
                                  {LAYER_TYPES_META[layer.type]?.labelAr}
                                  {layer.type === 'text' && layer.text ? ` • ${layer.text.slice(0, 24)}` : ''}
                                </div>
                              </div>
                            </div>

                            <div className="studio-layer-row-actions" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon studio-layer-action-btn"
                                title="تعديل الخصائص"
                                onClick={() => {
                                  setSelectedLayerId(layer.id);
                                  setInspectorTab('props');
                                }}
                              >
                                <Sliders size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon studio-layer-action-btn"
                                title="تقديم للأمام"
                                disabled={actualIdx === layout.layers.length - 1}
                                onClick={() => handleMoveLayerZ(layer.id, 'up')}
                              >
                                <ArrowUp size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon studio-layer-action-btn"
                                title="إرجاع للخلف"
                                disabled={actualIdx === 0}
                                onClick={() => handleMoveLayerZ(layer.id, 'down')}
                              >
                                <ArrowDown size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon studio-layer-action-btn"
                                title={layer.visible === false ? 'إظهار' : 'إخفاء'}
                                onClick={() => handleUpdateLayer(layer.id, { visible: layer.visible === false })}
                              >
                                {layer.visible === false ? <EyeOff size={14} /> : <Eye size={14} />}
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon studio-layer-action-btn"
                                title="تكرار الطبقة"
                                onClick={() => handleDuplicateLayer(layer)}
                              >
                                <Copy size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-icon studio-layer-action-btn"
                                title="حذف الطبقة"
                                onClick={() => handleDeleteLayer(layer.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 2: SELECTED LAYER PROPERTIES                             */}
            {/* ============================================================ */}
            {inspectorTab === 'props' && (
              <div>
                {!selectedLayer ? (
                  <div className="empty-state" style={{ padding: 28 }}>
                    <Sliders size={26} />
                    <span>اختر طبقة من اللوحة أو من تبويب «الطبقات» لتعديل خصائصها</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setInspectorTab('layers')}
                    >
                      الانتقال للطبقات
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {/* Common layer header */}
                    <div className="form-grid cols-2">
                      <div className="field">
                        <label className="field-label">اسم الطبقة</label>
                        <input
                          type="text"
                          className="input"
                          value={selectedLayer.name || ''}
                          onChange={(e) => handleUpdateLayer(selectedLayer.id, { name: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label className="field-label">محاذاة سريعة</label>
                        <div className="btn-row" style={{ gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ flex: 1 }}
                            onClick={() => handleCenterSelected('x')}
                          >
                            توسيط أفقي
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ flex: 1 }}
                            onClick={() => handleCenterSelected('y')}
                          >
                            توسيط عمودي
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* TEXT LAYER CONTROLS */}
                    {selectedLayer.type === 'text' && (
                      <>
                        <div className="field">
                          <label className="field-label">النص / المتغيرات الحية (Tokens)</label>
                          <input
                            type="text"
                            className="input"
                            value={selectedLayer.text || ''}
                            onChange={(e) => handleUpdateLayer(selectedLayer.id, { text: e.target.value })}
                            placeholder="مثال: {{time_24}} أو {{date_ar}}"
                          />
                        </div>

                        {/* 1-Tap Token Picker */}
                        <div className="studio-subbox">
                          <div className="field-label" style={{ marginBottom: 6 }}>
                            إدراج توكن حي بضغطة واحدة
                          </div>
                          <div className="studio-pill-strip" style={{ marginBottom: 8 }}>
                            {STUDIO_TOKEN_GROUPS.map((g) => (
                              <button
                                key={g.id}
                                type="button"
                                className={`studio-mini-pill${tokenGroupId === g.id ? ' active' : ''}`}
                                onClick={() => setTokenGroupId(g.id)}
                              >
                                {g.labelAr}
                              </button>
                            ))}
                          </div>
                          <div className="studio-token-chips">
                            {activeTokenGroup.tokens.map((item) => (
                              <button
                                key={item.token}
                                type="button"
                                className="studio-token-chip"
                                onClick={() => handleInsertToken(item.token)}
                                title={item.token}
                              >
                                <span>+ {item.labelAr}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Categorized Visual Vitrify Font Picker (34 Real Google Fonts + Default) + Cloud .ttf/.otf Upload */}
                        <div className="studio-subbox studio-font-picker">
                          <div className="studio-font-picker-head">
                            <div>
                              <div className="field-label" style={{ marginBottom: 2 }}>
                                خطوط Vitrify المدمجة (34 خطاً حيّاً)
                              </div>
                              <div className="studio-font-active-chip">
                                <span
                                  style={{
                                    fontFamily: resolveVitrifyFont(selectedLayer.fontId).cssFamily,
                                    fontWeight: 700,
                                    color: '#fff',
                                    fontSize: '0.86rem',
                                  }}
                                >
                                  {resolveVitrifyFont(selectedLayer.fontId).labelAr}
                                </span>
                                <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                                  {resolveVitrifyFont(selectedLayer.fontId).id}
                                </span>
                              </div>
                            </div>
                            {selectedLayer.fontUrl && (
                              <span className="badge badge-sky">الخط السحابي مفعّل</span>
                            )}
                          </div>

                          {/* Category Pills + Quick Search */}
                          <div className="studio-font-picker-controls">
                            <div className="studio-pill-strip" role="tablist" aria-label="تصنيف الخطوط">
                              {[
                                { id: 'all', label: `الكل (${VITRIFY_FONT_CATALOG.length})` },
                                { id: 'ar', label: 'عربي (17)' },
                                { id: 'en', label: 'أرقام وإنجليزي (17)' },
                              ].map((tab) => (
                                <button
                                  key={tab.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={fontCategoryFilter === tab.id}
                                  className={`studio-mini-pill${fontCategoryFilter === tab.id ? ' active' : ''}`}
                                  onClick={() => setFontCategoryFilter(tab.id)}
                                >
                                  {tab.label}
                                </button>
                              ))}
                            </div>

                            <div className="search-wrap studio-font-search">
                              <Search size={13} className="search-icon" />
                              <input
                                type="search"
                                className="input"
                                style={{ paddingTop: 6, paddingBottom: 6, fontSize: '0.78rem' }}
                                placeholder="ابحث عن خط (Cairo, Orbitron...)"
                                value={fontSearchQuery}
                                onChange={(e) => setFontSearchQuery(e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Scrollable Real-Typeface Font Grid */}
                          <div className="studio-font-grid" role="listbox" aria-label="قائمة خطوط Vitrify">
                            {filteredFonts.map((font) => {
                              const currentCanonicalId = normalizeFontId(selectedLayer.fontId);
                              const isSelected = currentCanonicalId === font.id && !selectedLayer.fontUrl;
                              return (
                                <button
                                  key={font.id}
                                  type="button"
                                  role="option"
                                  aria-selected={isSelected}
                                  className={`studio-font-option${isSelected ? ' active' : ''}`}
                                  onClick={() =>
                                    handleUpdateLayer(selectedLayer.id, {
                                      fontId: font.id,
                                      fontUrl: '',
                                    })
                                  }
                                >
                                  <div className="studio-font-option-meta">
                                    <span className="studio-font-option-title">{font.labelAr}</span>
                                    <span className="mono studio-font-option-id">{font.id}</span>
                                  </div>
                                  <div
                                    className="studio-font-specimen"
                                    dir={font.group === 'en' ? 'ltr' : 'rtl'}
                                    style={{
                                      fontFamily: font.cssFamily,
                                      fontWeight: font.singleWeight ? 400 : 700,
                                    }}
                                  >
                                    {font.sampleText}
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {/* Custom Cloud .ttf / .otf Upload */}
                          <div className="studio-cloud-font-bar">
                            <input
                              ref={fontFileInputRef}
                              type="file"
                              accept=".ttf,.otf,font/ttf,font/otf"
                              style={{ display: 'none' }}
                              onChange={handleUploadLayerFont}
                            />
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ flex: 1 }}
                              disabled={uploadingFont}
                              onClick={() => fontFileInputRef.current?.click()}
                            >
                              {uploadingFont ? (
                                <Loader2 size={14} className="spinner" />
                              ) : (
                                <FileUp size={14} />
                              )}
                              {uploadingFont ? 'جاري رفع الخط...' : 'رفع خط مخصص (.ttf / .otf)'}
                            </button>
                            {selectedLayer.fontUrl && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm btn-icon"
                                title="إزالة الخط السحابي والعودة للخط المدمج"
                                onClick={() => handleUpdateLayer(selectedLayer.id, { fontUrl: '' })}
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>

                          {selectedLayer.fontUrl && (
                            <div className="field" style={{ marginTop: 8 }}>
                              <label className="field-label">رابط الخط السحابي (fontUrl — يتجاوز الخط المدمج)</label>
                              <input
                                type="url"
                                dir="ltr"
                                className="input mono"
                                value={selectedLayer.fontUrl}
                                onChange={(e) => handleUpdateLayer(selectedLayer.id, { fontUrl: e.target.value })}
                              />
                            </div>
                          )}
                        </div>

                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">
                              حجم الخط ({Math.round(selectedLayer.fontSize || 20)}px)
                            </label>
                            <input
                              type="range"
                              min="8"
                              max="88"
                              step="1"
                              value={selectedLayer.fontSize || 20}
                              onChange={(e) =>
                                handleUpdateLayer(selectedLayer.id, { fontSize: Number(e.target.value) })
                              }
                            />
                          </div>

                          <div className="field">
                            <label className="field-label">السماكة (Weight)</label>
                            <select
                              className="select"
                              value={selectedLayer.fontWeight || 700}
                              onChange={(e) =>
                                handleUpdateLayer(selectedLayer.id, { fontWeight: Number(e.target.value) })
                              }
                            >
                              <option value={400}>عادي (400)</option>
                              <option value={500}>متوسط (500)</option>
                              <option value={600}>شبه عريض (600)</option>
                              <option value={700}>عريض (700)</option>
                              <option value={800}>عريض جداً (800)</option>
                            </select>
                          </div>
                        </div>

                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">محاذاة النص</label>
                            <div className="segment-group" style={{ width: '100%' }}>
                              {[
                                { id: 'right', label: 'يمين' },
                                { id: 'center', label: 'وسط' },
                                { id: 'left', label: 'يسار' },
                              ].map((a) => (
                                <button
                                  key={a.id}
                                  type="button"
                                  className={`segment-btn${selectedLayer.align === a.id ? ' active' : ''}`}
                                  style={{ flex: 1 }}
                                  onClick={() => handleUpdateLayer(selectedLayer.id, { align: a.id })}
                                >
                                  {a.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="field">
                            <label className="field-label">لون النص</label>
                            <div className="studio-color-row">
                              <input
                                type="color"
                                className="studio-color-input"
                                value={selectedLayer.color?.startsWith('#') ? selectedLayer.color : '#FFFFFF'}
                                onChange={(e) => handleUpdateLayer(selectedLayer.id, { color: e.target.value })}
                              />
                              <div className="studio-swatch-list">
                                {QUICK_COLOR_SWATCHES.slice(0, 7).map((hex) => (
                                  <button
                                    key={hex}
                                    type="button"
                                    className={`studio-swatch${selectedLayer.color === hex ? ' active' : ''}`}
                                    style={{ background: hex }}
                                    onClick={() => handleUpdateLayer(selectedLayer.id, { color: hex })}
                                    aria-label={hex}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">
                              تباعد الحروف ({selectedLayer.letterSpacing || 0})
                            </label>
                            <input
                              type="range"
                              min="-2"
                              max="10"
                              step="0.5"
                              value={selectedLayer.letterSpacing || 0}
                              onChange={(e) =>
                                handleUpdateLayer(selectedLayer.id, {
                                  letterSpacing: Number(e.target.value),
                                })
                              }
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">ظل النص وعدد السطور</label>
                            <div className="btn-row" style={{ gap: 8 }}>
                              <button
                                type="button"
                                className={`btn btn-sm ${selectedLayer.shadow ? 'btn-emerald' : 'btn-secondary'}`}
                                onClick={() =>
                                  handleUpdateLayer(selectedLayer.id, { shadow: !selectedLayer.shadow })
                                }
                              >
                                {selectedLayer.shadow ? 'ظل مفعّل' : 'بدون ظل'}
                              </button>
                              <select
                                className="select"
                                style={{ width: 95 }}
                                value={selectedLayer.maxLines || 1}
                                onChange={(e) =>
                                  handleUpdateLayer(selectedLayer.id, { maxLines: Number(e.target.value) })
                                }
                              >
                                <option value={1}>سطر 1</option>
                                <option value={2}>سطران</option>
                                <option value={3}>3 سطور</option>
                                <option value={4}>4 سطور</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    {/* ANALOG CLOCK CONTROLS */}
                    {selectedLayer.type === 'analog_clock' && (
                      <>
                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">نمط الميناء</label>
                            <select
                              className="select"
                              value={selectedLayer.dialStyle || 'ticks_12'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { dialStyle: e.target.value })}
                            >
                              {ANALOG_DIAL_STYLES.map((d) => (
                                <option key={d.value} value={d.value}>
                                  {d.labelAr}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="field">
                            <label className="field-label">نمط العقارب</label>
                            <select
                              className="select"
                              value={selectedLayer.handStyle || 'modern_pill'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { handStyle: e.target.value })}
                            >
                              {ANALOG_HAND_STYLES.map((h) => (
                                <option key={h.value} value={h.value}>
                                  {h.labelAr}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="form-grid cols-3">
                          <div className="field">
                            <label className="field-label">عقرب الساعات</label>
                            <input
                              type="color"
                              className="studio-color-input"
                              value={selectedLayer.hourHandColor?.startsWith('#') ? selectedLayer.hourHandColor : '#FFFFFF'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { hourHandColor: e.target.value })}
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">عقرب الدقائق</label>
                            <input
                              type="color"
                              className="studio-color-input"
                              value={selectedLayer.minuteHandColor?.startsWith('#') ? selectedLayer.minuteHandColor : '#E5E7EB'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { minuteHandColor: e.target.value })}
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">عقرب الثواني</label>
                            <input
                              type="color"
                              className="studio-color-input"
                              value={selectedLayer.secondHandColor?.startsWith('#') ? selectedLayer.secondHandColor : '#34D399'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { secondHandColor: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="btn-row">
                          <button
                            type="button"
                            className={`btn btn-sm ${selectedLayer.showSeconds !== false ? 'btn-emerald' : 'btn-secondary'}`}
                            onClick={() =>
                              handleUpdateLayer(selectedLayer.id, { showSeconds: selectedLayer.showSeconds === false })
                            }
                          >
                            {selectedLayer.showSeconds !== false ? 'إظهار عقرب الثواني' : 'عقرب الثواني مخفي'}
                          </button>
                        </div>
                      </>
                    )}

                    {/* PROGRESS RING / BAR CONTROLS */}
                    {(selectedLayer.type === 'progress_ring' || selectedLayer.type === 'progress_bar') && (
                      <>
                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">البيانات المرتبطة (Binding)</label>
                            <select
                              className="select"
                              value={selectedLayer.binding || 'battery'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { binding: e.target.value })}
                            >
                              {PROGRESS_BINDINGS.map((b) => (
                                <option key={b.value} value={b.value}>
                                  {b.labelAr}
                                </option>
                              ))}
                            </select>
                          </div>

                          {selectedLayer.type === 'progress_ring' ? (
                            <div className="field">
                              <label className="field-label">سماكة الحلقة ({selectedLayer.strokeWidth || 8})</label>
                              <input
                                type="range"
                                min="3"
                                max="18"
                                step="1"
                                value={selectedLayer.strokeWidth || 8}
                                onChange={(e) =>
                                  handleUpdateLayer(selectedLayer.id, { strokeWidth: Number(e.target.value) })
                                }
                              />
                            </div>
                          ) : (
                            <div className="field">
                              <label className="field-label">اتجاه الامتلاء</label>
                              <select
                                className="select"
                                value={selectedLayer.direction || 'rtl'}
                                onChange={(e) => handleUpdateLayer(selectedLayer.id, { direction: e.target.value })}
                              >
                                <option value="rtl">من اليمين لليسار (RTL)</option>
                                <option value="ltr">من اليسار لليمين (LTR)</option>
                              </select>
                            </div>
                          )}
                        </div>

                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">لون التقدم (Fill)</label>
                            <div className="studio-color-row">
                              <input
                                type="color"
                                className="studio-color-input"
                                value={selectedLayer.fillColor?.startsWith('#') ? selectedLayer.fillColor : '#34D399'}
                                onChange={(e) => handleUpdateLayer(selectedLayer.id, { fillColor: e.target.value })}
                              />
                              <div className="studio-swatch-list">
                                {['#34D399', '#38BDF8', '#FBBF24', '#FB7185', '#A78BFA', '#FFFFFF'].map((hex) => (
                                  <button
                                    key={hex}
                                    type="button"
                                    className={`studio-swatch${selectedLayer.fillColor === hex ? ' active' : ''}`}
                                    style={{ background: hex }}
                                    onClick={() => handleUpdateLayer(selectedLayer.id, { fillColor: hex })}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="field">
                            <label className="field-label">عرض النسبة %</label>
                            <button
                              type="button"
                              className={`btn btn-sm ${selectedLayer.showLabel ? 'btn-emerald' : 'btn-secondary'}`}
                              onClick={() =>
                                handleUpdateLayer(selectedLayer.id, { showLabel: !selectedLayer.showLabel })
                              }
                            >
                              {selectedLayer.showLabel ? 'إظهار النسبة %' : 'إخفاء النسبة'}
                            </button>
                          </div>
                        </div>
                      </>
                    )}

                    {/* IMAGE / DECORATION PNG CONTROLS */}
                    {selectedLayer.type === 'image' && (
                      <>
                        <div className="studio-subbox">
                          <div className="field-label" style={{ marginBottom: 8 }}>
                            رفع صورة PNG شفافة أو WebP إلى widget-assets
                          </div>
                          <input
                            ref={imageFileInputRef}
                            type="file"
                            accept="image/png,image/webp,image/jpeg"
                            style={{ display: 'none' }}
                            onChange={handleUploadLayerImage}
                          />
                          <div className="btn-row" style={{ alignItems: 'center' }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={uploadingImage}
                              onClick={() => imageFileInputRef.current?.click()}
                            >
                              {uploadingImage ? (
                                <Loader2 size={15} className="spinner" />
                              ) : (
                                <Upload size={15} />
                              )}
                              {uploadingImage ? 'جاري رفع الصورة...' : 'رفع PNG / WebP'}
                            </button>
                            {selectedLayer.imageUrl && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleUpdateLayer(selectedLayer.id, { imageUrl: '' })}
                              >
                                إزالة
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="field">
                          <label className="field-label">رابط الصورة المباشر (HTTPS)</label>
                          <input
                            type="url"
                            dir="ltr"
                            className="input mono"
                            placeholder="https://..."
                            value={selectedLayer.imageUrl || ''}
                            onChange={(e) => handleUpdateLayer(selectedLayer.id, { imageUrl: e.target.value })}
                          />
                        </div>

                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">شكل القناع (Mask Shape)</label>
                            <select
                              className="select"
                              value={selectedLayer.maskShape || 'rounded'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { maskShape: e.target.value })}
                            >
                              {IMAGE_MASK_SHAPES.map((m) => (
                                <option key={m.value} value={m.value}>
                                  {m.labelAr}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="field">
                            <label className="field-label">الاحتواء (Fit)</label>
                            <select
                              className="select"
                              value={selectedLayer.fit || 'contain'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { fit: e.target.value })}
                            >
                              <option value="contain">احتواء كامل (Contain)</option>
                              <option value="cover">ملء وقص (Cover)</option>
                              <option value="fill">تمديد (Fill)</option>
                            </select>
                          </div>
                        </div>

                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">
                              تلوين اختياري (Tint)
                            </label>
                            <div className="btn-row" style={{ alignItems: 'center' }}>
                              <input
                                type="color"
                                className="studio-color-input"
                                value={selectedLayer.tintColor || '#FFFFFF'}
                                onChange={(e) => handleUpdateLayer(selectedLayer.id, { tintColor: e.target.value })}
                              />
                              {selectedLayer.tintColor ? (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleUpdateLayer(selectedLayer.id, { tintColor: '' })}
                                >
                                  إزالة التلوين
                                </button>
                              ) : (
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                  ألوان الصورة الأصلية
                                </span>
                              )}
                            </div>
                          </div>
                          {selectedLayer.maskShape === 'rounded' && (
                            <div className="field">
                              <label className="field-label">
                                تدوير الزوايا ({selectedLayer.cornerRadius ?? 16}px)
                              </label>
                              <input
                                type="range"
                                min="0"
                                max="48"
                                value={selectedLayer.cornerRadius ?? 16}
                                onChange={(e) =>
                                  handleUpdateLayer(selectedLayer.id, {
                                    cornerRadius: Number(e.target.value),
                                  })
                                }
                              />
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* WEATHER ICON CONTROLS */}
                    {selectedLayer.type === 'weather_icon' && (
                      <>
                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">نمط الأيقونة</label>
                            <select
                              className="select"
                              value={selectedLayer.iconStyle || 'glass_color'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { iconStyle: e.target.value })}
                            >
                              {WEATHER_ICON_STYLES.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.labelAr}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="field">
                            <label className="field-label">حالة المعاينة</label>
                            <select
                              className="select"
                              value={selectedLayer.conditionPreview || 'partly_cloudy'}
                              onChange={(e) =>
                                handleUpdateLayer(selectedLayer.id, { conditionPreview: e.target.value })
                              }
                            >
                              {WEATHER_CONDITIONS.map((c) => (
                                <option key={c.value} value={c.value}>
                                  {c.labelAr}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">اللون الأساسي</label>
                            <input
                              type="color"
                              className="studio-color-input"
                              value={selectedLayer.color?.startsWith('#') ? selectedLayer.color : '#FFFFFF'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { color: e.target.value })}
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">لون الشمس/التمييز</label>
                            <input
                              type="color"
                              className="studio-color-input"
                              value={selectedLayer.accentColor?.startsWith('#') ? selectedLayer.accentColor : '#FBBF24'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { accentColor: e.target.value })}
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {/* SHAPE / SUBCARD CONTROLS */}
                    {selectedLayer.type === 'shape' && (
                      <>
                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">نوع الشكل</label>
                            <select
                              className="select"
                              value={selectedLayer.shapeKind || 'subcard'}
                              onChange={(e) => handleUpdateLayer(selectedLayer.id, { shapeKind: e.target.value })}
                            >
                              {SHAPE_KINDS.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.labelAr}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="field">
                            <label className="field-label">تأثير الزجاج (Blur)</label>
                            <button
                              type="button"
                              className={`btn btn-sm ${selectedLayer.blur ? 'btn-emerald' : 'btn-secondary'}`}
                              onClick={() => handleUpdateLayer(selectedLayer.id, { blur: !selectedLayer.blur })}
                            >
                              {selectedLayer.blur ? 'تغبيش زجاجي مفعّل' : 'بدون تغبيش'}
                            </button>
                          </div>
                        </div>

                        <div className="field">
                          <label className="field-label">تعبئة زجاجية سريعة</label>
                          <div className="studio-token-chips">
                            {GLASS_FILL_SWATCHES.map((sw) => (
                              <button
                                key={sw.label}
                                type="button"
                                className="studio-token-chip"
                                onClick={() => handleUpdateLayer(selectedLayer.id, { fillColor: sw.value })}
                              >
                                {sw.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="form-grid cols-2">
                          <div className="field">
                            <label className="field-label">
                              تدوير الزوايا ({selectedLayer.cornerRadius ?? 16}px)
                            </label>
                            <input
                              type="range"
                              min="0"
                              max="48"
                              value={selectedLayer.cornerRadius ?? 16}
                              onChange={(e) =>
                                handleUpdateLayer(selectedLayer.id, { cornerRadius: Number(e.target.value) })
                              }
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">سماكة الحدود ({selectedLayer.borderWidth ?? 1}px)</label>
                            <input
                              type="range"
                              min="0"
                              max="6"
                              step="0.5"
                              value={selectedLayer.borderWidth ?? 1}
                              onChange={(e) =>
                                handleUpdateLayer(selectedLayer.id, { borderWidth: Number(e.target.value) })
                              }
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {/* COMMON TRANSFORM SLIDERS */}
                    <div className="studio-subbox">
                      <div className="field-label" style={{ marginBottom: 8 }}>
                        الموقع والأبعاد والشفافية (دقيق للمس)
                      </div>
                      <div className="form-grid cols-2">
                        <div className="field">
                          <label className="field-label">X ({Math.round(selectedLayer.x * 100)}%)</label>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={selectedLayer.x}
                            onChange={(e) =>
                              handleUpdateLayer(selectedLayer.id, { x: Number(e.target.value) })
                            }
                          />
                        </div>
                        <div className="field">
                          <label className="field-label">Y ({Math.round(selectedLayer.y * 100)}%)</label>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={selectedLayer.y}
                            onChange={(e) =>
                              handleUpdateLayer(selectedLayer.id, { y: Number(e.target.value) })
                            }
                          />
                        </div>
                        <div className="field">
                          <label className="field-label">العرض W ({Math.round(selectedLayer.w * 100)}%)</label>
                          <input
                            type="range"
                            min="0.04"
                            max="1"
                            step="0.01"
                            value={selectedLayer.w}
                            onChange={(e) =>
                              handleUpdateLayer(selectedLayer.id, { w: Number(e.target.value) })
                            }
                          />
                        </div>
                        <div className="field">
                          <label className="field-label">الارتفاع H ({Math.round(selectedLayer.h * 100)}%)</label>
                          <input
                            type="range"
                            min="0.02"
                            max="1"
                            step="0.01"
                            value={selectedLayer.h}
                            onChange={(e) =>
                              handleUpdateLayer(selectedLayer.id, { h: Number(e.target.value) })
                            }
                          />
                        </div>
                        <div className="field">
                          <label className="field-label">
                            الشفافية ({Math.round((selectedLayer.opacity ?? 1) * 100)}%)
                          </label>
                          <input
                            type="range"
                            min="0.05"
                            max="1"
                            step="0.05"
                            value={selectedLayer.opacity ?? 1}
                            onChange={(e) =>
                              handleUpdateLayer(selectedLayer.id, { opacity: Number(e.target.value) })
                            }
                          />
                        </div>
                        <div className="field">
                          <label className="field-label">
                            الدوران ({selectedLayer.rotation || 0}°)
                          </label>
                          <input
                            type="range"
                            min="-45"
                            max="45"
                            step="1"
                            value={selectedLayer.rotation || 0}
                            onChange={(e) =>
                              handleUpdateLayer(selectedLayer.id, { rotation: Number(e.target.value) })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 3: BACKGROUND & LIQUID GLASS STYLE                       */}
            {/* ============================================================ */}
            {inspectorTab === 'bg' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div className="field-label" style={{ marginBottom: 8 }}>
                    نمط الخلفية الزجاجية (10 أنماط Engine v2)
                  </div>
                  <div className="studio-bg-preset-grid">
                    {BG_STYLE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className={`studio-bg-preset-btn${layout.background.style === preset.id ? ' active' : ''}`}
                        onClick={() => handleSelectBgStyle(preset.id)}
                      >
                        <span
                          className="studio-bg-swatch"
                          style={{ background: preset.previewSwatch }}
                        />
                        <span>{preset.labelAr}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-grid cols-2">
                  <div className="field">
                    <label className="field-label">
                      انحناء الزوايا ({layout.background.cornerRadius}px)
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="48"
                      value={layout.background.cornerRadius}
                      onChange={(e) => handleBackgroundPatch({ cornerRadius: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">
                      لمعان الإطار الرباعي ({Math.round((layout.background.borderOpacity ?? 0.34) * 100)}%)
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.02"
                      value={layout.background.borderOpacity ?? 0.34}
                      onChange={(e) => handleBackgroundPatch({ borderOpacity: Number(e.target.value) })}
                    />
                  </div>
                </div>

                {layout.background.style === 'gradient' ? (
                  <div className="form-grid cols-3">
                    <div className="field">
                      <label className="field-label">لون البداية</label>
                      <input
                        type="color"
                        className="studio-color-input"
                        value={layout.background.gradientColors?.[0] || '#2C3344'}
                        onChange={(e) =>
                          handleBackgroundPatch({
                            gradientColors: [e.target.value, layout.background.gradientColors?.[1] || '#151821'],
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">لون النهاية</label>
                      <input
                        type="color"
                        className="studio-color-input"
                        value={layout.background.gradientColors?.[1] || '#151821'}
                        onChange={(e) =>
                          handleBackgroundPatch({
                            gradientColors: [layout.background.gradientColors?.[0] || '#2C3344', e.target.value],
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">الزاوية ({layout.background.gradientAngle}°)</label>
                      <input
                        type="range"
                        min="0"
                        max="360"
                        step="5"
                        value={layout.background.gradientAngle ?? 135}
                        onChange={(e) =>
                          handleBackgroundPatch({ gradientAngle: Number(e.target.value) })
                        }
                      />
                    </div>
                  </div>
                ) : (
                  layout.background.style !== 'transparent' && (
                    <div className="form-grid cols-2">
                      <div className="field">
                        <label className="field-label">لون التلوين الأساسي (Tint)</label>
                        <input
                          type="color"
                          className="studio-color-input"
                          value={layout.background.color?.startsWith('#') ? layout.background.color : '#1E2330'}
                          onChange={(e) => handleBackgroundPatch({ color: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label className="field-label">
                          كثافة التعتيم ({Math.round((layout.background.tintOpacity ?? 0.28) * 100)}%)
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.02"
                          value={layout.background.tintOpacity ?? 0.28}
                          onChange={(e) => handleBackgroundPatch({ tintOpacity: Number(e.target.value) })}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 4: WIDGET METADATA, DEFAULT FONTS & APP GALLERY PREVIEW  */}
            {/* ============================================================ */}
            {inspectorTab === 'meta' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* 1. Core Identity */}
                <div className="form-grid cols-2">
                  <div className="field">
                    <label className="field-label">الاسم بالعربية *</label>
                    <input
                      type="text"
                      className="input"
                      value={meta.title_ar}
                      onChange={(e) => setMeta((prev) => ({ ...prev, title_ar: e.target.value }))}
                      placeholder="مثال: ساعة زجاجية فاخرة"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">الاسم بالإنجليزية</label>
                    <input
                      type="text"
                      dir="ltr"
                      className="input"
                      value={meta.title_en}
                      onChange={(e) => setMeta((prev) => ({ ...prev, title_en: e.target.value }))}
                      placeholder="Liquid Glass Clock"
                    />
                  </div>
                </div>

                <div className="form-grid cols-2">
                  <div className="field">
                    <label className="field-label">المفتاح الفريد (widget_key) *</label>
                    <div className="btn-row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                      <input
                        type="text"
                        dir="ltr"
                        className="input mono"
                        value={meta.widget_key}
                        onChange={(e) =>
                          setMeta((prev) => ({ ...prev, widget_key: slugifyWidgetKey(e.target.value) }))
                        }
                        placeholder="studio_liquid_clock"
                      />
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="توليد تلقائي من الاسم الإنجليزي"
                        onClick={() =>
                          setMeta((prev) => ({
                            ...prev,
                            widget_key:
                              slugifyWidgetKey(`studio_${prev.title_en || 'widget'}`) ||
                              `studio_widget_${Date.now().toString(36).slice(-4)}`,
                          }))
                        }
                      >
                        توليد
                      </button>
                    </div>
                  </div>

                  <div className="field">
                    <label className="field-label">الأبعاد (Grid Aspect)</label>
                    <select
                      className="select"
                      value={meta.aspect_ratio}
                      onChange={(e) => handleAspectChange(e.target.value)}
                    >
                      {DYNAMIC_ASPECT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 2. Default Widget Fonts Quick Selector */}
                <div className="studio-subbox">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      flexWrap: 'wrap',
                      marginBottom: 10,
                    }}
                  >
                    <div className="field-label" style={{ marginBottom: 0 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Type size={14} />
                        الخط الافتراضي للودجيت (تطبيق بضغطة واحدة)
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleApplyDefaultWidgetFont('all')}
                    >
                      تطبيق على الكل
                    </button>
                  </div>

                  <div className="form-grid cols-2">
                    {/* Arabic Text Default Font */}
                    <div className="studio-default-font-card">
                      <label className="field-label" style={{ marginBottom: 4 }}>
                        خط النصوص العربية
                      </label>
                      <select
                        className="select"
                        value={defaultArabicFontId}
                        onChange={(e) => setDefaultArabicFontId(e.target.value)}
                      >
                        {ARABIC_FONT_OPTIONS.map((font) => (
                          <option key={font.id} value={font.id}>
                            {font.labelAr} ({font.labelEn})
                          </option>
                        ))}
                      </select>
                      <div
                        className="studio-default-font-preview"
                        style={{
                          fontFamily: resolveVitrifyFont(defaultArabicFontId).cssFamily,
                          fontWeight: resolveVitrifyFont(defaultArabicFontId).singleWeight ? 400 : 700,
                        }}
                      >
                        الخميس ١٢:٣٠ — فيتريفاي
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ width: '100%' }}
                        onClick={() => handleApplyDefaultWidgetFont('ar')}
                      >
                        تطبيق على النصوص العربية
                      </button>
                    </div>

                    {/* Clock / Digit Display Default Font */}
                    <div className="studio-default-font-card">
                      <label className="field-label" style={{ marginBottom: 4 }}>
                        خط الساعات والأرقام
                      </label>
                      <select
                        className="select"
                        value={defaultDigitFontId}
                        onChange={(e) => setDefaultDigitFontId(e.target.value)}
                      >
                        {VITRIFY_FONT_CATALOG.map((font) => (
                          <option key={font.id} value={font.id}>
                            {font.group === 'ar' ? 'عربي: ' : font.group === 'en' ? 'EN: ' : ''}
                            {font.labelAr}
                          </option>
                        ))}
                      </select>
                      <div
                        className="studio-default-font-preview"
                        dir={resolveVitrifyFont(defaultDigitFontId).group === 'en' ? 'ltr' : 'rtl'}
                        style={{
                          fontFamily: resolveVitrifyFont(defaultDigitFontId).cssFamily,
                          fontWeight: resolveVitrifyFont(defaultDigitFontId).singleWeight ? 400 : 700,
                        }}
                      >
                        {numeralSystem === 'arabic_indic' ? '١٢:٣٠ • ٢٤° • ٨٤%' : '12:30 • 24° • 84%'}
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ width: '100%' }}
                        onClick={() => handleApplyDefaultWidgetFont('digit')}
                      >
                        تطبيق على الساعات والأرقام
                      </button>
                    </div>
                  </div>
                </div>

                {/* 3. App Gallery Appearance & Live Gallery Card Preview */}
                <div className="studio-subbox">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      flexWrap: 'wrap',
                      marginBottom: 12,
                    }}
                  >
                    <div className="field-label" style={{ marginBottom: 0 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <LayoutGrid size={14} />
                        الظهور في معرض التطبيق (App Gallery)
                      </span>
                    </div>
                    <span className="badge badge-neutral">تحديث فوري للمعاينة</span>
                  </div>

                  {/* Live Miniature Gallery Card Preview */}
                  <div className="studio-gallery-preview-wrap">
                    <div className="field-label" style={{ marginBottom: 6 }}>
                      <span>معاينة بطاقة المعرض (كما ستظهر للمستخدم)</span>
                      <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        #{meta.sort_order ?? 100}
                      </span>
                    </div>

                    <div
                      className={`studio-gallery-preview-card${meta.is_visible ? '' : ' is-hidden'}`}
                    >
                      <div className="studio-gallery-preview-stage">
                        <WidgetStudioCanvas
                          layout={layout}
                          aspectRatio={meta.aspect_ratio}
                          backdropId={backdropId}
                          interactive={false}
                          compact
                          numeralSystem={numeralSystem}
                        />
                        <div className="studio-gallery-overlay-top">
                          <div className="badge-row">
                            <span className="badge badge-neutral mono">{meta.aspect_ratio}</span>
                            {meta.is_pro ? (
                              <span className="badge badge-amber">
                                <Crown size={11} /> PRO
                              </span>
                            ) : (
                              <span className="badge badge-emerald">مجاني</span>
                            )}
                            {meta.is_new && <span className="badge badge-sky">جديد</span>}
                          </div>
                        </div>
                        {!meta.is_visible && (
                          <div className="studio-gallery-hidden-veil">
                            <EyeOff size={15} />
                            <span>مخفي عن المعرض</span>
                          </div>
                        )}
                      </div>

                      <div className="studio-gallery-preview-foot">
                        <div style={{ minWidth: 0 }}>
                          <div className="studio-gallery-preview-title">
                            {meta.title_ar || 'ويدجيت بدون اسم'}
                          </div>
                          {meta.title_en && (
                            <div className="studio-gallery-preview-en" dir="ltr">
                              {meta.title_en}
                            </div>
                          )}
                        </div>
                        <span className="badge badge-white">{getCategoryLabelAr(meta.category)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Category & Sort Order */}
                  <div className="form-grid cols-2" style={{ marginTop: 12 }}>
                    <div className="field">
                      <label className="field-label">القسم في المعرض (Category)</label>
                      <select
                        className="select"
                        value={meta.category}
                        onChange={(e) => setMeta((prev) => ({ ...prev, category: e.target.value }))}
                      >
                        {DYNAMIC_WIDGET_CATEGORIES.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.labelAr} ({cat.labelEn})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label className="field-label">ترتيب الظهور في المعرض (sort_order)</label>
                      <input
                        type="number"
                        className="input mono"
                        value={meta.sort_order}
                        onChange={(e) =>
                          setMeta((prev) => ({ ...prev, sort_order: Number(e.target.value) || 0 }))
                        }
                      />
                    </div>
                  </div>

                  {/* Access & Visibility Quick Toggles */}
                  <div className="studio-quick-toggles" style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${meta.is_visible ? 'btn-emerald' : 'btn-secondary'}`}
                      onClick={() => setMeta((prev) => ({ ...prev, is_visible: !prev.is_visible }))}
                    >
                      {meta.is_visible ? <Eye size={14} /> : <EyeOff size={14} />}
                      {meta.is_visible ? 'نشط في المعرض' : 'مخفي'}
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${meta.is_pro ? 'btn-amber' : 'btn-secondary'}`}
                      onClick={() => setMeta((prev) => ({ ...prev, is_pro: !prev.is_pro }))}
                    >
                      <Crown size={14} />
                      {meta.is_pro ? 'حصري Pro' : 'مجاني'}
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${meta.is_new ? 'btn-sky' : 'btn-secondary'}`}
                      onClick={() => setMeta((prev) => ({ ...prev, is_new: !prev.is_new }))}
                    >
                      <Sparkles size={14} />
                      {meta.is_new ? 'شارة جديد' : 'بدون جديد'}
                    </button>
                  </div>

                  {/* Rollout Audience & Minimum App Version */}
                  <div className="form-grid cols-2" style={{ marginTop: 12 }}>
                    <div className="field">
                      <label className="field-label">جمهور الإطلاق (target_audience)</label>
                      <select
                        className="select"
                        value={meta.target_audience}
                        onChange={(e) =>
                          setMeta((prev) => ({ ...prev, target_audience: e.target.value }))
                        }
                      >
                        {AUDIENCE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label className="field-label">الحد الأدنى لنسخة التطبيق (min_version_code)</label>
                      <input
                        type="number"
                        min="0"
                        className="input mono"
                        value={meta.min_version_code}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            min_version_code: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                          }))
                        }
                      />
                    </div>
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 8, marginBottom: 0 }}>
                    النسخة الحية الحالية هي <strong>v3.1.1 (vCode 10)</strong>. إبقاء{' '}
                    <span className="mono">min_version_code = 11</span> و{' '}
                    <span className="mono">target_audience = dev</span> يضمن ظهور الويدجيت على جهازك فقط حتى
                    إصدار v3.2.0.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Import / Export JSON Modal */}
      {jsonModalOpen && renderJsonModal()}
    </div>
  );
}
