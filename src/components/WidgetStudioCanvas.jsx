import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { DYNAMIC_ASPECT_OPTIONS } from '../lib/constants';
import {
  STUDIO_BUNDLED_FONTS,
  WALLPAPER_BACKDROPS,
  clamp01,
  clampRange,
  getBindingPreviewValue,
  resolvePreviewTokens,
} from '../lib/widgetStudioSchema';

const loadedGoogleFonts = new Set();
const loadedCloudFontFaces = new Map();

function ensureGoogleFontLoaded(fontId) {
  if (typeof document === 'undefined') return;
  const entry = STUDIO_BUNDLED_FONTS.find((f) => f.id === fontId);
  if (!entry || !entry.googleFamily || loadedGoogleFonts.has(entry.googleFamily)) return;
  loadedGoogleFonts.add(entry.googleFamily);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${entry.googleFamily}&display=swap`;
  document.head.appendChild(link);
}

function getCloudFontFamilyName(url) {
  let hash = 0;
  for (let i = 0; i < url.length; i += 1) {
    hash = (hash * 31 + url.charCodeAt(i)) | 0;
  }
  return `VitrifyCloudFont_${Math.abs(hash).toString(36)}`;
}

async function ensureCloudFontLoaded(url) {
  if (typeof window === 'undefined' || typeof FontFace === 'undefined' || !url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (loadedCloudFontFaces.has(trimmed)) return loadedCloudFontFaces.get(trimmed);
  const familyName = getCloudFontFamilyName(trimmed);
  try {
    const face = new FontFace(familyName, `url(${JSON.stringify(trimmed)})`);
    const loaded = await face.load();
    document.fonts.add(loaded);
    loadedCloudFontFaces.set(trimmed, familyName);
    return familyName;
  } catch {
    return null;
  }
}

function hexToRgba(hex, alpha = 1) {
  if (!hex || typeof hex !== 'string') return `rgba(30, 34, 42, ${alpha})`;
  if (hex.startsWith('rgb') || hex.startsWith('hsl')) return hex;
  const cleaned = hex.replace('#', '').trim();
  let r = 30;
  let g = 34;
  let b = 42;
  if (cleaned.length === 3) {
    r = parseInt(cleaned[0] + cleaned[0], 16);
    g = parseInt(cleaned[1] + cleaned[1], 16);
    b = parseInt(cleaned[2] + cleaned[2], 16);
  } else if (cleaned.length >= 6) {
    r = parseInt(cleaned.slice(0, 2), 16);
    g = parseInt(cleaned.slice(2, 4), 16);
    b = parseInt(cleaned.slice(4, 6), 16);
  }
  if (![r, g, b].every((n) => Number.isFinite(n))) {
    return `rgba(30, 34, 42, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function buildWidgetFrameStyles(bg, interactive) {
  const style = bg?.style || 'liquid_glass';
  const radius = Number.isFinite(Number(bg?.cornerRadius)) ? Number(bg.cornerRadius) : 28;
  const tintOpacity = Number.isFinite(Number(bg?.tintOpacity)) ? Number(bg.tintOpacity) : 0.25;
  const borderOpacity = Number.isFinite(Number(bg?.borderOpacity)) ? Number(bg.borderOpacity) : 0.34;
  const color = bg?.color || '#1E2330';
  const gradColors =
    Array.isArray(bg?.gradientColors) && bg.gradientColors.length >= 2
      ? bg.gradientColors
      : ['#2C3344', '#151821'];
  const angle = Number.isFinite(Number(bg?.gradientAngle)) ? Number(bg.gradientAngle) : 135;

  const specularRim =
    borderOpacity > 0
      ? [
          `inset 0 1px 0 rgba(255,255,255,${Math.min(0.85, borderOpacity * 1.45).toFixed(2)})`,
          `inset 1px 0 0 rgba(255,255,255,${Math.min(0.55, borderOpacity * 0.85).toFixed(2)})`,
          `inset -1px 0 0 rgba(255,255,255,${Math.min(0.45, borderOpacity * 0.65).toFixed(2)})`,
          `inset 0 -1px 0 rgba(255,255,255,${Math.min(0.6, borderOpacity * 0.95).toFixed(2)})`,
          '0 18px 40px rgba(0,0,0,0.42)',
        ].join(', ')
      : '0 14px 32px rgba(0,0,0,0.28)';

  const base = {
    borderRadius: `${radius}px`,
    border:
      style === 'transparent'
        ? interactive
          ? '1px dashed rgba(255,255,255,0.28)'
          : '1px solid transparent'
        : `1px solid rgba(255,255,255,${Math.max(0.06, borderOpacity * 0.72).toFixed(2)})`,
    boxShadow: style === 'transparent' ? 'none' : specularRim,
  };

  switch (style) {
    case 'liquid_glass':
      return {
        ...base,
        background: `linear-gradient(145deg, rgba(255,255,255,${(0.18 + tintOpacity * 0.16).toFixed(2)}) 0%, ${hexToRgba(color, Math.min(0.8, tintOpacity + 0.08))} 48%, rgba(255,255,255,${(0.08 + tintOpacity * 0.08).toFixed(2)}) 100%)`,
        backdropFilter: 'blur(22px) saturate(168%)',
        WebkitBackdropFilter: 'blur(22px) saturate(168%)',
      };
    case 'frosted_blur':
      return {
        ...base,
        background: `linear-gradient(160deg, rgba(255,255,255,0.16), ${hexToRgba(color, Math.min(0.86, tintOpacity + 0.14))})`,
        backdropFilter: 'blur(28px) saturate(135%)',
        WebkitBackdropFilter: 'blur(28px) saturate(135%)',
      };
    case 'clear_glass':
      return {
        ...base,
        background: `linear-gradient(135deg, rgba(255,255,255,${(0.14 + tintOpacity * 0.25).toFixed(2)}), rgba(255,255,255,${(0.03 + tintOpacity * 0.1).toFixed(2)}))`,
        backdropFilter: 'blur(12px) saturate(150%)',
        WebkitBackdropFilter: 'blur(12px) saturate(150%)',
      };
    case 'dark_glass':
      return {
        ...base,
        background: `linear-gradient(155deg, ${hexToRgba(color, Math.max(0.5, tintOpacity))}, rgba(8,10,14,${Math.min(0.92, tintOpacity + 0.16).toFixed(2)}))`,
        backdropFilter: 'blur(20px) saturate(130%)',
        WebkitBackdropFilter: 'blur(20px) saturate(130%)',
      };
    case 'light_glass':
      return {
        ...base,
        background: `linear-gradient(145deg, rgba(255,255,255,${Math.max(0.55, tintOpacity).toFixed(2)}), rgba(228,234,244,${Math.max(0.42, tintOpacity * 0.78).toFixed(2)}))`,
        backdropFilter: 'blur(22px) saturate(155%)',
        WebkitBackdropFilter: 'blur(22px) saturate(155%)',
      };
    case 'siri_glass':
      return {
        ...base,
        background: `linear-gradient(135deg, rgba(56,189,248,${(0.2 + tintOpacity * 0.32).toFixed(2)}) 0%, rgba(168,85,247,${(0.18 + tintOpacity * 0.3).toFixed(2)}) 50%, rgba(244,114,182,${(0.16 + tintOpacity * 0.28).toFixed(2)}) 100%), ${hexToRgba(color, Math.min(0.65, tintOpacity))}`,
        backdropFilter: 'blur(24px) saturate(190%)',
        WebkitBackdropFilter: 'blur(24px) saturate(190%)',
      };
    case 'crystal_glass':
      return {
        ...base,
        background: `linear-gradient(125deg, rgba(255,255,255,0.34) 0%, rgba(147,197,253,0.14) 36%, ${hexToRgba(color, Math.min(0.76, tintOpacity + 0.12))} 68%, rgba(255,255,255,0.22) 100%)`,
        backdropFilter: 'blur(18px) saturate(180%)',
        WebkitBackdropFilter: 'blur(18px) saturate(180%)',
      };
    case 'solid':
      return {
        ...base,
        background: color,
      };
    case 'gradient':
      return {
        ...base,
        background: `linear-gradient(${angle}deg, ${gradColors[0]}, ${gradColors[1]})`,
      };
    case 'transparent':
    default:
      return {
        ...base,
        background: 'transparent',
      };
  }
}

function AnalogClockSvg({ layer, now }) {
  const hours = (now.getHours() % 12) + now.getMinutes() / 60;
  const minutes = now.getMinutes() + now.getSeconds() / 60;
  const seconds = now.getSeconds();

  const hourAngle = hours * 30;
  const minuteAngle = minutes * 6;
  const secondAngle = seconds * 6;

  const dialColor = layer.dialColor || 'rgba(255,255,255,0.85)';
  const dialBgColor = layer.dialBgColor || 'rgba(255,255,255,0.06)';
  const hourColor = layer.hourHandColor || '#FFFFFF';
  const minuteColor = layer.minuteHandColor || '#E5E7EB';
  const secondColor = layer.secondHandColor || '#34D399';
  const centerColor = layer.centerDotColor || '#FFFFFF';
  const dialStyle = layer.dialStyle || 'ticks_12';
  const handStyle = layer.handStyle || 'modern_pill';

  const arabicNums = ['١٢', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '١٠', '١١'];
  const romanNums = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

  const hourWidth = handStyle === 'thin_needle' ? 2.2 : handStyle === 'modern_pill' ? 4.4 : 3.4;
  const minWidth = handStyle === 'thin_needle' ? 1.6 : handStyle === 'modern_pill' ? 3.2 : 2.5;
  const cap = handStyle === 'swiss_railway' ? 'butt' : 'round';

  return (
    <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', display: 'block' }}>
      {dialStyle !== 'none' && (
        <circle
          cx="50"
          cy="50"
          r="46"
          fill={dialBgColor}
          stroke={dialColor}
          strokeOpacity="0.24"
          strokeWidth="1.2"
        />
      )}

      {dialStyle === 'minimal' &&
        [0, 90, 180, 270].map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="8"
            x2="50"
            y2="16"
            stroke={dialColor}
            strokeWidth="2.4"
            strokeLinecap="round"
            transform={`rotate(${deg} 50 50)`}
          />
        ))}

      {dialStyle === 'ticks_12' &&
        Array.from({ length: 12 }).map((_, i) => (
          <line
            key={i}
            x1="50"
            y1="8"
            x2="50"
            y2={i % 3 === 0 ? '16.5' : '13'}
            stroke={dialColor}
            strokeOpacity={i % 3 === 0 ? 0.95 : 0.55}
            strokeWidth={i % 3 === 0 ? 2.4 : 1.5}
            strokeLinecap="round"
            transform={`rotate(${i * 30} 50 50)`}
          />
        ))}

      {dialStyle === 'ticks_60' &&
        Array.from({ length: 60 }).map((_, i) => (
          <line
            key={i}
            x1="50"
            y1="7.5"
            x2="50"
            y2={i % 5 === 0 ? '14.5' : '10.5'}
            stroke={dialColor}
            strokeOpacity={i % 5 === 0 ? 0.92 : 0.35}
            strokeWidth={i % 5 === 0 ? 1.9 : 0.85}
            strokeLinecap="round"
            transform={`rotate(${i * 6} 50 50)`}
          />
        ))}

      {dialStyle === 'dots' &&
        Array.from({ length: 12 }).map((_, i) => {
          const rad = ((i * 30 - 90) * Math.PI) / 180;
          const cx = 50 + Math.cos(rad) * 38;
          const cy = 50 + Math.sin(rad) * 38;
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={i % 3 === 0 ? 2.3 : 1.3}
              fill={dialColor}
              fillOpacity={i % 3 === 0 ? 0.95 : 0.55}
            />
          );
        })}

      {(dialStyle === 'arabic_numerals' || dialStyle === 'roman_numerals') &&
        (dialStyle === 'arabic_numerals' ? arabicNums : romanNums).map((label, i) => {
          const rad = ((i * 30 - 90) * Math.PI) / 180;
          const x = 50 + Math.cos(rad) * 35.5;
          const y = 50 + Math.sin(rad) * 35.5;
          return (
            <text
              key={i}
              x={x}
              y={y}
              fill={dialColor}
              fontSize={dialStyle === 'roman_numerals' ? '6.2' : '8.2'}
              fontWeight="700"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {label}
            </text>
          );
        })}

      {/* Hour hand */}
      <line
        x1="50"
        y1="52"
        x2="50"
        y2="25"
        stroke={hourColor}
        strokeWidth={hourWidth}
        strokeLinecap={cap}
        transform={`rotate(${hourAngle} 50 50)`}
      />

      {/* Minute hand */}
      <line
        x1="50"
        y1="53"
        x2="50"
        y2="16"
        stroke={minuteColor}
        strokeWidth={minWidth}
        strokeLinecap={cap}
        transform={`rotate(${minuteAngle} 50 50)`}
      />

      {/* Second hand */}
      {layer.showSeconds !== false && (
        <g transform={`rotate(${secondAngle} 50 50)`}>
          <line
            x1="50"
            y1="59"
            x2="50"
            y2="14"
            stroke={secondColor}
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          {handStyle === 'swiss_railway' && <circle cx="50" cy="18" r="2.6" fill={secondColor} />}
        </g>
      )}

      <circle cx="50" cy="50" r="3.4" fill={centerColor} />
      <circle cx="50" cy="50" r="1.4" fill={secondColor} />
    </svg>
  );
}

function WeatherIconSvg({ layer }) {
  const cond = layer.conditionPreview || 'partly_cloudy';
  const style = layer.iconStyle || 'glass_color';
  const primary = layer.color || '#FFFFFF';
  const accent = style === 'monochrome' ? primary : layer.accentColor || '#FBBF24';
  const strokeOnly = style === 'outline';
  const cloudFill = strokeOnly ? 'none' : primary;
  const cloudStroke = strokeOnly ? primary : 'rgba(255,255,255,0.45)';
  const sunFill = strokeOnly ? 'none' : accent;

  return (
    <svg viewBox="0 0 64 64" style={{ width: '100%', height: '100%', display: 'block' }}>
      {cond === 'sunny' && (
        <g>
          <circle cx="32" cy="32" r="13" fill={sunFill} stroke={accent} strokeWidth="2.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="32"
              y1="9"
              x2="32"
              y2="14"
              stroke={accent}
              strokeWidth="2.8"
              strokeLinecap="round"
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
        </g>
      )}

      {cond === 'partly_cloudy' && (
        <g>
          <circle cx="40" cy="23" r="10.5" fill={sunFill} stroke={accent} strokeWidth="2.2" />
          <path
            d="M19 46h25a10 10 0 0 0 1.4-19.9A13.5 13.5 0 0 0 19.6 28a9.5 9.5 0 0 0-.6 18z"
            fill={cloudFill}
            fillOpacity={strokeOnly ? 0 : 0.92}
            stroke={cloudStroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      )}

      {cond === 'cloudy' && (
        <path
          d="M16 44h31a10.5 10.5 0 0 0 1.6-20.9A14.5 14.5 0 0 0 21 24.5 10 10 0 0 0 16 44z"
          fill={cloudFill}
          fillOpacity={strokeOnly ? 0 : 0.92}
          stroke={cloudStroke}
          strokeWidth="2.2"
        />
      )}

      {cond === 'rain' && (
        <g>
          <path
            d="M17 38h29a9.5 9.5 0 0 0 1.5-18.9A13.2 13.2 0 0 0 22 20.5 9.2 9.2 0 0 0 17 38z"
            fill={cloudFill}
            fillOpacity={strokeOnly ? 0 : 0.9}
            stroke={cloudStroke}
            strokeWidth="2.1"
          />
          {[22, 32, 42].map((x) => (
            <line
              key={x}
              x1={x}
              y1="43"
              x2={x - 3}
              y2="52"
              stroke={style === 'monochrome' ? primary : '#38BDF8'}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          ))}
        </g>
      )}

      {cond === 'storm' && (
        <g>
          <path
            d="M17 37h29a9.5 9.5 0 0 0 1.5-18.9A13.2 13.2 0 0 0 22 19.5 9.2 9.2 0 0 0 17 37z"
            fill={cloudFill}
            fillOpacity={strokeOnly ? 0 : 0.9}
            stroke={cloudStroke}
            strokeWidth="2.1"
          />
          <polygon
            points="34,38 26,49 32,49 29,58 40,46 34,46"
            fill={accent}
          />
        </g>
      )}

      {cond === 'night_clear' && (
        <g>
          <path
            d="M39 14a18 18 0 1 0 13 30A15 15 0 0 1 39 14z"
            fill={strokeOnly ? 'none' : primary}
            stroke={primary}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle cx="46" cy="20" r="2.2" fill={accent} />
          <circle cx="52" cy="27" r="1.4" fill={accent} />
        </g>
      )}

      {cond === 'snow' && (
        <g>
          <path
            d="M17 38h29a9.5 9.5 0 0 0 1.5-18.9A13.2 13.2 0 0 0 22 20.5 9.2 9.2 0 0 0 17 38z"
            fill={cloudFill}
            fillOpacity={strokeOnly ? 0 : 0.9}
            stroke={cloudStroke}
            strokeWidth="2.1"
          />
          {[22, 32, 42].map((x) => (
            <circle
              key={x}
              cx={x}
              cy={x === 32 ? 49 : 46}
              r="2.4"
              fill={style === 'monochrome' ? primary : '#BAE6FD'}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

function getMaskStyle(maskShape, cornerRadius) {
  switch (maskShape) {
    case 'circle':
      return { borderRadius: '50%' };
    case 'rounded':
      return { borderRadius: `${cornerRadius ?? 16}px` };
    case 'squircle':
      return { borderRadius: '28%' };
    case 'arch':
      return { borderRadius: '999px 999px 14px 14px' };
    case 'heart':
      return {
        clipPath:
          'path("M 50 92 C 20 72 4 52 4 30 C 4 14 16 4 30 4 C 40 4 47 10 50 18 C 53 10 60 4 70 4 C 84 4 96 14 96 30 C 96 52 80 72 50 92 Z")',
        borderRadius: '18%',
      };
    case 'none':
    default:
      return { borderRadius: 0 };
  }
}

export function WidgetStudioCanvas({
  layout,
  aspectRatio = '4x2',
  backdropId = 'aurora',
  selectedLayerId = null,
  onSelectLayer,
  onUpdateLayer,
  interactive = true,
  compact = false,
  snapToGrid = false,
  previewMetrics = {},
}) {
  const widgetRef = useRef(null);
  const dragStateRef = useRef(null);
  const [now, setNow] = useState(() => new Date());
  const [canvasSize, setCanvasSize] = useState({ width: 320, height: 180 });
  const [cloudFontTick, setCloudFontTick] = useState(0);
  const [snapGuides, setSnapGuides] = useState({ xCenter: false, yCenter: false });

  // Live 1s ticking clock for interactive studio (slower 30s tick for compact cards)
  useEffect(() => {
    const intervalMs = compact ? 30000 : 1000;
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [compact]);

  // Measure actual rendered widget width so font sizes scale proportionally
  useEffect(() => {
    const el = widgetRef.current;
    if (!el) return undefined;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        setCanvasSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [aspectRatio, compact]);

  // Load any Google / Cloud fonts referenced by text layers
  const layers = useMemo(
    () => (Array.isArray(layout?.layers) ? layout.layers : []),
    [layout?.layers],
  );

  useEffect(() => {
    let active = true;
    layers.forEach((layer) => {
      if (layer?.type !== 'text') return;
      if (layer.fontId) ensureGoogleFontLoaded(layer.fontId);
      if (layer.fontUrl) {
        ensureCloudFontLoaded(layer.fontUrl).then((loadedFamily) => {
          if (active && loadedFamily) setCloudFontTick((t) => t + 1);
        });
      }
    });
    return () => {
      active = false;
    };
  }, [layers]);

  const aspectMeta =
    DYNAMIC_ASPECT_OPTIONS.find((opt) => opt.value === aspectRatio) || DYNAMIC_ASPECT_OPTIONS[1];
  const backdrop =
    WALLPAPER_BACKDROPS.find((b) => b.id === backdropId) || WALLPAPER_BACKDROPS[0];

  const widgetFrameStyle = useMemo(
    () => buildWidgetFrameStyles(layout?.background, interactive),
    [layout?.background, interactive],
  );

  // Font scaling relative to 320px canonical design width
  const fontScale = Math.max(0.38, canvasSize.width / 320);

  function snapVal(val, step = 0.05) {
    if (!snapToGrid) return val;
    return Math.round(val / step) * step;
  }

  function handlePointerDownLayer(e, layer, mode = 'move') {
    if (!interactive || !onUpdateLayer) return;
    e.stopPropagation();
    if (onSelectLayer) onSelectLayer(layer.id);

    const rect = widgetRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }

    dragStateRef.current = {
      pointerId: e.pointerId,
      layerId: layer.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
      origW: layer.w,
      origH: layer.h,
      rectW: rect.width,
      rectH: rect.height,
    };
  }

  function handlePointerMoveLayer(e) {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !onUpdateLayer) return;
    e.preventDefault();

    const dxNorm = (e.clientX - drag.startX) / drag.rectW;
    const dyNorm = (e.clientY - drag.startY) / drag.rectH;

    if (drag.mode === 'move') {
      let nextX = clamp01(drag.origX + dxNorm, drag.origX);
      let nextY = clamp01(drag.origY + dyNorm, drag.origY);

      nextX = Math.min(nextX, Math.max(0, 1 - drag.origW));
      nextY = Math.min(nextY, Math.max(0, 1 - drag.origH));

      nextX = snapVal(nextX);
      nextY = snapVal(nextY);

      const centerX = nextX + drag.origW / 2;
      const centerY = nextY + drag.origH / 2;
      const snapCenterX = Math.abs(centerX - 0.5) < 0.02;
      const snapCenterY = Math.abs(centerY - 0.5) < 0.02;

      if (snapCenterX) nextX = clamp01(0.5 - drag.origW / 2, nextX);
      if (snapCenterY) nextY = clamp01(0.5 - drag.origH / 2, nextY);

      setSnapGuides({ xCenter: snapCenterX, yCenter: snapCenterY });
      onUpdateLayer(drag.layerId, {
        x: Number(nextX.toFixed(3)),
        y: Number(nextY.toFixed(3)),
      });
    } else if (drag.mode === 'resize') {
      let nextW = clampRange(drag.origW + dxNorm, 0.06, 1 - drag.origX, drag.origW);
      let nextH = clampRange(drag.origH + dyNorm, 0.03, 1 - drag.origY, drag.origH);
      nextW = snapVal(nextW, 0.025);
      nextH = snapVal(nextH, 0.025);
      onUpdateLayer(drag.layerId, {
        w: Number(nextW.toFixed(3)),
        h: Number(nextH.toFixed(3)),
      });
    }
  }

  function handlePointerUpLayer(e) {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragStateRef.current = null;
    setSnapGuides({ xCenter: false, yCenter: false });
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }

  // Compute responsive widget maxWidth for the stage
  const stageMaxW = compact
    ? aspectRatio === '2x2'
      ? 148
      : aspectRatio === '4x4'
        ? 168
        : 248
    : aspectRatio === '2x2'
      ? 260
      : aspectRatio === '4x4'
        ? 330
        : 396;

  return (
    <div
      className={`studio-stage${compact ? ' compact' : ''}`}
      style={{ background: backdrop.background }}
      onClick={() => {
        if (interactive && onSelectLayer) onSelectLayer(null);
      }}
    >
      {/* Subtle decorative wallpaper sheen */}
      <div className="studio-stage-glow" aria-hidden="true" />

      {/* Widget Container (Always LTR coordinate frame so normalized x=0 is left edge matching Android Canvas!) */}
      <div
        ref={widgetRef}
        dir="ltr"
        className="studio-widget-frame"
        style={{
          ...widgetFrameStyle,
          width: '100%',
          maxWidth: `${stageMaxW}px`,
          aspectRatio: aspectMeta.ratio,
        }}
        onClick={(e) => {
          if (interactive && e.target === e.currentTarget && onSelectLayer) {
            onSelectLayer(null);
          }
        }}
      >
        {/* Optional subtle grid overlay when snapToGrid is enabled */}
        {interactive && snapToGrid && (
          <div className="studio-snap-grid" aria-hidden="true" />
        )}

        {/* Live center alignment guides during drag */}
        {interactive && snapGuides.xCenter && (
          <div className="studio-guide studio-guide-v" aria-hidden="true" />
        )}
        {interactive && snapGuides.yCenter && (
          <div className="studio-guide studio-guide-h" aria-hidden="true" />
        )}

        {/* Render Layers in Z-Order */}
        {layers.map((layer) => {
          if (!layer || layer.visible === false) return null;
          const isSelected = interactive && selectedLayerId === layer.id;

          let resolvedFontFamily = STUDIO_BUNDLED_FONTS[0].cssFamily;
          if (layer.type === 'text') {
            const bundled = STUDIO_BUNDLED_FONTS.find((f) => f.id === layer.fontId);
            if (bundled) resolvedFontFamily = bundled.cssFamily;
            if (layer.fontUrl && loadedCloudFontFaces.has(layer.fontUrl.trim())) {
              resolvedFontFamily = `'${loadedCloudFontFaces.get(layer.fontUrl.trim())}', ${resolvedFontFamily}`;
            }
          }

          const progressValue =
            layer.type === 'progress_ring' || layer.type === 'progress_bar'
              ? getBindingPreviewValue(layer.binding, now, previewMetrics)
              : 0;
          const progressPct = Math.round(progressValue * 100);

          return (
            <div
              key={`${layer.id}-${cloudFontTick}`}
              className={`studio-layer${interactive ? ' interactive' : ''}${isSelected ? ' selected' : ''}`}
              style={{
                left: `${(layer.x ?? 0) * 100}%`,
                top: `${(layer.y ?? 0) * 100}%`,
                width: `${(layer.w ?? 0.3) * 100}%`,
                height: `${(layer.h ?? 0.2) * 100}%`,
                opacity: layer.opacity ?? 1,
                transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
              }}
              onPointerDown={(e) => handlePointerDownLayer(e, layer, 'move')}
              onPointerMove={handlePointerMoveLayer}
              onPointerUp={handlePointerUpLayer}
              onPointerCancel={handlePointerUpLayer}
              onClick={(e) => {
                if (interactive) {
                  e.stopPropagation();
                  if (onSelectLayer) onSelectLayer(layer.id);
                }
              }}
            >
              {/* 1. TEXT LAYER */}
              {layer.type === 'text' && (
                <div
                  dir="auto"
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent:
                      layer.align === 'left'
                        ? 'flex-start'
                        : layer.align === 'center'
                          ? 'center'
                          : 'flex-end',
                    textAlign: layer.align || 'right',
                    fontFamily: resolvedFontFamily,
                    fontSize: `${Math.max(7, (layer.fontSize || 20) * fontScale)}px`,
                    fontWeight: layer.fontWeight || 700,
                    color: layer.color || '#FFFFFF',
                    letterSpacing: `${(layer.letterSpacing || 0) * fontScale}px`,
                    lineHeight: 1.15,
                    textShadow: layer.shadow
                      ? `0 ${Math.max(1, 2 * fontScale)}px ${(layer.shadowBlur ?? 8) * fontScale}px ${layer.shadowColor || 'rgba(0,0,0,0.45)'}`
                      : 'none',
                    overflow: 'hidden',
                    whiteSpace: (layer.maxLines || 1) <= 1 ? 'nowrap' : 'normal',
                    textOverflow: 'ellipsis',
                    userSelect: 'none',
                    pointerEvents: 'none',
                  }}
                >
                  <span
                    style={{
                      width: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: layer.maxLines || 1,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {resolvePreviewTokens(layer.text, now, previewMetrics)}
                  </span>
                </div>
              )}

              {/* 2. ANALOG CLOCK LAYER */}
              {layer.type === 'analog_clock' && (
                <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }}>
                  <AnalogClockSvg layer={layer} now={now} />
                </div>
              )}

              {/* 3. PROGRESS RING LAYER */}
              {layer.type === 'progress_ring' && (() => {
                const sw = Math.max(2, Math.min(20, Number(layer.strokeWidth) || 8));
                const r = 50 - sw / 2 - 2;
                const circ = 2 * Math.PI * r;
                const dashOffset = circ * (1 - progressValue);
                return (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      position: 'relative',
                      pointerEvents: 'none',
                    }}
                  >
                    <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', display: 'block' }}>
                      <circle
                        cx="50"
                        cy="50"
                        r={r}
                        fill="none"
                        stroke={layer.trackColor || 'rgba(255,255,255,0.16)'}
                        strokeWidth={sw}
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r={r}
                        fill="none"
                        stroke={layer.fillColor || '#34D399'}
                        strokeWidth={sw}
                        strokeLinecap={layer.lineCap === 'butt' ? 'butt' : 'round'}
                        strokeDasharray={circ}
                        strokeDashoffset={dashOffset}
                        transform={`rotate(${layer.startAngle ?? -90} 50 50)`}
                      />
                      {layer.showLabel !== false && (
                        <text
                          x="50"
                          y="51"
                          fill={layer.labelColor || '#FFFFFF'}
                          fontSize="21"
                          fontWeight="800"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontFamily="'Outfit', 'IBM Plex Sans Arabic', sans-serif"
                        >
                          {progressPct}%
                        </text>
                      )}
                    </svg>
                  </div>
                );
              })()}

              {/* 4. PROGRESS BAR LAYER */}
              {layer.type === 'progress_bar' && (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6 * fontScale,
                    direction: layer.direction === 'ltr' ? 'ltr' : 'rtl',
                    pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      flex: 1,
                      height: '100%',
                      minHeight: 4,
                      background: layer.trackColor || 'rgba(255,255,255,0.16)',
                      borderRadius: `${Math.min(999, (layer.cornerRadius ?? 999) * fontScale)}px`,
                      overflow: 'hidden',
                      position: 'relative',
                    }}
                  >
                    <div
                      style={{
                        width: `${progressPct}%`,
                        height: '100%',
                        background: layer.fillColor || '#38BDF8',
                        borderRadius: `${Math.min(999, (layer.cornerRadius ?? 999) * fontScale)}px`,
                        marginInlineStart: 0,
                      }}
                    />
                  </div>
                  {layer.showLabel && (
                    <span
                      style={{
                        fontSize: `${Math.max(8, 11 * fontScale)}px`,
                        fontWeight: 700,
                        color: layer.labelColor || '#FFFFFF',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {progressPct}%
                    </span>
                  )}
                </div>
              )}

              {/* 5. IMAGE / DECORATION PNG LAYER */}
              {layer.type === 'image' && (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    overflow: 'hidden',
                    position: 'relative',
                    pointerEvents: 'none',
                    ...getMaskStyle(layer.maskShape, (layer.cornerRadius ?? 16) * fontScale),
                  }}
                >
                  {layer.imageUrl ? (
                    layer.tintColor ? (
                      <div
                        style={{
                          width: '100%',
                          height: '100%',
                          backgroundColor: layer.tintColor,
                          WebkitMaskImage: `url(${layer.imageUrl})`,
                          maskImage: `url(${layer.imageUrl})`,
                          WebkitMaskRepeat: 'no-repeat',
                          maskRepeat: 'no-repeat',
                          WebkitMaskPosition: 'center',
                          maskPosition: 'center',
                          WebkitMaskSize: layer.fit === 'cover' ? 'cover' : layer.fit === 'fill' ? '100% 100%' : 'contain',
                          maskSize: layer.fit === 'cover' ? 'cover' : layer.fit === 'fill' ? '100% 100%' : 'contain',
                        }}
                      />
                    ) : (
                      <img
                        src={layer.imageUrl}
                        alt={layer.name || 'widget asset'}
                        draggable={false}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: layer.fit || 'contain',
                          display: 'block',
                        }}
                      />
                    )
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        border: '1px dashed rgba(255,255,255,0.38)',
                        background: 'rgba(255,255,255,0.08)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 3,
                        color: 'rgba(255,255,255,0.72)',
                        fontSize: `${Math.max(8, 10 * fontScale)}px`,
                      }}
                    >
                      <ImageIcon size={Math.max(12, Math.round(18 * fontScale))} />
                      {!compact && <span>PNG</span>}
                    </div>
                  )}
                </div>
              )}

              {/* 6. WEATHER ICON LAYER */}
              {layer.type === 'weather_icon' && (
                <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }}>
                  <WeatherIconSvg layer={layer} />
                </div>
              )}

              {/* 7. SHAPE / SUBCARD LAYER */}
              {layer.type === 'shape' && (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none',
                    background: layer.fillColor || 'rgba(255,255,255,0.12)',
                    border:
                      layer.shapeKind === 'line' || !(layer.borderWidth > 0)
                        ? 'none'
                        : `${layer.borderWidth}px solid ${layer.borderColor || 'rgba(255,255,255,0.24)'}`,
                    borderRadius:
                      layer.shapeKind === 'circle'
                        ? '50%'
                        : layer.shapeKind === 'pill' || layer.shapeKind === 'line'
                          ? '999px'
                          : `${(layer.cornerRadius ?? 16) * fontScale}px`,
                    backdropFilter:
                      layer.blur && (layer.shapeKind === 'subcard' || layer.shapeKind === 'pill' || layer.shapeKind === 'rect')
                        ? 'blur(10px)'
                        : undefined,
                    WebkitBackdropFilter:
                      layer.blur && (layer.shapeKind === 'subcard' || layer.shapeKind === 'pill' || layer.shapeKind === 'rect')
                        ? 'blur(10px)'
                        : undefined,
                  }}
                />
              )}

              {/* Touch-friendly Resize Handle on Selected Layer */}
              {isSelected && (
                <div
                  className="studio-resize-handle"
                  title="سحب لتغيير الحجم"
                  onPointerDown={(e) => handlePointerDownLayer(e, layer, 'resize')}
                  onPointerMove={handlePointerMoveLayer}
                  onPointerUp={handlePointerUpLayer}
                  onPointerCancel={handlePointerUpLayer}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
