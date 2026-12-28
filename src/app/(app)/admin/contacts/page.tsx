'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { getAdminContacts, bustGetCache, previewContactsSms, sendContactsSms, extractErrorMessage } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { parseServerDate } from '@/lib/dates';
import {
  Phone, MessageSquare, Globe, Clock, Filter,
  Users, TrendingUp, ChevronRight, ChevronDown, ChevronUp,
  Calendar, Link2, Send,
} from 'lucide-react';
import Spinner from '@/components/Spinner';

const CONTACT_CONFIG: Record<string, { icon: any; color: string; label: string; bg: string }> = {
  call:    { icon: Phone,         color: 'text-green-700',   bg: 'bg-green-50 border-green-200',   label: 'Simu' },
  sms:     { icon: MessageSquare, color: 'text-blue-700',    bg: 'bg-blue-50 border-blue-200',     label: 'SMS' },
  whatsapp:{ icon: Globe,         color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', label: 'WhatsApp' },
};

/* ── SMS panel: same MAIN_AUDS + SUB_OPTS as matangazo ── */
type SubOptC =
  | { type: 'sector'; value: string; label: string }
  | { type: 'cadres'; values: string[]; label: string };

const MAIN_AUDS_C = [
  { v: '', label: 'Wote' },
  { v: 'health', label: 'Afya' },
  { v: 'education', label: 'Elimu (Msingi/Sek)' },
  { v: 'tcu', label: 'TCU' },
  { v: 'nactvet', label: 'NACTVET' },
  { v: 'veta', label: 'VETA' },
  { v: 'kilimo', label: 'Kilimo & Ufugaji' },
  { v: 'watumishi_wa_umma', label: 'Watumishi wa Umma' },
];
const SUB_OPTS_C: Record<string, SubOptC[]> = {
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
const QUICK_LINKS_C = [
  { label: 'Malizia Wasifu', url: '/profile' },
  { label: 'Dashboard', url: '/dashboard' },
];

const ELIMU: Record<string, string> = {
  certificate: 'Cheti', diploma: 'Diploma', degree: 'Shahada',
  masters: 'Uzamili', phd: 'PhD', primary: 'Msingi', secondary: 'Sekondari',
};

function UserPanel({ label, accent, u, prefix }: { label: string; accent: 'grey' | 'blue'; u: any; prefix: string }) {
  const bg = accent === 'blue' ? 'bg-brand-blue-50' : 'bg-brand-grey-50';
  const hd = accent === 'blue' ? 'text-brand-blue font-semibold' : 'text-brand-grey-500 font-semibold';
  const dests: string[] = u[`${prefix}destinations`] || [];
  return (
    <div className={`${bg} px-3 py-2.5 space-y-1`}>
      <div className={`text-[9px] uppercase tracking-wider ${hd} mb-1`}>{label}</div>
      <div className="font-bold text-brand-grey-900 text-[13px] leading-snug">{u[`${prefix}full_name`] || '—'}</div>
      <div className="text-[11px] text-brand-grey-600">{u[`${prefix}cadre`] || '—'}</div>
      {/* Kituo cha sasa */}
      <div className="text-[11px] text-brand-grey-700 flex items-center gap-1 flex-wrap">
        <span className="font-semibold">Yuko:</span>
        <span>{u[`${prefix}region`] || '—'}{u[`${prefix}district`] ? ` · ${u[`${prefix}district`]}` : ''}{u[`${prefix}facility`] ? ` · ${u[`${prefix}facility`]}` : ''}</span>
      </div>
      {/* Anataka kwenda */}
      {dests.length > 0 && (
        <div className="text-[11px] text-brand-grey-700 flex items-center gap-1 flex-wrap">
          <span className="font-semibold">Kwenda:</span>
          <span>{dests.join(' / ')}</span>
        </div>
      )}
      {/* Ngazi + Elimu */}
      <div className="flex flex-wrap gap-1.5 mt-1">
        {u[`${prefix}salary_grade`] && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
            {u[`${prefix}salary_grade`]}
          </span>
        )}
        {u[`${prefix}education_level`] && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
            {ELIMU[u[`${prefix}education_level`]] || u[`${prefix}education_level`]}
          </span>
        )}
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-semibold ${
          u[`${prefix}has_match`] === 'amepata'
            ? 'bg-green-50 text-green-700 border-green-200'
            : 'bg-amber-50 text-amber-700 border-amber-200'
        }`}>
          {u[`${prefix}has_match`] === 'amepata' ? '✓ Amepata' : '✗ Hajapata'}
        </span>
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-semibold ${
          u[`${prefix}is_verified`]
            ? 'bg-green-50 text-green-700 border-green-200'
            : 'bg-red-50 text-red-600 border-red-200'
        }`}>
          {u[`${prefix}is_verified`] ? '✓ Amelipa' : '✗ Hajalipia'}
        </span>
      </div>
    </div>
  );
}

export default function AdminContactsPage() {
  const t = useT();
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sseConnected, setSseConnected] = useState(false);
  const lastEvent = useRef(0);
  const PAGE_SIZE = 20;

  const loadContacts = useCallback(async (bust = false) => {
    try {
      const data = await getAdminContacts(300, bust);
      setContacts(data.contacts || []);
    } catch { /* */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadContacts(true); }, [loadContacts]);

  // Real-time SSE — admin live events
  useEffect(() => {
    const raw = localStorage.getItem('kv_auth');
    if (!raw) return;
    let token: string | null = null;
    try { token = JSON.parse(raw)?.state?.token || null; } catch {}
    if (!token) return;
    let stopped = false;
    let retry: any = null;
    let aborter: AbortController | null = null;

    async function connect() {
      try {
        aborter = new AbortController();
        const res = await fetch(`/admin/live-events?token=${token}`, { signal: aborter.signal });
        if (!res.ok || !res.body) throw new Error('sse failed');
        setSseConnected(true);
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
              const now = Date.now();
              if (now - lastEvent.current > 1500) {
                lastEvent.current = now;
                bustGetCache();
                loadContacts(true);
              }
            }
          }
        }
      } catch { /* */ }
      if (!stopped) {
        setSseConnected(false);
        retry = setTimeout(connect, 3000);
      }
    }
    connect();
    return () => { stopped = true; aborter?.abort(); if (retry) clearTimeout(retry); setSseConnected(false); };
  }, [loadContacts]);

  // Filter + search
  const filtered = contacts.filter((c) => {
    if (filterType && c.contact_type !== filterType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (c.from_full_name || '').toLowerCase().includes(q) ||
        (c.to_full_name || '').toLowerCase().includes(q) ||
        (c.from_phone || '').includes(q) ||
        (c.to_phone || '').includes(q)
      );
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Stats
  const stats = {
    total: contacts.length,
    calls: contacts.filter((c) => c.contact_type === 'call').length,
    sms: contacts.filter((c) => c.contact_type === 'sms').length,
    whatsapp: contacts.filter((c) => c.contact_type === 'whatsapp').length,
  };

  // ── SMS Panel state ───────────────────────────────────────────────────────
  const [smsOpen, setSmsOpen] = useState(false);
  // Kipindi
  const [smsDateFrom, setSmsDateFrom] = useState('');
  const [smsDateTo, setSmsDateTo] = useState('');
  const [presetN, setPresetN] = useState('3');
  const [presetUnit, setPresetUnit] = useState<'siku' | 'wiki' | 'miezi' | 'mwaka'>('miezi');
  const [smsMonthFrom, setSmsMonthFrom] = useState('');
  const [smsMonthTo, setSmsMonthTo] = useState('');
  // Walengwa
  const [smsLengo, setSmsLengo] = useState('both');
  const [smsContactType, setSmsContactType] = useState('');
  // Idara + sub-idara
  const [smsAudience, setSmsAudience] = useState('');
  const [smsSubOpt, setSmsSubOpt] = useState<SubOptC | null>(null);
  // Vichujio vya ziada
  const [smsHasMatch, setSmsHasMatch] = useState('');
  const [smsIsVerified, setSmsIsVerified] = useState('');
  const [showSmsFilters, setShowSmsFilters] = useState(false);
  // Ujumbe
  const [smsMessage, setSmsMessage] = useState('');
  const [smsLink, setSmsLink] = useState('');
  // UI state
  const [smsPreview, setSmsPreview] = useState<{ count: number; phone_count: number } | null>(null);
  const [smsPreviewing, setSmsPreviewing] = useState(false);
  const [smsSending, setSmsSending] = useState(false);
  const [smsSendResult, setSmsSendResult] = useState<string | null>(null);
  const [smsSendError, setSmsSendError] = useState<string | null>(null);

  function lastDayOfMonth(ym: string): string {
    const [y, m] = ym.split('-').map(Number);
    return `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`;
  }

  function applyPreset() {
    const n = parseInt(presetN) || 1;
    const d = new Date();
    if (presetUnit === 'miezi') d.setMonth(d.getMonth() - n);
    else if (presetUnit === 'mwaka') d.setFullYear(d.getFullYear() - n);
    else if (presetUnit === 'wiki') d.setDate(d.getDate() - n * 7);
    else d.setDate(d.getDate() - n);
    const from = d.toISOString().split('T')[0];
    setSmsDateFrom(from); setSmsDateTo('');
    setSmsMonthFrom(''); setSmsMonthTo('');
    setSmsPreview(null);
  }

  function clearDates() {
    setSmsDateFrom(''); setSmsDateTo('');
    setSmsMonthFrom(''); setSmsMonthTo('');
    setSmsPreview(null);
  }

  function buildSmsFilters() {
    const f: any = { period: 'all', lengo: smsLengo };
    if (smsDateFrom) f.date_from = smsDateFrom;
    if (smsDateTo) f.date_to = smsDateTo;
    if (smsContactType) f.contact_type = smsContactType;
    if (smsAudience) f.category = smsAudience;
    if (smsSubOpt?.type === 'sector' && (smsSubOpt as any).value) {
      f.employment_sector_filter = (smsSubOpt as any).value;
    } else if (smsSubOpt?.type === 'cadres' && (smsSubOpt as any).values?.length > 0) {
      f.cadre_codes_filter = (smsSubOpt as any).values.join(',');
    }
    if (smsHasMatch) f.has_match_filter = smsHasMatch;
    if (smsIsVerified !== '') f.is_verified_filter = smsIsVerified === 'true';
    return f;
  }

  function pickSmsAudience(v: string) { setSmsAudience(v); setSmsSubOpt(null); setSmsPreview(null); }

  async function handleSmsPreview() {
    setSmsPreviewing(true); setSmsPreview(null); setSmsSendResult(null); setSmsSendError(null);
    try {
      const res = await previewContactsSms(buildSmsFilters());
      setSmsPreview(res);
    } catch (e) {
      setSmsSendError(extractErrorMessage(e, 'Imeshindikana kupata idadi'));
    } finally { setSmsPreviewing(false); }
  }

  async function handleSmsSend() {
    if (!smsMessage.trim() || smsMessage.trim().length < 3) return;
    setSmsSending(true); setSmsSendResult(null); setSmsSendError(null);
    try {
      const res = await sendContactsSms({
        ...buildSmsFilters(),
        message: smsMessage.trim(),
        ...(smsLink.trim() ? { link: smsLink.trim() } : {}),
      });
      if (res.sent === 0 && res.recipients > 0) {
        setSmsSendError(`⚠️ Watumiaji ${res.recipients} wanapatikana lakini SMS 0 zilitumwa — angalia salio la Africa's Talking.`);
      } else {
        setSmsSendResult(`✅ SMS ${res.sent} zimetumwa kwa watumiaji ${res.recipients}`);
      }
      setSmsPreview(null);
    } catch (e) {
      setSmsSendError(extractErrorMessage(e, 'Imeshindikana kutuma SMS'));
    } finally { setSmsSending(false); }
  }

  const hasSmsFilters = !!(smsDateFrom || smsDateTo || smsAudience || smsSubOpt || smsHasMatch || smsIsVerified || smsContactType || smsLengo !== 'both');
  const hasDateFilter = !!(smsDateFrom || smsDateTo);

  function formatTime(ts: string) {
    if (!ts) return '—';
    const d = parseServerDate(ts) || new Date(ts);
    return d.toLocaleString('sw-TZ', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  if (loading) return <div className="p-10"><Spinner label={t('msg.loading')} /></div>;

  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold text-brand-grey-900 flex items-center gap-2">
          <Phone size={22} className="text-brand-blue" />
          Waliopigiana
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${sseConnected ? 'bg-green-50 text-green-600 border-green-300' : 'bg-brand-grey-50 text-brand-grey-400 border-brand-grey-200'}`}>
            <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-green-500 animate-pulse' : 'bg-brand-grey-300'}`} />
            {sseConnected ? 'LIVE' : 'Offline'}
          </span>
        </h1>
        <span className="text-xs font-semibold text-brand-grey-500">{filtered.length} / {contacts.length}</span>
      </div>

      {/* Stats — compact chips kama payments page */}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setFilterType('')}
          className={`inline-flex items-center gap-2 border rounded-full px-3 py-1.5 transition ${filterType === '' ? 'bg-brand-blue-50 border-brand-blue text-brand-blue' : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue'}`}>
          <TrendingUp size={13} className={filterType === '' ? 'text-brand-blue' : 'text-brand-grey-400'} />
          <span className="text-xs font-bold">{stats.total}</span>
          <span className="text-[10px]">Zote</span>
        </button>
        <button type="button" onClick={() => setFilterType(filterType === 'call' ? '' : 'call')}
          className={`inline-flex items-center gap-2 border rounded-full px-3 py-1.5 transition ${filterType === 'call' ? CONTACT_CONFIG.call.bg + ' ' + CONTACT_CONFIG.call.color + ' border' : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-green-300'}`}>
          <Phone size={13} />
          <span className="text-xs font-bold">{stats.calls}</span>
          <span className="text-[10px]">Simu</span>
        </button>
        <button type="button" onClick={() => setFilterType(filterType === 'sms' ? '' : 'sms')}
          className={`inline-flex items-center gap-2 border rounded-full px-3 py-1.5 transition ${filterType === 'sms' ? CONTACT_CONFIG.sms.bg + ' ' + CONTACT_CONFIG.sms.color + ' border' : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-blue-300'}`}>
          <MessageSquare size={13} />
          <span className="text-xs font-bold">{stats.sms}</span>
          <span className="text-[10px]">SMS</span>
        </button>
        <button type="button" onClick={() => setFilterType(filterType === 'whatsapp' ? '' : 'whatsapp')}
          className={`inline-flex items-center gap-2 border rounded-full px-3 py-1.5 transition ${filterType === 'whatsapp' ? CONTACT_CONFIG.whatsapp.bg + ' ' + CONTACT_CONFIG.whatsapp.color + ' border' : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-emerald-300'}`}>
          <Globe size={13} />
          <span className="text-xs font-bold">{stats.whatsapp}</span>
          <span className="text-[10px]">WhatsApp</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <input type="text" className="input text-xs py-1.5 w-full pl-8"
          placeholder="Tafuta kwa jina au namba ya simu..."
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <Filter size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-brand-grey-400" />
      </div>

      {/* ─── Cards (mobile + desktop) ─── */}
      {pageItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-brand-grey-200 p-8 text-center">
          <Phone size={28} className="mx-auto text-brand-grey-300 mb-2" />
          <p className="text-sm text-brand-grey-500 font-medium">Hakuna mawasiliano bado</p>
          <p className="text-[11px] text-brand-grey-400 mt-1">Watumiaji wataonekana hapa wanapotuma SIMU, SMS, au WhatsApp</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pageItems.map((c, i) => {
            const ci = CONTACT_CONFIG[c.contact_type] || CONTACT_CONFIG.call;
            const Icon = ci.icon;
            return (
              <div key={c.call_id} className="bg-white rounded-2xl border border-brand-grey-200 shadow-sm overflow-hidden">
                {/* Header row */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-brand-grey-50 border-b border-brand-grey-100">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-brand-grey-400">{(safePage - 1) * PAGE_SIZE + i + 1}</span>
                    <span className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full font-semibold border ${ci.bg} ${ci.color}`}>
                      <Icon size={10} /> {ci.label}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-brand-grey-400">
                    <Clock size={10} /> {formatTime(c.initiated_at)}
                  </span>
                </div>
                {/* User panels */}
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-brand-grey-100">
                  {/* Mtumaji */}
                  <UserPanel label="Mtumaji" accent="grey" u={c} prefix="from_" />
                  {/* Mpokeaji */}
                  <UserPanel label="Mpokeaji" accent="blue" u={c} prefix="to_" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination — numbers + Next */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 pt-2 flex-wrap">
          {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 10).map((n) => (
            <button key={n} onClick={() => setPage(n)}
              className={`inline-flex items-center justify-center min-w-[32px] h-8 rounded-full text-xs font-bold transition ${
                n === safePage
                  ? 'bg-brand-blue text-white border border-brand-blue'
                  : 'border border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:text-brand-blue'
              }`}>
              {n}
            </button>
          ))}
          {totalPages > 10 && <span className="text-brand-grey-400 text-xs">...</span>}
          <button disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}
            className="inline-flex items-center justify-center h-8 px-3 rounded-full border border-brand-grey-200 text-brand-grey-600 text-xs font-bold disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition gap-1">
            {t('board.next')} <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* ─── SMS Panel ─── */}
      <div className="bg-white rounded-2xl border border-brand-grey-200 shadow-sm overflow-hidden">
        <button type="button" onClick={() => setSmsOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 hover:bg-brand-blue-50 transition">
          <span className="text-sm font-bold text-brand-grey-900 flex items-center gap-2">
            <MessageSquare size={16} className="text-brand-blue" />
            Tuma SMS kwa Waliopigiana
            {hasSmsFilters && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brand-blue text-white font-bold">filter</span>}
          </span>
          <ChevronDown size={16} className={`text-brand-grey-400 transition-transform ${smsOpen ? 'rotate-180' : ''}`} />
        </button>

        {smsOpen && (
          <div className="border-t border-brand-grey-100 px-4 py-4 space-y-4">

            {/* ── Kipindi ── */}
            <div className="space-y-3">
              <p className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider flex items-center gap-1">
                <Calendar size={11} /> Kipindi cha Mawasiliano
              </p>

              {/* Zote + Nyuma ya N flexible */}
              <div className="flex flex-wrap items-center gap-2">
                <button type="button"
                  onClick={clearDates}
                  className={`text-xs px-3 py-1.5 rounded-full border font-semibold transition ${!hasDateFilter ? 'bg-brand-blue-50 border-brand-blue text-brand-blue' : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue'}`}>
                  Zote
                </button>
                <span className="text-[11px] text-brand-grey-500 font-medium">Nyuma ya</span>
                <input type="number" min={1} max={999} value={presetN}
                  onChange={(e) => setPresetN(e.target.value)}
                  className="input text-sm w-16 text-center py-1" />
                <select value={presetUnit} onChange={(e) => setPresetUnit(e.target.value as any)}
                  className="input text-sm py-1 pr-7">
                  <option value="siku">Siku</option>
                  <option value="wiki">Wiki</option>
                  <option value="miezi">Miezi</option>
                  <option value="mwaka">Mwaka</option>
                </select>
                <button type="button" onClick={applyPreset}
                  className="text-[11px] px-3 py-1 rounded-lg bg-brand-blue text-white font-semibold hover:bg-brand-blue-700 transition">
                  Tumia
                </button>
                {hasDateFilter && (
                  <button type="button" onClick={clearDates}
                    className="text-[11px] px-2 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition">
                    ✕ Futa
                  </button>
                )}
              </div>

              {/* Month pickers */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-brand-grey-500 mb-1 block">Kuanzia mwezi</span>
                  <input type="month" className="input text-sm"
                    value={smsMonthFrom}
                    onChange={(e) => {
                      setSmsMonthFrom(e.target.value);
                      setSmsDateFrom(e.target.value ? e.target.value + '-01' : '');
                      setSmsPreview(null);
                    }} />
                </div>
                <div>
                  <span className="text-[10px] text-brand-grey-500 mb-1 block">Hadi mwezi</span>
                  <input type="month" className="input text-sm"
                    value={smsMonthTo}
                    onChange={(e) => {
                      setSmsMonthTo(e.target.value);
                      setSmsDateTo(e.target.value ? lastDayOfMonth(e.target.value) : '');
                      setSmsPreview(null);
                    }} />
                </div>
              </div>

              {/* Tarehe maalum (siku) */}
              <details className="text-[11px] text-brand-grey-500 cursor-pointer">
                <summary className="font-semibold hover:text-brand-blue transition select-none">Chagua siku maalum ↓</summary>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div>
                    <span className="text-[10px] text-brand-grey-500 mb-1 block">Kuanzia tarehe</span>
                    <input type="date" className="input text-sm"
                      value={smsDateFrom}
                      onChange={(e) => { setSmsDateFrom(e.target.value); setSmsMonthFrom(''); setSmsPreview(null); }} />
                  </div>
                  <div>
                    <span className="text-[10px] text-brand-grey-500 mb-1 block">Hadi tarehe</span>
                    <input type="date" className="input text-sm"
                      value={smsDateTo}
                      onChange={(e) => { setSmsDateTo(e.target.value); setSmsMonthTo(''); setSmsPreview(null); }} />
                  </div>
                </div>
              </details>

              {hasDateFilter && (
                <div className="text-[11px] bg-brand-blue-50 text-brand-blue px-3 py-1.5 rounded-lg font-semibold">
                  📅 {smsDateFrom ? `Kuanzia ${new Date(smsDateFrom + 'T00:00:00').toLocaleDateString('sw-TZ', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Tangu mwanzo'}
                  {' → '}
                  {smsDateTo ? new Date(smsDateTo + 'T00:00:00').toLocaleDateString('sw-TZ', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Leo'}
                </div>
              )}
            </div>

            {/* ── Lengo (nani wa kujumuisha) ── */}
            <div>
              <p className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider mb-2">Lengo — Watumaji / Wapokeaji</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'both', label: 'Watumaji + Wapokeaji' },
                  { value: 'senders', label: 'Watumaji tu' },
                  { value: 'receivers', label: 'Wapokeaji tu' },
                ].map((opt) => (
                  <button key={opt.value} type="button"
                    onClick={() => { setSmsLengo(opt.value); setSmsPreview(null); }}
                    className={`text-xs px-3 py-1.5 rounded-full border font-semibold transition ${
                      smsLengo === opt.value
                        ? 'bg-brand-blue-50 border-brand-blue text-brand-blue'
                        : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue'
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Aina ya Mawasiliano ── */}
            <div>
              <p className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider mb-2">Aina ya Mawasiliano</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: '', label: 'Zote' },
                  { value: 'call', label: 'Simu' },
                  { value: 'sms', label: 'SMS' },
                  { value: 'whatsapp', label: 'WhatsApp' },
                ].map((opt) => (
                  <button key={opt.value} type="button"
                    onClick={() => { setSmsContactType(opt.value); setSmsPreview(null); }}
                    className={`text-xs px-3 py-1.5 rounded-full border font-semibold transition ${
                      smsContactType === opt.value
                        ? 'bg-brand-blue-50 border-brand-blue text-brand-blue'
                        : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue'
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Walengwa — idara (kama matangazo) ── */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider">Walengwa — chagua idara</p>
              <div className="flex flex-wrap gap-1.5">
                {MAIN_AUDS_C.map((o) => (
                  <button key={o.v} type="button" onClick={() => pickSmsAudience(o.v)}
                    className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition border ${
                      smsAudience === o.v
                        ? 'bg-brand-blue text-white border-brand-blue'
                        : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                    }`}>
                    {o.label}
                  </button>
                ))}
              </div>

              {/* Sub-idara */}
              {SUB_OPTS_C[smsAudience] && (
                <div className="pl-2 border-l-2 border-brand-blue-200 ml-1">
                  <div className="text-[10px] text-brand-grey-500 mb-1 font-semibold uppercase tracking-wider">Kuchagua zaidi ↓</div>
                  <div className="flex flex-wrap gap-1.5">
                    {SUB_OPTS_C[smsAudience].map((so, i) => {
                      const isActive = smsSubOpt === so || (!smsSubOpt && i === 0);
                      return (
                        <button key={i} type="button"
                          onClick={() => { setSmsSubOpt(i === 0 ? null : so); setSmsPreview(null); }}
                          className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition border ${
                            isActive
                              ? 'bg-brand-blue-100 text-brand-blue-800 border-brand-blue-300'
                              : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                          }`}>
                          {so.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* ── Vichujio vya Ziada (collapsible) ── */}
            <div className="border border-brand-grey-200 rounded-xl overflow-hidden">
              <button type="button" onClick={() => setShowSmsFilters(!showSmsFilters)}
                className="w-full flex items-center justify-between px-3 py-2.5 bg-brand-grey-50 hover:bg-brand-grey-100 transition text-sm font-semibold text-brand-grey-700">
                <span className="flex items-center gap-2">
                  <Filter size={14} className={(smsHasMatch || smsIsVerified) ? 'text-brand-blue' : 'text-brand-grey-400'} />
                  Vichujio vya Ziada
                  {(smsHasMatch || smsIsVerified) && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brand-blue text-white font-bold">ipo</span>}
                </span>
                {showSmsFilters ? <ChevronUp size={14} className="text-brand-grey-400" /> : <ChevronDown size={14} className="text-brand-grey-400" />}
              </button>
              {showSmsFilters && (
                <div className="p-3 space-y-3 border-t border-brand-grey-200">
                  {/* Hali ya kupata mwenzi */}
                  <div>
                    <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-1">Hali ya Kupata Mwenzi</label>
                    <div className="flex flex-wrap gap-1.5">
                      {[{ v: '', label: 'Wote' }, { v: 'hajapata', label: '✗ Hajapata' }, { v: 'amepata', label: '✓ Amepata' }].map((o) => (
                        <button key={o.v} type="button"
                          onClick={() => { setSmsHasMatch(o.v); setSmsPreview(null); }}
                          className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition border ${
                            smsHasMatch === o.v
                              ? 'bg-brand-blue text-white border-brand-blue'
                              : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                          }`}>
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
                          onClick={() => { setSmsIsVerified(o.v); setSmsPreview(null); }}
                          className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition border ${
                            smsIsVerified === o.v
                              ? 'bg-brand-blue text-white border-brand-blue'
                              : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                          }`}>
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ── Preview ── */}
            <div className="flex items-center gap-3 flex-wrap">
              <button type="button" onClick={handleSmsPreview} disabled={smsPreviewing}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-grey-700 border border-brand-grey-200 px-3 py-2 rounded-xl hover:border-brand-blue hover:text-brand-blue transition disabled:opacity-40">
                {smsPreviewing ? <Spinner /> : <Users size={14} />}
                Angalia wangapi
              </button>
              {smsPreview && (
                <span className="text-[12px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
                  👥 Watumiaji {smsPreview.count} ({smsPreview.phone_count} namba)
                </span>
              )}
            </div>

            {/* ── Ujumbe ── */}
            <div>
              <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider flex items-center justify-between mb-1">
                <span>Ujumbe wa SMS <span className="text-red-500">*</span></span>
                <span className={`text-[11px] font-semibold ${smsMessage.length > 160 ? 'text-orange-600' : 'text-brand-grey-400'}`}>
                  {smsMessage.length}/460 · {Math.ceil((smsMessage.length || 1) / 160)} SMS
                </span>
              </label>
              <textarea className="input w-full text-sm resize-none" rows={4} maxLength={460}
                placeholder="Andika ujumbe hapa... (160 herufi = SMS moja)"
                value={smsMessage} onChange={(e) => setSmsMessage(e.target.value)} />
            </div>

            {/* ── Link ── */}
            <div>
              <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider flex items-center gap-1 mb-1">
                <Link2 size={11} /> Kiungo (hiari) — itaongezwa mwishoni mwa SMS
              </label>
              <input type="url" className="input w-full text-sm"
                placeholder="https://esstranfer.com/..." maxLength={300}
                value={smsLink} onChange={(e) => setSmsLink(e.target.value)} />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <span className="text-[10px] text-brand-grey-400 self-center">Haraka:</span>
                {QUICK_LINKS_C.map((ql) => (
                  <button key={ql.url} type="button"
                    onClick={() => setSmsLink(`https://esstranfer.com${ql.url}`)}
                    className="text-[10px] px-2 py-0.5 rounded-full border border-brand-blue-200 text-brand-blue-700 bg-brand-blue-50 hover:bg-brand-blue-100 transition font-semibold">
                    {ql.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Send ── */}
            <button type="button" onClick={handleSmsSend}
              disabled={smsSending || smsMessage.trim().length < 3}
              className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50">
              {smsSending ? <Spinner /> : <Send size={15} />}
              Tuma SMS
            </button>

            {smsSendResult && (
              <div className="text-sm font-semibold text-green-700 bg-green-50 border border-green-200 rounded-xl px-4 py-3">{smsSendResult}</div>
            )}
            {smsSendError && (
              <div className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{smsSendError}</div>
            )}
          </div>
        )}
      </div>

      <p className="text-[11px] text-brand-grey-400 text-center">
        Mawasiliano yote (SIMU, SMS, WhatsApp) yanaoneshwa hapa kwa real-time. Bofya aina ya kuichuja.
      </p>
    </div>
  );
}
