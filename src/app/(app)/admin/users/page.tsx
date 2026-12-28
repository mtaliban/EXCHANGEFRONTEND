'use client';

import { useEffect, useMemo, useRef, useState } from 'react';import { adminUsers, adminUpdateUser, adminDeleteUser, adminBulkUsers, adminBulkFilterUsers, adminGrant, adminRevoke,
  adminCreateUser, adminMigrateDefaultNames, adminCleanupDepartments, adminTrashList, adminTrashRestore, adminTrashPurge, adminTrashPurgeBulk, adminTrashRestoreBulk,
  getRegions, getFacilities, getCadres, getDepartments, getSubjects,
  getEducationLevels,
  adminUserMatches, toggleUserContact, extractErrorMessage,
  type Region, type District, type Cadre, type Subject, type EducationLevel,
} from '@/lib/api';
import {
  Users, Shield, ShieldCheck, Trash2, Eye, Pencil, Plus, Ban, CheckCircle2,
  Search, Filter, Download, AlertTriangle, RotateCcw, XCircle, Phone, Mail,
  MapPin, Building2, BookOpen, UserCheck, UserX, Clock, Info, ChevronDown, ChevronUp,
  RefreshCw, Database, Settings, Loader2, HandCoins, Calendar,
} from 'lucide-react';
import clsx from 'clsx';
import { API_URL } from '@/lib/config';
import { conversationTime, parseServerDate } from '@/lib/dates';
import { deptFull } from '@/lib/depts';
import { useT } from '@/lib/i18n';
import { askConfirm } from '@/components/confirm';
import { useAuth } from '@/lib/auth';
import BulkImportModal from '@/components/BulkImportModal';
import AdminCreateUserWizard from '@/components/AdminCreateUserWizard';
import { emitDataChanged } from '@/lib/api';
import { useDataVersion } from '@/lib/useDataVersion';
import { getDistrictsByRegion } from '@/lib/tzDistricts';
import { TCU as TCU_DATA, NACTVET as NACTVET_DATA, VETA as VETA_DATA } from '@/data/institutions';

/* ── Helper: Kada display kwa Elimu ya Juu ───────── */
const ELIMU_JUU_SET = new Set(['tcu', 'nactvet', 'veta']);
function kadaLabel(u: any): string {
  const cat = (u.category || '').toLowerCase();
  if (ELIMU_JUU_SET.has(cat)) return cat.toUpperCase();
  return u.cadre_display || u.cadre_code || '—';
}

/* ── Types ───────────────────────────────────────── */
type SubOptU =
  | { type: 'sector'; value: string; label: string }
  | { type: 'cadres'; values: string[]; label: string };

/* ── MAIN_AUDS — kama matangazo page ──────────────── */
const MAIN_AUDS_U = [
  { v: '', label: 'Wote' },
  { v: 'health', label: 'Afya' },
  { v: 'education', label: 'Elimu (Msingi/Sek)' },
  { v: 'tcu', label: 'TCU' },
  { v: 'nactvet', label: 'NACTVET' },
  { v: 'veta', label: 'VETA' },
  { v: 'kilimo', label: 'Kilimo & Ufugaji' },
  { v: 'watumishi_wa_umma', label: 'Watumishi wa Umma' },
];

/* ── SUB_OPTS — kama matangazo page ──────────────── */
const SUB_OPTS_U: Record<string, SubOptU[]> = {
  health: [
    { type: 'sector', value: '', label: 'Zote (Afya)' },
    { type: 'sector', value: 'wizara_afya', label: 'Wizara ya Afya' },
    { type: 'sector', value: 'tamisemi', label: 'TAMISEMI' },
  ],
  education: [
    { type: 'cadres', values: [], label: 'Zote (Msingi/Sek/Lab)' },
    { type: 'cadres', values: ['TEACHER_PRIMARY', 'TEACHER_SPECIAL'], label: 'Elimu ya Msingi' },
    { type: 'cadres', values: ['TEACHER_SECONDARY'], label: 'Elimu ya Sekondari' },
    { type: 'cadres', values: ['LAB_TECH_SCHOOL'], label: 'Lab Tech (Shule)' },
  ],
  kilimo: [
    { type: 'cadres', values: [], label: 'Zote (Kilimo)' },
    { type: 'cadres', values: ['AFISA_KILIMO'], label: 'Afisa Kilimo' },
    { type: 'cadres', values: ['AFISA_MIFUGO'], label: 'Afisa Mifugo' },
    { type: 'cadres', values: ['BVM'], label: 'Bwana Mifugo (BVM)' },
    { type: 'cadres', values: ['AFISA_UVUVI'], label: 'Afisa Uvuvi' },
    { type: 'cadres', values: ['AFISA_USHIRIKA'], label: 'Afisa Ushirika' },
    { type: 'cadres', values: ['MHANDISI_KILIMO'], label: 'Mhandisi Kilimo' },
    { type: 'cadres', values: ['AFISA_MAZINGIRA'], label: 'Afisa Mazingira' },
  ],
  watumishi_wa_umma: [
    { type: 'cadres', values: [], label: 'Zote (Umma)' },
    { type: 'cadres', values: ['VEO'], label: 'VEO' },
    { type: 'cadres', values: ['MEO'], label: 'MEO' },
    { type: 'cadres', values: ['WEO'], label: 'WEO' },
    { type: 'cadres', values: ['HRO'], label: 'HRO' },
    { type: 'cadres', values: ['AO'], label: 'AO' },
  ],
};

/**
 * REAL-TIME: SSE feed ya admin — mtumiaji mpya anapojisajili (au kufutwa /
 * kusasishwa) orodha inajirefresh PAPO HAPO bila refresh ya page (event-driven).
 */
/** Badilisha tarehe kuwa maneno ya Kiswahili: "miezi 6", "wiki 2", "siku 3"
 *  Inatumia siku za kalenda (sio milisekunde halisi) ili 26/12 → 28/12 = siku 2 */
function ageWords(dateStr: string): string {
  const reg = new Date(dateStr);
  const now = new Date();
  const regDay = new Date(reg.getFullYear(), reg.getMonth(), reg.getDate());
  const nowDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((nowDay.getTime() - regDay.getTime()) / 86_400_000);
  if (days < 1) return 'leo';
  if (days < 7) return `siku ${days}`;
  if (days < 30) return `wiki ${Math.floor(days / 7)}`;
  if (days < 365) {
    const m = Math.floor(days / 30);
    return m === 1 ? 'mwezi 1' : `miezi ${m}`;
  }
  const y = Math.floor(days / 365);
  const m = Math.floor((days % 365) / 30);
  return m > 0 ? `mwaka ${y}, miezi ${m}` : `mwaka ${y}`;
}

function fullDateDisplay(dateStr?: string | null): string {
  if (!dateStr) return '';
  const d = parseServerDate(dateStr);
  if (!d) return '';
  const datePart = d.toLocaleDateString('sw-TZ', { day: 'numeric', month: 'short', year: 'numeric' });
  const timePart = d.toLocaleTimeString('sw-TZ', { hour: '2-digit', minute: '2-digit' });
  const age = ageWords(dateStr);
  return `${datePart}, ${timePart} (${age} iliyopita)`;
}


function useLiveUsersRefresh(onEvent: (ev: any) => void) {
  useEffect(() => {
    let aborter: AbortController | null = null;
    let retry: any = null;
    let stopped = false;
    async function connect() {
      try {
        const raw = localStorage.getItem('kv_auth');
        let token: string | null = null;
        try { token = raw ? (JSON.parse(raw)?.state?.token || null) : null; } catch {}
        aborter = new AbortController();
        const res = await fetch(`${API_URL}/admin/live-events`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          signal: aborter.signal,
        });
        if (!res.ok || !res.body) throw new Error('feed failed');
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (!stopped) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let idx;
          while ((idx = buffer.indexOf('\n\n')) !== -1) {
            const chunk = buffer.slice(0, idx);
            buffer = buffer.slice(idx + 2);
            const line = chunk.split('\n').find((l) => l.startsWith('data: '));
            if (line) {
              try { onEvent(JSON.parse(line.slice(6))); } catch { /* sio JSON — puuza */ }
            }
          }
        }
      } catch { /* mtandao/abort — reconnect chini */ }
      if (!stopped) retry = setTimeout(connect, 3000);
    }
    connect();
    return () => {
      stopped = true;
      aborter?.abort();
      if (retry) clearTimeout(retry);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export default function AdminUsersPage() {
  const t = useT();
  const { user: me } = useAuth();
  const myUserId = me?.user_id;
  const [data, setData] = useState<any>(null);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [subOpt, setSubOpt] = useState<SubOptU | null>(null);
  const [hasMatchFilter, setHasMatchFilter] = useState('');
  const [isVerifiedFilter, setIsVerifiedFilter] = useState('');
  const [registeredFrom, setRegisteredFrom] = useState('');
  const [registeredTo, setRegisteredTo] = useState('');
  const [showExtraFilters, setShowExtraFilters] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [viewing, setViewing] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkFilterBusy, setBulkFilterBusy] = useState(false);
  const [globalOldest, setGlobalOldest] = useState<string | null>(null);
  const [showTrash, setShowTrash] = useState(false);
  const [trash, setTrash] = useState<any[]>([]);
  const [trashTotal, setTrashTotal] = useState(0);
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [live, setLive] = useState(false);
  const lastEvent = useRef(0);
  const isFirstMount = useRef(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [regionFilter, setRegionFilter] = useState<number | ''>('');
  const [districtFilter, setDistrictFilter] = useState<number | ''>('');
  const [facilityFilter, setFacilityFilter] = useState<string>('');
  const [subjectFilter, setSubjectFilter] = useState<string>('');
  const [regions, setRegions] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);

  useEffect(() => { getRegions().then(setRegions).catch(() => {}); }, []);
  useEffect(() => {
    if (regionFilter) setDistricts(getDistrictsByRegion(Number(regionFilter)) as District[]);
    else setDistricts([]);
    setDistrictFilter(''); setFacilityFilter('');
  }, [regionFilter]);
  useEffect(() => {
    if (districtFilter) getFacilities(Number(districtFilter), (category || 'health') as 'health' | 'education').then(setFacilities).catch(() => setFacilities([]));
    else setFacilities([]);
    setFacilityFilter('');
  }, [districtFilter, category]);
  useEffect(() => {
    const lvl = category === 'education' ? 'Primary' : 'Secondary';
    getSubjects(lvl).then(setAllSubjects).catch(() => setAllSubjects([]));
  }, [category]);

  async function load(bypass = false) {
    const params: any = { limit: pageSize, skip: (page - 1) * pageSize };
    if (q) params.q = q;
    if (category) params.category = category;
    if (subOpt?.type === 'sector' && (subOpt as any).value) {
      params.employment_sector_filter = (subOpt as any).value;
    } else if (subOpt?.type === 'cadres' && (subOpt as any).values?.length > 0) {
      params.cadre_codes_filter = (subOpt as any).values.join(',');
    }
    if (hasMatchFilter) params.has_match_filter = hasMatchFilter;
    if (isVerifiedFilter !== '') params.is_verified_filter = isVerifiedFilter === 'true';
    if (registeredFrom) params.registered_from = registeredFrom;
    if (registeredTo) params.registered_to = registeredTo;
    if (regionFilter) params.region_id = regionFilter;
    if (districtFilter) params.district_id = districtFilter;
    if (facilityFilter) params.facility_id = facilityFilter;
    if (subjectFilter) params.subject = subjectFilter;
    const res = await adminUsers(params, bypass);
    setData(res);
    // Hifadhi muda wa mtumiaji wa zamani zaidi bila kichujio cha tarehe
    if (!registeredFrom && !registeredTo && res?.oldest_created_at) {
      setGlobalOldest(res.oldest_created_at);
    }
  }

  async function loadTrash() {
    try {
      const r = await adminTrashList();
      setTrash(r.items || []);
      setTrashTotal(r.total || 0);
    } catch {}
  }

  // Debounce search — usipige API kila herufi
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    clearTimeout(debounceRef.current);
    // Mount ya kwanza: bypass cache kila wakati ili total iwe sahihi baada ya
    // kurudi kutoka ukurasa mwingine (restore kutoka trash, n.k.)
    const bypass = isFirstMount.current || !!q;
    if (isFirstMount.current) isFirstMount.current = false;
    debounceRef.current = setTimeout(() => load(bypass), q ? 300 : 0);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line
  }, [q, category, subOpt, hasMatchFilter, isVerifiedFilter, registeredFrom, registeredTo, regionFilter, districtFilter, facilityFilter, subjectFilter, page, pageSize]);
  // Trash ifunguke na iwe IMEJAA data tangu mwanzo (mtu akifutwa, aonekane
  // hapo papo hapo) — bila hii, trash inaonekana tupu mpaka tukio lingine
  // litokee. Event-driven: delete → SSE user.deleted → loadTrash pia.
  useEffect(() => { loadTrash(); /* eslint-disable-next-line */ }, []);

  // REAL-TIME: mtumiaji akijisajili / kufutwa / kusasishwa na admin → orodha
  // inajirefresh PAPO HAPO (event-driven, hakuna refresh ya page).
  useLiveUsersRefresh((ev) => {
    setLive(true);
    const now = Date.now();
    if (now - lastEvent.current < 1200) return; // debounce — usipige mara nyingi
    lastEvent.current = now;
    const et = ev?.event_type || '';
    if (et.startsWith('user.') || et.startsWith('data.')) {
      load(true);
      loadTrash();
      // Data ya reference (masomo/kada/mikoa) imebadilika — pickers na modals
      // wajirefresh PAPO HAPO (event-driven, hakuna refresh ya page).
      if (et.startsWith('data.')) emitDataChanged();
    }
  });
  // LIVE dot inazimika baada ya sekunde 8 bila tukio (feed iko hai au la).
  useEffect(() => {
    const id = setTimeout(() => setLive(false), 8000);
    return () => clearTimeout(id);
  }, [live]);
  // Chaguzi huisha wakati filters zinabadilika — orodha yenyewe imebadilika.
  useEffect(() => { setSelected(new Set()); setPage(1); }, [q, category, subOpt, hasMatchFilter, isVerifiedFilter, registeredFrom, registeredTo, regionFilter, districtFilter, facilityFilter, subjectFilter]);

  const visibleUsers = (data?.users || []) as any[];
  const totalItems = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageItems = visibleUsers; // server already paginates
  const allVisibleSelected = visibleUsers.length > 0 && visibleUsers.every((u) => selected.has(u._id));

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected(allVisibleSelected ? new Set() : new Set(visibleUsers.map((u) => u._id)));
  }

  async function bulk(action: 'delete' | 'disable' | 'enable' | 'mark_amepata' | 'mark_hajapata') {
    const ids = Array.from(selected);
    if (!ids.length) return;
    const label = action === 'delete' ? t('admin.bulk_delete_confirm')
      : action === 'disable' ? t('admin.bulk_suspend_confirm')
      : action === 'mark_amepata' ? `Weka "Amepata" kwa watumiaji ${ids.length}?`
      : action === 'mark_hajapata' ? `Weka "Hajapata" kwa watumiaji ${ids.length}?`
      : t('admin.bulk_enable_confirm');
    const ok = await askConfirm({
      title: label,
      message: `${ids.length} ${t('admin.users')}`,
      danger: action === 'delete',
    });
    if (!ok) return;
    setBulkBusy(true);
    try {
      const r = await adminBulkUsers(ids, action);
      const msg = action === 'delete' ? t('admin.deleted')
        : action === 'disable' ? t('admin.suspended')
        : action === 'mark_amepata' ? 'Amewekwa "Amepata"'
        : action === 'mark_hajapata' ? 'Amewekwa "Hajapata"'
        : t('admin.unsuspended');
      setMessage(`${msg} ${r.processed} ${t('admin.users')}${r.skipped_admin ? ` — ${r.skipped_admin} ${t('admin.bulk_skipped_admin')}` : ''}`);
      setSelected(new Set());
      // PAPO HAPO — usi-refetch orodha nzima (event-driven).
      setData((prev: any) => {
        if (!prev) return prev;
        const idSet = new Set(ids);
        if (action === 'delete') {
          const users = prev.users.filter((u: any) => !idSet.has(u._id));
          return { ...prev, users, total: (prev.total || users.length) - (prev.users.length - users.length) };
        }
        if (action === 'mark_amepata') {
          const users = prev.users.map((u: any) => idSet.has(u._id) ? { ...u, has_match: 'amepata' } : u);
          return { ...prev, users };
        }
        if (action === 'mark_hajapata') {
          const users = prev.users.map((u: any) => idSet.has(u._id) ? { ...u, has_match: 'hajapata' } : u);
          return { ...prev, users };
        }
        const users = prev.users.map((u: any) => idSet.has(u._id) ? { ...u, status: action === 'disable' ? 'disabled' : 'active' } : u);
        return { ...prev, users };
      });
      if (action === 'delete') loadTrash();
    } catch (e: any) {
      setMessage(extractErrorMessage(e, t('admin.failed')));
    } finally { setBulkBusy(false); }
    setTimeout(() => setMessage(null), 5000);
  }

  async function bulkFilter(action: 'delete' | 'disable' | 'enable' | 'mark_amepata' | 'mark_hajapata') {
    const label = action === 'delete' ? 'Futa' : action === 'disable' ? 'Suspend' : action === 'enable' ? 'Activate' : action === 'mark_amepata' ? 'Weka Amepata' : 'Weka Hajapata';
    const count = data?.total ?? 0;
    const ok = await askConfirm({
      title: `${label} watumiaji WOTE ${count} wanaofaa filters za sasa?`,
      message: `Kitendo hiki kitaathiri watumiaji ${count} wanaoonekana sasa. Endelea?`,
      danger: action === 'delete',
    });
    if (!ok) return;
    setBulkFilterBusy(true);
    try {
      const body: { action: typeof action; category?: string; cadre_codes_filter?: string; employment_sector_filter?: string; has_match_filter?: string; is_verified_filter?: boolean; registered_from?: string; registered_to?: string; region_id?: number; district_id?: number; q?: string } = { action };
      if (category) body.category = category;
      if (subOpt?.type === 'cadres' && subOpt.values.length) body.cadre_codes_filter = subOpt.values.join(',');
      if (subOpt?.type === 'sector' && subOpt.value) body.employment_sector_filter = subOpt.value;
      if (hasMatchFilter) body.has_match_filter = hasMatchFilter;
      if (isVerifiedFilter !== '') body.is_verified_filter = isVerifiedFilter === 'true';
      if (registeredFrom) body.registered_from = registeredFrom;
      if (registeredTo) body.registered_to = registeredTo;
      if (regionFilter) body.region_id = Number(regionFilter);
      if (districtFilter) body.district_id = Number(districtFilter);
      if (q) body.q = q;
      const r = await adminBulkFilterUsers(body);
      setMessage(`${label}: watu ${r.processed} wamefanyiwa kitendo${r.skipped_admin ? ` — ${r.skipped_admin} admin walirukwa` : ''}`);
      load(true);
    } catch (e: any) {
      setMessage(`Hitilafu: ${e?.response?.data?.detail || 'Imeshindwa'}`);
    } finally {
      setBulkFilterBusy(false);
    }
    setTimeout(() => setMessage(null), 7000);
  }

  async function toggleAdmin(u: any) {
    // Usije ukondoa admin yako mwenyewe
    if (u._id === myUserId) {
      setMessage('Hujawezi kuondoa admin mwenyewe!');
      setTimeout(() => setMessage(null), 3000);
      return;
    }
    if (u.is_admin) {
      // Ondoa admin —omba uthibitisho
      const ok = await askConfirm({
        title: 'Ondoa Admin?',
        message: `${u.full_name} (${u.phone_primary}) atapoteza hadhi ya Admin. Endelea?`,
        danger: true,
      });
      if (!ok) return;
      await adminRevoke(u._id);
      setMessage(`${u.full_name}: admin revoked`);
    } else {
      await adminGrant(u._id);
      setMessage(`${u.full_name}: admin granted`);
    }
    setData((prev: any) => prev ? { ...prev, users: prev.users.map((x: any) => x._id === u._id ? { ...x, is_admin: !u.is_admin } : x) } : prev);
    setTimeout(() => setMessage(null), 3000);
  }

  async function toggleSuspend(u: any) {
    const next = u.status === 'disabled' ? 'active' : 'disabled';
    if (next === 'disabled') {
      const ok = await askConfirm({
        title: t('admin.suspend_confirm'),
        message: `${u.full_name} (${u.phone_primary})`,
        danger: true,
      });
      if (!ok) return;
    }
    await adminUpdateUser(u._id, { status: next });
    // REAL-TIME: kama mtumiaji yupo logged-in, anaondolewa PAPO HAPO (WS).
    setMessage(`${u.full_name}: ${next === 'disabled' ? t('admin.suspended') : t('admin.unsuspended')}`);
    setData((prev: any) => prev ? { ...prev, users: prev.users.map((x: any) => x._id === u._id ? { ...x, status: next } : x) } : prev);
    setTimeout(() => setMessage(null), 3000);
  }

  async function toggleContact(u: any) {
    try {
      const r = await toggleUserContact(u._id);
      setMessage(`${u.full_name}: ${r.contact_enabled ? 'Ameruhusiwa kupiga simu/SMS bila malipo' : 'Hakuruhusiwa tena'}`);
      setData((prev: any) => prev ? { ...prev, users: prev.users.map((x: any) => x._id === u._id ? { ...x, contact_enabled: r.contact_enabled } : x) } : prev);
      setTimeout(() => setMessage(null), 3000);
    } catch (e: any) {
      setMessage(extractErrorMessage(e, t('admin.failed')));
      setTimeout(() => setMessage(null), 3000);
    }
  }

  async function del(u: any) {
    // Delete sasa ni SOFT DELETE → akaunti inaenda TRASH (inaweza kurudishwa).
    const ok = await askConfirm({
      title: t('admin.confirm_delete'),
      message: `${u.full_name} (${u.phone_primary})\n\n${t('admin.trash_hint')}`,
      danger: true,
    });
    if (!ok) return;
    await adminDeleteUser(u._id);
    setMessage(`${t('admin.deleted')} ${u.full_name} — ${t('admin.trash_moved')}`);
    // PAPO HAPO — mstari wa mtumiaji unaondoka bila refetch (event-driven).
    setData((prev: any) => prev ? { ...prev, users: prev.users.filter((x: any) => x._id !== u._id), total: Math.max(0, (prev.total || prev.users.length) - 1) } : prev);
    loadTrash();
    setTimeout(() => setMessage(null), 4000);
  }

  async function markAmepata(u: any) {
    const ok = await askConfirm({
      title: `Weka "${u.full_name}" kama Amepata?`,
      message: 'Mtumiaji ataondoka kwenye bodi kuu na kwenda sehemu ya Wamepata.',
    });
    if (!ok) return;
    try {
      await adminBulkUsers([u._id], 'mark_amepata');
      setMessage(`${u.full_name} amewekwa kama Amepata`);
      setData((prev: any) => prev ? { ...prev, users: prev.users.map((x: any) => x._id === u._id ? { ...x, has_match: 'amepata' } : x) } : prev);
      setTimeout(() => setMessage(null), 3000);
    } catch (e: any) {
      setMessage(extractErrorMessage(e, t('admin.failed')));
      setTimeout(() => setMessage(null), 3000);
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold text-brand-grey-900 flex items-center gap-2 flex-shrink-0">
          {t('nav.users')}
          <span className={`text-[11px] font-bold ${live ? 'text-green-500' : 'text-brand-grey-300'}`}>● Live</span>
        </h1>
        <div className="flex flex-wrap justify-end gap-1.5">
          <button onClick={() => { if (!showTrash) loadTrash(); setShowTrash((v) => !v); }}
            className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg font-semibold transition ${showTrash ? 'bg-brand-red-50 text-brand-red border border-brand-red-200' : 'bg-brand-grey-100 text-brand-grey-600 hover:bg-brand-grey-200 border border-brand-grey-200'}`}>
            <Trash2 size={12} /> Trash{trashTotal > 0 && ` (${trashTotal})`}
          </button>
          <button onClick={() => setCreating(true)} className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-brand-blue text-white font-semibold hover:bg-brand-blue-700 transition">
            <Plus size={12} /> {t('admin.new_user')}
          </button>
          <button onClick={() => setAddingAdmin(true)} className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-brand-blue-600 text-white font-semibold hover:bg-brand-blue-700 transition">
            <ShieldCheck size={12} /> Admin
          </button>
          <button onClick={() => setShowImport(true)} className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-brand-grey-100 text-brand-grey-600 hover:bg-brand-grey-200 border border-brand-grey-200 font-semibold transition">
            <Download size={12} /> Import
          </button>
        </div>
      </div>

      {/* ═══ Vitendo vya KUNDI ═══ */}
      <div className="bg-brand-grey-50 rounded-xl px-3 py-2 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-brand-grey-700">
          <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} className="w-4 h-4 accent-brand-blue cursor-pointer" />
          <span>{t('admin.select_all')} ({selected.size})</span>
        </div>
        <div className="flex gap-1.5">
          <button onClick={() => bulk('enable')} disabled={bulkBusy || selected.size === 0}
            className="flex-1 inline-flex items-center justify-center gap-1 text-[11px] py-1.5 rounded-lg bg-green-50 text-green-700 border border-green-200 font-semibold disabled:opacity-40">
            <CheckCircle2 size={11} /> {t('admin.bulk_enable')}
          </button>
          <button onClick={() => bulk('disable')} disabled={bulkBusy || selected.size === 0}
            className="flex-1 inline-flex items-center justify-center gap-1 text-[11px] py-1.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 font-semibold disabled:opacity-40">
            <Ban size={11} /> {t('admin.bulk_suspend')}
          </button>
          <button onClick={() => bulk('delete')} disabled={bulkBusy || selected.size === 0}
            className="flex-1 inline-flex items-center justify-center gap-1 text-[11px] py-1.5 rounded-lg bg-brand-red-50 text-brand-red border border-brand-red-200 font-semibold disabled:opacity-40">
            <Trash2 size={11} /> {t('admin.bulk_delete')}
          </button>
        </div>
        <div className="flex gap-1.5">
          <button onClick={() => bulk('mark_amepata')} disabled={bulkBusy || selected.size === 0}
            className="flex-1 inline-flex items-center justify-center gap-1 text-[11px] py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold disabled:opacity-40">
            <UserCheck size={11} /> Weka Wamepata
          </button>
          <button onClick={() => bulk('mark_hajapata')} disabled={bulkBusy || selected.size === 0}
            className="flex-1 inline-flex items-center justify-center gap-1 text-[11px] py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-semibold disabled:opacity-40">
            <UserCheck size={11} /> Weka Hajapata
          </button>
        </div>
      </div>

      {message && <div className="bg-brand-blue-50 text-brand-blue text-sm rounded-lg p-3">{message}</div>}

      {/* ═══ Vichujio — kama matangazo ═══ */}
      <div className="bg-white rounded-2xl border border-brand-grey-200 p-4 space-y-3 shadow-sm">

        {/* Idara chips */}
        <div>
          <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-2">Idara — chagua kikundi</label>
          <div className="flex flex-wrap gap-1.5">
            {MAIN_AUDS_U.map((o) => (
              <button key={o.v} type="button" onClick={() => { setCategory(o.v); setSubOpt(null); setPage(1); }}
                className={clsx(
                  'text-[11px] px-2.5 py-1 rounded-full font-semibold transition border',
                  category === o.v
                    ? 'bg-brand-blue text-white border-brand-blue'
                    : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                )}>
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sub-idara chips */}
        {SUB_OPTS_U[category] && (
          <div className="pl-2 border-l-2 border-brand-blue-200 ml-1">
            <div className="text-[10px] text-brand-grey-500 mb-1 font-semibold uppercase tracking-wider">Kuchagua zaidi ↓</div>
            <div className="flex flex-wrap gap-1.5">
              {SUB_OPTS_U[category].map((so, i) => {
                const isActive = subOpt === so || (!subOpt && i === 0);
                return (
                  <button key={i} type="button"
                    onClick={() => { setSubOpt(i === 0 ? null : so); setPage(1); }}
                    className={clsx(
                      'text-[11px] px-2.5 py-1 rounded-full font-semibold transition border',
                      isActive
                        ? 'bg-brand-blue-100 text-brand-blue-800 border-brand-blue-300'
                        : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                    )}>
                    {so.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-grey-400" />
          <input className="input pl-9 w-full text-sm" placeholder="Tafuta jina, simu, kada..."
            value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        {/* Vichujio vya Ziada — collapsible */}
        <div className="border border-brand-grey-200 rounded-xl overflow-hidden">
          <button type="button" onClick={() => setShowExtraFilters(!showExtraFilters)}
            className="w-full flex items-center justify-between px-3 py-2.5 bg-brand-grey-50 hover:bg-brand-grey-100 transition text-sm font-semibold text-brand-grey-700">
            <span className="flex items-center gap-2">
              <Filter size={14} className={!!(hasMatchFilter || isVerifiedFilter || registeredFrom || registeredTo || regionFilter || districtFilter || facilityFilter) ? 'text-brand-blue' : 'text-brand-grey-400'} />
              Vichujio vya Ziada
              {!!(hasMatchFilter || isVerifiedFilter || registeredFrom || registeredTo || regionFilter || districtFilter || facilityFilter) && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brand-blue text-white font-bold">ipo</span>
              )}
            </span>
            {showExtraFilters ? <ChevronUp size={14} className="text-brand-grey-400" /> : <ChevronDown size={14} className="text-brand-grey-400" />}
          </button>

          {showExtraFilters && (
            <div className="p-3 space-y-3 border-t border-brand-grey-200">

              {/* Tarehe za usajili */}
              <div>
                <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider flex items-center gap-1 mb-1.5">
                  <Calendar size={12} /> Waliojisajili — chagua kipindi
                </label>
                {/* Manual date pickers */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-brand-grey-500 mb-1 block">Kuanzia (hiari)</span>
                    <input type="date" className="input text-sm"
                      value={registeredFrom} onChange={(e) => { setRegisteredFrom(e.target.value); setPage(1); }} />
                  </div>
                  <div>
                    <span className="text-[10px] text-brand-grey-500 mb-1 block">{!registeredFrom && registeredTo ? 'Waliojisajili kabla ya' : 'Hadi'}</span>
                    <input type="date" className="input text-sm"
                      value={registeredTo} onChange={(e) => { setRegisteredTo(e.target.value); setPage(1); }} />
                  </div>
                </div>
                {/* Mfumo unaonyesha umri halisi — onyo ukichagua muda usio na watu */}
                {(registeredFrom || registeredTo) && data !== null && (
                  <div className={clsx('mt-1.5 text-[11px] rounded-lg px-2.5 py-1.5',
                    data.total === 0
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-brand-grey-50 text-brand-grey-600'
                  )}>
                    {data.total === 0 ? (
                      <>
                        ⚠️ Hakuna watumiaji wanaofaa vichujio hivi.
                        {registeredFrom && !registeredTo && (
                          <> Miongoni mwa wanaofaa vichujio vingine, hakuna aliyesajiliwa <span className="font-bold">baada ya {new Date(registeredFrom).toLocaleDateString('sw-TZ', { year: 'numeric', month: 'short', day: 'numeric' })}</span>.</>
                        )}
                        {!registeredFrom && registeredTo && (
                          <> Miongoni mwa wanaofaa vichujio vingine, hakuna aliyesajiliwa <span className="font-bold">kabla ya {new Date(registeredTo).toLocaleDateString('sw-TZ', { year: 'numeric', month: 'short', day: 'numeric' })}</span>.</>
                        )}
                      </>
                    ) : (
                      <>
                        Wa zamani zaidi (wanaofaa): <span className="font-semibold">{data.oldest_created_at ? ageWords(data.oldest_created_at) : '—'}</span>
                        {data.oldest_created_at && (
                          <span className="text-brand-grey-400 ml-1">({new Date(data.oldest_created_at).toLocaleDateString('sw-TZ', { year: 'numeric', month: 'short' })})</span>
                        )}
                      </>
                    )}
                  </div>
                )}
                {/* Bila kichujio — onyesha wa zamani zaidi wa mfumo wote */}
                {!registeredFrom && !registeredTo && globalOldest && (
                  <div className="mt-1.5 text-[11px] text-brand-grey-400 bg-brand-grey-50 rounded-lg px-2.5 py-1.5">
                    Mfumo una watumiaji tangu: <span className="font-semibold text-brand-grey-600">{ageWords(globalOldest)}</span> iliyopita ({new Date(globalOldest).toLocaleDateString('sw-TZ', { year: 'numeric', month: 'short' })})
                  </div>
                )}
              </div>

              {/* Hali ya mechi */}
              <div>
                <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-1">Hali ya Mechi</label>
                <div className="flex flex-wrap gap-1.5">
                  {[{ v: '', label: 'Wote' }, { v: 'amepata', label: '✅ Amepata' }, { v: 'hajapata', label: '⏳ Hajapata' }].map((o) => (
                    <button key={o.v} type="button"
                      onClick={() => { setHasMatchFilter(o.v); setPage(1); }}
                      className={clsx(
                        'text-[11px] px-2.5 py-1 rounded-full font-semibold transition border',
                        hasMatchFilter === o.v
                          ? 'bg-brand-blue text-white border-brand-blue'
                          : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                      )}>
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hali ya malipo */}
              <div>
                <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-1">Hali ya Malipo</label>
                <div className="flex flex-wrap gap-1.5">
                  {[{ v: '', label: 'Wote' }, { v: 'true', label: '✅ Wamelipa' }, { v: 'false', label: '❌ Hawajalipa' }].map((o) => (
                    <button key={o.v} type="button"
                      onClick={() => { setIsVerifiedFilter(o.v); setPage(1); }}
                      className={clsx(
                        'text-[11px] px-2.5 py-1 rounded-full font-semibold transition border',
                        isVerifiedFilter === o.v
                          ? 'bg-brand-blue text-white border-brand-blue'
                          : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                      )}>
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Eneo */}
              <div>
                <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-1">Eneo</label>
                <div className="flex flex-col gap-2">
                  <select className="input w-full" value={regionFilter} onChange={(e) => setRegionFilter(Number(e.target.value) || '')}>
                    <option value="">Mkoa wote</option>
                    {regions.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                  <select className="input w-full" value={districtFilter} onChange={(e) => setDistrictFilter(Number(e.target.value) || '')} disabled={!regionFilter}>
                    <option value="">Wilaya zote</option>
                    {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <select className="input w-full" value={facilityFilter} onChange={(e) => setFacilityFilter(e.target.value)} disabled={!districtFilter}>
                    <option value="">Vituo vyote</option>
                    {facilities.map((f: any) => <option key={f.id || f.code} value={String(f.id || f.code)}>{f.name}</option>)}
                  </select>
                  {allSubjects.length > 0 && (
                    <select className="input w-full" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
                      <option value="">Masomo yote</option>
                      {allSubjects.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
                    </select>
                  )}
                </div>
              </div>


              {/* Bulk actions kwa WOTE wanaofaa filters */}
              <div className="border-t border-orange-100 pt-2">
                <div className="text-[11px] font-semibold text-orange-700 mb-1.5">
                  ⚡ Fanya kwa Wote ({data?.total ?? 0}) wanaofaa:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button onClick={() => bulkFilter('mark_amepata')} disabled={bulkFilterBusy || (data?.total ?? 0) === 0}
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold disabled:opacity-40">
                    ✅ Weka Amepata ({data?.total ?? 0})
                  </button>
                  <button onClick={() => bulkFilter('mark_hajapata')} disabled={bulkFilterBusy || (data?.total ?? 0) === 0}
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-semibold disabled:opacity-40">
                    ⏳ Weka Hajapata ({data?.total ?? 0})
                  </button>
                  <button onClick={() => bulkFilter('disable')} disabled={bulkFilterBusy || (data?.total ?? 0) === 0}
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 font-semibold disabled:opacity-40">
                    ⏸ Suspend ({data?.total ?? 0})
                  </button>
                  <button onClick={() => bulkFilter('delete')} disabled={bulkFilterBusy || (data?.total ?? 0) === 0}
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 font-semibold disabled:opacity-40">
                    🗑 Futa Wote ({data?.total ?? 0})
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="text-xs text-brand-grey-500">{t('admin.total')} {data?.total ?? '...'}</div>
        {/* Vichujio vinavyofanya kazi sasa — ili admin aone kwa nini matokeo yanabadilika */}
        {[
          category && MAIN_AUDS_U.find((o) => o.v === category)?.label,
          subOpt?.label,
          registeredFrom && `kuanzia ${new Date(registeredFrom).toLocaleDateString('sw-TZ', { day: 'numeric', month: 'short' })}`,
          registeredTo && `hadi ${new Date(registeredTo).toLocaleDateString('sw-TZ', { day: 'numeric', month: 'short' })}`,
          hasMatchFilter === 'amepata' ? 'Amepata' : hasMatchFilter === 'hajapata' ? 'Hajapata' : null,
          isVerifiedFilter === 'true' ? 'Wamelipa' : isVerifiedFilter === 'false' ? 'Hawajalipa' : null,
        ].filter(Boolean).map((label, i) => (
          <span key={i} className="text-[10px] font-semibold bg-brand-blue-50 text-brand-blue px-2 py-0.5 rounded-full border border-brand-blue-100">{label}</span>
        ))}
      </div>

      {/* ═══ MOBILE: Cards (md:hidden) ═══ */}
      <div className="md:hidden bg-white rounded-2xl border border-brand-grey-100 overflow-hidden">
        {pageItems.length === 0 ? (
          <div className="text-center py-10 text-brand-grey-400 text-sm">{t('msg.no_data')}</div>
        ) : pageItems.map((u: any, i: number) => (
          <div key={u._id} className={`border-b border-brand-grey-100 last:border-0 ${u.status === 'disabled' ? 'opacity-60' : ''}`}>
            {/* Safu ya juu: checkbox + avatar + jina + simu + admin badge */}
            <div className="flex items-center gap-2.5 px-3 pt-3 pb-1.5">
              <input type="checkbox" checked={selected.has(u._id)} onChange={() => toggleOne(u._id)}
                disabled={u.is_admin} className="w-4 h-4 accent-brand-blue flex-shrink-0" />
              <div className="w-9 h-9 rounded-full bg-brand-blue-50 border border-brand-blue-100 flex items-center justify-center text-sm font-bold text-brand-blue-700 flex-shrink-0">
                {u.full_name?.slice(0, 1)?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-brand-grey-900 text-sm truncate">{u.full_name}</span>
                  {u.is_admin && <ShieldCheck size={13} className="text-brand-blue flex-shrink-0" />}
                </div>
                <a href={`tel:${u.phone_primary}`} className="text-xs text-brand-blue font-semibold">
                  {u.phone_primary}
                </a>
                {u.created_at && (
                  <div className="text-[10px] text-brand-grey-400 mt-0.5">{fullDateDisplay(u.created_at)}</div>
                )}
              </div>
              {/* Malipo badge — pembeni mwa jina, si kwenye safu ya badges */}
              {u.is_verified
                ? <span className="text-[10px] font-bold text-white bg-emerald-500 px-1.5 py-0.5 rounded-full flex-shrink-0">✓</span>
                : <span className="text-[10px] font-bold text-white bg-red-400 px-1.5 py-0.5 rounded-full flex-shrink-0">✗</span>}
            </div>
            {/* Safu ya kati: kada · ngazi · mkoa · hali — badges ya taarifa tu */}
            <div className="flex flex-wrap items-center gap-1.5 px-3 pb-2">
              {(u.cadre_code || ELIMU_JUU_SET.has(u.category)) && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-blue-50 text-brand-blue-700 text-[11px] font-semibold">
                  <BookOpen size={10} />{kadaLabel(u)}
                </span>
              )}
              {u.salary_grade && (
                <span className="text-[10px] font-bold bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded">{u.salary_grade}</span>
              )}
              {u.education_level && (
                <span className="text-[10px] font-semibold bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded">
                  {{ diploma: 'Diploma', degree: 'Shahada', masters: 'Masters', phd: 'PhD', certificate: 'Cheti' }[u.education_level as string] ?? u.education_level}
                </span>
              )}
              {u.has_match === 'amepata'
                ? <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">✓ Amepata</span>
                : !u.is_admin && <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">✗ Hajapata</span>}
              {u.current_station?.region_name && (
                <span className="text-[11px] text-brand-grey-500">{u.current_station.region_name}</span>
              )}
              {u.status === 'disabled'
                ? <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-brand-red-50 text-brand-red px-2 py-0.5 rounded"><UserX size={9} /> {t('admin.status_disabled')}</span>
                : <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-green-50 text-green-600 px-2 py-0.5 rounded"><UserCheck size={9} /> {t('admin.status_active')}</span>}
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${u.is_admin ? 'bg-amber-100 text-amber-700' : 'bg-brand-grey-100 text-brand-grey-500'}`}>
                {u.is_admin ? t('admin.admin_role') : t('admin.user_role')}
              </span>
            </div>
            {/* Vitendo */}
            <div className="px-3 pb-4 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setViewing(u)}
                  className="flex flex-col items-center justify-center gap-1 py-3 rounded-2xl bg-brand-grey-100 text-brand-grey-700 font-semibold text-xs">
                  <Eye size={16} /> Angalia
                </button>
                <button onClick={() => setEditing(u)}
                  className="flex flex-col items-center justify-center gap-1 py-3 rounded-2xl bg-brand-blue-50 text-brand-blue font-semibold text-xs">
                  <Pencil size={16} /> Hariri
                </button>
                {!u.is_admin && (
                  <button onClick={() => toggleSuspend(u)}
                    className="flex flex-col items-center justify-center gap-1 py-3 rounded-2xl bg-orange-50 text-orange-600 font-semibold text-xs">
                    {u.status === 'disabled' ? <><CheckCircle2 size={16} /> Fungua</> : <><Ban size={16} /> Funga</>}
                  </button>
                )}
                {!u.is_admin && !u.is_verified && (
                  <button onClick={() => toggleContact(u)}
                    className={`flex flex-col items-center justify-center gap-1 py-3 rounded-2xl font-semibold text-xs ${u.contact_enabled ? 'bg-green-50 text-green-700' : 'bg-brand-grey-100 text-brand-grey-600'}`}>
                    <Phone size={16} /> {u.contact_enabled ? 'Ameruhusu' : 'Ruhusu'}
                  </button>
                )}
                {!u.is_admin && u.has_match !== 'amepata' && (
                  <button onClick={() => markAmepata(u)}
                    className="flex flex-col items-center justify-center gap-1 py-3 rounded-2xl bg-emerald-50 text-emerald-700 font-semibold text-xs">
                    <UserCheck size={16} /> Amepata
                  </button>
                )}
                {!u.is_admin && (
                  <button onClick={() => del(u)}
                    className="flex flex-col items-center justify-center gap-1 py-3 rounded-2xl bg-red-50 text-red-600 font-semibold text-xs">
                    <Trash2 size={16} /> Futa
                  </button>
                )}
                {u.is_admin && u._id !== myUserId && (
                  <button onClick={() => toggleAdmin(u)}
                    className="col-span-2 flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-red-50 text-red-600 font-semibold text-xs">
                    <Shield size={16} /> Ondoa Admin
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ═══ DESKTOP: Table (hidden on mobile) ═══ */}
      <div className="hidden md:block bg-white rounded-2xl border border-brand-grey-100 overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead className="bg-brand-grey-50 text-xs text-brand-grey-500">
            <tr>
              <th className="px-3 py-2 text-center w-8">#</th>
              <th className="px-3 py-2 text-left w-10">
                <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll}
                  className="w-4 h-4 accent-brand-blue" aria-label={t('admin.select_all')} />
              </th>
              <th className="px-3 py-2 text-left">{t('admin.col_name')}</th>
              <th className="px-3 py-2 text-left">{t('admin.col_phone')}</th>
              <th className="px-3 py-2 text-left">{t('admin.col_cadre')}</th>
              <th className="px-3 py-2 text-left">{t('admin.col_region_short')}</th>
              <th className="px-3 py-2 text-left">{t('admin.status')}</th>
              <th className="px-3 py-2 text-left">Malipo</th>
              <th className="px-3 py-2 text-left">{t('admin.col_admin')}</th>
              <th className="px-3 py-2 text-right">{t('admin.col_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-grey-100">
            {pageItems.map((u: any, i: number) => (
              <tr key={u._id} className={`hover:bg-brand-grey-50 ${u.status === 'disabled' ? 'opacity-50' : ''}`}>
                <td className="px-3 py-2 text-center text-xs font-bold text-brand-grey-400">{(page - 1) * pageSize + i + 1}</td>
                <td className="px-3 py-2">
                  <input type="checkbox" checked={selected.has(u._id)}
                    onChange={() => toggleOne(u._id)} disabled={u.is_admin}
                    className="w-4 h-4 accent-brand-blue" aria-label={t('admin.col_name')} />
                </td>
                <td className="px-3 py-2 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    {u.full_name}
                    {u.is_admin && <ShieldCheck size={13} className="text-brand-blue flex-shrink-0" />}
                  </span>
                </td>
                <td className="px-3 py-2 text-brand-blue">
                  <div>{u.phone_primary}</div>
                  {u.created_at && <div className="text-[10px] text-brand-grey-400">{fullDateDisplay(u.created_at)}</div>}
                </td>
                <td className="px-3 py-2 text-xs"><span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-blue-50 text-brand-blue-700 font-semibold"><BookOpen size={10} />{kadaLabel(u)}</span></td>
                <td className="px-3 py-2 text-xs">{u.current_station?.region_name}</td>
                <td className="px-3 py-2">
                  {u.status === 'disabled'
                    ? <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-brand-red-50 text-brand-red font-semibold"><UserX size={11} /> {t('admin.status_disabled')}</span>
                    : <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-green-50 text-green-600 font-semibold"><UserCheck size={11} /> {t('admin.status_active')}</span>}
                </td>
                <td className="px-3 py-2">
                  {u.is_verified
                    ? <span className="text-[10px] font-bold text-white bg-emerald-500 px-1.5 py-0.5 rounded-full">✓ PAID</span>
                    : <span className="text-[10px] font-bold text-white bg-red-400 px-1.5 py-0.5 rounded-full">✗ HAJALIPIA</span>}
                </td>
                <td className="px-3 py-2">
                  <button onClick={() => toggleAdmin(u)}
                    className={`text-xs px-2 py-0.5 rounded ${u.is_admin ? 'bg-brand-gold-100 text-brand-gold-600' : 'bg-brand-grey-100 text-brand-grey-500'}`}>
                    {u.is_admin ? t('admin.admin_role') : t('admin.user_role')}
                  </button>
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <button onClick={() => setViewing(u)} className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-brand-grey-100 text-brand-grey-600 font-medium hover:bg-brand-grey-200 transition">
                    <Eye size={11} /> {t('action.view')}
                  </button>
                  <button onClick={() => setEditing(u)} className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-brand-blue-50 text-brand-blue-600 font-medium hover:bg-brand-blue-100 transition">
                    <Pencil size={11} /> {t('action.edit')}
                  </button>
                  {u.is_admin && u._id !== myUserId && (
                    <button onClick={() => toggleAdmin(u)} className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-brand-red-50 text-brand-red font-medium hover:bg-brand-red-100 transition">
                      <Shield size={11} /> Ondoa Admin
                    </button>
                  )}
                  {!u.is_admin && (
                    <button onClick={() => toggleSuspend(u)} className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 font-medium hover:bg-orange-100 transition">
                      {u.status === 'disabled' ? <><CheckCircle2 size={11} /> {t('admin.unsuspend_btn')}</> : <><Ban size={11} /> {t('admin.suspend_btn')}</>}
                    </button>
                  )}
                  {!u.is_admin && !u.is_verified && (
                    <button onClick={() => toggleContact(u)} className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium transition ${u.contact_enabled ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-brand-grey-100 text-brand-grey-600 hover:bg-brand-grey-200'}`}>
                      <Phone size={11} /> {u.contact_enabled ? 'Ame-Ruhusu' : 'Ruhusu Piga'}
                    </button>
                  )}
                  {!u.is_admin && (
                    <button onClick={() => del(u)} className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-brand-red-50 text-brand-red font-medium hover:bg-brand-red-100 transition">
                      <Trash2 size={11} /> {t('action.delete')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          <span className="text-xs text-brand-grey-500">Kwa ukurasa:</span>
          {[20, 50, 100].map((s) => (
            <button key={s} type="button"
              onClick={() => { setPageSize(s); setPage(1); }}
              className={`text-xs px-2.5 py-1 rounded-full font-semibold border transition ${pageSize === s ? 'bg-brand-blue text-white border-brand-blue' : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue'}`}>
              {s}
            </button>
          ))}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center gap-3">
            <button type="button" disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="min-w-[44px] min-h-[44px] px-3 rounded-xl border border-brand-grey-200 text-sm font-semibold text-brand-grey-700 disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition active:scale-95">
              ← Rudi
            </button>
            <span className="text-sm font-bold text-brand-grey-500 px-2">
              {page} / {totalPages}
            </span>
            <button type="button" disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="min-w-[44px] min-h-[44px] px-3 rounded-xl border border-brand-grey-200 text-sm font-semibold text-brand-grey-700 disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition active:scale-95">
              Endelea →
            </button>
          </div>
        )}
      </div>

      {/* ═══ TRASH — akaunti zilizofutwa (zinaweza kurudishwa au kufutwa KABISA) ═══ */}
      {showTrash && (
        <div className="bg-white rounded-2xl border border-brand-red/30 overflow-hidden">
          <div className="flex items-center justify-between flex-wrap gap-2 px-4 py-3 bg-brand-red-50/60 border-b border-brand-red/20">
            <h2 className="font-bold text-brand-grey-900 flex items-center gap-2">
              <Trash2 size={18} className="text-brand-red" /> {t('admin.trash_title')} <span className="text-xs font-semibold text-brand-grey-500">({trashTotal})</span>
            </h2>
            <div className="flex items-center gap-2">
              <button onClick={restoreAllTrash} disabled={trash.length === 0}
                className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-green-500 text-white font-semibold hover:bg-green-600 transition disabled:opacity-40">
                <RotateCcw size={11} /> {t('admin.trash_restore_all')}
              </button>
              <button onClick={purgeAllTrash} disabled={trash.length === 0}
                className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-brand-red text-white font-semibold hover:bg-brand-red-600 transition disabled:opacity-40">
                <Trash2 size={11} /> {t('admin.trash_purge_all')}
              </button>
              <button onClick={migrateDefaultNames}
                className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-emerald-500 text-white font-semibold hover:bg-emerald-600 transition">
                ✓ Fix Default Names → PAID
              </button>
              <button onClick={cleanupDepartments}
                className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-orange-500 text-white font-semibold hover:bg-orange-600 transition">
                Futa Departments Old
              </button>
              <button onClick={() => setShowTrash(false)} className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-brand-grey-100 text-brand-grey-600 border border-brand-grey-200 font-semibold hover:bg-brand-grey-200 transition">
                <XCircle size={11} /> {t('admin.cancel')}
              </button>
            </div>
          </div>
          {trash.length === 0 ? (
            <div className="p-8 text-center">
              <Trash2 size={32} className="mx-auto text-brand-grey-300 mb-2" />
              <p className="text-sm text-brand-grey-500 font-medium">{t('admin.trash_empty')}</p>
            </div>
          ) : (
            <>
              {/* Mobile trash cards */}
              <div className="md:hidden divide-y divide-brand-grey-100">
                {trash.map((u: any, i: number) => (
                  <div key={u._id} className="flex items-center gap-2.5 px-3 py-2.5">
                    <div className="w-8 h-8 rounded-full bg-brand-grey-100 flex items-center justify-center text-sm font-bold text-brand-grey-500 flex-shrink-0">
                      {u.full_name?.slice(0, 1)?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-brand-grey-900 text-sm truncate">{u.full_name}</div>
                      <div className="text-xs text-brand-blue">{u.phone_primary || '—'}</div>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-brand-grey-100 text-brand-grey-600 text-[10px] font-semibold">
                          <BookOpen size={9} />{kadaLabel(u)}
                        </span>
                        <span className="text-[10px] text-brand-grey-500">{u.current_station?.region_name || '—'}</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 flex-shrink-0">
                      <button onClick={() => restore(u)}
                        className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-green-50 text-green-700 font-semibold border border-green-200 hover:bg-green-100 transition">
                        <RotateCcw size={10} /> {t('admin.trash_restore')}
                      </button>
                      <button onClick={() => purge(u)}
                        className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-brand-red-50 text-brand-red font-semibold border border-brand-red-200 hover:bg-brand-red-100 transition">
                        <Trash2 size={10} /> {t('admin.trash_permanent')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {/* Desktop trash table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm min-w-[640px]">
                  <thead className="bg-brand-grey-50 text-xs text-brand-grey-500">
                    <tr>
                      <th className="px-3 py-2 text-left w-8 text-center">#</th>
                      <th className="px-3 py-2 text-left">{t('admin.col_name')}</th>
                      <th className="px-3 py-2 text-left">{t('admin.col_phone')}</th>
                      <th className="px-3 py-2 text-left">{t('admin.col_cadre')}</th>
                      <th className="px-3 py-2 text-left">{t('admin.col_region_short')}</th>
                      <th className="px-3 py-2 text-right">{t('admin.col_actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-grey-100">
                    {trash.map((u: any, i: number) => (
                      <tr key={u._id} className="hover:bg-brand-grey-50">
                        <td className="px-3 py-2 text-center text-xs font-bold text-brand-grey-400">{i + 1}</td>
                        <td className="px-3 py-2 font-medium">{u.full_name}</td>
                        <td className="px-3 py-2 text-brand-blue text-xs">{u.phone_primary || '—'}</td>
                        <td className="px-3 py-2 text-xs"><span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-grey-100 text-brand-grey-600 font-semibold"><BookOpen size={10} />{kadaLabel(u)}</span></td>
                        <td className="px-3 py-2 text-xs">{u.current_station?.region_name || '—'}</td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <button onClick={() => restore(u)}
                            className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-green-50 text-green-700 font-semibold border border-green-200 hover:bg-green-100 transition">
                            <RotateCcw size={11} /> {t('admin.trash_restore')}
                          </button>
                          <button onClick={() => purge(u)}
                            className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-brand-red-50 text-brand-red font-semibold border border-brand-red-200 hover:bg-brand-red-100 transition ml-1.5">
                            <Trash2 size={11} /> {t('admin.trash_permanent')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {viewing && (
        <ViewUserModal user={viewing} onClose={() => setViewing(null)}
          onEdit={() => { setEditing(viewing); setViewing(null); }} />
      )}
      {editing && (
        <EditUserModal user={editing} onClose={() => setEditing(null)} onSaved={(updated: any) => {
          // PAPO HAPO — mstari wa mtumiaji unasasishwa bila refetch (event-driven).
          setData((prev: any) => prev ? { ...prev, users: prev.users.map((x: any) => x._id === updated._id ? { ...x, ...updated } : x) } : prev);
          setEditing(null); setMessage(t('admin.user_updated')); setTimeout(() => setMessage(null), 3000);
        }} />
      )}
      {creating && (
        <AdminCreateUserWizard onClose={() => setCreating(false)} onCreated={(created: any) => {
          // PAPO HAPO — mtumiaji mpya anaongezwa juu bila refetch (event-driven).
          setData((prev: any) => prev ? { ...prev, users: [{ ...created }, ...prev.users], total: (prev.total || prev.users.length) + 1 } : prev);
          setCreating(false); setMessage(t('admin.user_created')); setTimeout(() => setMessage(null), 3000);
        }} />
      )}
      {showImport && (
        <BulkImportModal onClose={() => setShowImport(false)} onImported={(r) => {
          setShowImport(false);
          setMessage(`✅ Imefanikiwa — ${r.created} watumiaji wameongezwa`);
          load(true);
          setTimeout(() => setMessage(null), 5000);
        }} />
      )}
      {addingAdmin && (
        <AddAdminModal onClose={() => setAddingAdmin(false)} onCreated={(created: any) => {
          // PAPO HAPO — admin mpya anaongezwa juu bila refetch (event-driven).
          setData((prev: any) => prev ? { ...prev, users: [{ ...created }, ...prev.users], total: (prev.total || prev.users.length) + 1 } : prev);
          setAddingAdmin(false); setMessage(t('admin.admin_created')); setTimeout(() => setMessage(null), 3000);
        }} />
      )}
    </div>
  );

  async function restore(u: any) {
    try {
      const r = await adminTrashRestore(u._id);
      setMessage(`${t('admin.trash_restored')} ${u.full_name}`);
      setTrash((prev) => prev.filter((x: any) => x._id !== u._id));
      setTrashTotal((n) => Math.max(0, n - 1));
      // Ongeza total MARA MOJA — usitegemee load(true) tu
      if (r?.inserted !== false) {
        setData((prev: any) => prev ? { ...prev, total: (prev.total || 0) + 1 } : prev);
      }
      load(true);
    } catch (e: any) {
      setMessage(extractErrorMessage(e, 'Imeshindwa kumrudisha mtumiaji'));
    }
    setTimeout(() => setMessage(null), 4000);
  }

  async function purge(u: any) {
    const ok = await askConfirm({
      title: t('admin.trash_permanent_confirm'),
      message: `${u.full_name} — hii haiwezi kugeuzwa!`,
      danger: true,
    });
    if (!ok) return;
    await adminTrashPurge(u._id);
    setMessage(`${t('admin.trash_purged')} ${u.full_name}`);
    setTrash((prev) => prev.filter((x: any) => x._id !== u._id));
    setTrashTotal((n) => Math.max(0, n - 1));
    setTimeout(() => setMessage(null), 3000);
  }

  async function restoreAllTrash() {
    const ids = trash.map((u: any) => u._id);
    if (!ids.length) return;
    const ok = await askConfirm({
      title: `${t('admin.trash_restore_all_confirm') || 'Rudisha akaunti zote?'} (${ids.length})`,
      danger: false,
    });
    if (!ok) return;
    try {
      const r = await adminTrashRestoreBulk(ids);
      setMessage(`${t('admin.trash_restored')} ${r.restored} ${t('admin.users')}`);
      setTrash([]);
      setTrashTotal(0);
      // Ongeza total MARA MOJA kwa idadi iliyoingizwa kweli kweli
      if (r?.restored > 0) {
        setData((prev: any) => prev ? { ...prev, total: (prev.total || 0) + r.restored } : prev);
      }
      load(true);
    } catch (e: any) {
      setMessage(extractErrorMessage(e, t('admin.failed')));
    }
    setTimeout(() => setMessage(null), 3000);
  }

  async function purgeAllTrash() {
    const ids = trash.map((u: any) => u._id);
    if (!ids.length) return;
    const ok = await askConfirm({
      title: `${t('admin.trash_purge_all_confirm')} (${ids.length})`,
      danger: true,
    });
    if (!ok) return;
    try {
      const r = await adminTrashPurgeBulk(ids);
      setMessage(`${t('admin.trash_purged')} ${r.purged} ${t('admin.users')}`);
      setTrash([]);
      setTrashTotal(0);
    } catch (e: any) {
      setMessage(extractErrorMessage(e, t('admin.failed')));
    }
    setTimeout(() => setMessage(null), 3000);
  }

  async function migrateDefaultNames() {
    const ok = await askConfirm({
      title: 'Sasisha watumiaji wenye default names kuwa PAID?',
      danger: false,
    });
    if (!ok) return;
    try {
      const r = await adminMigrateDefaultNames();
      setMessage(r.message || `Updated ${r.updated} default name users to PAID`);
      load(true);
    } catch (e: any) {
      setMessage(extractErrorMessage(e, t('admin.failed')));
    }
    setTimeout(() => setMessage(null), 5000);
  }

  async function cleanupDepartments() {
    const ok = await askConfirm({
      title: 'Futa departments zote isipokuwa Afya, Elimu, Watumishi wa Umma?',
      danger: true,
    });
    if (!ok) return;
    try {
      const r = await adminCleanupDepartments();
      setMessage(`Imefanikiwa — ${r.removed} departments zimefutwa. Zilizobaki: ${r.remaining.map((d: any) => d.name).join(', ')}`);
    } catch (e: any) {
      setMessage(extractErrorMessage(e, t('admin.failed')));
    }
    setTimeout(() => setMessage(null), 5000);
  }
}

/** Subject picker — inachagua masomo kwa kiwango cha kada (Sekondari tu). */
function SubjectPicker({ cadreCode, value, onChange, cadres }: {
  cadreCode: string; value: string[];
  onChange: (v: string[]) => void; cadres: Cadre[];
}) {
  const t = useT();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const cadre = cadres.find((c) => c.code === cadreCode);
  // Masomo yanaonekana ONLY kwa kada zenye requires_subjects=true (sio Msingi).
  const requiresSubjects = cadre?.requires_subjects;
  const level = cadre?.level;
  // REAL-TIME: admin akibadilisha masomo (Data Management) → picker hii
  // inajirefresh PAPO HAPO bila refresh ya page (event-driven).
  const dv = useDataVersion();

  useEffect(() => {
    if (requiresSubjects && level) getSubjects(level as 'Primary' | 'Secondary').then(setSubjects).catch(() => setSubjects([]));
    else setSubjects([]);
  }, [requiresSubjects, level, dv]);

  if (!requiresSubjects) return null;

  return (
    <div className="col-span-2">
      <label className="label">{t('label.subjects')} ({level})</label>
      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
        {subjects.map((s) => {
          const on = value.includes(s.code);
          return (
            <button key={s.code} type="button"
              onClick={() => onChange(on ? value.filter((c) => c !== s.code) : [...value, s.code])}
              className={`px-2 py-1 rounded-lg text-xs font-medium border transition ${on ? 'bg-brand-gold text-white border-brand-gold' : 'border-brand-grey-300 text-brand-grey-700'}`}>
              {s.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** View User — modal ya kuona TAARIFA ZOTE za mtumiaji (kisomi) +
 *  WALE ANAOWAONA kwenye dashboard yake (matches) + ONA DASHBOARD. */
function ViewUserModal({ user, onClose, onEdit }: any) {
  const t = useT();
  const st = user.current_station || {};
  const dests = user.desired_destinations || [];
  const [matches, setMatches] = useState<any[] | null>(null);

  useEffect(() => {
    if (user.is_admin) return;
    let alive = true;
    adminUserMatches(user._id).then((d) => { if (alive) setMatches(d.matches || []); }).catch(() => {});
    return () => { alive = false; };
  }, [user._id, user.is_admin]);
  // Load mikoa yote mara moja modal inapofunguka

  const row = (label: string, val: React.ReactNode) => (
    <div className="flex items-start justify-between gap-3 py-1.5 border-b border-brand-grey-100 last:border-0">
      <span className="text-xs font-semibold text-brand-grey-500 uppercase tracking-wide">{label}</span>
      <span className="text-sm text-brand-grey-900 text-right">{val || '—'}</span>
    </div>
  );
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-xl w-full p-5 space-y-3 my-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold flex items-center gap-2"><Eye size={20} /> {t('admin.view_title')}</h2>
          <button onClick={onClose} className="text-brand-grey-400 hover:text-brand-grey-700 text-lg px-1">✕</button>
        </div>
        <div className="bg-brand-grey-50 rounded-xl p-3 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-brand-blue text-white flex items-center justify-center font-bold text-lg">
            {user.full_name?.slice(0, 1).toUpperCase()}
          </div>
          <div className="font-bold text-brand-grey-900 mt-1.5 flex items-center justify-center gap-1.5">
            {user.full_name}
            {user.is_admin && <ShieldCheck size={16} className="text-brand-blue" />}
          </div>
          {!user.is_admin && (
            <>
              <div className="text-xs text-brand-grey-500">{ELIMU_JUU_SET.has(user.category) ? deptFull(user.category) : (user.cadre_display || user.cadre_code || '—')}</div>
              {user.category === 'health' && user.employment_sector && (
                <div className="text-[10px] text-brand-blue font-medium">
                  {user.employment_sector === 'wizara_afya' ? 'Wizara ya Afya' : 'TAMISEMI'}
                </div>
              )}
            </>
          )}
        </div>
        <div className="rounded-xl border border-brand-grey-100 p-3 divide-y divide-brand-grey-100">
          {row(t('admin.col_phone'), <span className="text-brand-blue font-semibold">{user.phone_primary}</span>)}
          {user.phone_alt && row('WhatsApp', (
            <a href={`https://wa.me/${user.phone_alt.replace(/\D/g, '').replace(/^0/, '255')}`}
              target="_blank" rel="noreferrer"
              className="text-green-600 font-semibold hover:underline inline-flex items-center gap-1">
              {user.phone_alt}
            </a>
          ))}
          {user.email && row(t('admin.email'), user.email)}
          {/* ADMIN hana IDARA wala SHULE — jina, email na simu tu. Haya ya
              chini (idara/kada/masomo/mkoa/wilaya/kituo/destinations) ni ya
              watumiaji wengine (walimu/madaktari) pekee. */}
          {!user.is_admin && row(t('admin.department'), deptFull(user.category))}
          {!user.is_admin && row(t('admin.cadre'), kadaLabel(user))}
          {!user.is_admin && (user.subjects || []).length > 0 && row(t('label.subjects'), user.subjects.join(', '))}
          {user.salary_grade && row('Daraja la Mshahara', user.salary_grade)}
          {user.cheo && row('Cheo / Wadhifa', user.cheo)}
          {user.fani && row('Fani / Utaalamu', user.fani)}
          {user.institution_name && row('Taasisi / Chuo', user.institution_name)}
          {user.education_level && row('Kiwango cha Elimu', user.education_level)}
          {!user.is_admin && row(t('admin.region'), st.region_name)}
          {!user.is_admin && row(t('admin.district'), st.district_name)}
          {!user.is_admin && st.facility_name && row(t('admin.facility'), st.facility_name)}
          {!user.is_admin && row(t('admin.destinations'), dests.length
            ? dests.map((d: any) => {
                const isElimuJuu = ELIMU_JUU_SET.has(user.category);
                const sub = isElimuJuu ? (d.facility_name || 'chuo chochote') : (d.district_name || '');
                return [d.region_name, sub].filter(Boolean).join(' · ');
              }).join(' ; ')
            : '—')}
          {row(t('admin.status'),
            <span className={`inline-flex items-center gap-1 ${user.status === 'disabled'
              ? 'text-brand-red font-semibold' : 'text-green-600 font-semibold'}`}>
              {user.status === 'disabled' ? <><UserX size={13} /> {t('admin.status_disabled')}</> : <><UserCheck size={13} /> {t('admin.status_active')}</>}
            </span>)}
          {row(t('admin.verified'), user.is_verified ? <span className="text-green-600 font-semibold"><CheckCircle2 size={13} className="inline" /> {t('admin.verified')}</span> : <span className="text-brand-grey-500"><XCircle size={13} className="inline" /> {t('admin.not_verified')}</span>)}
          {row(t('admin.role'), user.is_admin ? <span className="text-brand-blue font-semibold"><ShieldCheck size={13} className="inline" /> {t('admin.admin_role')}</span> : t('admin.user_role'))}
          {!user.is_admin && row('Contact', user.contact_enabled ? <span className="text-green-600 font-semibold"><CheckCircle2 size={13} className="inline" /> Ruhusiwa kupiga</span> : <span className="text-brand-grey-500"><Ban size={13} className="inline" /> Hajaruhusiwa</span>)}
          {!user.is_admin && row('Hali ya Mechi',
            user.has_match === 'amepata'
              ? <span className="text-green-600 font-semibold"><CheckCircle2 size={13} className="inline mr-1" />Amepata Mwenzi</span>
              : user.has_match === 'hajapata'
              ? <span className="text-amber-600 font-semibold"><XCircle size={13} className="inline mr-1" />Hajapata</span>
              : user.has_match === 'hajajibu'
              ? <span className="text-brand-grey-400 font-semibold"><XCircle size={13} className="inline mr-1" />Hajajibu</span>
              : <span className="text-amber-600 font-semibold"><XCircle size={13} className="inline mr-1" />Hajapata</span>
          )}
          {row(t('admin.created_at'), conversationTime(user.created_at))}
        </div>

        {/* WALE ANAOWAONA KWENYE DASHBOARD YAKE (matches) — ndiyo maana ya View */}
        {!user.is_admin && (
          <div className="rounded-xl border border-brand-grey-100 p-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-brand-grey-900 flex items-center gap-1.5"><Users size={14} /> {t('admin.view_matches_title')}</h3>
              {matches && <span className="text-[11px] font-bold text-brand-blue">{matches.length}</span>}
            </div>
            {matches === null ? (
              <div className="text-xs text-brand-grey-400 py-2">Inapakia...</div>
            ) : matches.length === 0 ? (
              <div className="text-xs text-brand-grey-400 py-2">{t('msg.no_data')}</div>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {matches.map((m: any) => (
                  <div key={m.user_id} className="flex items-center justify-between gap-2 py-1.5 border-b border-brand-grey-100 last:border-0">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-brand-grey-900 truncate">
                        {m.full_name} {m.online && <span className="text-[10px] font-bold text-green-500">● LIVE</span>}
                      </div>
                      <div className="text-[11px] text-brand-grey-500 truncate">
                        {m.cadre_display || m.cadre_code} · {[m.district_name, m.region_name].filter(Boolean).join(', ') || '—'}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-xs font-bold text-brand-blue">{m.score}%</div>
                      <a href={`tel:${m.phone_primary}`} className="text-[11px] text-brand-grey-600 hover:underline">
                        {m.phone_primary}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}



        <div className="flex gap-2 pt-3 border-t flex-wrap">
          <button onClick={onClose} className="btn-outline px-5">{t('admin.cancel')}</button>
          <button onClick={onEdit} className="btn-primary px-5 flex items-center gap-1.5"><Pencil size={14} /> {t('action.edit')}</button>
        </div>
      </div>
    </div>
  );
}

/* ── Salary grade helpers (kama registration flow) ───── */
const ELIMU_JUU_CATS = ['tcu', 'nactvet', 'veta'];
const _MK = (g: string) => ({ value: g, label: g });
const TGTS_GRADES = ['A','B','C','D','E','F','G','H'].map((g) => _MK(`TGTS ${g}`));
const TGHS_GRADES = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'].map((g) => _MK(`TGHS ${g}`));
const TGS_GRADES  = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'].map((g) => _MK(`TGS ${g}`));
function getGradesList(cat: string, code?: string) {
  if (cat === 'health') return TGHS_GRADES;
  if (cat === 'education') return code === 'LAB_TECH_SCHOOL' ? TGS_GRADES : TGTS_GRADES;
  return TGS_GRADES;
}
function getSalaryLabel(cat: string, code?: string) {
  if (cat === 'health') return 'Ngazi ya Mshahara (TGHS)';
  if (cat === 'education') return code === 'LAB_TECH_SCHOOL' ? 'Ngazi ya Mshahara (TGS)' : 'Ngazi ya Mshahara (TGTS)';
  return 'Ngazi ya Mshahara (TGS)';
}

function EditUserModal({ user, onClose, onSaved }: any) {
  const t = useT();
  const [full_name, setName] = useState(user.full_name);
  const [phone_primary, setPhonePrimary] = useState(user.phone_primary || '');
  const [phone_alt, setPhoneAlt] = useState(user.phone_alt || '');
  const [email, setEmail] = useState(user.email || '');
  const [category, setCategory] = useState<string>(user.category || 'health');
  const [cadre_code, setCadreCode] = useState<string>(user.cadre_code || '');
  const [subjects, setSubjects] = useState<string[]>(user.subjects || []);
  const [status, setStatus] = useState(user.status || 'active');
  const [is_verified, setVerified] = useState(!!user.is_verified);
  const [is_admin, setAdmin] = useState(!!user.is_admin);
  const [employment_sector, setEmploymentSector] = useState(user.employment_sector || '');
  const [salary_grade, setSalaryGrade] = useState(user.salary_grade || '');
  const [fani, setFani] = useState(user.fani || '');
  const [institution_name, setInstitutionName] = useState(user.institution_name || '');
  const [education_level, setEducationLevel] = useState(user.education_level || '');
  const [cheo, setCheo] = useState(user.cheo || '');
  const [years_of_service, setYearsOfService] = useState<string>(user.years_of_service ? String(user.years_of_service) : '');
  const [has_match, setHasMatch] = useState<string>(user.has_match === 'amepata' || user.has_match === 'hajapata' ? user.has_match : 'hajapata');
  const [cadres, setCadres] = useState<Cadre[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [educationLevels, setEducationLevels] = useState<EducationLevel[]>([]);
  const [saving, setSaving] = useState(false);
  // Kituo cha sasa + destinations — admin anaweza kubadilisha TAARIFA ZOTE
  // za mtumiaji (real-time: mtumiaji anaona mabadiliko papo hapo kwenye WS).
  const st = user.current_station || {};
  const [regions, setRegions] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [region_id, setRegionId] = useState<number | ''>(st.region_id || '');
  const [district_id, setDistrictId] = useState<number | ''>(st.district_id || '');
  const [facility_id, setFacilityId] = useState<string | ''>(String(st.facility_id || ''));
  const _instList = user.category === 'tcu' ? TCU_DATA : user.category === 'nactvet' ? NACTVET_DATA : user.category === 'veta' ? VETA_DATA : [];
  const [dests, setDests] = useState<any[]>((user.desired_destinations || []).map((d: any) => {
    let fid = d.facility_id || '';
    // Validate existing code — if it doesn't exist in the list, discard it
    if (fid && _instList.length && !_instList.find((x: any) => x.code === fid)) fid = '';
    // Fall back to name lookup (trim for safety)
    if (!fid && d.facility_name && _instList.length)
      fid = _instList.find((x: any) => x.name.toLowerCase().trim() === (d.facility_name || '').toLowerCase().trim())?.code || '';
    return {
      region_id: d.region_id || '', region_name: d.region_name || '',
      district_id: d.district_id || '',
      facility_id: fid, facility_name: d.facility_name || '',
      _districts: d.region_id ? getDistrictsByRegion(Number(d.region_id)) : [],
    };
  }));
  // REAL-TIME: admin akibadilisha data (masomo/kada/mikoa) → form inajirefresh
  // PAPO HAPO bila refresh ya page (event-driven).
  const dv = useDataVersion();
  const isElimuJuuEdit = ELIMU_JUU_CATS.includes(category);
  // Institution state kwa Elimu ya Juu (kituo cha sasa)
  const [instCode, setInstCode] = useState<string>(ELIMU_JUU_CATS.includes(user.category) ? (st.facility_id || '') : '');
  const [instName, setInstName] = useState<string>(ELIMU_JUU_CATS.includes(user.category) ? (st.facility_name || '') : '');

  useEffect(() => { getDepartments().then(setDepartments).catch(() => {}); }, [dv]);
  useEffect(() => { getCadres(category).then(setCadres).catch(() => {}); }, [category, dv]);
  useEffect(() => {
    if (!isElimuJuuEdit) getEducationLevels(category, true).then(setEducationLevels).catch(() => {});
  }, [category, dv]); // eslint-disable-line
  useEffect(() => { getRegions(true).then(setRegions).catch(() => {}); }, [dv]);
  useEffect(() => {
    if (region_id) setDistricts(getDistrictsByRegion(Number(region_id)) as District[]);
    else setDistricts([]);
  }, [region_id]);
  useEffect(() => {
    if (district_id) {
      getFacilities(Number(district_id), (category as any) || 'health').then(setFacilities).catch(() => setFacilities([]));
    } else {
      setFacilities([]);
    }
  }, [district_id, category]);

  function updateDest(i: number, field: 'region_id' | 'district_id', v: number | '') {
    const copy = dests.map((d) => ({ ...d }));
    copy[i][field] = v;
    if (field === 'region_id') {
      copy[i].region_name = regions.find((r) => r.id === Number(v))?.name || '';
      copy[i].district_id = '';
      copy[i].facility_id = '';
      copy[i].facility_name = '';
      if (v) {
        copy[i]._districts = getDistrictsByRegion(Number(v)) as District[]; setDests([...copy]);
      } else {
        copy[i]._districts = [];
      }
    }
    setDests(copy);
  }

  async function save() {
    setSaving(true);
    try {
      const changes: any = {
        full_name, phone_primary: phone_primary || undefined,
        phone_alt: phone_alt || null, category, cadre_code,
        subjects: subjects.length ? subjects : [],
        status, is_verified, is_admin,
        employment_sector: employment_sector || null,
        salary_grade: salary_grade || null,
        fani: fani || null,
        institution_name: institution_name || null,
        education_level: education_level || null,
        cheo: cheo || null,
        years_of_service: years_of_service ? parseInt(years_of_service) : null,
        has_match: has_match,
      };
      if (email) changes.email = email;
      // Kituo + destinations ikiwa zimebadilishwa (zina jina pia kwa matching).
      if (region_id) {
        const region = regions.find((r) => r.id === Number(region_id));
        if (isElimuJuuEdit) {
          changes.current_station = {
            region_id: Number(region_id), region_name: region?.name || st.region_name || '',
            district_id: null, district_name: null,
            facility_id: instCode || null, facility_name: instName || null,
          };
        } else {
          const district = districts.find((d) => d.id === Number(district_id));
          const facility = facilities.find((f: any) => String(f.id || f.code) === facility_id);
          changes.current_station = {
            region_id: Number(region_id), region_name: region?.name || st.region_name || '',
            district_id: district ? Number(district.id) : null, district_name: district?.name || null,
            facility_id: facility ? String(facility.id || facility.code) : null, facility_name: facility?.name || null,
          };
        }
      }
      const validDests = dests.filter((d) => d.region_id !== '');
      changes.desired_destinations = validDests.map((d) => {
        const r = regions.find((x) => x.id === Number(d.region_id));
        if (isElimuJuuEdit) {
          return {
            region_id: Number(d.region_id), region_name: r?.name || '',
            district_id: null, district_name: null,
            facility_id: d.facility_id || null, facility_name: d.facility_name || null,
          };
        }
        const dd = (d._districts || []).find((x: any) => x.id === Number(d.district_id)) || districts.find((x) => x.id === Number(d.district_id));
        return {
          region_id: Number(d.region_id), region_name: r?.name || '',
          district_id: dd ? Number(dd.id) : null, district_name: dd?.name || null,
        };
      });
      await adminUpdateUser(user._id, changes);
      onSaved({ ...user, ...changes, phone_alt: changes.phone_alt || user.phone_alt || null });
    } catch (e: any) {
      alert(extractErrorMessage(e, `${t('admin.failed')} save`));
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3 my-auto" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold flex items-center gap-2"><Pencil size={18} /> {t('admin.edit_title')}</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><label className="label">{t('admin.col_name')}</label><input className="input" value={full_name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="col-span-2"><label className="label">{t('admin.phone')}</label><input className="input" value={phone_primary} onChange={(e) => setPhonePrimary(e.target.value)} placeholder="0712345678" /></div>
          {user.is_admin && (
            <div className="col-span-2"><label className="label">{t('admin.email')}</label><input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@mfano.co.tz" /></div>
          )}
          <div><label className="label">{t('admin.phone')} WhatsApp</label><input className="input" value={phone_alt} onChange={(e) => setPhoneAlt(e.target.value)} /></div>
          <div><label className="label">{t('admin.status')}</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="active">{t('admin.status_active')}</option>
              <option value="inactive">{t('admin.status_inactive')}</option>
              <option value="matched">{t('admin.status_matched')}</option>
              <option value="disabled">{t('admin.status_disabled')}</option>
            </select>
          </div>
          {/* ADMIN hana IDARA wala SHULE — fields za kada/masomo/kituo/
              destinations ni za WATUMIAJI WENGINE pekee (walimu/madaktari).
              Ikiwa mtu anakuwa admin (checkbox), tupa taarifa za shule. */}
          {!is_admin && (
            <>
              <div><label className="label">{t('admin.department')}</label>
                <select className="input" value={category} onChange={(e) => { setCategory(e.target.value); setCadreCode(''); setCheo(''); }}>
                  {departments.length === 0 && <option value="health">{t('admin.health')}</option>}
                  {departments.map((d) => (
                    <option key={d.code} value={d.code}>{d.icon ? `${d.icon} ` : ''}{d.name}</option>
                  ))}
                  {/* Elimu ya Juu — ongeza kama hazipo kwenye departments API */}
                  {!departments.some((d) => d.code === 'tcu') && <option value="tcu">TCU</option>}
                  {!departments.some((d) => d.code === 'nactvet') && <option value="nactvet">NACTVET</option>}
                  {!departments.some((d) => d.code === 'veta') && <option value="veta">VETA</option>}
                </select>
              </div>
              <div><label className="label">{t('admin.cadre')}</label>
                <select className="input" value={cadre_code} onChange={(e) => setCadreCode(e.target.value)}>
                  <option value="">--</option>
                  {cadres.map((c) => <option key={c.code} value={c.code}>{c.display_name}</option>)}
                </select>
              </div>
              {category === 'health' && (
                <div><label className="label">Sekta ya Afya</label>
                  <select className="input" value={employment_sector} onChange={(e) => setEmploymentSector(e.target.value)}>
                    <option value="">--</option>
                    <option value="tamisemi">TAMISEMI</option>
                    <option value="wizara_afya">Wizara ya Afya</option>
                  </select>
                </div>
              )}
              <SubjectPicker cadreCode={cadre_code} value={subjects} onChange={setSubjects} cadres={cadres} />

              {/* Kituo cha sasa — admin anaweza kubadilisha (real-time matching) */}
              <div><label className="label">{t('admin.region')}</label>
                <select className="input" value={region_id} onChange={(e) => { setRegionId(Number(e.target.value) || ''); setDistrictId(''); setFacilityId(''); setInstCode(''); setInstName(''); }}>
                  <option value="">--</option>{regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              {!isElimuJuuEdit && (<>
                <div><label className="label">{t('admin.district')}</label>
                  <select className="input" value={district_id} onChange={(e) => { setDistrictId(Number(e.target.value) || ''); setFacilityId(''); }}>
                    <option value="">--</option>{districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="col-span-2"><label className="label">{t('admin.facility')}</label>
                  <select className="input" value={facility_id} onChange={(e) => setFacilityId(e.target.value || '')} disabled={!district_id}>
                    <option value="">--</option>
                    {facilities.map((f: any) => <option key={f.id || f.code} value={String(f.id || f.code)}>{f.name}</option>)}
                  </select>
                </div>
              </>)}
              {isElimuJuuEdit && region_id && (
                <div className="col-span-2">
                  <label className="label">Chuo cha Sasa</label>
                  <select className="input" value={instCode} onChange={(e) => {
                    const v = e.target.value;
                    const list = category === 'tcu' ? TCU_DATA : category === 'nactvet' ? NACTVET_DATA : VETA_DATA;
                    const inst = list.find(i => i.code === v);
                    setInstCode(v); setInstName(inst?.name || '');
                  }}>
                    <option value="">-- Chagua Chuo --</option>
                    {(category === 'tcu' ? TCU_DATA : category === 'nactvet' ? NACTVET_DATA : VETA_DATA)
                      .filter(i => i.mkoa.toLowerCase() === (regions.find(r => r.id === Number(region_id))?.name || '').toLowerCase())
                      .map(i => <option key={i.code} value={i.code}>{i.name}</option>)}
                  </select>
                </div>
              )}

              {/* Destinations (nyingi) */}
              <div className="col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="label mb-0">{t('admin.destinations')}</label>
                  <button type="button"
                    onClick={() => setDests([...dests, { region_id: '', district_id: '', facility_id: '', facility_name: '', _districts: [] }])}
                    className="text-xs font-bold text-brand-blue hover:text-brand-blue-700 px-2 py-0.5 rounded border border-brand-blue/30 hover:bg-brand-blue-50 transition">
                    + Ongeza Mkoa
                  </button>
                </div>
                <div className="space-y-2">
                  {dests.map((d, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <select className="input flex-1" value={d.region_id} onChange={(e) => updateDest(i, 'region_id', Number(e.target.value) || '')}>
                        <option value="">{t('admin.wants_region')}</option>
                        {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                      {!isElimuJuuEdit ? (
                        <select className="input flex-1" value={d.district_id} onChange={(e) => updateDest(i, 'district_id', Number(e.target.value) || '')} disabled={!d.region_id}>
                          <option value="">{t('step4.any_district')}</option>
                          {d.region_id && (d._districts || districts.filter((x: any) => x.region_id === Number(d.region_id))).map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}
                        </select>
                      ) : (
                        <select className="input flex-1" value={d.facility_id || ''} onChange={(e) => {
                          const v = e.target.value;
                          const list = category === 'tcu' ? TCU_DATA : category === 'nactvet' ? NACTVET_DATA : VETA_DATA;
                          const inst = list.find(x => x.code === v);
                          const copy = dests.map((x: any) => ({...x}));
                          copy[i].facility_id = v; copy[i].facility_name = inst?.name || '';
                          setDests(copy);
                        }} disabled={!d.region_id && !d.region_name}>
                          <option value="">— Chagua chuo —</option>
                          {(d.region_name || d.region_id) && (category === 'tcu' ? TCU_DATA : category === 'nactvet' ? NACTVET_DATA : VETA_DATA)
                            .filter(x => x.mkoa.toLowerCase() === (d.region_name || regions.find(r => r.id === Number(d.region_id))?.name || '').toLowerCase())
                            .map(x => <option key={x.code} value={x.code}>{x.name}</option>)}
                        </select>
                      )}
                      <button type="button" onClick={() => setDests(dests.filter((_, j) => j !== i))}
                        className="text-red-400 hover:text-red-600 font-bold px-1.5 text-lg leading-none transition">×</button>
                    </div>
                  ))}
                  {dests.length === 0 && (
                    <p className="text-xs text-brand-grey-400 italic">Hakuna mahali — bonyeza &ldquo;+ Ongeza Mkoa&rdquo; kuongeza</p>
                  )}
                </div>
              </div>

              {/* Hali ya Mechi */}
              <div className="col-span-2">
                <label className="label">Hali ya Mechi (has_match)</label>
                <select className="input" value={has_match} onChange={(e) => setHasMatch(e.target.value)}>
                  <option value="amepata">✅ Amepata Mwenzi</option>
                  <option value="hajapata">⏳ Hajapata</option>
                </select>
              </div>

              {/* Taarifa za Kitaaluma */}
              <div className="col-span-2 pt-1 border-t border-brand-grey-100">
                <p className="text-xs font-bold text-brand-grey-500 uppercase tracking-wide mb-1">Taarifa za Kitaaluma</p>
              </div>
              {/* Ngazi ya Mshahara */}
              <div>
                <label className="label">{isElimuJuuEdit ? 'Ngazi ya Mshahara' : getSalaryLabel(category, cadre_code)}</label>
                {isElimuJuuEdit ? (
                  <select className="input" value={salary_grade} onChange={(e) => setSalaryGrade(e.target.value)}>
                    <option value="">-- Chagua --</option>
                    {(category === 'tcu'
                      ? [1,2,3,4,5,6].map((n) => `PUTS ${n}`)
                      : category === 'nactvet'
                        ? ['PHTS 1','PHTS 2','PHTS 3','PTSS 1','PTSS 2','TGTS A','TGTS B','TGTS C']
                        : [2,3,4,5,6,7,8].map((n) => `VTS ${n}`)
                    ).map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                ) : (
                  <select className="input" value={salary_grade} onChange={(e) => setSalaryGrade(e.target.value)}>
                    <option value="">-- Chagua Ngazi --</option>
                    {getGradesList(category, cadre_code).map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                  </select>
                )}
              </div>
              {/* Kiwango cha Elimu — tu kwa zisizo elimu juu */}
              {!isElimuJuuEdit && (
                <div>
                  <label className="label">Kiwango cha Elimu</label>
                  <select className="input" value={education_level} onChange={(e) => setEducationLevel(e.target.value)}>
                    <option value="">-- Chagua --</option>
                    {educationLevels.map((e) => <option key={e.code} value={e.code}>{e.label}</option>)}
                  </select>
                </div>
              )}
              {/* Taasisi + Fani + Cheo — tu kwa elimu juu */}
              {isElimuJuuEdit && (
                <>
                  <div><label className="label">Taasisi / Chuo</label><input className="input" value={institution_name} onChange={(e) => setInstitutionName(e.target.value)} placeholder="Jina la taasisi" /></div>
                  <div><label className="label">Fani / Utaalamu</label><input className="input" value={fani} onChange={(e) => setFani(e.target.value)} placeholder="Mfano: Uhandisi" /></div>
                  <div><label className="label">Cheo / Ngazi ya Kazi</label>
                    <select className="input" value={cheo} onChange={(e) => setCheo(e.target.value)}>
                      <option value="">-- Chagua --</option>
                      {(category === 'tcu'
                        ? ['Tutorial Assistant','Assistant Lecturer','Lecturer','Senior Lecturer','Associate Professor','Professor']
                        : category === 'nactvet'
                          ? ['Assistant Lecturer','Lecturer','Senior Lecturer','Principal Lecturer','Assistant Director','Director']
                          : ['Instructor Grade III','Instructor Grade II','Instructor Grade I','Senior Instructor','Principal Instructor']
                      ).map((v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                  </div>
                </>
              )}
              {/* Miaka ya kazi — health/kilimo/umma */}
              {(category === 'health' || category === 'kilimo' || category === 'watumishi_wa_umma') && (
                <div>
                  <label className="label">Miaka ya Kazi</label>
                  <select className="input" value={years_of_service} onChange={(e) => setYearsOfService(e.target.value)}>
                    <option value="">-- Chagua --</option>
                    {Array.from({ length: 40 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={String(n)}>{n} mwaka{n === 1 ? '' : ''}</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}
        </div>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={is_verified} onChange={(e) => setVerified(e.target.checked)} /> {t('admin.verified')}</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={is_admin} onChange={(e) => setAdmin(e.target.checked)} /> {t('admin.admin_ck')}</label>
        </div>
        <div className="flex gap-2 pt-3 border-t">
          <button onClick={onClose} className="btn-outline px-5">{t('admin.cancel')}</button>
          <button onClick={save} disabled={saving} className="btn-primary px-5">{saving ? '...' : t('admin.save')}</button>
        </div>
      </div>
    </div>
  );
}

/** Ongeza ADMIN mpya — ana EMAIL + jina + role (hawapo kwenye idara yoyote).
 *  Anaingia kwa email (sio namba) kama admin wengine. */
function AddAdminModal({ onClose, onCreated }: any) {
  const t = useT();
  const [full_name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('changeme123');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null); setSaving(true);
    try {
      await adminCreateUser({
        full_name, email, phone_primary: phone || undefined, password,
        is_admin: true, status: 'active', is_verified: true,
      });
      // Fetch user halisi (na _id sahihi) ili kuingia kwenye orodha bila refetch.
      let real: any = null;
      try {
        const list = await adminUsers({ q: email || phone, limit: 5 }, true);
        real = list.users.find((u: any) => u.email === email || u.phone_primary === phone);
      } catch {}
      onCreated({
        ...(real || {}),
        _id: real?._id || 'new-admin-' + Date.now(),
        full_name, email, phone_primary: phone || undefined, is_admin: true, status: 'active', is_verified: true,
      });
    } catch (e: any) {
      setError(extractErrorMessage(e, t('admin.failed')));
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 my-auto" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold flex items-center gap-2"><ShieldCheck size={18} /> {t('admin.add_admin')}</h2>
        <p className="text-xs text-brand-grey-500 leading-relaxed">
          {t('admin.add_admin_hint')}
        </p>
        {error && <div className="bg-brand-red-50 text-brand-red text-sm rounded-lg p-2">{error}</div>}
        <div className="grid grid-cols-1 gap-3">
          <div><label className="label">{t('admin.full_name')} *</label><input className="input" value={full_name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className="label">{t('admin.email')} *</label><input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@mfano.co.tz" /></div>
          <div><label className="label">{t('admin.phone')} <span className="text-brand-grey-400">({t('msg.optional')})</span></label><input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712345678" /></div>
          <div><label className="label">{t('admin.password')} *</label><input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        </div>
        <div className="flex gap-2 pt-3 border-t">
          <button onClick={onClose} className="btn-outline px-5">{t('admin.cancel')}</button>
          <button onClick={submit} disabled={saving || !full_name || !email || password.length < 6} className="btn-primary px-5">
            {saving ? t('admin.creating') : t('admin.create')}
          </button>
        </div>
      </div>
    </div>
  );
}
