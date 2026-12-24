import { VITRIFY_FONT_CATALOG, resolveVitrifyFont } from './widgetStudioSchema.js';

const loadedSingleGoogleFonts = new Set();
const loadedCloudFontFaces = new Map();
let studioBatchLoaded = false;

/**
 * Builds the 2 batched Google Fonts CSS2 stylesheet URLs (Arabic batch + English/Display batch)
 * directly from VITRIFY_FONT_CATALOG.
 * Single-weight display families omit :wght@... so both batched URLs return HTTP 200 cleanly.
 */
export function buildBatchedGoogleFontsUrls() {
  const arFamilies = VITRIFY_FONT_CATALOG.filter(
    (f) => f.group === 'ar' && f.googleFamily && !f.preloadedInIndex,
  ).map((f) => `family=${f.googleFamily}`);

  const enFamilies = VITRIFY_FONT_CATALOG.filter(
    (f) => f.group === 'en' && f.googleFamily && !f.preloadedInIndex,
  ).map((f) => `family=${f.googleFamily}`);

  return {
    arUrl: arFamilies.length
      ? `https://fonts.googleapis.com/css2?${arFamilies.join('&')}&display=swap`
      : null,
    enUrl: enFamilies.length
      ? `https://fonts.googleapis.com/css2?${enFamilies.join('&')}&display=swap`
      : null,
  };
}

function injectStylesheetLink(id, href) {
  if (typeof document === 'undefined' || !href) return;
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

/**
 * Lazily loads all 34 Vitrify Google Fonts on demand when Widget Studio opens
 * (only 2 cached stylesheet requests — zero overhead on non-Studio admin tabs).
 */
export function ensureVitrifyStudioFontsLoaded() {
  if (typeof document === 'undefined' || studioBatchLoaded) return;
  studioBatchLoaded = true;
  const { arUrl, enUrl } = buildBatchedGoogleFontsUrls();
  if (arUrl) injectStylesheetLink('vitrify-studio-fonts-ar', arUrl);
  if (enUrl) injectStylesheetLink('vitrify-studio-fonts-en', enUrl);
}

/**
 * Ensures a single Vitrify font is loaded when a canvas renders standalone.
 */
export function ensureVitrifyFontLoaded(fontId) {
  if (typeof document === 'undefined' || studioBatchLoaded) return;
  const entry = resolveVitrifyFont(fontId);
  if (!entry || !entry.googleFamily || entry.preloadedInIndex) return;
  if (loadedSingleGoogleFonts.has(entry.googleFamily)) return;
  loadedSingleGoogleFonts.add(entry.googleFamily);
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

export function getLoadedCloudFontFamily(url) {
  if (!url || typeof url !== 'string') return null;
  return loadedCloudFontFaces.get(url.trim()) || null;
}

/**
 * Dynamically loads a custom uploaded .ttf/.otf cloud font via FontFace API.
 */
export async function ensureCloudFontLoaded(url) {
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
