'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getWaliopata, getRegions, adminBulkFilterUsers } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import Spinner from '@/components/Spinner';
import {
  CheckCircle2, Search, X, FileText, MapPin, ArrowRightLeft, Users,
  Filter, Calendar, ChevronDown, ChevronUp, Loader2, Copy, Check, Phone, RotateCcw,
} from 'lucide-react';
import { adminResetAmepata } from '@/lib/api';
import clsx from 'clsx';

/* ── Types ───────────────────────────────────────── */
type SubOpt =
  | { type: 'sector'; value: string; label: string }
  | { type: 'cadres'; values: string[]; label: string };

/* ── MAIN_AUDS — exact same as matangazo page ────── */
const MAIN_AUDS = [
  { v: '', label: 'Wote' },
  { v: 'health', label: 'Afya' },
  { v: 'education', label: 'Elimu (Msingi/Sek)' },
  { v: 'tcu', label: 'TCU' },
  { v: 'nactvet', label: 'NACTVET' },
  { v: 'veta', label: 'VETA' },
  { v: 'kilimo', label: 'Kilimo & Ufugaji' },
  { v: 'utawala', label: 'Watumishi wa Umma' },
];

/* ── SUB_OPTS — exact same as matangazo page ─────── */
const SUB_OPTS: Record<string, SubOpt[]> = {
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
  utawala: [
    { type: 'cadres', values: [], label: 'Zote (Umma)' },
    { type: 'cadres', values: ['VEO'], label: 'VEO' },
    { type: 'cadres', values: ['MEO'], label: 'MEO' },
    { type: 'cadres', values: ['WEO'], label: 'WEO' },
    { type: 'cadres', values: ['HRO'], label: 'HRO' },
    { type: 'cadres', values: ['AO'], label: 'AO' },
  ],
};

/* ── Helpers ─────────────────────────────────────── */
function ageWords(dateStr: string): string {
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
  if (days < 1) return 'leo';
  if (days < 7) return `siku ${days}`;
  if (days < 30) return `wiki ${Math.floor(days / 7)}`;
  if (days < 365) { const m = Math.floor(days / 30); return m === 1 ? 'mwezi 1' : `miezi ${m}`; }
  const y = Math.floor(days / 365); const m = Math.floor((days % 365) / 30);
  return m > 0 ? `mwaka ${y}, miezi ${m}` : `mwaka ${y}`;
}
function TimeRangeInputW({ onApply, onClear, hasFilter }: { onApply: (days: number) => void; onClear: () => void; hasFilter: boolean }) {
  const [n, setN] = React.useState('3');
  const [unit, setUnit] = React.useState<'siku'|'wiki'|'miezi'|'mwaka'>('miezi');
  const unitDays = { siku: 1, wiki: 7, miezi: 30, mwaka: 365 };
  function apply() { onApply((parseInt(n) || 1) * unitDays[unit]); }
  return (
    <div className="flex flex-wrap items-center gap-2 mb-2">
      <span className="text-[11px] text-brand-grey-500 font-medium">Nyuma ya</span>
      <input type="number" min={1} max={999} value={n} onChange={(e) => setN(e.target.value)}
        className="input text-sm w-16 text-center py-1" />
      <select value={unit} onChange={(e) => setUnit(e.target.value as any)} className="input text-sm py-1 pr-7">
        <option value="siku">Siku</option>
        <option value="wiki">Wiki</option>
        <option value="miezi">Miezi</option>
        <option value="mwaka">Mwaka</option>
      </select>
      <button type="button" onClick={apply}
        className="text-[11px] px-3 py-1 rounded-lg bg-brand-blue text-white font-semibold hover:bg-brand-blue-700 transition">
        Tumia
      </button>
      {hasFilter && (
        <button type="button" onClick={onClear}
          className="text-[11px] px-2 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition">
          ✕ Futa
        </button>
      )}
    </div>
  );
}
function getInitials(name: string) {
  return (name || '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}
function stationText(st: any) {
  if (!st) return '—';
  return [st.region_name, st.district_name].filter(Boolean).join(' · ') || '—';
}
function destsText(dests: any[]) {
  if (!dests || dests.length === 0) return '—';
  return dests.map((d: any) => [d.region_name, d.district_name].filter(Boolean).join(', ')).filter(Boolean).join(' / ');
}
function catColor(c: string) {
  if (c === 'health') return 'bg-red-50 text-red-700 border-red-200';
  if (c === 'education') return 'bg-blue-50 text-blue-700 border-blue-200';
  if (c === 'kilimo') return 'bg-lime-50 text-lime-700 border-lime-200';
  if (c === 'tcu' || c === 'nactvet' || c === 'veta') return 'bg-purple-50 text-purple-700 border-purple-200';
  if (c === 'utawala') return 'bg-orange-50 text-orange-700 border-orange-200';
  return 'bg-brand-grey-100 text-brand-grey-700 border-brand-grey-200';
}
function catLabel(c: string) {
  const found = MAIN_AUDS.find((a) => a.v === c);
  return found ? found.label : c || '—';
}

/* ── Page ────────────────────────────────────────── */
export default function WaliopataPage() {
  const t = useT();
  const { user: me } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (me && !me.is_admin) router.replace('/dashboard');
  }, [me, router]);

  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [txtLoading, setTxtLoading] = useState(false);
  const [resetting, setResetting] = useState<string | null>(null);
  const [bulkFilterBusy, setBulkFilterBusy] = useState(false);
  const [bulkFilterMsg, setBulkFilterMsg] = useState<string | null>(null);
  const [globalOldest, setGlobalOldest] = useState<string | null>(null);

  /* Vichujio kuu (kama matangazo) */
  const [audience, setAudience] = useState('');
  const [subOpt, setSubOpt] = useState<SubOpt | null>(null);
  /* Vichujio vya ziada */
  const [registeredFrom, setRegisteredFrom] = useState('');
  const [registeredTo, setRegisteredTo] = useState('');
  const [isVerifiedFilter, setIsVerifiedFilter] = useState('');
  const [regionId, setRegionId] = useState<number | undefined>();
  const [showFilters, setShowFilters] = useState(false);
  /* Search + pagination */
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [regions, setRegions] = useState<{ id: number; name: string }[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { getRegions().then(setRegions).catch(() => setRegions([])); }, []);

  /* Jenga params kutoka kwa vichujio */
  function buildParams(pg: number) {
    const params: any = { page: pg, limit: 50 };
    if (audience) params.category = audience;
    if (subOpt?.type === 'sector' && (subOpt as any).value) {
      params.employment_sector_filter = (subOpt as any).value;
    } else if (subOpt?.type === 'cadres' && (subOpt as any).values?.length > 0) {
      params.cadre_codes_filter = (subOpt as any).values.join(',');
    }
    if (registeredFrom) params.registered_from = registeredFrom;
    if (registeredTo) params.registered_to = registeredTo;
    if (isVerifiedFilter !== '') params.is_verified_filter = isVerifiedFilter === 'true';
    if (regionId) params.region_id = regionId;
    if (q.trim()) params.q = q.trim();
    return params;
  }

  const load = useCallback(async (pg = page) => {
    setLoading(true);
    try {
      const data = await getWaliopata(buildParams(pg), true);
      setUsers(data.users);
      setTotal(data.total);
      setPages(data.pages);
      if (!registeredFrom && !registeredTo && data?.oldest_created_at) {
        setGlobalOldest(data.oldest_created_at);
      }
    } catch {
      setUsers([]); setTotal(0);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audience, subOpt, registeredFrom, registeredTo, isVerifiedFilter, regionId, q, page]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { load(1); setPage(1); }, 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audience, subOpt, registeredFrom, registeredTo, isVerifiedFilter, regionId, q]);

  useEffect(() => { load(page); }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  function pickAudience(v: string) { setAudience(v); setSubOpt(null); setPage(1); }

  function clearFilters() {
    setAudience(''); setSubOpt(null);
    setRegisteredFrom(''); setRegisteredTo('');
    setIsVerifiedFilter(''); setRegionId(undefined);
    setQ(''); setPage(1);
  }

  const hasFilters = !!(audience || subOpt || registeredFrom || registeredTo || isVerifiedFilter || regionId || q);
  const hasExtraFilters = !!(registeredFrom || registeredTo || isVerifiedFilter || regionId);

  /* ── Export TXT ─────────────────────────────────── */
  async function exportTxt() {
    setTxtLoading(true);
    try {
      const data = await getWaliopata({ ...buildParams(1), page: 1, limit: 500 }, true);
      const lines = [
        `WALIOPATA MWENZI WA KUBADILISHANA`,
        `Tarehe: ${new Date().toLocaleDateString('sw-TZ')} | Jumla: ${data.total}`,
        '='.repeat(110),
        `${'Jina'.padEnd(30)} ${'Simu'.padEnd(16)} ${'Kada'.padEnd(28)} ${'Mkoa wa Sasa'.padEnd(20)} Anakoelekea`,
        '-'.repeat(110),
        ...data.users.map((u: any) => {
          const st = u.current_station;
          const region = (st?.region_name || '—').padEnd(20);
          const name = (u.full_name || '—').padEnd(30);
          const phone = (u.phone_primary || '—').padEnd(16);
          const cadre = (u.cadre_display || u.cadre_code || '—').slice(0, 28).padEnd(28);
          return `${name} ${phone} ${cadre} ${region} ${destsText(u.desired_destinations)}`;
        }),
        '='.repeat(110),
        `Mwisho: ${new Date().toISOString()}`,
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `waliopata-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 300);
    } catch { /* puuza */ } finally { setTxtLoading(false); }
  }

  async function resetOne(userId: string) {
    setResetting(userId);
    try {
      await adminResetAmepata([userId]);
      setUsers((prev) => prev.filter((u) => u.user_id !== userId));
      setTotal((n) => Math.max(0, n - 1));
    } catch { /* puuza */ } finally { setResetting(null); }
  }

  async function resetAll() {
    if (!confirm(`Rudisha watumiaji wote ${total} kuwa hawajapata?`)) return;
    setResetting('all');
    try {
      await adminResetAmepata([]);
      setUsers([]);
      setTotal(0);
    } catch { /* puuza */ } finally { setResetting(null); }
  }

  function applyPreset(days: number) {
    const cutoff = new Date(Date.now() - days * 86_400_000).toISOString().split('T')[0];
    setRegisteredFrom(cutoff);
    setRegisteredTo('');
    setPage(1);
  }

  async function bulkFilterW(action: 'delete' | 'disable' | 'enable' | 'mark_amepata') {
    const labels: Record<string, string> = { delete: 'Futa', disable: 'Suspend', enable: 'Activate', mark_amepata: 'Weka Amepata' };
    const label = labels[action];
    if (!confirm(`${label} watumiaji WOTE ${total} wanaofaa filters za sasa? Endelea?`)) return;
    setBulkFilterBusy(true);
    setBulkFilterMsg(null);
    try {
      const body: { action: typeof action; category?: string; cadre_codes_filter?: string; employment_sector_filter?: string; registered_from?: string; registered_to?: string; is_verified_filter?: boolean; region_id?: number; q?: string } = { action };
      if (audience) body.category = audience;
      if (subOpt?.type === 'cadres' && subOpt.values?.length > 0) body.cadre_codes_filter = subOpt.values.join(',');
      if (subOpt?.type === 'sector' && subOpt.value) body.employment_sector_filter = subOpt.value;
      if (registeredFrom) body.registered_from = registeredFrom;
      if (registeredTo) body.registered_to = registeredTo;
      if (isVerifiedFilter !== '') body.is_verified_filter = isVerifiedFilter === 'true';
      if (regionId) body.region_id = regionId;
      if (q.trim()) body.q = q.trim();
      const r = await adminBulkFilterUsers(body);
      setBulkFilterMsg(`${label}: watu ${r.processed} wamefanyiwa kitendo${r.skipped_admin ? ` — ${r.skipped_admin} admin walirukwa` : ''}`);
      load(1);
    } catch (e: any) {
      setBulkFilterMsg(`Hitilafu: ${e?.response?.data?.detail || 'Imeshindwa'}`);
    } finally {
      setBulkFilterBusy(false);
      setTimeout(() => setBulkFilterMsg(null), 7000);
    }
  }

  function pageNumbers() {
    const nums: number[] = [];
    for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) nums.push(i);
    return nums;
  }

  return (
    <div className="p-4 md:p-6 space-y-4 print:p-2">
      {/* ═══ Header ═══ */}
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-brand-grey-900 flex items-center gap-2">
            <CheckCircle2 size={22} className="text-green-600 flex-shrink-0" />
            Waliopata Mwenzi
          </h1>
          <p className="text-sm text-brand-grey-500 mt-0.5">
            Watumiaji wote ambao wamepata mwenzi wa kubadilishana
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 rounded-full px-3 py-1 text-sm font-semibold">
            <Users size={14} />
            {loading ? '...' : total} watu
          </span>
          <button onClick={exportTxt} disabled={txtLoading || loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-brand-grey-200 text-brand-grey-700 hover:border-brand-blue hover:text-brand-blue transition disabled:opacity-50">
            {txtLoading ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
            Pakua TXT
          </button>
          {me?.is_admin && (
            <button onClick={resetAll} disabled={resetting === 'all' || loading || total === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 disabled:opacity-50 transition">
              {resetting === 'all' ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
              Rudisha Wote Hawajapata
            </button>
          )}
          {me?.is_admin && total > 0 && (
            <button onClick={() => bulkFilterW('mark_amepata')} disabled={bulkFilterBusy || loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-50 transition">
              {bulkFilterBusy ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              Weka Amepata Wote Wanaofaa ({total})
            </button>
          )}
        </div>
      </div>

      {bulkFilterMsg && (
        <div className="rounded-xl px-4 py-2.5 text-sm font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          {bulkFilterMsg}
        </div>
      )}

      {/* ═══ Filters — kama matangazo ═══ */}
      <div className="bg-white rounded-2xl border border-brand-grey-200 p-4 space-y-3 shadow-sm print:hidden">

        {/* Idara chips (MAIN_AUDS) */}
        <div>
          <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-2">Idara — chagua kikundi</label>
          <div className="flex flex-wrap gap-1.5">
            {MAIN_AUDS.map((o) => (
              <button key={o.v} type="button" onClick={() => pickAudience(o.v)}
                className={clsx(
                  'text-[11px] px-2.5 py-1 rounded-full font-semibold transition border',
                  audience === o.v
                    ? 'bg-brand-blue text-white border-brand-blue'
                    : 'border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:bg-brand-blue-50'
                )}>
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sub-idara chips — huonekana audience ikiwa na SUB_OPTS */}
        {SUB_OPTS[audience] && (
          <div className="pl-2 border-l-2 border-brand-blue-200 ml-1">
            <div className="text-[10px] text-brand-grey-500 mb-1 font-semibold uppercase tracking-wider">
              Kuchagua zaidi ↓
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUB_OPTS[audience].map((so, i) => {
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
          <input className="input pl-9 w-full text-sm" placeholder="Tafuta kwa jina, kada..."
            value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        {/* Vichujio vya Ziada — collapsible */}
        <div className="border border-brand-grey-200 rounded-xl overflow-hidden">
          <button type="button" onClick={() => setShowFilters(!showFilters)}
            className="w-full flex items-center justify-between px-3 py-2.5 bg-brand-grey-50 hover:bg-brand-grey-100 transition text-sm font-semibold text-brand-grey-700">
            <span className="flex items-center gap-2">
              <Filter size={14} className={hasExtraFilters ? 'text-brand-blue' : 'text-brand-grey-400'} />
              Vichujio vya Ziada
              {hasExtraFilters && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brand-blue text-white font-bold">ipo</span>}
            </span>
            {showFilters ? <ChevronUp size={14} className="text-brand-grey-400" /> : <ChevronDown size={14} className="text-brand-grey-400" />}
          </button>

          {showFilters && (
            <div className="p-3 space-y-3 border-t border-brand-grey-200">
              {/* Tarehe za usajili */}
              <div>
                <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider flex items-center gap-1 mb-1.5">
                  <Calendar size={12} /> Waliojisajili — chagua kipindi
                </label>
                <TimeRangeInputW onApply={applyPreset} onClear={() => { setRegisteredFrom(''); setRegisteredTo(''); setPage(1); }} hasFilter={!!(registeredFrom || registeredTo)} />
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
                {(registeredFrom || registeredTo) && (
                  <div className={clsx('mt-1.5 text-[11px] rounded-lg px-2.5 py-1.5',
                    total === 0 ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-brand-grey-50 text-brand-grey-600'
                  )}>
                    {total === 0 ? (
                      <>
                        ⚠️ Hakuna waliopata wanaofaa vichujio hivi.
                        {registeredFrom && !registeredTo && (
                          <> Miongoni mwa wanaofaa vichujio vingine, hakuna aliyesajiliwa <span className="font-bold">baada ya {new Date(registeredFrom).toLocaleDateString('sw-TZ', { year: 'numeric', month: 'short', day: 'numeric' })}</span>.</>
                        )}
                        {!registeredFrom && registeredTo && (
                          <> Miongoni mwa wanaofaa vichujio vingine, hakuna aliyesajiliwa <span className="font-bold">kabla ya {new Date(registeredTo).toLocaleDateString('sw-TZ', { year: 'numeric', month: 'short', day: 'numeric' })}</span>.</>
                        )}
                      </>
                    ) : (
                      <>Wanaofaa: <span className="font-semibold">{total}</span></>
                    )}
                  </div>
                )}
                {!registeredFrom && !registeredTo && globalOldest && (
                  <div className="mt-1.5 text-[11px] text-brand-grey-400 bg-brand-grey-50 rounded-lg px-2.5 py-1.5">
                    Waliopata wa zamani zaidi: <span className="font-semibold text-brand-grey-600">{ageWords(globalOldest)}</span> iliyopita
                  </div>
                )}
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

              {/* Mkoa */}
              <div>
                <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-1">Mkoa wa Kituo</label>
                <select className="input w-full text-sm"
                  value={regionId ?? ''}
                  onChange={(e) => { setRegionId(e.target.value ? Number(e.target.value) : undefined); setPage(1); }}>
                  <option value="">Mikoa Yote</option>
                  {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>

              {/* Vitendo vya wingi kwa WOTE wanaofaa filters */}
              {me?.is_admin && (
                <div className="border-t border-orange-100 pt-2">
                  <div className="text-[11px] font-semibold text-orange-700 mb-1.5">
                    ⚡ Fanya kwa Wote ({total}) wanaofaa:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button onClick={() => bulkFilterW('mark_amepata')} disabled={bulkFilterBusy || total === 0}
                      className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold disabled:opacity-40">
                      ✅ Weka Amepata ({total})
                    </button>
                    <button onClick={() => bulkFilterW('disable')} disabled={bulkFilterBusy || total === 0}
                      className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 font-semibold disabled:opacity-40">
                      ⏸ Suspend ({total})
                    </button>
                    <button onClick={() => bulkFilterW('delete')} disabled={bulkFilterBusy || total === 0}
                      className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 font-semibold disabled:opacity-40">
                      🗑 Futa Wote ({total})
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Futa filters button */}
        {hasFilters && (
          <button onClick={clearFilters}
            className="inline-flex items-center gap-1 text-xs text-brand-grey-500 hover:text-brand-red transition">
            <X size={13} /> Futa vichujio vyote
          </button>
        )}
      </div>

      {/* ═══ Content ═══ */}
      {loading ? (
        <div className="py-12"><Spinner label={t('action.loading')} /></div>
      ) : users.length === 0 ? (
        <div className="card text-center py-14">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-50 flex items-center justify-center">
            <CheckCircle2 size={28} className="text-green-400" />
          </div>
          <p className="font-semibold text-brand-grey-700">Hakuna mtumiaji aliyepatikana</p>
          <p className="text-xs text-brand-grey-400 mt-1">
            {hasFilters ? 'Jaribu kuchagua vichujio tofauti' : 'Watumiaji watakaoripoti "Nimepata mtu" wataonekana hapa'}
          </p>
          {hasFilters && <button onClick={clearFilters} className="mt-4 btn-outline text-xs">Futa vichujio</button>}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-2 print:gap-2">
            {users.map((u) => (
              <WaliopataCard
                key={u.user_id}
                user={u}
                isAdmin={!!me?.is_admin}
                onReset={() => resetOne(u.user_id)}
                isResetting={resetting === u.user_id}
              />
            ))}
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-4 print:hidden flex-wrap">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}
                className="min-w-[40px] min-h-[40px] px-3 rounded-xl border border-brand-grey-200 text-sm font-semibold text-brand-grey-700 disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition">←</button>
              {pageNumbers().map((n) => (
                <button key={n} onClick={() => setPage(n)}
                  className={clsx('min-w-[40px] min-h-[40px] px-3 rounded-xl border text-sm font-semibold transition',
                    n === page ? 'bg-brand-blue text-white border-brand-blue' : 'border-brand-grey-200 text-brand-grey-700 hover:border-brand-blue hover:text-brand-blue')}>
                  {n}
                </button>
              ))}
              <button disabled={page >= pages} onClick={() => setPage(page + 1)}
                className="min-w-[40px] min-h-[40px] px-3 rounded-xl border border-brand-grey-200 text-sm font-semibold text-brand-grey-700 disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition">→</button>
              <span className="text-xs text-brand-grey-500 ml-2">Ukurasa {page} / {pages} · Jumla: {total}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function copyFallback(text: string, done: () => void) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.appendChild(ta);
  ta.focus(); ta.select();
  try { document.execCommand('copy'); done(); } catch {}
  document.body.removeChild(ta);
}

/* ═══ WaliopataCard ════════════════════════════════ */
function WaliopataCard({ user: u, isAdmin, onReset, isResetting }: { user: any; isAdmin?: boolean; onReset?: () => void; isResetting?: boolean }) {
  const initials = getInitials(u.full_name);
  const st = u.current_station || {};
  const [copied, setCopied] = useState(false);

  function copyPhone() {
    if (!u.phone_primary) return;
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2000); };
    if (navigator.clipboard) {
      navigator.clipboard.writeText(u.phone_primary).then(done).catch(() => copyFallback(u.phone_primary, done));
    } else {
      copyFallback(u.phone_primary, done);
    }
  }

  return (
    <div className="relative bg-white rounded-xl border border-brand-grey-200 p-4 shadow-sm hover:border-green-400 hover:shadow-md transition space-y-3 print:shadow-none print:border print:break-inside-avoid">
      <span className="absolute top-3 right-3 inline-flex items-center gap-1 bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5 text-[10px] font-bold">
        <CheckCircle2 size={10} /> Amepata Mwenzi
      </span>

      <div className="flex items-start gap-3 pr-28">
        <div className="w-11 h-11 rounded-full bg-brand-blue text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-bold text-brand-grey-900 text-sm truncate">{u.full_name}</div>
          <div className="text-xs text-brand-grey-500 truncate">{u.cadre_display || u.cadre_code || '—'}</div>
          {u.category && (
            <span className={clsx('inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border', catColor(u.category))}>
              {catLabel(u.category)}
            </span>
          )}
        </div>
      </div>

      <div className="bg-brand-grey-50 rounded-lg px-3 py-2 space-y-1 text-xs">
        <div className="flex items-start gap-1.5 text-brand-grey-700">
          <MapPin size={11} className="mt-0.5 flex-shrink-0 text-brand-grey-400" />
          <span>
            <span className="text-brand-grey-500">Kituo sasa: </span>
            <b className="text-brand-grey-900">
              {[st.region_name, st.district_name, st.facility_name].filter(Boolean).join(' · ') || '—'}
            </b>
          </span>
        </div>
        <div className="flex items-start gap-1.5 text-brand-blue">
          <ArrowRightLeft size={11} className="mt-0.5 flex-shrink-0" />
          <span>
            <span className="text-brand-grey-500">Anataka: </span>
            <b>{destsText(u.desired_destinations)}</b>
          </span>
        </div>
      </div>

      {u.subjects && u.subjects.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {u.subjects.slice(0, 4).map((s: string) => (
            <span key={s} className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-brand-blue-50 text-brand-blue-700 border border-brand-blue/10">{s}</span>
          ))}
          {u.subjects.length > 4 && (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-brand-grey-100 text-brand-grey-500">+{u.subjects.length - 4}</span>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 items-center">
        {u.salary_grade && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-blue-50 text-brand-blue-700 border border-brand-blue/20">{u.salary_grade}</span>
        )}
        {u.is_verified ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 size={9} /> Amelipa
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-500 border border-red-100">Hajalipia</span>
        )}
        {u.years_of_service && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-brand-grey-100 text-brand-grey-600">Miaka {u.years_of_service}</span>
        )}
      </div>

      {u.phone_primary && (
        <button type="button" onClick={copyPhone}
          className={clsx(
            'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition w-full justify-center',
            copied
              ? 'bg-green-50 border-green-400 text-green-700'
              : 'bg-white border-brand-grey-200 text-brand-grey-900 hover:border-green-400'
          )}>
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Imenakiliwa!' : u.phone_primary}
        </button>
      )}

      {isAdmin && (
        <button type="button" onClick={onReset} disabled={isResetting}
          className="inline-flex items-center gap-1.5 w-full justify-center text-[11px] px-2.5 py-1.5 rounded-xl bg-orange-50 text-orange-700 font-semibold border border-orange-200 hover:bg-orange-100 disabled:opacity-40 transition">
          {isResetting ? <Loader2 size={10} className="animate-spin" /> : <RotateCcw size={10} />}
          Rudisha Hawajapata
        </button>
      )}
    </div>
  );
}
