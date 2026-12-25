'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getWaliopata, getRegions, bustGetCache } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import Spinner from '@/components/Spinner';
import {
  CheckCircle2, Search, X, Download, Printer, MapPin, ArrowRightLeft, Users,
} from 'lucide-react';
import clsx from 'clsx';

/* ── Helpers ────────────────────────────────────────────────── */
function catLabel(c: string) {
  if (c === 'health') return 'Afya';
  if (c === 'education') return 'Elimu';
  if (c === 'tcu') return 'TCU';
  if (c === 'nactvet') return 'NACTVET';
  if (c === 'veta') return 'VETA';
  if (c === 'kilimo') return 'Kilimo';
  if (c === 'utawala') return 'Utawala';
  return c || '—';
}

function catColor(c: string) {
  if (c === 'health') return 'bg-red-50 text-red-700 border-red-200';
  if (c === 'education') return 'bg-blue-50 text-blue-700 border-blue-200';
  if (c === 'kilimo') return 'bg-lime-50 text-lime-700 border-lime-200';
  return 'bg-brand-grey-100 text-brand-grey-700 border-brand-grey-200';
}

function getInitials(name: string) {
  return (name || '?')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function stationText(st: any) {
  if (!st) return '—';
  const parts = [st.region_name, st.district_name].filter(Boolean);
  return parts.join(' · ') || '—';
}

function destsText(dests: any[]) {
  if (!dests || dests.length === 0) return '—';
  return dests
    .map((d: any) => [d.region_name, d.district_name].filter(Boolean).join(', '))
    .filter(Boolean)
    .join(' / ');
}

/* ── CATEGORIES filter chips ────────────────────────────────── */
const CAT_CHIPS = [
  { value: '', label: 'Zote' },
  { value: 'education', label: 'Elimu' },
  { value: 'health', label: 'Afya' },
  { value: 'utawala', label: 'Watumishi' },
  { value: 'kilimo', label: 'Kilimo' },
];

/* ── Page ────────────────────────────────────────────────────── */
export default function WaliopataPage() {
  const t = useT();
  const { user } = useAuth();

  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [regionId, setRegionId] = useState<number | undefined>();
  const [page, setPage] = useState(1);

  const [regions, setRegions] = useState<{ id: number; name: string }[]>([]);

  // Debounce ref for search
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Load regions once */
  useEffect(() => {
    getRegions().then(setRegions).catch(() => setRegions([]));
  }, []);

  /* Load waliopata */
  const load = useCallback(async (pg = page) => {
    setLoading(true);
    try {
      const params: any = { page: pg, limit: 50 };
      if (category) params.category = category;
      if (regionId) params.region_id = regionId;
      if (q.trim()) params.q = q.trim();
      const data = await getWaliopata(params, true);
      setUsers(data.users);
      setTotal(data.total);
      setPages(data.pages);
    } catch {
      setUsers([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [category, regionId, q, page]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { load(1); setPage(1); }, 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, category, regionId]);

  useEffect(() => { load(page); }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Reset page on filter change */
  function applyCategory(c: string) { setCategory(c); setPage(1); }
  function applyRegion(id: number | undefined) { setRegionId(id); setPage(1); }
  function clearFilters() { setQ(''); setCategory(''); setRegionId(undefined); setPage(1); }
  const hasFilters = !!(q || category || regionId);

  /* ── Export TXT ─────────────────────────────────────────────── */
  async function exportTxt() {
    // Fetch ALL pages for export
    setLoading(true);
    try {
      const params: any = { page: 1, limit: 200 };
      if (category) params.category = category;
      if (regionId) params.region_id = regionId;
      if (q.trim()) params.q = q.trim();
      const data = await getWaliopata(params, true);
      const lines = [
        `Waliopata Mwenzi wa Kubadilishana — ${new Date().toLocaleDateString('sw-TZ')}`,
        `Jumla: ${data.total}`,
        '─'.repeat(80),
        'Jina | Kada | Mkoa wa sasa | Anakoelekea',
        '─'.repeat(80),
        ...data.users.map((u: any) => {
          const st = u.current_station;
          const mkoa = st?.region_name || '—';
          const dests = destsText(u.desired_destinations);
          return `${u.full_name} | ${u.cadre_display || u.cadre_code || '—'} | ${mkoa} | ${dests}`;
        }),
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `waliopata-${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* puuza */
    } finally {
      setLoading(false);
    }
  }

  /* ── Export PDF via window.print() ─────────────────────────── */
  function printPdf() { window.print(); }

  /* ── Page range helper ──────────────────────────────────────── */
  function pageNumbers() {
    const nums: number[] = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(pages, page + 2);
    for (let i = start; i <= end; i++) nums.push(i);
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
          {/* Count badge */}
          <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 rounded-full px-3 py-1 text-sm font-semibold">
            <Users size={14} />
            {loading ? '...' : total} watu
          </span>
          {/* Export buttons */}
          <button
            onClick={exportTxt}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-brand-grey-200 text-brand-grey-700 hover:border-brand-blue hover:text-brand-blue transition disabled:opacity-50"
          >
            <Download size={14} /> Pakua TXT
          </button>
          <button
            onClick={printPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-brand-grey-200 text-brand-grey-700 hover:border-brand-blue hover:text-brand-blue transition"
          >
            <Printer size={14} /> Chapisha PDF
          </button>
        </div>
      </div>

      {/* Print-only header */}
      <div className="hidden print:block mb-4">
        <h1 className="text-xl font-bold">Waliopata Mwenzi wa Kubadilishana</h1>
        <p className="text-sm text-gray-500">Tarehe: {new Date().toLocaleDateString('sw-TZ')} · Jumla: {total}</p>
      </div>

      {/* ═══ Filters ═══ */}
      <div className="space-y-2 print:hidden">
        {/* Category chips */}
        <div className="flex flex-wrap gap-2">
          {CAT_CHIPS.map((c) => (
            <button
              key={c.value}
              onClick={() => applyCategory(c.value)}
              className={clsx(
                'px-3 py-1 rounded-full text-xs font-semibold border transition-colors',
                category === c.value
                  ? 'bg-brand-blue text-white border-brand-blue'
                  : 'bg-white text-brand-grey-600 border-brand-grey-200 hover:border-brand-blue'
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Search + Region */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-grey-400" />
            <input
              className="input pl-9 w-full"
              placeholder="Tafuta kwa jina, kada..."
              value={q}
              onChange={(e) => { setQ(e.target.value); }}
            />
          </div>
          <select
            className="input sm:w-52"
            value={regionId ?? ''}
            onChange={(e) => applyRegion(e.target.value ? Number(e.target.value) : undefined)}
          >
            <option value="">Mikoa Yote</option>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="btn-outline text-xs flex items-center gap-1 whitespace-nowrap"
            >
              <X size={14} /> Futa
            </button>
          )}
        </div>
      </div>

      {/* ═══ Content ═══ */}
      {loading ? (
        <div className="py-12">
          <Spinner label={t('action.loading')} />
        </div>
      ) : users.length === 0 ? (
        /* Empty state */
        <div className="card text-center py-14">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-50 flex items-center justify-center">
            <CheckCircle2 size={28} className="text-green-400" />
          </div>
          <p className="font-semibold text-brand-grey-700">Hakuna mtumiaji aliyepatikana</p>
          <p className="text-xs text-brand-grey-400 mt-1">
            {hasFilters
              ? 'Jaribu kuchagua vichujio tofauti'
              : 'Watumiaji watakaoripoti "Nimepata mtu" wataonekana hapa'}
          </p>
          {hasFilters && (
            <button onClick={clearFilters} className="mt-4 btn-outline text-xs">Futa vichujio</button>
          )}
        </div>
      ) : (
        <>
          {/* ═══ Cards grid ═══ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-2 print:gap-2">
            {users.map((u) => (
              <WaliopataCard key={u.user_id} user={u} />
            ))}
          </div>

          {/* ═══ Pagination ═══ */}
          {pages > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-4 print:hidden flex-wrap">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="min-w-[40px] min-h-[40px] px-3 rounded-xl border border-brand-grey-200 text-sm font-semibold text-brand-grey-700 disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition"
              >
                ←
              </button>
              {pageNumbers().map((n) => (
                <button
                  key={n}
                  onClick={() => setPage(n)}
                  className={clsx(
                    'min-w-[40px] min-h-[40px] px-3 rounded-xl border text-sm font-semibold transition',
                    n === page
                      ? 'bg-brand-blue text-white border-brand-blue'
                      : 'border-brand-grey-200 text-brand-grey-700 hover:border-brand-blue hover:text-brand-blue'
                  )}
                >
                  {n}
                </button>
              ))}
              <button
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
                className="min-w-[40px] min-h-[40px] px-3 rounded-xl border border-brand-grey-200 text-sm font-semibold text-brand-grey-700 disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition"
              >
                →
              </button>
              <span className="text-xs text-brand-grey-500 ml-2">
                Ukurasa {page} / {pages} · Jumla: {total}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ═══ WaliopataCard ═══════════════════════════════════════════ */
function WaliopataCard({ user: u }: { user: any }) {
  const initials = getInitials(u.full_name);
  const st = u.current_station || {};

  return (
    <div className="relative bg-white rounded-xl border border-brand-grey-200 p-4 shadow-sm hover:border-green-400 hover:shadow-md transition space-y-3 print:shadow-none print:border print:break-inside-avoid">
      {/* Green "Amepata" badge — top right */}
      <span className="absolute top-3 right-3 inline-flex items-center gap-1 bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5 text-[10px] font-bold">
        <CheckCircle2 size={10} /> Amepata Mwenzi
      </span>

      {/* Avatar + name + category */}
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

      {/* Location */}
      <div className="bg-brand-grey-50 rounded-lg px-3 py-2 space-y-1 text-xs">
        <div className="flex items-start gap-1.5 text-brand-grey-700">
          <MapPin size={11} className="mt-0.5 flex-shrink-0 text-brand-grey-400" />
          <span>
            <span className="text-brand-grey-500">Kituo sasa: </span>
            <b className="text-brand-grey-900">{stationText(st)}</b>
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

      {/* Subjects (kama zipo) */}
      {u.subjects && u.subjects.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {u.subjects.slice(0, 4).map((s: string) => (
            <span key={s} className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-brand-blue-50 text-brand-blue-700 border border-brand-blue/10">
              {s}
            </span>
          ))}
          {u.subjects.length > 4 && (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-brand-grey-100 text-brand-grey-500">
              +{u.subjects.length - 4}
            </span>
          )}
        </div>
      )}

      {/* Footer chips */}
      <div className="flex flex-wrap gap-1.5 items-center">
        {u.salary_grade && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-blue-50 text-brand-blue-700 border border-brand-blue/20">
            {u.salary_grade}
          </span>
        )}
        {u.is_verified ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 size={9} /> Amelipa
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-500 border border-red-100">
            Hajalipia
          </span>
        )}
        {u.years_of_service && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-brand-grey-100 text-brand-grey-600">
            Miaka {u.years_of_service}
          </span>
        )}
      </div>
    </div>
  );
}
