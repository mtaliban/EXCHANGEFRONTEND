'use client';

import { useEffect, useState } from 'react';
import { getAdminWamepata } from '@/lib/api';
import { CheckCircle2, Loader2, Users } from 'lucide-react';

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

  useEffect(() => {
    setLoading(true);
    getAdminWamepata({ limit: 500, category: categoryFilter || undefined })
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [categoryFilter]);

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-grey-900 flex items-center gap-2">
            <CheckCircle2 size={22} className="text-green-600" />
            Waliopata Mtu wa Kubadilishana
          </h1>
          <p className="text-sm text-brand-grey-500 mt-1">
            Watumiaji wote walioweka hali yao kuwa &quot;Nimepata mtu&quot;.
          </p>
        </div>
        {data && (
          <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 rounded-full px-3 py-1 text-sm font-semibold">
            <Users size={14} /> Jumla: {data.total}
          </span>
        )}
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
              {data.users.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-brand-grey-400">
                    Hakuna watumiaji walioweka &quot;amepata&quot; bado.
                  </td>
                </tr>
              )}
              {data.users.map((u: any) => (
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
