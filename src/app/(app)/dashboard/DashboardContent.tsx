'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth';
import {
  getBoard, getMe, getRegions, logContact, bustGetCache,
  isDefaultName, type Region,
} from '@/lib/api';
import { getWizaraHospitalsByRegion } from '@/lib/wizara-hospitals';
import { getDistrictsByRegion } from '@/lib/tzDistricts';
import { useLiveEvents } from '@/lib/useLiveEvents';
import { useLive } from '@/lib/liveSocket';
import { useDataVersion } from '@/lib/useDataVersion';
import {
  mechi, mechiAfya, mechiElimuJuu, mechiKilimo, mechiUmma, ngaziYa, type Mimi,
} from '@/lib/match';
import { timeAgo } from '@/lib/timeAgo';
import { getInitial } from '@/lib/initials';
import { CONTACT } from '@/lib/contact';
import s from '../user.module.css';

const YEARS_LABELS: Record<string, string> = { '1': 'Mwaka 1', '2': 'Miaka 2', '3': 'Miaka 3+' };

function fmtStation(st: any, isWizara: boolean): string {
  if (!st) return '—';
  if (isWizara) return [st.region_name, st.facility_name].filter(Boolean).join(' — ') || st.region_name || '—';
  return [st.region_name, st.district_name].filter(Boolean).join(' — ') || st.region_name || '—';
}

function fmtDests(dests: any[], isWizara: boolean): string {
  if (!dests?.length) return '—';
  return dests.slice(0, 2).map((d: any) => {
    if (isWizara) return [d.region_name, d.facility_name].filter(Boolean).join(' — ');
    return [d.region_name, d.district_name].filter(Boolean).join(' — ');
  }).join('; ') + (dests.length > 2 ? ` +${dests.length - 2}` : '');
}

type PayModal = { kind: 'changia'; name: string; userId: string } | { kind: 'amepata' };

export default function DashboardContent() {
  const { user } = useAuth();
  const myStation = (user?.current_station || {}) as any;
  const dests = (user?.desired_destinations || []) as any[];

  const isWizara = user?.category === 'health' && (user as any)?.employment_sector === 'wizara_afya';
  const isHealth = user?.category === 'health';
  const isElimuJuu = ['tcu', 'nactvet', 'veta'].includes(user?.category || '');

  const [regions, setRegions] = useState<Region[]>([]);
  const [regionSel, setRegionSel] = useState('');
  const [subSel, setSubSel] = useState('');
  const [subOpts, setSubOpts] = useState<{ value: string; label: string }[]>([]);
  const [cadreFilter, setCadreFilter] = useState('');
  const [board, setBoard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<PayModal | null>(null);

  const { messages } = useLiveEvents([
    'match.found', 'user.registered', 'user.profile_updated',
    'user.changed', 'user.removed', 'contact.toggled',
  ]);
  const liveOnline = useLive((st) => st.onlineUserIds);
  const dv = useDataVersion();

  useEffect(() => {
    getRegions(true).then(setRegions).catch(() => {});
  }, [dv]);

  // Sub-location options (hospitali or wilaya) when mkoa selected
  useEffect(() => {
    if (!regionSel) { setSubOpts([]); setSubSel(''); return; }
    const rid = Number(regionSel);
    if (isWizara) {
      const regionObj = regions.find(r => r.id === rid);
      const list = regionObj ? getWizaraHospitalsByRegion(regionObj.name) : [];
      setSubOpts(list.map(h => ({ value: h.code, label: h.name })));
    } else {
      const list = getDistrictsByRegion(rid) as any[];
      setSubOpts(list.map(d => ({ value: String(d.id), label: d.name })));
    }
    setSubSel('');
  }, [regionSel, isWizara, regions]);

  const loadBoard = useCallback(async (fresh = false) => {
    setLoading(true);
    try {
      const params: any = { scope: 'incoming' };
      if (regionSel) params.region_ids = regionSel;
      if (subSel) {
        if (isWizara) params.facility_id = subSel;
        else params.district_id = Number(subSel);
      }
      bustGetCache();
      const b = await getBoard(params, fresh);
      setBoard(b);
    } finally {
      setLoading(false);
    }
  }, [regionSel, subSel, isWizara]);

  useEffect(() => { loadBoard(true); }, [loadBoard]);

  useEffect(() => {
    getMe(true).then((me: any) => useAuth.getState().setUser(me)).catch(() => {});
  }, []);

useEffect(() => {
    if (!messages.length) return;
    const latest = messages[messages.length - 1];
    if (['match.found','user.registered','user.profile_updated','user.changed','user.removed','contact.toggled']
      .includes(latest.topic)) {
      bustGetCache();
      const id = setTimeout(() => loadBoard(true), 300);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, loadBoard]);

  const mySubjects = useMemo(() => (user?.subjects || []) as string[], [user?.subjects]);
  const myRegionName = myStation.region_name || '';

  const niAfya = user?.category === 'health';
  const niUmma = ['watumishi_wa_umma','utawala','public_service'].includes(user?.category || '');
  const niKilimo = /kilimo|agric|livestock|mifugo/i.test(user?.category || '');
  const niElimuJuu = ['tcu','nactvet','veta'].includes(user?.category || '');

  const rows = useMemo(() => {
    const list = [...((board?.candidates as any[]) || [])];
    list.forEach(c => { c.online = liveOnline.has(c.user_id) || !!c.online; });

    const mimi: Mimi = {
      ngazi: ngaziYa(user?.cadre_display || user?.cadre_code, mySubjects),
      mkoa: myRegionName,
      wilaya: myStation.district_name || '',
      malengo: dests.map(d => ({ region_name: d?.region_name, district_name: d?.district_name })),
      masomo: mySubjects,
      education_level: (user as any)?.education_level || undefined,
      years_of_service: (user as any)?.years_of_service ?? undefined,
    };

    return list.map(c => {
      const cdests = (c.desired_destinations?.length ? c.desired_destinations
        : c.matching_destination ? [c.matching_destination] : []) as any[];
      const mtu = {
        current_station: c.current_station,
        destinations: cdests,
        masomo: c.subjects || [],
        kada_code: c.cadre_code,
        education_level: c.education_level,
        years_of_service: c.years_of_service,
      };
      const m = mimi.mkoa && mimi.malengo.length
        ? niAfya
          ? mechiAfya({
              kadaCode: user?.cadre_code || '',
              mkoa: mimi.mkoa,
              wilaya: myStation.district_name || '',
              facilityId: myStation.facility_id || undefined,
              education_level: (user as any)?.education_level || undefined,
              years_of_service: (user as any)?.years_of_service ?? undefined,
              malengo: dests.map(d => ({ region_name: d?.region_name, district_name: d?.district_name, facility_id: d?.facility_id || undefined })),
            }, mtu)
          : niUmma
            ? mechiUmma({
                mkoa: mimi.mkoa, wilaya: myStation.district_name || '',
                kadaCode: user?.cadre_code || '',
                education_level: (user as any)?.education_level || undefined,
                years_of_service: (user as any)?.years_of_service ?? undefined,
                malengo: dests.map(d => ({ region_name: d?.region_name, district_name: d?.district_name })),
              }, mtu)
            : niKilimo
              ? mechiKilimo({
                  mkoa: mimi.mkoa, wilaya: myStation.district_name || '',
                  education_level: (user as any)?.education_level || undefined,
                  years_of_service: (user as any)?.years_of_service ?? undefined,
                  malengo: dests.map(d => ({ region_name: d?.region_name, district_name: d?.district_name })),
                }, mtu)
              : niElimuJuu
                ? mechiElimuJuu({
                    mkoa: mimi.mkoa,
                    facilityId: myStation.facility_id || undefined,
                    cheo: (user as any)?.cheo || undefined,
                    education_level: (user as any)?.education_level || undefined,
                    years_of_service: (user as any)?.years_of_service ?? undefined,
                    malengo: dests.map(d => ({ region_name: d?.region_name, facility_id: d?.facility_id || undefined })),
                  }, { ...mtu, cheo: c.cheo })
                : mechi(mimi, mtu)
        : null;
      return { c, m };
    }).sort((a, b) => (b.m?.pct ?? -1) - (a.m?.pct ?? -1));
  }, [board, liveOnline, user, myRegionName, mySubjects, myStation, dests, niAfya, niUmma, niKilimo, niElimuJuu]);

  const cadreOpts = useMemo(() => {
    const seen = new Set<string>();
    const opts: { code: string; label: string }[] = [];
    ((board?.candidates as any[]) || []).forEach((c: any) => {
      if (c.cadre_code && !seen.has(c.cadre_code)) {
        seen.add(c.cadre_code);
        opts.push({ code: c.cadre_code, label: c.cadre_display || c.cadre_code });
      }
    });
    return opts.sort((a, b) => a.label.localeCompare(b.label));
  }, [board]);

  const filteredRows = useMemo(() =>
    cadreFilter ? rows.filter(({ c }) => c.cadre_code === cadreFilter) : rows,
  [rows, cadreFilter]);

  const total = board?.total ?? rows.length;
  const requirePayment = !!(user as any)?.require_payment_for_contact;
  const contactEnabled = !!(user as any)?.contact_enabled;
  const hasPaid = !!(user as any)?.is_verified || isDefaultName(user?.full_name || '') || contactEnabled;

  function handleContact(cand: any, type: 'call' | 'sms' | 'wa') {
    if (requirePayment && !hasPaid) {
      setModal({ kind: 'changia', name: cand.full_name, userId: cand.user_id });
      return;
    }
    const phone = cand.phone_primary || '';
    logContact(cand.user_id, type === 'call' ? 'call' : type === 'sms' ? 'sms' : 'whatsapp').catch(() => {});
    if (type === 'call') window.location.href = `tel:${phone}`;
    else if (type === 'sms') window.location.href = `sms:${phone}`;
    else window.open(`https://wa.me/${phone.replace(/^0/, '255')}`, '_blank');
  }

  const regionSelName = regions.find(r => String(r.id) === regionSel)?.name || 'Mikoa yote';
  const myKituo = isWizara
    ? myStation.facility_name || myStation.region_name || '—'
    : myStation.district_name || myStation.region_name || '—';
  const myMkoa = myStation.region_name || '—';
  const malipoHali = (user as any)?.is_verified ? 'amelipa' : 'haujalipa';

  return (
    <div className={s.wrap}>
      {/* Greeting */}
      <p className={s.greetSub}>Karibu,</p>
      <h1 className={s.greetName}>{user?.full_name || '—'}</h1>
      <p className={s.greetRole}>{(user as any)?.cadre_display || user?.cadre_code || ''}</p>

      {/* Summary strip */}
      <div className={`${s.oc} ${s.card}`} style={{ padding: 0, marginBottom: 14 }}>
        <table className={s.kv}>
          <tbody>
            <tr>
              <td>Idara</td>
              <td>{(user as any)?.department_name || user?.category || '—'}</td>
            </tr>
            {user?.cadre_code && (
              <tr>
                <td>Kada</td>
                <td>{(user as any)?.cadre_display || user?.cadre_code}</td>
              </tr>
            )}
            <tr>
              <td>Mkoa</td>
              <td>{myMkoa}</td>
            </tr>
            <tr>
              <td>{isWizara ? 'Hospitali' : 'Wilaya'}</td>
              <td>{myKituo}</td>
            </tr>
            <tr>
              <td>Malipo</td>
              <td>
                {malipoHali === 'amelipa'
                  ? <span className={s.stGreen}>Amelipa</span>
                  : <span className={s.stRed}>Haujalipa</span>}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Live counter */}
      <div className={s.hdrRow} style={{ marginBottom: 8 }}>
        <h2 className={s.hdrTitle}>Wanaotaka kuja kwako</h2>
        <span style={{ fontSize: 12, color: '#4a5568', display: 'flex', alignItems: 'center', gap: 4 }}>
          <span className={s.liveDot} />LIVE
        </span>
      </div>

      <div className={s.statBar} style={{ marginBottom: 14 }}>
        <div className={s.statItem}>
          <div className={s.statNum}>{loading ? '…' : total}</div>
          <div className={s.statLbl}>{isHealth ? 'Watu wa Afya' : isElimuJuu ? 'Walimu' : 'Watu'}</div>
        </div>
        <div className={s.statItem}>
          <div className={s.statNum} style={{ fontSize: 14 }}>{regionSelName}</div>
          <div className={s.statLbl}>Wanatoka</div>
        </div>
        <div className={s.statItem}>
          <div className={s.statNum} style={{ fontSize: 14 }}>{myMkoa}</div>
          <div className={s.statLbl}>Wanakuja</div>
        </div>
      </div>

      {/* Filters */}
      <div className={s.filterRow}>
        <div className={s.filterItem}>
          <span className={s.filterLbl}>Mkoa wanakotoka</span>
          <select
            className={s.select}
            value={regionSel}
            onChange={e => { setRegionSel(e.target.value); setSubSel(''); }}
          >
            <option value="">Mikoa yote</option>
            {regions.map(r => <option key={r.id} value={String(r.id)}>{r.name}</option>)}
          </select>
        </div>
        <div className={s.filterItem}>
          <span className={s.filterLbl}>{isWizara ? 'Hospitali wanakotoka' : 'Wilaya wanakotoka'}</span>
          <select
            className={`${s.select}${!regionSel ? ' ' + s.selectDs : ''}`}
            value={subSel}
            onChange={e => setSubSel(e.target.value)}
            disabled={!regionSel}
          >
            <option value="">{!regionSel ? 'Chagua mkoa kwanza' : isWizara ? 'Hospitali: Zote' : 'Wilaya: Zote'}</option>
            {subOpts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className={s.filterItem}>
          <span className={s.filterLbl}>Cheo</span>
          <select
            className={s.select}
            value={cadreFilter}
            onChange={e => setCadreFilter(e.target.value)}
          >
            <option value="">Vyote</option>
            {cadreOpts.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* Match cards */}
      {loading ? (
        <div className={s.loadRow}><span className={s.spin} /> Inapakia...</div>
      ) : filteredRows.length === 0 ? (
        <div className={`${s.card} ${s.empty}`}>
          <p className={s.emptyTitle}>Hakuna wanaotaka kuja kwako</p>
          <p className={s.emptyBody}>Jaribu kubadilisha vichujio au subiri watu wengine wajisajili.</p>
        </div>
      ) : (
        filteredRows.map(({ c, m }) => {
          const initials = getInitial(c.full_name);
          const pct = m?.pct ?? 0;
          const pctHigh = pct >= 90;
          const pctMed = pct >= 50 && pct < 90;
          const years = c.years_of_service ? String(c.years_of_service) : null;
          const cdests = (c.desired_destinations || []) as any[];
          const myDest = cdests.find((d: any) => d.region_name === myRegionName)
            || cdests[0];

          return (
            <div key={c.user_id} className={s.matchCard}>
              {/* Header */}
              <div className={s.matchHdr}>
                <div className={s.matchAvatar}>{initials}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className={s.matchName}>{c.full_name}</div>
                  <div className={s.matchSub}>
                    {(c.department_name || c.category || '')}
                    {c.cadre_display ? ` · ${c.cadre_display}` : ''}
                  </div>
                </div>
                <div className={s.matchHdrRight}>
                  {c.has_match === 'amepata'
                    ? <span className={s.stGreen}>● Amepata</span>
                    : <span className={s.stRed}>● Hajapata</span>}
                </div>
              </div>

              {/* Body: flow + score */}
              <div className={s.matchBody}>
                <div className={s.matchFlow}>
                  {/* KUTOKA */}
                  <div className={s.matchFlowRow}>
                    <span className={`${s.flowDot} ${s.flowGrey}`} />
                    <div>
                      <span className={s.lb2}>KUTOKA</span>
                      <span className={s.flowText}>{fmtStation(c.current_station, isWizara)}</span>
                    </div>
                  </div>
                  <div style={{ borderLeft: '1.5px dashed #dfe3e8', height: 10, marginLeft: 4 }} />

                  {/* ANATAKA */}
                  <div className={s.matchFlowRow}>
                    <span className={`${s.flowDot} ${s.flowBlue}`} />
                    <div>
                      <span className={s.lb2}>ANATAKA</span>
                      <span className={s.flowText}>{fmtDests(cdests, isWizara)}</span>
                    </div>
                  </div>
                  {myDest && (
                    <>
                      <div style={{ borderLeft: '1.5px dashed #dfe3e8', height: 10, marginLeft: 4 }} />
                      <div className={s.matchFlowRow}>
                        <span className={`${s.flowDot} ${s.flowGreen}`} />
                        <div>
                          <span className={s.lb2}>ANAKUJA</span>
                          <span className={s.flowText}>{myDest.region_name || myRegionName}</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Score circle */}
                <div className={`${s.scoreCircle}${pctMed ? ' ' + s.scoreCircleMed : !pctHigh ? ' ' + s.scoreCircleLow : ''}`}>
                  <span className={`${s.scoreNum}${pctMed ? ' ' + s.scoreNumMed : !pctHigh ? ' ' + s.scoreNumLow : ''}`}>
                    {pct}
                  </span>
                  <span className={s.scoreLabel}>INALINGANA</span>
                </div>
              </div>

              {/* Footer */}
              <div className={s.matchFooter}>
                {/* Meta */}
                <div className={s.matchMeta}>
                  <div>
                    <span className={s.lb2}>MIAKA YA KAZI</span>
                    {['1','2','3'].map(y => (
                      <span key={y} className={`${s.yearChip}${years === y ? ' ' + s.yearChipOn : ''}`}>
                        {YEARS_LABELS[y]}
                      </span>
                    ))}
                  </div>
                  {c.registered_at && (
                    <div>
                      <span className={s.lb2}>AMEJISAJILI</span>
                      <span style={{ fontSize: 12, color: '#4a5568' }}>{timeAgo(c.registered_at, 'sw')}</span>
                    </div>
                  )}
                </div>

                {/* Mini info table */}
                <table className={s.miniTable}>
                  <tbody>
                    <tr>
                      <td>Elimu</td>
                      <td>{c.education_level || '—'}</td>
                      <td>Ngazi</td>
                      <td>{c.salary_grade || '—'}</td>
                    </tr>
                    <tr>
                      <td>Idara</td>
                      <td>{c.department_name || c.category || '—'}</td>
                      <td>Malipo</td>
                      <td>{c.has_paid
                        ? <span className={s.stGreen}>Amelipa</span>
                        : <span className={s.stRed}>Hajalipia</span>}
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Action buttons */}
                <div className={s.matchActions}>
                  <button type="button" className={s.btn}
                    onClick={() => handleContact(c, 'call')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.87 9.91a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.78 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.91a16 16 0 0 0 6.29 6.29l1.17-1.17a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    Piga
                  </button>
                  <button type="button" className={s.btn}
                    onClick={() => handleContact(c, 'sms')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    SMS
                  </button>
                  <button type="button" className={`${s.btn} ${s.btnWa}`}
                    onClick={() => handleContact(c, 'wa')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.1-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                    WhatsApp
                  </button>
                </div>
              </div>
            </div>
          );
        })
      )}

      {/* Modals */}
      {modal && (
        <div className={s.overlay} onClick={() => setModal(null)}>
          <div className={s.pop} onClick={e => e.stopPropagation()}>
            {modal.kind === 'changia' && (
              <>
                <div className={`${s.ck} ${s.ckBlue}`}>
                  <em className={s.ckLetter}>i</em>
                </div>
                <p className={s.popTitle}>Changia upate namba</p>
                <p className={s.popBody}>
                  Ili umpigie <strong>{modal.name}</strong> na wengine wote, changia TZS 2,500.
                  Unachangia mara moja tu.
                </p>
                <div className={s.popBtns}>
                  <button type="button" className={`${s.popBtn} ${s.popBtnOut}`} onClick={() => setModal(null)}>Ghairi</button>
                  <Link href="/changia" className={`${s.popBtn} ${s.popBtnBlue}`} onClick={() => setModal(null)}>Changia</Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
