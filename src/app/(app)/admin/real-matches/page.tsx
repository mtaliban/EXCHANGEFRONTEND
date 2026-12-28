'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { adminRealMatches, getRegions, Region, District } from '@/lib/api';
import { getDistrictsByRegion } from '@/lib/tzDistricts';
import { useT } from '@/lib/i18n';
import Spinner from '@/components/Spinner';
import {
  ArrowLeftRight, MapPin, Star, Search, X, Filter, Calendar,
  ChevronDown, ChevronUp, FileText, Loader2, Users, Copy, Check,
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

  const [regionId, setRegionId] = useState<number | ''>('');
  const [districtId, setDistrictId] = useState<number | ''>('');
  const [regions, setRegions] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);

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
    if (regionId) params.region_id = regionId;
    if (districtId) params.district_id = districtId;
    return params;
  }

  useEffect(() => { getRegions().then(setRegions).catch(() => {}); }, []);
  useEffect(() => {
    if (regionId) {
      setDistricts(getDistrictsByRegion(regionId as number) as District[]);
    } else {
      setDistricts([]);
      setDistrictId('');
    }
  }, [regionId]);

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
  }, [audience, subOpt, isVerifiedFilter, registeredFrom, registeredTo, regionId, districtId]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { load(); setPage(1); }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audience, subOpt, isVerifiedFilter, registeredFrom, registeredTo, regionId, districtId]);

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

  const hasExtraFilters = !!(isVerifiedFilter || registeredFrom || registeredTo || regionId || districtId);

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
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 300);
    } catch { } finally { setTxtLoading(false); }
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
          {(audience || subOpt || q || subjectQ || isVerifiedFilter || registeredFrom || registeredTo || regionId || districtId) && (
            <button onClick={() => { setAudience(''); setSubOpt(null); setQ(''); setSubjectQ(''); setIsVerifiedFilter(''); setRegisteredFrom(''); setRegisteredTo(''); setRegionId(''); setDistrictId(''); setPage(1); }}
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
              {/* Mkoa / Wilaya */}
              <div>
                <label className="text-[11px] font-semibold text-brand-grey-500 uppercase tracking-wider flex items-center gap-1 mb-1">
                  <MapPin size={12} /> Mkoa wa Kituo (Sasa)
                </label>
                <select className="input text-sm w-full" value={regionId}
                  onChange={(e) => { setRegionId(e.target.value ? Number(e.target.value) : ''); setDistrictId(''); setPage(1); }}>
                  <option value="">— Mikoa Yote —</option>
                  {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
                {regionId && districts.length > 0 && (
                  <select className="input text-sm w-full mt-2" value={districtId}
                    onChange={(e) => { setDistrictId(e.target.value ? Number(e.target.value) : ''); setPage(1); }}>
                    <option value="">— Wilaya Zote —</option>
                    {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                )}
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

function fallback(text: string, done: () => void) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.appendChild(ta);
  ta.focus(); ta.select();
  try { document.execCommand('copy'); done(); } catch {}
  document.body.removeChild(ta);
}

const EDU_LABELS: Record<string, string> = {
  certificate: 'Cheti', diploma: 'Diploma', degree: 'Shahada',
  masters: 'Masters', phd: 'PhD', primary: 'Msingi', secondary: 'Sekondari',
};

function UserHalf({ user: u }: { user: any }) {
  const initials = (u.full_name || '?').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
  const [copied, setCopied] = useState(false);
  const isEdu = u.category === 'education';
  const isHealth = u.category === 'health';

  function copyPhone() {
    if (!u.phone_primary) return;
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2000); };
    if (navigator.clipboard) {
      navigator.clipboard.writeText(u.phone_primary).then(done).catch(() => fallback(u.phone_primary, done));
    } else {
      fallback(u.phone_primary, done);
    }
  }

  const destsDisplay = (u.destinations_full || u.destinations?.map((r: string) => ({ region_name: r })) || []) as any[];

  return (
    <div className="rounded-lg bg-brand-grey-50 border border-brand-grey-200 p-3 space-y-2">
      {/* Jina + malipo */}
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
            {u.online && <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full flex-shrink-0">● Online</span>}
          </div>
          <div className="text-[11px] text-brand-grey-500 truncate">{u.cadre_display || u.cadre_code || '—'}</div>
        </div>
      </div>

      {/* Kituo cha sasa */}
      <div className="text-xs space-y-1 bg-white rounded-md px-2.5 py-2 border border-brand-grey-100">
        <div className="flex items-start gap-1 text-brand-grey-600">
          <MapPin size={10} className="flex-shrink-0 text-brand-grey-400 mt-0.5" />
          <div>
            <span className="text-brand-grey-500">Kutoka: </span>
            <b className="text-brand-grey-900">{u.current_region || '—'}{u.current_district ? `, ${u.current_district}` : ''}</b>
            {(isHealth || !isEdu) && u.current_facility && (
              <div className="text-[10px] text-brand-grey-400 mt-0.5">{u.current_facility}</div>
            )}
          </div>
        </div>
        <div className="flex items-start gap-1 text-brand-blue">
          <ArrowLeftRight size={10} className="flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-brand-grey-500">Anataka: </span>
            {destsDisplay.length === 0 ? <b>—</b> : (
              <span className="font-semibold">
                {destsDisplay.map((d: any, i: number) => (
                  <span key={i}>
                    {i > 0 && <span className="text-brand-grey-300 mx-0.5">·</span>}
                    <b>{d.region_name}</b>
                    {d.district_name && <span className="text-brand-grey-400 font-normal"> {d.district_name}</span>}
                    {d.facility_name && <span className="text-brand-grey-400 font-normal"> ({d.facility_name})</span>}
                  </span>
                ))}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Taarifa za kazi */}
      <div className="text-[10px] text-brand-grey-500 space-y-0.5 bg-white rounded-md px-2.5 py-2 border border-brand-grey-100">
        {u.salary_grade && <div><span className="text-brand-grey-400">Ngazi: </span><b className="text-brand-grey-700">{u.salary_grade}</b></div>}
        {u.education_level && <div><span className="text-brand-grey-400">Elimu: </span><b className="text-brand-grey-700">{EDU_LABELS[u.education_level] || u.education_level}</b></div>}
        {u.years_of_service != null && <div><span className="text-brand-grey-400">Miaka ya kazi: </span><b className="text-brand-grey-700">{u.years_of_service >= 3 ? '3+' : u.years_of_service}</b></div>}
        <div>
          <span className="text-brand-grey-400">Hali: </span>
          <b className={u.has_match === 'amepata' ? 'text-emerald-600' : 'text-amber-600'}>
            {u.has_match === 'amepata' ? '✓ Amepata' : '✗ Hajapata'}
          </b>
        </div>
      </div>

      {/* Masomo */}
      {u.subjects && u.subjects.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {u.subjects.map((s: string) => (
            <span key={s} className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-brand-blue-50 text-brand-blue-700 border border-brand-blue/10">
              {s}
            </span>
          ))}
        </div>
      )}

      {/* Simu */}
      {u.phone_primary && (
        <button type="button" onClick={copyPhone}
          className={clsx(
            'inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition w-full justify-center',
            copied
              ? 'bg-green-50 border-green-400 text-green-700'
              : 'bg-white border-brand-grey-200 text-brand-grey-900 hover:border-green-400'
          )}>
          {copied ? <Check size={10} /> : <Copy size={10} />}
          {copied ? 'Imenakiliwa!' : u.phone_primary}
        </button>
      )}
      {u.phone_alt && (
        <div className="text-[10px] text-brand-grey-500 text-center">Simu 2: {u.phone_alt}</div>
      )}
    </div>
  );
}
