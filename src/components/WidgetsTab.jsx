import { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutGrid,
  Layers,
  Code2,
  Crown,
  Eye,
  EyeOff,
  Sparkles,
  Search,
  Loader2,
  Plus,
  Wand2,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Pencil,
  Save,
  X,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  ChevronsUp,
  Menu,
  ListOrdered,
  Check,
  RotateCcw,
  Star,
  Flame,
  Palette,
  Trophy,
} from 'lucide-react';
import { supabase, triggerSilentSync } from '../lib/supabase';
import {
  AUDIENCE_OPTIONS,
  WIDGET_CATEGORY_META,
  WIDGET_SIZE_META,
  DEPTH_GROUP_META,
  getAudienceBadge,
} from '../lib/constants';
import { ToggleSwitch } from './ToggleSwitch';
import { ConfirmDialog } from './ConfirmDialog';
import { StyleControlsTab } from './StyleControlsTab';

const ASPECT_OPTIONS = ['2x2', '4x2', '4x1'];

function isFiniteOrder(value) {
  return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
}

function getUsageCount(item) {
  const parsed = Number(item?.usage_count);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
}

function sortByOrder(list) {
  return list
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const aValid = isFiniteOrder(a.item.sort_order);
      const bValid = isFiniteOrder(b.item.sort_order);
      if (aValid && bValid) {
        const diff = Number(a.item.sort_order) - Number(b.item.sort_order);
        if (diff !== 0) return diff;
      } else if (aValid !== bValid) {
        return aValid ? -1 : 1;
      }
      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}

function sortMostUsed(list) {
  return list
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const pinDiff = Number(Boolean(b.item.pinned_most_used)) - Number(Boolean(a.item.pinned_most_used));
      if (pinDiff !== 0) return pinDiff;
      const usageDiff = getUsageCount(b.item) - getUsageCount(a.item);
      if (usageDiff !== 0) return usageDiff;
      const aValid = isFiniteOrder(a.item.sort_order);
      const bValid = isFiniteOrder(b.item.sort_order);
      if (aValid && bValid) {
        const orderDiff = Number(a.item.sort_order) - Number(b.item.sort_order);
        if (orderDiff !== 0) return orderDiff;
      } else if (aValid !== bValid) {
        return aValid ? -1 : 1;
      }
      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}

function buildJsonTemplate(aspectRatio = '2x2') {
  if (aspectRatio === '4x1') {
    return {
      version: 1,
      style: 'frosted_glass',
      background: '#272A30',
      borderColor: 'rgba(255,255,255,0.16)',
      cornerRadius: 22,
      padding: 12,
      align: 'center',
      layout: 'row',
      elements: [
        { type: 'clock', format: 'HH:mm', fontSize: 24, weight: 'bold', color: '#FFFFFF' },
        { type: 'divider', color: 'rgba(255,255,255,0.2)' },
        { type: 'date', format: 'EEE, d MMM', fontSize: 13, color: '#D1D5DB' },
        { type: 'badge', text: '24° ☀', bg: 'rgba(255,255,255,0.12)', color: '#FFFFFF' },
      ],
    };
  }
  if (aspectRatio === '4x2') {
    return {
      version: 1,
      style: 'frosted_glass',
      background: 'linear-gradient(145deg, #2E323B 0%, #1F2229 100%)',
      borderColor: 'rgba(255,255,255,0.16)',
      cornerRadius: 24,
      padding: 16,
      align: 'start',
      layout: 'column',
      elements: [
        { type: 'badge', text: 'VITRIFY LIVE', bg: 'rgba(255,255,255,0.14)', color: '#FFFFFF' },
        { type: 'clock', format: 'hh:mm a', fontSize: 34, weight: 'bold', color: '#FFFFFF' },
        { type: 'date', format: 'EEEE • d MMMM', fontSize: 13, color: '#A9AFB9' },
        { type: 'text', text: 'يومك سعيد ومليء بالإنجاز ✨', fontSize: 12, color: '#D1D5DB' },
      ],
    };
  }
  return {
    version: 1,
    style: 'frosted_glass',
    background: 'linear-gradient(155deg, #323640 0%, #20232A 100%)',
    borderColor: 'rgba(255,255,255,0.18)',
    cornerRadius: 24,
    padding: 14,
    align: 'center',
    layout: 'column',
    elements: [
      { type: 'badge', text: 'الجمعة', bg: 'rgba(255,255,255,0.14)', color: '#FFFFFF' },
      { type: 'clock', format: 'HH:mm', fontSize: 32, weight: 'bold', color: '#FFFFFF' },
      { type: 'date', format: 'd MMM', fontSize: 12, color: '#A9AFB9' },
    ],
  };
}

const INITIAL_DYN_FORM = {
  id: null,
  widget_key: '',
  title_ar: '',
  title_en: '',
  category: 'custom',
  aspect_ratio: '2x2',
  is_pro: false,
  is_new: true,
  is_visible: true,
  target_audience: 'all',
  sort_order: 0,
  jsonText: JSON.stringify(buildJsonTemplate('2x2'), null, 2),
};

function DynamicWidgetMiniPreview({ layout, aspectRatio = '2x2' }) {
  const safe = layout && typeof layout === 'object' ? layout : null;
  const elements = Array.isArray(safe?.elements) ? safe.elements : [];
  const isRow = safe?.layout === 'row' || aspectRatio === '4x1';

  const alignItems =
    safe?.align === 'start'
      ? 'flex-start'
      : safe?.align === 'end'
        ? 'flex-end'
        : 'center';

  const now = new Date();
  const sampleTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const sampleDate = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(now);

  return (
    <div className="widget-preview-stage">
      <div
        className={`widget-mini-canvas ratio-${aspectRatio}`}
        style={{
          background: safe?.background || '#272A30',
          border: `1px solid ${safe?.borderColor || 'rgba(255,255,255,0.16)'}`,
          borderRadius: Number(safe?.cornerRadius) || 22,
          padding: Math.min(22, Math.max(8, Number(safe?.padding) || 14)),
          flexDirection: isRow ? 'row' : 'column',
          alignItems: isRow ? 'center' : alignItems,
          justifyContent: isRow ? 'space-between' : 'center',
          textAlign: safe?.align === 'start' ? 'right' : safe?.align === 'end' ? 'left' : 'center',
        }}
      >
        {!safe || elements.length === 0 ? (
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            معاينة JSON المباشرة
          </span>
        ) : (
          elements.slice(0, 6).map((el, idx) => {
            const type = String(el?.type || 'text').toLowerCase();
            if (type === 'divider') {
              return (
                <div
                  key={idx}
                  style={{
                    width: isRow ? 1 : '70%',
                    height: isRow ? 26 : 1,
                    background: el.color || 'rgba(255,255,255,0.18)',
                    flexShrink: 0,
                  }}
                />
              );
            }
            if (type === 'badge') {
              return (
                <span
                  key={idx}
                  style={{
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    background: el.bg || 'rgba(255,255,255,0.14)',
                    color: el.color || '#FFFFFF',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {el.text || 'شارة'}
                </span>
              );
            }
            if (type === 'clock') {
              return (
                <div
                  key={idx}
                  className="mono"
                  style={{
                    fontSize: Math.min(34, Math.max(15, Number(el.fontSize) || 28)),
                    fontWeight: el.weight === 'normal' ? 500 : 700,
                    color: el.color || '#FFFFFF',
                    lineHeight: 1.05,
                  }}
                >
                  {sampleTime}
                </div>
              );
            }
            if (type === 'date') {
              return (
                <div
                  key={idx}
                  style={{
                    fontSize: Math.min(15, Math.max(10, Number(el.fontSize) || 12)),
                    color: el.color || '#A9AFB9',
                    fontWeight: 500,
                  }}
                >
                  {sampleDate}
                </div>
              );
            }
            return (
              <div
                key={idx}
                style={{
                  fontSize: Math.min(16, Math.max(10, Number(el.fontSize) || 12)),
                  fontWeight: el.weight === 'bold' ? 700 : 500,
                  color: el.color || '#F5F6F8',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '100%',
                }}
              >
                {el.text || el.label || 'نص مخصص'}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function WidgetControlCard({
  itemKey,
  titleAr,
  titleEn,
  category = null,
  sizeLabel = null,
  sortOrder,
  isVisible,
  isPro,
  isNew,
  targetAudience,
  busy,
  canMoveUp,
  canMoveDown,
  showOrderArrows = true,
  showMostUsedControls = false,
  usageCount = 0,
  pinnedMostUsed = false,
  mostUsedRank = null,
  onMoveUp,
  onMoveDown,
  onChangeSortOrder,
  onTogglePinnedMostUsed,
  onChangeUsageCount,
  onEditTitles,
  onPatch,
}) {
  const [orderDraft, setOrderDraft] = useState(
    isFiniteOrder(sortOrder) ? String(sortOrder) : '',
  );
  const safeUsageCount = Math.max(0, Number.parseInt(usageCount ?? 0, 10) || 0);
  const [usageDraft, setUsageDraft] = useState(String(safeUsageCount));

  useEffect(() => {
    setOrderDraft(isFiniteOrder(sortOrder) ? String(sortOrder) : '');
  }, [sortOrder]);

  useEffect(() => {
    setUsageDraft(String(safeUsageCount));
  }, [safeUsageCount]);

  function commitSortOrder() {
    const trimmed = orderDraft.trim();
    if (!trimmed) {
      setOrderDraft(isFiniteOrder(sortOrder) ? String(sortOrder) : '');
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed)) {
      setOrderDraft(isFiniteOrder(sortOrder) ? String(sortOrder) : '');
      return;
    }
    if (isFiniteOrder(sortOrder) && parsed === Number(sortOrder)) {
      return;
    }
    onChangeSortOrder(parsed);
  }

  function commitUsageCount() {
    const trimmed = usageDraft.trim();
    if (!trimmed) {
      setUsageDraft(String(safeUsageCount));
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed)) {
      setUsageDraft(String(safeUsageCount));
      return;
    }
    const clamped = Math.max(0, parsed);
    setUsageDraft(String(clamped));
    if (clamped === safeUsageCount) {
      return;
    }
    onChangeUsageCount?.(clamped);
  }

  const aud = targetAudience || 'all';
  const audBadge = getAudienceBadge(aud);

  return (
    <article
      className="glass-panel widget-card"
      style={
        showMostUsedControls && pinnedMostUsed
          ? { borderColor: 'var(--amber-border)' }
          : undefined
      }
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0, fontSize: '0.96rem' }}>{titleAr}</h3>
            {showMostUsedControls && mostUsedRank !== null && mostUsedRank <= 10 && (
              <span
                className="badge badge-emerald mono"
                title={`المركز #${mostUsedRank} ضمن أفضل 10 في قسم الأكثر استخداماً`}
              >
                Top #{mostUsedRank}
              </span>
            )}
            {isPro ? (
              <span className="badge badge-amber">
                <Crown size={11} /> Pro
              </span>
            ) : (
              <span className="badge badge-neutral">مجاني</span>
            )}
            {isNew && (
              <span className="badge badge-white">
                <Sparkles size={11} /> جديد
              </span>
            )}
            {category && (
              <span className={`badge ${category === 'sports' ? 'badge-emerald' : 'badge-neutral'}`}>
                {category === 'sports' && <Trophy size={11} />}
                {WIDGET_CATEGORY_META[category]?.label || category}
              </span>
            )}
            {sizeLabel && (
              <span className="badge badge-sky mono" title="حجم الويدجيت على الشاشة الرئيسية">
                {sizeLabel}
              </span>
            )}
            {showMostUsedControls && (
              <span
                className={`badge ${safeUsageCount > 0 ? 'badge-sky' : 'badge-neutral'} mono`}
                title={`عدد مرات الاستخدام الحي: ${safeUsageCount}`}
              >
                <Flame size={11} /> {safeUsageCount.toLocaleString('en-US')}
              </span>
            )}
            {aud !== 'all' && (
              <span className={`badge ${audBadge.className}`}>{audBadge.label}</span>
            )}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
            {titleEn}
          </div>
          <span className="widget-key-pill">{itemKey}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {!isVisible && (
            <span className="badge badge-rose">
              <EyeOff size={11} /> مخفي
            </span>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            style={{ width: 30, height: 30 }}
            disabled={busy}
            onClick={onEditTitles}
            title={
              showMostUsedControls
                ? 'تعديل الاسم وعداد الاستخدام'
                : 'تعديل الاسم العربي والإنجليزي'
            }
            aria-label={`تعديل ${titleAr}`}
          >
            <Pencil size={13} />
          </button>
        </div>
      </div>

      {/* Order badge / numeric input & Up / Down buttons */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '6px 9px',
          borderRadius: 10,
          background: 'var(--glass-bg-soft)',
          border: '1px solid var(--glass-border)',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span className="field-hint" style={{ fontSize: '0.72rem' }}>
            الترتيب:
          </span>
          <input
            type="number"
            className="input mono"
            aria-label={`ترتيب ${titleAr}`}
            value={orderDraft}
            disabled={busy}
            onChange={(e) => setOrderDraft(e.target.value)}
            onBlur={commitSortOrder}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.currentTarget.blur();
              } else if (e.key === 'Escape') {
                setOrderDraft(isFiniteOrder(sortOrder) ? String(sortOrder) : '');
                e.currentTarget.blur();
              }
            }}
            style={{
              width: 64,
              padding: '3px 7px',
              fontSize: '0.76rem',
              textAlign: 'center',
              borderRadius: 8,
            }}
          />
        </div>

        {showOrderArrows ? (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              style={{ width: 28, height: 28, borderRadius: 8 }}
              disabled={busy || !canMoveUp}
              onClick={onMoveUp}
              title="تقديم للأمام (أعلى)"
              aria-label={`تقديم ${titleAr} للأمام`}
            >
              <ArrowUp size={13} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              style={{ width: 28, height: 28, borderRadius: 8 }}
              disabled={busy || !canMoveDown}
              onClick={onMoveDown}
              title="تأخير للخلف (أسفل)"
              aria-label={`تأخير ${titleAr} للخلف`}
            >
              <ArrowDown size={13} />
            </button>
          </div>
        ) : (
          <span className="field-hint" style={{ fontSize: '0.7rem' }}>
            مرتّب حسب الأكثر استخداماً
          </span>
        )}
      </div>

      {/* Most Used Curation Bar (Pin toggle + inline editable usage_count) */}
      {showMostUsedControls && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '6px 9px',
            borderRadius: 10,
            background: pinnedMostUsed ? 'var(--amber-soft)' : 'var(--glass-bg-soft)',
            border: `1px solid ${pinnedMostUsed ? 'var(--amber-border)' : 'var(--glass-border)'}`,
          }}
        >
          <button
            type="button"
            className={`quick-toggle-pill${pinnedMostUsed ? ' active-amber' : ''}`}
            style={{ padding: '4px 8px', fontSize: '0.71rem' }}
            disabled={busy}
            onClick={() => onTogglePinnedMostUsed?.(!pinnedMostUsed)}
            title={
              pinnedMostUsed
                ? 'إلغاء التثبيت من الأكثر استخداماً'
                : 'تثبيت في الأكثر استخداماً'
            }
            aria-pressed={pinnedMostUsed}
          >
            <Star size={12} fill={pinnedMostUsed ? 'currentColor' : 'none'} />
            {pinnedMostUsed ? 'مثبّت في الأكثر استخداماً' : 'تثبيت في الأكثر استخداماً'}
          </button>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span className="field-hint" style={{ fontSize: '0.72rem' }}>
              الاستخدام:
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              className="input mono"
              aria-label={`عدد استخدامات ${titleAr}`}
              value={usageDraft}
              disabled={busy}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setUsageDraft(e.target.value)}
              onBlur={commitUsageCount}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.currentTarget.blur();
                } else if (e.key === 'Escape') {
                  setUsageDraft(String(safeUsageCount));
                  e.currentTarget.blur();
                }
              }}
              style={{
                width: 66,
                padding: '3px 7px',
                fontSize: '0.76rem',
                textAlign: 'center',
                borderRadius: 8,
              }}
            />
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
        <div className="switch-row" style={{ flexDirection: 'column', alignItems: 'center', gap: 6, padding: '8px 6px' }}>
          <span className="switch-title" style={{ fontSize: '0.74rem' }}>
            <Eye size={13} color={isVisible ? 'var(--emerald)' : 'var(--text-muted)'} />
            الظهور
          </span>
          <ToggleSwitch
            checked={isVisible}
            disabled={busy}
            tone="emerald"
            onChange={() => onPatch({ is_visible: !isVisible })}
            ariaLabel={`ظهور ${titleAr}`}
          />
        </div>

        <div className="switch-row" style={{ flexDirection: 'column', alignItems: 'center', gap: 6, padding: '8px 6px' }}>
          <span className="switch-title" style={{ fontSize: '0.74rem' }}>
            <Crown size={13} color={isPro ? 'var(--amber)' : 'var(--text-muted)'} />
            Pro
          </span>
          <ToggleSwitch
            checked={isPro}
            disabled={busy}
            tone="amber"
            onChange={() => onPatch({ is_pro: !isPro })}
            ariaLabel={`حالة Pro لعنصر ${titleAr}`}
          />
        </div>

        <div className="switch-row" style={{ flexDirection: 'column', alignItems: 'center', gap: 6, padding: '8px 6px' }}>
          <span className="switch-title" style={{ fontSize: '0.74rem' }}>
            <Sparkles size={13} color={isNew ? '#ffffff' : 'var(--text-muted)'} />
            جديد
          </span>
          <ToggleSwitch
            checked={isNew}
            disabled={busy}
            tone="white"
            onChange={() => onPatch({ is_new: !isNew })}
            ariaLabel={`شارة جديد لعنصر ${titleAr}`}
          />
        </div>
      </div>

      <div>
        <div className="field-hint" style={{ marginBottom: 5 }}>الجمهور المستهدف</div>
        <div className="audience-mini">
          {AUDIENCE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              disabled={busy}
              className={`audience-mini-btn${aud === opt.value ? ` active-${opt.value}` : ''}`}
              onClick={() => onPatch({ target_audience: opt.value })}
            >
              {opt.shortLabel}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}

function QuickReorderRow({
  item,
  position,
  totalCount,
  globalIndex,
  isDragging,
  isChanged,
  saving,
  onMoveToTop,
  onMoveToPosition,
  onNudgeUp,
  onNudgeDown,
  onDragHandlePointerDown,
}) {
  const [posDraft, setPosDraft] = useState(String(position));

  useEffect(() => {
    setPosDraft(String(position));
  }, [position]);

  function commitPosition() {
    const trimmed = posDraft.trim();
    if (!trimmed) {
      setPosDraft(String(position));
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed)) {
      setPosDraft(String(position));
      return;
    }
    const clamped = Math.max(1, Math.min(totalCount, parsed));
    setPosDraft(String(clamped));
    if (clamped !== position) {
      onMoveToPosition(clamped);
    }
  }

  return (
    <div
      data-quick-key={item.widget_key}
      className="glass-panel"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        padding: '10px 12px',
        borderRadius: 13,
        borderColor: isDragging
          ? 'rgba(255, 255, 255, 0.65)'
          : isChanged
            ? 'var(--emerald-border)'
            : 'var(--glass-border)',
        background: isDragging ? 'var(--bg-card-elevated)' : 'var(--bg-card)',
        boxShadow: isDragging
          ? '0 14px 32px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.28)'
          : 'var(--shadow-card)',
        transform: isDragging ? 'scale(1.01)' : 'none',
        transition: isDragging
          ? 'none'
          : 'border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: '1 1 220px' }}>
        <button
          type="button"
          disabled={saving}
          onPointerDown={(e) => onDragHandlePointerDown(e, item.widget_key)}
          title="اسحب للتحريك للأعلى أو الأسفل"
          aria-label={`اسحب لإعادة ترتيب ${item.title_ar}`}
          style={{
            touchAction: 'none',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            cursor: saving ? 'not-allowed' : isDragging ? 'grabbing' : 'grab',
            width: 38,
            height: 38,
            borderRadius: 10,
            border: '1px solid var(--glass-border-strong)',
            background: isDragging ? '#ffffff' : 'var(--bg-input)',
            color: isDragging ? '#181a1f' : 'var(--text-primary)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Menu size={16} />
        </button>

        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={totalCount}
          className="input mono"
          aria-label={`موضع ${item.title_ar}`}
          value={posDraft}
          disabled={saving}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setPosDraft(e.target.value)}
          onBlur={commitPosition}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.currentTarget.blur();
            } else if (e.key === 'Escape') {
              setPosDraft(String(position));
              e.currentTarget.blur();
            }
          }}
          style={{
            width: 54,
            height: 36,
            padding: '4px 6px',
            fontSize: '0.84rem',
            fontWeight: 700,
            textAlign: 'center',
            borderRadius: 9,
            flexShrink: 0,
            borderColor: isChanged ? 'var(--emerald-border)' : undefined,
          }}
        />

        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '0.9rem', lineHeight: 1.3 }}>{item.title_ar}</strong>
            {WIDGET_SIZE_META[item.widget_key] && (
              <span className="badge badge-sky mono" style={{ padding: '2px 7px', fontSize: '0.67rem' }}>
                {WIDGET_SIZE_META[item.widget_key]}
              </span>
            )}
            {item.is_pro && (
              <span className="badge badge-amber" style={{ padding: '2px 7px', fontSize: '0.67rem' }}>
                <Crown size={10} /> Pro
              </span>
            )}
            {item.pinned_most_used && (
              <span className="badge badge-amber" style={{ padding: '2px 7px', fontSize: '0.67rem' }}>
                <Star size={10} fill="currentColor" /> مثبّت
              </span>
            )}
            {getUsageCount(item) > 0 && (
              <span className="badge badge-sky mono" style={{ padding: '2px 7px', fontSize: '0.67rem' }}>
                <Flame size={10} /> {getUsageCount(item).toLocaleString('en-US')}
              </span>
            )}
            {!item.is_visible && (
              <span className="badge badge-rose" style={{ padding: '2px 7px', fontSize: '0.67rem' }}>
                <EyeOff size={10} /> مخفي
              </span>
            )}
            {isChanged && (
              <span className="badge badge-emerald" style={{ padding: '2px 7px', fontSize: '0.67rem' }}>
                معدّل
              </span>
            )}
          </div>
          <div
            style={{
              fontSize: '0.73rem',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
              marginTop: 2,
            }}
          >
            <span>{item.title_en}</span>
            <span style={{ opacity: 0.45 }}>•</span>
            <span>{WIDGET_CATEGORY_META[item.category]?.label || item.category}</span>
            <span style={{ opacity: 0.45 }}>•</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              {item.widget_key}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
        <button
          type="button"
          className="btn btn-secondary btn-icon"
          style={{ width: 34, height: 34, borderRadius: 9 }}
          disabled={saving || globalIndex === 0}
          onClick={onMoveToTop}
          title="نقل إلى المقدمة (#1)"
          aria-label={`نقل ${item.title_ar} إلى الموضع رقم 1`}
        >
          <ChevronsUp size={15} />
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-icon"
          style={{ width: 32, height: 34, borderRadius: 9 }}
          disabled={saving || globalIndex === 0}
          onClick={onNudgeUp}
          title="تحريك خطوة للأعلى"
          aria-label={`تحريك ${item.title_ar} خطوة للأعلى`}
        >
          <ArrowUp size={14} />
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-icon"
          style={{ width: 32, height: 34, borderRadius: 9 }}
          disabled={saving || globalIndex >= totalCount - 1}
          onClick={onNudgeDown}
          title="تحريك خطوة للأسفل"
          aria-label={`تحريك ${item.title_ar} خطوة للأسفل`}
        >
          <ArrowDown size={14} />
        </button>
      </div>
    </div>
  );
}

export function WidgetsTab({
  widgets,
  depthTools,
  styleControls = [],
  dynamicWidgets = [],
  loading,
  onRefresh,
  onRefreshStyleControls,
  notify,
}) {
  const [subTab, setSubTab] = useState('widgets'); // 'widgets' | 'depth' | 'styles' | 'dynamic'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [galleryView, setGalleryView] = useState('grouped'); // 'grouped' | 'flat_order' | 'most_used'
  const [audienceFilter, setAudienceFilter] = useState('all_filter');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyKeys, setBusyKeys] = useState({});

  // Quick Reorder Mode (local-state fast batch reordering)
  const [quickReorderMode, setQuickReorderMode] = useState(false);
  const [quickDraft, setQuickDraft] = useState([]);
  const [quickSaving, setQuickSaving] = useState(false);
  const [draggingKey, setDraggingKey] = useState(null);
  const quickListRef = useRef(null);
  const quickDraftRef = useRef([]);
  const dragMetaRef = useRef({ key: null, pointerId: null, lastY: 0 });

  // Title editing modal state (widgets_config & depth_tools_config)
  const [editModal, setEditModal] = useState(null);
  const [editSaving, setEditSaving] = useState(false);

  // Dynamic JSON Widget Builder State
  const [dynForm, setDynForm] = useState(INITIAL_DYN_FORM);
  const [dynSaving, setDynSaving] = useState(false);
  const [deleteDynTarget, setDeleteDynTarget] = useState(null);
  const [deletingDyn, setDeletingDyn] = useState(false);

  useEffect(() => {
    quickDraftRef.current = quickDraft;
  }, [quickDraft]);

  useEffect(() => {
    if (!draggingKey) return undefined;

    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';

    function repositionByPointerY(clientY) {
      const listEl = quickListRef.current;
      const activeKey = dragMetaRef.current.key;
      if (!listEl || !activeKey) return;

      const currentDraft = quickDraftRef.current;
      const dragIdx = currentDraft.findIndex((w) => w.widget_key === activeKey);
      if (dragIdx === -1) return;

      const rowEls = Array.from(listEl.querySelectorAll('[data-quick-key]'));
      let targetIdx = dragIdx;

      for (const el of rowEls) {
        const key = el.getAttribute('data-quick-key');
        if (!key || key === activeKey) continue;
        const rowIdx = currentDraft.findIndex((w) => w.widget_key === key);
        if (rowIdx === -1) continue;

        const rect = el.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;

        if (rowIdx < dragIdx && clientY < midY) {
          targetIdx = rowIdx;
          break;
        }
        if (rowIdx > dragIdx && clientY > midY) {
          targetIdx = rowIdx;
        }
      }

      if (targetIdx !== dragIdx) {
        setQuickDraft((prev) => {
          const from = prev.findIndex((w) => w.widget_key === activeKey);
          if (from === -1 || targetIdx < 0 || targetIdx >= prev.length || from === targetIdx) {
            return prev;
          }
          const next = [...prev];
          const [moved] = next.splice(from, 1);
          next.splice(targetIdx, 0, moved);
          quickDraftRef.current = next;
          return next;
        });
      }
    }

    function onPointerMove(ev) {
      if (dragMetaRef.current.pointerId !== null && ev.pointerId !== dragMetaRef.current.pointerId) {
        return;
      }
      ev.preventDefault();
      dragMetaRef.current.lastY = ev.clientY;
      repositionByPointerY(ev.clientY);
    }

    function onPointerUp(ev) {
      if (dragMetaRef.current.pointerId !== null && ev.pointerId !== dragMetaRef.current.pointerId) {
        return;
      }
      dragMetaRef.current = { key: null, pointerId: null, lastY: 0 };
      setDraggingKey(null);
    }

    let rafId = 0;
    const tickAutoScroll = () => {
      const y = dragMetaRef.current.lastY;
      let delta = 0;
      if (y > 0 && y < 86) {
        delta = -Math.max(4, Math.round((86 - y) / 5));
      } else if (y > window.innerHeight - 108) {
        delta = Math.max(4, Math.round((y - (window.innerHeight - 108)) / 5));
      }
      if (delta !== 0) {
        window.scrollBy(0, delta);
        repositionByPointerY(y);
      }
      rafId = window.requestAnimationFrame(tickAutoScroll);
    };
    rafId = window.requestAnimationFrame(tickAutoScroll);

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.body.style.userSelect = prevUserSelect;
    };
  }, [draggingKey]);

  const jsonValidation = useMemo(() => {
    try {
      const parsed = JSON.parse(dynForm.jsonText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { valid: false, parsed: null, error: 'يجب أن يكون الجذر كائن JSON Object ({ ... })' };
      }
      return { valid: true, parsed, error: null };
    } catch (err) {
      return { valid: false, parsed: null, error: err.message };
    }
  }, [dynForm.jsonText]);

  const sortedWidgets = useMemo(() => sortByOrder(widgets), [widgets]);
  const sortedDepthTools = useMemo(() => sortByOrder(depthTools), [depthTools]);

  const quickChangedRows = useMemo(() => {
    if (!quickReorderMode) return [];
    return quickDraft
      .map((item, idx) => ({ item, nextOrder: idx + 1 }))
      .filter(
        ({ item, nextOrder }) =>
          !isFiniteOrder(item.sort_order) || Number(item.sort_order) !== nextOrder,
      );
  }, [quickReorderMode, quickDraft]);

  const quickChangedKeys = useMemo(() => {
    return new Set(quickChangedRows.map(({ item }) => item.widget_key));
  }, [quickChangedRows]);

  const visibleQuickEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return quickDraft
      .map((item, globalIndex) => ({ item, globalIndex }))
      .filter(({ item }) => {
        if (!q) return true;
        return (
          (item.title_ar || '').toLowerCase().includes(q) ||
          (item.title_en || '').toLowerCase().includes(q) ||
          (item.widget_key || '').toLowerCase().includes(q)
        );
      });
  }, [quickDraft, searchQuery]);

  function enterQuickReorderMode() {
    const initial = [...sortedWidgets];
    quickDraftRef.current = initial;
    setQuickDraft(initial);
    setQuickReorderMode(true);
    setDraggingKey(null);
  }

  function cancelQuickReorderMode() {
    if (quickSaving) return;
    dragMetaRef.current = { key: null, pointerId: null, lastY: 0 };
    setQuickReorderMode(false);
    setQuickDraft([]);
    setDraggingKey(null);
  }

  function resetQuickReorderDraft() {
    if (quickSaving) return;
    const initial = [...sortedWidgets];
    quickDraftRef.current = initial;
    setQuickDraft(initial);
    setDraggingKey(null);
  }

  function moveQuickItem(fromIndex, toIndex) {
    setQuickDraft((prev) => {
      if (fromIndex < 0 || fromIndex >= prev.length) return prev;
      const clampedTo = Math.max(0, Math.min(prev.length - 1, toIndex));
      if (clampedTo === fromIndex) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(clampedTo, 0, moved);
      quickDraftRef.current = next;
      return next;
    });
  }

  function handleQuickDragStart(e, widgetKey) {
    if (quickSaving) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    dragMetaRef.current = {
      key: widgetKey,
      pointerId: e.pointerId,
      lastY: e.clientY,
    };
    setDraggingKey(widgetKey);
  }

  async function handleSaveQuickOrder() {
    if (quickSaving) return;
    if (quickChangedRows.length === 0) {
      setQuickReorderMode(false);
      setQuickDraft([]);
      setDraggingKey(null);
      notify('الترتيب مطابق بالفعل ولا توجد تغييرات للحفظ', 'info');
      return;
    }

    setQuickSaving(true);
    try {
      const results = await Promise.all(
        quickChangedRows.map(({ item, nextOrder }) =>
          supabase
            .from('widgets_config')
            .update({ sort_order: nextOrder })
            .eq('widget_key', item.widget_key),
        ),
      );
      const firstErr = results.find((r) => r.error)?.error;
      if (firstErr) throw firstErr;

      triggerSilentSync({ topic: 'all_users' });
      notify(
        `تم حفظ الترتيب الجديد (${quickChangedRows.length} ويدجيت) ومزامنة التطبيقات فورياً`,
        'success',
      );
      setQuickReorderMode(false);
      setQuickDraft([]);
      setDraggingKey(null);
      await onRefresh();
    } catch (err) {
      notify(`تعذر حفظ الترتيب: ${err.message}`, 'error');
    } finally {
      setQuickSaving(false);
    }
  }

  // Filtered Home Widgets (sorted by sort_order ascending)
  const filteredWidgets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedWidgets.filter((w) => {
      if (selectedCategory !== 'all' && w.category !== selectedCategory) return false;
      if (audienceFilter !== 'all_filter' && (w.target_audience || 'all') !== audienceFilter) {
        return false;
      }
      if (q) {
        const hit =
          (w.title_ar || '').toLowerCase().includes(q) ||
          (w.title_en || '').toLowerCase().includes(q) ||
          (w.widget_key || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [sortedWidgets, selectedCategory, audienceFilter, searchQuery]);

  const groupedWidgets = useMemo(() => {
    const groups = new Map();
    filteredWidgets.forEach((w) => {
      const cat = w.category || 'other';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(w);
    });
    return Array.from(groups.entries()).sort((a, b) => {
      const oa = WIDGET_CATEGORY_META[a[0]]?.order ?? 99;
      const ob = WIDGET_CATEGORY_META[b[0]]?.order ?? 99;
      return oa - ob;
    });
  }, [filteredWidgets]);

  const pinnedMostUsedCount = useMemo(
    () => widgets.filter((w) => Boolean(w.pinned_most_used)).length,
    [widgets],
  );

  // Live Top-10 ranking across visible widgets (pinned first, then usage_count DESC, then sort_order ASC)
  const mostUsedRankMap = useMemo(() => {
    const visibleRanked = sortMostUsed(widgets.filter((w) => w.is_visible !== false));
    const map = new Map();
    visibleRanked.forEach((w, idx) => {
      map.set(w.widget_key, idx + 1);
    });
    return map;
  }, [widgets]);

  const mostUsedWidgets = useMemo(
    () => sortMostUsed(filteredWidgets),
    [filteredWidgets],
  );

  // Filtered Depth Studio Clocks & Tools (sorted by sort_order ascending)
  const filteredDepth = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedDepthTools.filter((d) => {
      if (audienceFilter !== 'all_filter' && (d.target_audience || 'all') !== audienceFilter) {
        return false;
      }
      if (q) {
        const hit =
          (d.title_ar || '').toLowerCase().includes(q) ||
          (d.title_en || '').toLowerCase().includes(q) ||
          (d.tool_key || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [sortedDepthTools, audienceFilter, searchQuery]);

  const groupedDepth = useMemo(() => {
    const groups = new Map();
    filteredDepth.forEach((d) => {
      const grp = d.group_name || 'tools';
      if (!groups.has(grp)) groups.set(grp, []);
      groups.get(grp).push(d);
    });
    return Array.from(groups.entries()).sort((a, b) => {
      const oa = DEPTH_GROUP_META[a[0]]?.order ?? 99;
      const ob = DEPTH_GROUP_META[b[0]]?.order ?? 99;
      return oa - ob;
    });
  }, [filteredDepth]);

  async function updateWidget(widgetKey, patch) {
    setBusyKeys((prev) => ({ ...prev, [widgetKey]: true }));
    try {
      const { error } = await supabase
        .from('widgets_config')
        .update(patch)
        .eq('widget_key', widgetKey);
      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      await onRefresh();
    } catch (err) {
      notify(`تعذر تحديث الويدجيت: ${err.message}`, 'error');
    } finally {
      setBusyKeys((prev) => ({ ...prev, [widgetKey]: false }));
    }
  }

  async function toggleWidgetPinnedMostUsed(widgetKey, titleAr, nextPinned) {
    setBusyKeys((prev) => ({ ...prev, [widgetKey]: true }));
    try {
      const { error } = await supabase
        .from('widgets_config')
        .update({ pinned_most_used: Boolean(nextPinned) })
        .eq('widget_key', widgetKey);
      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      notify(
        nextPinned
          ? `تم تثبيت "${titleAr}" في قسم الأكثر استخداماً ومزامنة التطبيقات`
          : `تم إلغاء تثبيت "${titleAr}" من قسم الأكثر استخداماً`,
        'success',
      );
      await onRefresh();
    } catch (err) {
      notify(`تعذر تحديث التثبيت في الأكثر استخداماً: ${err.message}`, 'error');
    } finally {
      setBusyKeys((prev) => ({ ...prev, [widgetKey]: false }));
    }
  }

  async function updateWidgetUsageCount(widgetKey, nextCount) {
    const safeCount = Math.max(0, Number.parseInt(nextCount, 10) || 0);
    setBusyKeys((prev) => ({ ...prev, [widgetKey]: true }));
    try {
      const { error } = await supabase
        .from('widgets_config')
        .update({ usage_count: safeCount })
        .eq('widget_key', widgetKey);
      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      notify(`تم تحديث عداد الاستخدام إلى ${safeCount} ومزامنة التطبيقات فورياً`, 'success');
      await onRefresh();
    } catch (err) {
      notify(`تعذر تحديث عداد الاستخدام: ${err.message}`, 'error');
    } finally {
      setBusyKeys((prev) => ({ ...prev, [widgetKey]: false }));
    }
  }

  async function updateDepthTool(toolKey, patch) {
    setBusyKeys((prev) => ({ ...prev, [toolKey]: true }));
    try {
      const { error } = await supabase
        .from('depth_tools_config')
        .update(patch)
        .eq('tool_key', toolKey);
      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      await onRefresh();
    } catch (err) {
      notify(`تعذر تحديث أداة العمق: ${err.message}`, 'error');
    } finally {
      setBusyKeys((prev) => ({ ...prev, [toolKey]: false }));
    }
  }

  async function updateItemSortOrder(tableName, keyCol, itemKey, nextOrder) {
    setBusyKeys((prev) => ({ ...prev, [itemKey]: true }));
    try {
      const { error } = await supabase
        .from(tableName)
        .update({ sort_order: nextOrder })
        .eq(keyCol, itemKey);
      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      notify('تم تحديث رقم الترتيب ومزامنة التطبيقات فورياً', 'success');
      await onRefresh();
    } catch (err) {
      notify(`تعذر تحديث الترتيب: ${err.message}`, 'error');
    } finally {
      setBusyKeys((prev) => ({ ...prev, [itemKey]: false }));
    }
  }

  async function swapItemsOrder(tableName, keyCol, contextItems, currentIndex, direction) {
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= contextItems.length) return;

    const currentItem = contextItems[currentIndex];
    const targetItem = contextItems[targetIndex];
    const currentKey = currentItem[keyCol];
    const targetKey = targetItem[keyCol];

    const hasDistinctOrders =
      isFiniteOrder(currentItem.sort_order) &&
      isFiniteOrder(targetItem.sort_order) &&
      Number(currentItem.sort_order) !== Number(targetItem.sort_order);

    if (hasDistinctOrders) {
      const currentOrder = Number(currentItem.sort_order);
      const targetOrder = Number(targetItem.sort_order);

      setBusyKeys((prev) => ({ ...prev, [currentKey]: true, [targetKey]: true }));
      try {
        const { error: err1 } = await supabase
          .from(tableName)
          .update({ sort_order: targetOrder })
          .eq(keyCol, currentKey);
        if (err1) throw err1;

        const { error: err2 } = await supabase
          .from(tableName)
          .update({ sort_order: currentOrder })
          .eq(keyCol, targetKey);
        if (err2) {
          await supabase
            .from(tableName)
            .update({ sort_order: currentOrder })
            .eq(keyCol, currentKey);
          throw err2;
        }

        triggerSilentSync({ topic: 'all_users' });
        notify('تم تحديث الترتيب ومزامنة التطبيقات فورياً', 'success');
        await onRefresh();
      } catch (err) {
        notify(`تعذر تبديل الترتيب: ${err.message}`, 'error');
      } finally {
        setBusyKeys((prev) => ({ ...prev, [currentKey]: false, [targetKey]: false }));
      }
      return;
    }

    // Fallback for tied or null sort_order values: normalize strictly increasing slots
    const reordered = [...contextItems];
    reordered[currentIndex] = targetItem;
    reordered[targetIndex] = currentItem;

    const firstValid = contextItems.find((x) => isFiniteOrder(x.sort_order));
    let cursor = firstValid ? Number(firstValid.sort_order) : 1;
    const updates = [];

    reordered.forEach((item) => {
      const origValid = isFiniteOrder(item.sort_order);
      const nextOrder = origValid && Number(item.sort_order) >= cursor
        ? Number(item.sort_order)
        : cursor;
      cursor = nextOrder + 1;
      if (!origValid || Number(item.sort_order) !== nextOrder) {
        updates.push({ key: item[keyCol], sort_order: nextOrder });
      }
    });

    if (updates.length === 0) return;

    const busyPatch = {};
    updates.forEach((u) => {
      busyPatch[u.key] = true;
    });
    setBusyKeys((prev) => ({ ...prev, ...busyPatch }));

    try {
      for (const u of updates) {
        const { error } = await supabase
          .from(tableName)
          .update({ sort_order: u.sort_order })
          .eq(keyCol, u.key);
        if (error) throw error;
      }
      triggerSilentSync({ topic: 'all_users' });
      notify('تم تحديث الترتيب ومزامنة التطبيقات فورياً', 'success');
      await onRefresh();
    } catch (err) {
      notify(`تعذر تبديل الترتيب: ${err.message}`, 'error');
    } finally {
      const clearPatch = {};
      updates.forEach((u) => {
        clearPatch[u.key] = false;
      });
      setBusyKeys((prev) => ({ ...prev, ...clearPatch }));
    }
  }

  function openEditModal({
    tableName,
    keyCol,
    itemKey,
    titleAr,
    titleEn,
    kindLabel,
    usageCount = null,
    pinnedMostUsed = false,
  }) {
    const supportsMostUsed = tableName === 'widgets_config';
    const initialUsage = supportsMostUsed
      ? Math.max(0, Number.parseInt(usageCount ?? 0, 10) || 0)
      : 0;
    setEditModal({
      tableName,
      keyCol,
      itemKey,
      kindLabel,
      supportsMostUsed,
      title_ar: titleAr || '',
      title_en: titleEn || '',
      usage_count: String(initialUsage),
      pinned_most_used: Boolean(pinnedMostUsed),
      initialAr: titleAr || '',
      initialEn: titleEn || '',
      initialUsage,
      initialPinned: Boolean(pinnedMostUsed),
    });
  }

  async function handleSaveEditTitles(e) {
    e.preventDefault();
    if (!editModal) return;

    const titleAr = editModal.title_ar.trim();
    const titleEn = editModal.title_en.trim();
    if (!titleAr || !titleEn) {
      notify('يرجى إدخال الاسم بالعربية والإنجليزية', 'error');
      return;
    }

    const parsedUsage = editModal.supportsMostUsed
      ? Math.max(0, Number.parseInt(String(editModal.usage_count).trim(), 10) || 0)
      : 0;
    const nextPinned = editModal.supportsMostUsed
      ? Boolean(editModal.pinned_most_used)
      : false;

    const titlesChanged =
      titleAr !== editModal.initialAr.trim() || titleEn !== editModal.initialEn.trim();
    const mostUsedChanged =
      editModal.supportsMostUsed &&
      (parsedUsage !== editModal.initialUsage || nextPinned !== editModal.initialPinned);

    if (!titlesChanged && !mostUsedChanged) {
      setEditModal(null);
      return;
    }

    const updatePayload = editModal.supportsMostUsed
      ? {
          title_ar: titleAr,
          title_en: titleEn,
          usage_count: parsedUsage,
          pinned_most_used: nextPinned,
        }
      : { title_ar: titleAr, title_en: titleEn };

    setEditSaving(true);
    setBusyKeys((prev) => ({ ...prev, [editModal.itemKey]: true }));
    try {
      const { error } = await supabase
        .from(editModal.tableName)
        .update(updatePayload)
        .eq(editModal.keyCol, editModal.itemKey);
      if (error) throw error;

      triggerSilentSync({ topic: 'all_users' });
      notify(
        editModal.supportsMostUsed
          ? 'تم تحديث بيانات الويدجيت ومزامنة التطبيقات فورياً'
          : 'تم تحديث الاسم ومزامنة التطبيقات فورياً',
        'success',
      );
      setEditModal(null);
      await onRefresh();
    } catch (err) {
      notify(`تعذر حفظ التعديلات: ${err.message}`, 'error');
    } finally {
      setEditSaving(false);
      setBusyKeys((prev) => ({ ...prev, [editModal.itemKey]: false }));
    }
  }

  async function updateDynamicWidget(id, patch) {
    setBusyKeys((prev) => ({ ...prev, [id]: true }));
    try {
      const { error } = await supabase
        .from('dynamic_widgets')
        .update(patch)
        .eq('id', id);
      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      await onRefresh();
    } catch (err) {
      notify(`تعذر تحديث الويدجيت الديناميكي: ${err.message}`, 'error');
    } finally {
      setBusyKeys((prev) => ({ ...prev, [id]: false }));
    }
  }

  function handleApplyTemplate(aspect = dynForm.aspect_ratio) {
    const tpl = buildJsonTemplate(aspect);
    setDynForm((prev) => ({
      ...prev,
      aspect_ratio: aspect,
      jsonText: JSON.stringify(tpl, null, 2),
    }));
    notify(`تم تطبيق قالب JSON جاهز لمقاس ${aspect}`, 'info');
  }

  function handleFormatJson() {
    if (!jsonValidation.valid) {
      notify('الـ JSON يحتوي على خطأ نحوي، يرجى تصحيحه أولاً', 'error');
      return;
    }
    setDynForm((prev) => ({
      ...prev,
      jsonText: JSON.stringify(jsonValidation.parsed, null, 2),
    }));
  }

  function startEditDynamic(dw) {
    setDynForm({
      id: dw.id,
      widget_key: dw.widget_key,
      title_ar: dw.title_ar,
      title_en: dw.title_en || '',
      category: dw.category || 'custom',
      aspect_ratio: dw.aspect_ratio || '2x2',
      is_pro: Boolean(dw.is_pro),
      is_new: Boolean(dw.is_new),
      is_visible: Boolean(dw.is_visible),
      target_audience: dw.target_audience || 'all',
      sort_order: dw.sort_order ?? 0,
      jsonText: JSON.stringify(dw.layout_json || {}, null, 2),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveDynamicWidget(e) {
    e.preventDefault();
    const cleanKey = dynForm.widget_key
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const titleAr = dynForm.title_ar.trim();

    if (!cleanKey || !titleAr) {
      notify('يرجى إدخال العنوان بالعربية ومعرّف الويدجيت (widget_key)', 'error');
      return;
    }
    if (!jsonValidation.valid) {
      notify(`خطأ في تنسيق JSON: ${jsonValidation.error}`, 'error');
      return;
    }

    setDynSaving(true);
    try {
      const payload = {
        widget_key: cleanKey,
        title_ar: titleAr,
        title_en: dynForm.title_en.trim() || null,
        category: dynForm.category.trim() || 'custom',
        aspect_ratio: dynForm.aspect_ratio,
        layout_json: jsonValidation.parsed,
        is_pro: dynForm.is_pro,
        is_new: dynForm.is_new,
        is_visible: dynForm.is_visible,
        target_audience: dynForm.target_audience,
        sort_order: Number(dynForm.sort_order) || 0,
      };

      const { error } = dynForm.id
        ? await supabase.from('dynamic_widgets').update(payload).eq('id', dynForm.id)
        : await supabase.from('dynamic_widgets').insert(payload);

      if (error) throw error;

      triggerSilentSync({ topic: 'all_users' });
      notify(
        dynForm.id
          ? 'تم تحديث ويدجيت JSON ومزامنة التطبيقات فورياً'
          : 'تم نشر ويدجيت JSON الجديد ومزامنة التطبيقات فورياً',
        'success',
      );
      setDynForm(INITIAL_DYN_FORM);
      await onRefresh();
    } catch (err) {
      notify(`تعذر الحفظ: ${err.message}`, 'error');
    } finally {
      setDynSaving(false);
    }
  }

  async function confirmDeleteDynamic() {
    if (!deleteDynTarget) return;
    setDeletingDyn(true);
    try {
      const { error } = await supabase
        .from('dynamic_widgets')
        .delete()
        .eq('id', deleteDynTarget.id);
      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      notify('تم حذف الويدجيت الديناميكي', 'success');
      if (dynForm.id === deleteDynTarget.id) setDynForm(INITIAL_DYN_FORM);
      setDeleteDynTarget(null);
      await onRefresh();
    } catch (err) {
      notify(`فشل الحذف: ${err.message}`, 'error');
    } finally {
      setDeletingDyn(false);
    }
  }

  return (
    <section>
      <div className="page-header">
        <div className="page-title-group">
          <h1>الويدجيت وأدوات العمق والثيمات</h1>
          <p>
            تحكم فردي في {widgets.length} ويدجيت أصلية، و{depthTools.length} أداة عمق، و{styleControls.length} ثيم وخط ومؤثر، وويدجيت JSON عن بُعد
          </p>
        </div>

        <div className="segmented">
          <button
            type="button"
            className={`segmented-btn${subTab === 'widgets' ? ' active' : ''}`}
            onClick={() => setSubTab('widgets')}
          >
            <LayoutGrid size={15} />
            الشاشة الرئيسية ({widgets.length})
          </button>
          <button
            type="button"
            className={`segmented-btn${subTab === 'depth' ? ' active' : ''}`}
            onClick={() => setSubTab('depth')}
          >
            <Layers size={15} />
            أدوات العمق ({depthTools.length})
          </button>
          <button
            type="button"
            className={`segmented-btn${subTab === 'styles' ? ' active' : ''}`}
            onClick={() => setSubTab('styles')}
          >
            <Palette size={15} />
            الثيمات والخطوط ({styleControls.length})
          </button>
          <button
            type="button"
            className={`segmented-btn${subTab === 'dynamic' ? ' active' : ''}`}
            onClick={() => setSubTab('dynamic')}
          >
            <Code2 size={15} />
            ويدجيت JSON (ديناميكي) ({dynamicWidgets.length})
          </button>
        </div>
      </div>

      {/* Search & Filter Panel for Home Widgets & Depth Tools */}
      {(subTab === 'widgets' || subTab === 'depth') && (
        <div className="glass-panel section-card" style={{ padding: 14 }}>
          <div className="form-grid cols-2" style={{ alignItems: 'center', marginBottom: subTab === 'widgets' ? 12 : 0 }}>
            <div className="input-with-icon">
              <span className="input-icon-right">
                <Search size={16} />
              </span>
              <input
                type="search"
                className="input"
                placeholder={
                  subTab === 'widgets'
                    ? quickReorderMode
                      ? 'ابحث للوصول السريع لويدجيت أثناء الترتيب...'
                      : 'ابحث باسم الويدجيت أو المعرّف (مثل analog_thuluth)...'
                    : 'ابحث باسم الأداة أو الساعة (مثل tool_magic_depth)...'
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {subTab === 'widgets' && quickReorderMode ? (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span className="field-hint" style={{ fontSize: '0.78rem' }}>
                  اسحب من <strong style={{ color: 'var(--text-primary)' }}>☰</strong> أو اكتب الموضع{' '}
                  <span className="mono">(1..{quickDraft.length})</span> أو اضغط{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>⏫</strong> للمقدمة
                </span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={quickSaving}
                  onClick={cancelQuickReorderMode}
                >
                  <ListOrdered size={15} />
                  ترتيب سريع (مفعّل)
                </button>
              </div>
            ) : (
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
                  {[
                    { id: 'all_filter', label: 'كل الجماهير' },
                    { id: 'all', label: 'الكل' },
                    { id: 'lab', label: 'مختبر' },
                    { id: 'dev', label: 'مطورين' },
                  ].map((aud) => (
                    <button
                      key={aud.id}
                      type="button"
                      className={`chip${audienceFilter === aud.id ? ' active' : ''}`}
                      onClick={() => setAudienceFilter(aud.id)}
                    >
                      {aud.label}
                    </button>
                  ))}
                </div>

                {subTab === 'widgets' && (
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    disabled={loading || sortedWidgets.length === 0}
                    onClick={enterQuickReorderMode}
                  >
                    <ListOrdered size={15} />
                    ترتيب سريع
                  </button>
                )}
              </div>
            )}
          </div>

          {subTab === 'widgets' && !quickReorderMode && (
            <div className="filter-strip" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={`chip${selectedCategory === 'all' && galleryView === 'grouped' ? ' active' : ''}`}
                onClick={() => {
                  setSelectedCategory('all');
                  setGalleryView('grouped');
                }}
              >
                {WIDGET_CATEGORY_META.all?.label || 'الكل'}
                <span className="chip-count">({widgets.length})</span>
              </button>
              <button
                type="button"
                className={`chip${selectedCategory === 'all' && galleryView === 'most_used' ? ' active' : ''}`}
                onClick={() => {
                  setSelectedCategory('all');
                  setGalleryView('most_used');
                }}
              >
                <Flame size={12} />
                الأكثر استخداماً
                <span className="chip-count">
                  ({pinnedMostUsedCount > 0 ? `${pinnedMostUsedCount} مثبّت` : 'Top 10'})
                </span>
              </button>
              <button
                type="button"
                className={`chip${selectedCategory === 'all' && galleryView === 'flat_order' ? ' active' : ''}`}
                onClick={() => {
                  setSelectedCategory('all');
                  setGalleryView('flat_order');
                }}
              >
                <ArrowUpDown size={12} />
                ترتيب المعرض الموحّد
                <span className="chip-count">({widgets.length})</span>
              </button>
              {['analog', 'digital_glass', 'dates', 'weather', 'apps', 'sports'].map((cat) => {
                const count = widgets.filter((w) => w.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`chip${selectedCategory === cat ? ' active' : ''}`}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setGalleryView('grouped');
                    }}
                  >
                    {cat === 'sports' && <Trophy size={12} />}
                    {WIDGET_CATEGORY_META[cat]?.label || cat}
                    <span className="chip-count">({count})</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 1: Native Home Widgets */}
      {subTab === 'widgets' &&
        (quickReorderMode ? (
          visibleQuickEntries.length === 0 ? (
            <div className="glass-panel empty-state">
              <div className="empty-icon">
                <LayoutGrid size={24} />
              </div>
              <strong>لا توجد ويدجيت مطابقة للبحث في وضع الترتيب السريع</strong>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSearchQuery('')}
              >
                عرض جميع الويدجيت ({quickDraft.length})
              </button>
            </div>
          ) : (
            <div style={{ paddingBottom: 96 }}>
              <div className="group-divider">
                <h2>
                  وضع الترتيب السريع للمعرض ({visibleQuickEntries.length}
                  {visibleQuickEntries.length !== quickDraft.length ? ` من ${quickDraft.length}` : ''})
                </h2>
                <span className="badge badge-neutral">
                  {quickChangedRows.length > 0
                    ? `${quickChangedRows.length} تعديل بانتظار الحفظ`
                    : 'ترتيب فوري بدون تأخير'}
                </span>
              </div>

              <div
                ref={quickListRef}
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              >
                {visibleQuickEntries.map(({ item, globalIndex }) => (
                  <QuickReorderRow
                    key={item.widget_key}
                    item={item}
                    position={globalIndex + 1}
                    totalCount={quickDraft.length}
                    globalIndex={globalIndex}
                    isDragging={draggingKey === item.widget_key}
                    isChanged={quickChangedKeys.has(item.widget_key)}
                    saving={quickSaving}
                    onMoveToTop={() => moveQuickItem(globalIndex, 0)}
                    onMoveToPosition={(targetPos) => moveQuickItem(globalIndex, targetPos - 1)}
                    onNudgeUp={() => moveQuickItem(globalIndex, globalIndex - 1)}
                    onNudgeDown={() => moveQuickItem(globalIndex, globalIndex + 1)}
                    onDragHandlePointerDown={handleQuickDragStart}
                  />
                ))}
              </div>
            </div>
          )
        ) : loading && widgets.length === 0 ? (
          <div className="glass-panel empty-state">
            <Loader2 size={28} className="spinner" />
            <span>جاري تحميل الإعدادات...</span>
          </div>
        ) : filteredWidgets.length === 0 ? (
          <div className="glass-panel empty-state">
            <div className="empty-icon">
              <LayoutGrid size={24} />
            </div>
            <strong>لا توجد ويدجيت مطابقة للبحث</strong>
          </div>
        ) : galleryView === 'most_used' && selectedCategory === 'all' ? (
          <div>
            <div className="group-divider">
              <h2>
                ترتيب قسم الأكثر استخداماً (المثبّت أولاً ثم أعلى استخدام)
              </h2>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span className="badge badge-amber">
                  <Star size={11} fill="currentColor" /> {pinnedMostUsedCount} مثبّت
                </span>
                <span className="badge badge-neutral">{mostUsedWidgets.length} ويدجيت</span>
              </div>
            </div>
            <div className="cards-grid cols-3">
              {mostUsedWidgets.map((w) => (
                <WidgetControlCard
                  key={w.widget_key}
                  itemKey={w.widget_key}
                  titleAr={w.title_ar}
                  titleEn={w.title_en}
                  category={w.category}
                  sizeLabel={WIDGET_SIZE_META[w.widget_key] || null}
                  sortOrder={w.sort_order}
                  isVisible={w.is_visible}
                  isPro={w.is_pro}
                  isNew={w.is_new}
                  targetAudience={w.target_audience}
                  busy={Boolean(busyKeys[w.widget_key])}
                  canMoveUp={false}
                  canMoveDown={false}
                  showOrderArrows={false}
                  showMostUsedControls
                  usageCount={w.usage_count ?? 0}
                  pinnedMostUsed={Boolean(w.pinned_most_used)}
                  mostUsedRank={
                    w.is_visible !== false ? (mostUsedRankMap.get(w.widget_key) ?? null) : null
                  }
                  onChangeSortOrder={(nextOrder) =>
                    updateItemSortOrder('widgets_config', 'widget_key', w.widget_key, nextOrder)
                  }
                  onTogglePinnedMostUsed={(nextPinned) =>
                    toggleWidgetPinnedMostUsed(w.widget_key, w.title_ar, nextPinned)
                  }
                  onChangeUsageCount={(nextCount) =>
                    updateWidgetUsageCount(w.widget_key, nextCount)
                  }
                  onEditTitles={() =>
                    openEditModal({
                      tableName: 'widgets_config',
                      keyCol: 'widget_key',
                      itemKey: w.widget_key,
                      titleAr: w.title_ar,
                      titleEn: w.title_en,
                      usageCount: w.usage_count ?? 0,
                      pinnedMostUsed: Boolean(w.pinned_most_used),
                      kindLabel: 'الويدجيت',
                    })
                  }
                  onPatch={(patch) => updateWidget(w.widget_key, patch)}
                />
              ))}
            </div>
          </div>
        ) : galleryView === 'flat_order' && selectedCategory === 'all' ? (
          <div>
            <div className="group-divider">
              <h2>ترتيب المعرض الموحّد (حسب sort_order تصاعدياً)</h2>
              <span className="badge badge-neutral">{filteredWidgets.length} ويدجيت</span>
            </div>
            <div className="cards-grid cols-3">
              {filteredWidgets.map((w, idx) => (
                <WidgetControlCard
                  key={w.widget_key}
                  itemKey={w.widget_key}
                  titleAr={w.title_ar}
                  titleEn={w.title_en}
                  category={w.category}
                  sizeLabel={WIDGET_SIZE_META[w.widget_key] || null}
                  sortOrder={w.sort_order}
                  isVisible={w.is_visible}
                  isPro={w.is_pro}
                  isNew={w.is_new}
                  targetAudience={w.target_audience}
                  busy={Boolean(busyKeys[w.widget_key])}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < filteredWidgets.length - 1}
                  showMostUsedControls
                  usageCount={w.usage_count ?? 0}
                  pinnedMostUsed={Boolean(w.pinned_most_used)}
                  onMoveUp={() =>
                    swapItemsOrder('widgets_config', 'widget_key', filteredWidgets, idx, 'up')
                  }
                  onMoveDown={() =>
                    swapItemsOrder('widgets_config', 'widget_key', filteredWidgets, idx, 'down')
                  }
                  onChangeSortOrder={(nextOrder) =>
                    updateItemSortOrder('widgets_config', 'widget_key', w.widget_key, nextOrder)
                  }
                  onTogglePinnedMostUsed={(nextPinned) =>
                    toggleWidgetPinnedMostUsed(w.widget_key, w.title_ar, nextPinned)
                  }
                  onChangeUsageCount={(nextCount) =>
                    updateWidgetUsageCount(w.widget_key, nextCount)
                  }
                  onEditTitles={() =>
                    openEditModal({
                      tableName: 'widgets_config',
                      keyCol: 'widget_key',
                      itemKey: w.widget_key,
                      titleAr: w.title_ar,
                      titleEn: w.title_en,
                      usageCount: w.usage_count ?? 0,
                      pinnedMostUsed: Boolean(w.pinned_most_used),
                      kindLabel: 'الويدجيت',
                    })
                  }
                  onPatch={(patch) => updateWidget(w.widget_key, patch)}
                />
              ))}
            </div>
          </div>
        ) : (
          groupedWidgets.map(([catKey, items]) => (
            <div key={catKey}>
              <div className="group-divider">
                <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  {catKey === 'sports' && <Trophy size={17} color="var(--emerald)" />}
                  {WIDGET_CATEGORY_META[catKey]?.label || catKey}
                  {WIDGET_CATEGORY_META[catKey]?.labelEn && (
                    <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                      ({WIDGET_CATEGORY_META[catKey].labelEn})
                    </span>
                  )}
                </h2>
                <span className="badge badge-neutral">{items.length} ويدجيت</span>
              </div>
              <div className="cards-grid cols-3">
                {items.map((w, idx) => (
                  <WidgetControlCard
                    key={w.widget_key}
                    itemKey={w.widget_key}
                    titleAr={w.title_ar}
                    titleEn={w.title_en}
                    category={w.category}
                    sizeLabel={WIDGET_SIZE_META[w.widget_key] || null}
                    sortOrder={w.sort_order}
                    isVisible={w.is_visible}
                    isPro={w.is_pro}
                    isNew={w.is_new}
                    targetAudience={w.target_audience}
                    busy={Boolean(busyKeys[w.widget_key])}
                    canMoveUp={idx > 0}
                    canMoveDown={idx < items.length - 1}
                    showMostUsedControls
                    usageCount={w.usage_count ?? 0}
                    pinnedMostUsed={Boolean(w.pinned_most_used)}
                    onMoveUp={() =>
                      swapItemsOrder('widgets_config', 'widget_key', items, idx, 'up')
                    }
                    onMoveDown={() =>
                      swapItemsOrder('widgets_config', 'widget_key', items, idx, 'down')
                    }
                    onChangeSortOrder={(nextOrder) =>
                      updateItemSortOrder('widgets_config', 'widget_key', w.widget_key, nextOrder)
                    }
                    onTogglePinnedMostUsed={(nextPinned) =>
                      toggleWidgetPinnedMostUsed(w.widget_key, w.title_ar, nextPinned)
                    }
                    onChangeUsageCount={(nextCount) =>
                      updateWidgetUsageCount(w.widget_key, nextCount)
                    }
                    onEditTitles={() =>
                      openEditModal({
                        tableName: 'widgets_config',
                        keyCol: 'widget_key',
                        itemKey: w.widget_key,
                        titleAr: w.title_ar,
                        titleEn: w.title_en,
                        usageCount: w.usage_count ?? 0,
                        pinnedMostUsed: Boolean(w.pinned_most_used),
                        kindLabel: 'الويدجيت',
                      })
                    }
                    onPatch={(patch) => updateWidget(w.widget_key, patch)}
                  />
                ))}
              </div>
            </div>
          ))
        ))}

      {/* Sub-tab 2: Depth Studio Clocks & Tools */}
      {subTab === 'depth' &&
        (groupedDepth.length === 0 ? (
          <div className="glass-panel empty-state">
            <div className="empty-icon">
              <Layers size={24} />
            </div>
            <strong>لا توجد أدوات عمق مطابقة للبحث</strong>
          </div>
        ) : (
          groupedDepth.map(([groupKey, items]) => (
            <div key={groupKey}>
              <div className="group-divider">
                <h2>{DEPTH_GROUP_META[groupKey]?.label || groupKey}</h2>
                <span className="badge badge-white">{items.length} عنصر</span>
              </div>
              <div className="cards-grid cols-3">
                {items.map((d, idx) => (
                  <WidgetControlCard
                    key={d.tool_key}
                    itemKey={d.tool_key}
                    titleAr={d.title_ar}
                    titleEn={d.title_en}
                    sortOrder={d.sort_order}
                    isVisible={d.is_visible}
                    isPro={d.is_pro}
                    isNew={d.is_new}
                    targetAudience={d.target_audience}
                    busy={Boolean(busyKeys[d.tool_key])}
                    canMoveUp={idx > 0}
                    canMoveDown={idx < items.length - 1}
                    onMoveUp={() =>
                      swapItemsOrder('depth_tools_config', 'tool_key', items, idx, 'up')
                    }
                    onMoveDown={() =>
                      swapItemsOrder('depth_tools_config', 'tool_key', items, idx, 'down')
                    }
                    onChangeSortOrder={(nextOrder) =>
                      updateItemSortOrder('depth_tools_config', 'tool_key', d.tool_key, nextOrder)
                    }
                    onEditTitles={() =>
                      openEditModal({
                        tableName: 'depth_tools_config',
                        keyCol: 'tool_key',
                        itemKey: d.tool_key,
                        titleAr: d.title_ar,
                        titleEn: d.title_en,
                        kindLabel: 'أداة العمق',
                      })
                    }
                    onPatch={(patch) => updateDepthTool(d.tool_key, patch)}
                  />
                ))}
              </div>
            </div>
          ))
        ))}

      {/* Sub-tab 3: Style Controls (Themes, Clock Digits, AR/EN Fonts, Glass Clocks) */}
      {subTab === 'styles' && (
        <StyleControlsTab
          styleControls={styleControls}
          loading={loading}
          onRefresh={onRefreshStyleControls || onRefresh}
          notify={notify}
        />
      )}

      {/* Sub-tab 4: Dynamic JSON Widgets Builder & Manager */}
      {subTab === 'dynamic' && (
        <>
          <form onSubmit={handleSaveDynamicWidget} className="glass-panel section-card">
            <div className="section-heading">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Code2 size={18} />
                {dynForm.id ? 'تعديل ويدجيت JSON ديناميكي' : 'إنشاء ويدجيت JSON ديناميكي جديد'}
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleApplyTemplate(dynForm.aspect_ratio)}
                >
                  <Wand2 size={14} />
                  قالب جاهز
                </button>
                {dynForm.id && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setDynForm(INITIAL_DYN_FORM)}
                  >
                    <X size={14} /> إلغاء التعديل
                  </button>
                )}
              </div>
            </div>

            <div className="form-grid cols-2" style={{ marginBottom: 14 }}>
              <div className="form-grid" style={{ gap: 12 }}>
                <div className="form-grid cols-2">
                  <div className="field">
                    <label className="field-label" htmlFor="dw-title-ar">
                      العنوان بالعربية *
                    </label>
                    <input
                      id="dw-title-ar"
                      className="input"
                      placeholder="مثال: ساعة زجاجية فورية"
                      value={dynForm.title_ar}
                      onChange={(e) => setDynForm((p) => ({ ...p, title_ar: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="dw-key">
                      المعرف (widget_key) *
                    </label>
                    <input
                      id="dw-key"
                      className="input mono"
                      placeholder="dyn_glass_clock_01"
                      value={dynForm.widget_key}
                      onChange={(e) => setDynForm((p) => ({ ...p, widget_key: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="form-grid cols-2">
                  <div className="field">
                    <label className="field-label" htmlFor="dw-title-en">
                      العنوان بالإنجليزية <span className="field-hint">(اختياري)</span>
                    </label>
                    <input
                      id="dw-title-en"
                      className="input ltr"
                      placeholder="Dynamic Glass Clock"
                      value={dynForm.title_en}
                      onChange={(e) => setDynForm((p) => ({ ...p, title_en: e.target.value }))}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="dw-sort">
                      ترتيب العرض
                    </label>
                    <input
                      id="dw-sort"
                      type="number"
                      className="input mono"
                      value={dynForm.sort_order}
                      onChange={(e) => setDynForm((p) => ({ ...p, sort_order: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-grid cols-2">
                  <div className="field">
                    <span className="field-label">الأبعاد (Aspect Ratio)</span>
                    <div className="segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
                      {ASPECT_OPTIONS.map((ar) => (
                        <button
                          key={ar}
                          type="button"
                          className={`segmented-btn mono${dynForm.aspect_ratio === ar ? ' active' : ''}`}
                          style={{ justifyContent: 'center' }}
                          onClick={() => setDynForm((p) => ({ ...p, aspect_ratio: ar }))}
                        >
                          {ar}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field">
                    <span className="field-label">الجمهور</span>
                    <div className="audience-mini">
                      {AUDIENCE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className={`audience-mini-btn${dynForm.target_audience === opt.value ? ` active-${opt.value}` : ''}`}
                          onClick={() => setDynForm((p) => ({ ...p, target_audience: opt.value }))}
                        >
                          {opt.shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  <div className="switch-row" style={{ flexDirection: 'column', alignItems: 'center', gap: 6, padding: '8px 6px' }}>
                    <span className="switch-title" style={{ fontSize: '0.75rem' }}>ظاهر</span>
                    <ToggleSwitch
                      checked={dynForm.is_visible}
                      tone="emerald"
                      onChange={(v) => setDynForm((p) => ({ ...p, is_visible: v }))}
                    />
                  </div>
                  <div className="switch-row" style={{ flexDirection: 'column', alignItems: 'center', gap: 6, padding: '8px 6px' }}>
                    <span className="switch-title" style={{ fontSize: '0.75rem' }}>Pro</span>
                    <ToggleSwitch
                      checked={dynForm.is_pro}
                      tone="amber"
                      onChange={(v) => setDynForm((p) => ({ ...p, is_pro: v }))}
                    />
                  </div>
                  <div className="switch-row" style={{ flexDirection: 'column', alignItems: 'center', gap: 6, padding: '8px 6px' }}>
                    <span className="switch-title" style={{ fontSize: '0.75rem' }}>جديد</span>
                    <ToggleSwitch
                      checked={dynForm.is_new}
                      tone="white"
                      onChange={(v) => setDynForm((p) => ({ ...p, is_new: v }))}
                    />
                  </div>
                </div>
              </div>

              {/* Live Miniature Preview Card */}
              <div className="field">
                <span className="field-label">
                  <span>معاينة مصغّرة مباشرة ({dynForm.aspect_ratio})</span>
                  <span className={`badge ${jsonValidation.valid ? 'badge-emerald' : 'badge-rose'}`}>
                    {jsonValidation.valid ? (
                      <>
                        <CheckCircle2 size={11} /> JSON صالح
                      </>
                    ) : (
                      <>
                        <AlertCircle size={11} /> خطأ JSON
                      </>
                    )}
                  </span>
                </span>
                <DynamicWidgetMiniPreview
                  layout={jsonValidation.parsed}
                  aspectRatio={dynForm.aspect_ratio}
                />
              </div>
            </div>

            {/* Monospace JSON Editor */}
            <div className="field" style={{ marginBottom: 14 }}>
              <div className="field-label">
                <span>محرر تصميم الويدجيت (layout_json)</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                  onClick={handleFormatJson}
                >
                  تنسيق JSON
                </button>
              </div>
              <textarea
                className={`json-editor${jsonValidation.valid ? '' : ' invalid'}`}
                spellCheck={false}
                value={dynForm.jsonText}
                onChange={(e) => setDynForm((p) => ({ ...p, jsonText: e.target.value }))}
              />
              {!jsonValidation.valid && (
                <div className="alert-banner alert-danger" style={{ padding: '7px 11px', fontSize: '0.76rem' }}>
                  <AlertCircle size={15} style={{ flexShrink: 0 }} />
                  <span className="mono">{jsonValidation.error}</span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={dynSaving || !jsonValidation.valid}
              >
                {dynForm.id ? <Save size={16} /> : <Plus size={16} />}
                {dynSaving
                  ? 'جاري الحفظ...'
                  : dynForm.id
                    ? 'حفظ التعديلات ومزامنة'
                    : 'نشر ويدجيت JSON'}
              </button>
            </div>
          </form>

          {/* List of Saved Dynamic JSON Widgets */}
          {dynamicWidgets.length === 0 ? (
            <div className="glass-panel empty-state">
              <div className="empty-icon">
                <Code2 size={24} />
              </div>
              <strong>لا توجد ويدجيت JSON ديناميكية منشورة بعد</strong>
              <span style={{ fontSize: '0.82rem' }}>
                اضغط على "قالب جاهز" أعلاه ثم نشر لإرسال أول ويدجيت ديناميكية للتطبيقات بدون تحديث APK.
              </span>
            </div>
          ) : (
            <div className="cards-grid cols-2">
              {dynamicWidgets.map((dw) => {
                const busy = Boolean(busyKeys[dw.id]);
                const aud = dw.target_audience || 'all';
                return (
                  <article key={dw.id} className="glass-panel widget-card">
                    <DynamicWidgetMiniPreview
                      layout={dw.layout_json}
                      aspectRatio={dw.aspect_ratio || '2x2'}
                    />

                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                          <strong style={{ fontSize: '0.96rem' }}>{dw.title_ar}</strong>
                          <span className="badge badge-neutral mono">{dw.aspect_ratio}</span>
                          {dw.is_pro && (
                            <span className="badge badge-amber">
                              <Crown size={11} /> Pro
                            </span>
                          )}
                          {dw.is_new && <span className="badge badge-white">جديد</span>}
                        </div>
                        <span className="widget-key-pill">{dw.widget_key}</span>
                      </div>

                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-icon"
                          style={{ width: 30, height: 30 }}
                          onClick={() => startEditDynamic(dw)}
                          title="تعديل JSON"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-icon"
                          style={{ width: 30, height: 30 }}
                          onClick={() => setDeleteDynTarget(dw)}
                          title="حذف"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                      <div className="switch-row" style={{ flexDirection: 'column', alignItems: 'center', gap: 6, padding: '7px 5px' }}>
                        <span className="switch-title" style={{ fontSize: '0.73rem' }}>الظهور</span>
                        <ToggleSwitch
                          checked={dw.is_visible}
                          disabled={busy}
                          tone="emerald"
                          onChange={() => updateDynamicWidget(dw.id, { is_visible: !dw.is_visible })}
                        />
                      </div>
                      <div className="switch-row" style={{ flexDirection: 'column', alignItems: 'center', gap: 6, padding: '7px 5px' }}>
                        <span className="switch-title" style={{ fontSize: '0.73rem' }}>Pro</span>
                        <ToggleSwitch
                          checked={dw.is_pro}
                          disabled={busy}
                          tone="amber"
                          onChange={() => updateDynamicWidget(dw.id, { is_pro: !dw.is_pro })}
                        />
                      </div>
                      <div className="switch-row" style={{ flexDirection: 'column', alignItems: 'center', gap: 6, padding: '7px 5px' }}>
                        <span className="switch-title" style={{ fontSize: '0.73rem' }}>جديد</span>
                        <ToggleSwitch
                          checked={dw.is_new}
                          disabled={busy}
                          tone="white"
                          onChange={() => updateDynamicWidget(dw.id, { is_new: !dw.is_new })}
                        />
                      </div>
                    </div>

                    <div className="audience-mini">
                      {AUDIENCE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={busy}
                          className={`audience-mini-btn${aud === opt.value ? ` active-${opt.value}` : ''}`}
                          onClick={() => updateDynamicWidget(dw.id, { target_audience: opt.value })}
                        >
                          {opt.shortLabel}
                        </button>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <ConfirmDialog
            open={Boolean(deleteDynTarget)}
            title="حذف ويدجيت JSON"
            message={`هل تريد حذف الويدجيت الديناميكي "${deleteDynTarget?.title_ar || ''}" نهائياً؟`}
            busy={deletingDyn}
            onConfirm={confirmDeleteDynamic}
            onCancel={() => setDeleteDynTarget(null)}
          />
        </>
      )}

      {/* Edit Display Titles Modal */}
      {editModal && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!editSaving) setEditModal(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && !editSaving) setEditModal(null);
          }}
        >
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`تعديل اسم ${editModal.kindLabel}`}
          >
            <div className="modal-head">
              <h2>
                {editModal.supportsMostUsed
                  ? `تعديل ${editModal.kindLabel} والأكثر استخداماً`
                  : `تعديل اسم ${editModal.kindLabel}`}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                disabled={editSaving}
                onClick={() => setEditModal(null)}
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEditTitles} className="form-grid" style={{ gap: 14 }}>
              <div>
                <span className="field-hint" style={{ display: 'block', marginBottom: 4 }}>
                  المعرّف البرمجي (للمطابقة مع التطبيق):
                </span>
                <span className="widget-key-pill">{editModal.itemKey}</span>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="edit-widget-title-ar">
                  الاسم بالعربية (title_ar) *
                </label>
                <input
                  id="edit-widget-title-ar"
                  className="input"
                  autoFocus
                  value={editModal.title_ar}
                  disabled={editSaving}
                  onChange={(e) =>
                    setEditModal((prev) => (prev ? { ...prev, title_ar: e.target.value } : prev))
                  }
                  placeholder="أدخل الاسم بالعربية"
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="edit-widget-title-en">
                  الاسم بالإنجليزية (title_en) *
                </label>
                <input
                  id="edit-widget-title-en"
                  className="input ltr"
                  value={editModal.title_en}
                  disabled={editSaving}
                  onChange={(e) =>
                    setEditModal((prev) => (prev ? { ...prev, title_en: e.target.value } : prev))
                  }
                  placeholder="Enter English title"
                  required
                />
              </div>

              {editModal.supportsMostUsed && (
                <>
                  <div className="field">
                    <label className="field-label" htmlFor="edit-widget-usage-count">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Flame size={14} color="var(--sky)" />
                        عدد الاستخدامات (usage_count)
                      </span>
                      <span className="field-hint">لتنظيم قائمة أفضل 10 في الأكثر استخداماً</span>
                    </label>
                    <input
                      id="edit-widget-usage-count"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      className="input mono"
                      value={editModal.usage_count}
                      disabled={editSaving}
                      onChange={(e) =>
                        setEditModal((prev) =>
                          prev ? { ...prev, usage_count: e.target.value } : prev,
                        )
                      }
                    />
                  </div>

                  <div className="switch-row">
                    <div className="switch-meta">
                      <span className="switch-title">
                        <Star
                          size={15}
                          color={editModal.pinned_most_used ? 'var(--amber)' : 'var(--text-muted)'}
                          fill={editModal.pinned_most_used ? 'currentColor' : 'none'}
                        />
                        تثبيت في الأكثر استخداماً (pinned_most_used)
                      </span>
                      <span className="switch-desc">
                        يثبّت الويدجيت في مقدمة قسم "الأكثر استخداماً" داخل معرض التطبيق
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(editModal.pinned_most_used)}
                      disabled={editSaving}
                      tone="amber"
                      onChange={(v) =>
                        setEditModal((prev) =>
                          prev ? { ...prev, pinned_most_used: v } : prev,
                        )
                      }
                      ariaLabel="تثبيت في الأكثر استخداماً"
                    />
                  </div>
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9, marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={editSaving}
                  onClick={() => setEditModal(null)}
                >
                  إلغاء
                </button>
                <button type="submit" className="btn btn-primary" disabled={editSaving}>
                  {editSaving ? (
                    <>
                      <Loader2 size={15} className="spinner" />
                      جاري الحفظ...
                    </>
                  ) : (
                    <>
                      <Save size={15} />
                      حفظ وتحديث التطبيق
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sticky Batch Save Bar for Quick Reorder Mode */}
      {subTab === 'widgets' && quickReorderMode && (
        <div className="bulk-action-bar" role="region" aria-label="شريط حفظ الترتيب السريع">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
            <span className="badge badge-white" style={{ padding: '5px 10px', fontSize: '0.76rem' }}>
              <ListOrdered size={13} />
              ترتيب سريع ({quickDraft.length})
            </span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {quickChangedRows.length > 0
                ? `${quickChangedRows.length} ويدجيت تغيّر موضعها — جاهز للحفظ دفعة واحدة`
                : 'اسحب ☰ أو اكتب رقم الموضع أو اضغط ⏫ ثم احفظ الترتيب'}
            </span>
          </div>

          <div className="bulk-action-bar-actions">
            {quickChangedRows.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={quickSaving}
                onClick={resetQuickReorderDraft}
              >
                <RotateCcw size={14} />
                تراجع عن الكل
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={quickSaving}
              onClick={cancelQuickReorderMode}
            >
              <X size={14} />
              إلغاء
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={quickSaving}
              onClick={handleSaveQuickOrder}
            >
              {quickSaving ? (
                <>
                  <Loader2 size={14} className="spinner" />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <Check size={14} />
                  حفظ الترتيب
                  {quickChangedRows.length > 0 ? ` (${quickChangedRows.length})` : ''}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
