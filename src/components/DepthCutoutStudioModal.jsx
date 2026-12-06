import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Sparkles,
  Mountain,
  Eraser,
  Paintbrush,
  Undo2,
  Redo2,
  RotateCcw,
  Clock,
  Layers,
  Grid,
  Check,
  Loader2,
  Upload,
  Sun,
  Moon,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import {
  formatFileSize,
  uploadLosslessToBucket,
  validateImageFile,
} from '../lib/imageUtils';
import { computeSkylineForegroundAlpha } from '../lib/skylineSegmentation';

const MAX_WORK_DIM = 1440;
const MAX_SKYLINE_DIM = 640;
const MAX_EXPORT_PIXELS = 16_000_000; // Safe canvas limit across desktop & mobile browsers
const MAX_UNDO_STEPS = 20;

let ortSingleThreadLocked = false;

function lockOrtSingleThreaded(ort) {
  if (!ort?.env?.wasm) return;
  ort.env.wasm.proxy = false;
  ort.env.wasm.numThreads = 1;
  if (ortSingleThreadLocked) return;
  try {
    const desc = Object.getOwnPropertyDescriptor(ort.env.wasm, 'numThreads');
    if (!desc || desc.configurable) {
      let val = 1;
      Object.defineProperty(ort.env.wasm, 'numThreads', {
        configurable: true,
        enumerable: true,
        get() {
          return val;
        },
        set() {
          // Force single-threaded browser WASM so static GitHub Pages works
          // without COOP/COEP SharedArrayBuffer headers.
          val = 1;
        },
      });
      ortSingleThreadLocked = true;
    }
  } catch {
    // Non-fatal: onnxruntime-web also falls back to 1 thread when !crossOriginIsolated
  }
}

function decodeBlobAsImage(blob) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('تعذر فك تشفير الصورة'));
    };
    img.src = objectUrl;
  });
}

async function loadImageCorsSafe(sourceFile, sourceUrl) {
  if (sourceFile instanceof Blob) {
    return decodeBlobAsImage(sourceFile);
  }
  const cleanUrl = String(sourceUrl || '').trim();
  if (!cleanUrl) {
    throw new Error('لا يوجد مصدر صورة صالح لفتح الاستوديو');
  }
  if (cleanUrl.startsWith('blob:') || cleanUrl.startsWith('data:')) {
    const resp = await fetch(cleanUrl);
    if (!resp.ok) throw new Error('تعذر قراءة الصورة المحلية');
    return decodeBlobAsImage(await resp.blob());
  }

  // Fetch as CORS blob first to bypass any cached non-CORS <img> response that could taint canvas
  try {
    const resp = await fetch(cleanUrl, { mode: 'cors', credentials: 'omit' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const blob = await resp.blob();
    return await decodeBlobAsImage(blob);
  } catch {
    // Fallback to crossOrigin image with cache-busting parameter
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () =>
        reject(
          new Error(
            'تعذر تحميل الصورة بسبب قيود CORS. يمكنك اختيار نسخة الصورة من جهازك مباشرة أدناه.',
          ),
        );
      const sep = cleanUrl.includes('?') ? '&' : '?';
      img.src = `${cleanUrl}${sep}_cutout_cors=${Date.now()}`;
    });
  }
}

function canvasToBlobAsync(canvas, mimeType = 'image/png', quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function formatAiProgress(key, current, total) {
  const k = String(key || '').toLowerCase();
  const hasRatio = Number.isFinite(current) && Number.isFinite(total) && total > 0;
  const pct = hasRatio ? Math.min(100, Math.max(0, Math.round((current / total) * 100))) : null;

  if (k.includes('fetch') && k.includes('wasm')) {
    return {
      label: 'جاري تحميل محرك WASM (أحادي المسار)...',
      percent: pct ?? 15,
    };
  }
  if (k.includes('fetch') && k.includes('model')) {
    return {
      label: 'جاري تحميل نموذج الذكاء الاصطناعي (يُخزّن مؤقتاً بالمتصفح)...',
      percent: pct ?? 35,
    };
  }
  if (k.includes('fetch')) {
    return {
      label: 'جاري تجهيز ملفات الذكاء الاصطناعي...',
      percent: pct ?? 20,
    };
  }
  if (k.includes('decode')) {
    return { label: 'جاري قراءة أبعاد الصورة...', percent: 62 };
  }
  if (k.includes('inference')) {
    return { label: 'جاري تحليل الصورة وعزل المقدمة بالذكاء الاصطناعي...', percent: 78 };
  }
  if (k.includes('mask')) {
    return { label: 'جاري بناء قناع الشفافية الدقيق...', percent: 90 };
  }
  if (k.includes('encode')) {
    return { label: 'جاري تجهيز طبقة العزل PNG...', percent: pct === 100 ? 99 : 95 };
  }
  return { label: 'جاري المعالجة...', percent: pct ?? 50 };
}

function extractAlphaBuffer(maskCanvas) {
  const ctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  const { width, height } = maskCanvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const out = new Uint8Array(width * height);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = data[i * 4 + 3];
  }
  return out;
}

function writeAlphaBuffer(maskCanvas, alphaBuf) {
  const ctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  const { width, height } = maskCanvas;
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;
  const len = Math.min(alphaBuf.length, width * height);
  for (let i = 0; i < len; i += 1) {
    const off = i * 4;
    data[off] = 255;
    data[off + 1] = 255;
    data[off + 2] = 255;
    data[off + 3] = alphaBuf[i];
  }
  ctx.putImageData(imgData, 0, 0);
}

function computeAlphaCoverage(alphaBuf) {
  if (!alphaBuf || alphaBuf.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < alphaBuf.length; i += 1) {
    sum += alphaBuf[i];
  }
  return (sum / (alphaBuf.length * 255)) * 100;
}

export function DepthCutoutStudioModal({
  open,
  sourceFile = null,
  sourceUrl = '',
  existingForegroundUrl = '',
  title = '',
  variant = 'day', // 'day' | 'night'
  onClose,
  onSaved,
  notify,
}) {
  // Optional local override if CORS blocked an external image URL or for builtin offline wallpapers
  const [localOverrideFile, setLocalOverrideFile] = useState(null);

  // Loading & dimensions
  const [loadingImage, setLoadingImage] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [nativeDims, setNativeDims] = useState({ width: 0, height: 0 });
  const [workDims, setWorkDims] = useState({ width: 0, height: 0 });
  const [hadInitialCutout, setHadInitialCutout] = useState(false);
  const [coveragePct, setCoveragePct] = useState(100);

  // AI Segmentation state
  const [aiModel, setAiModel] = useState('isnet_fp16'); // 'isnet_quint8' | 'isnet_fp16'
  const [aiRunning, setAiRunning] = useState(false);
  const [aiProgress, setAiProgress] = useState({ label: '', percent: 0 });

  // Skyline (CIE-LAB horizon flood) state
  const [skylineSensitivity, setSkylineSensitivity] = useState(30);
  const [ignoreWhiteClouds, setIgnoreWhiteClouds] = useState(true);
  const [skylineApplied, setSkylineApplied] = useState(false);

  // Preview toggles
  const [showClock, setShowClock] = useState(true);
  const [clockTopPct, setClockTopPct] = useState(21);
  const [showMaskOverlay, setShowMaskOverlay] = useState(false);
  const [showCheckerboardOnly, setShowCheckerboardOnly] = useState(false);

  // Brush tools
  const [tool, setTool] = useState('erase'); // 'erase' | 'restore'
  const [brushSize, setBrushSize] = useState(44); // in working-canvas px
  const [brushSoftness, setBrushSoftness] = useState(18); // 0..60 %

  // Undo / Redo counts (actual buffers stored in refs to avoid state cloning)
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);

  // Save/upload state
  const [saving, setSaving] = useState(false);
  const [saveStage, setSaveStage] = useState('');

  // Inline hint
  const [studioHint, setStudioHint] = useState('');

  // Live brush cursor state (screen coordinates inside stage frame)
  const [cursor, setCursor] = useState({ visible: false, x: 0, y: 0, diameterPx: 24 });

  // Canvas & buffer refs
  const stageFrameRef = useRef(null);
  const bgCanvasRef = useRef(null);
  const fgCanvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const origImgRef = useRef(null);
  const scaledOrigCanvasRef = useRef(null);
  const maskCanvasRef = useRef(null);
  const skylineSourceRef = useRef(null); // cached downscaled RGBA for ultra-fast sensitivity dragging
  const initialAlphaRef = useRef(null);
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const skylineUndoPushedRef = useRef(false);

  // Pointer painting refs
  const drawingRef = useRef({ active: false, pointerId: null, lastX: 0, lastY: 0 });
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Reset local override when modal closes or target changes
  useEffect(() => {
    if (!open) {
      setLocalOverrideFile(null);
      setLoadError('');
      setStudioHint('');
      setSkylineApplied(false);
      skylineUndoPushedRef.current = false;
    }
  }, [open, sourceFile, sourceUrl, variant]);

  const busy = aiRunning || saving || loadingImage;

  const sampleDateText = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(new Date());
    } catch {
      return 'الأحد، ٦ ديسمبر';
    }
  }, []);

  const syncHistoryCounts = useCallback(() => {
    setUndoCount(undoStackRef.current.length);
    setRedoCount(redoStackRef.current.length);
  }, []);

  const pushUndoSnapshot = useCallback(() => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas || maskCanvas.width === 0) return;
    const snap = extractAlphaBuffer(maskCanvas);
    undoStackRef.current.push(snap);
    if (undoStackRef.current.length > MAX_UNDO_STEPS) {
      undoStackRef.current.shift();
    }
    redoStackRef.current = [];
    syncHistoryCounts();
  }, [syncHistoryCounts]);

  const redrawForeground = useCallback(
    (overlayVisible = showMaskOverlay) => {
      const fgCanvas = fgCanvasRef.current;
      const overlayCanvas = overlayCanvasRef.current;
      const scaledOrig = scaledOrigCanvasRef.current;
      const maskCanvas = maskCanvasRef.current;
      if (!fgCanvas || !scaledOrig || !maskCanvas) return;

      const w = maskCanvas.width;
      const h = maskCanvas.height;
      const fgCtx = fgCanvas.getContext('2d');
      fgCtx.clearRect(0, 0, w, h);
      fgCtx.globalCompositeOperation = 'source-over';
      fgCtx.drawImage(scaledOrig, 0, 0);
      fgCtx.globalCompositeOperation = 'destination-in';
      fgCtx.drawImage(maskCanvas, 0, 0);
      fgCtx.globalCompositeOperation = 'source-over';

      if (overlayCanvas) {
        const oCtx = overlayCanvas.getContext('2d');
        oCtx.clearRect(0, 0, w, h);
        if (overlayVisible) {
          // Highlight foreground pixels in crisp translucent emerald
          oCtx.fillStyle = 'rgba(52, 211, 153, 0.36)';
          oCtx.fillRect(0, 0, w, h);
          oCtx.globalCompositeOperation = 'destination-in';
          oCtx.drawImage(maskCanvas, 0, 0);
          oCtx.globalCompositeOperation = 'source-over';
        }
      }
    },
    [showMaskOverlay],
  );

  // Refresh mask highlight layer whenever toggled
  useEffect(() => {
    if (workDims.width > 0) {
      redrawForeground(showMaskOverlay);
    }
  }, [showMaskOverlay, workDims.width, redrawForeground]);

  const recalcCoverage = useCallback(() => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas || maskCanvas.width === 0) return 0;
    const alpha = extractAlphaBuffer(maskCanvas);
    const pct = computeAlphaCoverage(alpha);
    setCoveragePct(pct);
    return pct;
  }, []);

  // Load wallpaper image (and existing foreground cutout alpha if provided)
  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;

    async function initStudio() {
      const effectiveFile = localOverrideFile || sourceFile;
      const effectiveUrl = localOverrideFile ? '' : sourceUrl;

      if (!effectiveFile && !effectiveUrl) {
        setLoadingImage(false);
        setNativeDims({ width: 0, height: 0 });
        setWorkDims({ width: 0, height: 0 });
        setLoadError('لا توجد صورة سحابية لهذه الخلفية. اختر نسخة الصورة من جهازك لبدء العزل.');
        return;
      }

      setLoadingImage(true);
      setLoadError('');
      setStudioHint('');
      setSkylineApplied(false);
      skylineUndoPushedRef.current = false;
      undoStackRef.current = [];
      redoStackRef.current = [];
      syncHistoryCounts();

      try {
        const img = await loadImageCorsSafe(effectiveFile, effectiveUrl);
        if (cancelled) return;

        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        if (!natW || !natH) {
          throw new Error('أبعاد الصورة غير صالحة');
        }

        const scale = Math.min(1, MAX_WORK_DIM / Math.max(natW, natH));
        const mw = Math.max(1, Math.round(natW * scale));
        const mh = Math.max(1, Math.round(natH * scale));

        origImgRef.current = img;

        // Offscreen working copy of original wallpaper
        const scaledOrig = document.createElement('canvas');
        scaledOrig.width = mw;
        scaledOrig.height = mh;
        const sCtx = scaledOrig.getContext('2d');
        sCtx.imageSmoothingEnabled = true;
        sCtx.imageSmoothingQuality = 'high';
        sCtx.drawImage(img, 0, 0, mw, mh);
        scaledOrigCanvasRef.current = scaledOrig;

        // Offscreen downscaled RGBA cache for instant Skyline sensitivity previews
        const skyScale = Math.min(1, MAX_SKYLINE_DIM / Math.max(mw, mh));
        const sw = Math.max(1, Math.round(mw * skyScale));
        const sh = Math.max(1, Math.round(mh * skyScale));
        const skyCanvas = document.createElement('canvas');
        skyCanvas.width = sw;
        skyCanvas.height = sh;
        const skyCtx = skyCanvas.getContext('2d', { willReadFrequently: true });
        skyCtx.imageSmoothingEnabled = true;
        skyCtx.imageSmoothingQuality = 'high';
        skyCtx.drawImage(scaledOrig, 0, 0, sw, sh);
        skylineSourceRef.current = {
          width: sw,
          height: sh,
          rgba: skyCtx.getImageData(0, 0, sw, sh).data,
        };

        // Offscreen mask canvas (white RGB, foreground opacity in alpha channel)
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = mw;
        maskCanvas.height = mh;
        const mCtx = maskCanvas.getContext('2d', { willReadFrequently: true });

        let loadedCutout = false;
        const cleanFg = String(existingForegroundUrl || '').trim();
        if (cleanFg) {
          try {
            const fgImg = await loadImageCorsSafe(null, cleanFg);
            if (!cancelled) {
              mCtx.clearRect(0, 0, mw, mh);
              mCtx.drawImage(fgImg, 0, 0, mw, mh);
              // Normalize mask RGB to white while preserving alpha channel
              const fgAlpha = extractAlphaBuffer(maskCanvas);
              writeAlphaBuffer(maskCanvas, fgAlpha);
              loadedCutout = true;
            }
          } catch {
            // Fall back cleanly to full opaque mask if existing cutout couldn't load
          }
        }

        if (!loadedCutout) {
          mCtx.fillStyle = '#ffffff';
          mCtx.fillRect(0, 0, mw, mh);
        }

        if (cancelled) return;

        maskCanvasRef.current = maskCanvas;
        const initAlpha = extractAlphaBuffer(maskCanvas);
        initialAlphaRef.current = initAlpha;
        setHadInitialCutout(loadedCutout);
        setCoveragePct(computeAlphaCoverage(initAlpha));

        // Suggest comfortable default brush size (~4.5% of short edge)
        setBrushSize(Math.max(12, Math.min(90, Math.round(Math.min(mw, mh) * 0.055))));

        setNativeDims({ width: natW, height: natH });
        setWorkDims({ width: mw, height: mh });

        if (loadedCutout) {
          setStudioHint('تم تحميل طبقة العزل الحالية — يمكنك تنقيحها مباشرة بالفرشاة أو إعادة العزل التلقائي.');
        } else {
          setStudioHint('اضغط "عزل تلقائي (AI)" للعناصر والأشخاص، أو "عزل جبال وأفق" للخلفيات الطبيعية، ثم نقّح بالفرشاة.');
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err.message || 'تعذر تحميل الصورة');
          setNativeDims({ width: 0, height: 0 });
          setWorkDims({ width: 0, height: 0 });
        }
      } finally {
        if (!cancelled) {
          setLoadingImage(false);
        }
      }
    }

    initStudio();
    return () => {
      cancelled = true;
    };
  }, [open, sourceFile, sourceUrl, existingForegroundUrl, localOverrideFile, syncHistoryCounts]);

  // Paint visible canvases right after workDims update mounts canvas dimensions
  useEffect(() => {
    if (!open || workDims.width === 0) return;
    const bgCanvas = bgCanvasRef.current;
    const scaledOrig = scaledOrigCanvasRef.current;
    if (bgCanvas && scaledOrig) {
      const bCtx = bgCanvas.getContext('2d');
      bCtx.clearRect(0, 0, workDims.width, workDims.height);
      bCtx.drawImage(scaledOrig, 0, 0);
    }
    redrawForeground(showMaskOverlay);
  }, [open, workDims, redrawForeground, showMaskOverlay]);

  // Undo / Redo / Reset handlers
  const handleUndo = useCallback(() => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas || undoStackRef.current.length === 0) return;
    const current = extractAlphaBuffer(maskCanvas);
    redoStackRef.current.push(current);
    const prev = undoStackRef.current.pop();
    writeAlphaBuffer(maskCanvas, prev);
    setCoveragePct(computeAlphaCoverage(prev));
    skylineUndoPushedRef.current = false;
    syncHistoryCounts();
    redrawForeground();
  }, [redrawForeground, syncHistoryCounts]);

  const handleRedo = useCallback(() => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas || redoStackRef.current.length === 0) return;
    const current = extractAlphaBuffer(maskCanvas);
    undoStackRef.current.push(current);
    const next = redoStackRef.current.pop();
    writeAlphaBuffer(maskCanvas, next);
    setCoveragePct(computeAlphaCoverage(next));
    skylineUndoPushedRef.current = false;
    syncHistoryCounts();
    redrawForeground();
  }, [redrawForeground, syncHistoryCounts]);

  const handleReset = useCallback(() => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas || !initialAlphaRef.current) return;
    pushUndoSnapshot();
    writeAlphaBuffer(maskCanvas, initialAlphaRef.current);
    setCoveragePct(computeAlphaCoverage(initialAlphaRef.current));
    setSkylineApplied(false);
    skylineUndoPushedRef.current = false;
    redrawForeground();
    setStudioHint(
      hadInitialCutout
        ? 'تمت إعادة القناع إلى طبقة العزل المحفوظة سابقاً.'
        : 'تمت إعادة ضبط القناع إلى كامل الصورة الأصلية.',
    );
  }, [hadInitialCutout, pushUndoSnapshot, redrawForeground]);

  const handleFillFull = useCallback(() => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas) return;
    pushUndoSnapshot();
    const mCtx = maskCanvas.getContext('2d');
    mCtx.globalCompositeOperation = 'source-over';
    mCtx.fillStyle = '#ffffff';
    mCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
    setCoveragePct(100);
    setSkylineApplied(false);
    skylineUndoPushedRef.current = false;
    redrawForeground();
  }, [pushUndoSnapshot, redrawForeground]);

  const handleClearMask = useCallback(() => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas) return;
    pushUndoSnapshot();
    const mCtx = maskCanvas.getContext('2d');
    mCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    setCoveragePct(0);
    setSkylineApplied(false);
    skylineUndoPushedRef.current = false;
    redrawForeground();
    setTool('restore');
    setStudioHint('تم مسح القناع بالكامل — استخدم فرشاة "إضافة" لرسم الأجزاء التي تغطي الساعة.');
  }, [pushUndoSnapshot, redrawForeground]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'Escape' && !busy) {
        onClose?.();
        return;
      }
      if (busy) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === '[') {
        setBrushSize((s) => Math.max(6, s - 8));
      } else if (e.key === ']') {
        setBrushSize((s) => Math.min(180, s + 8));
      } else if (e.key.toLowerCase() === 'e') {
        setTool('erase');
      } else if (e.key.toLowerCase() === 'b' || e.key.toLowerCase() === 'r') {
        setTool('restore');
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onClose, handleUndo, handleRedo]);

  // Run fast CIE-LAB Skyline / Horizon segmentation
  const applySkylineCutout = useCallback(
    (sens, ignoreClouds, { isLiveAdjust = false } = {}) => {
      const src = skylineSourceRef.current;
      const maskCanvas = maskCanvasRef.current;
      if (!src || !maskCanvas) return;

      if (!isLiveAdjust || !skylineUndoPushedRef.current) {
        pushUndoSnapshot();
        skylineUndoPushedRef.current = true;
      }

      const { alpha, foregroundRatio } = computeSkylineForegroundAlpha(
        src.rgba,
        src.width,
        src.height,
        {
          sensitivity: sens,
          ignoreWhiteClouds: ignoreClouds,
          maxSkyRatio: 0.86,
          featherRadius: 1,
        },
      );

      // Put alpha onto small temp canvas and smoothly upscale to maskCanvas
      const tmp = document.createElement('canvas');
      tmp.width = src.width;
      tmp.height = src.height;
      writeAlphaBuffer(tmp, alpha);

      const mCtx = maskCanvas.getContext('2d');
      mCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      mCtx.imageSmoothingEnabled = true;
      mCtx.imageSmoothingQuality = 'high';
      mCtx.globalCompositeOperation = 'source-over';
      mCtx.drawImage(tmp, 0, 0, maskCanvas.width, maskCanvas.height);

      const pct = foregroundRatio * 100;
      setCoveragePct(pct);
      setSkylineApplied(true);
      redrawForeground();

      if (pct < 2 || pct > 97) {
        setStudioHint(
          'الأفق غير واضح تماماً عند هذه الحساسية — حرّك شريط "حساسية الأفق" أو استخدم فرشاة التعديل.',
        );
      } else if (!isLiveAdjust) {
        setStudioHint(
          `تم عزل الأفق بنجاح (المقدمة ${Math.round(pct)}%) — حرّك "حساسية الأفق" أو نقّح الحواف بالفرشاة.`,
        );
      }
    },
    [pushUndoSnapshot, redrawForeground],
  );

  // Run single-threaded browser WASM AI segmentation via @imgly/background-removal
  async function handleRunAiSegmentation() {
    const scaledOrig = scaledOrigCanvasRef.current;
    const maskCanvas = maskCanvasRef.current;
    if (!scaledOrig || !maskCanvas || busy) return;

    setAiRunning(true);
    setAiProgress({ label: 'جاري تهيئة محرك WASM أحادي المسار...', percent: 6 });
    setStudioHint('');

    try {
      const inputBlob = await canvasToBlobAsync(scaledOrig, 'image/png');
      if (!inputBlob) throw new Error('تعذر تجهيز الصورة للمعالجة');

      // Ensure onnxruntime-web runs strictly single-threaded without COOP/COEP SharedArrayBuffer
      const ortMod = await import('onnxruntime-web');
      lockOrtSingleThreaded(ortMod.default || ortMod);

      const { removeBackground } = await import('@imgly/background-removal');

      const resultBlob = await removeBackground(inputBlob, {
        device: 'cpu',
        proxyToWorker: false,
        model: aiModel,
        fetchArgs: { mode: 'cors', credentials: 'omit' },
        output: { format: 'image/png', quality: 1 },
        progress: (key, current, total) => {
          if (!mountedRef.current) return;
          setAiProgress(formatAiProgress(key, current, total));
        },
      });

      if (!mountedRef.current) return;

      const cutoutImg = await decodeBlobAsImage(resultBlob);
      if (!mountedRef.current) return;

      pushUndoSnapshot();
      skylineUndoPushedRef.current = false;
      setSkylineApplied(false);

      const mCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
      mCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      mCtx.imageSmoothingEnabled = true;
      mCtx.imageSmoothingQuality = 'high';
      mCtx.globalCompositeOperation = 'source-over';
      mCtx.drawImage(cutoutImg, 0, 0, maskCanvas.width, maskCanvas.height);

      // Normalize RGB to pure white keeping exact AI alpha matte
      const aiAlpha = extractAlphaBuffer(maskCanvas);
      writeAlphaBuffer(maskCanvas, aiAlpha);

      const pct = computeAlphaCoverage(aiAlpha);
      setCoveragePct(pct);
      redrawForeground();

      if (pct < 1) {
        setStudioHint(
          'لم يعثر الذكاء الاصطناعي على عنصر بارز — جرّب زر "عزل جبال وأفق (Skyline)" للخلفيات الطبيعية.',
        );
        notify?.('العزل التلقائي فارغ تقريباً — جرّب "عزل جبال وأفق (Skyline)"', 'info');
      } else {
        setStudioHint(
          `اكتمل العزل التلقائي بالذكاء الاصطناعي (المقدمة ${Math.round(pct)}%) — يمكنك التنقيح بالفرشاة الآن.`,
        );
        notify?.('تم توليد طبقة العزل بالذكاء الاصطناعي بنجاح ✨', 'success');
      }
    } catch (err) {
      if (mountedRef.current) {
        const msg = err?.message || 'فشل تشغيل العزل التلقائي بالمتصفح';
        setStudioHint(`تعذر العزل التلقائي: ${msg}. يمكنك استخدام "عزل جبال وأفق" أو الفرشاة.`);
        notify?.(`تعذر العزل بالذكاء الاصطناعي: ${msg}`, 'error');
      }
    } finally {
      if (mountedRef.current) {
        setAiRunning(false);
        setAiProgress({ label: '', percent: 0 });
      }
    }
  }

  // Brush stamping helper on maskCanvas
  const paintSegment = useCallback(
    (x0, y0, x1, y1) => {
      const maskCanvas = maskCanvasRef.current;
      if (!maskCanvas) return;
      const ctx = maskCanvas.getContext('2d');
      const radius = Math.max(2, brushSize / 2);
      const isErase = tool === 'erase';

      ctx.save();
      ctx.globalCompositeOperation = isErase ? 'destination-out' : 'source-over';

      if (brushSoftness <= 2) {
        ctx.strokeStyle = 'rgba(255,255,255,1)';
        ctx.fillStyle = 'rgba(255,255,255,1)';
        ctx.lineWidth = radius * 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (Math.hypot(x1 - x0, y1 - y0) < 0.5) {
          ctx.beginPath();
          ctx.arc(x0, y0, radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      } else {
        const innerStop = Math.max(0.05, 1 - brushSoftness / 100);
        const dist = Math.hypot(x1 - x0, y1 - y0);
        const step = Math.max(1.5, radius * 0.24);
        const steps = Math.max(1, Math.ceil(dist / step));

        for (let i = 0; i <= steps; i += 1) {
          const t = steps === 0 ? 0 : i / steps;
          const cx = x0 + (x1 - x0) * t;
          const cy = y0 + (y1 - y0) * t;
          const grad = ctx.createRadialGradient(cx, cy, radius * innerStop, cx, cy, radius);
          grad.addColorStop(0, 'rgba(255,255,255,1)');
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      redrawForeground();
    },
    [brushSize, brushSoftness, tool, redrawForeground],
  );

  function pointerToCanvasCoords(e) {
    const frame = stageFrameRef.current;
    const maskCanvas = maskCanvasRef.current;
    if (!frame || !maskCanvas) return null;
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const scaleX = maskCanvas.width / rect.width;
    const scaleY = maskCanvas.height / rect.height;
    return {
      x: relX * scaleX,
      y: relY * scaleY,
      screenX: relX,
      screenY: relY,
      diameterPx: Math.max(6, (brushSize / maskCanvas.width) * rect.width),
    };
  }

  function handlePointerDown(e) {
    if (busy || workDims.width === 0) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const pt = pointerToCanvasCoords(e);
    if (!pt) return;

    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture error on older touch engines
    }

    pushUndoSnapshot();
    skylineUndoPushedRef.current = false;
    drawingRef.current = { active: true, pointerId: e.pointerId, lastX: pt.x, lastY: pt.y };
    setCursor({ visible: true, x: pt.screenX, y: pt.screenY, diameterPx: pt.diameterPx });
    paintSegment(pt.x, pt.y, pt.x, pt.y);
  }

  function handlePointerMove(e) {
    if (workDims.width === 0) return;
    const pt = pointerToCanvasCoords(e);
    if (!pt) return;

    setCursor({
      visible: e.pointerType !== 'touch' || drawingRef.current.active,
      x: pt.screenX,
      y: pt.screenY,
      diameterPx: pt.diameterPx,
    });

    if (!drawingRef.current.active || drawingRef.current.pointerId !== e.pointerId) return;
    e.preventDefault();
    paintSegment(drawingRef.current.lastX, drawingRef.current.lastY, pt.x, pt.y);
    drawingRef.current.lastX = pt.x;
    drawingRef.current.lastY = pt.y;
  }

  function finishStroke(e) {
    if (!drawingRef.current.active || drawingRef.current.pointerId !== e.pointerId) return;
    drawingRef.current.active = false;
    drawingRef.current.pointerId = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    if (e.pointerType === 'touch') {
      setCursor((c) => ({ ...c, visible: false }));
    }
    recalcCoverage();
  }

  function handlePickLocalFallback(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      notify?.(err, 'error');
      e.target.value = '';
      return;
    }
    setLocalOverrideFile(file);
    e.target.value = '';
  }

  // Export refined full-resolution transparent lossless PNG and upload to Supabase Storage
  async function handleSaveAndUpload() {
    const origImg = origImgRef.current;
    const maskCanvas = maskCanvasRef.current;
    if (!origImg || !maskCanvas || busy) return;

    const pct = recalcCoverage();
    if (pct < 0.05) {
      notify?.('طبقة العزل فارغة تماماً — أضف جزءاً من المقدمة أولاً أو شغّل العزل التلقائي', 'error');
      return;
    }
    if (pct > 99.85) {
      notify?.(
        'لم يتم إزالة أي خلفية بعد — شغّل "عزل تلقائي (AI)" أو "عزل جبال وأفق" أو امسح منطقة السماء بالفرشاة',
        'error',
      );
      return;
    }

    setSaving(true);
    setSaveStage('جاري تصدير PNG شفاف بالجودة الأصلية...');

    try {
      const natW = origImg.naturalWidth || origImg.width;
      const natH = origImg.naturalHeight || origImg.height;
      const pixelTotal = natW * natH;
      const exportScale =
        pixelTotal > MAX_EXPORT_PIXELS ? Math.sqrt(MAX_EXPORT_PIXELS / pixelTotal) : 1;

      const renderExportBlob = async (scaleFactor) => {
        const ew = Math.max(1, Math.round(natW * scaleFactor));
        const eh = Math.max(1, Math.round(natH * scaleFactor));
        const expCanvas = document.createElement('canvas');
        expCanvas.width = ew;
        expCanvas.height = eh;
        const eCtx = expCanvas.getContext('2d');
        if (!eCtx) return null;
        eCtx.imageSmoothingEnabled = true;
        eCtx.imageSmoothingQuality = 'high';
        eCtx.drawImage(origImg, 0, 0, ew, eh);
        eCtx.globalCompositeOperation = 'destination-in';
        eCtx.drawImage(maskCanvas, 0, 0, ew, eh);
        eCtx.globalCompositeOperation = 'source-over';
        return canvasToBlobAsync(expCanvas, 'image/png');
      };

      let pngBlob = await renderExportBlob(exportScale);
      if (!pngBlob) {
        // Fallback if a constrained mobile browser rejected full-res canvas encoding
        pngBlob = await renderExportBlob(Math.min(0.75, MAX_WORK_DIM / Math.max(natW, natH)));
      }
      if (!pngBlob) {
        throw new Error('تعذر توليد ملف PNG الشفاف من المتصفح');
      }

      setSaveStage(`جاري رفع طبقة العزل (${formatFileSize(pngBlob.size)})...`);
      const uploaded = await uploadLosslessToBucket(pngBlob, {
        folder: 'cutouts',
        ext: 'png',
        contentType: 'image/png',
      });

      setSaveStage('جاري الحفظ والمزامنة الفورية...');
      await onSaved?.({
        ...uploaded,
        variant,
      });

      if (mountedRef.current) {
        onClose?.();
      }
    } catch (err) {
      if (mountedRef.current) {
        notify?.(`فشل حفظ ورفع العزل: ${err?.message || 'خطأ غير معروف'}`, 'error');
      }
    } finally {
      if (mountedRef.current) {
        setSaving(false);
        setSaveStage('');
      }
    }
  }

  if (!open) return null;

  const isNight = variant === 'night';
  const aspectStyle =
    workDims.width > 0 && workDims.height > 0
      ? { '--img-ratio': String(workDims.width / workDims.height) }
      : { '--img-ratio': String(9 / 19.5) };

  return (
    <div
      className="modal-backdrop cutout-studio-backdrop"
      onClick={() => {
        if (!busy) onClose?.();
      }}
    >
      <div
        className="modal-box cutout-studio-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="استوديو العزل الذكي (Depth Cutout Studio)"
      >
        {/* Header */}
        <div className="cutout-studio-head">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '1.05rem' }}>
                <Sparkles size={18} color="var(--emerald)" />
                استوديو العزل الذكي
              </h2>
              <span className={`badge ${isNight ? 'badge-sky' : 'badge-amber'}`}>
                {isNight ? <Moon size={11} /> : <Sun size={11} />}
                {isNight ? 'طبقة الليل (night_foreground_url)' : 'طبقة النهار (foreground_url)'}
              </span>
              {nativeDims.width > 0 && (
                <span className="badge badge-neutral mono">
                  {nativeDims.width}×{nativeDims.height}
                </span>
              )}
            </div>
            {title && (
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                الخلفية: <strong style={{ color: 'var(--text-primary)' }}>{title}</strong>
              </span>
            )}
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-icon"
            disabled={busy}
            onClick={() => onClose?.()}
            aria-label="إغلاق استوديو العزل"
          >
            <X size={19} />
          </button>
        </div>

        {/* Body: Live Stage + Controls */}
        <div className="cutout-studio-body">
          {/* Interactive Layered Canvas Stage */}
          <div className="cutout-studio-stage-col">
            <div className="cutout-studio-stage-shell">
              {loadingImage ? (
                <div className="cutout-studio-placeholder">
                  <Loader2 size={30} className="spinner" />
                  <span>جاري تحميل الصورة داخل الاستوديو...</span>
                </div>
              ) : loadError ? (
                <div className="cutout-studio-placeholder">
                  <AlertCircle size={28} color="var(--rose)" />
                  <p style={{ margin: 0, maxWidth: 320, lineHeight: 1.6, fontSize: '0.84rem' }}>
                    {loadError}
                  </p>
                  <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      style={{ display: 'none' }}
                      onChange={handlePickLocalFallback}
                    />
                    <Upload size={14} /> اختيار صورة من الجهاز
                  </label>
                </div>
              ) : (
                <div
                  ref={stageFrameRef}
                  className={`cutout-studio-frame${showCheckerboardOnly ? ' checkerboard-only' : ''}`}
                  style={aspectStyle}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={finishStroke}
                  onPointerCancel={finishStroke}
                  onPointerLeave={() => {
                    if (!drawingRef.current.active) {
                      setCursor((c) => ({ ...c, visible: false }));
                    }
                  }}
                >
                  {/* Layer 1: Original wallpaper background */}
                  <canvas
                    ref={bgCanvasRef}
                    width={workDims.width}
                    height={workDims.height}
                    className="cutout-layer-canvas"
                    style={{ opacity: showCheckerboardOnly ? 0 : 1 }}
                  />

                  {/* Layer 2: Sample Depth Clock sandwiched BETWEEN background and foreground */}
                  {showClock && (
                    <div
                      className="cutout-depth-clock"
                      style={{ top: `${clockTopPct}%` }}
                      aria-hidden="true"
                    >
                      <div className="cutout-depth-clock-date">{sampleDateText}</div>
                      <div className="cutout-depth-clock-time">09:41</div>
                    </div>
                  )}

                  {/* Layer 3: Refined foreground cutout canvas (renders ON TOP of the clock!) */}
                  <canvas
                    ref={fgCanvasRef}
                    width={workDims.width}
                    height={workDims.height}
                    className="cutout-layer-canvas"
                  />

                  {/* Layer 4: Optional translucent mask highlight */}
                  <canvas
                    ref={overlayCanvasRef}
                    width={workDims.width}
                    height={workDims.height}
                    className="cutout-layer-canvas"
                    style={{ opacity: showMaskOverlay ? 1 : 0 }}
                  />

                  {/* AI Processing Overlay */}
                  {aiRunning && (
                    <div className="cutout-ai-veil">
                      <Loader2 size={28} className="spinner" color="var(--emerald)" />
                      <strong style={{ fontSize: '0.88rem' }}>{aiProgress.percent}%</strong>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textAlign: 'center', maxWidth: 260 }}>
                        {aiProgress.label}
                      </span>
                      <div className="cutout-progress-track">
                        <div
                          className="cutout-progress-fill"
                          style={{ width: `${Math.max(4, aiProgress.percent)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Live Brush Cursor Ring */}
                  {cursor.visible && !busy && (
                    <div
                      className={`cutout-brush-ring ${tool === 'erase' ? 'erase' : 'restore'}`}
                      style={{
                        left: `${cursor.x}px`,
                        top: `${cursor.y}px`,
                        width: `${cursor.diameterPx}px`,
                        height: `${cursor.diameterPx}px`,
                      }}
                    />
                  )}
                </div>
              )}
            </div>

            {studioHint && !loadError && (
              <div className="cutout-studio-hint">{studioHint}</div>
            )}
          </div>

          {/* Controls Sidebar */}
          <div className="cutout-studio-controls">
            {/* 1. Automatic Segmentation */}
            <div className="glass-subcard cutout-panel-card">
              <div className="cutout-panel-title">
                <Sparkles size={15} color="var(--emerald)" />
                <span>1. العزل التلقائي السريع</span>
              </div>

              <div className="segmented" style={{ marginBottom: 8 }}>
                <button
                  type="button"
                  disabled={busy}
                  className={`segmented-btn${aiModel === 'isnet_fp16' ? ' active' : ''}`}
                  onClick={() => setAiModel('isnet_fp16')}
                  style={{ fontSize: '0.75rem', padding: '6px 8px' }}
                >
                  دقة عالية (FP16)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className={`segmented-btn${aiModel === 'isnet_quint8' ? ' active' : ''}`}
                  onClick={() => setAiModel('isnet_quint8')}
                  style={{ fontSize: '0.75rem', padding: '6px 8px' }}
                >
                  سريع وخفيف (INT8)
                </button>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-block"
                disabled={busy || workDims.width === 0}
                onClick={handleRunAiSegmentation}
                style={{ marginBottom: 10 }}
              >
                {aiRunning ? (
                  <>
                    <Loader2 size={15} className="spinner" />
                    جاري العزل ({aiProgress.percent}%)...
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    عزل تلقائي بالذكاء الاصطناعي (AI)
                  </>
                )}
              </button>

              {aiRunning && (
                <div style={{ marginBottom: 10 }}>
                  <div className="cutout-progress-track" style={{ width: '100%' }}>
                    <div
                      className="cutout-progress-fill"
                      style={{ width: `${Math.max(4, aiProgress.percent)}%` }}
                    />
                  </div>
                  <div className="field-hint" style={{ marginTop: 4, textAlign: 'center' }}>
                    {aiProgress.label}
                  </div>
                </div>
              )}

              <div className="cutout-divider" />

              <button
                type="button"
                className="btn btn-secondary btn-block"
                disabled={busy || workDims.width === 0}
                onClick={() =>
                  applySkylineCutout(skylineSensitivity, ignoreWhiteClouds, {
                    isLiveAdjust: false,
                  })
                }
              >
                <Mountain size={15} color="var(--sky)" />
                عزل جبال وأفق (Skyline)
              </button>

              <div className="cutout-slider-row" style={{ marginTop: 9 }}>
                <div className="cutout-slider-head">
                  <span>حساسية الأفق (CIE-LAB)</span>
                  <span className="mono">{skylineSensitivity}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={65}
                  step={1}
                  value={skylineSensitivity}
                  disabled={busy || workDims.width === 0}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setSkylineSensitivity(next);
                    if (skylineApplied) {
                      applySkylineCutout(next, ignoreWhiteClouds, { isLiveAdjust: true });
                    }
                  }}
                />
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  fontSize: '0.76rem',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  marginTop: 6,
                }}
              >
                <input
                  type="checkbox"
                  checked={ignoreWhiteClouds}
                  disabled={busy || workDims.width === 0}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setIgnoreWhiteClouds(next);
                    if (skylineApplied) {
                      applySkylineCutout(skylineSensitivity, next, { isLiveAdjust: true });
                    }
                  }}
                />
                تجاهل السحب البيضاء الساطعة داخل السماء
              </label>
            </div>

            {/* 2. Interactive Refinement Brush */}
            <div className="glass-subcard cutout-panel-card">
              <div className="cutout-panel-title">
                <Paintbrush size={15} color="var(--amber)" />
                <span>2. فرشاة التنقيح اليدوي</span>
              </div>

              <div className="segmented" style={{ marginBottom: 10 }}>
                <button
                  type="button"
                  disabled={busy}
                  className={`segmented-btn${tool === 'erase' ? ' active' : ''}`}
                  onClick={() => setTool('erase')}
                >
                  <Eraser size={14} />
                  مسح (إظهار الساعة)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className={`segmented-btn${tool === 'restore' ? ' active' : ''}`}
                  onClick={() => setTool('restore')}
                >
                  <Paintbrush size={14} />
                  إضافة (تغطية الساعة)
                </button>
              </div>

              <div className="cutout-slider-row">
                <div className="cutout-slider-head">
                  <span>حجم الفرشاة</span>
                  <span className="mono">{brushSize}px</span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={180}
                  step={2}
                  value={brushSize}
                  disabled={busy}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                />
              </div>

              <div className="cutout-slider-row" style={{ marginTop: 8 }}>
                <div className="cutout-slider-head">
                  <span>نعومة الحافة</span>
                  <span className="mono">{brushSoftness}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={2}
                  value={brushSoftness}
                  disabled={busy}
                  onChange={(e) => setBrushSoftness(Number(e.target.value))}
                />
              </div>

              <div className="cutout-btn-grid" style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy || undoCount === 0}
                  onClick={handleUndo}
                  title="تراجع (Ctrl+Z)"
                >
                  <Undo2 size={14} />
                  تراجع {undoCount > 0 ? `(${undoCount})` : ''}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy || redoCount === 0}
                  onClick={handleRedo}
                  title="إعادة (Ctrl+Shift+Z)"
                >
                  <Redo2 size={14} />
                  إعادة {redoCount > 0 ? `(${redoCount})` : ''}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy || workDims.width === 0}
                  onClick={handleReset}
                >
                  <RotateCcw size={14} />
                  إعادة ضبط
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={busy || workDims.width === 0}
                  onClick={handleClearMask}
                  title="مسح القناع بالكامل للرسم من الصفر"
                >
                  <Trash2 size={14} />
                  تفريغ الكل
                </button>
              </div>
              {hadInitialCutout && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-block"
                  style={{ marginTop: 6, fontSize: '0.73rem' }}
                  disabled={busy || workDims.width === 0}
                  onClick={handleFillFull}
                >
                  استعادة كامل الصورة (بدون عزل)
                </button>
              )}
            </div>

            {/* 3. Live Preview Controls */}
            <div className="glass-subcard cutout-panel-card">
              <div className="cutout-panel-title">
                <Clock size={15} color="var(--sky)" />
                <span>3. خيارات المعاينة المباشرة</span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <button
                  type="button"
                  className={`quick-toggle-pill${showClock ? ' active-white' : ''}`}
                  onClick={() => setShowClock((v) => !v)}
                >
                  <Clock size={12} /> ساعة العمق
                </button>
                <button
                  type="button"
                  className={`quick-toggle-pill${showMaskOverlay ? ' active-emerald' : ''}`}
                  onClick={() => setShowMaskOverlay((v) => !v)}
                >
                  <Layers size={12} /> تظليل القناع
                </button>
                <button
                  type="button"
                  className={`quick-toggle-pill${showCheckerboardOnly ? ' active-amber' : ''}`}
                  onClick={() => setShowCheckerboardOnly((v) => !v)}
                >
                  <Grid size={12} /> شفافية PNG فقط
                </button>
              </div>

              {showClock && (
                <div className="cutout-slider-row" style={{ marginTop: 10 }}>
                  <div className="cutout-slider-head">
                    <span>موضع الساعة الرأسي</span>
                    <span className="mono">{clockTopPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={64}
                    step={1}
                    value={clockTopPct}
                    onChange={(e) => setClockTopPct(Number(e.target.value))}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="cutout-studio-foot">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
            {workDims.width > 0 ? (
              <>
                <span className="badge badge-neutral mono">
                  المقدمة: {Math.round(coveragePct)}%
                </span>
                <span>
                  تصدير PNG شفاف بدون ضغط ({nativeDims.width}×{nativeDims.height})
                </span>
              </>
            ) : (
              <span>بانتظار تحميل الصورة...</span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => onClose?.()}
            >
              إلغاء
            </button>
            <button
              type="button"
              className="btn btn-emerald"
              disabled={busy || workDims.width === 0}
              onClick={handleSaveAndUpload}
              style={{ fontWeight: 700 }}
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="spinner" />
                  {saveStage || 'جاري الرفع...'}
                </>
              ) : (
                <>
                  <Check size={15} />
                  حفظ ورفع العزل ✓
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
