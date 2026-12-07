import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  FolderKanban,
  Upload,
  Crown,
  Sparkles,
  Star,
  Eye,
  EyeOff,
  Trash2,
  Sun,
  Moon,
  Layers,
  Image as ImageIcon,
  Download,
  Search,
  X,
  Loader2,
  Check,
  Link2,
  HardDrive,
  RotateCcw,
  Pencil,
  Save,
  Scissors,
  Paintbrush,
  Palette,
  Mountain,
  Tag,
} from 'lucide-react';
import { supabase, triggerSilentSync, WALLPAPERS_BUCKET } from '../lib/supabase';
import {
  validateImageFile,
  getExtensionFromFile,
  formatFileSize,
  generateThumbnailBlob,
  extractStoragePath,
  deriveBadgeType,
  generateUniqueId,
} from '../lib/imageUtils';
import { slugifyCategory } from '../lib/formatters';
import { AUDIENCE_OPTIONS, getAudienceBadge } from '../lib/constants';
import { ToggleSwitch } from './ToggleSwitch';
import { ConfirmDialog } from './ConfirmDialog';
import { LosslessImagePickerField } from './LosslessImagePickerField';
import { DepthCutoutStudioModal } from './DepthCutoutStudioModal';

const WALLPAPER_TYPES = [
  { value: 'depth', label: 'عمق Depth', icon: Layers },
  { value: 'dual_day_night', label: 'نهار وليل Dual', icon: Sun },
  { value: 'depth_dual_day_night', label: 'عمق + نهار وليل', icon: Layers },
  { value: 'standard', label: 'عادية Standard', icon: ImageIcon },
];

const GALLERY_MOOD_TAGS = [
  { slug: 'dark', labelAr: 'داكنة', labelEn: 'Dark', tone: 'neutral', icon: Moon },
  { slug: 'light', labelAr: 'فاتحة', labelEn: 'Light', tone: 'white', icon: Sun },
  { slug: 'colorful', labelAr: 'ملونة', labelEn: 'Colorful', tone: 'amber', icon: Palette },
  { slug: 'nature', labelAr: 'طبيعة', labelEn: 'Nature', tone: 'emerald', icon: Mountain },
];

const MOOD_TAG_MAP = Object.fromEntries(GALLERY_MOOD_TAGS.map((t) => [t.slug, t]));

const hasNightVariant = (type) => type === 'dual_day_night' || type === 'depth_dual_day_night';
const hasDepthSupport = (type) => type === 'depth' || type === 'depth_dual_day_night';

const INITIAL_FORM = {
  title_ar: '',
  title_en: '',
  category_slug: 'dark',
  wallpaper_type: 'depth',
  target_audience: 'all',
  sort_order: 0,
  is_new: true,
  is_exclusive: false,
  is_pro: false,
  is_active: true,
  supports_auto_day_night: true,
  allow_user_cutout_edit: false,
  foreground_url: '',
  night_foreground_url: '',
};

async function removeCutoutPathsQuietly(paths) {
  const unique = Array.from(
    new Set((paths || []).filter((p) => typeof p === 'string' && p.startsWith('cutouts/'))),
  );
  if (unique.length === 0) return;
  try {
    await supabase.storage.from(WALLPAPERS_BUCKET).remove(unique);
  } catch {
    // Non-fatal cleanup error
  }
}

function isHttpUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

export function WallpapersTab({
  wallpapers,
  categories,
  loading,
  onRefresh,
  notify,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);

  // Filters: primary pills ('all' | 'builtin' | 'cloud' | 'hidden' | 'pro')
  const [primaryFilter, setPrimaryFilter] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedAudience, setSelectedAudience] = useState('all_filter');
  const [searchQuery, setSearchQuery] = useState('');

  // Upload form state
  const [form, setForm] = useState(INITIAL_FORM);
  const [dayFile, setDayFile] = useState(null);
  const [dayPreview, setDayPreview] = useState('');
  const [nightFile, setNightFile] = useState(null);
  const [nightPreview, setNightPreview] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState('');
  const [fgUploading, setFgUploading] = useState(false);
  const [nightFgUploading, setNightFgUploading] = useState(false);
  const addCutoutPathsRef = useRef([]);

  // Edit wallpaper modal state
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editFgUploading, setEditFgUploading] = useState(false);
  const [editNightFgUploading, setEditNightFgUploading] = useState(false);
  const editCutoutPathsRef = useRef([]);

  // In-browser Depth Cutout Studio modal state
  // { mode: 'add' | 'edit' | 'card', variant: 'day' | 'night', wallpaper?: object, sourceFile?: File, sourceUrl?: string, existingForegroundUrl?: string, title?: string }
  const [cutoutStudio, setCutoutStudio] = useState(null);

  // Card states
  const [busyCardIds, setBusyCardIds] = useState({});
  const [nightPreviewMap, setNightPreviewMap] = useState({});
  const [copiedId, setCopiedId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Category modal state
  const [catNameAr, setCatNameAr] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catSortOrder, setCatSortOrder] = useState(10);
  const [catSaving, setCatSaving] = useState(false);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState(null);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.slug === form.category_slug)) {
      setForm((prev) => ({ ...prev, category_slug: categories[0].slug }));
    }
  }, [categories, form.category_slug]);

  useEffect(() => {
    return () => {
      if (dayPreview) URL.revokeObjectURL(dayPreview);
      if (nightPreview) URL.revokeObjectURL(nightPreview);
    };
  }, [dayPreview, nightPreview]);

  const categoryNameMap = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.slug] = c.name_ar;
    });
    return map;
  }, [categories]);

  const availableMoodTags = useMemo(() => {
    if (!categories || categories.length === 0) return [];
    const slugSet = new Set(categories.map((c) => c.slug));
    return GALLERY_MOOD_TAGS.filter((t) => slugSet.has(t.slug));
  }, [categories]);

  const categoryCounts = useMemo(() => {
    const map = {};
    wallpapers.forEach((w) => {
      if (w.category_slug) {
        map[w.category_slug] = (map[w.category_slug] || 0) + 1;
      }
    });
    return map;
  }, [wallpapers]);

  const counts = useMemo(() => {
    let builtin = 0;
    let cloud = 0;
    let hidden = 0;
    let pro = 0;
    wallpapers.forEach((w) => {
      if (w.is_builtin) builtin += 1;
      else cloud += 1;
      if (!w.is_active) hidden += 1;
      if (w.is_pro) pro += 1;
    });
    return { all: wallpapers.length, builtin, cloud, hidden, pro };
  }, [wallpapers]);

  const typeCounts = useMemo(() => {
    let depth = 0;
    let dual = 0;
    let combined = 0;
    let standard = 0;
    wallpapers.forEach((w) => {
      if (hasDepthSupport(w.wallpaper_type)) depth += 1;
      if (hasNightVariant(w.wallpaper_type)) dual += 1;
      if (w.wallpaper_type === 'depth_dual_day_night') combined += 1;
      if (w.wallpaper_type === 'standard' || w.wallpaper_type === 'static') standard += 1;
    });
    return { all: wallpapers.length, depth, dual, combined, standard };
  }, [wallpapers]);

  const filteredWallpapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wallpapers.filter((item) => {
      if (primaryFilter === 'builtin' && !item.is_builtin) return false;
      if (primaryFilter === 'cloud' && item.is_builtin) return false;
      if (primaryFilter === 'hidden' && item.is_active) return false;
      if (primaryFilter === 'pro' && !item.is_pro) return false;

      if (selectedCategory !== 'all' && item.category_slug !== selectedCategory) {
        return false;
      }
      if (selectedType === 'depth' && !hasDepthSupport(item.wallpaper_type)) {
        return false;
      }
      if (selectedType === 'dual_day_night' && !hasNightVariant(item.wallpaper_type)) {
        return false;
      }
      if (
        selectedType === 'depth_dual_day_night' &&
        item.wallpaper_type !== 'depth_dual_day_night'
      ) {
        return false;
      }
      if (
        selectedType === 'standard' &&
        item.wallpaper_type !== 'standard' &&
        item.wallpaper_type !== 'static'
      ) {
        return false;
      }
      if (selectedAudience !== 'all_filter' && (item.target_audience || 'all') !== selectedAudience) {
        return false;
      }
      if (q) {
        const matchAr = (item.title_ar || '').toLowerCase().includes(q);
        const matchEn = (item.title_en || '').toLowerCase().includes(q);
        const matchKey = (item.builtin_asset_key || '').toLowerCase().includes(q);
        const matchCatSlug = (item.category_slug || '').toLowerCase().includes(q);
        const matchCatAr = (categoryNameMap[item.category_slug] || '').toLowerCase().includes(q);
        const matchMoodAr = (MOOD_TAG_MAP[item.category_slug]?.labelAr || '').toLowerCase().includes(q);
        if (!matchAr && !matchEn && !matchKey && !matchCatSlug && !matchCatAr && !matchMoodAr) {
          return false;
        }
      }
      return true;
    });
  }, [
    wallpapers,
    primaryFilter,
    selectedCategory,
    selectedType,
    selectedAudience,
    searchQuery,
    categoryNameMap,
  ]);

  async function copyDeepLink(wp) {
    const keyOrId = wp.is_builtin && wp.builtin_asset_key ? wp.builtin_asset_key : wp.id;
    const link = `glassyfi://wallpaper/${keyOrId}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(wp.id);
      notify(`تم نسخ رابط العمق المباشر: ${link}`, 'info');
      setTimeout(() => {
        setCopiedId((prev) => (prev === wp.id ? '' : prev));
      }, 1800);
    } catch {
      notify('تعذر النسخ التلقائي', 'error');
    }
  }

  function handleSelectDayFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      notify(validationErr, 'error');
      e.target.value = '';
      return;
    }
    if (dayPreview) URL.revokeObjectURL(dayPreview);
    setDayFile(file);
    setDayPreview(URL.createObjectURL(file));
  }

  function handleSelectNightFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      notify(validationErr, 'error');
      e.target.value = '';
      return;
    }
    if (nightPreview) URL.revokeObjectURL(nightPreview);
    setNightFile(file);
    setNightPreview(URL.createObjectURL(file));
  }

  function resetUploadForm({ cleanupOrphans = false } = {}) {
    if (cleanupOrphans && addCutoutPathsRef.current.length > 0) {
      removeCutoutPathsQuietly(addCutoutPathsRef.current);
    }
    addCutoutPathsRef.current = [];
    if (dayPreview) URL.revokeObjectURL(dayPreview);
    if (nightPreview) URL.revokeObjectURL(nightPreview);
    setDayFile(null);
    setDayPreview('');
    setNightFile(null);
    setNightPreview('');
    setForm({
      ...INITIAL_FORM,
      category_slug:
        categories.find((c) => c.slug === 'dark')?.slug || categories[0]?.slug || 'dark',
    });
  }

  function openEditModal(wp) {
    editCutoutPathsRef.current = [];
    setEditTarget(wp);
    setEditForm({
      title_ar: wp.title_ar || '',
      title_en: wp.title_en || '',
      category_slug: wp.category_slug || categories[0]?.slug || 'depth',
      wallpaper_type: wp.wallpaper_type || 'depth',
      target_audience: wp.target_audience || 'all',
      sort_order: wp.sort_order ?? 0,
      allow_user_cutout_edit: Boolean(wp.allow_user_cutout_edit),
      foreground_url: wp.foreground_url || '',
      night_foreground_url: wp.night_foreground_url || '',
    });
  }

  async function handleCutoutStudioSaved({ publicUrl, storagePath, byteSize, variant }) {
    if (!cutoutStudio) return;
    const isNight = variant === 'night';
    const fieldName = isNight ? 'night_foreground_url' : 'foreground_url';

    if (cutoutStudio.mode === 'add') {
      if (storagePath) addCutoutPathsRef.current.push(storagePath);
      setForm((prev) => ({ ...prev, [fieldName]: publicUrl }));
      triggerSilentSync({ topic: 'all_users' });
      notify(
        `تم رفع ${isNight ? 'طبقة عزل الليل' : 'طبقة العزل الجاهزة'} (${formatFileSize(byteSize)}) وتعبئة الرابط تلقائياً ✨`,
        'success',
      );
      return;
    }

    if (cutoutStudio.mode === 'edit') {
      if (storagePath) editCutoutPathsRef.current.push(storagePath);
      setEditForm((prev) => (prev ? { ...prev, [fieldName]: publicUrl } : prev));
      triggerSilentSync({ topic: 'all_users' });
      notify(
        `تم رفع ${isNight ? 'طبقة عزل الليل' : 'طبقة العزل الجاهزة'} (${formatFileSize(byteSize)}) — اضغط "حفظ التعديلات" لتثبيتها ✨`,
        'success',
      );
      return;
    }

    if (cutoutStudio.mode === 'card' && cutoutStudio.wallpaper) {
      const wp = cutoutStudio.wallpaper;
      const { error } = await supabase
        .from('wallpapers')
        .update({ [fieldName]: publicUrl })
        .eq('id', wp.id);

      if (error) {
        if (storagePath) await removeCutoutPathsQuietly([storagePath]);
        throw error;
      }

      const oldPath = extractStoragePath(wp[fieldName]?.trim());
      if (oldPath && oldPath !== storagePath) {
        removeCutoutPathsQuietly([oldPath]);
      }

      triggerSilentSync({ topic: 'all_users' });
      notify(
        `تم حفظ ورفع ${isNight ? 'عزل الليل' : 'طبقة العزل'} لـ "${wp.title_ar}" (${formatFileSize(byteSize)}) ومزامنة التطبيقات ✨`,
        'success',
      );
      await onRefresh();
    }
  }

  function closeEditModal({ cleanupOrphans = true } = {}) {
    if (editSaving || editFgUploading || editNightFgUploading) return;
    if (cleanupOrphans && editCutoutPathsRef.current.length > 0) {
      removeCutoutPathsQuietly(editCutoutPathsRef.current);
    }
    editCutoutPathsRef.current = [];
    setEditTarget(null);
    setEditForm(null);
  }

  async function handleSaveEditWallpaper(e) {
    e.preventDefault();
    if (!editTarget || !editForm) return;
    const titleAr = editForm.title_ar.trim();
    if (!titleAr) {
      notify('يرجى إدخال عنوان الخلفية بالعربية', 'error');
      return;
    }

    const supportsDepth = hasDepthSupport(editForm.wallpaper_type);
    const isDepthDual = editForm.wallpaper_type === 'depth_dual_day_night';
    const cleanFgUrl = supportsDepth ? editForm.foreground_url.trim() || null : null;
    const cleanNightFgUrl = isDepthDual ? editForm.night_foreground_url.trim() || null : null;

    if (cleanFgUrl && !isHttpUrl(cleanFgUrl)) {
      notify('يرجى إدخال رابط HTTPS صالح لطبقة العزل الجاهزة', 'error');
      return;
    }
    if (cleanNightFgUrl && !isHttpUrl(cleanNightFgUrl)) {
      notify('يرجى إدخال رابط HTTPS صالح لطبقة عزل الليل الجاهزة', 'error');
      return;
    }

    setEditSaving(true);
    try {
      const payload = {
        title_ar: titleAr,
        title_en: editForm.title_en.trim() || null,
        category_slug: editForm.category_slug || null,
        target_audience: editForm.target_audience || 'all',
        sort_order: Number(editForm.sort_order) || 0,
        allow_user_cutout_edit: supportsDepth ? Boolean(editForm.allow_user_cutout_edit) : false,
        foreground_url: cleanFgUrl,
        night_foreground_url: cleanNightFgUrl,
      };
      if (!editTarget.is_builtin) {
        payload.wallpaper_type = editForm.wallpaper_type;
      }

      const { error } = await supabase
        .from('wallpapers')
        .update(payload)
        .eq('id', editTarget.id);
      if (error) throw error;

      const keptPaths = new Set(
        [extractStoragePath(cleanFgUrl), extractStoragePath(cleanNightFgUrl)].filter(Boolean),
      );
      const stalePaths = [
        ...editCutoutPathsRef.current,
        extractStoragePath(editTarget.foreground_url?.trim()),
        extractStoragePath(editTarget.night_foreground_url?.trim()),
      ].filter((p) => p && !keptPaths.has(p));
      if (stalePaths.length > 0) {
        removeCutoutPathsQuietly(stalePaths);
      }

      editCutoutPathsRef.current = [];
      setEditTarget(null);
      setEditForm(null);
      triggerSilentSync({ topic: 'all_users' });
      notify('تم تحديث الخلفية ومزامنة التطبيقات فورياً', 'success');
      await onRefresh();
    } catch (err) {
      notify(`تعذر تحديث الخلفية: ${err.message}`, 'error');
    } finally {
      setEditSaving(false);
    }
  }

  async function uploadToBucket(path, fileOrBlob, contentType) {
    const { error } = await supabase.storage
      .from(WALLPAPERS_BUCKET)
      .upload(path, fileOrBlob, {
        contentType,
        cacheControl: '31536000',
        upsert: false,
      });

    if (error) {
      throw new Error(error.message || 'فشل رفع الملف إلى التخزين السحابي');
    }

    const { data } = supabase.storage.from(WALLPAPERS_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  }

  async function handleCreateWallpaper(e) {
    e.preventDefault();
    const titleAr = form.title_ar.trim();
    if (!titleAr) {
      notify('يرجى إدخال عنوان الخلفية بالعربية', 'error');
      return;
    }
    if (!dayFile) {
      notify(
        hasNightVariant(form.wallpaper_type)
          ? 'يرجى اختيار صورة النهار الأصلية للخلفية'
          : 'يرجى اختيار الصورة الأصلية للخلفية',
        'error',
      );
      return;
    }
    if (hasNightVariant(form.wallpaper_type) && !nightFile) {
      notify('يرجى اختيار صورة الليل للخلفية', 'error');
      return;
    }

    const supportsDepth = hasDepthSupport(form.wallpaper_type);
    const isDepthDual = form.wallpaper_type === 'depth_dual_day_night';
    const foregroundUrl = supportsDepth ? form.foreground_url.trim() || null : null;
    const nightForegroundUrl = isDepthDual ? form.night_foreground_url.trim() || null : null;

    if (foregroundUrl && !isHttpUrl(foregroundUrl)) {
      notify('يرجى إدخال رابط HTTPS صالح لطبقة العزل الجاهزة', 'error');
      return;
    }
    if (nightForegroundUrl && !isHttpUrl(nightForegroundUrl)) {
      notify('يرجى إدخال رابط HTTPS صالح لطبقة عزل الليل الجاهزة', 'error');
      return;
    }

    const uploadedPaths = [];
    setUploading(true);
    try {
      const uid = generateUniqueId();

      setUploadStage('جاري توليد الصورة المصغّرة (WebP)...');
      const thumb = await generateThumbnailBlob(dayFile, 480, 0.78);
      const thumbPath = `thumbs/${uid}.${thumb.ext}`;
      const thumbnailUrl = await uploadToBucket(thumbPath, thumb.blob, thumb.contentType);
      uploadedPaths.push(thumbPath);

      setUploadStage('جاري رفع الصورة الأصلية بدون ضغط...');
      const dayExt = getExtensionFromFile(dayFile);
      const dayPath = `originals/${uid}.${dayExt}`;
      const imageUrl = await uploadToBucket(dayPath, dayFile, dayFile.type);
      uploadedPaths.push(dayPath);

      let nightImageUrl = null;
      if (hasNightVariant(form.wallpaper_type) && nightFile) {
        setUploadStage('جاري رفع صورة الليل الأصلية...');
        const nightExt = getExtensionFromFile(nightFile);
        const nightPath = `originals/${uid}_night.${nightExt}`;
        nightImageUrl = await uploadToBucket(nightPath, nightFile, nightFile.type);
        uploadedPaths.push(nightPath);
      }

      setUploadStage('جاري الحفظ وتحديث التطبيقات...');
      const badgeType = deriveBadgeType(form);
      const { error: insertError } = await supabase.from('wallpapers').insert({
        title_ar: titleAr,
        title_en: form.title_en.trim() || null,
        category_slug: form.category_slug || null,
        wallpaper_type: form.wallpaper_type,
        target_audience: form.target_audience,
        image_url: imageUrl,
        night_image_url: nightImageUrl,
        foreground_url: foregroundUrl,
        night_foreground_url: nightForegroundUrl,
        thumbnail_url: thumbnailUrl,
        badge_type: badgeType,
        is_new: form.is_new,
        is_exclusive: form.is_exclusive,
        is_pro: form.is_pro,
        is_active: form.is_active,
        supports_auto_day_night: hasNightVariant(form.wallpaper_type)
          ? Boolean(form.supports_auto_day_night)
          : false,
        allow_user_cutout_edit: supportsDepth ? Boolean(form.allow_user_cutout_edit) : false,
        is_builtin: false,
        sort_order: Number(form.sort_order) || 0,
      });

      if (insertError) throw insertError;

      const keptCutoutPaths = new Set(
        [extractStoragePath(foregroundUrl), extractStoragePath(nightForegroundUrl)].filter(Boolean),
      );
      const orphanCutouts = addCutoutPathsRef.current.filter((p) => !keptCutoutPaths.has(p));
      if (orphanCutouts.length > 0) {
        removeCutoutPathsQuietly(orphanCutouts);
      }

      triggerSilentSync({ topic: 'all_users' });
      notify('تم رفع الخلفية الأصلية ومزامنة التطبيقات فورياً', 'success');
      resetUploadForm({ cleanupOrphans: false });
      setShowAddForm(false);
      await onRefresh();
    } catch (err) {
      if (uploadedPaths.length > 0) {
        await supabase.storage.from(WALLPAPERS_BUCKET).remove(uploadedPaths);
      }
      notify(`خطأ أثناء الرفع: ${err.message || 'تعذر حفظ الخلفية'}`, 'error');
    } finally {
      setUploading(false);
      setUploadStage('');
    }
  }

  async function handleToggleFlag(wallpaper, field) {
    setBusyCardIds((prev) => ({ ...prev, [wallpaper.id]: true }));
    try {
      const nextValue = !wallpaper[field];
      const nextState = {
        is_new: wallpaper.is_new,
        is_exclusive: wallpaper.is_exclusive,
        is_pro: wallpaper.is_pro,
        is_active: wallpaper.is_active,
        [field]: nextValue,
      };
      const payload =
        field === 'supports_auto_day_night' || field === 'allow_user_cutout_edit'
          ? { [field]: nextValue }
          : {
              [field]: nextValue,
              badge_type: deriveBadgeType(nextState),
            };

      const { error } = await supabase
        .from('wallpapers')
        .update(payload)
        .eq('id', wallpaper.id);

      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      await onRefresh();
    } catch (err) {
      notify(`فشل التحديث: ${err.message}`, 'error');
    } finally {
      setBusyCardIds((prev) => ({ ...prev, [wallpaper.id]: false }));
    }
  }

  async function handleChangeAudience(wallpaper, audience) {
    if ((wallpaper.target_audience || 'all') === audience) return;
    setBusyCardIds((prev) => ({ ...prev, [wallpaper.id]: true }));
    try {
      const { error } = await supabase
        .from('wallpapers')
        .update({ target_audience: audience })
        .eq('id', wallpaper.id);
      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      notify('تم تحديث جمهور الخلفية وإرسال المزامنة الفورية', 'success');
      await onRefresh();
    } catch (err) {
      notify(`فشل تحديث الجمهور: ${err.message}`, 'error');
    } finally {
      setBusyCardIds((prev) => ({ ...prev, [wallpaper.id]: false }));
    }
  }

  async function handleChangeCategory(wallpaper, nextSlug) {
    const cleanSlug = nextSlug || '';
    if ((wallpaper.category_slug || '') === cleanSlug) return;
    setBusyCardIds((prev) => ({ ...prev, [wallpaper.id]: true }));
    try {
      const { error } = await supabase
        .from('wallpapers')
        .update({ category_slug: cleanSlug || null })
        .eq('id', wallpaper.id);
      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      notify('تم تحديث تصنيف المعرض وإرسال المزامنة الفورية', 'success');
      await onRefresh();
    } catch (err) {
      notify(`فشل تحديث تصنيف المعرض: ${err.message}`, 'error');
    } finally {
      setBusyCardIds((prev) => ({ ...prev, [wallpaper.id]: false }));
    }
  }

  async function confirmDeleteOrHideWallpaper() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.is_builtin) {
        // Built-in wallpaper: cleanly hide (is_active = false) so it vanishes from the app immediately and can be restored from "مخفية"
        const { error } = await supabase
          .from('wallpapers')
          .update({ is_active: false })
          .eq('id', deleteTarget.id);
        if (error) throw error;

        triggerSilentSync({ topic: 'all_users' });
        notify(`تم إخفاء الخلفية المدمجة "${deleteTarget.title_ar}" من التطبيق فوراً (يمكنك استعادتها من فلتر المخفية)`, 'info');
      } else {
        const { error } = await supabase
          .from('wallpapers')
          .delete()
          .eq('id', deleteTarget.id);
        if (error) throw error;

        const paths = Array.from(
          new Set(
            [
              extractStoragePath(deleteTarget.image_url?.trim()),
              extractStoragePath(deleteTarget.night_image_url?.trim()),
              extractStoragePath(deleteTarget.foreground_url?.trim()),
              extractStoragePath(deleteTarget.night_foreground_url?.trim()),
              extractStoragePath(deleteTarget.thumbnail_url?.trim()),
            ].filter(Boolean),
          ),
        );

        if (paths.length > 0) {
          const { error: storageError } = await supabase.storage
            .from(WALLPAPERS_BUCKET)
            .remove(paths);
          if (storageError) {
            triggerSilentSync({ topic: 'all_users' });
            notify(
              `تم حذف الخلفية من القائمة، لكن تعذر حذف بعض الملفات من التخزين: ${storageError.message}`,
              'info',
            );
            setDeleteTarget(null);
            await onRefresh();
            return;
          }
        }

        triggerSilentSync({ topic: 'all_users' });
        notify('تم حذف الخلفية السحابية وملفاتها بنجاح', 'success');
      }

      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      notify(`فشل التنفيذ: ${err.message}`, 'error');
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddCategory(e) {
    e.preventDefault();
    const nameAr = catNameAr.trim();
    const nameEn = catNameEn.trim();
    const slug = slugifyCategory(catSlug || nameEn);

    if (!nameAr || !nameEn || !slug) {
      notify('يرجى إدخال الاسم بالعربية والإنجليزية والـ Slug', 'error');
      return;
    }

    setCatSaving(true);
    try {
      const { error } = await supabase.from('categories').insert({
        slug,
        name_ar: nameAr,
        name_en: nameEn,
        sort_order: Number(catSortOrder) || 0,
        is_active: true,
      });
      if (error) throw error;

      triggerSilentSync({ topic: 'all_users' });
      notify('تمت إضافة القسم بنجاح', 'success');
      setCatNameAr('');
      setCatNameEn('');
      setCatSlug('');
      setCatSortOrder((categories.length + 1) * 10);
      await onRefresh();
    } catch (err) {
      notify(`تعذر إضافة القسم: ${err.message}`, 'error');
    } finally {
      setCatSaving(false);
    }
  }

  async function handleToggleCategoryActive(cat) {
    const { error } = await supabase
      .from('categories')
      .update({ is_active: !cat.is_active })
      .eq('id', cat.id);
    if (error) {
      notify(`فشل تحديث القسم: ${error.message}`, 'error');
      return;
    }
    triggerSilentSync({ topic: 'all_users' });
    await onRefresh();
  }

  async function confirmDeleteCategory() {
    if (!deleteCategoryTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', deleteCategoryTarget.id);
      if (error) throw error;
      triggerSilentSync({ topic: 'all_users' });
      notify('تم حذف القسم بنجاح', 'success');
      setDeleteCategoryTarget(null);
      await onRefresh();
    } catch (err) {
      notify(`تعذر حذف القسم: ${err.message}`, 'error');
    } finally {
      setDeleting(false);
    }
  }

  function typeLabel(type) {
    if (type === 'depth_dual_day_night') return 'عمق + نهار وليل';
    if (type === 'dual_day_night') return 'نهار وليل';
    if (type === 'standard' || type === 'static') return 'عادية';
    return 'عمق Depth';
  }

  const PRIMARY_PILLS = [
    { id: 'all', label: 'الكل', count: counts.all },
    { id: 'builtin', label: 'مدمجة', count: counts.builtin },
    { id: 'cloud', label: 'سحابية', count: counts.cloud },
    { id: 'hidden', label: 'مخفية', count: counts.hidden },
    { id: 'pro', label: 'Pro', count: counts.pro },
  ];

  return (
    <section>
      <div className="page-header">
        <div className="page-title-group">
          <h1>الخلفيات</h1>
          <p>تحكم كامل بـ {counts.builtin} خلفية مدمجة (أوفلاين) والخلفيات السحابية الأصلية مع مزامنة فورية</p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowCategoriesModal(true)}
          >
            <FolderKanban size={16} />
            الأقسام ({categories.length})
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={showAddForm && (uploading || fgUploading || nightFgUploading)}
            onClick={() => {
              if (showAddForm) {
                resetUploadForm({ cleanupOrphans: true });
                setShowAddForm(false);
              } else {
                setShowAddForm(true);
              }
            }}
          >
            {showAddForm ? <X size={16} /> : <Plus size={16} />}
            {showAddForm ? 'إغلاق النموذج' : 'إضافة خلفية جديدة'}
          </button>
        </div>
      </div>

      {/* Add Wallpaper Expandable Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateWallpaper}
          className="glass-panel section-card"
          style={{ marginBottom: 20 }}
        >
          <h2 className="section-heading">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Upload size={18} />
              رفع خلفية سحابية جديدة (Lossless Original)
            </span>
            <span className="badge badge-white">حتى 25MB • WebP Thumb تلقائي</span>
          </h2>

          <div className="form-grid cols-2" style={{ marginBottom: 15 }}>
            <div className="field">
              <label className="field-label" htmlFor="wp-title-ar">
                العنوان بالعربية *
              </label>
              <input
                id="wp-title-ar"
                className="input"
                placeholder="مثال: جبال الألب الضبابية"
                value={form.title_ar}
                onChange={(e) => setForm((p) => ({ ...p, title_ar: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="wp-title-en">
                العنوان بالإنجليزية <span className="field-hint">(اختياري)</span>
              </label>
              <input
                id="wp-title-en"
                className="input ltr"
                placeholder="Misty Alpine Peaks"
                value={form.title_en}
                onChange={(e) => setForm((p) => ({ ...p, title_en: e.target.value }))}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="wp-category">
                تصنيف المعرض / المزاج <span className="field-hint">(لتصفية المعرض بجانب النوع)</span>
              </label>
              <select
                id="wp-category"
                className="select"
                value={form.category_slug}
                onChange={(e) => setForm((p) => ({ ...p, category_slug: e.target.value }))}
              >
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {MOOD_TAG_MAP[cat.slug]?.labelAr || cat.name_ar} ({cat.name_en})
                  </option>
                ))}
              </select>
              {availableMoodTags.length > 0 && (
                <div className="mood-tag-picker" role="group" aria-label="وسوم مزاج الخلفية السريعة">
                  {availableMoodTags.map((tag) => {
                    const Icon = tag.icon;
                    const active = form.category_slug === tag.slug;
                    return (
                      <button
                        key={tag.slug}
                        type="button"
                        className={`chip${active ? ' active' : ''}`}
                        style={{ padding: '4px 10px', fontSize: '0.73rem' }}
                        onClick={() => setForm((p) => ({ ...p, category_slug: tag.slug }))}
                      >
                        <Icon size={12} />
                        {tag.labelAr}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="wp-sort">
                ترتيب العرض <span className="field-hint">(الأصغر أولاً)</span>
              </label>
              <input
                id="wp-sort"
                type="number"
                className="input mono"
                value={form.sort_order}
                onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-grid cols-2" style={{ marginBottom: 15 }}>
            <div className="field">
              <span className="field-label">نوع الخلفية</span>
              <div className="segmented">
                {WALLPAPER_TYPES.map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      className={`segmented-btn${form.wallpaper_type === t.value ? ' active' : ''}`}
                      onClick={() => setForm((p) => ({ ...p, wallpaper_type: t.value }))}
                    >
                      <Icon size={14} />
                      {t.label}
                    </button>
                  );
                })}
              </div>
              {form.wallpaper_type === 'depth_dual_day_night' && (
                <span className="field-hint">
                  تجمع بين تأثير العمق ثلاثي الأبعاد (3D Depth) ونسختي النهار والليل مع التبديل التلقائي
                </span>
              )}
            </div>

            <div className="field">
              <span className="field-label">الجمهور المستهدف (معاينة قبل الإطلاق)</span>
              <div className="segmented">
                {AUDIENCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`segmented-btn${form.target_audience === opt.value ? ' active' : ''}`}
                    onClick={() => setForm((p) => ({ ...p, target_audience: opt.value }))}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            className={`form-grid ${hasNightVariant(form.wallpaper_type) ? 'cols-2' : ''}`}
            style={{ marginBottom: 15 }}
          >
            <div className="field">
              <span className="field-label">
                {hasNightVariant(form.wallpaper_type)
                  ? 'صورة النهار الأصلية *'
                  : 'الصورة الأصلية (بدون ضغط) *'}
                {dayFile && (
                  <span className="badge badge-emerald">{formatFileSize(dayFile.size)}</span>
                )}
              </span>
              <label className={`dropzone${dayFile ? ' has-file' : ''}`}>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleSelectDayFile}
                />
                {dayPreview ? (
                  <>
                    <img src={dayPreview} alt="معاينة الصورة" className="dropzone-preview" />
                    <span className="field-hint">{dayFile?.name} — اضغط للتغيير</span>
                  </>
                ) : (
                  <>
                    <Upload size={25} />
                    <strong>
                      {hasNightVariant(form.wallpaper_type)
                        ? 'اختر صورة النهار أو اسحبها هنا'
                        : 'اختر الصورة أو اسحبها هنا'}
                    </strong>
                    <span className="field-hint">JPG / PNG / WebP • ترفع بجودتها الأصلية 100%</span>
                  </>
                )}
              </label>
            </div>

            {hasNightVariant(form.wallpaper_type) && (
              <div className="field">
                <span className="field-label">
                  صورة الليل الأصلية *
                  {nightFile && (
                    <span className="badge badge-white">{formatFileSize(nightFile.size)}</span>
                  )}
                </span>
                <label className={`dropzone${nightFile ? ' has-file' : ''}`}>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelectNightFile}
                  />
                  {nightPreview ? (
                    <>
                      <img
                        src={nightPreview}
                        alt="معاينة صورة الليل"
                        className="dropzone-preview"
                      />
                      <span className="field-hint">{nightFile?.name} — اضغط للتغيير</span>
                    </>
                  ) : (
                    <>
                      <Moon size={25} />
                      <strong>اختر صورة الليل</strong>
                      <span className="field-hint">تُعرض تلقائياً في الوضع الليلي • جودة أصلية 100%</span>
                    </>
                  )}
                </label>
              </div>
            )}
          </div>

          {hasDepthSupport(form.wallpaper_type) && (
            <div className="cutout-section-box">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}>
                  <Scissors size={15} color="var(--emerald)" />
                  طبقات العزل الجاهزة (PNG شفاف — اختياري)
                </strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-emerald btn-sm"
                    disabled={uploading || !dayFile}
                    title={!dayFile ? 'اختر الصورة الأصلية أولاً لفتح استوديو العزل' : 'إنشاء وتنقيح طبقة العزل داخل المتصفح'}
                    onClick={() =>
                      setCutoutStudio({
                        mode: 'add',
                        variant: 'day',
                        sourceFile: dayFile,
                        existingForegroundUrl: form.foreground_url,
                        title: form.title_ar.trim() || dayFile?.name || 'خلفية جديدة',
                      })
                    }
                  >
                    <Sparkles size={13} />
                    {form.wallpaper_type === 'depth_dual_day_night'
                      ? 'استوديو العزل (النهار)'
                      : 'استوديو العزل'}
                  </button>
                  {form.wallpaper_type === 'depth_dual_day_night' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={uploading || !nightFile}
                      title={!nightFile ? 'اختر صورة الليل أولاً لفتح استوديو عزل الليل' : 'إنشاء وتنقيح طبقة عزل الليل داخل المتصفح'}
                      onClick={() =>
                        setCutoutStudio({
                          mode: 'add',
                          variant: 'night',
                          sourceFile: nightFile,
                          existingForegroundUrl: form.night_foreground_url,
                          title: form.title_ar.trim() || nightFile?.name || 'خلفية جديدة',
                        })
                      }
                    >
                      <Moon size={13} color="var(--sky)" />
                      استوديو عزل الليل
                    </button>
                  )}
                </div>
              </div>

              {((dayFile && !form.foreground_url.trim()) ||
                (form.wallpaper_type === 'depth_dual_day_night' &&
                  nightFile &&
                  !form.night_foreground_url.trim())) && (
                <div className="cutout-cta-banner">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-primary)' }}>
                    <Sparkles size={14} color="var(--emerald)" />
                    تم اختيار صورة الخلفية — يمكنك توليد طبقة العزل PNG الشفافة مباشرة داخل المتصفح!
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {dayFile && !form.foreground_url.trim() && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={uploading}
                        onClick={() =>
                          setCutoutStudio({
                            mode: 'add',
                            variant: 'day',
                            sourceFile: dayFile,
                            existingForegroundUrl: form.foreground_url,
                            title: form.title_ar.trim() || dayFile?.name || 'خلفية جديدة',
                          })
                        }
                      >
                        <Sparkles size={13} />
                        {form.wallpaper_type === 'depth_dual_day_night'
                          ? 'فتح استوديو النهار'
                          : 'فتح استوديو العزل'}
                      </button>
                    )}
                    {form.wallpaper_type === 'depth_dual_day_night' &&
                      nightFile &&
                      !form.night_foreground_url.trim() && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={uploading}
                          onClick={() =>
                            setCutoutStudio({
                              mode: 'add',
                              variant: 'night',
                              sourceFile: nightFile,
                              existingForegroundUrl: form.night_foreground_url,
                              title: form.title_ar.trim() || nightFile?.name || 'خلفية جديدة',
                            })
                          }
                        >
                          <Moon size={13} color="var(--sky)" />
                          فتح استوديو الليل
                        </button>
                      )}
                  </div>
                </div>
              )}

              <div
                className={`form-grid ${form.wallpaper_type === 'depth_dual_day_night' ? 'cols-2' : ''}`}
              >
                <LosslessImagePickerField
                  id="wp-foreground-url"
                  label="طبقة العزل الجاهزة (PNG شفاف)"
                  hint={
                    form.wallpaper_type === 'depth_dual_day_night'
                      ? '(اختياري — لنسخة النهار)'
                      : '(اختياري — PNG أصلي بدون ضغط)'
                  }
                  value={form.foreground_url}
                  onChange={(url) => setForm((p) => ({ ...p, foreground_url: url }))}
                  onUploadingChange={setFgUploading}
                  onUploadedUrl={(_url, path) => {
                    if (path) addCutoutPathsRef.current.push(path);
                  }}
                  notify={notify}
                  disabled={uploading}
                  accept="image/png"
                  storageFolder="cutouts"
                  pngOnly
                  checkerboard
                  buttonLabel="رفع PNG شفاف"
                  removeLabel="إزالة طبقة العزل"
                  previewMaxHeight={190}
                  placeholder="https://.../cutout.png"
                />

                {form.wallpaper_type === 'depth_dual_day_night' && (
                  <LosslessImagePickerField
                    id="wp-night-foreground-url"
                    label="طبقة عزل الليل الجاهزة (PNG شفاف)"
                    hint="(اختياري — لنسخة الليل)"
                    value={form.night_foreground_url}
                    onChange={(url) => setForm((p) => ({ ...p, night_foreground_url: url }))}
                    onUploadingChange={setNightFgUploading}
                    onUploadedUrl={(_url, path) => {
                      if (path) addCutoutPathsRef.current.push(path);
                    }}
                    notify={notify}
                    disabled={uploading}
                    accept="image/png"
                    storageFolder="cutouts"
                    pngOnly
                    checkerboard
                    buttonLabel="رفع PNG الليل"
                    removeLabel="إزالة عزل الليل"
                    previewMaxHeight={190}
                    placeholder="https://.../night_cutout.png"
                  />
                )}
              </div>
            </div>
          )}

          <div className="form-grid cols-2" style={{ marginBottom: 16 }}>
            <div className="switch-row">
              <div className="switch-meta">
                <span className="switch-title">
                  <Sparkles size={15} /> جديد (New)
                </span>
                <span className="switch-desc">إظهار شارة "جديد" على البطاقة</span>
              </div>
              <ToggleSwitch
                checked={form.is_new}
                onChange={(v) => setForm((p) => ({ ...p, is_new: v }))}
                tone="white"
                ariaLabel="جديد"
              />
            </div>

            <div className="switch-row">
              <div className="switch-meta">
                <span className="switch-title">
                  <Star size={15} color="var(--emerald)" /> حصرية (Exclusive)
                </span>
                <span className="switch-desc">تمييزها كخلفية حصرية للتطبيق</span>
              </div>
              <ToggleSwitch
                checked={form.is_exclusive}
                onChange={(v) => setForm((p) => ({ ...p, is_exclusive: v }))}
                tone="emerald"
                ariaLabel="حصرية"
              />
            </div>

            <div className="switch-row">
              <div className="switch-meta">
                <span className="switch-title">
                  <Crown size={15} color="var(--amber)" /> Pro (تاج ذهبي)
                </span>
                <span className="switch-desc">متاحة لمشتركي باقة Pro فقط</span>
              </div>
              <ToggleSwitch
                checked={form.is_pro}
                onChange={(v) => setForm((p) => ({ ...p, is_pro: v }))}
                tone="amber"
                ariaLabel="Pro"
              />
            </div>

            <div className="switch-row">
              <div className="switch-meta">
                <span className="switch-title">
                  <Eye size={15} /> ظاهرة في التطبيق
                </span>
                <span className="switch-desc">إخفاء أو إظهار الخلفية للمستخدمين</span>
              </div>
              <ToggleSwitch
                checked={form.is_active}
                onChange={(v) => setForm((p) => ({ ...p, is_active: v }))}
                tone="emerald"
                ariaLabel="ظاهرة"
              />
            </div>

            {hasDepthSupport(form.wallpaper_type) && (
              <div className="switch-row" style={{ gridColumn: '1 / -1' }}>
                <div className="switch-meta">
                  <span className="switch-title">
                    <Paintbrush size={14} color="var(--emerald)" />
                    السماح للمستخدم بتعديل العزل (🖌️)
                  </span>
                  <span className="switch-desc">
                    يتيح للمستخدمين داخل التطبيق تعديل طبقة العزل يدوياً بالفرشاة لهذه الخلفية
                  </span>
                </div>
                <ToggleSwitch
                  checked={Boolean(form.allow_user_cutout_edit)}
                  onChange={(v) => setForm((p) => ({ ...p, allow_user_cutout_edit: v }))}
                  tone="emerald"
                  ariaLabel="السماح للمستخدم بتعديل العزل"
                />
              </div>
            )}

            {hasNightVariant(form.wallpaper_type) && (
              <div className="switch-row" style={{ gridColumn: '1 / -1' }}>
                <div className="switch-meta">
                  <span className="switch-title">
                    <Sun size={15} color="var(--amber)" />
                    <Moon size={14} color="var(--sky)" />
                    تبديل تلقائي نهار/ليل
                  </span>
                  <span className="switch-desc">
                    يتيح للتطبيق تبديل الخلفية تلقائياً بين نسخة النهار والليل حسب الوقت أو وضع الهاتف
                  </span>
                </div>
                <ToggleSwitch
                  checked={Boolean(form.supports_auto_day_night)}
                  onChange={(v) => setForm((p) => ({ ...p, supports_auto_day_night: v }))}
                  tone="sky"
                  ariaLabel="تبديل تلقائي نهار/ليل"
                />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={uploading || fgUploading || nightFgUploading}
              onClick={() => {
                resetUploadForm({ cleanupOrphans: true });
                setShowAddForm(false);
              }}
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={uploading || fgUploading || nightFgUploading}
            >
              {uploading ? (
                <>
                  <Loader2 size={16} className="spinner" />
                  {uploadStage || 'جاري الرفع...'}
                </>
              ) : (
                <>
                  <Check size={16} />
                  رفع وحفظ الخلفية
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Pills: الكل / مدمجة / سحابية / مخفية / Pro */}
      <div className="glass-panel section-card" style={{ padding: 14 }}>
        <div className="form-grid cols-2" style={{ marginBottom: 12, alignItems: 'center' }}>
          <div className="input-with-icon">
            <span className="input-icon-right">
              <Search size={16} />
            </span>
            <input
              type="search"
              className="input"
              placeholder="ابحث باسم الخلفية أو مفتاح الأصل (مثل ios_liquid_chrome)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-strip" style={{ marginBottom: 0 }}>
            {PRIMARY_PILLS.map((pill) => (
              <button
                key={pill.id}
                type="button"
                className={`chip${primaryFilter === pill.id ? ' active' : ''}`}
                onClick={() => setPrimaryFilter(pill.id)}
              >
                {pill.label}
                <span className="chip-count">({pill.count})</span>
              </button>
            ))}
          </div>
        </div>

        <div className="filter-strip" style={{ marginBottom: 8 }}>
          <span className="field-hint" style={{ marginLeft: 4 }}>التصنيف:</span>
          <button
            type="button"
            className={`chip${selectedCategory === 'all' ? ' active' : ''}`}
            onClick={() => setSelectedCategory('all')}
          >
            جميع الأقسام
            <span className="chip-count">({wallpapers.length})</span>
          </button>
          {categories.map((cat) => {
            const moodMeta = MOOD_TAG_MAP[cat.slug];
            return (
              <button
                key={cat.slug}
                type="button"
                className={`chip${selectedCategory === cat.slug ? ' active' : ''}`}
                onClick={() => setSelectedCategory(cat.slug)}
              >
                {moodMeta ? moodMeta.labelAr : cat.name_ar}
                {!cat.is_active && <span style={{ opacity: 0.6 }}>(مخفي)</span>}
                <span className="chip-count">({categoryCounts[cat.slug] || 0})</span>
              </button>
            );
          })}
        </div>

        <div className="filter-strip" style={{ marginBottom: 8 }}>
          <span className="field-hint" style={{ marginLeft: 4 }}>النوع:</span>
          {[
            { id: 'all', label: 'الكل', count: typeCounts.all },
            { id: 'depth', label: 'عمق Depth', count: typeCounts.depth },
            { id: 'dual_day_night', label: 'نهار وليل', count: typeCounts.dual },
            { id: 'depth_dual_day_night', label: 'عمق + نهار وليل', count: typeCounts.combined },
            { id: 'standard', label: 'عادية', count: typeCounts.standard },
          ].map((tp) => (
            <button
              key={tp.id}
              type="button"
              className={`chip${selectedType === tp.id ? ' active' : ''}`}
              onClick={() => setSelectedType(tp.id)}
            >
              {tp.label}
              <span className="chip-count">({tp.count})</span>
            </button>
          ))}
        </div>

        <div className="filter-strip" style={{ marginBottom: 0 }}>
          <span className="field-hint" style={{ marginLeft: 4 }}>الجمهور:</span>
          {[
            { id: 'all_filter', label: 'الكل' },
            { id: 'all', label: 'عام (الكل)' },
            { id: 'lab', label: 'المختبر والمطورين' },
            { id: 'dev', label: 'المطورين فقط' },
          ].map((aud) => (
            <button
              key={aud.id}
              type="button"
              className={`chip${selectedAudience === aud.id ? ' active' : ''}`}
              onClick={() => setSelectedAudience(aud.id)}
            >
              {aud.label}
            </button>
          ))}
        </div>
      </div>

      {/* Wallpapers Grid */}
      {loading && wallpapers.length === 0 ? (
        <div className="glass-panel empty-state">
          <Loader2 size={28} className="spinner" />
          <span>جاري تحميل الخلفيات...</span>
        </div>
      ) : filteredWallpapers.length === 0 ? (
        <div className="glass-panel empty-state">
          <div className="empty-icon">
            <ImageIcon size={24} />
          </div>
          <strong>لا توجد خلفيات مطابقة لهذا الفلتر</strong>
        </div>
      ) : (
        <div className="wallpapers-grid">
          {filteredWallpapers.map((wp) => {
            const isDual = hasNightVariant(wp.wallpaper_type) && Boolean(wp.night_image_url);
            const isDepth = hasDepthSupport(wp.wallpaper_type);
            const showingNight = Boolean(nightPreviewMap[wp.id]);
            const candidateSrc =
              isDual && showingNight
                ? wp.night_image_url
                : wp.thumbnail_url || wp.image_url;
            const hasHttpImage = isHttpUrl(candidateSrc);
            const isBusy = Boolean(busyCardIds[wp.id]);
            const aud = wp.target_audience || 'all';
            const audBadge = getAudienceBadge(aud);
            const moodMeta = MOOD_TAG_MAP[wp.category_slug];
            const cardCategoryLabel =
              moodMeta?.labelAr || categoryNameMap[wp.category_slug] || wp.category_slug || '';

            return (
              <article key={wp.id} className="glass-panel wallpaper-card">
                <div className="wallpaper-media">
                  {hasHttpImage ? (
                    <img src={candidateSrc} alt={wp.title_ar} loading="lazy" />
                  ) : (
                    <div className="builtin-media-art">
                      <div className="builtin-media-icon">
                        {isDepth ? (
                          <Layers size={26} />
                        ) : hasNightVariant(wp.wallpaper_type) ? (
                          <Sun size={26} />
                        ) : (
                          <ImageIcon size={26} />
                        )}
                      </div>
                      <strong style={{ fontSize: '0.96rem' }}>{wp.title_ar}</strong>
                      <span className="badge badge-sky">
                        <HardDrive size={11} /> مدمجة (أوفلاين)
                      </span>
                      {wp.builtin_asset_key && (
                        <span className="widget-key-pill">{wp.builtin_asset_key}</span>
                      )}
                    </div>
                  )}

                  <div className="wallpaper-overlay-top">
                    <div className="wallpaper-overlay-badges">
                      <span className="wallpaper-media-pill">
                        {isDepth && <Layers size={11} />}
                        {hasNightVariant(wp.wallpaper_type) && <Sun size={11} />}
                        {typeLabel(wp.wallpaper_type)}
                      </span>
                      {cardCategoryLabel && !(isDepth && wp.category_slug === 'depth') && (
                        <span className="wallpaper-media-pill">
                          <Tag size={10} />
                          {cardCategoryLabel}
                        </span>
                      )}
                      {wp.is_builtin && (
                        <span className="badge badge-sky">
                          <HardDrive size={11} /> مدمجة
                        </span>
                      )}
                      {aud !== 'all' && (
                        <span className={`badge ${audBadge.className}`}>
                          {audBadge.label}
                        </span>
                      )}
                      {Boolean(wp.foreground_url?.trim()) && (
                        <span
                          className="badge badge-emerald"
                          title={
                            wp.night_foreground_url?.trim()
                              ? 'تحتوي على طبقتي عزل جاهزتين (نهار وليل)'
                              : 'تحتوي على طبقة عزل PNG شفافة جاهزة'
                          }
                        >
                          عزل جاهز ✓
                        </span>
                      )}
                      {isDepth && Boolean(wp.allow_user_cutout_edit) && (
                        <span
                          className="badge badge-sky"
                          title="يُسمح للمستخدم بتعديل العزل داخل التطبيق"
                        >
                          تعديل 🖌️
                        </span>
                      )}
                      {wp.is_pro && (
                        <span
                          className="wallpaper-media-pill"
                          style={{ color: 'var(--amber)', borderColor: 'var(--amber-border)' }}
                        >
                          <Crown size={12} /> Pro
                        </span>
                      )}
                    </div>

                    {isDual && hasHttpImage && (
                      <button
                        type="button"
                        className="dual-switch-btn"
                        onClick={() =>
                          setNightPreviewMap((prev) => ({
                            ...prev,
                            [wp.id]: !prev[wp.id],
                          }))
                        }
                      >
                        {showingNight ? <Sun size={13} /> : <Moon size={13} />}
                        {showingNight ? 'نهار' : 'ليل'}
                      </button>
                    )}
                  </div>

                  {!wp.is_active && (
                    <div className="wallpaper-hidden-veil">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <EyeOff size={16} /> مخفية عن التطبيق
                      </span>
                    </div>
                  )}
                </div>

                <div className="wallpaper-body">
                  <div className="wallpaper-meta">
                    <div style={{ minWidth: 0 }}>
                      <h3 className="wallpaper-title">{wp.title_ar}</h3>
                      <p className="wallpaper-sub">
                        {cardCategoryLabel || 'بدون قسم'}
                        {wp.title_en ? ` • ${wp.title_en}` : ''}
                      </p>
                    </div>

                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-icon"
                        style={{ width: 32, height: 32 }}
                        disabled={isBusy}
                        onClick={() => openEditModal(wp)}
                        aria-label={`تعديل ${wp.title_ar}`}
                        title={isDepth ? 'تعديل الخلفية / طبقة العزل الجاهزة' : 'تعديل الخلفية'}
                      >
                        <Pencil size={13} />
                      </button>
                      {wp.is_builtin && !wp.is_active ? (
                        <button
                          type="button"
                          className="btn btn-emerald btn-sm"
                          disabled={isBusy}
                          onClick={() => handleToggleFlag(wp, 'is_active')}
                          title="استعادة الخلفية وإظهارها مجدداً"
                        >
                          <RotateCcw size={13} /> استعادة
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger btn-icon"
                          style={{ width: 32, height: 32 }}
                          disabled={isBusy}
                          onClick={() => setDeleteTarget(wp)}
                          aria-label={wp.is_builtin ? `إخفاء ${wp.title_ar}` : `حذف ${wp.title_ar}`}
                          title={
                            wp.is_builtin
                              ? 'إخفاء / إزالة من التطبيق (قابل للاستعادة من فلتر المخفية)'
                              : 'حذف الخلفية نهائياً'
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Quick toggles */}
                  <div className="wallpaper-toggles">
                    <button
                      type="button"
                      disabled={isBusy}
                      className={`quick-toggle-pill${wp.is_new ? ' active-white' : ''}`}
                      onClick={() => handleToggleFlag(wp, 'is_new')}
                    >
                      <Sparkles size={12} /> جديد
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      className={`quick-toggle-pill${wp.is_exclusive ? ' active-emerald' : ''}`}
                      onClick={() => handleToggleFlag(wp, 'is_exclusive')}
                    >
                      <Star size={12} /> حصرية
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      className={`quick-toggle-pill${wp.is_pro ? ' active-amber' : ''}`}
                      onClick={() => handleToggleFlag(wp, 'is_pro')}
                    >
                      <Crown size={12} /> Pro
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      className={`quick-toggle-pill${wp.is_active ? ' active-emerald' : ' active-rose'}`}
                      onClick={() => handleToggleFlag(wp, 'is_active')}
                    >
                      {wp.is_active ? <Eye size={12} /> : <EyeOff size={12} />}
                      {wp.is_active ? 'ظاهرة' : 'مخفية'}
                    </button>
                  </div>

                  {isDepth && (
                    <div
                      className="switch-row"
                      style={{ padding: '7px 10px', marginTop: 2 }}
                    >
                      <span
                        className="switch-title"
                        style={{ fontSize: '0.76rem', gap: 5 }}
                      >
                        <Paintbrush size={12} color="var(--emerald)" />
                        السماح بتعديل العزل 🖌️
                      </span>
                      <ToggleSwitch
                        checked={Boolean(wp.allow_user_cutout_edit)}
                        disabled={isBusy}
                        tone="emerald"
                        onChange={() => handleToggleFlag(wp, 'allow_user_cutout_edit')}
                        ariaLabel={`السماح للمستخدم بتعديل العزل لـ ${wp.title_ar}`}
                      />
                    </div>
                  )}

                  {isDepth && isHttpUrl(wp.image_url) && (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          wp.wallpaper_type === 'depth_dual_day_night' &&
                          isHttpUrl(wp.night_image_url)
                            ? '1fr 1fr'
                            : '1fr',
                        gap: 6,
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-emerald btn-sm"
                        disabled={isBusy}
                        onClick={() =>
                          setCutoutStudio({
                            mode: 'card',
                            variant: 'day',
                            wallpaper: wp,
                            sourceUrl: wp.image_url,
                            existingForegroundUrl: wp.foreground_url || '',
                            title: wp.title_ar,
                          })
                        }
                      >
                        <Sparkles size={13} />
                        {wp.wallpaper_type === 'depth_dual_day_night' &&
                        isHttpUrl(wp.night_image_url)
                          ? 'استوديو النهار'
                          : 'استوديو العزل'}
                      </button>

                      {wp.wallpaper_type === 'depth_dual_day_night' &&
                        isHttpUrl(wp.night_image_url) && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isBusy}
                            onClick={() =>
                              setCutoutStudio({
                                mode: 'card',
                                variant: 'night',
                                wallpaper: wp,
                                sourceUrl: wp.night_image_url,
                                existingForegroundUrl: wp.night_foreground_url || '',
                                title: wp.title_ar,
                              })
                            }
                          >
                            <Moon size={13} color="var(--sky)" />
                            استوديو الليل
                          </button>
                        )}
                    </div>
                  )}

                  {isDual && (
                    <div
                      className="switch-row"
                      style={{ padding: '7px 10px', marginTop: 2 }}
                    >
                      <span
                        className="switch-title"
                        style={{ fontSize: '0.76rem', gap: 5 }}
                      >
                        <Sun size={13} color="var(--amber)" />
                        <Moon size={12} color="var(--sky)" />
                        تبديل تلقائي نهار/ليل
                      </span>
                      <ToggleSwitch
                        checked={Boolean(wp.supports_auto_day_night)}
                        disabled={isBusy}
                        tone="sky"
                        onChange={() => handleToggleFlag(wp, 'supports_auto_day_night')}
                        ariaLabel={`تبديل تلقائي نهار/ليل لـ ${wp.title_ar}`}
                      />
                    </div>
                  )}

                  {/* Mood / Gallery Filter Tag quick selector */}
                  <div className="mood-tag-card-box">
                    <div className="mood-tag-card-head">
                      <span className="mood-tag-card-label">
                        <Tag size={11} />
                        تصنيف المعرض
                      </span>
                      <select
                        className="mood-cat-select"
                        disabled={isBusy}
                        value={wp.category_slug || ''}
                        onChange={(e) => handleChangeCategory(wp, e.target.value)}
                        aria-label={`تصنيف المعرض لـ ${wp.title_ar}`}
                      >
                        <option value="">بدون قسم</option>
                        {categories.map((cat) => (
                          <option key={cat.slug} value={cat.slug}>
                            {MOOD_TAG_MAP[cat.slug]?.labelAr || cat.name_ar}
                          </option>
                        ))}
                      </select>
                    </div>
                    {availableMoodTags.length > 0 && (
                      <div className="mood-tag-mini">
                        {availableMoodTags.map((tag) => {
                          const Icon = tag.icon;
                          const isCurrent = wp.category_slug === tag.slug;
                          return (
                            <button
                              key={tag.slug}
                              type="button"
                              disabled={isBusy}
                              className={`mood-tag-btn${isCurrent ? ` active-${tag.tone}` : ''}`}
                              onClick={() => handleChangeCategory(wp, tag.slug)}
                              title={`تعيين كـ ${tag.labelAr} (${tag.labelEn})`}
                            >
                              <Icon size={11} />
                              {tag.labelAr}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Audience inline selector */}
                  <div className="audience-mini">
                    {AUDIENCE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={isBusy}
                        className={`audience-mini-btn${aud === opt.value ? ` active-${opt.value}` : ''}`}
                        onClick={() => handleChangeAudience(wp, opt.value)}
                      >
                        {opt.shortLabel}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm btn-block"
                    onClick={() => copyDeepLink(wp)}
                  >
                    {copiedId === wp.id ? (
                      <>
                        <Check size={14} color="var(--emerald)" />
                        تم نسخ رابط العمق المباشر
                      </>
                    ) : (
                      <>
                        <Link2 size={14} />
                        نسخ رابط العمق المباشر
                      </>
                    )}
                  </button>

                  <div className="wallpaper-footer">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Download size={13} />
                      <span className="mono">{wp.downloads_count || 0}</span> تحميل
                    </span>
                    {isHttpUrl(wp.image_url) ? (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                        {isDual && isHttpUrl(wp.night_image_url) && (
                          <a
                            href={wp.night_image_url}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: 'var(--sky)', textDecoration: 'none', fontWeight: 600 }}
                          >
                            أصل الليل ↗
                          </a>
                        )}
                        <a
                          href={wp.image_url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 600 }}
                        >
                          {isDual ? 'أصل النهار ↗' : 'عرض الأصل ↗'}
                        </a>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--sky)', fontWeight: 600 }}>أصل مدمج أوفلاين</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Wallpaper Modal (includes pre-cutout PNG upload fields for depth wallpapers) */}
      {editTarget && editForm && (
        <div
          className="modal-backdrop"
          onClick={() => closeEditModal({ cleanupOrphans: true })}
        >
          <div
            className="modal-box"
            style={{ maxWidth: 680 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`تعديل الخلفية ${editTarget.title_ar}`}
          >
            <div className="modal-head">
              <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Pencil size={17} />
                تعديل الخلفية
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                disabled={editSaving || editFgUploading || editNightFgUploading}
                onClick={() => closeEditModal({ cleanupOrphans: true })}
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEditWallpaper}>
              <div className="form-grid cols-2" style={{ marginBottom: 14 }}>
                <div className="field">
                  <label className="field-label" htmlFor="edit-wp-ar">
                    العنوان بالعربية *
                  </label>
                  <input
                    id="edit-wp-ar"
                    className="input"
                    value={editForm.title_ar}
                    onChange={(e) => setEditForm((p) => ({ ...p, title_ar: e.target.value }))}
                    required
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="edit-wp-en">
                    العنوان بالإنجليزية <span className="field-hint">(اختياري)</span>
                  </label>
                  <input
                    id="edit-wp-en"
                    className="input ltr"
                    value={editForm.title_en}
                    onChange={(e) => setEditForm((p) => ({ ...p, title_en: e.target.value }))}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="edit-wp-cat">
                    تصنيف المعرض / المزاج <span className="field-hint">(لتصفية المعرض بجانب النوع)</span>
                  </label>
                  <select
                    id="edit-wp-cat"
                    className="select"
                    value={editForm.category_slug}
                    onChange={(e) => setEditForm((p) => ({ ...p, category_slug: e.target.value }))}
                  >
                    {categories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {MOOD_TAG_MAP[cat.slug]?.labelAr || cat.name_ar} ({cat.name_en})
                      </option>
                    ))}
                  </select>
                  {availableMoodTags.length > 0 && (
                    <div className="mood-tag-picker" role="group" aria-label="وسوم مزاج الخلفية السريعة">
                      {availableMoodTags.map((tag) => {
                        const Icon = tag.icon;
                        const active = editForm.category_slug === tag.slug;
                        return (
                          <button
                            key={tag.slug}
                            type="button"
                            className={`chip${active ? ' active' : ''}`}
                            style={{ padding: '4px 10px', fontSize: '0.73rem' }}
                            onClick={() => setEditForm((p) => ({ ...p, category_slug: tag.slug }))}
                          >
                            <Icon size={12} />
                            {tag.labelAr}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="edit-wp-sort">
                    ترتيب العرض
                  </label>
                  <input
                    id="edit-wp-sort"
                    type="number"
                    className="input mono"
                    value={editForm.sort_order}
                    onChange={(e) => setEditForm((p) => ({ ...p, sort_order: e.target.value }))}
                  />
                </div>
              </div>

              {!editTarget.is_builtin && (
                <div className="field" style={{ marginBottom: 14 }}>
                  <span className="field-label">نوع الخلفية</span>
                  <div className="segmented">
                    {WALLPAPER_TYPES.map((t) => {
                      const Icon = t.icon;
                      const needsNight = hasNightVariant(t.value) && !editTarget.night_image_url;
                      return (
                        <button
                          key={t.value}
                          type="button"
                          disabled={needsNight}
                          className={`segmented-btn${editForm.wallpaper_type === t.value ? ' active' : ''}`}
                          onClick={() => setEditForm((p) => ({ ...p, wallpaper_type: t.value }))}
                          title={needsNight ? 'تتطلب هذه الصيغة وجود صورة ليل مرفوعة' : t.label}
                        >
                          <Icon size={14} />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="field" style={{ marginBottom: 14 }}>
                <span className="field-label">الجمهور المستهدف</span>
                <div className="segmented">
                  {AUDIENCE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`segmented-btn${editForm.target_audience === opt.value ? ' active' : ''}`}
                      onClick={() => setEditForm((p) => ({ ...p, target_audience: opt.value }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {hasDepthSupport(editForm.wallpaper_type) && (
                <div className="cutout-section-box">
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      marginBottom: 12,
                    }}
                  >
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}>
                      <Scissors size={15} color="var(--emerald)" />
                      طبقات العزل الجاهزة (PNG شفاف — اختياري)
                    </strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                      {editForm.foreground_url?.trim() && (
                        <span className="badge badge-emerald">عزل جاهز ✓</span>
                      )}
                      <button
                        type="button"
                        className="btn btn-emerald btn-sm"
                        disabled={editSaving || editFgUploading || editNightFgUploading}
                        onClick={() =>
                          setCutoutStudio({
                            mode: 'edit',
                            variant: 'day',
                            sourceUrl: isHttpUrl(editTarget.image_url) ? editTarget.image_url : '',
                            existingForegroundUrl: editForm.foreground_url || '',
                            title: editForm.title_ar.trim() || editTarget.title_ar,
                          })
                        }
                      >
                        <Sparkles size={13} />
                        {editForm.wallpaper_type === 'depth_dual_day_night'
                          ? 'استوديو النهار'
                          : 'استوديو العزل'}
                      </button>
                      {editForm.wallpaper_type === 'depth_dual_day_night' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={editSaving || editFgUploading || editNightFgUploading}
                          onClick={() =>
                            setCutoutStudio({
                              mode: 'edit',
                              variant: 'night',
                              sourceUrl: isHttpUrl(editTarget.night_image_url)
                                ? editTarget.night_image_url
                                : '',
                              existingForegroundUrl: editForm.night_foreground_url || '',
                              title: editForm.title_ar.trim() || editTarget.title_ar,
                            })
                          }
                        >
                          <Moon size={13} color="var(--sky)" />
                          استوديو الليل
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <LosslessImagePickerField
                      id="edit-wp-foreground-url"
                      label="طبقة العزل الجاهزة (PNG شفاف)"
                      hint={
                        editForm.wallpaper_type === 'depth_dual_day_night'
                          ? '(اختياري — لنسخة النهار)'
                          : '(اختياري — PNG أصلي بدون ضغط)'
                      }
                      value={editForm.foreground_url}
                      onChange={(url) => setEditForm((p) => ({ ...p, foreground_url: url }))}
                      onUploadingChange={setEditFgUploading}
                      onUploadedUrl={(_url, path) => {
                        if (path) editCutoutPathsRef.current.push(path);
                      }}
                      notify={notify}
                      disabled={editSaving}
                      accept="image/png"
                      storageFolder="cutouts"
                      pngOnly
                      checkerboard
                      buttonLabel="رفع PNG شفاف"
                      removeLabel="إزالة طبقة العزل"
                      previewMaxHeight={200}
                      placeholder="https://.../cutout.png"
                    />

                    {editForm.wallpaper_type === 'depth_dual_day_night' && (
                      <LosslessImagePickerField
                        id="edit-wp-night-foreground-url"
                        label="طبقة عزل الليل الجاهزة (PNG شفاف)"
                        hint="(اختياري — لنسخة الليل)"
                        value={editForm.night_foreground_url}
                        onChange={(url) => setEditForm((p) => ({ ...p, night_foreground_url: url }))}
                        onUploadingChange={setEditNightFgUploading}
                        onUploadedUrl={(_url, path) => {
                          if (path) editCutoutPathsRef.current.push(path);
                        }}
                        notify={notify}
                        disabled={editSaving}
                        accept="image/png"
                        storageFolder="cutouts"
                        pngOnly
                        checkerboard
                        buttonLabel="رفع PNG الليل"
                        removeLabel="إزالة عزل الليل"
                        previewMaxHeight={200}
                        placeholder="https://.../night_cutout.png"
                      />
                    )}
                  </div>
                </div>
              )}

              {hasDepthSupport(editForm.wallpaper_type) && (
                <div className="switch-row" style={{ marginBottom: 14 }}>
                  <div className="switch-meta">
                    <span className="switch-title">
                      <Paintbrush size={14} color="var(--emerald)" />
                      السماح للمستخدم بتعديل العزل (🖌️)
                    </span>
                    <span className="switch-desc">
                      يتيح للمستخدمين داخل التطبيق تعديل طبقة العزل يدوياً بالفرشاة لهذه الخلفية
                    </span>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(editForm.allow_user_cutout_edit)}
                    onChange={(v) => setEditForm((p) => ({ ...p, allow_user_cutout_edit: v }))}
                    tone="emerald"
                    ariaLabel="السماح للمستخدم بتعديل العزل"
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={editSaving || editFgUploading || editNightFgUploading}
                  onClick={() => closeEditModal({ cleanupOrphans: true })}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={editSaving || editFgUploading || editNightFgUploading}
                >
                  {editSaving ? (
                    <>
                      <Loader2 size={15} className="spinner" /> جاري الحفظ...
                    </>
                  ) : (
                    <>
                      <Save size={15} /> حفظ التعديلات
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive In-Browser Depth Cutout Studio Modal */}
      <DepthCutoutStudioModal
        open={Boolean(cutoutStudio)}
        sourceFile={cutoutStudio?.sourceFile || null}
        sourceUrl={cutoutStudio?.sourceUrl || ''}
        existingForegroundUrl={cutoutStudio?.existingForegroundUrl || ''}
        title={cutoutStudio?.title || ''}
        variant={cutoutStudio?.variant || 'day'}
        onClose={() => setCutoutStudio(null)}
        onSaved={handleCutoutStudioSaved}
        notify={notify}
      />

      {/* Manage Categories Modal */}
      {showCategoriesModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowCategoriesModal(false)}
        >
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-head">
              <h2>إدارة أقسام الخلفيات</h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setShowCategoriesModal(false)}
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleAddCategory}
              className="glass-subcard"
              style={{ padding: 14, marginBottom: 16 }}
            >
              <div className="form-grid cols-2" style={{ marginBottom: 12 }}>
                <div className="field">
                  <label className="field-label" htmlFor="cat-ar">
                    الاسم بالعربية *
                  </label>
                  <input
                    id="cat-ar"
                    className="input"
                    placeholder="مثال: فضاء"
                    value={catNameAr}
                    onChange={(e) => setCatNameAr(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="cat-en">
                    الاسم بالإنجليزية *
                  </label>
                  <input
                    id="cat-en"
                    className="input ltr"
                    placeholder="Space"
                    value={catNameEn}
                    onChange={(e) => {
                      setCatNameEn(e.target.value);
                      if (!catSlug || catSlug === slugifyCategory(catNameEn)) {
                        setCatSlug(slugifyCategory(e.target.value));
                      }
                    }}
                    required
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="cat-slug">
                    المعرف (Slug) *
                  </label>
                  <input
                    id="cat-slug"
                    className="input mono"
                    placeholder="space"
                    value={catSlug}
                    onChange={(e) => setCatSlug(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="cat-order">
                    الترتيب
                  </label>
                  <input
                    id="cat-order"
                    type="number"
                    className="input mono"
                    value={catSortOrder}
                    onChange={(e) => setCatSortOrder(e.target.value)}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={catSaving}
              >
                <Plus size={15} />
                {catSaving ? 'جاري الإضافة...' : 'إضافة القسم'}
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="glass-subcard"
                  style={{
                    padding: '10px 13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <strong>{cat.name_ar}</strong>{' '}
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                      ({cat.name_en})
                    </span>
                    <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {cat.slug} • ترتيب: {cat.sort_order}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ToggleSwitch
                      checked={cat.is_active}
                      onChange={() => handleToggleCategoryActive(cat)}
                      tone="emerald"
                      ariaLabel={`تفعيل قسم ${cat.name_ar}`}
                    />
                    <button
                      type="button"
                      className="btn btn-danger btn-icon"
                      style={{ width: 30, height: 30 }}
                      onClick={() => setDeleteCategoryTarget(cat)}
                      aria-label={`حذف قسم ${cat.name_ar}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.is_builtin ? 'إخفاء الخلفية المدمجة' : 'حذف الخلفية السحابية'}
        message={
          deleteTarget?.is_builtin
            ? `سيتم إخفاء الخلفية المدمجة "${deleteTarget?.title_ar || ''}" فوراً من التطبيق عبر المزامنة الفورية، ويمكنك استعادتها في أي وقت من فلتر "مخفية".`
            : hasNightVariant(deleteTarget?.wallpaper_type) && deleteTarget?.night_image_url
              ? `هل أنت متأكد من حذف الخلفية "${deleteTarget?.title_ar || ''}"؟ سيتم حذف صورتي النهار والليل الأصليتين والصورة المصغّرة نهائياً.`
              : `هل أنت متأكد من حذف الخلفية "${deleteTarget?.title_ar || ''}"؟ سيتم حذف الصورة الأصلية والمصغّرة نهائياً.`
        }
        confirmText={deleteTarget?.is_builtin ? 'إخفاء من التطبيق' : 'تأكيد الحذف'}
        busy={deleting}
        onConfirm={confirmDeleteOrHideWallpaper}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteCategoryTarget)}
        title="حذف القسم"
        message={`هل أنت متأكد من حذف القسم "${deleteCategoryTarget?.name_ar || ''}"؟`}
        busy={deleting}
        onConfirm={confirmDeleteCategory}
        onCancel={() => setDeleteCategoryTarget(null)}
      />
    </section>
  );
}
