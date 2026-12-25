'use client';

import { useEffect, useState } from 'react';
import { getAdminWamepata } from '@/lib/api';
import { CheckCircle2, Loader2, Users, FileText, Download } from 'lucide-react';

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
  const [pdfLoading, setPdfLoading] = useState(false);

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
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally { setTxtLoading(false); }
  }

  /* ── Export PDF ─────────────────────────────────── */
  async function exportPdf() {
    setPdfLoading(true);
    try {
      const tableRows = rows.map((u: any) => {
        const loc = [u.facility_name, u.district_name, u.region_name].filter(Boolean).join(', ') || '—';
        const dest = u.destinations?.join(', ') || '—';
        const paid = u.is_verified
          ? '<span style="color:#166534;font-weight:700">✓ Amelipa</span>'
          : '<span style="color:#9ca3af">—</span>';
        return `<tr>
          <td>${u.full_name || '—'}</td>
          <td style="font-family:monospace;font-size:11px">${u.phone_primary || '—'}</td>
          <td><span class="chip">${catLabel(u.category)}</span>${u.cadre_display ? `<br><span style="font-size:10px;color:#6b7280">${u.cadre_display}</span>` : ''}</td>
          <td>${loc}</td>
          <td>${dest}</td>
          <td style="font-size:11px">${u.salary_grade || '—'}</td>
          <td>${paid}</td>
        </tr>`;
      }).join('');

      const html = `<!DOCTYPE html>
<html lang="sw">
<head>
<meta charset="UTF-8">
<title>Waliopata Mwenzi — Kubadilishana Portal</title>
<style>
  @page { size: A4 landscape; margin: 1.5cm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, sans-serif; font-size: 10px; color: #111; margin: 0; }
  .header { margin-bottom: 14px; }
  .header h1 { font-size: 18px; color: #166534; margin: 0 0 4px; }
  .header p { color: #6b7280; margin: 0; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; }
  thead th { background: #dcfce7; color: #14532d; padding: 7px 9px; text-align: left;
    font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 2px solid #86efac; }
  tbody td { padding: 6px 9px; border-bottom: 1px solid #f0fdf4; vertical-align: top; font-size: 11px; }
  tbody tr:nth-child(even) { background: #f0fdf4; }
  .chip { display:inline-block; padding:2px 7px; border-radius:10px;
    background:#dcfce7; color:#15803d; border:1px solid #86efac; font-size:9px; font-weight:700; }
  .footer { margin-top: 12px; color: #9ca3af; font-size: 9px; }
</style>
</head>
<body>
<div class="header">
  <h1>✓ Waliopata Mwenzi wa Kubadilishana</h1>
  <p>Tarehe: ${new Date().toLocaleDateString('sw-TZ')} &nbsp;|&nbsp; Jumla: ${data?.total ?? rows.length} watu${categoryFilter ? ' &nbsp;|&nbsp; Idara: ' + catLabel(categoryFilter) : ''}</p>
</div>
<table>
  <thead>
    <tr>
      <th style="width:18%">Jina</th>
      <th style="width:13%">Simu</th>
      <th style="width:16%">Idara / Kada</th>
      <th style="width:18%">Kituo Sasa</th>
      <th style="width:18%">Anataka Kwenda</th>
      <th style="width:8%">Daraja</th>
      <th style="width:9%">Amelipa</th>
    </tr>
  </thead>
  <tbody>${tableRows}</tbody>
</table>
<div class="footer">Kubadilishana Portal · ${new Date().toISOString()}</div>
</body>
</html>`;

      const w = window.open('', '_blank', 'width=900,height=650');
      if (!w) return;
      w.document.write(html);
      w.document.close();
      w.onload = () => setTimeout(() => { w.print(); setPdfLoading(false); }, 400);
    } catch { setPdfLoading(false); }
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
          <button onClick={exportPdf} disabled={pdfLoading || !rows.length}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-600 text-white hover:bg-green-700 disabled:opacity-40 transition">
            {pdfLoading ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
            Pakua PDF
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
                  <td className="px-4 py-3 text-brand-grey-600 font-mono text-xs">{u.phone_primary}</td>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
