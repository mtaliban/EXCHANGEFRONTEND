'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { adminRealMatches } from '@/lib/api';
import { useT } from '@/lib/i18n';
import Spinner from '@/components/Spinner';
import {
  ArrowLeftRight, Phone, MapPin, Star, Search, X, Filter, Calendar,
  ChevronDown, ChevronUp, Download, FileText, Loader2, Users,
} from 'lucide-react';
import clsx from 'clsx';

/* ── Types ───────────────────────────────────────── */
type SubOptRM =
  | { type: 'sector'; value: string; label: string }
  | { type: 'cadres'; values: string[]; label: string };

/* ── MAIN_AUDS — kama matangazo page ──────────────── */
const MAIN_AUDS_RM = [
  { v: '', label: 'Zote' },
  { v: 'health', label: 'Afya' },
  { v: 'education', label: 'Elimu (Msingi/Sek)' },
  { v: 'tcu', label: 'TCU' },
  { v: 'nactvet', label: 'NACTVET' },
  { v: 'veta', label: 'VETA' },
  { v: 'kilimo', label: 'Kilimo & Ufugaji' },
  { v: 'watumishi_wa_umma', label: 'Watumishi wa Umma' },
];

const SUB_OPTS_RM: Record<string, SubOptRM[]> = {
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

function categoryLabel(cat: string): string {
  const f = MAIN_AUDS_RM.find((a) => a.v === cat);
  return f ? f.label : cat || '—';
}

function scoreBadge(score: number) {
  if (score >= 1.0) return { label: 'SAHIHI (100%)', color: 'bg-green-100 text-green-700 border-green-300' };
  if (score >= 0.85) return { label: `NZURI (${(score * 100).toFixed(0)}%)`, color: 'bg-blue-100 text-blue-700 border-blue-300' };
  return { label: `POA (${(score * 100).toFixed(0)}%)`, color: 'bg-yellow-100 text-yellow-700 border-yellow-300' };
}

/* ── Main page ─────────────────────────────────────────────── */
export default function RealMatchesPage() {
  const t = useT();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [txtLoading, setTxtLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const [audience, setAudience] = useState('');
  const [subOpt, setSubOpt] = useState<SubOptRM | null>(null);
  const [q, setQ] = useState('');
  const [subjectQ, setSubjectQ] = useState('');
  const [isVerifiedFilter, setIsVerifiedFilter] = useState('');
  const [registeredFrom, setRegisteredFrom] = useState('');
  const [registeredTo, setRegisteredTo] = useState('');
  const [showExtraFilters, setShowExtraFilters] = useState(false);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function buildParams() {
    const params: any = { limit: 500 };
    if (audience) params.category = audience;
    if (subOpt?.type === 'sector' && (subOpt as any).value) {
      params.employment_sector_filter = (subOpt as any).value;
    } else if (subOpt?.type === 'cadres' && (subOpt as any).values?.length > 0) {
      params.cadre_codes_filter = (subOpt as any).values.join(',');
    }
    if (isVerifiedFilter !== '') params.is_verified_filter = isVerifiedFilter === 'true';
    if (registeredFrom) params.registered_from = registeredFrom;
    if (registeredTo) params.registered_to = registeredTo;
    return params;
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminRealMatches(buildParams(), true);
      setMatches(data.matches || []);
    } catch {
      setMatches([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audience, subOpt, isVerifiedFilter, registeredFrom, registeredTo]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { load(); setPage(1); }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audience, subOpt, isVerifiedFilter, registeredFrom, registeredTo]);

  // Client-side search filter
  const filtered = matches.filter((m) => {
    if (q) {
      const ql = q.toLowerCase();
      const a = m.user_a;
      const b = m.user_b;
      const matchQ = (
        a.full_name?.toLowerCase().includes(ql) ||
        b.full_name?.toLowerCase().includes(ql) ||
        a.phone_primary?.includes(q) ||
        b.phone_primary?.includes(q) ||
        (a.cadre_display || a.cadre_code)?.toLowerCase().includes(ql) ||
        a.current_region?.toLowerCase().includes(ql) ||
        b.current_region?.toLowerCase().includes(ql)
      );
      if (!matchQ) return false;
    }
    if (subjectQ) {
      const sql = subjectQ.toUpperCase();
      const common = m.common_subjects || [];
      const aSubs = (m.user_a?.subjects || []).map((s: string) => s.toUpperCase());
      const bSubs = (m.user_b?.subjects || []).map((s: string) => s.toUpperCase());
      if (!common.some((s: string) => s.toUpperCase().includes(sql)) &&
          !aSubs.some((s: string) => s.includes(sql)) &&
          !bSubs.some((s: string) => s.includes(sql))) {
        return false;
      }
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const hasExtraFilters = !!(isVerifiedFilter || registeredFrom || registeredTo);

  /* ── Export TXT ─────────────────────────────────── */
  async function exportTxt() {
    setTxtLoading(true);
    try {
      const data = await adminRealMatches({ ...buildParams(), limit: 1000 }, true);
      const rows = (data.matches || []) as any[];
      const lines = [
        'MATCH ZA KWELI — KUBADILISHANA PORTAL',
        `Tarehe: ${new Date().toLocaleDateString('sw-TZ')} | Jumla: ${rows.length}`,
        '='.repeat(110),
        `${'Score'.padEnd(8)} ${'Kad'.padEnd(25)} ${'Mtu A'.padEnd(28)} ${'Kutoka A'.padEnd(20)} ${'Mtu B'.padEnd(28)} Kutoka B`,
        '-'.repeat(110),
        ...rows.map((m: any) => {
          const a = m.user_a;
          const b = m.user_b;
          const score = `${(m.score * 100).toFixed(0)}%`.padEnd(8);
          const kad = (m.cadre_display || m.cadre_code || '—').slice(0, 25).padEnd(25);
          const nameA = (a.full_name || '—').slice(0, 28).padEnd(28);
          const fromA = (a.current_region || '—').slice(0, 20).padEnd(20);
          const nameB = (b.full_name || '—').slice(0, 28).padEnd(28);
          const fromB = b.current_region || '—';
          return `${score} ${kad} ${nameA} ${fromA} ${nameB} ${fromB}`;
        }),
        '='.repeat(110),
        `Mwisho: ${new Date().toISOString()}`,
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `match-za-kweli-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { } finally { setTxtLoading(false); }
  }

  /* ── Export PDF ─────────────────────────────────── */
  async function exportPdf() {
    setPdfLoading(true);
    try {
      const data = await adminRealMatches({ ...buildParams(), limit: 1000 }, true);
      const rows = ((data.matches || []) as any[]).map((m: any) => {
        const a = m.user_a;
        const b = m.user_b;
        const sb = scoreBadge(m.score);
        const common = (m.common_subjects || []).join(', ') || '—';
        return `<tr>
          <td><span style="font-size:8px;padding:2px 5px;border-radius:9px;font-weight:700;border:1px solid;${sb.color.includes('green') ? 'background:#dcfce7;color:#15803d;border-color:#86efac' : sb.color.includes('blue') ? 'background:#dbeafe;color:#1d4ed8;border-color:#93c5fd' : 'background:#fef9c3;color:#a16207;border-color:#fde047'}">${sb.label}</span></td>
          <td>${m.cadre_display || m.cadre_code || '—'}</td>
          <td>${a.full_name || '—'}</td>
          <td>${a.phone_primary || '—'}</td>
          <td>${a.current_region || '—'}${a.current_district ? ', ' + a.current_district : ''}</td>
          <td>${b.full_name || '—'}</td>
          <td>${b.phone_primary || '—'}</td>
          <td>${b.current_region || '—'}${b.current_district ? ', ' + b.current_district : ''}</td>
          <td>${common}</td>
        </tr>`;
      }).join('');

      const html = `<!DOCTYPE html>
<html lang="sw">
<head>
<meta charset="UTF-8">
<title>Match za Kweli — Kubadilishana Portal</title>
<style>
  @page { size: A4 landscape; margin: 1cm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, sans-serif; font-size: 8px; color: #111; margin: 0; }
  .header { margin-bottom: 10px; }
  .header h1 { font-size: 15px; color: #15803d; margin: 0 0 2px; }
  .header p { color: #6b7280; margin: 0; font-size: 9px; }
  table { width: 100%; border-collapse: collapse; }
  thead th { background: #dcfce7; color: #14532d; padding: 4px 5px; text-align: left;
             font-size: 7.5px; text-transform: uppercase; letter-spacing: 0.03em;
             border-bottom: 2px solid #86efac; }
  tbody td { padding: 3px 5px; border-bottom: 1px solid #e5e7eb; vertical-align: top; font-size: 8px; }
  tbody tr:nth-child(even) td { background: #f0fdf4; }
  .footer { margin-top: 8px; color: #9ca3af; font-size: 7px; }
</style>
</head>
<body>
<div class="header">
  <h1>&#8646; Match za Kweli — Kubadilishana Portal</h1>
  <p>Tarehe: <strong>${new Date().toLocaleDateString('sw-TZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong> &nbsp;&middot;&nbsp; Jumla ya Matches: <strong>${data.total}</strong></p>
</div>
<table>
  <thead><tr>
    <th>Usahihi</th><th>Kada</th>
    <th>Mtu A — Jina</th><th>Simu A</th><th>Kutoka A</th>
    <th>Mtu B — Jina</th><th>Simu B</th><th>Kutoka B</th>
    <th>Masomo Yanayofanana</th>
  </tr></thead>
  <tbody>${rows}</tbody>
</table>
<div class="footer">Kubadilishana Portal &middot; Chapishwa: ${new Date().toISOString()}</div>
<script>window.onload = function() { setTimeout(function() { window.print(); }, 300); };</script>
</body></html>`;

      const win = window.open('', '_blank');
      if (win) { win.document.open(); win.document.write(html); win.document.close(); }
    } catch { } finally { setPdfLoading(false); }
  }

  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* ═══ Header ═══ */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-brand-grey-900 flex items-center gap-2">
            <ArrowLeftRight size={22} className="text-green-600" />
            Match za Kweli
          </h1>
          <p className="text-brand-grey-500 text-sm mt-0.5">
            {loading ? 'Inapakia...' : `${filtered.length} ${filtered.length === 1 ? 'match' : 'matches'} zilizopatikana`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 rounded-full px-3 py-1 text-sm font-semibold">
            <Users size={14} />
            {loading ? '...' : filtered.length} matches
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
      <div className="bg-white rounded-2xl border border-brand-grey-200 p-4 space-y-3 shadow-sm">

        {/* Idara chips */}
        <div>
          <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-2">Idara — chagua kikundi</label>
          <div className="flex flex-wrap gap-1.5">
            {MAIN_AUDS_RM.map((o) => (
              <button key={o.v} type="button" onClick={() => { setAudience(o.v); setSubOpt(null); setPage(1); }}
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

        {/* Sub-idara chips */}
        {SUB_OPTS_RM[audience] && (
          <div className="pl-2 border-l-2 border-brand-blue-200 ml-1">
            <div className="text-[10px] text-brand-grey-500 mb-1 font-semibold uppercase tracking-wider">Kuchagua zaidi ↓</div>
            <div className="flex flex-wrap gap-1.5">
              {SUB_OPTS_RM[audience].map((so, i) => {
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

        {/* Search + Subject */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-grey-400" />
            <input className="input pl-9 w-full text-sm" placeholder="Tafuta kwa jina, namba, kada au mkoa..."
              value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <input className="input sm:w-36 text-sm" placeholder="Somo (mfano MATH)"
            value={subjectQ} onChange={(e) => { setSubjectQ(e.target.value.toUpperCase()); setPage(1); }} />
          {(audience || subOpt || q || subjectQ || isVerifiedFilter || registeredFrom || registeredTo) && (
            <button onClick={() => { setAudience(''); setSubOpt(null); setQ(''); setSubjectQ(''); setIsVerifiedFilter(''); setRegisteredFrom(''); setRegisteredTo(''); setPage(1); }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-grey-600 hover:text-red-600 border border-brand-grey-200 hover:border-red-300 rounded-lg px-2.5 py-1.5 transition whitespace-nowrap">
              <X size={12} /> Futa
            </button>
          )}
        </div>

        {/* Vichujio vya Ziada — collapsible */}
        <div className="border border-brand-grey-200 rounded-xl overflow-hidden">
          <button type="button" onClick={() => setShowExtraFilters(!showExtraFilters)}
            className="w-full flex items-center justify-between px-3 py-2.5 bg-brand-grey-50 hover:bg-brand-grey-100 transition text-sm font-semibold text-brand-grey-700">
            <span className="flex items-center gap-2">
              <Filter size={14} className={hasExtraFilters ? 'text-brand-blue' : 'text-brand-grey-400'} />
              Vichujio vya Ziada
              {hasExtraFilters && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brand-blue text-white font-bold">ipo</span>}
            </span>
            {showExtraFilters ? <ChevronUp size={14} className="text-brand-grey-400" /> : <ChevronDown size={14} className="text-brand-grey-400" />}
          </button>

          {showExtraFilters && (
            <div className="p-3 space-y-3 border-t border-brand-grey-200">
              {/* Tarehe */}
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
            </div>
          )}
        </div>
      </div>

      {/* ═══ Results ═══ */}
      {loading ? (
        <div className="py-8"><Spinner label={t('action.loading')} /></div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-10">
          <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-brand-grey-100 flex items-center justify-center">
            <ArrowLeftRight size={24} className="text-brand-grey-400" />
          </div>
          <p className="font-semibold text-brand-grey-700">Hakuna match iliyopatikana</p>
          <p className="text-xs text-brand-grey-400 mt-1">Watumiaji wataonekana wanapojiunga na kuchagua destinations</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {pageItems.map((m, idx) => (
              <MatchCard key={idx} match={m} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button type="button" disabled={safePage <= 1}
                onClick={() => setPage(safePage - 1)}
                className="min-w-[44px] min-h-[44px] px-3 rounded-xl border border-brand-grey-200 text-sm font-semibold text-brand-grey-700 disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition">
                ← Rudi
              </button>
              <span className="text-sm font-bold text-brand-grey-500 px-2">
                {safePage} / {totalPages}
              </span>
              <button type="button" disabled={safePage >= totalPages}
                onClick={() => setPage(safePage + 1)}
                className="min-w-[44px] min-h-[44px] px-3 rounded-xl border border-brand-grey-200 text-sm font-semibold text-brand-grey-700 disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition">
                Endelea →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ═══ MatchCard ════════════════════════════════════════════════ */
function MatchCard({ match: m }: { match: any }) {
  const a = m.user_a;
  const b = m.user_b;
  const sb = scoreBadge(m.score);

  return (
    <div className="rounded-xl bg-white border border-brand-grey-200 p-4 hover:border-green-400 hover:shadow-md transition shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={clsx('px-2 py-0.5 rounded-full text-[10px] font-bold border', sb.color)}>
            {sb.label}
          </span>
          <span className="text-xs text-brand-grey-500">
            {categoryLabel(m.category)} · {m.cadre_display || m.cadre_code || '—'}
          </span>
        </div>
        <Star size={14} className="text-yellow-500" />
      </div>

      {/* Common Subjects */}
      {m.common_subjects && m.common_subjects.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 mb-3 p-2 rounded-lg bg-green-50 border border-green-200">
          <span className="text-[10px] font-bold text-green-700">Masomo Yanayofanana:</span>
          {m.common_subjects.map((s: string) => (
            <span key={s} className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-green-600 text-white">
              {s} ✓
            </span>
          ))}
        </div>
      )}

      {/* Two users */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-start">
        <UserHalf user={a} />
        <div className="flex sm:hidden items-center gap-2 py-0.5">
          <div className="flex-1 h-px bg-green-200" />
          <div className="inline-flex items-center gap-1.5 bg-green-50 border border-green-300 rounded-full px-3 py-1 flex-shrink-0">
            <ArrowLeftRight size={13} className="text-green-600" />
            <span className="text-[10px] font-bold text-green-700 uppercase tracking-wide">Kubadilishana</span>
          </div>
          <div className="flex-1 h-px bg-green-200" />
        </div>
        <div className="hidden sm:flex flex-col items-center justify-center pt-8">
          <ArrowLeftRight size={20} className="text-green-600" />
          <span className="text-[9px] text-brand-grey-400 mt-0.5">KUBADILISHANA</span>
        </div>
        <UserHalf user={b} />
      </div>
    </div>
  );
}

function UserHalf({ user: u }: { user: any }) {
  const initials = (u.full_name || '?').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="rounded-lg bg-brand-grey-50 border border-brand-grey-200 p-3 space-y-2">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-full bg-brand-blue text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-sm font-bold text-brand-grey-900 truncate">{u.full_name}</span>
            {u.is_verified
              ? <span className="text-[9px] font-bold text-white bg-emerald-500 px-1.5 py-0.5 rounded-full flex-shrink-0">✓ PAID</span>
              : <span className="text-[9px] font-bold text-white bg-red-400 px-1.5 py-0.5 rounded-full flex-shrink-0">✗</span>}
          </div>
          <div className="text-[11px] text-brand-grey-500 truncate">{u.cadre_display || u.cadre_code || '—'}</div>
        </div>
      </div>

      <div className="text-xs space-y-1 bg-white rounded-md px-2.5 py-2 border border-brand-grey-100">
        <div className="flex items-center gap-1 text-brand-grey-600">
          <MapPin size={10} className="flex-shrink-0 text-brand-grey-400" />
          <span>Kutoka: <b className="text-brand-grey-900">{u.current_region}{u.current_district ? `, ${u.current_district}` : ''}</b></span>
        </div>
        <div className="flex items-center gap-1 text-brand-blue font-semibold">
          <ArrowLeftRight size={10} className="flex-shrink-0" />
          <span>Anataka: <b>{u.destinations?.join(', ') || '—'}</b></span>
        </div>
      </div>

      {u.subjects && u.subjects.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {u.subjects.map((s: string) => (
            <span key={s} className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-brand-blue-50 text-brand-blue-700 border border-brand-blue/10">
              {s}
            </span>
          ))}
        </div>
      )}

      {u.phone_primary && (
        <a href={`tel:${u.phone_primary}`}
          className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white border border-brand-grey-200 text-[11px] font-semibold text-brand-grey-900 hover:border-green-400 transition w-full justify-center">
          <Phone size={10} /> {u.phone_primary}
        </a>
      )}
    </div>
  );
}
