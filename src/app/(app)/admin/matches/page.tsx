'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { adminIncoming, getRegions, getDistricts } from '@/lib/api';
import { useT } from '@/lib/i18n';
import Spinner from '@/components/Spinner';
import {
  Search, Phone, ArrowLeftRight, MapPin, Filter, Calendar,
  ChevronDown, ChevronUp, Download, FileText, Loader2, Users, X,
} from 'lucide-react';
import clsx from 'clsx';

/* ── Types ───────────────────────────────────────── */
type SubOptWW =
  | { type: 'sector'; value: string; label: string }
  | { type: 'cadres'; values: string[]; label: string };

/* ── MAIN_AUDS — kama matangazo page ──────────────── */
const MAIN_AUDS_WW = [
  { v: '', label: 'Zote' },
  { v: 'health', label: 'Afya' },
  { v: 'education', label: 'Elimu (Msingi/Sek)' },
  { v: 'tcu', label: 'TCU' },
  { v: 'nactvet', label: 'NACTVET' },
  { v: 'veta', label: 'VETA' },
  { v: 'kilimo', label: 'Kilimo & Ufugaji' },
  { v: 'watumishi_wa_umma', label: 'Watumishi wa Umma' },
];

const SUB_OPTS_WW: Record<string, SubOptWW[]> = {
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
  const f = MAIN_AUDS_WW.find((a) => a.v === cat);
  return f ? f.label : cat || '—';
}

function cadreLabel(code: string): string {
  return code || '—';
}

/* ── Main page ─────────────────────────────────────────────────── */
export default function AdminMatchesPage() {
  const t = useT();
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [txtLoading, setTxtLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const [regionId, setRegionId] = useState<number | ''>('');
  const [districtId, setDistrictId] = useState<number | ''>('');
  const [districts, setDistricts] = useState<any[]>([]);
  const [audience, setAudience] = useState('');
  const [subOpt, setSubOpt] = useState<SubOptWW | null>(null);
  const [q, setQ] = useState('');
  const [sourceRegionId, setSourceRegionId] = useState<number | ''>('');
  const [isVerifiedFilter, setIsVerifiedFilter] = useState('');
  const [registeredFrom, setRegisteredFrom] = useState('');
  const [registeredTo, setRegisteredTo] = useState('');
  const [showExtraFilters, setShowExtraFilters] = useState(false);
  const [regions, setRegions] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { getRegions().then(setRegions).catch(() => {}); }, []);
  useEffect(() => {
    setDistrictId('');
    setDistricts([]);
    if (regionId) getDistricts(Number(regionId)).then(setDistricts).catch(() => {});
  }, [regionId]);

  function buildParams(allData = false) {
    if (!regionId) return null;
    const params: any = { region_id: regionId, limit: allData ? 1000 : 500 };
    if (audience) params.category = audience;
    if (subOpt?.type === 'sector' && (subOpt as any).value) {
      params.employment_sector_filter = (subOpt as any).value;
    } else if (subOpt?.type === 'cadres' && (subOpt as any).values?.length > 0) {
      params.cadre_codes_filter = (subOpt as any).values.join(',');
    }
    if (sourceRegionId) params.source_region_id = sourceRegionId;
    if (districtId) params.destination_district_id = districtId;
    if (isVerifiedFilter !== '') params.is_verified_filter = isVerifiedFilter === 'true';
    if (registeredFrom) params.registered_from = registeredFrom;
    if (registeredTo) params.registered_to = registeredTo;
    if (q.trim()) params.q = q.trim();
    return params;
  }

  const load = useCallback(async () => {
    if (!regionId) { setUsers([]); setTotal(0); setLoading(false); return; }
    setLoading(true);
    try {
      const params = buildParams();
      if (!params) { setUsers([]); setTotal(0); setLoading(false); return; }
      const data = await adminIncoming(params, true);
      setUsers(data.users || []);
      setTotal(data.total || 0);
    } catch { setUsers([]); setTotal(0); }
    finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionId, districtId, audience, subOpt, sourceRegionId, isVerifiedFilter, registeredFrom, registeredTo]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { load(); setPage(1); }, q ? 350 : 0);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionId, districtId, audience, subOpt, q, sourceRegionId, isVerifiedFilter, registeredFrom, registeredTo]);

  const totalPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = users.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const regionName = regions.find((r) => r.id === regionId)?.name || '';
  const hasExtraFilters = !!(sourceRegionId || isVerifiedFilter || registeredFrom || registeredTo);

  /* ── Export TXT ─────────────────────────────────── */
  async function exportTxt() {
    if (!regionId) return;
    setTxtLoading(true);
    try {
      const params = buildParams(true);
      if (!params) return;
      const data = await adminIncoming(params, true);
      const rows = data.users || [];
      const lines = [
        `WANAOHAMIA ${regionName.toUpperCase()} — KUBADILISHANA PORTAL`,
        `Tarehe: ${new Date().toLocaleDateString('sw-TZ')} | Jumla: ${data.total}`,
        '='.repeat(100),
        `${'Jina'.padEnd(30)} ${'Simu'.padEnd(16)} ${'Kada'.padEnd(25)} ${'Kutoka'.padEnd(20)} Anataka`,
        '-'.repeat(100),
        ...rows.map((u: any) => {
          const name = (u.full_name || '—').slice(0, 30).padEnd(30);
          const phone = (u.phone_primary || '—').padEnd(16);
          const kad = (u.cadre_display || u.cadre_code || '—').slice(0, 25).padEnd(25);
          const from = `${u.current_region || ''}${u.current_district ? ', ' + u.current_district : ''}`.slice(0, 20).padEnd(20);
          const dest = u.destination_region || regionName;
          return `${name} ${phone} ${kad} ${from} ${dest}`;
        }),
        '='.repeat(100),
        `Mwisho: ${new Date().toISOString()}`,
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wanaohamia-${regionName.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { } finally { setTxtLoading(false); }
  }

  /* ── Export PDF ─────────────────────────────────── */
  async function exportPdf() {
    if (!regionId) return;
    setPdfLoading(true);
    try {
      const params = buildParams(true);
      if (!params) return;
      const data = await adminIncoming(params, true);
      const rows = (data.users || []).map((u: any) => {
        const from = [u.current_region, u.current_district].filter(Boolean).join(', ') || '—';
        const verified = u.is_verified
          ? '<span style="color:#166534">✓ Amelipa</span>'
          : '<span style="color:#dc2626">✗</span>';
        const subs = (u.subjects || []).slice(0, 4).join(', ') || '—';
        return `<tr>
          <td>${u.full_name || '—'}</td>
          <td>${u.phone_primary || '—'}</td>
          <td><span style="font-size:8px;padding:2px 5px;border-radius:9px;background:#dbeafe;color:#1e3a8a;border:1px solid #93c5fd">${categoryLabel(u.category)}</span></td>
          <td>${u.cadre_display || u.cadre_code || '—'}</td>
          <td>${from}</td>
          <td>${u.destination_region || regionName}${u.destination_district ? ', ' + u.destination_district : ''}</td>
          <td>${subs}</td>
          <td>${verified}</td>
        </tr>`;
      }).join('');

      const html = `<!DOCTYPE html>
<html lang="sw">
<head>
<meta charset="UTF-8">
<title>Wanaohamia ${regionName} — Kubadilishana Portal</title>
<style>
  @page { size: A4 landscape; margin: 1.2cm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, sans-serif; font-size: 9px; color: #111; margin: 0; }
  .header { margin-bottom: 12px; }
  .header h1 { font-size: 16px; color: #1e40af; margin: 0 0 3px; }
  .header p { color: #6b7280; margin: 0; }
  table { width: 100%; border-collapse: collapse; }
  thead th { background: #dbeafe; color: #1e3a8a; padding: 5px 7px; text-align: left;
             font-size: 8px; text-transform: uppercase; letter-spacing: 0.03em;
             border-bottom: 2px solid #93c5fd; }
  tbody td { padding: 4px 7px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  tbody tr:nth-child(even) td { background: #f8faff; }
  .footer { margin-top: 10px; color: #9ca3af; font-size: 7.5px; }
</style>
</head>
<body>
<div class="header">
  <h1>&#8646; Wanaohamia ${regionName}</h1>
  <p>Tarehe: <strong>${new Date().toLocaleDateString('sw-TZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong> &nbsp;&middot;&nbsp; Jumla: <strong>${data.total}</strong></p>
</div>
<table>
  <thead><tr>
    <th>Jina</th><th>Simu</th><th>Idara</th><th>Kada</th>
    <th>Kutoka</th><th>Anataka Kuja</th><th>Masomo</th><th>Amelipa</th>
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
            <ArrowLeftRight size={22} className="text-brand-blue" />
            Wanaohamia Mkoa
          </h1>
          <p className="text-brand-grey-500 text-sm mt-0.5">
            {regionId
              ? `${total} ${total === 1 ? 'mtu' : 'watu'} wanataka kuhamia ${regionName}`
              : 'Chagua mkoa kuona watu wanaohamia'}
          </p>
        </div>
        {regionId && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-brand-blue-50 text-brand-blue border border-brand-blue-200 rounded-full px-3 py-1 text-sm font-semibold">
              <Users size={14} /> {loading ? '...' : total} watu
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
        )}
      </div>

      {/* ═══ Mkoa wa Lengo selector ═══ */}
      <div className="bg-white rounded-2xl border border-brand-grey-200 p-4 shadow-sm">
        <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-2">Mkoa wa Lengo (Anataka Kuja)</label>
        <select className="input w-full sm:w-72" value={regionId} onChange={(e) => {
          setRegionId(e.target.value ? Number(e.target.value) : '');
          setPage(1);
        }}>
          <option value="">— Chagua Mkoa wa Lengo —</option>
          {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        {regionId && districts.length > 0 && (
          <select className="input mt-2" value={districtId}
            onChange={(e) => { setDistrictId(e.target.value ? Number(e.target.value) : ''); setPage(1); }}>
            <option value="">— Wilaya Zote —</option>
            {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
      </div>

      {/* ═══ Vichujio — kama matangazo ═══ */}
      <div className="bg-white rounded-2xl border border-brand-grey-200 p-4 space-y-3 shadow-sm">

        {/* Idara chips */}
        <div>
          <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-2">Idara — chagua kikundi</label>
          <div className="flex flex-wrap gap-1.5">
            {MAIN_AUDS_WW.map((o) => (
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
        {SUB_OPTS_WW[audience] && (
          <div className="pl-2 border-l-2 border-brand-blue-200 ml-1">
            <div className="text-[10px] text-brand-grey-500 mb-1 font-semibold uppercase tracking-wider">Kuchagua zaidi ↓</div>
            <div className="flex flex-wrap gap-1.5">
              {SUB_OPTS_WW[audience].map((so, i) => {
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
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-grey-400" />
            <input className="input pl-9 w-full text-sm" placeholder="Tafuta kwa jina, namba ya simu, kada au wilaya..."
              value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          {(audience || subOpt || q || hasExtraFilters) && (
            <button onClick={() => { setAudience(''); setSubOpt(null); setQ(''); setSourceRegionId(''); setIsVerifiedFilter(''); setRegisteredFrom(''); setRegisteredTo(''); setPage(1); }}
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
              {/* Kutoka Mkoa */}
              <div>
                <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider block mb-1">Kutoka Mkoa</label>
                <select className="input w-full" value={sourceRegionId} onChange={(e) => { setSourceRegionId(e.target.value ? Number(e.target.value) : ''); setPage(1); }}>
                  <option value="">Mikoa yote</option>
                  {regions.map((r) => <option key={r.id} value={r.id}>Kutoka: {r.name}</option>)}
                </select>
              </div>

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
      ) : !regionId ? (
        <div className="card text-center py-10">
          <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-brand-grey-100 flex items-center justify-center">
            <ArrowLeftRight size={24} className="text-brand-grey-400" />
          </div>
          <p className="font-semibold text-brand-grey-700">Chagua mkoa wa lengo kuona watu wanaohamia</p>
          <p className="text-xs text-brand-grey-400 mt-1">Mtu yeyote wa Tanzania anayetaka kuja mkoa huu ataonekana hapa</p>
        </div>
      ) : users.length === 0 ? (
        <div className="card text-center py-10">
          <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-brand-grey-100 flex items-center justify-center">
            <ArrowLeftRight size={24} className="text-brand-grey-400" />
          </div>
          <p className="font-semibold text-brand-grey-700">Hakuna mtu anaetaka kuhamia {regionName}</p>
          <p className="text-xs text-brand-grey-400 mt-1">Wataonekana mtu anapojiunga na kuchagua mkoa huu kama lengo</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pageItems.map((u) => (
              <UserCard key={u._id} user={u} destRegion={regionName} />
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

/* ═══ UserCard ══════════════════════════════════════════════════ */
function UserCard({ user: u, destRegion }: { user: any; destRegion: string }) {
  const initials = (u.full_name || '?').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="rounded-xl bg-white border border-brand-grey-200 p-4 flex flex-col gap-3 hover:border-brand-blue hover:shadow-md transition shadow-sm">
      <div className="flex items-center gap-3">
        <div className="relative flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-brand-blue-50 border border-brand-blue-200 text-brand-blue-700 flex items-center justify-center text-sm font-bold">
            {initials}
          </div>
          {u.online && (
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-white" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-sm font-bold text-brand-grey-900 truncate">{u.full_name}</span>
            {u.is_verified ? (
              <span className="text-[9px] font-bold text-white bg-emerald-500 px-1.5 py-0.5 rounded-full">✓ PAID</span>
            ) : (
              <span className="text-[9px] font-bold text-white bg-red-400 px-1.5 py-0.5 rounded-full">✗</span>
            )}
          </div>
          <div className="text-xs text-brand-grey-500 truncate mt-0.5">
            <span className="font-semibold text-brand-blue">{categoryLabel(u.category)}</span> · {u.cadre_display || cadreLabel(u.cadre_code)}
          </div>
        </div>
      </div>

      <div className="bg-brand-blue-50 border border-brand-blue-100 rounded-xl px-2.5 py-2 text-xs space-y-1.5">
        <div className="flex items-center gap-1 text-brand-grey-700">
          <MapPin size={10} className="flex-shrink-0 text-brand-grey-400" />
          <span>Kutoka: <b className="text-brand-grey-900">{u.current_region}{u.current_district ? `, ${u.current_district}` : ''}</b></span>
        </div>
        <div className="flex items-center gap-1 text-brand-blue font-bold">
          <ArrowLeftRight size={10} className="flex-shrink-0" />
          <span>Anataka Kuja: <b>{destRegion}</b>{u.destination_district ? `, ${u.destination_district}` : ''}</span>
        </div>
      </div>

      {u.years_of_service && (
        <div className="text-[11px] text-brand-grey-500 font-medium">
          Miaka ya kazi: {u.years_of_service === 3 ? '3+ (miaka 3 au zaidi)' : `${u.years_of_service} ${u.years_of_service === 1 ? 'mwaka' : 'miaka'}`}
        </div>
      )}

      {u.subjects?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {u.subjects.slice(0, 5).map((s: string) => (
            <span key={s} className="px-2 py-0.5 rounded-full bg-brand-blue-50 text-brand-blue-700 text-[11px] font-semibold border border-brand-blue/10">{s}</span>
          ))}
          {u.subjects.length > 5 && <span className="text-brand-grey-400 text-xs">+{u.subjects.length - 5}</span>}
        </div>
      )}

      {u.phone_primary && (
        <a href={`tel:${u.phone_primary}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-brand-grey-200 text-xs font-semibold text-brand-grey-900 hover:border-brand-blue transition w-full justify-center mt-auto">
          <Phone size={12} /> {u.phone_primary}
        </a>
      )}
    </div>
  );
}
