import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Palette,
  Hash,
  Type,
  Languages,
  Sparkles,
  Crown,
  Eye,
  EyeOff,
  Search,
  Plus,
  X,
  Check,
  Loader2,
  RefreshCw,
  Unlock,
  Wand2,
  CircleDot,
  DownloadCloud,
} from 'lucide-react';
import { supabase, triggerSilentSync } from '../lib/supabase';
import { findMissingStyleControlItems } from '../lib/v333StyleDefaults';

const STYLE_TABS = [
  {
    id: 'theme',
    label: 'الثيمات',
    subtitle: 'ثيمات البطاقات الزجاجية (WidgetGlassCardStyle)',
    icon: Palette,
    categories: ['theme'],
  },
  {
    id: 'digits',
    label: 'أرقام الساعات',
    subtitle: 'خطوط أرقام الساعات العربية والإنجليزية',
    icon: Hash,
    categories: ['digit_font_ar', 'digit_font_en'],
  },
  {
    id: 'arabic_font',
    label: 'الخطوط العربية',
    subtitle: 'خطوط الخط العربي والعرض',
    icon: Type,
    categories: ['arabic_font'],
  },
  {
    id: 'english_font',
    label: 'الخطوط الإنجليزية',
    subtitle: 'خطوط العرض الإنجليزية (HELLO)',
    icon: Languages,
    categories: ['english_font'],
  },
  {
    id: 'glass_clock_style',
    label: 'الساعات الزجاجية',
    subtitle: 'أنماط ساعات Liquid Glass',
    icon: Sparkles,
    categories: ['glass_clock_style'],
  },
  {
    id: 'wallpaper_effect',
    label: 'مؤثرات الخلفيات',
    subtitle: 'مؤثرات الزجاج المضلّع والتمويه والحبيبات على الخلفيات',
    icon: Wand2,
    categories: ['wallpaper_effect'],
  },
  {
    id: 'dot_shape',
    label: 'أشكال النقاط',
    subtitle: 'أشكال نقاط ويدجيت التقدّم (CIRCLE / SQUARE / DIAMOND / RING / CROSS / PLUS)',
    icon: CircleDot,
    categories: ['dot_shape'],
  },
];

const CATEGORY_OPTIONS = [
  { value: 'theme', label: 'الثيمات (theme)' },
  { value: 'digit_font_ar', label: 'أرقام الساعات — عربي (digit_font_ar)' },
  { value: 'digit_font_en', label: 'أرقام الساعات — إنجليزي (digit_font_en)' },
  { value: 'arabic_font', label: 'الخطوط العربية (arabic_font)' },
  { value: 'english_font', label: 'الخطوط الإنجليزية (english_font)' },
  { value: 'glass_clock_style', label: 'الساعات الزجاجية (glass_clock_style)' },
  { value: 'wallpaper_effect', label: 'مؤثرات الخلفيات (wallpaper_effect)' },
  { value: 'dot_shape', label: 'أشكال نقاط التقدّم (dot_shape)' },
];

const DIGIT_SUB_FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'digit_font_ar', label: 'عربي (AR)' },
  { id: 'digit_font_en', label: 'إنجليزي (EN)' },
];

const STATUS_FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'pro', label: 'برو' },
  { id: 'free', label: 'مجاني' },
  { id: 'hidden', label: 'مخفي' },
];

const SILENT_SYNC_DEBOUNCE_MS = 900;

function makeRowId(category, itemKey) {
  return `${category}::${itemKey}`;
}

function sortStyleRows(rows) {
  return [...rows].sort((a, b) => {
    if (a.category !== b.category) {
      return String(a.category).localeCompare(String(b.category));
    }
    const orderDiff = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
    if (orderDiff !== 0) return orderDiff;
    return String(a.item_key).localeCompare(String(b.item_key));
  });
}

export function StyleControlsTab({
  styleControls = [],
  loading = false,
  onRefresh,
  notify,
}) {
  const [activeTab, setActiveTab] = useState('theme');
  const [digitSubFilter, setDigitSubFilter] = useState('all'); // 'all' | 'digit_font_ar' | 'digit_font_en'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pro' | 'free' | 'hidden'
  const [searchQuery, setSearchQuery] = useState('');

  // Optimistic local state + in-flight map so rapid consecutive taps never flicker on Realtime echoes
  const [localItems, setLocalItems] = useState(() => sortStyleRows(styleControls));
  const pendingMapRef = useRef(new Map());
  const seqRef = useRef(0);
  const [bulkBusy, setBulkBusy] = useState('');
  const [syncingV333, setSyncingV333] = useState(false);
  const v333AutoSyncAttemptedRef = useRef(false);

  // Debounced silent sync state
  const syncTimerRef = useRef(null);
  const [syncState, setSyncState] = useState('idle'); // 'idle' | 'scheduled' | 'syncing'

  // Quick "+ إضافة عنصر" inline form
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState({
    category: 'theme',
    item_key: '',
    label_ar: '',
    label_en: '',
    sort_order: 1,
    is_pro: false,
    is_hidden: false,
  });
  const [addSaving, setAddSaving] = useState(false);

  // Merge incoming server rows with any currently in-flight optimistic patches
  useEffect(() => {
    const pending = pendingMapRef.current;
    const merged = styleControls.map((row) => {
      const id = makeRowId(row.category, row.item_key);
      const inflight = pending.get(id);
      return inflight ? { ...row, ...inflight.patch } : row;
    });
    // Keep any newly added optimistic row not yet returned by server
    const existingIds = new Set(merged.map((r) => makeRowId(r.category, r.item_key)));
    pending.forEach((entry, id) => {
      if (entry.fullRow && !existingIds.has(id)) {
        merged.push(entry.fullRow);
      }
    });
    setLocalItems(sortStyleRows(merged));
  }, [styleControls]);

  const missingV333Items = useMemo(
    () => findMissingStyleControlItems(localItems),
    [localItems],
  );

  const flushSilentSync = useCallback(
    async ({ showToast = false } = {}) => {
      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      setSyncState('syncing');
      const res = await triggerSilentSync({ topic: 'all_users' });
      setSyncState('idle');
      if (showToast) {
        if (res.ok) {
          notify?.('تمت مزامنة الثيمات والخطوط مع جميع الأجهزة فوراً', 'success');
        } else {
          notify?.(`تعذر إرسال المزامنة الفورية: ${res.error || 'خطأ غير معروف'}`, 'error');
        }
      }
      return res;
    },
    [notify],
  );

  const handleSyncV333Items = useCallback(
    async ({ silent = false } = {}) => {
      const missing = findMissingStyleControlItems(localItems);
      if (missing.length === 0 || syncingV333) return;
      setSyncingV333(true);
      try {
        const { error } = await supabase
          .from('style_controls')
          .upsert(missing, { onConflict: 'category,item_key', ignoreDuplicates: true });

        if (error) throw error;

        setLocalItems((prev) => {
          const seen = new Set(prev.map((r) => makeRowId(r.category, r.item_key)));
          const added = missing.filter((m) => !seen.has(makeRowId(m.category, m.item_key)));
          return sortStyleRows([...prev, ...added]);
        });

        flushSilentSync();
        await onRefresh?.();
        if (!silent) {
          notify?.(`تمت إضافة ${missing.length} عناصر جديدة لـ v3.3.3 بنجاح ✨`, 'success');
        } else {
          notify?.(`تمت مزامنة ${missing.length} عناصر v3.3.3 تلقائياً (الزجاج الجلاتيني، خط ثمانية، أشكال النقاط)`, 'info');
        }
      } catch (err) {
        if (!silent) {
          notify?.(`تعذر مزامنة عناصر v3.3.3: ${err?.message || 'خطأ غير معروف'}`, 'error');
        }
      } finally {
        setSyncingV333(false);
      }
    },
    [localItems, syncingV333, flushSilentSync, onRefresh, notify],
  );

  // One-shot additive auto-sync when new v3.3.3 items are missing in Supabase
  useEffect(() => {
    if (
      !loading &&
      styleControls.length > 0 &&
      missingV333Items.length > 0 &&
      !v333AutoSyncAttemptedRef.current
    ) {
      v333AutoSyncAttemptedRef.current = true;
      handleSyncV333Items({ silent: true });
    }
  }, [loading, styleControls.length, missingV333Items.length, handleSyncV333Items]);

  const scheduleSilentSync = useCallback(() => {
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
    }
    setSyncState('scheduled');
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      setSyncState('syncing');
      triggerSilentSync({ topic: 'all_users' }).finally(() => {
        setSyncState('idle');
      });
    }, SILENT_SYNC_DEBOUNCE_MS);
  }, []);

  // Flush any pending debounced silent sync if the user leaves the tab
  useEffect(() => {
    return () => {
      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
        triggerSilentSync({ topic: 'all_users' });
      }
    };
  }, []);

  const currentTabMeta = useMemo(
    () => STYLE_TABS.find((t) => t.id === activeTab) || STYLE_TABS[0],
    [activeTab],
  );

  const activeCategories = useMemo(() => {
    if (activeTab === 'digits') {
      return digitSubFilter === 'all'
        ? ['digit_font_ar', 'digit_font_en']
        : [digitSubFilter];
    }
    return currentTabMeta.categories;
  }, [activeTab, digitSubFilter, currentTabMeta]);

  const tabCounts = useMemo(() => {
    const map = {};
    STYLE_TABS.forEach((tab) => {
      map[tab.id] = 0;
    });
    const byCat = {
      theme: 0,
      digit_font_ar: 0,
      digit_font_en: 0,
      arabic_font: 0,
      english_font: 0,
      glass_clock_style: 0,
      wallpaper_effect: 0,
      dot_shape: 0,
    };
    localItems.forEach((item) => {
      if (item.category in byCat) byCat[item.category] += 1;
      if (item.category === 'digit_font_ar' || item.category === 'digit_font_en') {
        map.digits += 1;
      } else if (item.category in map) {
        map[item.category] += 1;
      }
    });
    return { tabs: map, byCat };
  }, [localItems]);

  const scopedItems = useMemo(() => {
    const allowed = new Set(activeCategories);
    return localItems.filter((item) => allowed.has(item.category));
  }, [localItems, activeCategories]);

  const scopeStats = useMemo(() => {
    let pro = 0;
    let hidden = 0;
    scopedItems.forEach((item) => {
      if (item.is_pro) pro += 1;
      if (item.is_hidden) hidden += 1;
    });
    return {
      total: scopedItems.length,
      pro,
      free: scopedItems.length - pro,
      hidden,
    };
  }, [scopedItems]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedItems.filter((item) => {
      if (statusFilter === 'pro' && !item.is_pro) return false;
      if (statusFilter === 'free' && item.is_pro) return false;
      if (statusFilter === 'hidden' && !item.is_hidden) return false;
      if (q) {
        const hay = `${item.label_ar || ''} ${item.label_en || ''} ${item.item_key || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedItems, statusFilter, searchQuery]);

  function getNextSortOrder(category) {
    let maxOrder = 0;
    localItems.forEach((item) => {
      if (item.category === category) {
        const n = Number(item.sort_order) || 0;
        if (n > maxOrder) maxOrder = n;
      }
    });
    return maxOrder + 1;
  }

  function openAddForm() {
    const defaultCat =
      activeTab === 'digits'
        ? digitSubFilter === 'all'
          ? 'digit_font_ar'
          : digitSubFilter
        : activeTab;
    setAddForm({
      category: defaultCat,
      item_key: '',
      label_ar: '',
      label_en: '',
      sort_order: getNextSortOrder(defaultCat),
      is_pro: false,
      is_hidden: false,
    });
    setShowAddForm(true);
  }

  async function handleToggleField(item, field) {
    const id = makeRowId(item.category, item.item_key);
    const prevValue = Boolean(item[field]);
    const nextValue = !prevValue;
    const token = ++seqRef.current;

    const existingPending = pendingMapRef.current.get(id);
    const mergedPatch = { ...(existingPending?.patch || {}), [field]: nextValue };
    pendingMapRef.current.set(id, { patch: mergedPatch, token });

    // Instant optimistic UI update
    setLocalItems((prev) =>
      prev.map((row) =>
        row.category === item.category && row.item_key === item.item_key
          ? { ...row, [field]: nextValue }
          : row,
      ),
    );

    const toastText =
      field === 'is_pro'
        ? nextValue
          ? `تم تفعيل Pro لـ "${item.label_ar}" 👑`
          : `تم تحويل "${item.label_ar}" إلى مجاني`
        : nextValue
          ? `تم إخفاء "${item.label_ar}"`
          : `تم إظهار "${item.label_ar}"`;

    try {
      const { error } = await supabase
        .from('style_controls')
        .update({ [field]: nextValue })
        .eq('category', item.category)
        .eq('item_key', item.item_key);

      if (error) throw error;

      // Only clear pending entry if no newer tap replaced it
      const latest = pendingMapRef.current.get(id);
      if (latest && latest.token === token) {
        pendingMapRef.current.delete(id);
      }

      notify?.(toastText, 'success');
      scheduleSilentSync();
    } catch (err) {
      const latest = pendingMapRef.current.get(id);
      if (latest && latest.token === token) {
        pendingMapRef.current.delete(id);
        setLocalItems((prev) =>
          prev.map((row) =>
            row.category === item.category && row.item_key === item.item_key
              ? { ...row, [field]: prevValue }
              : row,
          ),
        );
      }
      notify?.(`فشل تحديث "${item.label_ar}": ${err.message}`, 'error');
    }
  }

  async function handleBulkAction(actionId) {
    if (scopedItems.length === 0 || bulkBusy) return;

    let patch = null;
    let needsChange = () => false;
    let emptyMsg = '';
    let successLabel = '';

    if (actionId === 'all_free') {
      patch = { is_pro: false };
      needsChange = (r) => Boolean(r.is_pro);
      emptyMsg = 'جميع عناصر هذا القسم مجانية بالفعل';
      successLabel = 'إلى مجاني';
    } else if (actionId === 'all_pro') {
      patch = { is_pro: true };
      needsChange = (r) => !r.is_pro;
      emptyMsg = 'جميع عناصر هذا القسم مفعّلة كـ Pro بالفعل';
      successLabel = 'إلى Pro 👑';
    } else if (actionId === 'show_all') {
      patch = { is_hidden: false };
      needsChange = (r) => Boolean(r.is_hidden);
      emptyMsg = 'جميع عناصر هذا القسم ظاهرة بالفعل';
      successLabel = 'وإظهارها في التطبيق';
    } else {
      return;
    }

    const targets = scopedItems.filter(needsChange);
    if (targets.length === 0) {
      notify?.(emptyMsg, 'info');
      return;
    }

    const snapshot = localItems;
    const token = ++seqRef.current;
    const allowed = new Set(activeCategories);

    targets.forEach((row) => {
      const id = makeRowId(row.category, row.item_key);
      const prevPatch = pendingMapRef.current.get(id)?.patch || {};
      pendingMapRef.current.set(id, { patch: { ...prevPatch, ...patch }, token });
    });

    setBulkBusy(actionId);
    setLocalItems((prev) =>
      prev.map((row) => (allowed.has(row.category) ? { ...row, ...patch } : row)),
    );

    try {
      const { error } = await supabase
        .from('style_controls')
        .update(patch)
        .in('category', activeCategories);

      if (error) throw error;

      targets.forEach((row) => {
        const id = makeRowId(row.category, row.item_key);
        const latest = pendingMapRef.current.get(id);
        if (latest && latest.token === token) {
          pendingMapRef.current.delete(id);
        }
      });

      flushSilentSync();
      notify?.(`تم تحديث ${targets.length} عنصر ${successLabel} ومزامنة التطبيقات`, 'success');
      await onRefresh?.();
    } catch (err) {
      targets.forEach((row) => {
        const id = makeRowId(row.category, row.item_key);
        const latest = pendingMapRef.current.get(id);
        if (latest && latest.token === token) {
          pendingMapRef.current.delete(id);
        }
      });
      setLocalItems(snapshot);
      notify?.(`تعذر تنفيذ الإجراء الجماعي: ${err.message}`, 'error');
    } finally {
      setBulkBusy('');
    }
  }

  async function handleCreateItem(e) {
    e.preventDefault();
    const category = addForm.category;
    const itemKey = addForm.item_key.trim();
    const labelAr = addForm.label_ar.trim();
    const labelEn = addForm.label_en.trim();
    const sortOrder = Number.isFinite(Number(addForm.sort_order))
      ? Math.floor(Number(addForm.sort_order))
      : getNextSortOrder(category);

    if (!itemKey || !labelAr || !labelEn) {
      notify?.('يرجى إدخال المفتاح (item_key) والاسم العربي والإنجليزي', 'error');
      return;
    }

    const exists = localItems.some(
      (row) => row.category === category && row.item_key === itemKey,
    );
    if (exists) {
      notify?.(`العنصر "${itemKey}" موجود بالفعل ضمن فئة ${category}`, 'error');
      return;
    }

    const newRow = {
      category,
      item_key: itemKey,
      label_ar: labelAr,
      label_en: labelEn,
      is_pro: Boolean(addForm.is_pro),
      is_hidden: Boolean(addForm.is_hidden),
      sort_order: sortOrder,
    };

    const id = makeRowId(category, itemKey);
    const token = ++seqRef.current;
    pendingMapRef.current.set(id, { patch: newRow, fullRow: newRow, token });
    setAddSaving(true);
    setLocalItems((prev) => sortStyleRows([...prev, newRow]));

    try {
      const { error } = await supabase.from('style_controls').insert(newRow);
      if (error) {
        if (error.code === '23505') {
          throw new Error(`العنصر "${itemKey}" مسجّل مسبقاً في قاعدة البيانات`);
        }
        throw error;
      }

      const latest = pendingMapRef.current.get(id);
      if (latest && latest.token === token) {
        pendingMapRef.current.delete(id);
      }

      // Switch view to the inserted item's tab so the admin sees it immediately
      if (category === 'digit_font_ar' || category === 'digit_font_en') {
        setActiveTab('digits');
        if (digitSubFilter !== 'all' && digitSubFilter !== category) {
          setDigitSubFilter(category);
        }
      } else {
        setActiveTab(category);
      }

      setShowAddForm(false);
      flushSilentSync();
      notify?.(`تمت إضافة "${labelAr}" (${itemKey}) ومزامنة التطبيقات`, 'success');
      await onRefresh?.();
    } catch (err) {
      pendingMapRef.current.delete(id);
      setLocalItems((prev) =>
        prev.filter((row) => !(row.category === category && row.item_key === itemKey)),
      );
      notify?.(`تعذر إضافة العنصر: ${err.message}`, 'error');
    } finally {
      setAddSaving(false);
    }
  }

  const scopeLabelAr =
    activeTab === 'digits'
      ? digitSubFilter === 'digit_font_ar'
        ? 'أرقام عربية'
        : digitSubFilter === 'digit_font_en'
          ? 'أرقام إنجليزية'
          : 'كل أرقام الساعات'
      : currentTabMeta.label;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 6 Category Pill Tabs + Live Sync + Add Button */}
      <div className="glass-panel section-card" style={{ padding: 14 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div className="filter-strip" style={{ marginBottom: 0 }}>
            {STYLE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`chip${isActive ? ' active' : ''}`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSearchQuery('');
                    setStatusFilter('all');
                  }}
                >
                  <Icon size={13} />
                  {tab.label}
                  <span className="chip-count">({tabCounts.tabs[tab.id] || 0})</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 7 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={syncState === 'syncing'}
              onClick={() => flushSilentSync({ showToast: true })}
              title="إرسال مزامنة صامتة فورية لجميع أجهزة التطبيق"
            >
              <RefreshCw size={13} className={syncState === 'syncing' ? 'spinner' : ''} />
              {syncState === 'syncing'
                ? 'جاري المزامنة...'
                : syncState === 'scheduled'
                  ? 'مزامنة قريباً...'
                  : 'مزامنة الآن'}
            </button>

            <button
              type="button"
              className={showAddForm ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}
              onClick={() => (showAddForm ? setShowAddForm(false) : openAddForm())}
            >
              {showAddForm ? <X size={14} /> : <Plus size={14} />}
              {showAddForm ? 'إغلاق' : 'إضافة عنصر'}
            </button>
          </div>
        </div>

        {/* Sub-filter for Clock Digits (Arabic / English) */}
        {activeTab === 'digits' && (
          <div
            className="filter-strip"
            style={{ marginBottom: 12, paddingTop: 2 }}
            aria-label="تصفية لغة أرقام الساعات"
          >
            <span className="field-hint" style={{ marginLeft: 4 }}>اللغة:</span>
            {DIGIT_SUB_FILTERS.map((sub) => {
              const cnt =
                sub.id === 'all'
                  ? tabCounts.tabs.digits
                  : tabCounts.byCat[sub.id] || 0;
              return (
                <button
                  key={sub.id}
                  type="button"
                  className={`chip${digitSubFilter === sub.id ? ' active' : ''}`}
                  onClick={() => setDigitSubFilter(sub.id)}
                >
                  {sub.label}
                  <span className="chip-count">({cnt})</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Search + Instant Bulk Actions Toolbar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 10,
          }}
        >
          <div className="input-with-icon" style={{ flex: '1 1 220px', minWidth: 0 }}>
            <span className="input-icon-right">
              <Search size={16} />
            </span>
            <input
              type="search"
              className="input"
              placeholder={`ابحث في ${scopeLabelAr} بالاسم أو item_key...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={Boolean(bulkBusy) || scopedItems.length === 0}
              onClick={() => handleBulkAction('all_free')}
              title={`تحويل جميع عناصر (${scopeLabelAr}) إلى مجاني`}
            >
              {bulkBusy === 'all_free' ? (
                <Loader2 size={13} className="spinner" />
              ) : (
                <Unlock size={13} />
              )}
              الكل مجاني
            </button>

            <button
              type="button"
              className="btn btn-amber btn-sm"
              disabled={Boolean(bulkBusy) || scopedItems.length === 0}
              onClick={() => handleBulkAction('all_pro')}
              title={`تحويل جميع عناصر (${scopeLabelAr}) إلى Pro`}
            >
              {bulkBusy === 'all_pro' ? (
                <Loader2 size={13} className="spinner" />
              ) : (
                <Crown size={13} />
              )}
              الكل برو
            </button>

            <button
              type="button"
              className="btn btn-emerald btn-sm"
              disabled={Boolean(bulkBusy) || scopedItems.length === 0}
              onClick={() => handleBulkAction('show_all')}
              title={`إظهار جميع العناصر المخفية في (${scopeLabelAr})`}
            >
              {bulkBusy === 'show_all' ? (
                <Loader2 size={13} className="spinner" />
              ) : (
                <Eye size={13} />
              )}
              إظهار الكل
            </button>
          </div>
        </div>

        {/* Status Quick Filter + Active Tab Stats */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <div className="filter-strip" style={{ marginBottom: 0 }}>
            {STATUS_FILTERS.map((sf) => {
              const cnt =
                sf.id === 'all'
                  ? scopeStats.total
                  : sf.id === 'pro'
                    ? scopeStats.pro
                    : sf.id === 'free'
                      ? scopeStats.free
                      : scopeStats.hidden;
              return (
                <button
                  key={sf.id}
                  type="button"
                  className={`chip${statusFilter === sf.id ? ' active' : ''}`}
                  onClick={() => setStatusFilter(sf.id)}
                >
                  {sf.label}
                  <span className="chip-count">({cnt})</span>
                </button>
              );
            })}
          </div>

          <span className="field-hint" style={{ fontSize: '0.74rem' }}>
            {currentTabMeta.subtitle} • تحديث فوري بضغطة واحدة
          </span>
        </div>
      </div>

      {/* Compact Additive v3.3.3 Sync Banner (only when missing items exist) */}
      {!loading && missingV333Items.length > 0 && (
        <div
          className="glass-panel"
          style={{
            padding: '12px 15px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            borderColor: 'rgba(125, 211, 252, 0.35)',
            background: 'linear-gradient(135deg, rgba(10, 132, 255, 0.12), rgba(28, 31, 38, 0.88))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: '1 1 260px' }}>
            <DownloadCloud size={18} color="var(--sky)" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
              تتوفر <strong>{missingV333Items.length}</strong> عناصر <strong>v3.3.3</strong> جديدة (الزجاج الجلاتيني، خط ثمانية، أشكال نقاط التقدّم) غير مسجلة بعد في قاعدة البيانات.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={syncingV333}
            onClick={() => handleSyncV333Items({ silent: false })}
          >
            {syncingV333 ? (
              <>
                <Loader2 size={14} className="spinner" /> جاري المزامنة...
              </>
            ) : (
              <>
                <DownloadCloud size={14} /> إضافة ومزامنة v3.3.3
              </>
            )}
          </button>
        </div>
      )}

      {/* Inline Collapsible "+ إضافة عنصر" Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateItem}
          className="glass-panel section-card"
          style={{ padding: 16 }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
              gap: 8,
            }}
          >
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.96rem' }}>
              <Plus size={16} />
              إضافة ثيم أو خط أو مؤثر جديد إلى style_controls
            </strong>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={() => setShowAddForm(false)}
              aria-label="إغلاق النموذج"
            >
              <X size={16} />
            </button>
          </div>

          <div className="form-grid cols-2" style={{ marginBottom: 12 }}>
            <div className="field">
              <label className="field-label" htmlFor="sc-category">
                الفئة (category) *
              </label>
              <select
                id="sc-category"
                className="select"
                value={addForm.category}
                onChange={(e) => {
                  const nextCat = e.target.value;
                  setAddForm((p) => ({
                    ...p,
                    category: nextCat,
                    sort_order: getNextSortOrder(nextCat),
                  }));
                }}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="sc-key">
                المفتاح (item_key) * <span className="field-hint">(مطابق تماماً لتطبيق أندرويد)</span>
              </label>
              <input
                id="sc-key"
                className="input mono ltr"
                placeholder="مثال: GELATIN_GLASS أو thmanyah_sans أو RING"
                value={addForm.item_key}
                onChange={(e) => setAddForm((p) => ({ ...p, item_key: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="sc-ar">
                الاسم بالعربية *
              </label>
              <input
                id="sc-ar"
                className="input"
                placeholder="مثال: زجاج داكن فخم"
                value={addForm.label_ar}
                onChange={(e) => setAddForm((p) => ({ ...p, label_ar: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="sc-en">
                الاسم بالإنجليزية *
              </label>
              <input
                id="sc-en"
                className="input ltr"
                placeholder="e.g. Smoked Obsidian"
                value={addForm.label_en}
                onChange={(e) => setAddForm((p) => ({ ...p, label_en: e.target.value }))}
                required
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <label
                htmlFor="sc-order"
                style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}
              >
                الترتيب:
              </label>
              <input
                id="sc-order"
                type="number"
                className="input mono"
                style={{ width: 82, height: 34, textAlign: 'center' }}
                value={addForm.sort_order}
                onChange={(e) => setAddForm((p) => ({ ...p, sort_order: e.target.value }))}
              />

              <button
                type="button"
                className={`style-toggle-btn${addForm.is_pro ? ' pro-active' : ''}`}
                style={{ minHeight: 34 }}
                onClick={() => setAddForm((p) => ({ ...p, is_pro: !p.is_pro }))}
              >
                <Crown size={13} fill={addForm.is_pro ? 'currentColor' : 'none'} />
                {addForm.is_pro ? 'برو' : 'مجاني'}
              </button>

              <button
                type="button"
                className={`style-toggle-btn ${addForm.is_hidden ? 'vis-hidden' : 'vis-shown'}`}
                style={{ minHeight: 34 }}
                onClick={() => setAddForm((p) => ({ ...p, is_hidden: !p.is_hidden }))}
              >
                {addForm.is_hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                {addForm.is_hidden ? 'مخفي' : 'ظاهر'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={addSaving}
                onClick={() => setShowAddForm(false)}
              >
                إلغاء
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={addSaving}>
                {addSaving ? (
                  <>
                    <Loader2 size={14} className="spinner" /> جاري الحفظ...
                  </>
                ) : (
                  <>
                    <Check size={14} /> حفظ وإضافة
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Fast One-Tap Rows */}
      {loading && localItems.length === 0 ? (
        <div className="glass-panel empty-state">
          <Loader2 size={28} className="spinner" />
          <span>جاري تحميل الثيمات والخطوط...</span>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="glass-panel empty-state">
          <div className="empty-icon">
            <Palette size={24} />
          </div>
          <strong>لا توجد عناصر مطابقة للبحث أو الفلتر</strong>
          {(searchQuery || statusFilter !== 'all') && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
            >
              عرض جميع عناصر {scopeLabelAr} ({scopedItems.length})
            </button>
          )}
        </div>
      ) : (
        <div className="style-controls-list">
          {visibleItems.map((item) => {
            const id = makeRowId(item.category, item.item_key);
            const showLangBadge = activeTab === 'digits' && digitSubFilter === 'all';
            return (
              <div
                key={id}
                className={`style-control-row${item.is_pro ? ' is-pro' : ''}${item.is_hidden ? ' is-hidden' : ''}`}
              >
                <div className="style-control-meta">
                  <div className="style-control-titles">
                    <span className="style-control-order">#{item.sort_order ?? 0}</span>
                    <span className="style-control-title-ar">{item.label_ar}</span>
                    <span className="style-control-title-en">{item.label_en}</span>
                  </div>
                  <div className="style-control-sub">
                    <span className="widget-key-pill">{item.item_key}</span>
                    {showLangBadge && (
                      <span
                        className={`badge ${
                          item.category === 'digit_font_ar' ? 'badge-sky' : 'badge-neutral'
                        }`}
                        style={{ fontSize: '0.64rem', padding: '1px 6px' }}
                      >
                        {item.category === 'digit_font_ar' ? 'عربي AR' : 'إنجليزي EN'}
                      </span>
                    )}
                    {item.is_hidden && (
                      <span
                        className="badge badge-rose"
                        style={{ fontSize: '0.64rem', padding: '1px 6px' }}
                      >
                        مخفي
                      </span>
                    )}
                  </div>
                </div>

                <div className="style-control-actions">
                  <button
                    type="button"
                    className={`style-toggle-btn${item.is_pro ? ' pro-active' : ''}`}
                    aria-pressed={Boolean(item.is_pro)}
                    disabled={Boolean(bulkBusy)}
                    onClick={() => handleToggleField(item, 'is_pro')}
                    title={item.is_pro ? 'اضغط لتحويله إلى مجاني' : 'اضغط لجعله Pro'}
                  >
                    <Crown size={14} fill={item.is_pro ? 'currentColor' : 'none'} />
                    {item.is_pro ? 'برو' : 'مجاني'}
                  </button>

                  <button
                    type="button"
                    className={`style-toggle-btn ${item.is_hidden ? 'vis-hidden' : 'vis-shown'}`}
                    aria-pressed={Boolean(item.is_hidden)}
                    disabled={Boolean(bulkBusy)}
                    onClick={() => handleToggleField(item, 'is_hidden')}
                    title={item.is_hidden ? 'اضغط لإظهاره في التطبيق' : 'اضغط لإخفائه عن التطبيق'}
                  >
                    {item.is_hidden ? <EyeOff size={14} /> : <Eye size={14} />}
                    {item.is_hidden ? 'مخفي' : 'ظاهر'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
