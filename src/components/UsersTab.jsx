import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Ticket,
  Search,
  Crown,
  Ban,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  Clock,
  Copy,
  Check,
  Plus,
  Trash2,
  Wand2,
  X,
  Loader2,
  Sparkles,
  SlidersHorizontal,
  Send,
  KeyRound,
  FlaskConical,
  Code2,
  User as UserIcon,
  Star,
  StickyNote,
  MessageSquareMore,
  ArrowUpCircle,
  Save,
  Activity,
  Bug,
  Cpu,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CheckSquare,
  BellOff,
  Tag,
} from 'lucide-react';
import { supabase, triggerSilentSync, extractEdgeFunctionError } from '../lib/supabase';
import {
  formatDateAr,
  formatRelativeTimeAr,
  formatShortDateAr,
  formatAndroidVersion,
  generateRandomPromoCode,
  getProStatusInfo,
  computeDurationSpec,
  formatDurationAr,
  isUserOnline,
  computeExpirySpec,
  isUserOutdated,
  getUserVersionStatus,
  getVersionPolicy,
  getDeviceDisplayInfo,
} from '../lib/formatters';
import { ROLE_META, MAX_SHOWS_OPTIONS, getScreenLabelAr } from '../lib/constants';
import { ToggleSwitch } from './ToggleSwitch';
import { ConfirmDialog } from './ConfirmDialog';
import { DeepLinkPicker } from './DeepLinkPicker';
import { DurationPicker } from './DurationPicker';
import { ExpiryPicker } from './ExpiryPicker';
import { LosslessImagePickerField } from './LosslessImagePickerField';

export function UsersTab({
  users,
  promoCodes,
  widgets,
  depthTools,
  appConfig,
  analyticsEvents = [],
  appErrors = [],
  loading,
  onRefresh,
  notify,
}) {
  const [subTab, setSubTab] = useState('users'); // 'users' | 'promos'

  // Users Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [copiedCode, setCopiedCode] = useState('');
  const [starringId, setStarringId] = useState('');

  // Bulk Multi-Select Mode state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkModal, setBulkModal] = useState(null); // null | 'push' | 'popup' | 'pro' | 'ban' | 'delete'
  const [bulkBusy, setBulkBusy] = useState(false);

  // Bulk Push form
  const [bulkPushTitle, setBulkPushTitle] = useState('');
  const [bulkPushBody, setBulkPushBody] = useState('');
  const [bulkPushImage, setBulkPushImage] = useState('');
  const [bulkPushDeepLink, setBulkPushDeepLink] = useState('');

  // Bulk Pop-up form
  const [bulkPopTitle, setBulkPopTitle] = useState('');
  const [bulkPopBody, setBulkPopBody] = useState('');
  const [bulkPopImage, setBulkPopImage] = useState('');
  const [bulkPopActionText, setBulkPopActionText] = useState('');
  const [bulkPopDeepLink, setBulkPopDeepLink] = useState('');
  const [bulkPopMaxShows, setBulkPopMaxShows] = useState(1);
  const [bulkPopExpiry, setBulkPopExpiry] = useState({ amount: 0, unit: 'never' });

  // Bulk Pro & Ban forms
  const [bulkProDur, setBulkProDur] = useState({ amount: 30, unit: 'days' });
  const [bulkBanReason, setBulkBanReason] = useState('');

  // Selected user drawer state
  const [selectedDeviceId, setSelectedDeviceId] = useState(null);
  const [proDuration, setProDuration] = useState({ amount: 30, unit: 'days' });
  const [banReasonInput, setBanReasonInput] = useState('');
  const [adminNoteDraft, setAdminNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState('');
  const [savingNickname, setSavingNickname] = useState(false);
  // Inline quick nickname editor on cards
  const [inlineNickId, setInlineNickId] = useState(null);
  const [inlineNickDraft, setInlineNickDraft] = useState('');
  const [inlineNickSaving, setInlineNickSaving] = useState(false);
  const [unlockSearch, setUnlockSearch] = useState('');
  const [unlockDraft, setUnlockDraft] = useState([]);
  const [unlockDirty, setUnlockDirty] = useState(false);

  // Per-user live activity timeline & errors in drawer
  const [drawerEvents, setDrawerEvents] = useState([]);
  const [drawerErrors, setDrawerErrors] = useState([]);
  const [drawerActivityLoading, setDrawerActivityLoading] = useState(false);
  const [expandedUserErrorId, setExpandedUserErrorId] = useState('');

  // Direct Push form inside drawer
  const [directTitle, setDirectTitle] = useState('');
  const [directBody, setDirectBody] = useState('');
  const [directDeepLink, setDirectDeepLink] = useState('');
  const [sendingDirect, setSendingDirect] = useState(false);
  const [drawerBusy, setDrawerBusy] = useState(false);

  // Targeted Single-User Pop-up Modal
  const [popupTargetUser, setPopupTargetUser] = useState(null);
  const [tpTitle, setTpTitle] = useState('');
  const [tpBody, setTpBody] = useState('');
  const [tpImageUrl, setTpImageUrl] = useState('');
  const [tpActionText, setTpActionText] = useState('');
  const [tpDeepLink, setTpDeepLink] = useState('');
  const [tpMaxShows, setTpMaxShows] = useState(1);
  const [tpExpiry, setTpExpiry] = useState({ amount: 0, unit: 'never' });
  const [sendingPopup, setSendingPopup] = useState(false);

  // Live 5-second clock ticker so exact online presence (<= 45s) updates automatically
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  // Load fresh per-user analytics_events & app_errors when drawer opens or realtime updates
  useEffect(() => {
    if (!selectedDeviceId) {
      setDrawerEvents([]);
      setDrawerErrors([]);
      setExpandedUserErrorId('');
      return undefined;
    }

    let cancelled = false;
    setDrawerActivityLoading(true);

    Promise.all([
      supabase
        .from('analytics_events')
        .select('*')
        .eq('device_id', selectedDeviceId)
        .order('created_at', { ascending: false })
        .limit(40),
      supabase
        .from('app_errors')
        .select('*')
        .eq('device_id', selectedDeviceId)
        .order('created_at', { ascending: false })
        .limit(30),
    ])
      .then(([evRes, errRes]) => {
        if (cancelled) return;
        if (Array.isArray(evRes.data)) setDrawerEvents(evRes.data);
        if (Array.isArray(errRes.data)) setDrawerErrors(errRes.data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setDrawerActivityLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDeviceId, analyticsEvents, appErrors]);

  // Promo code form (flexible minutes/hours/days/lifetime)
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoDur, setPromoDur] = useState({ amount: 30, unit: 'days' });
  const [promoMaxUses, setPromoMaxUses] = useState(1);
  const [promoSaving, setPromoSaving] = useState(false);
  const [deletePromoTarget, setDeletePromoTarget] = useState(null);
  const [deletingPromo, setDeletingPromo] = useState(false);
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);

  const versionPolicy = useMemo(() => getVersionPolicy(appConfig), [appConfig]);

  const selectedUser = useMemo(
    () => users.find((u) => u.device_id === selectedDeviceId) || null,
    [users, selectedDeviceId],
  );

  // Combined unlockable catalog (home widgets + depth studio tools)
  const unlockCatalog = useMemo(() => {
    const wItems = widgets.map((w) => ({
      key: w.widget_key,
      title: w.title_ar,
      sub: w.widget_key,
      group: 'ويدجيت',
    }));
    const dItems = depthTools.map((d) => ({
      key: d.tool_key,
      title: d.title_ar,
      sub: d.tool_key,
      group: 'استوديو العمق',
    }));
    return [...wItems, ...dItems];
  }, [widgets, depthTools]);

  const filteredUnlockCatalog = useMemo(() => {
    const q = unlockSearch.trim().toLowerCase();
    if (!q) return unlockCatalog;
    return unlockCatalog.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q) ||
        item.group.includes(q),
    );
  }, [unlockCatalog, unlockSearch]);

  const filterCounts = useMemo(() => {
    const counts = {
      all: users.length,
      online: 0,
      no_push: 0,
      starred: 0,
      outdated: 0,
      pro: 0,
      free: 0,
      promo: 0,
      dev: 0,
      lab: 0,
      banned: 0,
      suspicious: 0,
    };
    users.forEach((u) => {
      const proActive = getProStatusInfo(u).active;
      const outdated = isUserOutdated(u, appConfig);
      const hasNoPush = !u.fcm_token || u.fcm_token.trim() === '';
      if (isUserOnline(u, nowMs)) counts.online += 1;
      if (hasNoPush) counts.no_push += 1;
      if (u.is_starred) counts.starred += 1;
      if (outdated) counts.outdated += 1;
      if (proActive) counts.pro += 1;
      if (!proActive && !u.is_banned) counts.free += 1;
      if (proActive && u.is_pro && u.activated_via_promo) counts.promo += 1;
      if (u.role === 'dev') counts.dev += 1;
      if (u.role === 'lab') counts.lab += 1;
      if (u.is_banned) counts.banned += 1;
      if (u.is_suspicious) counts.suspicious += 1;
    });
    return counts;
  }, [users, appConfig, nowMs]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const proActive = getProStatusInfo(u).active;
      const outdated = isUserOutdated(u, appConfig);
      const hasNoPush = !u.fcm_token || u.fcm_token.trim() === '';

      if (statusFilter === 'online' && !isUserOnline(u, nowMs)) return false;
      if (statusFilter === 'no_push' && !hasNoPush) return false;
      if (statusFilter === 'starred' && !u.is_starred) return false;
      if (statusFilter === 'outdated' && !outdated) return false;
      if (statusFilter === 'pro' && !proActive) return false;
      if (statusFilter === 'free' && (proActive || u.is_banned)) return false;
      if (statusFilter === 'promo' && !(proActive && u.is_pro && u.activated_via_promo)) {
        return false;
      }
      if (statusFilter === 'dev' && u.role !== 'dev') return false;
      if (statusFilter === 'lab' && u.role !== 'lab') return false;
      if (statusFilter === 'banned' && !u.is_banned) return false;
      if (statusFilter === 'suspicious' && !u.is_suspicious) return false;

      if (q) {
        const matchCode = (u.user_code || '').toLowerCase().includes(q);
        const matchModel = (u.device_model || '').toLowerCase().includes(q);
        const matchDevice = (u.device_id || '').toLowerCase().includes(q);
        const matchNote = (u.admin_note || '').toLowerCase().includes(q);
        const matchNickname = (u.device_nickname || '').toLowerCase().includes(q);
        if (!matchCode && !matchModel && !matchDevice && !matchNote && !matchNickname) return false;
      }
      return true;
    });
  }, [users, searchQuery, statusFilter, appConfig, nowMs]);

  // Derived bulk selection helpers
  const selectedDeviceIdsArray = useMemo(() => Array.from(selectedIds), [selectedIds]);
  const selectedUsersList = useMemo(
    () => users.filter((u) => selectedIds.has(u.device_id)),
    [users, selectedIds],
  );
  const selectedFcmTokens = useMemo(
    () =>
      Array.from(
        new Set(
          selectedUsersList
            .map((u) => (u.fcm_token || '').trim())
            .filter(Boolean),
        ),
      ),
    [selectedUsersList],
  );

  function openUserDrawer(user) {
    setSelectedDeviceId(user.device_id);
    setProDuration({ amount: 30, unit: 'days' });
    setBanReasonInput(user.ban_reason || '');
    setAdminNoteDraft(user.admin_note || '');
    setNicknameDraft(user.device_nickname || '');
    setUnlockDraft(Array.isArray(user.unlocked_widgets) ? [...user.unlocked_widgets] : []);
    setUnlockDirty(false);
    setUnlockSearch('');
    setDirectTitle('');
    setDirectBody('');
    setDirectDeepLink('');
  }

  function openTargetedPopupModal(user) {
    setPopupTargetUser(user);
    setTpTitle('');
    setTpBody('');
    setTpImageUrl('');
    setTpActionText('');
    setTpDeepLink('');
    setTpMaxShows(1);
    setTpExpiry({ amount: 0, unit: 'never' });
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(text);
      notify(`تم النسخ: ${text}`, 'info');
      setTimeout(() => {
        setCopiedCode((prev) => (prev === text ? '' : prev));
      }, 1800);
    } catch {
      notify('تعذر النسخ التلقائي', 'error');
    }
  }

  async function syncDevice(user) {
    if (user?.fcm_token) {
      await triggerSilentSync({ fcmToken: user.fcm_token });
    } else {
      await triggerSilentSync({ topic: 'all_users' });
    }
  }

  async function handleToggleStar(user) {
    setStarringId(user.device_id);
    try {
      const { error } = await supabase
        .from('app_users')
        .update({ is_starred: !user.is_starred })
        .eq('device_id', user.device_id);
      if (error) throw error;
      await onRefresh();
    } catch (err) {
      notify(`تعذر تحديث التمييز: ${err.message}`, 'error');
    } finally {
      setStarringId('');
    }
  }

  async function handleSaveAdminNote(user) {
    setSavingNote(true);
    try {
      const cleanNote = adminNoteDraft.trim() || null;
      const { error } = await supabase
        .from('app_users')
        .update({ admin_note: cleanNote })
        .eq('device_id', user.device_id);
      if (error) throw error;
      notify('تم حفظ الملاحظة الإدارية الخاصة', 'success');
      await onRefresh();
    } catch (err) {
      notify(`تعذر حفظ الملاحظة: ${err.message}`, 'error');
    } finally {
      setSavingNote(false);
    }
  }

  async function saveNickname(user, rawValue, { inline = false } = {}) {
    const clean = String(rawValue || '').trim().slice(0, 60) || null;
    if (inline) setInlineNickSaving(true);
    else setSavingNickname(true);
    try {
      const { error } = await supabase
        .from('app_users')
        .update({ device_nickname: clean })
        .eq('device_id', user.device_id);
      if (error) throw error;
      notify(clean ? 'تم حفظ كنية الجهاز' : 'تم حذف الكنية', 'success');
      if (inline) setInlineNickId(null);
      else setNicknameDraft(clean || '');
      await onRefresh();
    } catch (err) {
      notify(`تعذر حفظ كنية الجهاز: ${err.message}`, 'error');
    } finally {
      if (inline) setInlineNickSaving(false);
      else setSavingNickname(false);
    }
  }

  function startInlineNickname(user) {
    setInlineNickId(user.device_id);
    setInlineNickDraft(user.device_nickname || '');
  }

  async function handleChangeRole(user, role) {
    if (user.role === role) return;
    setDrawerBusy(true);
    try {
      const patch = { role };
      if (role === 'lab') patch.lab_welcome_pending = true;
      const { error } = await supabase
        .from('app_users')
        .update(patch)
        .eq('device_id', user.device_id);
      if (error) throw error;
      await syncDevice(user);
      notify(`تم تغيير دور ${user.user_code} إلى ${ROLE_META[role]?.label || role}`, 'success');
      await onRefresh();
    } catch (err) {
      notify(`فشل تغيير الدور: ${err.message}`, 'error');
    } finally {
      setDrawerBusy(false);
    }
  }

  async function handleGrantPro(user) {
    const spec = computeDurationSpec(proDuration.amount, proDuration.unit);
    setDrawerBusy(true);
    try {
      let expiresAt = null;
      if (spec.totalMinutes > 0) {
        const currentExp = user.pro_expires_at ? new Date(user.pro_expires_at) : null;
        const base =
          user.is_pro && currentExp && currentExp.getTime() > Date.now()
            ? currentExp
            : new Date();
        expiresAt = spec.buildExpiryIso(base);
      }

      const { error } = await supabase
        .from('app_users')
        .update({
          is_pro: true,
          pro_expires_at: expiresAt,
        })
        .eq('device_id', user.device_id);

      if (error) throw error;
      await syncDevice(user);
      notify(`تم تفعيل Pro (${spec.labelAr}) للمستخدم ${user.user_code}`, 'success');
      await onRefresh();
    } catch (err) {
      notify(`فشل تفعيل Pro: ${err.message}`, 'error');
    } finally {
      setDrawerBusy(false);
    }
  }

  async function handleRevokePro(user) {
    setDrawerBusy(true);
    try {
      const { error } = await supabase
        .from('app_users')
        .update({
          is_pro: false,
          pro_expires_at: null,
          activated_via_promo: false,
        })
        .eq('device_id', user.device_id);
      if (error) throw error;
      await syncDevice(user);
      notify(`تم إلغاء اشتراك Pro وتصفير حالة البرومو لـ ${user.user_code}`, 'info');
      await onRefresh();
    } catch (err) {
      notify(`فشل إلغاء Pro: ${err.message}`, 'error');
    } finally {
      setDrawerBusy(false);
    }
  }

  function toggleUnlockKey(key) {
    setUnlockDirty(true);
    setUnlockDraft((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }

  async function handleSaveUnlockedWidgets(user) {
    setDrawerBusy(true);
    try {
      const { error } = await supabase
        .from('app_users')
        .update({ unlocked_widgets: unlockDraft })
        .eq('device_id', user.device_id);
      if (error) throw error;
      await syncDevice(user);
      setUnlockDirty(false);
      notify(`تم حفظ العناصر المفتوحة خصيصاً للهاتف (${unlockDraft.length})`, 'success');
      await onRefresh();
    } catch (err) {
      notify(`فشل الحفظ: ${err.message}`, 'error');
    } finally {
      setDrawerBusy(false);
    }
  }

  async function handleSendDirectPush(e, user) {
    e.preventDefault();
    if (!user.fcm_token) {
      notify('لا يوجد FCM Token مسجّل لهذا الهاتف بعد', 'error');
      return;
    }
    if (!directTitle.trim() || !directBody.trim()) {
      notify('يرجى إدخال عنوان ونص الإشعار المباشر', 'error');
      return;
    }

    setSendingDirect(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-push', {
        body: {
          fcm_token: user.fcm_token,
          target_label: user.user_code,
          title: directTitle.trim(),
          body: directBody.trim(),
          deep_link: directDeepLink.trim() || null,
        },
      });
      if (error || !data?.ok) {
        const errMsg = await extractEdgeFunctionError(
          error,
          data,
          'فشل إرسال الإشعار المباشر عبر FCM',
        );
        if (data?.unregistered) {
          await onRefresh();
        }
        throw new Error(errMsg);
      }
      notify(`تم إرسال الإشعار المباشر إلى ${user.user_code}`, 'success');
      setDirectTitle('');
      setDirectBody('');
      setDirectDeepLink('');
      await onRefresh();
    } catch (err) {
      notify(`تعذر إرسال الإشعار المباشر: ${err.message}`, 'error');
    } finally {
      setSendingDirect(false);
    }
  }

  async function handleSendTargetedPopup(e) {
    e.preventDefault();
    if (!popupTargetUser) return;
    if (!tpTitle.trim() || !tpBody.trim()) {
      notify('يرجى إدخال عنوان ونص الرسالة المنبثقة', 'error');
      return;
    }

    const expirySpec = computeExpirySpec(tpExpiry.amount, tpExpiry.unit);
    const expiresAt = expirySpec.buildExpiresAtIso();

    setSendingPopup(true);
    try {
      const { error } = await supabase.from('popup_announcements').insert({
        title: tpTitle.trim(),
        body: tpBody.trim(),
        image_url: tpImageUrl.trim() || null,
        action_text: tpActionText.trim() || null,
        deep_link: tpDeepLink.trim() || null,
        action_url: tpDeepLink.trim() || null,
        target_audience: 'all',
        target_device_ids: [popupTargetUser.device_id],
        max_shows_per_user: Number(tpMaxShows ?? 1),
        expires_at: expiresAt,
        is_active: true,
      });

      if (error) throw error;
      await syncDevice(popupTargetUser);
      notify(
        `تم إرسال رسالة منبثقة مخصصة إلى ${popupTargetUser.user_code} (${expirySpec.labelAr})`,
        'success',
      );
      setPopupTargetUser(null);
      await onRefresh();
    } catch (err) {
      notify(`تعذر إنشاء الرسالة المنبثقة: ${err.message}`, 'error');
    } finally {
      setSendingPopup(false);
    }
  }

  async function handleToggleBan(user) {
    setDrawerBusy(true);
    try {
      const nextBan = !user.is_banned;
      const { error } = await supabase
        .from('app_users')
        .update({
          is_banned: nextBan,
          ban_reason: nextBan ? banReasonInput.trim() || 'مخالفة شروط الاستخدام' : null,
        })
        .eq('device_id', user.device_id);
      if (error) throw error;
      await syncDevice(user);
      notify(
        nextBan ? `تم حظر الجهاز ${user.user_code}` : `تم فك الحظر عن ${user.user_code}`,
        nextBan ? 'info' : 'success',
      );
      await onRefresh();
    } catch (err) {
      notify(`فشل تحديث حالة الحظر: ${err.message}`, 'error');
    } finally {
      setDrawerBusy(false);
    }
  }

  async function handleCreatePromo(e) {
    e.preventDefault();
    const cleanCode = promoCodeInput.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanCode) {
      notify('يرجى إدخال كود التفعيل أو توليده تلقائياً', 'error');
      return;
    }

    const spec = computeDurationSpec(promoDur.amount, promoDur.unit);
    setPromoSaving(true);
    try {
      const { error } = await supabase.from('promo_codes').insert({
        code: cleanCode,
        duration_minutes: spec.totalMinutes,
        duration_days: spec.daysCompat,
        max_uses: Math.max(1, Number(promoMaxUses) || 1),
        is_active: true,
      });
      if (error) throw error;
      notify(`تم إنشاء كود التفعيل ${cleanCode} (${spec.labelAr})`, 'success');
      setPromoCodeInput('');
      await onRefresh();
    } catch (err) {
      notify(`تعذر إنشاء الكود: ${err.message}`, 'error');
    } finally {
      setPromoSaving(false);
    }
  }

  async function handleTogglePromoActive(promo) {
    const { error } = await supabase
      .from('promo_codes')
      .update({ is_active: !promo.is_active })
      .eq('code', promo.code);
    if (error) {
      notify(`فشل تحديث حالة الكود: ${error.message}`, 'error');
      return;
    }
    await onRefresh();
  }

  async function confirmDeletePromo() {
    if (!deletePromoTarget) return;
    setDeletingPromo(true);
    try {
      const { error } = await supabase
        .from('promo_codes')
        .delete()
        .eq('code', deletePromoTarget.code);
      if (error) throw error;
      notify(`تم حذف الكود ${deletePromoTarget.code}`, 'success');
      setDeletePromoTarget(null);
      await onRefresh();
    } catch (err) {
      notify(`تعذر حذف الكود: ${err.message}`, 'error');
    } finally {
      setDeletingPromo(false);
    }
  }

  async function confirmDeleteUser() {
    if (!deleteUserTarget) return;
    setDeletingUser(true);
    try {
      const { error } = await supabase
        .from('app_users')
        .delete()
        .eq('device_id', deleteUserTarget.device_id);
      if (error) throw error;
      notify(`تم حذف الجهاز ${deleteUserTarget.user_code} نهائياً`, 'success');
      if (selectedDeviceId === deleteUserTarget.device_id) {
        setSelectedDeviceId(null);
      }
      setDeleteUserTarget(null);
      await onRefresh();
    } catch (err) {
      notify(`تعذر حذف الجهاز: ${err.message}`, 'error');
    } finally {
      setDeletingUser(false);
    }
  }

  async function handleToggleUserErrorResolved(errRow) {
    try {
      const nextResolved = !errRow.resolved;
      const { error } = await supabase
        .from('app_errors')
        .update({ resolved: nextResolved })
        .eq('id', errRow.id);
      if (error) throw error;
      setDrawerErrors((prev) =>
        prev.map((item) =>
          item.id === errRow.id ? { ...item, resolved: nextResolved } : item,
        ),
      );
      notify(nextResolved ? 'تم تعليم الخطأ كمحلول' : 'تمت إعادة فتح الخطأ', 'success');
      await onRefresh();
    } catch (err) {
      notify(`تعذر تحديث حالة الخطأ: ${err.message}`, 'error');
    }
  }

  function formatEventTypeAr(eventType) {
    const t = String(eventType || '').toLowerCase();
    if (t === 'screen_view' || t === 'screen' || t === 'tab_view' || t === 'page_view') {
      return 'زيارة شاشة';
    }
    if (t === 'user_action') return 'نشاط';
    if (t.includes('wallpaper')) return 'خلفية';
    if (t.includes('widget')) return 'ويدجيت';
    if (t.includes('depth') || t.includes('tool')) return 'أداة عمق';
    return eventType || 'حدث';
  }

  function toggleSelectionMode() {
    setSelectionMode((prev) => {
      if (prev) setSelectedIds(new Set());
      return !prev;
    });
  }

  function toggleSelectUser(deviceId) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(deviceId)) next.delete(deviceId);
      else next.add(deviceId);
      return next;
    });
  }

  function selectAllFiltered() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredUsers.forEach((u) => {
        if (u.device_id) next.add(u.device_id);
      });
      return next;
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  async function syncSelectedDevices() {
    if (
      selectedFcmTokens.length > 0 &&
      selectedFcmTokens.length === selectedDeviceIdsArray.length
    ) {
      await triggerSilentSync({ fcmTokens: selectedFcmTokens });
    } else {
      await triggerSilentSync({ topic: 'all_users' });
    }
  }

  function openBulkModal(modalType) {
    if (selectedIds.size === 0) {
      notify('يرجى تحديد جهاز واحد على الأقل أولاً', 'error');
      return;
    }
    if (modalType === 'push') {
      setBulkPushTitle('');
      setBulkPushBody('');
      setBulkPushImage('');
      setBulkPushDeepLink('');
    } else if (modalType === 'popup') {
      setBulkPopTitle('');
      setBulkPopBody('');
      setBulkPopImage('');
      setBulkPopActionText('');
      setBulkPopDeepLink('');
      setBulkPopMaxShows(1);
      setBulkPopExpiry({ amount: 0, unit: 'never' });
    } else if (modalType === 'pro') {
      setBulkProDur({ amount: 30, unit: 'days' });
    } else if (modalType === 'ban') {
      setBulkBanReason('');
    }
    setBulkModal(modalType);
  }

  async function handleBulkPush(e) {
    e.preventDefault();
    const title = bulkPushTitle.trim();
    const body = bulkPushBody.trim();
    if (!title || !body) {
      notify('يرجى إدخال عنوان ونص الإشعار', 'error');
      return;
    }
    const selectedCount = selectedDeviceIdsArray.length;
    if (selectedFcmTokens.length === 0) {
      notify(
        `تم إرسال الإشعار إلى 0 من أصل ${selectedCount} جهاز (لا يوجد FCM Token لأي جهاز محدد)`,
        'error',
      );
      return;
    }

    setBulkBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-push', {
        body: {
          fcm_tokens: selectedFcmTokens,
          target_label: `تحديد متعدد (${selectedCount} جهاز)`,
          title,
          body,
          image_url: bulkPushImage.trim() || null,
          deep_link: bulkPushDeepLink.trim() || null,
        },
      });

      const sentCount = data?.sent_count ?? data?.sentCount ?? 0;
      const unregCount = data?.unregistered_count ?? data?.unregisteredCount ?? 0;
      const noTokenCount = Math.max(0, selectedCount - selectedFcmTokens.length);
      const notes = [];
      if (noTokenCount > 0) notes.push(`${noTokenCount} بدون توكن`);
      if (unregCount > 0) notes.push(`${unregCount} حذف التطبيق/توكن منتهي`);
      const suffix = notes.length > 0 ? ` (${notes.join(' • ')})` : '';

      if (error || !data?.ok) {
        const errMsg = await extractEdgeFunctionError(
          error,
          data,
          'فشل إرسال الإشعار عبر FCM',
        );
        if (unregCount > 0 || data?.unregistered) {
          await onRefresh();
        }
        notify(
          `تم إرسال الإشعار إلى ${sentCount} من أصل ${selectedCount} جهاز${suffix} — ${errMsg}`,
          'error',
        );
        return;
      }

      notify(
        `تم إرسال الإشعار إلى ${sentCount} من أصل ${selectedCount} جهاز${suffix}`,
        'success',
      );
      setBulkModal(null);
      await onRefresh();
    } catch (err) {
      notify(`تعذر إرسال الإشعار الجماعي: ${err.message}`, 'error');
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkPopup(e) {
    e.preventDefault();
    if (!bulkPopTitle.trim() || !bulkPopBody.trim()) {
      notify('يرجى إدخال عنوان ونص الرسالة المنبثقة', 'error');
      return;
    }
    const expirySpec = computeExpirySpec(bulkPopExpiry.amount, bulkPopExpiry.unit);
    const expiresAt = expirySpec.buildExpiresAtIso();

    setBulkBusy(true);
    try {
      const { error } = await supabase.from('popup_announcements').insert({
        title: bulkPopTitle.trim(),
        body: bulkPopBody.trim(),
        image_url: bulkPopImage.trim() || null,
        action_text: bulkPopActionText.trim() || null,
        deep_link: bulkPopDeepLink.trim() || null,
        action_url: bulkPopDeepLink.trim() || null,
        target_audience: 'all',
        target_device_ids: selectedDeviceIdsArray,
        max_shows_per_user: Number(bulkPopMaxShows ?? 1),
        expires_at: expiresAt,
        is_active: true,
      });
      if (error) throw error;
      await syncSelectedDevices();
      notify(
        `تم إرسال الرسالة المنبثقة إلى ${selectedDeviceIdsArray.length} جهاز (${expirySpec.labelAr})`,
        'success',
      );
      setBulkModal(null);
      await onRefresh();
    } catch (err) {
      notify(`تعذر نشر الرسالة الجماعية: ${err.message}`, 'error');
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkPro(grant) {
    setBulkBusy(true);
    try {
      if (grant) {
        const spec = computeDurationSpec(bulkProDur.amount, bulkProDur.unit);
        const expiresAt = spec.totalMinutes > 0 ? spec.buildExpiryIso(new Date()) : null;
        const { error } = await supabase
          .from('app_users')
          .update({ is_pro: true, pro_expires_at: expiresAt })
          .in('device_id', selectedDeviceIdsArray);
        if (error) throw error;
        await syncSelectedDevices();
        notify(
          `تم تفعيل Pro (${spec.labelAr}) لـ ${selectedDeviceIdsArray.length} جهاز بنجاح`,
          'success',
        );
      } else {
        const { error } = await supabase
          .from('app_users')
          .update({ is_pro: false, pro_expires_at: null, activated_via_promo: false })
          .in('device_id', selectedDeviceIdsArray);
        if (error) throw error;
        await syncSelectedDevices();
        notify(
          `تم إلغاء اشتراك Pro عن ${selectedDeviceIdsArray.length} جهاز`,
          'info',
        );
      }
      setBulkModal(null);
      await onRefresh();
    } catch (err) {
      notify(`فشل تحديث Pro الجماعي: ${err.message}`, 'error');
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkBan(shouldBan) {
    setBulkBusy(true);
    try {
      const { error } = await supabase
        .from('app_users')
        .update({
          is_banned: shouldBan,
          ban_reason: shouldBan
            ? bulkBanReason.trim() || 'مخالفة شروط الاستخدام'
            : null,
        })
        .in('device_id', selectedDeviceIdsArray);
      if (error) throw error;
      await syncSelectedDevices();
      notify(
        shouldBan
          ? `تم حظر ${selectedDeviceIdsArray.length} جهاز بنجاح`
          : `تم فك الحظر عن ${selectedDeviceIdsArray.length} جهاز بنجاح`,
        shouldBan ? 'info' : 'success',
      );
      setBulkModal(null);
      await onRefresh();
    } catch (err) {
      notify(`فشل تحديث الحظر الجماعي: ${err.message}`, 'error');
    } finally {
      setBulkBusy(false);
    }
  }

  async function confirmBulkDelete() {
    if (selectedDeviceIdsArray.length === 0) return;
    setBulkBusy(true);
    try {
      const { error } = await supabase
        .from('app_users')
        .delete()
        .in('device_id', selectedDeviceIdsArray);
      if (error) throw error;
      if (selectedDeviceId && selectedIds.has(selectedDeviceId)) {
        setSelectedDeviceId(null);
      }
      notify(`تم حذف ${selectedDeviceIdsArray.length} جهاز نهائياً`, 'success');
      setSelectedIds(new Set());
      setBulkModal(null);
      await onRefresh();
    } catch (err) {
      notify(`تعذر الحذف الجماعي: ${err.message}`, 'error');
    } finally {
      setBulkBusy(false);
    }
  }

  const FILTER_PILLS = [
    { id: 'all', label: 'الكل', count: filterCounts.all },
    { id: 'online', label: 'المتصلين الآن', count: filterCounts.online, isOnline: true },
    { id: 'no_push', label: 'بدون إشعارات', count: filterCounts.no_push, isNoPush: true },
    { id: 'starred', label: 'المميزين ★', count: filterCounts.starred },
    { id: 'outdated', label: 'لم يحدّثوا', count: filterCounts.outdated },
    { id: 'pro', label: 'Pro', count: filterCounts.pro },
    { id: 'free', label: 'مجاني', count: filterCounts.free },
    { id: 'promo', label: 'عبر برومو كود', count: filterCounts.promo },
    { id: 'dev', label: 'المطورين', count: filterCounts.dev },
    { id: 'lab', label: 'المختبر', count: filterCounts.lab },
    { id: 'banned', label: 'محظورين', count: filterCounts.banned },
    { id: 'suspicious', label: 'مشبوهين', count: filterCounts.suspicious },
  ];

  return (
    <section>
      <div className="page-header">
        <div className="page-title-group">
          <h1>المستخدمين والأكواد</h1>
          <p>تفعيل Pro بالدقيقة والساعة واليوم، تحديد متعدد وإجراءات جماعية، ونشاط مباشر لكل جهاز</p>
        </div>

        <div className="segmented">
          <button
            type="button"
            className={`segmented-btn${subTab === 'users' ? ' active' : ''}`}
            onClick={() => setSubTab('users')}
          >
            <Users size={15} />
            المستخدمين ({users.length})
          </button>
          <button
            type="button"
            className={`segmented-btn${subTab === 'promos' ? ' active' : ''}`}
            onClick={() => setSubTab('promos')}
          >
            <Ticket size={15} />
            أكواد التفعيل ({promoCodes.length})
          </button>
        </div>
      </div>

      {subTab === 'users' ? (
        <>
          <div className="glass-panel section-card" style={{ padding: 14 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <div className="input-with-icon" style={{ flex: 1, minWidth: 220 }}>
                <span className="input-icon-right">
                  <Search size={16} />
                </span>
                <input
                  type="search"
                  className="input"
                  placeholder="ابحث بكنية الجهاز أو كود المستخدم (GLF-...) أو نوع الهاتف أو الملاحظة الإدارية..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${selectionMode ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={toggleSelectionMode}
                >
                  <CheckSquare size={14} />
                  {selectionMode ? 'إنهاء التحديد' : 'تحديد متعدد'}
                </button>

                {selectionMode && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={filteredUsers.length === 0}
                      onClick={selectAllFiltered}
                    >
                      تحديد الكل (المعروضين) ({filteredUsers.length})
                    </button>
                    {selectedIds.size > 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={clearSelection}
                      >
                        إلغاء التحديد
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="filter-strip" style={{ marginBottom: 0 }}>
              {FILTER_PILLS.map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  className={`chip${statusFilter === pill.id ? ' active' : ''}`}
                  onClick={() => setStatusFilter(pill.id)}
                >
                  {pill.isOnline && (
                    <span
                      className="live-pulse-dot"
                      style={{ width: 7, height: 7, marginInlineEnd: 2 }}
                    />
                  )}
                  {pill.isNoPush && <BellOff size={12} />}
                  {pill.label}
                  <span className="chip-count">({pill.count})</span>
                </button>
              ))}
            </div>

            {versionPolicy.isStagedRollout && (
              <div
                style={{
                  marginTop: 10,
                  paddingTop: 9,
                  borderTop: '1px solid var(--glass-border)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  fontSize: '0.75rem',
                }}
              >
                <span
                  className={`badge ${versionPolicy.audience === 'dev' ? 'badge-sky' : 'badge-emerald'}`}
                >
                  الإصدار العام الحالي:{' '}
                  <strong className="mono">vCode {versionPolicy.publicCode}</strong>
                  {' • '}
                  {versionPolicy.audience === 'dev'
                    ? 'إصدار المطورين'
                    : 'إصدار المطورين/المختبرين'}
                  : <strong className="mono">vCode {versionPolicy.latestCode}</strong>
                </span>
                <span className="field-hint">
                  فلتر «لم يحدّثوا» يحتسب الإصدار المتوقع حسب دور كل مستخدم
                </span>
              </div>
            )}
          </div>

          {loading && users.length === 0 ? (
            <div className="glass-panel empty-state">
              <Loader2 size={28} className="spinner" />
              <span>جاري تحميل المستخدمين...</span>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="glass-panel empty-state">
              <div className="empty-icon">
                <Users size={24} />
              </div>
              <strong>لا يوجد مستخدمون مطابقون لهذا الفلتر</strong>
            </div>
          ) : (
            <div
              className="cards-grid cols-2"
              style={selectedIds.size > 0 ? { paddingBottom: 92 } : undefined}
            >
              {filteredUsers.map((user) => {
                const proInfo = getProStatusInfo(user);
                const roleInfo = ROLE_META[user.role || 'normal'] || ROLE_META.normal;
                const unlockedCount = Array.isArray(user.unlocked_widgets)
                  ? user.unlocked_widgets.length
                  : 0;
                const versionStatus = getUserVersionStatus(user, appConfig);
                const userVCode = versionStatus.userVersionCode;
                const isOutdated = versionStatus.isOutdated;
                const isOnline = isUserOnline(user, nowMs);
                const androidLabel = formatAndroidVersion(user.android_version) || 'Android —';
                const userErrorCount = appErrors.filter(
                  (e) => e.device_id === user.device_id && !e.resolved,
                ).length;
                const isChecked = selectedIds.has(user.device_id);

                return (
                  <article
                    key={user.device_id}
                    className={`glass-panel user-card${selectionMode && isChecked ? ' selected' : ''}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      selectionMode
                        ? toggleSelectUser(user.device_id)
                        : openUserDrawer(user)
                    }
                  >
                    <div className="user-card-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        {selectionMode && (
                          <span
                            className={`select-checkbox${isChecked ? ' checked' : ''}`}
                            role="checkbox"
                            aria-checked={isChecked}
                          >
                            {isChecked && <Check size={14} strokeWidth={3} />}
                          </span>
                        )}

                        <button
                          type="button"
                          className={`star-btn${user.is_starred ? ' starred' : ''}`}
                          disabled={starringId === user.device_id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleStar(user);
                          }}
                          title={user.is_starred ? 'إزالة من المميزين' : 'تمييز المستخدم (خاص بالإدارة)'}
                          aria-label="تمييز المستخدم"
                        >
                          <Star
                            size={15}
                            fill={user.is_starred ? 'currentColor' : 'none'}
                          />
                        </button>

                        <button
                          type="button"
                          className={`star-btn${user.device_nickname ? ' starred' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            startInlineNickname(user);
                          }}
                          title="تعديل كنية الجهاز"
                          aria-label="تعديل كنية الجهاز"
                        >
                          <Tag size={15} />
                        </button>

                        <button
                          type="button"
                          className="user-code-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyText(user.user_code);
                          }}
                          title="نسخ كود المستخدم"
                        >
                          {copiedCode === user.user_code ? (
                            <Check size={13} color="var(--emerald)" />
                          ) : (
                            <Copy size={13} />
                          )}
                          {user.user_code}
                        </button>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {isOnline && (
                          <span className="badge badge-emerald">
                            <span className="live-pulse-dot" style={{ width: 7, height: 7 }} />
                            متصل الآن
                          </span>
                        )}
                        <span className="badge badge-neutral mono">
                          <Cpu size={11} /> {androidLabel}
                        </span>
                        <span className={`badge ${roleInfo.badgeClass}`}>
                          {user.role === 'dev' ? (
                            <Code2 size={11} />
                          ) : user.role === 'lab' ? (
                            <FlaskConical size={11} />
                          ) : (
                            <UserIcon size={11} />
                          )}
                          {roleInfo.label}
                        </span>
                        {proInfo.active ? (
                          <span className="badge badge-amber">
                            <Crown size={11} /> {proInfo.label}
                          </span>
                        ) : (
                          <span className="badge badge-neutral">مجاني</span>
                        )}
                        {proInfo.active && user.activated_via_promo && (
                          <span className="badge badge-sky">برومو</span>
                        )}
                        {versionStatus.prereleaseBadge && (
                          <span
                            className={`badge ${versionStatus.prereleaseBadge.className}`}
                            title={`يعمل بإصدار أعلى من الإصدار العام (vCode ${versionStatus.publicVersionCode})`}
                          >
                            <Sparkles size={11} /> {versionStatus.prereleaseBadge.label}
                          </span>
                        )}
                        {isOutdated && (
                          <span
                            className="badge badge-amber"
                            title={`الإصدار المتوقع لهذا الدور: vCode ${versionStatus.expectedVersionCode}`}
                          >
                            <ArrowUpCircle size={11} /> لم يحدّث
                          </span>
                        )}
                        {userErrorCount > 0 && (
                          <span className="badge badge-rose">
                            <Bug size={11} /> {userErrorCount} خطأ
                          </span>
                        )}
                        {user.is_suspicious && (
                          <span className="badge badge-rose">
                            <ShieldAlert size={11} /> مشبوه
                          </span>
                        )}
                        {user.is_banned && (
                          <span className="badge badge-rose">
                            <Ban size={11} /> محظور
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="user-meta-line">
                      {(() => {
                        const dev = getDeviceDisplayInfo(user);
                        return dev.hasNickname ? (
                          <span className="user-meta-item" style={{ gap: 6 }}>
                            <Tag size={14} color="var(--amber)" />
                            <strong style={{ color: 'var(--text-primary)' }}>{dev.nickname}</strong>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                              <Smartphone size={12} style={{ verticalAlign: '-2px' }} /> {dev.model || 'جهاز غير معروف'}
                            </span>
                          </span>
                        ) : (
                          <span className="user-meta-item">
                            <Smartphone size={14} />
                            {dev.primaryTitle}
                          </span>
                        );
                      })()}
                      <span className="user-meta-item mono">
                        v{user.app_version || '—'} (#{userVCode})
                      </span>
                      <span className="user-meta-item">
                        <Clock size={14} />
                        {formatRelativeTimeAr(user.last_seen_at)}
                      </span>
                    </div>

                    {inlineNickId === user.device_id && (
                      <div
                        style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          className="input"
                          style={{ flex: '1 1 160px', minWidth: 0, height: 34 }}
                          autoFocus
                          maxLength={60}
                          placeholder="كنية الجهاز (مثل: تلفوني الشخصي)"
                          value={inlineNickDraft}
                          onChange={(e) => setInlineNickDraft(e.target.value)}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === 'Enter') saveNickname(user, inlineNickDraft, { inline: true });
                            if (e.key === 'Escape') setInlineNickId(null);
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={inlineNickSaving}
                          onClick={() => saveNickname(user, inlineNickDraft, { inline: true })}
                        >
                          <Save size={13} /> {inlineNickSaving ? 'جاري الحفظ...' : 'حفظ'}
                        </button>
                        {user.device_nickname && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={inlineNickSaving}
                            onClick={() => saveNickname(user, '', { inline: true })}
                          >
                            <Trash2 size={13} /> مسح
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setInlineNickId(null)}
                        >
                          إلغاء
                        </button>
                      </div>
                    )}

                    {isOnline && user.current_screen && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        <span className="badge badge-sky">
                          <Activity size={11} />
                          في شاشة {getScreenLabelAr(user.current_screen)} الآن
                        </span>
                      </div>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {proInfo.detail && (
                        <span style={{ color: 'var(--amber)' }}>Pro: {proInfo.detail}</span>
                      )}
                      {unlockedCount > 0 && (
                        <span style={{ color: 'var(--text-primary)' }}>
                          • مفتوح خاصاً: {unlockedCount} عنصر
                        </span>
                      )}
                      <span>• FCM: {user.fcm_token ? 'متصل ✓' : 'غير مسجّل'}</span>
                    </div>

                    {user.admin_note && (
                      <div className="admin-note-chip">
                        <StickyNote size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{user.admin_note}</span>
                      </div>
                    )}

                    {user.is_banned && user.ban_reason && (
                      <div className="alert-banner alert-danger" style={{ padding: '7px 10px', fontSize: '0.77rem' }}>
                        <span>سبب الحظر: {user.ban_reason}</span>
                      </div>
                    )}

                    <div className="user-actions-bar">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          openUserDrawer(user);
                        }}
                      >
                        <SlidersHorizontal size={14} />
                        النشاط والإدارة
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          openTargetedPopupModal(user);
                        }}
                      >
                        <MessageSquareMore size={14} />
                        رسالة منبثقة لهذا الشخص
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteUserTarget(user);
                        }}
                        title="حذف الجهاز نهائياً"
                        aria-label={`حذف الجهاز ${user.user_code}`}
                      >
                        <Trash2 size={14} />
                        حذف الجهاز
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Promo Codes Sub-Tab with Flexible Minutes/Hours/Days/Lifetime Picker */
        <>
          <form onSubmit={handleCreatePromo} className="glass-panel section-card">
            <h2 className="section-heading">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Ticket size={18} color="var(--amber)" />
                إنشاء كود تفعيل جديد (مدة مرنة: دقيقة / ساعة / يوم / مدى الحياة)
              </span>
            </h2>

            <div className="form-grid cols-2" style={{ marginBottom: 14 }}>
              <div className="field">
                <label className="field-label" htmlFor="promo-code">
                  كود التفعيل *
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="promo-code"
                    className="input mono"
                    placeholder="VITRIFY30"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-icon"
                    onClick={() => setPromoCodeInput(generateRandomPromoCode('VITRIFY'))}
                    title="توليد كود عشوائي"
                    aria-label="توليد كود عشوائي"
                  >
                    <Wand2 size={16} />
                  </button>
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="promo-max">
                  الحد الأقصى للاستخدام
                </label>
                <input
                  id="promo-max"
                  type="number"
                  min={1}
                  max={100000}
                  className="input mono"
                  value={promoMaxUses}
                  onChange={(e) => setPromoMaxUses(e.target.value)}
                />
              </div>
            </div>

            <div className="field" style={{ marginBottom: 16 }}>
              <span className="field-label">
                مدة الاشتراك الدقيقة
                <span className="badge badge-white">
                  {computeDurationSpec(promoDur.amount, promoDur.unit).labelAr}
                </span>
              </span>
              <DurationPicker
                idPrefix="promo-dur"
                amount={promoDur.amount}
                unit={promoDur.unit}
                onChange={setPromoDur}
                disabled={promoSaving}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={promoSaving}>
                <Plus size={16} />
                {promoSaving ? 'جاري الإنشاء...' : 'إنشاء الكود'}
              </button>
            </div>
          </form>

          {promoCodes.length === 0 ? (
            <div className="glass-panel empty-state">
              <div className="empty-icon">
                <Ticket size={24} />
              </div>
              <strong>لا توجد أكواد تفعيل بعد</strong>
            </div>
          ) : (
            <div className="cards-grid cols-2">
              {promoCodes.map((promo) => {
                const ratio = Math.min(
                  100,
                  Math.round(((promo.used_count || 0) / Math.max(1, promo.max_uses)) * 100),
                );
                const exhausted = promo.used_count >= promo.max_uses;

                return (
                  <article key={promo.code} className="glass-panel user-card">
                    <div className="user-card-top">
                      <button
                        type="button"
                        className="user-code-btn"
                        onClick={() => copyText(promo.code)}
                      >
                        {copiedCode === promo.code ? (
                          <Check size={14} color="var(--emerald)" />
                        ) : (
                          <Copy size={14} />
                        )}
                        {promo.code}
                      </button>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="badge badge-amber">
                          <Sparkles size={11} />
                          {formatDurationAr(promo)}
                        </span>
                        {exhausted ? (
                          <span className="badge badge-rose">مكتمل</span>
                        ) : promo.is_active ? (
                          <span className="badge badge-emerald">نشط</span>
                        ) : (
                          <span className="badge badge-neutral">متوقف</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.78rem',
                          color: 'var(--text-secondary)',
                          marginBottom: 6,
                        }}
                      >
                        <span>الاستخدامات</span>
                        <span className="mono">
                          {promo.used_count} / {promo.max_uses}
                        </span>
                      </div>
                      <div className="promo-progress">
                        <div className="promo-progress-fill" style={{ width: `${ratio}%` }} />
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: 8,
                        borderTop: '1px solid var(--glass-border)',
                      }}
                    >
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        أُنشئ في {formatShortDateAr(promo.created_at)}
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <ToggleSwitch
                          checked={promo.is_active}
                          tone="emerald"
                          onChange={() => handleTogglePromoActive(promo)}
                          ariaLabel={`تفعيل الكود ${promo.code}`}
                        />
                        <button
                          type="button"
                          className="btn btn-danger btn-icon"
                          style={{ width: 30, height: 30 }}
                          onClick={() => setDeletePromoTarget(promo)}
                          aria-label={`حذف الكود ${promo.code}`}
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
        </>
      )}

      {/* Per-User Detail Slide-Over Drawer */}
      {selectedUser && (
        <div
          className="drawer-backdrop"
          onClick={() => setSelectedDeviceId(null)}
        >
          <aside
            className="drawer-panel"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`إدارة المستخدم ${selectedUser.user_code}`}
          >
            <div className="modal-head" style={{ marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className={`star-btn${selectedUser.is_starred ? ' starred' : ''}`}
                  onClick={() => handleToggleStar(selectedUser)}
                  title="تمييز المستخدم (خاص بالإدارة)"
                >
                  <Star size={16} fill={selectedUser.is_starred ? 'currentColor' : 'none'} />
                </button>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <h2 className="mono">{selectedUser.user_code}</h2>
                    {isUserOnline(selectedUser, nowMs) ? (
                      <span className="badge badge-emerald">
                        <span className="live-pulse-dot" style={{ width: 7, height: 7 }} />
                        متصل الآن
                      </span>
                    ) : (
                      <span className="badge badge-neutral">غير متصل</span>
                    )}
                    <span className="badge badge-neutral mono">
                      <Cpu size={11} /> {formatAndroidVersion(selectedUser.android_version) || 'Android —'}
                    </span>
                    {(() => {
                      const selStatus = getUserVersionStatus(selectedUser, appConfig);
                      return (
                        <>
                          {selStatus.prereleaseBadge && (
                            <span
                              className={`badge ${selStatus.prereleaseBadge.className}`}
                              title={`إصدار أعلى من الإصدار العام (vCode ${selStatus.publicVersionCode})`}
                            >
                              <Sparkles size={11} /> {selStatus.prereleaseBadge.label}
                            </span>
                          )}
                          {selStatus.isOutdated ? (
                            <span
                              className="badge badge-amber"
                              title={`الإصدار المتوقع لدوره: vCode ${selStatus.expectedVersionCode}`}
                            >
                              <ArrowUpCircle size={11} /> لم يحدّث
                            </span>
                          ) : (
                            <span
                              className="badge badge-emerald"
                              title={`محدّث للإصدار المتوقع لدوره (vCode ${selStatus.expectedVersionCode})`}
                            >
                              <CheckCircle2 size={11} /> محدّث
                            </span>
                          )}
                        </>
                      );
                    })()}
                  </div>
                  {selectedUser.device_nickname?.trim() && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, fontWeight: 700 }}>
                      <Tag size={14} color="var(--amber)" />
                      <span>{selectedUser.device_nickname.trim()}</span>
                      <span style={{ fontWeight: 400, fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                        ({selectedUser.device_model || 'جهاز غير معروف'})
                      </span>
                    </div>
                  )}
                  <div style={{ fontSize: '0.77rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {selectedUser.device_model || 'جهاز غير معروف'} • v{selectedUser.app_version || '—'} (#{selectedUser.app_version_code || 1}) • آخر ظهور: {formatRelativeTimeAr(selectedUser.last_seen_at)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setSelectedDeviceId(null)}
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            {/* Live Activity & Current Screen Timeline */}
            <div className="glass-subcard" style={{ padding: 14 }}>
              <div className="field-label" style={{ marginBottom: 9 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Activity size={15} color="var(--sky)" />
                  النشاط المباشر والسجل الزمني
                </span>
                {selectedUser.current_screen ? (
                  <span
                    className={`badge ${isUserOnline(selectedUser, nowMs) ? 'badge-emerald' : 'badge-sky'}`}
                  >
                    {isUserOnline(selectedUser, nowMs)
                      ? `في شاشة ${getScreenLabelAr(selectedUser.current_screen)} الآن`
                      : `آخر شاشة: ${getScreenLabelAr(selectedUser.current_screen)}`}
                  </span>
                ) : (
                  <span className="badge badge-neutral">لا توجد شاشة مسجّلة</span>
                )}
              </div>

              {drawerActivityLoading && drawerEvents.length === 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: 'var(--text-muted)', padding: '6px 0' }}>
                  <Loader2 size={14} className="spinner" /> جاري تحميل سجل النشاط...
                </div>
              ) : drawerEvents.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '4px 0' }}>
                  لا توجد أحداث نشاط مسجّلة لهذا الجهاز بعد.
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    maxHeight: 200,
                    overflowY: 'auto',
                    paddingInlineEnd: 2,
                  }}
                >
                  {drawerEvents.map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '7px 10px',
                        borderRadius: 9,
                        background: 'var(--bg-input)',
                        border: '1px solid var(--glass-border)',
                        fontSize: '0.78rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                        <span className="badge badge-neutral" style={{ fontSize: '0.68rem' }}>
                          {formatEventTypeAr(ev.event_type)}
                        </span>
                        <span
                          style={{
                            color: 'var(--text-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={ev.target_name}
                        >
                          {getScreenLabelAr(ev.target_name)}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          color: 'var(--text-muted)',
                          flexShrink: 0,
                        }}
                        title={formatDateAr(ev.created_at)}
                      >
                        {formatRelativeTimeAr(ev.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Per-User Logged Crashes & Errors */}
            <div className="glass-subcard" style={{ padding: 14 }}>
              <div className="field-label" style={{ marginBottom: 9 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Bug size={15} color="var(--rose)" />
                  أخطاء وانهيارات هذا الجهاز ({drawerErrors.length})
                </span>
                {drawerErrors.some((e) => !e.resolved) && (
                  <span className="badge badge-rose">
                    {drawerErrors.filter((e) => !e.resolved).length} غير محلول
                  </span>
                )}
              </div>

              {drawerActivityLoading && drawerErrors.length === 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <Loader2 size={14} className="spinner" /> جاري فحص سجل الأخطاء...
                </div>
              ) : drawerErrors.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  لا توجد أخطاء أو انهيارات مسجّلة لهذا الجهاز 🎉
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    maxHeight: 240,
                    overflowY: 'auto',
                  }}
                >
                  {drawerErrors.map((errRow) => {
                    const isOpen = expandedUserErrorId === errRow.id;
                    return (
                      <div
                        key={errRow.id}
                        style={{
                          padding: '9px 10px',
                          borderRadius: 10,
                          background: 'var(--bg-input)',
                          border: '1px solid var(--glass-border)',
                          opacity: errRow.resolved ? 0.7 : 1,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            justifyContent: 'space-between',
                            gap: 8,
                            marginBottom: 5,
                          }}
                        >
                          <strong style={{ fontSize: '0.8rem', wordBreak: 'break-word' }}>
                            {errRow.error_title}
                          </strong>
                          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                            <span className={`badge ${errRow.is_fatal ? 'badge-rose' : 'badge-amber'}`}>
                              {errRow.is_fatal ? 'Fatal' : 'Non-Fatal'}
                            </span>
                            {errRow.resolved && (
                              <span className="badge badge-emerald">تم الحل</span>
                            )}
                          </div>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                            fontSize: '0.72rem',
                            color: 'var(--text-muted)',
                          }}
                        >
                          <span>
                            {errRow.screen_name ? `الشاشة: ${getScreenLabelAr(errRow.screen_name)} • ` : ''}
                            {formatDateAr(errRow.created_at)}
                          </span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {errRow.stack_trace && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '2px 7px', fontSize: '0.72rem' }}
                                onClick={() =>
                                  setExpandedUserErrorId(isOpen ? '' : errRow.id)
                                }
                              >
                                {isOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                Stack Trace
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '2px 7px', fontSize: '0.72rem' }}
                              onClick={() => handleToggleUserErrorResolved(errRow)}
                            >
                              <CheckCircle2 size={12} />
                              {errRow.resolved ? 'إعادة فتح' : 'تم الحل'}
                            </button>
                          </div>
                        </div>

                        {isOpen && errRow.stack_trace && (
                          <pre
                            className="mono ltr"
                            style={{
                              marginTop: 8,
                              marginBottom: 0,
                              padding: 9,
                              borderRadius: 8,
                              background: '#16181c',
                              color: '#e2e8f0',
                              fontSize: '0.7rem',
                              maxHeight: 160,
                              overflow: 'auto',
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word',
                            }}
                          >
                            {errRow.stack_trace}
                          </pre>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Device Nickname */}
            <div className="glass-subcard" style={{ padding: 14 }}>
              <div className="field-label" style={{ marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Tag size={15} color="var(--amber)" />
                  كنية الجهاز (Nickname)
                </span>
              </div>
              <input
                className="input"
                style={{ marginBottom: 9 }}
                maxLength={60}
                placeholder="مثال: تلفوني الشخصي / جهاز المختبر"
                value={nicknameDraft}
                onChange={(e) => setNicknameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveNickname(selectedUser, nicknameDraft);
                }}
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={savingNickname}
                  onClick={() => saveNickname(selectedUser, nicknameDraft)}
                >
                  <Save size={14} />
                  {savingNickname ? 'جاري الحفظ...' : 'حفظ الكنية'}
                </button>
                {selectedUser.device_nickname?.trim() && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={savingNickname}
                    onClick={() => saveNickname(selectedUser, '')}
                  >
                    <Trash2 size={14} /> حذف الكنية
                  </button>
                )}
              </div>
            </div>

            {/* Admin-Only Private Note */}
            <div className="glass-subcard" style={{ padding: 14 }}>
              <div className="field-label" style={{ marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <StickyNote size={15} color="var(--amber)" />
                  ملاحظة إدارية خاصة (لا تظهر للمستخدم)
                </span>
              </div>
              <textarea
                className="textarea"
                style={{ minHeight: 68, marginBottom: 9 }}
                placeholder="اكتب ملاحظة خاصة عن هذا الشخص (مثل: مؤثر / عميل VIP / متعاون بالمختبر)..."
                value={adminNoteDraft}
                onChange={(e) => setAdminNoteDraft(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={savingNote}
                onClick={() => handleSaveAdminNote(selectedUser)}
              >
                <Save size={14} />
                {savingNote ? 'جاري الحفظ...' : 'حفظ الملاحظة'}
              </button>
            </div>

            {/* 1. Role Switcher */}
            <div className="glass-subcard" style={{ padding: 14 }}>
              <div className="field-label" style={{ marginBottom: 9 }}>
                <span>دور الجهاز (Role)</span>
                <span className="badge badge-white">
                  {ROLE_META[selectedUser.role || 'normal']?.label}
                </span>
              </div>
              <div className="segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
                {[
                  { value: 'normal', label: 'عادي' },
                  { value: 'lab', label: 'مختبر (Lab)' },
                  { value: 'dev', label: 'مطوّر (Dev)' },
                ].map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    disabled={drawerBusy}
                    className={`segmented-btn${(selectedUser.role || 'normal') === r.value ? ' active' : ''}`}
                    style={{ justifyContent: 'center' }}
                    onClick={() => handleChangeRole(selectedUser, r.value)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Flexible Minutes/Hours/Days/Lifetime Pro Activation */}
            <div className="glass-subcard" style={{ padding: 14 }}>
              <div className="field-label" style={{ marginBottom: 10 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Crown size={15} color="var(--amber)" />
                  تفعيل Pro بمدة مخصصة
                </span>
                <span className="badge badge-amber">
                  {getProStatusInfo(selectedUser).label}
                </span>
              </div>

              <DurationPicker
                idPrefix="user-pro-dur"
                amount={proDuration.amount}
                unit={proDuration.unit}
                onChange={setProDuration}
                disabled={drawerBusy}
              />

              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  disabled={drawerBusy}
                  onClick={() => handleGrantPro(selectedUser)}
                >
                  <Crown size={14} />
                  تفعيل ({computeDurationSpec(proDuration.amount, proDuration.unit).labelAr})
                </button>
                {selectedUser.is_pro && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={drawerBusy}
                    onClick={() => handleRevokePro(selectedUser)}
                  >
                    إلغاء Pro
                  </button>
                )}
              </div>
            </div>

            {/* 3. Custom Single-Phone Widget / Depth Tool Unlocks */}
            <div className="glass-subcard" style={{ padding: 14 }}>
              <div className="field-label" style={{ marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <KeyRound size={15} />
                  فتح ويدجيت/أدوات مخصصة لهذا الهاتف فقط
                </span>
                <span className="badge badge-white">{unlockDraft.length} مفتوح</span>
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                <input
                  type="search"
                  className="input"
                  style={{ padding: '8px 11px', fontSize: '0.8rem' }}
                  placeholder="ابحث باسم الويدجيت أو أداة العمق..."
                  value={unlockSearch}
                  onChange={(e) => setUnlockSearch(e.target.value)}
                />
                {unlockDraft.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setUnlockDraft([]);
                      setUnlockDirty(true);
                    }}
                  >
                    مسح الكل
                  </button>
                )}
              </div>

              <div className="unlock-grid">
                {filteredUnlockCatalog.map((item) => {
                  const selected = unlockDraft.includes(item.key);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      className={`unlock-item${selected ? ' selected' : ''}`}
                      onClick={() => toggleUnlockKey(item.key)}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.title}
                        </div>
                        <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                          {item.group} • {item.key}
                        </div>
                      </div>
                      {selected && <Check size={14} style={{ flexShrink: 0 }} />}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm btn-block"
                style={{ marginTop: 10 }}
                disabled={drawerBusy || !unlockDirty}
                onClick={() => handleSaveUnlockedWidgets(selectedUser)}
              >
                حفظ العناصر المفتوحة لهذا الهاتف
              </button>
            </div>

            {/* 4. Quick Targeted Pop-up + Direct Single-Device Push */}
            <div className="glass-subcard" style={{ padding: 14 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm btn-block"
                style={{ marginBottom: 14 }}
                onClick={() => openTargetedPopupModal(selectedUser)}
              >
                <MessageSquareMore size={15} />
                إرسال رسالة منبثقة داخل التطبيق لهذا الشخص فقط
              </button>

              <form onSubmit={(e) => handleSendDirectPush(e, selectedUser)} className="form-grid" style={{ gap: 9 }}>
                <div className="field-label">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Send size={15} color="var(--emerald)" />
                    إشعار فوري (FCM) لهذا الهاتف فقط
                  </span>
                  <span className={`badge ${selectedUser.fcm_token ? 'badge-emerald' : 'badge-rose'}`}>
                    {selectedUser.fcm_token ? 'FCM جاهز' : 'لا يوجد Token'}
                  </span>
                </div>

                <input
                  className="input"
                  placeholder="عنوان الإشعار المباشر..."
                  value={directTitle}
                  onChange={(e) => setDirectTitle(e.target.value)}
                  disabled={!selectedUser.fcm_token}
                />
                <textarea
                  className="textarea"
                  style={{ minHeight: 66 }}
                  placeholder="رسالة خاصة لهذا المستخدم فقط..."
                  value={directBody}
                  onChange={(e) => setDirectBody(e.target.value)}
                  disabled={!selectedUser.fcm_token}
                />
                <DeepLinkPicker
                  id="direct-push-deeplink"
                  label="توجيه الإشعار (Deep Link)"
                  value={directDeepLink}
                  onChange={setDirectDeepLink}
                />
                <button
                  type="submit"
                  className="btn btn-emerald btn-sm btn-block"
                  disabled={sendingDirect || !selectedUser.fcm_token}
                >
                  {sendingDirect ? (
                    <>
                      <Loader2 size={14} className="spinner" /> جاري الإرسال...
                    </>
                  ) : (
                    <>
                      <Send size={14} /> إرسال إشعار مباشر الآن
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* 5. Ban / Unban */}
            <div className="glass-subcard" style={{ padding: 14 }}>
              <div className="field-label" style={{ marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Ban size={15} color="var(--rose)" />
                  الحظر والأمان
                </span>
              </div>
              {!selectedUser.is_banned && (
                <input
                  className="input"
                  style={{ marginBottom: 10 }}
                  placeholder="سبب الحظر (اختياري)..."
                  value={banReasonInput}
                  onChange={(e) => setBanReasonInput(e.target.value)}
                />
              )}
              <button
                type="button"
                className={`btn btn-sm btn-block ${selectedUser.is_banned ? 'btn-emerald' : 'btn-danger-solid'}`}
                disabled={drawerBusy}
                onClick={() => handleToggleBan(selectedUser)}
              >
                {selectedUser.is_banned ? (
                  <>
                    <ShieldCheck size={15} /> فك الحظر عن الجهاز
                  </>
                ) : (
                  <>
                    <Ban size={15} /> حظر الجهاز نهائياً
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn-danger btn-sm btn-block"
                style={{ marginTop: 8 }}
                disabled={drawerBusy}
                onClick={() => setDeleteUserTarget(selectedUser)}
              >
                <Trash2 size={15} />
                حذف الجهاز من قاعدة البيانات
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Quick Targeted Single-User Pop-up Modal */}
      {popupTargetUser && (
        <div className="modal-backdrop" onClick={() => setPopupTargetUser(null)}>
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-head">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MessageSquareMore size={19} />
                رسالة منبثقة مخصصة لـ <span className="mono">{popupTargetUser.user_code}</span>
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setPopupTargetUser(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSendTargetedPopup} className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="tp-title">العنوان *</label>
                <input
                  id="tp-title"
                  className="input"
                  placeholder="مثال: هدية خاصة لحسابك!"
                  value={tpTitle}
                  onChange={(e) => setTpTitle(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="tp-body">نص الرسالة *</label>
                <textarea
                  id="tp-body"
                  className="textarea"
                  placeholder="تظهر هذه الرسالة المنبثقة لهذا الجهاز فقط..."
                  value={tpBody}
                  onChange={(e) => setTpBody(e.target.value)}
                  required
                />
              </div>

              <div className="form-grid cols-2">
                <div className="field">
                  <label className="field-label" htmlFor="tp-shows">عدد مرات الظهور</label>
                  <select
                    id="tp-shows"
                    className="select"
                    value={tpMaxShows}
                    onChange={(e) => setTpMaxShows(Number(e.target.value))}
                  >
                    {MAX_SHOWS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="tp-btn">نص الزر (اختياري)</label>
                  <input
                    id="tp-btn"
                    className="input"
                    placeholder="حسناً / افتح الآن"
                    value={tpActionText}
                    onChange={(e) => setTpActionText(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <span className="field-label">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} color="var(--amber)" />
                    مدة صلاحية الرسالة (Auto-Expire)
                  </span>
                  <span className="badge badge-white">
                    {computeExpirySpec(tpExpiry.amount, tpExpiry.unit).labelAr}
                  </span>
                </span>
                <ExpiryPicker
                  idPrefix="tp-exp"
                  amount={tpExpiry.amount}
                  unit={tpExpiry.unit}
                  onChange={setTpExpiry}
                  disabled={sendingPopup}
                />
              </div>

              <LosslessImagePickerField
                id="tp-img"
                label="صورة الرسالة المنبثقة"
                hint="(اختياري — بدون ضغط)"
                value={tpImageUrl}
                onChange={setTpImageUrl}
                notify={notify}
                disabled={sendingPopup}
                previewMaxHeight={140}
              />

              <DeepLinkPicker
                id="tp-deeplink"
                label="توجيه الزر (Deep Link)"
                value={tpDeepLink}
                onChange={setTpDeepLink}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={sendingPopup}
                  onClick={() => setPopupTargetUser(null)}
                >
                  إلغاء
                </button>
                <button type="submit" className="btn btn-primary" disabled={sendingPopup}>
                  {sendingPopup ? 'جاري النشر...' : 'إرسال الرسالة المنبثقة الآن'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sleek Floating Bulk Action Bar */}
      {subTab === 'users' && selectedIds.size > 0 && (
        <div className="bulk-action-bar" role="region" aria-label="إجراءات جماعية">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="badge badge-white" style={{ padding: '6px 12px', fontSize: '0.82rem' }}>
              <CheckSquare size={14} />
              تم تحديد {selectedIds.size} جهاز
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={clearSelection}
            >
              إلغاء التحديد
            </button>
          </div>

          <div className="bulk-action-bar-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openBulkModal('push')}
            >
              <Send size={13} />
              إشعار فوري ({selectedFcmTokens.length})
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openBulkModal('popup')}
            >
              <MessageSquareMore size={13} />
              رسالة منبثقة
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openBulkModal('pro')}
            >
              <Crown size={13} color="var(--amber)" />
              تفعيل / إلغاء Pro
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openBulkModal('ban')}
            >
              <Ban size={13} color="var(--rose)" />
              حظر / فك حظر
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => openBulkModal('delete')}
            >
              <Trash2 size={13} />
              حذف المحددين
            </button>
          </div>
        </div>
      )}

      {/* Bulk Action Modal 1: Bulk Push Notification */}
      {bulkModal === 'push' && (
        <div className="modal-backdrop" onClick={() => !bulkBusy && setBulkModal(null)}>
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-head">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Send size={18} color="var(--emerald)" />
                إشعار فوري جماعي ({selectedIds.size} جهاز)
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                disabled={bulkBusy}
                onClick={() => setBulkModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="glass-subcard" style={{ padding: 11, marginBottom: 14, fontSize: '0.8rem' }}>
              <span style={{ color: selectedFcmTokens.length > 0 ? 'var(--emerald)' : 'var(--amber)', fontWeight: 600 }}>
                الأجهزة التي تحمل FCM Token نشط: {selectedFcmTokens.length} من أصل {selectedIds.size} جهاز
              </span>
              {selectedIds.size > selectedFcmTokens.length && (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem', marginTop: 3 }}>
                  يوجد {selectedIds.size - selectedFcmTokens.length} جهاز بدون توكن إشعارات (سيتم تجاهلهم تلقائياً).
                </div>
              )}
            </div>

            <form onSubmit={handleBulkPush} className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="bp-title">عنوان الإشعار *</label>
                <input
                  id="bp-title"
                  className="input"
                  placeholder="مثال: تحديث جديد أو هدية خاصة!"
                  value={bulkPushTitle}
                  onChange={(e) => setBulkPushTitle(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="bp-body">نص الإشعار *</label>
                <textarea
                  id="bp-body"
                  className="textarea"
                  placeholder="اكتب رسالة الإشعار الجماعي للأجهزة المحددة..."
                  value={bulkPushBody}
                  onChange={(e) => setBulkPushBody(e.target.value)}
                  required
                />
              </div>

              <LosslessImagePickerField
                id="bp-img"
                label="صورة مرفقة للإشعار"
                hint="(اختياري — بدون ضغط)"
                value={bulkPushImage}
                onChange={setBulkPushImage}
                notify={notify}
                disabled={bulkBusy}
                previewMaxHeight={140}
              />

              <DeepLinkPicker
                id="bp-deeplink"
                label="توجيه عند الضغط (Deep Link)"
                value={bulkPushDeepLink}
                onChange={setBulkPushDeepLink}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={bulkBusy}
                  onClick={() => setBulkModal(null)}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={bulkBusy || selectedFcmTokens.length === 0}
                >
                  {bulkBusy ? (
                    <>
                      <Loader2 size={15} className="spinner" /> جاري الإرسال...
                    </>
                  ) : (
                    <>
                      <Send size={15} /> إرسال إلى {selectedFcmTokens.length} جهاز
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Action Modal 2: Bulk Pop-up Announcement */}
      {bulkModal === 'popup' && (
        <div className="modal-backdrop" onClick={() => !bulkBusy && setBulkModal(null)}>
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-head">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MessageSquareMore size={18} />
                رسالة منبثقة جماعية ({selectedIds.size} جهاز)
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                disabled={bulkBusy}
                onClick={() => setBulkModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleBulkPopup} className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="bpop-title">العنوان *</label>
                <input
                  id="bpop-title"
                  className="input"
                  placeholder="مثال: إعلان خاص للمجموعة المحددة"
                  value={bulkPopTitle}
                  onChange={(e) => setBulkPopTitle(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="bpop-body">نص الرسالة *</label>
                <textarea
                  id="bpop-body"
                  className="textarea"
                  placeholder="تظهر هذه الرسالة المنبثقة للأجهزة المحددة فقط..."
                  value={bulkPopBody}
                  onChange={(e) => setBulkPopBody(e.target.value)}
                  required
                />
              </div>

              <div className="form-grid cols-2">
                <div className="field">
                  <label className="field-label" htmlFor="bpop-shows">عدد مرات الظهور</label>
                  <select
                    id="bpop-shows"
                    className="select"
                    value={bulkPopMaxShows}
                    onChange={(e) => setBulkPopMaxShows(Number(e.target.value))}
                  >
                    {MAX_SHOWS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="bpop-btn">نص الزر (اختياري)</label>
                  <input
                    id="bpop-btn"
                    className="input"
                    placeholder="حسناً / افتح الآن"
                    value={bulkPopActionText}
                    onChange={(e) => setBulkPopActionText(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <span className="field-label">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} color="var(--amber)" />
                    مدة صلاحية الرسالة (Auto-Expire)
                  </span>
                  <span className="badge badge-white">
                    {computeExpirySpec(bulkPopExpiry.amount, bulkPopExpiry.unit).labelAr}
                  </span>
                </span>
                <ExpiryPicker
                  idPrefix="bpop-exp"
                  amount={bulkPopExpiry.amount}
                  unit={bulkPopExpiry.unit}
                  onChange={setBulkPopExpiry}
                  disabled={bulkBusy}
                />
              </div>

              <LosslessImagePickerField
                id="bpop-img"
                label="صورة الرسالة المنبثقة"
                hint="(اختياري — بدون ضغط)"
                value={bulkPopImage}
                onChange={setBulkPopImage}
                notify={notify}
                disabled={bulkBusy}
                previewMaxHeight={140}
              />

              <DeepLinkPicker
                id="bpop-deeplink"
                label="توجيه الزر (Deep Link)"
                value={bulkPopDeepLink}
                onChange={setBulkPopDeepLink}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={bulkBusy}
                  onClick={() => setBulkModal(null)}
                >
                  إلغاء
                </button>
                <button type="submit" className="btn btn-primary" disabled={bulkBusy}>
                  {bulkBusy ? 'جاري النشر...' : `إرسال إلى ${selectedIds.size} جهاز الآن`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Action Modal 3: Bulk Pro Grant / Revoke */}
      {bulkModal === 'pro' && (
        <div className="modal-backdrop" onClick={() => !bulkBusy && setBulkModal(null)}>
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-head">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Crown size={18} color="var(--amber)" />
                تفعيل / إلغاء Pro الجماعي ({selectedIds.size} جهاز)
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                disabled={bulkBusy}
                onClick={() => setBulkModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="field" style={{ marginBottom: 16 }}>
              <span className="field-label">
                <span>مدة اشتراك Pro</span>
                <span className="badge badge-amber">
                  {computeDurationSpec(bulkProDur.amount, bulkProDur.unit).labelAr}
                </span>
              </span>
              <DurationPicker
                idPrefix="bulk-pro-dur"
                amount={bulkProDur.amount}
                unit={bulkProDur.unit}
                onChange={setBulkProDur}
                disabled={bulkBusy}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={bulkBusy}
                onClick={() => handleBulkPro(false)}
              >
                إلغاء Pro عن المحددين ({selectedIds.size})
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={bulkBusy}
                  onClick={() => setBulkModal(null)}
                >
                  إغلاق
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={bulkBusy}
                  onClick={() => handleBulkPro(true)}
                >
                  <Crown size={14} />
                  {bulkBusy
                    ? 'جاري التحديث...'
                    : `تفعيل (${computeDurationSpec(bulkProDur.amount, bulkProDur.unit).labelAr})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Action Modal 4: Bulk Ban / Unban */}
      {bulkModal === 'ban' && (
        <div className="modal-backdrop" onClick={() => !bulkBusy && setBulkModal(null)}>
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-head">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Ban size={18} color="var(--rose)" />
                حظر / فك حظر جماعي ({selectedIds.size} جهاز)
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                disabled={bulkBusy}
                onClick={() => setBulkModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="field" style={{ marginBottom: 16 }}>
              <label className="field-label" htmlFor="bulk-ban-reason">
                سبب الحظر (اختياري — يُستخدم عند الضغط على حظر)
              </label>
              <input
                id="bulk-ban-reason"
                className="input"
                placeholder="مثال: مخالفة شروط الاستخدام..."
                value={bulkBanReason}
                onChange={(e) => setBulkBanReason(e.target.value)}
                disabled={bulkBusy}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn-emerald btn-sm"
                disabled={bulkBusy}
                onClick={() => handleBulkBan(false)}
              >
                <ShieldCheck size={14} />
                فك الحظر عن المحددين ({selectedIds.size})
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={bulkBusy}
                  onClick={() => setBulkModal(null)}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  className="btn btn-danger-solid btn-sm"
                  disabled={bulkBusy}
                  onClick={() => handleBulkBan(true)}
                >
                  <Ban size={14} />
                  {bulkBusy ? 'جاري التنفيذ...' : `حظر ${selectedIds.size} جهاز`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Action Modal 5: Bulk Delete Confirmation */}
      <ConfirmDialog
        open={bulkModal === 'delete'}
        title="حذف الأجهزة المحددة نهائياً"
        message={`هل أنت متأكد من حذف ${selectedIds.size} جهاز محدد نهائياً من قاعدة البيانات؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmText={`حذف ${selectedIds.size} جهاز`}
        busy={bulkBusy}
        onConfirm={confirmBulkDelete}
        onCancel={() => !bulkBusy && setBulkModal(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteUserTarget)}
        title="حذف الجهاز"
        message={`هل أنت متأكد من حذف الجهاز "${deleteUserTarget?.user_code || ''}" (${deleteUserTarget ? getDeviceDisplayInfo(deleteUserTarget).fullLabel : ''}) نهائياً من قاعدة البيانات؟`}
        confirmText="حذف الجهاز"
        busy={deletingUser}
        onConfirm={confirmDeleteUser}
        onCancel={() => setDeleteUserTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deletePromoTarget)}
        title="حذف كود التفعيل"
        message={`هل تريد حذف الكود "${deletePromoTarget?.code || ''}" نهائياً؟`}
        busy={deletingPromo}
        onConfirm={confirmDeletePromo}
        onCancel={() => setDeletePromoTarget(null)}
      />
    </section>
  );
}
