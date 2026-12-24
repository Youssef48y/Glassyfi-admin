import {
  supabase,
  SUPABASE_URL,
  WALLPAPERS_BUCKET,
  WIDGET_ASSETS_BUCKET,
} from './supabase';

export const MAX_WALLPAPER_BYTES = 25 * 1024 * 1024; // 25MB
export const MAX_WIDGET_IMAGE_BYTES = 15 * 1024 * 1024; // 15MB
export const MAX_WIDGET_FONT_BYTES = 10 * 1024 * 1024; // 10MB
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateImageFile(file) {
  if (!file) return 'لم يتم اختيار ملف';
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return 'الصيغة غير مدعومة. الصيغ المسموحة: JPG, PNG, WebP';
  }
  if (file.size > MAX_WALLPAPER_BYTES) {
    return 'حجم الملف يتجاوز الحد الأقصى المسموح (25 ميجابايت)';
  }
  return null;
}

export function getExtensionFromFile(file) {
  const nameExt = file.name?.split('.').pop()?.toLowerCase();
  if (nameExt && ['jpg', 'jpeg', 'png', 'webp'].includes(nameExt)) {
    return nameExt === 'jpeg' ? 'jpg' : nameExt;
  }
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

export function formatFileSize(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Generates a lightweight WebP thumbnail via an offscreen canvas without touching
 * the original File object (so the full-res upload stays 100% lossless & untouched).
 */
export async function generateThumbnailBlob(file, maxDimension = 480, quality = 0.78) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('تعذر قراءة الصورة لتوليد المصغّرة'));
      image.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Prefer WebP; gracefully fall back to JPEG if browser lacks WebP encoder
    const webpBlob = await new Promise((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/webp', quality),
    );
    if (webpBlob && webpBlob.type === 'image/webp') {
      return { blob: webpBlob, ext: 'webp', contentType: 'image/webp' };
    }

    const jpegBlob = await new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('فشل توليد الصورة المصغّرة'))),
        'image/jpeg',
        0.82,
      ),
    );
    return { blob: jpegBlob, ext: 'jpg', contentType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Extracts the bucket-relative storage path from a Supabase public object URL.
 */
export function extractStoragePath(publicUrl) {
  if (!publicUrl || typeof publicUrl !== 'string') return null;
  const marker = `${SUPABASE_URL}/storage/v1/object/public/${WALLPAPERS_BUCKET}/`;
  if (!publicUrl.startsWith(marker)) return null;
  return decodeURIComponent(publicUrl.slice(marker.length).split('?')[0]);
}

export function deriveBadgeType({ is_pro, is_exclusive, is_new }) {
  if (is_pro) return 'pro';
  if (is_exclusive) return 'exclusive';
  if (is_new) return 'new';
  return 'none';
}

export function generateUniqueId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Uploads an untouched File or lossless Blob byte-for-byte into the wallpapers Supabase bucket.
 */
export async function uploadLosslessToBucket(
  fileOrBlob,
  { folder = 'cutouts', ext = 'png', contentType = 'image/png' } = {},
) {
  const cleanFolder = String(folder || 'media').replace(/^\/+|\/+$/g, '') || 'media';
  const cleanExt = String(ext || 'png').replace(/^\.+/, '').toLowerCase() || 'png';
  const storagePath = `${cleanFolder}/${generateUniqueId()}.${cleanExt}`;

  const { error: uploadError } = await supabase.storage
    .from(WALLPAPERS_BUCKET)
    .upload(storagePath, fileOrBlob, {
      contentType,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'فشل رفع الملف إلى التخزين السحابي');
  }

  const { data: urlData } = supabase.storage
    .from(WALLPAPERS_BUCKET)
    .getPublicUrl(storagePath);

  if (!urlData?.publicUrl) {
    throw new Error('تعذر استخراج الرابط العام للملف المرفوع');
  }

  return {
    publicUrl: urlData.publicUrl,
    storagePath,
    byteSize: fileOrBlob?.size || 0,
  };
}

/**
 * Extracts a bucket-relative storage path from any Supabase public storage URL.
 */
export function extractBucketStoragePath(publicUrl, bucketName = WIDGET_ASSETS_BUCKET) {
  if (!publicUrl || typeof publicUrl !== 'string') return null;
  const marker = `${SUPABASE_URL}/storage/v1/object/public/${bucketName}/`;
  if (!publicUrl.startsWith(marker)) return null;
  return decodeURIComponent(publicUrl.slice(marker.length).split('?')[0]);
}

/**
 * Uploads an image (PNG/WebP/JPG up to 15MB) or cloud font (.ttf/.otf up to 10MB)
 * to the dedicated public `widget-assets` Supabase Storage bucket.
 */
export async function uploadWidgetAsset(file, { folder = 'images' } = {}) {
  if (!file) throw new Error('لم يتم اختيار ملف');

  const isFont = folder === 'fonts';
  const rawName = String(file.name || '').trim();
  const extFromName = rawName.includes('.') ? rawName.split('.').pop().toLowerCase() : '';

  if (isFont) {
    const allowedFontExts = ['ttf', 'otf'];
    const ext = allowedFontExts.includes(extFromName) ? extFromName : '';
    if (!ext) {
      throw new Error('صيغة الخط غير مدعومة. الصيغ المسموحة: TTF أو OTF فقط');
    }
    if (file.size > MAX_WIDGET_FONT_BYTES) {
      throw new Error('حجم ملف الخط يتجاوز الحد الأقصى المسموح (10 ميجابايت)');
    }
    const contentType = ext === 'otf' ? 'font/otf' : 'font/ttf';
    const storagePath = `fonts/${generateUniqueId()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from(WIDGET_ASSETS_BUCKET)
      .upload(storagePath, file, {
        contentType,
        cacheControl: '31536000',
        upsert: false,
      });

    if (uploadError) {
      throw new Error(uploadError.message || 'فشل رفع ملف الخط إلى التخزين السحابي');
    }

    const { data: urlData } = supabase.storage
      .from(WIDGET_ASSETS_BUCKET)
      .getPublicUrl(storagePath);

    if (!urlData?.publicUrl) {
      throw new Error('تعذر استخراج الرابط العام للخط المرفوع');
    }

    return {
      publicUrl: urlData.publicUrl,
      storagePath,
      byteSize: file.size || 0,
      fileName: rawName || `font.${ext}`,
    };
  }

  // Image asset upload (PNG / WebP / JPG)
  const allowedImgExts = ['png', 'webp', 'jpg', 'jpeg'];
  const isImageMime = ALLOWED_MIME_TYPES.includes(file.type);
  const isImageExt = allowedImgExts.includes(extFromName);
  if (!isImageMime && !isImageExt) {
    throw new Error('صيغة الصورة غير مدعومة. الصيغ المسموحة: PNG, WebP, JPG');
  }
  if (file.size > MAX_WIDGET_IMAGE_BYTES) {
    throw new Error('حجم الصورة يتجاوز الحد الأقصى المسموح (15 ميجابايت)');
  }

  const cleanExt =
    extFromName === 'jpeg'
      ? 'jpg'
      : allowedImgExts.includes(extFromName)
        ? extFromName
        : getExtensionFromFile(file);
  const contentType =
    cleanExt === 'png'
      ? 'image/png'
      : cleanExt === 'webp'
        ? 'image/webp'
        : 'image/jpeg';

  const cleanFolder = String(folder || 'images').replace(/^\/+|\/+$/g, '') || 'images';
  const storagePath = `${cleanFolder}/${generateUniqueId()}.${cleanExt}`;

  const { error: uploadError } = await supabase.storage
    .from(WIDGET_ASSETS_BUCKET)
    .upload(storagePath, file, {
      contentType,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'فشل رفع الصورة إلى التخزين السحابي');
  }

  const { data: urlData } = supabase.storage
    .from(WIDGET_ASSETS_BUCKET)
    .getPublicUrl(storagePath);

  if (!urlData?.publicUrl) {
    throw new Error('تعذر استخراج الرابط العام للصورة المرفوعة');
  }

  return {
    publicUrl: urlData.publicUrl,
    storagePath,
    byteSize: file.size || 0,
    fileName: rawName || `asset.${cleanExt}`,
  };
}
