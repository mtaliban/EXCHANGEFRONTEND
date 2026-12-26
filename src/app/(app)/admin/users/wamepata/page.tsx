'use client';

import { useEffect, useState } from 'react';
import { getAdminWamepata, adminResetAmepata } from '@/lib/api';
import { CheckCircle2, Loader2, Users, FileText, Copy, Check, RotateCcw } from 'lucide-react';

function copyToClipboard(text: string, done: () => void) {
  const d = () => done();
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(d).catch(() => copyFallback(text, d));
  } else {
    copyFallback(text, d);
  }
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

function PhoneCell({ phone }: { phone: string | undefined }) {
  const [copied, setCopied] = useState(false);
  if (!phone) return <td className="px-4 py-3 text-brand-grey-400 text-xs">—</td>;
  function handleCopy() {
    copyToClipboard(phone as string, () => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }
  return (
    <td className="px-4 py-3">
      <button type="button" onClick={handleCopy}
        className={`inline-flex items-center gap-1 font-mono text-xs px-2 py-1 rounded border transition ${
          copied ? 'bg-green-50 border-green-400 text-green-700' : 'bg-white border-brand-grey-200 text-brand-grey-700 hover:border-green-400'
        }`}>
        {copied ? <Check size={10} /> : <Copy size={10} />}
        {copied ? 'Imenakiliwa!' : phone}
      </button>
    </td>
  );
}

function catLabel(c: string) {
  if (c === 'health') return 'Afya';
  if (c === 'education') return 'Elimu';
  if (c === 'tcu') return 'TCU';
  if (c === 'nactvet') return 'NACTVET';
  if (c === 'veta') return 'VETA';
  if (c === 'kilimo') return 'Kilimo';
  if (c === 'watumishi_wa_umma') return 'Utawala';
  return c || '—';
}

export default function WamepataPage() {
  const [data, setData] = useState<{ total: number; users: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [txtLoading, setTxtLoading] = useState(false);
  const [resetting, setResetting] = useState<string | null>(null);

  async function resetOne(userId: string) {
    setResetting(userId);
    try {
      await adminResetAmepata([userId]);
      setData((prev) => prev ? { ...prev, total: prev.total - 1, users: prev.users.filter((u) => u.user_id !== userId) } : prev);
    } finally { setResetting(null); }
  }

  async function resetAll() {
    if (!confirm(`Rudisha watu ${data?.total} wote kuwa hawajapata?`)) return;
    setResetting('all');
    try {
      await adminResetAmepata([]);
      setData({ total: 0, users: [] });
    } finally { setResetting(null); }
  }

  useEffect(() => {
    setLoading(true);
    getAdminWamepata({ limit: 500, category: categoryFilter || undefined })
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [categoryFilter]);

  const rows = data?.users || [];

  /* ── Export TXT ─────────────────────────────────── */
  async function exportTxt() {
    setTxtLoading(true);
    try {
      const lines = [
        'WALIOPATA MWENZI — KUBADILISHANA PORTAL',
        `Tarehe: ${new Date().toLocaleDateString('sw-TZ')} | Jumla: ${data?.total ?? rows.length}`,
        '='.repeat(110),
        `${'Jina'.padEnd(32)} ${'Simu'.padEnd(16)} ${'Idara/Kada'.padEnd(28)} ${'Kituo Sasa'.padEnd(22)} Anataka`,
        '-'.repeat(110),
        ...rows.map((u: any) => {
          const name = (u.full_name || '—').slice(0, 32).padEnd(32);
          const phone = (u.phone_primary || '—').padEnd(16);
          const kad = `${catLabel(u.category)}/${u.cadre_display || u.cadre_code || '—'}`.slice(0, 28).padEnd(28);
          const loc = [u.facility_name, u.district_name, u.region_name].filter(Boolean).join(', ').slice(0, 22).padEnd(22);
          const dest = u.destinations?.join(' / ') || '—';
          return `${name} ${phone} ${kad} ${loc} ${dest}`;
        }),
        '='.repeat(110),
        `Mwisho: ${new Date().toISOString()}`,
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `waliopata-mwenzi-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
    } finally { setTxtLoading(false); }
  }

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-grey-900 flex items-center gap-2">
            <CheckCircle2 size={22} className="text-green-600" />
            Waliopata Mwenzi
          </h1>
          <p className="text-sm text-brand-grey-500 mt-1">
            Watumiaji wote ambao wamepata mwenzi wa kubadilishana
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {data && (
            <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 rounded-full px-3 py-1 text-sm font-semibold">
              <Users size={14} /> {data.total} watu
            </span>
          )}
          <button onClick={exportTxt} disabled={txtLoading || !rows.length}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-grey-100 text-brand-grey-700 hover:bg-brand-grey-200 disabled:opacity-40 transition">
            {txtLoading ? <Loader2 size={12} className="animate-spin" /> : <FileText size={12} />}
            Pakua TXT
          </button>
          <button onClick={resetAll} disabled={resetting === 'all' || !rows.length}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 disabled:opacity-40 transition">
            {resetting === 'all' ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
            Rudisha Wote Hawajapata
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {['', 'health', 'education', 'tcu', 'nactvet', 'veta', 'kilimo', 'watumishi_wa_umma'].map((c) => (
          <button
            key={c}
            onClick={() => setCategoryFilter(c)}
            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
              categoryFilter === c
                ? 'bg-brand-blue text-white border-brand-blue'
                : 'bg-white text-brand-grey-600 border-brand-grey-200 hover:border-brand-blue'
            }`}
          >
            {c ? catLabel(c) : 'Wote'}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={28} className="animate-spin text-brand-blue" />
        </div>
      )}

      {!loading && data && (
        <div className="bg-white rounded-2xl border border-brand-grey-200 overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-brand-grey-50 text-brand-grey-600 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3 text-left">Jina</th>
                <th className="px-4 py-3 text-left">Simu</th>
                <th className="px-4 py-3 text-left">Idara / Kada</th>
                <th className="px-4 py-3 text-left">Kituo (Sasa)</th>
                <th className="px-4 py-3 text-left">Anataka Kwenda</th>
                <th className="px-4 py-3 text-left">Daraja</th>
                <th className="px-4 py-3 text-left">Amelipa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-grey-100">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-brand-grey-400">
                    Hakuna watumiaji walioweka &quot;amepata&quot; bado.
                  </td>
                </tr>
              )}
              {rows.map((u: any) => (
                <tr key={u.user_id} className="hover:bg-brand-grey-50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-brand-grey-900">{u.full_name}</td>
                  <PhoneCell phone={u.phone_primary} />
                  <td className="px-4 py-3">
                    <span className="text-xs bg-brand-grey-100 text-brand-grey-700 rounded px-1.5 py-0.5">{catLabel(u.category)}</span>
                    {u.cadre_display && <span className="ml-1 text-brand-grey-500">{u.cadre_display}</span>}
                  </td>
                  <td className="px-4 py-3 text-brand-grey-600">
                    {[u.facility_name, u.district_name, u.region_name].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td className="px-4 py-3 text-brand-grey-600">
                    {u.destinations?.join(', ') || '—'}
                  </td>
                  <td className="px-4 py-3 text-brand-grey-600">{u.salary_grade || '—'}</td>
                  <td className="px-4 py-3">
                    {u.is_verified ? (
                      <span className="inline-flex items-center gap-1 text-green-600 text-xs font-semibold">
                        <CheckCircle2 size={12} /> Ndiyo
                      </span>
                    ) : (
                      <span className="text-brand-grey-400 text-xs">Hapana</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => resetOne(u.user_id)} disabled={resetting === u.user_id}
                      className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 font-semibold border border-orange-200 hover:bg-orange-100 disabled:opacity-40 transition">
                      {resetting === u.user_id ? <Loader2 size={10} className="animate-spin" /> : <RotateCcw size={10} />}
                      Rudisha
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
