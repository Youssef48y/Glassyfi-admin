export function formatDateAr(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDateAr(isoString) {
  if (!isoString) return 'مدى الحياة';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatRelativeTimeAr(isoString) {
  if (!isoString) return 'غير معروف';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'الآن';
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `منذ ${days} يوم`;
  return formatShortDateAr(isoString);
}

export function slugifyCategory(input) {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function generateRandomPromoCode(prefix = 'VITRIFY') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

export function formatDurationAr({ duration_minutes = 0, duration_days = 0 }) {
  const mins = Number(duration_minutes) || 0;
  const days = Number(duration_days) || 0;

  if (mins <= 0 && days <= 0) return 'مدى الحياة';
  if (mins > 0) {
    if (mins % 1440 === 0) return `${mins / 1440} يوم`;
    if (mins % 60 === 0) return `${mins / 60} ساعة`;
    return `${mins} دقيقة`;
  }
  return `${days} يوم`;
}

export function computeDurationSpec(amount, unit) {
  if (unit === 'lifetime') {
    return {
      totalMinutes: 0,
      daysCompat: 0,
      labelAr: 'مدى الحياة',
      buildExpiryIso: () => null,
    };
  }

  const n = Math.max(1, Math.floor(Number(amount) || 1));
  if (unit === 'minutes') {
    return {
      totalMinutes: n,
      daysCompat: 0,
      labelAr: `${n} دقيقة`,
      buildExpiryIso: (baseDate = new Date()) =>
        new Date(baseDate.getTime() + n * 60 * 1000).toISOString(),
    };
  }
  if (unit === 'hours') {
    return {
      totalMinutes: n * 60,
      daysCompat: 0,
      labelAr: `${n} ساعة`,
      buildExpiryIso: (baseDate = new Date()) =>
        new Date(baseDate.getTime() + n * 60 * 60 * 1000).toISOString(),
    };
  }
  // days
  return {
    totalMinutes: n * 1440,
    daysCompat: n,
    labelAr: `${n} يوم`,
    buildExpiryIso: (baseDate = new Date()) =>
      new Date(baseDate.getTime() + n * 24 * 60 * 60 * 1000).toISOString(),
  };
}

export function getProStatusInfo(user) {
  if (!user?.is_pro) {
    return { active: false, label: 'مجاني', detail: null };
  }
  if (!user.pro_expires_at) {
    return { active: true, label: 'Pro مدى الحياة', detail: 'اشتراك دائم' };
  }
  const expires = new Date(user.pro_expires_at);
  const diffMs = expires.getTime() - Date.now();
  if (diffMs <= 0) {
    return {
      active: false,
      label: 'Pro منتهي',
      detail: `انتهى في ${formatDateAr(user.pro_expires_at)}`,
    };
  }

  const minsLeft = Math.ceil(diffMs / 60000);
  if (minsLeft < 60) {
    return {
      active: true,
      label: 'Pro نشط',
      detail: `متبقي ${minsLeft} دقيقة (${formatDateAr(user.pro_expires_at)})`,
    };
  }
  const hoursLeft = Math.floor(minsLeft / 60);
  if (hoursLeft < 48) {
    return {
      active: true,
      label: 'Pro نشط',
      detail: `متبقي ${hoursLeft} ساعة (${formatDateAr(user.pro_expires_at)})`,
    };
  }
  return {
    active: true,
    label: 'Pro نشط',
    detail: `حتى ${formatDateAr(user.pro_expires_at)}`,
  };
}

export const ONLINE_WINDOW_MS = 45_000;

export function isUserOnline(user, nowMs = Date.now()) {
  if (!user?.is_online || !user?.last_seen_at) return false;
  const seenMs = new Date(user.last_seen_at).getTime();
  if (Number.isNaN(seenMs)) return false;
  return nowMs - seenMs <= ONLINE_WINDOW_MS;
}

export function formatAndroidVersion(raw) {
  const clean = String(raw || '').trim();
  if (!clean) return null;
  if (/^android/i.test(clean)) return clean;
  return `Android ${clean}`;
}

export function computeExpirySpec(amount, unit) {
  if (unit === 'never') {
    return {
      durationMs: 0,
      labelAr: 'بدون انتهاء (دائم)',
      buildExpiresAtIso: () => null,
    };
  }

  const n = Math.max(1, Math.floor(Number(amount) || 1));
  if (unit === 'seconds') {
    const durationMs = n * 1000;
    return {
      durationMs,
      labelAr: n === 1 ? 'ثانية واحدة' : `${n} ثانية`,
      buildExpiresAtIso: (nowMs = Date.now()) =>
        new Date(nowMs + durationMs).toISOString(),
    };
  }
  if (unit === 'minutes') {
    const durationMs = n * 60 * 1000;
    return {
      durationMs,
      labelAr: n === 1 ? 'دقيقة واحدة' : `${n} دقيقة`,
      buildExpiresAtIso: (nowMs = Date.now()) =>
        new Date(nowMs + durationMs).toISOString(),
    };
  }
  if (unit === 'hours') {
    const durationMs = n * 60 * 60 * 1000;
    return {
      durationMs,
      labelAr: n === 1 ? 'ساعة واحدة' : `${n} ساعة`,
      buildExpiresAtIso: (nowMs = Date.now()) =>
        new Date(nowMs + durationMs).toISOString(),
    };
  }
  // days
  const durationMs = n * 24 * 60 * 60 * 1000;
  return {
    durationMs,
    labelAr: n === 1 ? 'يوم واحد' : `${n} يوم`,
    buildExpiresAtIso: (nowMs = Date.now()) =>
      new Date(nowMs + durationMs).toISOString(),
  };
}

export function getPopupExpiryInfo(expiresAt, nowMs = Date.now()) {
  if (!expiresAt) {
    return {
      hasExpiry: false,
      expired: false,
      label: 'دائمة',
      className: 'badge-neutral',
    };
  }

  const expMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expMs)) {
    return {
      hasExpiry: false,
      expired: false,
      label: 'دائمة',
      className: 'badge-neutral',
    };
  }

  const diffMs = expMs - nowMs;
  if (diffMs <= 0) {
    return {
      hasExpiry: true,
      expired: true,
      label: 'منتهية',
      className: 'badge-rose',
    };
  }

  const secs = Math.ceil(diffMs / 1000);
  if (secs < 60) {
    return {
      hasExpiry: true,
      expired: false,
      label: `تنتهي خلال ${secs} ثانية`,
      className: 'badge-amber',
    };
  }

  const mins = Math.ceil(secs / 60);
  if (mins < 60) {
    return {
      hasExpiry: true,
      expired: false,
      label: `تنتهي خلال ${mins} دقيقة`,
      className: 'badge-amber',
    };
  }

  const hours = Math.ceil(mins / 60);
  if (hours < 48) {
    return {
      hasExpiry: true,
      expired: false,
      label: `تنتهي خلال ${hours} ساعة`,
      className: 'badge-amber',
    };
  }

  const days = Math.ceil(hours / 24);
  return {
    hasExpiry: true,
    expired: false,
    label: `تنتهي خلال ${days} يوم`,
    className: 'badge-amber',
  };
}

/**
 * Normalizes app_config.update_target_audience into canonical channels:
 * - 'all' (public rollout for everyone)
 * - 'lab' (testers & developers)
 * - 'dev' (developers only)
 */
export function normalizeUpdateAudience(rawAudience) {
  const clean = String(rawAudience || 'all').trim().toLowerCase();
  if (clean === 'dev' || clean === 'developers' || clean === 'dev_users') return 'dev';
  if (clean === 'lab' || clean === 'testers_and_devs' || clean === 'lab_users') return 'lab';
  return 'all';
}

/**
 * Resolves effective public & latest version codes from app_config.
 */
export function getVersionPolicy(appConfig) {
  const latestCode = Math.max(1, Number(appConfig?.latest_version_code) || 1);
  const audience = normalizeUpdateAudience(appConfig?.update_target_audience);
  const rawPublic = Number(appConfig?.public_latest_version_code);
  const hasExplicitPublic = Number.isFinite(rawPublic) && rawPublic >= 1;

  const publicCode =
    audience === 'all'
      ? latestCode
      : hasExplicitPublic
        ? Math.floor(rawPublic)
        : Math.max(1, latestCode - 1);

  return {
    audience,
    latestCode,
    publicCode,
    isStagedRollout: audience !== 'all' && latestCode > publicCode,
  };
}

/**
 * Normalizes a user's role into 'dev' | 'lab' | 'normal'.
 */
export function getUserRoleKey(user) {
  const role = String(user?.role || '').trim().toLowerCase();
  if (role === 'dev' || role === 'developer' || user?.is_developer) return 'dev';
  if (role === 'lab' || role === 'tester' || user?.is_tester) return 'lab';
  return 'normal';
}

/**
 * Computes the effective expected version code for a user based on their role
 * and appConfig.update_target_audience.
 */
export function getExpectedVersionCode(user, appConfig) {
  const { audience, latestCode, publicCode } = getVersionPolicy(appConfig);
  const roleKey = getUserRoleKey(user);

  if (audience === 'all') return latestCode;
  if (audience === 'dev') {
    return roleKey === 'dev' ? latestCode : publicCode;
  }
  if (audience === 'lab') {
    return roleKey === 'dev' || roleKey === 'lab' ? latestCode : publicCode;
  }
  return publicCode;
}

/**
 * Role-aware outdated check: returns true only when a user's app_version_code
 * is lower than the version code expected for their role.
 */
export function isUserOutdated(user, appConfig) {
  const userVCode = Math.max(1, Number(user?.app_version_code) || 1);
  const expectedCode = getExpectedVersionCode(user, appConfig);
  return userVCode < expectedCode;
}

/**
 * Returns complete role-aware version status metadata and optional pre-release badge
 * when a user is running a build newer than public_latest_version_code.
 */
export function getUserVersionStatus(user, appConfig) {
  const userVersionCode = Math.max(1, Number(user?.app_version_code) || 1);
  const { audience, latestCode, publicCode, isStagedRollout } = getVersionPolicy(appConfig);
  const expectedVersionCode = getExpectedVersionCode(user, appConfig);
  const roleKey = getUserRoleKey(user);
  const isOutdated = userVersionCode < expectedVersionCode;
  const isAheadOfPublic = userVersionCode > publicCode;

  let prereleaseBadge = null;
  if (isAheadOfPublic) {
    if (roleKey === 'dev') {
      prereleaseBadge = { label: 'نسخة مطورين', className: 'badge-sky' };
    } else if (roleKey === 'lab') {
      prereleaseBadge = { label: 'تجريبي', className: 'badge-emerald' };
    } else {
      prereleaseBadge = { label: 'تجريبي', className: 'badge-sky' };
    }
  }

  return {
    audience,
    roleKey,
    userVersionCode,
    expectedVersionCode,
    publicVersionCode: publicCode,
    latestVersionCode: latestCode,
    isStagedRollout,
    isOutdated,
    isAheadOfPublic,
    prereleaseBadge,
  };
}

/**
 * Consistent device title formatting: nickname first (if any), real hardware model secondary.
 * Accepts a user object (with device_nickname/device_model), or a model string plus an optional lookup.
 */
export function getDeviceDisplayInfo(userOrModel, userMap = null, deviceId = null) {
  let user = null;
  if (userOrModel && typeof userOrModel === 'object') {
    user = userOrModel;
  } else if (userMap && deviceId) {
    user = typeof userMap.get === 'function' ? userMap.get(deviceId) : userMap[deviceId];
  }
  const fallbackModel = typeof userOrModel === 'string' ? userOrModel : '';
  const nickname = String(user?.device_nickname || '').trim();
  const model = String(user?.device_model || fallbackModel || '').trim();
  const hasNickname = nickname.length > 0;
  return {
    nickname,
    model,
    hasNickname,
    primaryTitle: hasNickname ? nickname : model || 'جهاز غير معروف',
    secondaryModel: hasNickname ? model : '',
    fullLabel: hasNickname ? (model ? `${nickname} (${model})` : nickname) : model || 'جهاز غير معروف',
  };
}
