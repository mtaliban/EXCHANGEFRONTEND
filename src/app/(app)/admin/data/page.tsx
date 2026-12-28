'use client';

import { useEffect, useRef, useState } from 'react';
import {
  adminListDepartments, adminAddDepartment, adminUpdateDepartment, adminDeleteDepartment,
  adminListSubjects, adminAddSubject, adminUpdateSubject, adminDeleteSubject,
  adminListCadres, adminAddCadre, adminUpdateCadre, adminDeleteCadre,
  adminListRegions, adminAddRegion, adminUpdateRegion, adminDeleteRegion,
  adminListDistricts, adminAddDistrict, adminUpdateDistrict, adminDeleteDistrict,
  adminListFacilities, adminAddFacility, adminUpdateFacility, adminDeleteFacility,
  adminListSalaryGrades, adminAddSalaryGrade, adminUpdateSalaryGrade, adminDeleteSalaryGrade,
  adminListHigherEdInstitutions, adminAddHigherEdInstitution, adminUpdateHigherEdInstitution, adminDeleteHigherEdInstitution,
  adminUsers,
} from '@/lib/api';
import { API_URL } from '@/lib/config';
import { useT } from '@/lib/i18n';
import { askConfirm } from '@/components/confirm';
import Spinner from '@/components/Spinner';
import { emitDataChanged } from '@/lib/api';
import { Eye, Pencil, Trash2, UserX, Database } from 'lucide-react';
import { TCU, NACTVET, VETA, getInstByMkoa, MIKOA_TCU, MIKOA_NACTVET, MIKOA_VETA } from '@/data/institutions';

type Tab = 'departments' | 'subjects' | 'cadres' | 'regions' | 'districts' | 'facilities' | 'salary_grades' | 'vituo';

/** Pata ujumbe wa kosa la API (ikiwa lipo) — modal isiwe "inabaki inaload". */
async function errText(e: any): Promise<string> {
  try {
    const d = e?.response?.data;
    return d?.detail || e?.message || 'Jaribu tena';
  } catch { return 'Jaribu tena'; }
}

/**
 * EVENT-DRIVEN: sikiliza /admin/live-events (SSE) — mabadiliko yoyote ya data
 * (masomo/kada/mikoa/wilaya) kutoka kwenye session NYINGINE yanafanya orodha
 * ijirefresh PAPO HAPO — hakuna refresh ya page. Kitendo cha sisi wenyewe
 * kinachukuliwa na load() ya haraka; event inayorudi ndani ya sekunde 1.5
 * inapuuzwa (usi-refresh mara mbili).
 */
function useLiveDataRefresh() {
  const [tick, setTick] = useState(0);
  const [live, setLive] = useState(false);
  const lastOwnAction = useRef(0);

  useEffect(() => {
    let aborter: AbortController | null = null;
    let retry: any = null;
    let stopped = false;

    async function connect() {
      try {
        const raw = localStorage.getItem('kv_auth');
        let token: string | null = null;
        try { token = raw ? (JSON.parse(raw)?.state?.token || null) : null; } catch {}
        aborter = new AbortController();
        const res = await fetch(`${API_URL}/admin/live-events`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          signal: aborter.signal,
        });
        if (!res.ok || !res.body) throw new Error('feed failed');
        setLive(true);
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
              try {
                const ev = JSON.parse(line.slice(6));
                if (ev?.event_type?.startsWith('data.')) {
                  // Mabadiliko kutoka session/tab NYINGINE — watangazie consumers
                  // wote (wizard/pickers/profile) wajirefresh PAPO HAPO.
                  if (Date.now() - lastOwnAction.current < 1500) continue;
                  emitDataChanged();
                  setTick((t) => t + 1);
                }
              } catch { /* sio JSON — puuza */ }
            }
          }
        }
      } catch {
        /* mtandao/abort — reconnect chini */
      }
      setLive(false);
      if (!stopped) retry = setTimeout(connect, 3000);
    }

    connect();
    return () => {
      stopped = true;
      aborter?.abort();
      if (retry) clearTimeout(retry);
    };
  }, []);

  return {
    tick,
    live,
    markOwnAction: () => { lastOwnAction.current = Date.now(); },
  };
}

export default function AdminDataPage() {
  const t = useT();
  const [tab, setTab] = useState<Tab>('subjects');
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const { tick, live, markOwnAction } = useLiveDataRefresh();

  function flash(m: string, ok = true) { setMsg({ text: m, ok }); setTimeout(() => setMsg(null), 3500); }

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold text-brand-grey-900 flex items-center gap-2">
           {t('data.title')}
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
            live ? 'bg-green-50 text-green-600 border-green-300' : 'bg-brand-grey-50 text-brand-grey-400 border-brand-grey-200'}`}>
            <span className={`w-2 h-2 rounded-full ${live ? 'bg-green-500 animate-pulse' : 'bg-brand-grey-300'}`} />
            {t('data.live')}
          </span>
        </h1>
        <p className="text-brand-grey-500 text-sm mt-1">{t('data.subtitle')}</p>
      </div>

      {msg && (
        <div className={`text-sm rounded-lg p-3 ${msg.ok ? 'bg-brand-blue-50 text-brand-blue' : 'bg-brand-red-50 text-brand-red'}`}>
          {msg.text}
        </div>
      )}

      <div className="flex border-b border-brand-grey-200 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
        {(['departments', 'subjects', 'cadres', 'salary_grades', 'regions', 'districts', 'facilities', 'vituo'] as Tab[]).map((tb) => (
          <button key={tb} onClick={() => setTab(tb)}
            className={`px-3 py-2 text-xs md:text-sm font-semibold border-b-2 transition whitespace-nowrap flex-shrink-0 ${tab === tb ? 'border-brand-blue text-brand-blue' : 'border-transparent text-brand-grey-500 hover:text-brand-grey-900'}`}>
            {tb === 'departments' ? t('data.departments')
              : tb === 'subjects' ? t('data.subjects')
              : tb === 'cadres' ? t('data.cadres')
              : tb === 'salary_grades' ? 'Ngazi za Mshahara'
              : tb === 'regions' ? t('data.regions')
              : tb === 'districts' ? t('data.districts')
              : tb === 'vituo' ? 'Vituo vya Elimu'
              : t('data.facilities')}
          </button>
        ))}
      </div>

      {tab === 'departments' && <DepartmentsTab flash={flash} tick={tick} markOwnAction={markOwnAction} />}
      {tab === 'subjects' && <SubjectsTab flash={flash} tick={tick} markOwnAction={markOwnAction} />}
      {tab === 'cadres' && <CadresTab flash={flash} tick={tick} markOwnAction={markOwnAction} />}
      {tab === 'salary_grades' && <SalaryGradesTab flash={flash} tick={tick} markOwnAction={markOwnAction} />}
      {tab === 'regions' && <RegionsTab flash={flash} tick={tick} markOwnAction={markOwnAction} />}
      {tab === 'districts' && <DistrictsTab flash={flash} tick={tick} markOwnAction={markOwnAction} />}
      {tab === 'facilities' && <FacilitiesTab flash={flash} tick={tick} markOwnAction={markOwnAction} />}
      {tab === 'vituo' && <VituoTab flash={flash} tick={tick} markOwnAction={markOwnAction} />}
    </div>
  );
}

function RowAction({ onView, onEdit, onDelete }: { onView?: () => void; onEdit: () => void; onDelete: () => void }) {
  const t = useT();
  return (
    <span className="whitespace-nowrap inline-flex items-center">
      {onView && (
        <button onClick={onView} className="text-brand-grey-600 text-xs px-2 hover:underline" title={t('action.view')}>
          <Eye size={14} />
        </button>
      )}
      <button onClick={onEdit} className="text-brand-blue text-xs px-2 hover:underline"><Pencil size={13} /></button>
      <button onClick={onDelete} className="text-brand-red text-xs px-2 hover:underline"><Trash2 size={13} /></button>
    </span>
  );
}

/** ViewItemModal — kuona taarifa zote za kipengee (department/subject/cadre/
 *  mkoa/wilaya/kituo) kwenye jedwali la kisomi bila kuingia kwenye edit. */
function ViewItemModal({ title, icon, fields, onClose, onEdit }: {
  title: string; icon: string; fields: { label: string; value: React.ReactNode }[];
  onClose: () => void; onEdit: () => void;
}) {
  const t = useT();
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 my-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold">{icon ? `${icon} ` : ''}{title}</h2>
          <button onClick={onClose} className="text-brand-grey-400 hover:text-brand-grey-700 text-lg px-1">✕</button>
        </div>
        <div className="rounded-xl border border-brand-grey-100 p-3 divide-y divide-brand-grey-100">
          {fields.map((f) => (
            <div key={f.label} className="flex items-start justify-between gap-3 py-1.5">
              <span className="text-xs font-semibold text-brand-grey-500 uppercase tracking-wide">{f.label}</span>
              <span className="text-sm text-brand-grey-900 text-right">{f.value || '—'}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-2 pt-3 border-t">
          <button onClick={onClose} className="btn-outline px-5">{t('admin.cancel')}</button>
          <button onClick={onEdit} className="btn-primary px-5 flex items-center gap-1.5"><Pencil size={14} /> {t('action.edit')}</button>
        </div>
      </div>
    </div>
  );
}

/** Common modal scaffolding — BUSY haiwezi kukwama: kosa linaonekana hapa,
    siyo button ya "..." kubaki inaload milele. */
function ModalShell({ title, children, onClose, onSave, saveLabel, busy, canSave, error }: {
  title: string; children: React.ReactNode; onClose: () => void;
  onSave: () => Promise<void>; saveLabel: string; busy: boolean; canSave: boolean; error: string | null;
}) {
  const t = useT();
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 my-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold">{title}</h2>
        {children}
        {error && <div className="bg-brand-red-50 text-brand-red text-sm rounded-lg p-2.5">{error}</div>}
        <div className="flex gap-2 pt-3 border-t">
          <button type="button" onClick={onClose} disabled={busy} className="btn-outline px-5">{t('admin.cancel')}</button>
          <button type="button" disabled={busy || !canSave} onClick={async () => {
            try { await onSave(); } catch { /* error iko kwenye state ya modal */ }
          }} className="btn-primary px-5">
            {busy ? <span className="inline-flex items-center gap-1.5"><span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" /> {t('action.processing')}</span> : saveLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══ IDARA ═══ */
function DepartmentsTab({ flash, tick, markOwnAction }: { flash: (m: string, ok?: boolean) => void; tick: number; markOwnAction: () => void }) {
  const t = useT();
  const [allData, setAllData] = useState<any[] | null>(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [viewing, setViewing] = useState<any>(null);
  const [creating, setCreating] = useState(false);

  async function load() {
    try { setAllData(await adminListDepartments(true)); } catch (e) { flash(await errText(e), false); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [tick]);

  const data = allData?.filter((d: any) => !q || (d.code || '').toLowerCase().includes(q.toLowerCase()) || (d.name || '').toLowerCase().includes(q.toLowerCase())) ?? null;

  if (!data) return <div className="p-6"><Spinner /></div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <input className="input flex-1 min-w-0" placeholder={t('data.fac_search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="text-xs font-bold text-brand-blue bg-brand-blue-50 rounded-full px-2.5 py-1 whitespace-nowrap flex-shrink-0">{data.length} {t('data.total')}</span>
        <button onClick={() => setCreating(true)} className="btn-outline text-xs px-3 py-1.5 whitespace-nowrap flex-shrink-0">+ {t('data.add_department')}</button>
      </div>
      {/* Mobile list */}
      <div className="md:hidden bg-white rounded-2xl border border-brand-grey-100 overflow-hidden divide-y divide-brand-grey-100">
        {data.length === 0 ? <div className="p-6 text-center text-sm text-brand-grey-400">{t('msg.no_data')}</div> : data.map((d: any) => (
          <div key={d.code} className={`flex items-center gap-3 px-4 py-3 ${d.status === 'disabled' ? 'opacity-50' : ''}`}>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs text-brand-grey-500">{d.code}</span>
                {d.status === 'disabled'
                  ? <span className="text-[10px] font-bold bg-brand-red-50 text-brand-red px-1.5 py-0.5 rounded">{t('admin.status_disabled')}</span>
                  : <span className="text-[10px] font-bold bg-green-50 text-green-600 px-1.5 py-0.5 rounded">● {t('admin.status_active')}</span>}
              </div>
              <div className="font-medium text-brand-grey-900 text-sm mt-0.5">{d.name}</div>
            </div>
            <RowAction onView={() => setViewing(d)} onEdit={() => setEditing(d)} onDelete={async () => {
              if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
              try { await adminDeleteDepartment(d.code); markOwnAction(); flash(t('data.deleted')); setAllData(prev => prev ? prev.filter(x => x.code !== d.code) : prev); }
              catch (e: any) { flash(e?.response?.data?.detail || await errText(e), false); }
            }} />
          </div>
        ))}
      </div>
      {/* Desktop table */}
      <div className="hidden md:block bg-white rounded-2xl border border-brand-grey-100 overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[520px]">
          <thead className="bg-brand-grey-50 text-xs text-brand-grey-500">
            <tr>
              <th className="px-3 py-2 text-left">{t('data.code')}</th>
              <th className="px-3 py-2 text-left">{t('data.name')}</th>
              <th className="px-3 py-2 text-left">{t('admin.status')}</th>
              <th className="px-3 py-2 text-left">{t('admin.col_cadre')}</th>
              <th className="px-3 py-2 text-left">{t('admin.col_users')}</th>
              <th className="px-3 py-2 text-right">{t('admin.col_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-grey-100">
            {data.map((d: any) => (
              <tr key={d.code} className={`hover:bg-brand-grey-50 ${d.status === 'disabled' ? 'opacity-50' : ''}`}>
                <td className="px-3 py-2 font-mono text-xs">{d.code}</td>
                <td className="px-3 py-2 font-medium">{d.name}</td>
                <td className="px-3 py-2">
                  {d.status === 'disabled'
                    ? <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-brand-red-50 text-brand-red font-semibold"><UserX size={11} /> {t('admin.status_disabled')}</span>
                    : <span className="text-xs px-2 py-0.5 rounded bg-green-50 text-green-600 font-semibold">● {t('admin.status_active')}</span>}
                </td>
                <td className="px-3 py-2 text-xs">—</td>
                <td className="px-3 py-2 text-xs">—</td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <RowAction onView={() => setViewing(d)} onEdit={() => setEditing(d)} onDelete={async () => {
                    if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
                    try { await adminDeleteDepartment(d.code); markOwnAction(); flash(t('data.deleted')); setAllData(prev => prev ? prev.filter(x => x.code !== d.code) : prev); }
                    catch (e: any) { flash(e?.response?.data?.detail || await errText(e), false); }
                  }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {viewing && (
        <ViewItemModal
          title={viewing.name}
          icon=""
          onClose={() => setViewing(null)}
          onEdit={() => { setEditing(viewing); setViewing(null); }}
          fields={[
            { label: t('data.code'), value: viewing.code },
            { label: t('data.name'), value: viewing.name },
            { label: t('admin.status'), value: viewing.status === 'disabled' ? t('admin.status_disabled') : t('admin.status_active') },
            { label: t('admin.col_cadre'), value: '—' },
            { label: t('admin.col_users'), value: '—' },
          ]}
        />
      )}
      {(editing || creating) && (
        <DepartmentModal
          initial={editing || { code: '', name: '', status: 'active' }}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSaved={async (body) => {
            try {
              if (editing) {
                await adminUpdateDepartment(editing.code, body);
                setAllData(prev => prev ? prev.map(x => x.code === editing.code ? { ...x, ...body } : x) : prev);
              } else {
                const created = await adminAddDepartment(body);
                setAllData(prev => prev ? [{ ...body, ...(created || {}) }, ...prev] : prev);
              }
              markOwnAction(); setEditing(null); setCreating(false); flash(t('data.saved'));
            } catch (e) { throw e; }
          }} />
      )}
    </div>
  );
}

function DepartmentModal({ initial, onClose, onSaved }: { initial: any; onClose: () => void; onSaved: (b: any) => Promise<void> }) {
  const t = useT();
  const [code, setCode] = useState(initial.code);
  const [name, setName] = useState(initial.name);
  const [status, setStatus] = useState(initial.status || 'active');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <ModalShell
      title={initial.code ? t('data.edit_department') : t('data.add_department')}
      onClose={onClose}
      busy={busy} canSave={!!name && !busy}
      saveLabel={t('admin.save')} error={error}
      onSave={async () => {
        setBusy(true); setError(null);
        try {
          // Code auto-slug: "Idara Ya Afya" → "idara_ya_afya" (backend inaruhusu
          // herufi ndogo/namba/_ pekee — bila hii 422 ilirudishwa kwa input ya kawaida).
          // Ikiachwa wazi, inatengenezwa kutoka jina.
          const slug = (code.trim() || name.trim())
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
          await onSaved({ code: slug, name, status });
        } catch (e) { setError(await errText(e)); }
        finally { setBusy(false); }
      }}>
      <div><label className="label">{t('data.code')}</label><input className="input font-mono lowercase" value={code} onChange={(e) => setCode(e.target.value)} disabled={busy} placeholder="health" /></div>
      <div><label className="label">{t('data.name')}</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} placeholder="Afya" /></div>
      <div><label className="label">{t('admin.status')}</label>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} disabled={busy}>
          <option value="active">{t('admin.status_active')}</option>
          <option value="disabled">{t('admin.status_disabled')} ({t('data.department_suspend')})</option>
        </select>
      </div>
    </ModalShell>
  );
}

/* ═══ MASOMO ═══ */
function SubjectsTab({ flash, tick, markOwnAction }: { flash: (m: string, ok?: boolean) => void; tick: number; markOwnAction: () => void }) {
  const t = useT();
  const [allData, setAllData] = useState<any[] | null>(null);
  const [level, setLevel] = useState('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [viewing, setViewing] = useState<any>(null);
  const [creating, setCreating] = useState(false);

  async function load(bypass = false) {
    try { setAllData(await adminListSubjects(level || undefined, bypass || !!level)); } catch (e) { flash(await errText(e), false); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [level, tick]);

  const data = allData?.filter((s: any) => !q || (s.code || '').toLowerCase().includes(q.toLowerCase()) || (s.name || '').toLowerCase().includes(q.toLowerCase())) ?? null;

  if (!data) return <div className="p-6"><Spinner /></div>;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2">
        <select className="input w-full" value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">{t('data.all_levels')}</option>
          <option value="Primary">Primary (Msingi)</option>
          <option value="Secondary">Secondary (Sekondari)</option>
        </select>
        <div className="flex items-center gap-2">
          <input className="input flex-1 min-w-0" placeholder={t('data.fac_search')} value={q} onChange={(e) => setQ(e.target.value)} />
          <span className="text-xs font-bold text-brand-blue bg-brand-blue-50 rounded-full px-2.5 py-1 whitespace-nowrap">{data.length}</span>
          <button onClick={() => setCreating(true)} className="btn-outline text-xs px-3 py-1.5 whitespace-nowrap">+ {t('data.add_subject')}</button>
        </div>
      </div>
      {/* Mobile list */}
      <div className="md:hidden bg-white rounded-2xl border border-brand-grey-100 overflow-hidden divide-y divide-brand-grey-100">
        {data.length === 0 ? <div className="p-6 text-center text-sm text-brand-grey-400">{t('msg.no_data')}</div> : data.map((s: any) => (
          <div key={s.code} className="flex items-center gap-3 px-4 py-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs text-brand-grey-500">{s.code}</span>
                <span className="badge-gold">{s.level}</span>
              </div>
              <div className="font-medium text-brand-grey-900 text-sm mt-0.5">{s.name}</div>
            </div>
            <RowAction onView={() => setViewing(s)} onEdit={() => setEditing(s)} onDelete={async () => {
              if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
              try { await adminDeleteSubject(s.code); markOwnAction(); flash(t('data.deleted')); setAllData(prev => prev ? prev.filter(x => x.code !== s.code) : prev); }
              catch (e) { flash(await errText(e), false); }
            }} />
          </div>
        ))}
      </div>
      {/* Desktop table */}
      <div className="hidden md:block bg-white rounded-2xl border border-brand-grey-100 overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[480px]">
          <thead className="bg-brand-grey-50 text-xs text-brand-grey-500">
            <tr>
              <th className="px-3 py-2 text-left">{t('data.code')}</th>
              <th className="px-3 py-2 text-left">{t('data.name')}</th>
              <th className="px-3 py-2 text-left">{t('data.level')}</th>
              <th className="px-3 py-2 text-right">{t('admin.col_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-grey-100">
            {data.map((s: any) => (
              <tr key={s.code} className="hover:bg-brand-grey-50">
                <td className="px-3 py-2 font-mono text-xs">{s.code}</td>
                <td className="px-3 py-2 font-medium">{s.name}</td>
                <td className="px-3 py-2"><span className="badge-gold">{s.level}</span></td>
                <td className="px-3 py-2 text-right">
                  <RowAction onView={() => setViewing(s)} onEdit={() => setEditing(s)} onDelete={async () => {
                    if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
                    try { await adminDeleteSubject(s.code); markOwnAction(); flash(t('data.deleted')); setAllData(prev => prev ? prev.filter(x => x.code !== s.code) : prev); }
                    catch (e) { flash(await errText(e), false); }
                  }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {viewing && (
        <ViewItemModal
          title={viewing.name}
          icon=""
          onClose={() => setViewing(null)}
          onEdit={() => { setEditing(viewing); setViewing(null); }}
          fields={[
            { label: t('data.code'), value: viewing.code },
            { label: t('data.name'), value: viewing.name },
            { label: t('data.level'), value: viewing.level },
          ]}
        />
      )}
      {(editing || creating) && (
        <SubjectModal
          initial={editing || { code: '', name: '', level: 'Primary' }}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSaved={async (body) => {
            try {
              if (editing) {
                await adminUpdateSubject(editing.code, body);
                setAllData(prev => prev ? prev.map(x => x.code === editing.code ? { ...x, ...body } : x) : prev);
              } else {
                const created = await adminAddSubject(body);
                setAllData(prev => prev ? [{ ...body, ...(created || {}) }, ...prev] : prev);
              }
              markOwnAction(); setEditing(null); setCreating(false); flash(t('data.saved'));
            } catch (e) { throw e; }
          }} />
      )}
    </div>
  );
}

function SubjectModal({ initial, onClose, onSaved }: { initial: any; onClose: () => void; onSaved: (b: any) => Promise<void> }) {
  const t = useT();
  const [code, setCode] = useState(initial.code);
  const [name, setName] = useState(initial.name);
  const [level, setLevel] = useState(initial.level);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <ModalShell
      title={initial.code ? t('data.edit_subject') : t('data.add_subject')}
      onClose={onClose}
      busy={busy} canSave={!!code && !!name && !busy}
      saveLabel={t('admin.save')} error={error}
      onSave={async () => {
        setBusy(true); setError(null);
        try {
          await onSaved({ code: code.toUpperCase(), name, level });
        } catch (e) { setError(await errText(e)); }
        finally { setBusy(false); }
      }}>
      <div><label className="label">{t('data.code')}</label><input className="input font-mono uppercase" value={code} onChange={(e) => setCode(e.target.value)} disabled={busy} /></div>
      <div><label className="label">{t('data.name')}</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} /></div>
      <div><label className="label">{t('data.level')}</label>
        <select className="input" value={level} onChange={(e) => setLevel(e.target.value)} disabled={busy}>
          <option value="Primary">Primary (Msingi)</option>
          <option value="Secondary">Secondary (Sekondari)</option>
        </select>
      </div>
    </ModalShell>
  );
}

/* ═══ KADA ═══ */
function CadresTab({ flash, tick, markOwnAction }: { flash: (m: string, ok?: boolean) => void; tick: number; markOwnAction: () => void }) {
  const t = useT();
  const [allData, setAllData] = useState<any[] | null>(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [viewing, setViewing] = useState<any>(null);
  const [creating, setCreating] = useState(false);

  async function load(bypass = false) {
    try { setAllData(await adminListCadres(undefined, bypass)); } catch (e) { flash(await errText(e), false); }
  }
  useEffect(() => { load(true); /* eslint-disable-next-line */ }, [tick]);

  const data = allData?.filter((c: any) => !q || (c.code || '').toLowerCase().includes(q.toLowerCase()) || (c.display_name || '').toLowerCase().includes(q.toLowerCase()) || (c.category || '').toLowerCase().includes(q.toLowerCase())) ?? null;

  if (!data) return <div className="p-6"><Spinner /></div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <input className="input flex-1 min-w-0" placeholder={t('data.fac_search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="text-xs font-bold text-brand-blue bg-brand-blue-50 rounded-full px-2.5 py-1 whitespace-nowrap flex-shrink-0">{data.length} {t('data.total')}</span>
        <button onClick={() => setCreating(true)} className="btn-outline text-xs px-3 py-1.5 whitespace-nowrap flex-shrink-0">+ {t('data.add_cadre')}</button>
      </div>
      {/* Mobile list */}
      <div className="md:hidden bg-white rounded-2xl border border-brand-grey-100 overflow-hidden divide-y divide-brand-grey-100">
        {data.length === 0 ? <div className="p-6 text-center text-sm text-brand-grey-400">{t('msg.no_data')}</div> : data.map((c: any) => (
          <div key={c.code} className="flex items-center gap-3 px-4 py-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs text-brand-grey-500">{c.code}</span>
                <span className="text-[10px] font-bold bg-brand-blue-50 text-brand-blue-700 px-1.5 py-0.5 rounded">
                  {c.category === 'health' ? t('admin.health') : c.category === 'education' ? t('admin.education') : c.category === 'kilimo' ? 'Kilimo' : c.category === 'watumishi_wa_umma' ? 'Watumishi wa Umma' : c.category === 'tcu' ? 'TCU (Chuo Kikuu)' : c.category === 'nactvet' ? 'NACTVET' : c.category === 'veta' ? 'VETA' : c.category}
                </span>
                {c.level && <span className="badge-gold text-[10px]">{c.level}</span>}
              </div>
              <div className="font-medium text-brand-grey-900 text-sm mt-0.5">{c.display_name}</div>
            </div>
            <RowAction onView={() => setViewing(c)} onEdit={() => setEditing(c)} onDelete={async () => {
              if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
              try { await adminDeleteCadre(c.code); markOwnAction(); flash(t('data.deleted')); setAllData(prev => prev ? prev.filter(x => x.code !== c.code) : prev); }
              catch (e) { flash(await errText(e), false); }
            }} />
          </div>
        ))}
      </div>
      {/* Desktop table */}
      <div className="hidden md:block bg-white rounded-2xl border border-brand-grey-100 overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[520px]">
          <thead className="bg-brand-grey-50 text-xs text-brand-grey-500">
            <tr>
              <th className="px-3 py-2 text-left">{t('data.code')}</th>
              <th className="px-3 py-2 text-left">{t('data.name')}</th>
              <th className="px-3 py-2 text-left">{t('admin.department')}</th>
              <th className="px-3 py-2 text-left">{t('data.level')}</th>
              <th className="px-3 py-2 text-right">{t('admin.col_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-grey-100">
            {data.map((c: any) => (
              <tr key={c.code} className="hover:bg-brand-grey-50">
                <td className="px-3 py-2 font-mono text-xs">{c.code}</td>
                <td className="px-3 py-2 font-medium">{c.display_name}</td>
                <td className="px-3 py-2 text-xs">{c.category === 'health' ? t('admin.health') : c.category === 'education' ? t('admin.education') : c.category === 'kilimo' ? 'Kilimo' : c.category === 'watumishi_wa_umma' ? 'Watumishi wa Umma' : c.category === 'tcu' ? 'TCU' : c.category === 'nactvet' ? 'NACTVET' : c.category === 'veta' ? 'VETA' : c.category}</td>
                <td className="px-3 py-2 text-xs">{c.level || '-'}</td>
                <td className="px-3 py-2 text-right">
                  <RowAction onView={() => setViewing(c)} onEdit={() => setEditing(c)} onDelete={async () => {
                    if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
                    try { await adminDeleteCadre(c.code); markOwnAction(); flash(t('data.deleted')); setAllData(prev => prev ? prev.filter(x => x.code !== c.code) : prev); }
                    catch (e) { flash(await errText(e), false); }
                  }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {viewing && (
        <ViewItemModal
          title={viewing.display_name}
          icon="teacher"
          onClose={() => setViewing(null)}
          onEdit={() => { setEditing(viewing); setViewing(null); }}
          fields={[
            { label: t('data.code'), value: viewing.code },
            { label: t('data.name'), value: viewing.display_name },
            { label: t('admin.department'), value: viewing.category === 'health' ? t('admin.health') : viewing.category === 'education' ? t('admin.education') : viewing.category === 'kilimo' ? 'Kilimo' : viewing.category === 'watumishi_wa_umma' ? 'Watumishi wa Umma' : viewing.category === 'tcu' ? 'TCU (Chuo Kikuu)' : viewing.category === 'nactvet' ? 'NACTVET' : viewing.category === 'veta' ? 'VETA' : viewing.category },
            { label: t('data.level'), value: viewing.level || '—' },
            { label: t('data.req_subjects'), value: viewing.requires_subjects ? '✓ ' + t('admin.verified') : '✗' },
          ]}
        />
      )}
      {(editing || creating) && (
        <CadreModal
          /* Kada mpya: HAKUNA default ya idara/level. Zamani ilikuwa
             `category: 'education'` + `level: 'Primary'` → kada yoyote
             iliyoongezwa kimya ilikuwa ya ELIMU na inaonekana kama ya walimu
             (usajili ukaitaka masomo 2). Sasa admin LAZIMA achague idara. */
          initial={editing || { code: '', display_name: '', category: '', requires_subjects: false, level: '' }}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSaved={async (body) => {
            try {
              if (editing) {
                await adminUpdateCadre(editing.code, body);
                setAllData(prev => prev ? prev.map(x => x.code === editing.code ? { ...x, ...body, display_name: body.display_name || body.name || x.display_name } : x) : prev);
              } else {
                const created = await adminAddCadre(body);
                setAllData(prev => prev ? [{ ...body, display_name: body.display_name || body.name || '', ...(created || {}) }, ...prev] : prev);
              }
              markOwnAction(); setEditing(null); setCreating(false); flash(t('data.saved'));
            } catch (e) { throw e; }
          }} />
      )}
    </div>
  );
}

function CadreModal({ initial, onClose, onSaved }: { initial: any; onClose: () => void; onSaved: (b: any) => Promise<void> }) {
  const t = useT();
  const [departments, setDepartments] = useState<any[]>([]);
  const [code, setCode] = useState(initial.code);
  const [display_name, setName] = useState(initial.display_name);
  const [category, setCategory] = useState(initial.category);
  const [level, setLevel] = useState(initial.level || 'Primary');
  const [requires_subjects, setReq] = useState(!!initial.requires_subjects);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Idara zinapakuliwa dynamic — idara mpya inaonekana hapa papo hapo.
  useEffect(() => {
    adminListDepartments().then(setDepartments).catch(() => {});
  }, []);
  // Kada ni ya elimu (ina level Primary/Secondary) → inahitaji masomo.
  const isEdu = level === 'Primary' || level === 'Secondary';

  return (
    <ModalShell
      title={initial.code ? t('data.edit_cadre') : t('data.add_cadre')}
      onClose={onClose}
      busy={busy} canSave={!!code && !!display_name && !!category && !busy}
      saveLabel={t('admin.save')} error={error}
      onSave={async () => {
        setBusy(true); setError(null);
        try {
          await onSaved({ code: code.toUpperCase(), display_name, category, level: isEdu ? level : null, requires_subjects });
        } catch (e) { setError(await errText(e)); }
        finally { setBusy(false); }
      }}>
      <div><label className="label">{t('data.code')}</label><input className="input font-mono uppercase" value={code} onChange={(e) => setCode(e.target.value)} disabled={busy} /></div>
      <div><label className="label">{t('data.name')}</label><input className="input" value={display_name} onChange={(e) => setName(e.target.value)} disabled={busy} /></div>
      <div><label className="label">{t('admin.department')}</label>
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} disabled={busy}>
          {/* placeholder — hivyo admin anaona wazi kwamba LAZIMA achague idara */}
          <option value="">-- {t('admin.department')} --</option>
          {departments.map((d) => (
            <option key={d.code} value={d.code}>{d.name}</option>
          ))}
        </select>
      </div>
      <div><label className="label">{t('data.level')}</label>
        <select className="input" value={level} onChange={(e) => setLevel(e.target.value)} disabled={busy}>
          <option value="">— {t('data.no_level')} —</option>
          <option value="Primary">Primary (Msingi)</option>
          <option value="Secondary">Secondary (Sekondari)</option>
        </select>
        <p className="text-xs text-brand-grey-400 mt-1">{t('data.level_hint')}</p>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={requires_subjects} onChange={(e) => setReq(e.target.checked)} disabled={busy} /> {t('data.req_subjects')}</label>
    </ModalShell>
  );
}

/* ═══ MIKOA ═══ */
function RegionsTab({ flash, tick, markOwnAction }: { flash: (m: string, ok?: boolean) => void; tick: number; markOwnAction: () => void }) {
  const t = useT();
  const [allData, setAllData] = useState<any[] | null>(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [viewing, setViewing] = useState<any>(null);
  const [creating, setCreating] = useState(false);

  async function load(bypass = false) {
    try { setAllData(await adminListRegions(bypass)); } catch (e) { flash(await errText(e), false); }
  }
  useEffect(() => { load(true); /* eslint-disable-next-line */ }, [tick]);

  const data = allData?.filter((r: any) => !q || (r.name || '').toLowerCase().includes(q.toLowerCase()) || String(r.id).includes(q)) ?? null;

  if (!data) return <div className="p-6"><Spinner /></div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <input className="input flex-1 min-w-0" placeholder={t('data.fac_search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="text-xs font-bold text-brand-blue bg-brand-blue-50 rounded-full px-2.5 py-1 whitespace-nowrap flex-shrink-0">{data.length} {t('data.total')}</span>
        <button onClick={() => setCreating(true)} className="btn-outline text-xs px-3 py-1.5 whitespace-nowrap flex-shrink-0">+ {t('data.add_region')}</button>
      </div>
      {/* Mobile list */}
      <div className="md:hidden bg-white rounded-2xl border border-brand-grey-100 overflow-hidden divide-y divide-brand-grey-100">
        {data.length === 0 ? <div className="p-6 text-center text-sm text-brand-grey-400">{t('msg.no_data')}</div> : data.map((r: any) => (
          <div key={r.id} className="flex items-center gap-3 px-4 py-3">
            <div className="flex-1 min-w-0">
              <span className="font-mono text-xs text-brand-grey-500">{r.id}</span>
              <div className="font-medium text-brand-grey-900 text-sm mt-0.5">{r.name}</div>
            </div>
            <RowAction onView={() => setViewing(r)} onEdit={() => setEditing(r)} onDelete={async () => {
              if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
              try { await adminDeleteRegion(r.id); markOwnAction(); flash(t('data.deleted')); setAllData(prev => prev ? prev.filter(x => x.id !== r.id) : prev); }
              catch (e) { flash(await errText(e), false); }
            }} />
          </div>
        ))}
      </div>
      {/* Desktop table */}
      <div className="hidden md:block bg-white rounded-2xl border border-brand-grey-100 overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[420px]">
          <thead className="bg-brand-grey-50 text-xs text-brand-grey-500">
            <tr>
              <th className="px-3 py-2 text-left">{t('data.id')}</th>
              <th className="px-3 py-2 text-left">{t('data.name')}</th>
              <th className="px-3 py-2 text-right">{t('admin.col_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-grey-100">
            {data.map((r: any) => (
              <tr key={r.id} className="hover:bg-brand-grey-50">
                <td className="px-3 py-2 font-mono text-xs">{r.id}</td>
                <td className="px-3 py-2 font-medium">{r.name}</td>
                <td className="px-3 py-2 text-right">
                  <RowAction onView={() => setViewing(r)} onEdit={() => setEditing(r)} onDelete={async () => {
                    if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
                    try { await adminDeleteRegion(r.id); markOwnAction(); flash(t('data.deleted')); setAllData(prev => prev ? prev.filter(x => x.id !== r.id) : prev); }
                    catch (e) { flash(await errText(e), false); }
                  }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {viewing && (
        <ViewItemModal
          title={viewing.name}
          icon=""
          onClose={() => setViewing(null)}
          onEdit={() => { setEditing(viewing); setViewing(null); }}
          fields={[
            { label: t('data.id'), value: viewing.id },
            { label: t('data.name'), value: viewing.name },
          ]}
        />
      )}
      {(editing || creating) && (
        <RegionDistrictModal
          title={editing ? t('data.edit_region') : t('data.add_region')}
          initial={editing ? { id: editing.id, name: editing.name } : { id: null, name: '' }}
          createMode={!editing}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSaved={async (body) => {
            try {
              if (editing) {
                await adminUpdateRegion(editing.id, { id: Number(body.id), name: body.name });
                setAllData(prev => prev ? prev.map(x => x.id === editing.id ? { ...x, id: Number(body.id), name: body.name } : x) : prev);
              } else {
                await adminAddRegion({ id: body.id ? Number(body.id) : 0, name: body.name });
                const created = { id: body.id ? Number(body.id) : 0, name: body.name };
                setAllData(prev => prev ? [created, ...prev] : prev);
              }
              markOwnAction(); setEditing(null); setCreating(false); flash(t('data.saved'));
            } catch (e) { throw e; }
          }} />
      )}
    </div>
  );
}

/* ═══ WILAYA ═══ */
function DistrictsTab({ flash, tick, markOwnAction }: { flash: (m: string, ok?: boolean) => void; tick: number; markOwnAction: () => void }) {
  const t = useT();
  const [allData, setAllData] = useState<any[] | null>(null);
  const [regions, setRegions] = useState<any[]>([]);
  const [regionFilter, setRegionFilter] = useState<number | ''>('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [viewing, setViewing] = useState<any>(null);
  const [creating, setCreating] = useState(false);

  async function load(bypass = false) {
    try { setAllData(await adminListDistricts(regionFilter || undefined, bypass || !!regionFilter)); }
    catch (e) { flash(await errText(e), false); }
  }
  useEffect(() => { load(true); /* eslint-disable-next-line */ }, [regionFilter, tick]);
  useEffect(() => { adminListRegions(true).then(setRegions).catch(() => {}); }, [tick]);

  const data = allData?.filter((d: any) => !q || (d.name || '').toLowerCase().includes(q.toLowerCase()) || String(d.id).includes(q) || (regions.find((r) => r.id === d.region_id)?.name || '').toLowerCase().includes(q.toLowerCase())) ?? null;

  if (!data) return <div className="p-6"><Spinner /></div>;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2">
        <select className="input w-full" value={regionFilter} onChange={(e) => setRegionFilter(Number(e.target.value) || '')}>
          <option value="">{t('data.all_regions')}</option>
          {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <div className="flex items-center gap-2">
          <input className="input flex-1 min-w-0" placeholder={t('data.fac_search')} value={q} onChange={(e) => setQ(e.target.value)} />
          <span className="text-xs font-bold text-brand-blue bg-brand-blue-50 rounded-full px-2.5 py-1 whitespace-nowrap">{data.length}</span>
          <button onClick={() => setCreating(true)} className="btn-outline text-xs px-3 py-1.5 whitespace-nowrap">+ {t('data.add_district')}</button>
        </div>
      </div>
      {/* Mobile list */}
      <div className="md:hidden bg-white rounded-2xl border border-brand-grey-100 overflow-hidden divide-y divide-brand-grey-100">
        {data.length === 0 ? <div className="p-6 text-center text-sm text-brand-grey-400">{t('msg.no_data')}</div> : data.map((d: any) => (
          <div key={d.id} className="flex items-center gap-3 px-4 py-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs text-brand-grey-500">{d.id}</span>
                {regions.find((r) => r.id === d.region_id)?.name && (
                  <span className="text-[10px] font-bold bg-brand-blue-50 text-brand-blue-700 px-1.5 py-0.5 rounded">
                    {regions.find((r) => r.id === d.region_id)?.name}
                  </span>
                )}
              </div>
              <div className="font-medium text-brand-grey-900 text-sm mt-0.5">{d.name}</div>
            </div>
            <RowAction onView={() => setViewing(d)} onEdit={() => setEditing(d)} onDelete={async () => {
              if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
              try { await adminDeleteDistrict(d.id); markOwnAction(); flash(t('data.deleted')); setAllData(prev => prev ? prev.filter(x => x.id !== d.id) : prev); }
              catch (e) { flash(await errText(e), false); }
            }} />
          </div>
        ))}
      </div>
      {/* Desktop table */}
      <div className="hidden md:block bg-white rounded-2xl border border-brand-grey-100 overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[520px]">
          <thead className="bg-brand-grey-50 text-xs text-brand-grey-500">
            <tr>
              <th className="px-3 py-2 text-left">{t('data.id')}</th>
              <th className="px-3 py-2 text-left">{t('data.name')}</th>
              <th className="px-3 py-2 text-left">{t('data.region')}</th>
              <th className="px-3 py-2 text-right">{t('admin.col_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-grey-100">
            {data.map((d: any) => (
              <tr key={d.id} className="hover:bg-brand-grey-50">
                <td className="px-3 py-2 font-mono text-xs">{d.id}</td>
                <td className="px-3 py-2 font-medium">{d.name}</td>
                <td className="px-3 py-2 text-xs">{regions.find((r) => r.id === d.region_id)?.name || d.region_id}</td>
                <td className="px-3 py-2 text-right">
                  <RowAction onView={() => setViewing(d)} onEdit={() => setEditing(d)} onDelete={async () => {
                    if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
                    try { await adminDeleteDistrict(d.id); markOwnAction(); flash(t('data.deleted')); setAllData(prev => prev ? prev.filter(x => x.id !== d.id) : prev); }
                    catch (e) { flash(await errText(e), false); }
                  }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {viewing && (
        <ViewItemModal
          title={viewing.name}
          icon=""
          onClose={() => setViewing(null)}
          onEdit={() => { setEditing(viewing); setViewing(null); }}
          fields={[
            { label: t('data.id'), value: viewing.id },
            { label: t('data.name'), value: viewing.name },
            { label: t('data.region'), value: regions.find((r) => r.id === viewing.region_id)?.name || viewing.region_id },
          ]}
        />
      )}
      {(editing || creating) && (
        <RegionDistrictModal
          title={editing ? t('data.edit_district') : t('data.add_district')}
          initial={editing ? { id: editing.id, name: editing.name, region_id: editing.region_id } : { id: null, name: '', region_id: '' }}
          createMode={!editing}
          withRegion
          regions={regions}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSaved={async (body) => {
            try {
              if (editing) {
                await adminUpdateDistrict(editing.id, { id: Number(body.id), name: body.name, region_id: Number(body.region_id) });
                setAllData(prev => prev ? prev.map(x => x.id === editing.id ? { ...x, id: Number(body.id), name: body.name, region_id: Number(body.region_id) } : x) : prev);
              } else {
                await adminAddDistrict({ id: body.id ? Number(body.id) : 0, name: body.name, region_id: Number(body.region_id) });
                const created = { id: body.id ? Number(body.id) : 0, name: body.name, region_id: Number(body.region_id) };
                setAllData(prev => prev ? [created, ...prev] : prev);
              }
              markOwnAction(); setEditing(null); setCreating(false); flash(t('data.saved'));
            } catch (e) { throw e; }
          }} />
      )}
    </div>
  );
}

function RegionDistrictModal({ title, initial, onClose, onSaved, withRegion, regions, createMode }: {
  title: string; initial: any; onClose: () => void; onSaved: (b: any) => Promise<void>;
  withRegion?: boolean; regions?: any[]; createMode?: boolean;
}) {
  const t = useT();
  const [name, setName] = useState(initial.name);
  const [region_id, setRegionId] = useState(initial.region_id || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <ModalShell
      title={title}
      onClose={onClose}
      busy={busy} canSave={!!name && (!withRegion || !!region_id) && !busy}
      saveLabel={t('admin.save')} error={error}
      onSave={async () => {
        setBusy(true); setError(null);
        try {
          await onSaved({ id: createMode ? null : initial.id, name, region_id });
        } catch (e) { setError(await errText(e)); }
        finally { setBusy(false); }
      }}>
      {/* ID haijaandikwa kwa mkono — inajiongezea yenyewe kwenye backend (max+1). */}
      {!createMode && (
        <div><label className="label">{t('data.id')}</label>
          <input className="input font-mono" value={initial.id ?? ''} disabled readOnly />
        </div>
      )}
      {createMode && (
        <p className="text-xs text-brand-grey-500 bg-brand-grey-50 rounded-lg px-3 py-2">
           {t('data.id_auto')}
        </p>
      )}
      <div><label className="label">{t('data.name')}</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} /></div>
      {withRegion && (
        <div><label className="label">{t('data.region')}</label>
          <select className="input" value={region_id} onChange={(e) => setRegionId(e.target.value)} disabled={busy}>
            <option value="">--</option>
            {regions?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
      )}
    </ModalShell>
  );
}

const isEduLike = (cat: string) => ['education', 'tcu', 'nactvet', 'veta'].includes(cat);

/* ═══ VITUO (health facilities + shule + vyuo) — CRUD ndani ya wilaya, real-time ═══ */
function FacilitiesTab({ flash, tick, markOwnAction }: { flash: (m: string, ok?: boolean) => void; tick: number; markOwnAction: () => void }) {
  const t = useT();
  const [category, setCategory] = useState<string>('health');
  const [regions, setRegions] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);
  const [regionFilter, setRegionFilter] = useState<number | ''>('');
  const [districtFilter, setDistrictFilter] = useState<number | ''>('');
  const [q, setQ] = useState('');
  const [data, setData] = useState<any[] | null>(null);
  const [editing, setEditing] = useState<any>(null);
  const [viewing, setViewing] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const qTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Pata data — TUMA filters ZOTE kwenye backend (si client-side tu)
  async function load(bypass = false) {
    try {
      const r = await adminListFacilities({
        category,
        region_id: regionFilter || undefined,
        district_id: districtFilter || undefined,
        q: q || undefined,
      }, bypass || !!(regionFilter || districtFilter || q));
      setData(r.items || []);
    } catch (e) { flash(await errText(e), false); }
  }
  // Reload pale category, region, district, au tick inapobadilika
  useEffect(() => { load(true); /* eslint-disable-next-line */ }, [category, regionFilter, districtFilter, tick]);
  // Debounced search — herufi 200ms baada ya acha kuandika
  useEffect(() => {
    const timer = setTimeout(() => load(true), 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line
  }, [q]);
  useEffect(() => { adminListRegions(true).then(setRegions).catch(() => {}); }, [tick]);
  useEffect(() => {
    if (regionFilter) adminListDistricts(regionFilter, true).then(setDistricts).catch(() => setDistricts([]));
    else setDistricts([]);
  }, [regionFilter, tick]);

  if (data === null) return <div className="p-6"><Spinner /></div>;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2">
        <select className="input w-full" value={category} onChange={(e) => { setCategory(e.target.value); setDistrictFilter(''); }}>
          <option value="health"> {t('data.fac_health')}</option>
          <option value="education"> {t('data.fac_schools')}</option>
          <option value="tcu">Vyuo Vikuu (TCU)</option>
          <option value="nactvet">Vyuo vya Ufundi (NACTVET)</option>
          <option value="veta">Vituo vya VETA</option>
        </select>
        <select className="input w-full" value={regionFilter} onChange={(e) => { setRegionFilter(Number(e.target.value) || ''); setDistrictFilter(''); }}>
          <option value="">{t('data.all_regions')}</option>
          {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <select className="input w-full" value={districtFilter} onChange={(e) => setDistrictFilter(Number(e.target.value) || '')} disabled={!regionFilter}>
          <option value="">{t('data.all_districts')}</option>
          {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <div className="flex items-center gap-2">
          <input className="input flex-1 min-w-0" placeholder={t('data.fac_search')} value={q} onChange={(e) => setQ(e.target.value)} />
          <span className="text-xs font-bold text-brand-blue bg-brand-blue-50 rounded-full px-2.5 py-1 whitespace-nowrap">{data.length}</span>
          <button onClick={() => setCreating(true)} className="btn-outline text-xs px-3 py-1.5 whitespace-nowrap">+ {t('data.add_facility')}</button>
        </div>
      </div>
      {/* Mobile list */}
      <div className="md:hidden bg-white rounded-2xl border border-brand-grey-100 overflow-hidden divide-y divide-brand-grey-100">
        {data.length === 0 ? <div className="p-6 text-center text-sm text-brand-grey-400">{t('msg.no_data')}</div> : data.map((f: any) => {
          const fid = isEduLike(category) ? f.id : f.code;
          const regionName = f.region_name || f.region || '';
          const districtName = f.district_name || f.district || '';
          const typeOrLevel = isEduLike(category) ? f.level : (f.type || f.type_category || '');
          return (
            <div key={String(fid)} className="flex items-center gap-3 px-4 py-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs text-brand-grey-500">{f.school_code || f.code}</span>
                  {typeOrLevel && (
                    <span className="text-[10px] font-bold bg-brand-blue-50 text-brand-blue-700 px-1.5 py-0.5 rounded">{typeOrLevel}</span>
                  )}
                </div>
                <div className="font-medium text-brand-grey-900 text-sm mt-0.5 truncate">{f.name}</div>
                {(regionName || districtName) && (
                  <div className="text-[11px] text-brand-grey-500 mt-0.5 truncate">
                    {[regionName, districtName].filter(Boolean).join(' · ')}
                  </div>
                )}
              </div>
              <RowAction
                onView={() => setViewing({ ...f, _category: category })}
                onEdit={() => setEditing({ ...f, _category: category })}
                onDelete={async () => {
                  if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
                  try { await adminDeleteFacility(fid, category); markOwnAction(); flash(t('data.deleted')); setData(prev => prev ? prev.filter(x => String(isEduLike(category) ? x.id : x.code) !== String(fid)) : prev); }
                  catch (e) { flash(await errText(e), false); }
                }} />
            </div>
          );
        })}
      </div>
      {/* Desktop table */}
      <div className="hidden md:block bg-white rounded-2xl border border-brand-grey-100 overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-brand-grey-50 text-xs text-brand-grey-500">
            <tr>
              <th className="px-3 py-2 text-left">{t('data.code')}</th>
              <th className="px-3 py-2 text-left">{t('data.name')}</th>
              <th className="px-3 py-2 text-left">{isEduLike(category) ? t('data.level') : t('data.fac_type')}</th>
              <th className="px-3 py-2 text-left">{t('data.region')}</th>
              <th className="px-3 py-2 text-left">{t('data.district')}</th>
              <th className="px-3 py-2 text-right">{t('admin.col_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-grey-100">
            {data.map((f: any) => {
              const fid = isEduLike(category) ? f.id : f.code;
              const regionName = f.region_name || f.region || '';
              const districtName = f.district_name || f.district || '';
              return (
                <tr key={String(fid)} className="hover:bg-brand-grey-50">
                  <td className="px-3 py-2 font-mono text-xs">{f.school_code || f.code}</td>
                  <td className="px-3 py-2 font-medium">{f.name}</td>
                  <td className="px-3 py-2 text-xs">{isEduLike(category) ? f.level : (f.type || f.type_category || '-')}</td>
                  <td className="px-3 py-2 text-xs">{regionName || '-'}</td>
                  <td className="px-3 py-2 text-xs">{districtName || '-'}</td>
                  <td className="px-3 py-2 text-right">
                    <RowAction
                      onView={() => setViewing({ ...f, _category: category })}
                      onEdit={() => setEditing({ ...f, _category: category })}
                      onDelete={async () => {
                        if (!(await askConfirm({ title: t('data.confirm_delete'), danger: true }))) return;
                        try { await adminDeleteFacility(fid, category); markOwnAction(); flash(t('data.deleted')); setData(prev => prev ? prev.filter(x => String(isEduLike(category) ? x.id : x.code) !== String(fid)) : prev); }
                        catch (e) { flash(await errText(e), false); }
                      }} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {data.length === 0 && <div className="p-8 text-center text-sm text-brand-grey-500">{t('msg.no_data')}</div>}
      </div>
      {viewing && (
        <ViewItemModal
          title={viewing.name}
          icon={isEduLike(viewing._category) ? '' : ''}
          onClose={() => setViewing(null)}
          onEdit={() => { setEditing(viewing); setViewing(null); }}
          fields={[
            { label: t('data.code'), value: viewing.school_code || viewing.code },
            { label: t('data.name'), value: viewing.name },
            { label: t('admin.department'), value: viewing._category === 'education' ? t('data.fac_schools') : viewing._category === 'tcu' ? 'Vyuo Vikuu (TCU)' : viewing._category === 'nactvet' ? 'Vyuo vya Ufundi (NACTVET)' : viewing._category === 'veta' ? 'Vituo vya VETA' : t('data.fac_health') },
            { label: t('data.level'), value: viewing.level || '—' },
            { label: t('data.fac_type'), value: viewing.type || viewing.type_category || '—' },
            { label: t('data.region'), value: viewing.region_name || viewing.region || '—' },
            { label: t('data.district'), value: viewing.district_name || viewing.district || '—' },
            { label: t('data.ownership'), value: viewing.ownership || '—' },
          ]}
        />
      )}
      {(editing || creating) && (
        <FacilityModal
          initial={editing ? { ...editing, category: editing._category || category } : { category, name: '', region_id: '', district_id: '' }}
          regions={regions}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSaved={async (body) => {
            try {
              if (editing) {
                const fid = isEduLike(editing._category) ? editing.id : editing.code;
                await adminUpdateFacility(fid, body);
                setData(prev => prev ? prev.map(x => String(isEduLike(editing._category) ? x.id : x.code) === String(fid) ? { ...x, ...body } : x) : prev);
              } else {
                const created = await adminAddFacility(body);
                const newFac = created?.facility || created;
                setData(prev => prev ? [{ ...body, ...newFac }, ...prev] : prev);
              }
              markOwnAction(); setEditing(null); setCreating(false); flash(t('data.saved'));
            } catch (e) { throw e; }
          }} />
      )}
    </div>
  );
}

function FacilityModal({ initial, regions, onClose, onSaved }: {
  initial: any; regions: any[]; onClose: () => void; onSaved: (b: any) => Promise<void>;
}) {
  const t = useT();
  const [category, setCategory] = useState<string>(initial.category || 'health');
  const [name, setName] = useState(initial.name || '');
  const [region_id, setRegionId] = useState(initial.region_id || '');
  const [district_id, setDistrictId] = useState(initial.district_id || '');
  const [districts, setDistricts] = useState<any[]>([]);
  const [type, setType] = useState(initial.type || initial.type_category || '');
  const [level, setLevel] = useState(initial.level || 'Primary');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (region_id) adminListDistricts(Number(region_id), true).then(setDistricts).catch(() => setDistricts([]));
    else setDistricts([]);
  }, [region_id]);

  return (
    <ModalShell
      title={initial.id || initial.code ? t('data.edit_facility') : t('data.add_facility')}
      onClose={onClose}
      busy={busy} canSave={!!name && !!region_id && !!district_id && !busy}
      saveLabel={t('admin.save')} error={error}
      onSave={async () => {
        setBusy(true); setError(null);
        try {
          await onSaved({
            category, name,
            region_id: Number(region_id), district_id: Number(district_id),
            type: !isEduLike(category) ? type || undefined : undefined,
            level: isEduLike(category) ? level : undefined,
          });
        } catch (e) { setError(await errText(e)); }
        finally { setBusy(false); }
      }}>
      <div><label className="label">{t('admin.department')}</label>
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} disabled={busy}>
          <option value="health"> {t('data.fac_health')}</option>
          <option value="education"> {t('data.fac_schools')}</option>
          <option value="tcu">Vyuo Vikuu (TCU)</option>
          <option value="nactvet">Vyuo vya Ufundi (NACTVET)</option>
          <option value="veta">Vituo vya VETA</option>
        </select>
      </div>
      <div><label className="label">{t('data.region')} *</label>
        <select className="input" value={region_id} onChange={(e) => { setRegionId(e.target.value); setDistrictId(''); }} disabled={busy}>
          <option value="">--</option>
          {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </div>
      <div><label className="label">{t('data.district')} *</label>
        <select className="input" value={district_id} onChange={(e) => setDistrictId(e.target.value)} disabled={busy || !region_id}>
          <option value="">--</option>
          {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <div><label className="label">{t('data.name')} *</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} /></div>
      {isEduLike(category) ? (
        <div><label className="label">{t('data.level')}</label>
          <select className="input" value={level} onChange={(e) => setLevel(e.target.value)} disabled={busy}>
            {category === 'education' && <option value="Primary">Primary (Msingi)</option>}
            {category === 'education' && <option value="Secondary">Secondary (Sekondari)</option>}
            {(category === 'tcu' || category === 'nactvet') && <option value="Certificate">Certificate</option>}
            {(category === 'nactvet' || category === 'veta') && <option value="Diploma">Diploma</option>}
            {category === 'tcu' && <option value="Degree">Degree</option>}
            {category === 'tcu' && <option value="Postgraduate">Postgraduate</option>}
          </select>
        </div>
      ) : (
        <div><label className="label">{t('data.fac_type')}</label>
          <select className="input" value={type} onChange={(e) => setType(e.target.value)} disabled={busy}>
            <option value="">--</option>
            <option value="Dispensary">Dispensary</option>
            <option value="Health Center">Health Center</option>
            <option value="Hospital">Hospital</option>
            <option value="Regional Hospital">Regional Hospital</option>
            <option value="Referral Hospital">Referral Hospital</option>
          </select>
        </div>
      )}
    </ModalShell>
  );
}

/* ═══ NGAZI ZA MSHAHARA ═══ */
const SCHEMES = ['TGTS','TGHS','TGS','TGS_UMMA','TGS_KILIMO','PUTS','PHTS','PTSS','VTS'];

const SCHEME_DESC: Record<string, string> = {
  TGTS: 'Elimu (Walimu)',
  TGHS: 'Afya',
  TGS: 'TGS — Msingi (Lab/Admin)',
  TGS_UMMA: 'Watumishi wa Umma',
  TGS_KILIMO: 'Kilimo',
  PUTS: 'TCU (Chuo Kikuu)',
  PHTS: 'NACTVET — Higher Technical',
  PTSS: 'NACTVET — PTSS',
  VTS: 'VETA',
};

function SalaryGradesTab({ flash, tick, markOwnAction }: { flash: (m: string, ok?: boolean) => void; tick: number; markOwnAction: () => void }) {
  const [allData, setAllData] = useState<any[] | null>(null);
  const [scheme, setScheme] = useState('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [creating, setCreating] = useState(false);

  async function load(bypass = false) {
    try { setAllData(await adminListSalaryGrades(scheme || undefined, bypass || !!scheme)); }
    catch (e) { flash(await errText(e), false); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [scheme, tick]);

  const data = allData?.filter((g: any) =>
    !q || g.code?.toLowerCase().includes(q.toLowerCase()) || g.label?.toLowerCase().includes(q.toLowerCase())
  ) ?? null;

  if (!data) return <div className="p-6"><Spinner /></div>;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2">
        <select className="input w-full" value={scheme} onChange={(e) => setScheme(e.target.value)}>
          <option value="">Mfumo wote</option>
          {SCHEMES.map((s) => (
            <option key={s} value={s}>{s} — {SCHEME_DESC[s] || s}</option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <input className="input flex-1 min-w-0" placeholder="Tafuta ngazi..." value={q} onChange={(e) => setQ(e.target.value)} />
          <span className="text-xs font-bold text-brand-blue bg-brand-blue-50 rounded-full px-2.5 py-1 whitespace-nowrap">{data.length}</span>
          <button onClick={() => setCreating(true)} className="btn-outline text-xs px-3 py-1.5 whitespace-nowrap">+ Ongeza</button>
        </div>
      </div>
      {/* Mobile */}
      <div className="md:hidden bg-white rounded-2xl border border-brand-grey-100 overflow-hidden divide-y divide-brand-grey-100">
        {data.length === 0 ? (
          <div className="p-6 text-center text-sm text-brand-grey-400">Hakuna data</div>
        ) : data.map((g: any) => (
          <div key={g.code} className="flex items-center gap-3 px-4 py-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold text-brand-grey-900">{g.code}</span>
                <span className="badge-gold">{g.scheme}</span>
              </div>
              <div className="text-xs text-brand-grey-500 mt-0.5">{g.label}</div>
            </div>
            <RowAction onEdit={() => setEditing(g)} onDelete={async () => {
              if (!(await askConfirm({ title: 'Futa ngazi hii?', danger: true }))) return;
              try { await adminDeleteSalaryGrade(g.code); markOwnAction(); flash('Imefutwa'); setAllData(prev => prev ? prev.filter(x => x.code !== g.code) : prev); }
              catch (e) { flash(await errText(e), false); }
            }} />
          </div>
        ))}
      </div>
      {/* Desktop */}
      <div className="hidden md:block bg-white rounded-2xl border border-brand-grey-100 overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[480px]">
          <thead className="bg-brand-grey-50 text-xs text-brand-grey-500">
            <tr>
              <th className="px-3 py-2 text-left">Msimbo (Code)</th>
              <th className="px-3 py-2 text-left">Mfumo (Scheme)</th>
              <th className="px-3 py-2 text-left">Jina (Label)</th>
              <th className="px-3 py-2 text-right">Vitendo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-grey-100">
            {data.length === 0 ? (
              <tr><td colSpan={4} className="px-3 py-6 text-center text-sm text-brand-grey-400">Hakuna data</td></tr>
            ) : data.map((g: any) => (
              <tr key={g.code} className="hover:bg-brand-grey-50">
                <td className="px-3 py-2 font-mono text-xs font-bold">{g.code}</td>
                <td className="px-3 py-2"><span className="badge-gold">{g.scheme}</span></td>
                <td className="px-3 py-2 text-brand-grey-700">{g.label}</td>
                <td className="px-3 py-2 text-right">
                  <RowAction onEdit={() => setEditing(g)} onDelete={async () => {
                    if (!(await askConfirm({ title: 'Futa ngazi hii?', danger: true }))) return;
                    try { await adminDeleteSalaryGrade(g.code); markOwnAction(); flash('Imefutwa'); setAllData(prev => prev ? prev.filter(x => x.code !== g.code) : prev); }
                    catch (e) { flash(await errText(e), false); }
                  }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(editing || creating) && (
        <SalaryGradeModal
          initial={editing || { code: '', scheme: scheme || 'TGTS', label: '' }}
          isNew={!editing}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSaved={async (body) => {
            try {
              if (editing) {
                await adminUpdateSalaryGrade(editing.code, body);
                setAllData(prev => prev ? prev.map(x => x.code === editing.code ? { ...x, ...body } : x) : prev);
              } else {
                await adminAddSalaryGrade(body);
                setAllData(prev => prev ? [body, ...prev] : [body]);
              }
              markOwnAction(); setEditing(null); setCreating(false); flash('Imehifadhiwa');
            } catch (e) { throw e; }
          }} />
      )}
    </div>
  );
}

function SalaryGradeModal({ initial, isNew, onClose, onSaved }: { initial: any; isNew: boolean; onClose: () => void; onSaved: (b: any) => Promise<void> }) {
  const [code, setCode] = useState(initial.code);
  const [scheme, setScheme] = useState(initial.scheme || 'TGTS');
  const [label, setLabel] = useState(initial.label);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <ModalShell
      title={isNew ? 'Ongeza Ngazi' : 'Hariri Ngazi'}
      onClose={onClose}
      busy={busy} canSave={!!code && !!scheme && !busy}
      saveLabel="Hifadhi" error={error}
      onSave={async () => {
        setBusy(true); setError(null);
        try { await onSaved({ code: code.toUpperCase(), scheme: scheme.toUpperCase(), label: label || code.toUpperCase() }); }
        catch (e) { setError(await errText(e)); }
        finally { setBusy(false); }
      }}>
      <div>
        <label className="label">Msimbo (Code) — mf. TGTS A</label>
        <input className="input font-mono uppercase" value={code} onChange={(e) => setCode(e.target.value)} disabled={!isNew || busy} placeholder="TGTS A" />
      </div>
      <div>
        <label className="label">Mfumo (Scheme)</label>
        <select className="input" value={scheme} onChange={(e) => setScheme(e.target.value)} disabled={busy}>
          {SCHEMES.map((s) => <option key={s} value={s}>{s} — {SCHEME_DESC[s] || s}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Jina (Label) — mf. TGTS A — Mwalimu</label>
        <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} disabled={busy} placeholder="TGTS A" />
      </div>
    </ModalShell>
  );
}

/* ─── VituoTab ─── */

type VituoCategory = 'tcu' | 'nactvet' | 'veta';

const VITUO_STATIC = { tcu: TCU, nactvet: NACTVET, veta: VETA };
const VITUO_MIKOA = { tcu: MIKOA_TCU, nactvet: MIKOA_NACTVET, veta: MIKOA_VETA };
const VITUO_LABELS: Record<VituoCategory, string> = {
  tcu: 'TCU — Vyuo Vikuu',
  nactvet: 'NACTVET — Vyuo vya Kati',
  veta: 'VETA — Ufundi Stadi',
};

type VituoRow = { code: string; name: string; mkoa: string; source: 'static' | 'db'; dbId?: string; status?: string };

type VituoFormState = { code: string; name: string; mkoa: string; status: string };
const VITUO_FORM_EMPTY: VituoFormState = { code: '', name: '', mkoa: '', status: 'active' };

function VituoModal({ title, initial, cat, onClose, onSave }: {
  title: string;
  initial: VituoFormState;
  cat: VituoCategory;
  onClose: () => void;
  onSave: (f: VituoFormState) => Promise<void>;
}) {
  const [f, setF] = useState<VituoFormState>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const mikoa = VITUO_MIKOA[cat];
  const set = (k: keyof VituoFormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));
  const canSave = !!f.code.trim() && !!f.name.trim() && !!f.mkoa.trim();
  async function handleSave() {
    setBusy(true); setErr(null);
    try { await onSave(f); onClose(); }
    catch (e: any) { setErr(await errText(e)); setBusy(false); }
  }
  return (
    <ModalShell title={title} onClose={onClose} onSave={handleSave} saveLabel="Hifadhi" busy={busy} canSave={canSave} error={err}>
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-brand-grey-600">Msimbo wa Chuo <span className="text-brand-red">*</span></label>
        <input className="input w-full text-sm font-mono uppercase" placeholder="Mfano: TCU-DSM-001" value={f.code} onChange={set('code')} disabled={!!initial.code} />
        <label className="block text-xs font-semibold text-brand-grey-600 pt-1">Jina la Chuo <span className="text-brand-red">*</span></label>
        <input className="input w-full text-sm" placeholder="Jina kamili la chuo" value={f.name} onChange={set('name')} />
        <label className="block text-xs font-semibold text-brand-grey-600 pt-1">Mkoa <span className="text-brand-red">*</span></label>
        <select className="input w-full text-sm" value={f.mkoa} onChange={set('mkoa')}>
          <option value="">— Chagua mkoa —</option>
          {mikoa.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <label className="block text-xs font-semibold text-brand-grey-600 pt-1">Hali</label>
        <select className="input w-full text-sm" value={f.status} onChange={set('status')}>
          <option value="active">Hai</option>
          <option value="inactive">Imefungwa</option>
        </select>
      </div>
    </ModalShell>
  );
}

function VituoTab({ flash, tick, markOwnAction }: { flash: (m: string, ok?: boolean) => void; tick: number; markOwnAction: () => void }) {
  const [cat, setCat] = useState<VituoCategory>('tcu');
  const [filterMkoa, setFilterMkoa] = useState('');
  const [search, setSearch] = useState('');
  const [dbItems, setDbItems] = useState<any[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<VituoRow | null>(null);

  async function load(c: VituoCategory) {
    try { setDbItems(await adminListHigherEdInstitutions(c, true)); }
    catch (e: any) { flash(await errText(e), false); setDbItems([]); }
  }
  useEffect(() => { setDbItems(null); load(cat); /* eslint-disable-next-line */ }, [cat, tick]);

  // Merge static + DB rows
  const rows: VituoRow[] = [];
  const staticList = VITUO_STATIC[cat];
  for (const s of staticList) rows.push({ code: s.code, name: s.name, mkoa: s.mkoa, source: 'static' });
  if (dbItems) {
    for (const d of dbItems) {
      if (!rows.find((r) => r.code === d.code)) {
        rows.push({ code: d.code, name: d.name, mkoa: d.region_name || '', source: 'db', dbId: d.code, status: d.status });
      }
    }
  }

  // Filter
  const visible = rows.filter((r) => {
    if (filterMkoa && r.mkoa !== filterMkoa) return false;
    if (search) {
      const q = search.toLowerCase();
      return r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q) || r.mkoa.toLowerCase().includes(q);
    }
    return true;
  });

  // Group by mkoa
  const grouped: Record<string, VituoRow[]> = {};
  for (const r of visible) {
    if (!grouped[r.mkoa]) grouped[r.mkoa] = [];
    grouped[r.mkoa].push(r);
  }
  const groupedMikoa = Object.keys(grouped).sort();

  const mikoa = VITUO_MIKOA[cat];
  const dbCount = dbItems ? dbItems.filter((d) => !staticList.find((s) => s.code === d.code)).length : 0;

  async function handleDelete(row: VituoRow) {
    if (!await askConfirm({ title: `Futa chuo?`, message: `"${row.name}" itafutwa kabisa. Hatua hii haiwezi kutenduliwa.`, danger: true, confirmLabel: 'Futa' })) return;
    try {
      markOwnAction();
      await adminDeleteHigherEdInstitution(row.code);
      flash('Chuo kimefutwa.', true);
      setDbItems(await adminListHigherEdInstitutions(cat, true));
    } catch (e: any) { flash(await errText(e), false); }
  }

  async function handleCreate(f: VituoFormState) {
    markOwnAction();
    await adminAddHigherEdInstitution({ code: f.code.trim().toUpperCase(), name: f.name.trim(), type: cat, region_name: f.mkoa, status: f.status });
    flash('Chuo kimeongezwa.', true);
    setDbItems(await adminListHigherEdInstitutions(cat, true));
  }

  async function handleEdit(row: VituoRow, f: VituoFormState) {
    markOwnAction();
    await adminUpdateHigherEdInstitution(row.code, { code: row.code, name: f.name.trim(), type: cat, region_name: f.mkoa, status: f.status });
    flash('Chuo kimesasishwa.', true);
    setDbItems(await adminListHigherEdInstitutions(cat, true));
  }

  return (
    <div className="space-y-4">
      {/* Category tabs */}
      <div className="flex gap-2 flex-wrap">
        {(['tcu', 'nactvet', 'veta'] as VituoCategory[]).map((c) => (
          <button key={c} onClick={() => { setCat(c); setFilterMkoa(''); setSearch(''); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${cat === c ? 'bg-brand-blue text-white border-brand-blue' : 'bg-white border-brand-grey-200 text-brand-grey-600 hover:border-brand-blue hover:text-brand-blue'}`}>
            {VITUO_LABELS[c]}
            <span className="ml-1.5 text-[10px] opacity-70">({VITUO_STATIC[c].length}{dbCount > 0 ? `+${dbCount}` : ''})</span>
          </button>
        ))}
      </div>

      {/* Filters + actions */}
      <div className="flex gap-2 flex-wrap items-center">
        <select className="input w-auto text-sm" value={filterMkoa} onChange={(e) => setFilterMkoa(e.target.value)}>
          <option value="">Mikoa yote</option>
          {mikoa.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <input type="text" className="input flex-1 min-w-[160px] text-sm" placeholder="Tafuta jina au msimbo..."
          value={search} onChange={(e) => setSearch(e.target.value)} />
        <span className="text-xs text-brand-grey-400 whitespace-nowrap">{visible.length} vituo</span>
        <button onClick={() => setCreating(true)} className="btn-outline text-xs px-3 py-1.5 whitespace-nowrap flex-shrink-0">+ Ongeza Chuo</button>
      </div>

      {/* Loading */}
      {dbItems === null && <div className="py-4 flex justify-center"><Spinner /></div>}

      {/* Grouped list */}
      {dbItems !== null && (groupedMikoa.length === 0 ? (
        <p className="text-sm text-brand-grey-400 py-4 text-center">Hakuna vituo vilivyopatikana.</p>
      ) : (
        <div className="space-y-4">
          {groupedMikoa.map((mkoa) => (
            <div key={mkoa} className="border border-brand-grey-100 rounded-xl overflow-hidden">
              <div className="bg-brand-grey-50 px-4 py-2 flex items-center justify-between">
                <span className="text-sm font-semibold text-brand-grey-700">{mkoa}</span>
                <span className="text-xs text-brand-grey-400">{grouped[mkoa].length} vituo</span>
              </div>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-brand-grey-50">
                  {grouped[mkoa].map((row) => (
                    <tr key={row.code} className="hover:bg-brand-grey-50">
                      <td className="px-4 py-2 font-mono text-xs text-brand-grey-400 w-28 shrink-0">{row.code}</td>
                      <td className="px-4 py-2 text-brand-grey-800">{row.name}
                        {row.source === 'db' && (
                          <span className="ml-2 text-[10px] font-semibold bg-brand-blue-50 text-brand-blue px-1.5 py-0.5 rounded-full">DB</span>
                        )}
                        {row.status === 'inactive' && (
                          <span className="ml-1 text-[10px] font-semibold bg-brand-grey-100 text-brand-grey-500 px-1.5 py-0.5 rounded-full">Imefungwa</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right w-20">
                        {row.source === 'db' && (
                          <RowAction
                            onEdit={() => setEditing(row)}
                            onDelete={() => handleDelete(row)}
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      ))}

      {/* Ukaguzi: watumiaji wenye chuo kisichofanana na mkoa */}
      <VituoAudit cat={cat} staticList={VITUO_STATIC[cat]} />

      {creating && (
        <VituoModal title="Ongeza Chuo" initial={VITUO_FORM_EMPTY} cat={cat}
          onClose={() => setCreating(false)} onSave={handleCreate} />
      )}
      {editing && (
        <VituoModal title="Hariri Chuo" cat={cat}
          initial={{ code: editing.code, name: editing.name, mkoa: editing.mkoa, status: editing.status || 'active' }}
          onClose={() => setEditing(null)}
          onSave={(f) => handleEdit(editing, f)} />
      )}
    </div>
  );
}

function VituoAudit({ cat, staticList }: { cat: VituoCategory; staticList: { code: string; name: string; mkoa: string }[] }) {
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await adminUsers({ category: cat, limit: 1000 }, true);
      setUsers(Array.isArray(res) ? res : res?.users ?? []);
    } catch { setUsers([]); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    if (open && users === null) load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const instByName = new Map(staticList.map((i) => [i.name, i.mkoa]));

  const mismatched = (users || []).filter((u: any) => {
    const instName = u.institution_name;
    const regionName = u.current_station?.region_name;
    if (!instName || !regionName) return false;
    const expectedMkoa = instByName.get(instName);
    return expectedMkoa && expectedMkoa !== regionName;
  });

  return (
    <div className="border border-brand-grey-100 rounded-xl overflow-hidden mt-2">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 bg-brand-grey-50 hover:bg-brand-grey-100 text-sm font-semibold text-brand-grey-700 transition"
      >
        <span>Angalia Makosa ya Wasifu (chuo vs. mkoa)</span>
        <span className="text-xs">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="p-4">
          {loading && <div className="flex justify-center py-4"><Spinner /></div>}
          {!loading && users !== null && mismatched.length === 0 && (
            <p className="text-sm text-brand-grey-400 text-center py-2">Hakuna watumiaji wenye chuo kisichofanana na mkoa.</p>
          )}
          {!loading && mismatched.length > 0 && (
            <>
              <p className="text-xs text-brand-grey-500 mb-2">{mismatched.length} watumiaji — chuo hakiendani na mkoa (orodha tu, hakuna mabadiliko)</p>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-brand-grey-50 text-brand-grey-500 uppercase tracking-wide text-[10px]">
                    <th className="px-3 py-1.5 text-left">Jina</th>
                    <th className="px-3 py-1.5 text-left">Mkoa (Wasifu)</th>
                    <th className="px-3 py-1.5 text-left">Chuo</th>
                    <th className="px-3 py-1.5 text-left">Mkoa wa Chuo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-grey-50">
                  {mismatched.map((u: any) => (
                    <tr key={u.id || u._id} className="hover:bg-brand-grey-50">
                      <td className="px-3 py-2 font-medium text-brand-grey-800">{u.full_name}</td>
                      <td className="px-3 py-2 text-brand-grey-600">{u.current_station?.region_name || '—'}</td>
                      <td className="px-3 py-2 text-brand-grey-600">{u.institution_name}</td>
                      <td className="px-3 py-2 text-brand-red font-semibold">{instByName.get(u.institution_name) || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}
    </div>
  );
}
