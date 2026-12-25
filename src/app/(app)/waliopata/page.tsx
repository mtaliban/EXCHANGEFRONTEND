'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getWaliopata, getRegions } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import Spinner from '@/components/Spinner';
import {
  CheckCircle2, Search, X, Download, FileText, MapPin, ArrowRightLeft, Users,
  Filter, Calendar, ChevronDown, ChevronUp, Loader2,
} from 'lucide-react';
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
  const [pdfLoading, setPdfLoading] = useState(false);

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
        '='.repeat(90),
        `${'Jina'.padEnd(30)} ${'Kada'.padEnd(30)} ${'Mkoa wa Sasa'.padEnd(20)} Anakoelekea`,
        '-'.repeat(90),
        ...data.users.map((u: any) => {
          const st = u.current_station;
          const region = (st?.region_name || '—').padEnd(20);
          const name = (u.full_name || '—').padEnd(30);
          const cadre = (u.cadre_display || u.cadre_code || '—').padEnd(30);
          return `${name} ${cadre} ${region} ${destsText(u.desired_destinations)}`;
        }),
        '='.repeat(90),
        `Mwisho: ${new Date().toISOString()}`,
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `waliopata-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { /* puuza */ } finally { setTxtLoading(false); }
  }

  /* ── Export PDF — ukurasa mpya safi ukiwa na jedwali ── */
  async function exportPdf() {
    setPdfLoading(true);
    try {
      const data = await getWaliopata({ ...buildParams(1), page: 1, limit: 500 }, true);
      const rows = data.users.map((u: any) => {
        const st = u.current_station || {};
        const station = [st.region_name, st.district_name, st.facility_name].filter(Boolean).join(', ') || '—';
        const verified = u.is_verified
          ? '<span style="color:#166534">✓ Amelipa</span>'
          : '<span style="color:#dc2626">✗ Hajalipia</span>';
        return `<tr>
          <td>${u.full_name || '—'}</td>
          <td>${u.cadre_display || u.cadre_code || '—'}</td>
          <td>${catLabel(u.category)}</td>
          <td>${station}</td>
          <td>${destsText(u.desired_destinations)}</td>
          <td>${u.salary_grade || '—'}</td>
          <td>${verified}</td>
        </tr>`;
      }).join('');

      const html = `<!DOCTYPE html>
<html lang="sw">
<head>
<meta charset="UTF-8">
<title>Waliopata Mwenzi — Kubadilishana Portal</title>
<style>
  @page { size: A4 landscape; margin: 1.2cm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, sans-serif; font-size: 9.5px; color: #111; margin: 0; }
  .header { margin-bottom: 12px; }
  .header h1 { font-size: 17px; color: #1e40af; margin: 0 0 3px; }
  .header p { color: #6b7280; margin: 0; }
  table { width: 100%; border-collapse: collapse; }
  thead th { background: #dbeafe; color: #1e3a8a; padding: 5px 7px; text-align: left;
             font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.03em;
             border-bottom: 2px solid #93c5fd; }
  tbody td { padding: 4px 7px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  tbody tr:nth-child(even) td { background: #f8faff; }
  .footer { margin-top: 10px; color: #9ca3af; font-size: 8px; }
</style>
</head>
<body>
<div class="header">
  <h1>&#10003; Waliopata Mwenzi wa Kubadilishana</h1>
  <p>Tarehe ya Chapishaji: <strong>${new Date().toLocaleDateString('sw-TZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong> &nbsp;&middot;&nbsp; Jumla ya Watumiaji: <strong>${data.total}</strong></p>
</div>
<table>
  <thead>
    <tr>
      <th style="width:18%">Jina Kamili</th>
      <th style="width:18%">Kada / Cheo</th>
      <th style="width:9%">Idara</th>
      <th style="width:18%">Kituo cha Sasa</th>
      <th style="width:22%">Anakoelekea</th>
      <th style="width:7%">Ngazi</th>
      <th style="width:8%">Malipo</th>
    </tr>
  </thead>
  <tbody>${rows}</tbody>
</table>
<div class="footer">Kubadilishana Portal &mdash; esstranfer.com &mdash; Ilizalishwa: ${new Date().toISOString()}</div>
<script>
  window.onload = function() {
    setTimeout(function() { window.print(); }, 300);
  };
</script>
</body>
</html>`;

      const win = window.open('', '_blank');
      if (win) {
        win.document.open();
        win.document.write(html);
        win.document.close();
      }
    } catch { /* puuza */ } finally { setPdfLoading(false); }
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
          <button onClick={exportPdf} disabled={pdfLoading || loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-brand-grey-200 text-brand-grey-700 hover:border-brand-blue hover:text-brand-blue transition disabled:opacity-50">
            {pdfLoading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Pakua PDF
          </button>
        </div>
      </div>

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
                <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider flex items-center gap-1 mb-1">
                  <Calendar size={12} /> Waliojisajili kati ya tarehe
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-brand-grey-500 mb-1 block">Kuanzia</span>
                    <input type="date" className="input text-sm"
                      value={registeredFrom} onChange={(e) => { setRegisteredFrom(e.target.value); setPage(1); }} />
                  </div>
                  <div>
                    <span className="text-[10px] text-brand-grey-500 mb-1 block">Hadi</span>
                    <input type="date" className="input text-sm"
                      value={registeredTo} onChange={(e) => { setRegisteredTo(e.target.value); setPage(1); }} />
                  </div>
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
            {users.map((u) => <WaliopataCard key={u.user_id} user={u} />)}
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

/* ═══ WaliopataCard ════════════════════════════════ */
function WaliopataCard({ user: u }: { user: any }) {
  const initials = getInitials(u.full_name);
  const st = u.current_station || {};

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
    </div>
  );
}
