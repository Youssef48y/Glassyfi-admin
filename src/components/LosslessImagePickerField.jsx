import { useEffect, useState } from 'react';
import { Upload, Loader2, X, Image as ImageIcon } from 'lucide-react';
import { supabase, WALLPAPERS_BUCKET } from '../lib/supabase';
import {
  formatFileSize,
  getExtensionFromFile,
  generateUniqueId,
} from '../lib/imageUtils';

const DEFAULT_MAX_BYTES = 25 * 1024 * 1024; // 25MB

export function LosslessImagePickerField({
  id = 'lossless-img',
  label = 'رابط الصورة أو اختيار من المعرض',
  hint = '(اختياري — يُرفع بالجودة الأصلية 100%)',
  value = '',
  onChange,
  notify,
  disabled = false,
  placeholder = 'https://...',
  maxBytes = DEFAULT_MAX_BYTES,
  onUploadingChange,
  onUploadedUrl,
  showPreview = true,
  previewMaxHeight = 160,
  accept = 'image/*',
  storageFolder = 'media',
  pngOnly = false,
  checkerboard = false,
  removeLabel = 'إزالة الصورة',
  buttonLabel = 'اختيار من المعرض',
}) {
  const [uploading, setUploading] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const [uploadedSize, setUploadedSize] = useState(null);

  useEffect(() => {
    setPreviewError(false);
  }, [value]);

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (pngOnly) {
        const nameLower = String(file.name || '').toLowerCase();
        const isPng =
          file.type === 'image/png' ||
          ((!file.type || file.type === 'application/octet-stream') && nameLower.endsWith('.png'));
        if (!isPng) {
          notify?.('يرجى اختيار ملف PNG شفاف فقط (.png)', 'error');
          return;
        }
      } else if (file.type && !file.type.startsWith('image/')) {
        notify?.('يرجى اختيار ملف صورة صالح من المعرض', 'error');
        return;
      }
      if (file.size > maxBytes) {
        notify?.(
          `حجم الصورة يتجاوز الحد الأقصى المسموح (${formatFileSize(maxBytes)})`,
          'error',
        );
        return;
      }

      const ext = pngOnly ? 'png' : getExtensionFromFile(file);
      const contentType = pngOnly
        ? 'image/png'
        : file.type ||
          (ext === 'png'
            ? 'image/png'
            : ext === 'webp'
              ? 'image/webp'
              : 'image/jpeg');

      setUploading(true);
      onUploadingChange?.(true);

      // Upload the 100% untouched original File object byte-for-byte (ZERO canvas compression/resizing)
      const folder = String(storageFolder || 'media').replace(/^\/+|\/+$/g, '') || 'media';
      const storagePath = `${folder}/${generateUniqueId()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from(WALLPAPERS_BUCKET)
        .upload(storagePath, file, {
          contentType,
          cacheControl: '31536000',
          upsert: false,
        });

      if (uploadError) {
        throw new Error(uploadError.message || 'فشل رفع الصورة إلى التخزين السحابي');
      }

      const { data: urlData } = supabase.storage
        .from(WALLPAPERS_BUCKET)
        .getPublicUrl(storagePath);

      if (!urlData?.publicUrl) {
        throw new Error('تعذر استخراج الرابط العام للصورة المرفوعة');
      }

      onChange(urlData.publicUrl);
      onUploadedUrl?.(urlData.publicUrl, storagePath);
      setUploadedSize(file.size);
      setPreviewError(false);
      notify?.(
        pngOnly
          ? `تم رفع طبقة العزل PNG الأصلية بدون ضغط (${formatFileSize(file.size)}) بنجاح`
          : `تم رفع الصورة الأصلية بدون ضغط (${formatFileSize(file.size)}) بنجاح 🖼️`,
        'success',
      );
    } catch (err) {
      notify?.(`تعذر رفع الصورة: ${err.message}`, 'error');
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      e.target.value = '';
    }
  }

  const trimmed = String(value || '').trim();

  return (
    <div className="field">
      <div className="field-label">
        <label htmlFor={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <ImageIcon size={14} />
          {label}
          {hint && <span className="field-hint">{hint}</span>}
        </label>

        <label
          className="btn btn-secondary btn-sm"
          style={{
            cursor: disabled || uploading ? 'wait' : 'pointer',
            opacity: disabled ? 0.6 : 1,
          }}
        >
          <input
            type="file"
            accept={accept}
            style={{ display: 'none' }}
            disabled={disabled || uploading}
            onChange={handleFileSelect}
          />
          {uploading ? (
            <>
              <Loader2 size={13} className="spinner" /> جاري الرفع...
            </>
          ) : (
            <>
              <Upload size={13} /> {buttonLabel}
            </>
          )}
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          id={id}
          type="text"
          inputMode="url"
          className="input ltr"
          placeholder={placeholder}
          value={value}
          disabled={disabled || uploading}
          onChange={(e) => {
            setUploadedSize(null);
            onChange(e.target.value);
          }}
        />
        {trimmed && (
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            disabled={disabled || uploading}
            onClick={() => {
              setUploadedSize(null);
              onChange('');
            }}
            title={removeLabel}
            aria-label={removeLabel}
          >
            <X size={15} />
          </button>
        )}
      </div>

      {uploadedSize && trimmed && (
        <span className="field-hint" style={{ color: 'var(--emerald)' }}>
          مرفوعة بالجودة الأصلية 100% ({formatFileSize(uploadedSize)})
        </span>
      )}

      {showPreview && trimmed && !previewError && (
        checkerboard ? (
          <div className="cutout-preview-wrap" style={{ marginTop: 8 }}>
            <div className="cutout-checkerboard" style={{ maxHeight: previewMaxHeight }}>
              <img
                src={trimmed}
                alt="معاينة طبقة العزل الشفافة"
                style={{ maxHeight: previewMaxHeight - 16 }}
                onError={() => setPreviewError(true)}
              />
            </div>
            <div className="cutout-preview-bar">
              <span className="field-hint" style={{ color: 'var(--emerald)' }}>
                معاينة الشفافية (PNG شفاف)
              </span>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                disabled={disabled || uploading}
                onClick={() => {
                  setUploadedSize(null);
                  onChange('');
                }}
              >
                <X size={13} /> {removeLabel}
              </button>
            </div>
          </div>
        ) : (
          <img
            src={trimmed}
            alt="معاينة الصورة"
            className="push-preview-img"
            style={{ maxHeight: previewMaxHeight, marginTop: 6 }}
            onError={() => setPreviewError(true)}
          />
        )
      )}
    </div>
  );
}
