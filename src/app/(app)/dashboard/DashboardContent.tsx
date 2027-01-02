'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth';
import {
  getBoard, getMe, getMyProfile, getRegions, getSubjects, logContact, bustGetCache,
  isDefaultName, type Region,
} from '@/lib/api';
import { getWizaraHospitalsByRegion } from '@/lib/wizara-hospitals';
import { getDistrictsByRegion } from '@/lib/tzDistricts';
import { TCU as TCU_DATA, NACTVET as NACTVET_DATA, VETA as VETA_DATA, getInstByMkoa } from '@/data/institutions';
import { useLiveEvents } from '@/lib/useLiveEvents';
import { useLive } from '@/lib/liveSocket';
import { useDataVersion } from '@/lib/useDataVersion';
import {
  mechi, mechiAfya, mechiElimuJuu, mechiKilimo, mechiUmma, ngaziYa, type Mimi,
} from '@/lib/match';
import { timeAgo } from '@/lib/timeAgo';
import { getInitial } from '@/lib/initials';
import { useSautiMechi } from '@/lib/useSautiMechi';
import s from '../user.module.css';

const YEARS_LABELS: Record<string, string> = { '1': '1', '2': '2', '3': '3+' };

/* Animated counter — loops on same 4s cycle as wobble */
function useCount(pct: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setN(pct); return; }
    let raf = 0, start = 0;
    const loop = (ts: number) => {
      if (!start) start = ts;
      const e = (ts - start) % 4000;
      const k = Math.min(1, e / 2400);
      const ease = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      setN(Math.round(ease * pct));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pct]);
  return n;
}

/* Duara la alama — kama mockup: mduara wa rangi 3px + namba + INALINGANA */
function MatchScoreRing({ pct, pctHigh, pctMed }: { pct: number; pctHigh: boolean; pctMed: boolean }) {
  const n = useCount(pct);
  const color = pctHigh ? '#0d4a8b' : pctMed ? '#90b4e8' : '#cbd5e0';
  return (
    <div className={s.scoreRing}>
      <div className={`${s.scoreCircle} ${s.ringWobble}`} style={{ borderColor: color }}>
        <span className={s.scoreNum}>{n}</span>
      </div>
      <span className={s.scoreLabel}>INALINGANA</span>
    </div>
  );
}

/* Card wrapper — applies wobble animation + bell sound on high-match cards */
function MatchCardWrap({ active, className, children }: {
  active: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useSautiMechi<HTMLDivElement>();
  return (
    <div ref={ref} className={`${className || ''}${active ? ' ' + s.matchWobble : ''}`}>
      {children}
    </div>
  );
}

const EDU_LABELS: Record<string, string> = {
  certificate: 'Cheti',
  diploma: 'Stashahada',
  degree: 'Shahada',
  masters: 'Uzamili',
  phd: 'Uzamivu (PhD)',
};

function fmtEdu(level: string | undefined): string {
  if (!level) return '—';
  return EDU_LABELS[level.toLowerCase()] || level;
}

function fmtRegDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('sw-TZ', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return ''; }
}

function getIdara(c: any): string {
  if (c.department_name) return c.department_name;
  const cat: string = c.category || '';
  if (cat === 'health') {
    return c.employment_sector === 'wizara_afya' ? 'Wizara ya Afya' : 'TAMISEMI';
  }
  if (cat === 'education') {
    const kd = (c.cadre_display || c.cadre_code || '').toLowerCase();
    if (/lab/i.test(kd)) return 'Lab Technician (Shule)';
    if (/msingi|primary/i.test(kd)) return 'Shule ya Msingi';
    if (/sekondari|secondary/i.test(kd)) return 'Shule ya Sekondari';
    return 'Elimu';
  }
  if (cat === 'tcu') return 'TCU';
  if (cat === 'nactvet') return 'NACTVET';
  if (cat === 'veta') return 'VETA';
  if (/kilimo|agric|livestock|mifugo|uvuvi/i.test(cat)) return 'Kilimo';
  if (/umma|utawala|public_service/i.test(cat)) return 'Watumishi wa Umma';
  return cat || '—';
}

/* Kadi: Lab Technician bila "(Shule)" (kama mockup) */
function idaraKadi(c: any): string {
  return getIdara(c).replace(/ \(Shule\)$/, '');
}

/* Elimu ya Juu: Cheo · Ngazi (mf. "Lecturer · PUTS 3") */
function fmtCheo(c: any): string {
  const s = [c?.cheo, c?.salary_grade].filter(Boolean).join(' · ');
  return s || fmtKada(c?.cadre_display, c?.cadre_code);
}

/* "Clinical Officer (CO)" + code → "Clinical Officer · CO" (kama mockup) */
function fmtKada(display?: string, code?: string): string {
  const d = (display || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (d && code) return `${d} · ${code}`;
  return d || code || '';
}

/* Mkoa pekee bila wilaya → "Mkoa, Wilaya yoyote" (TAMISEMI n.k.) */
function fmtMahali(d: any, isWizara: boolean, isElimuJuu = false): string {
  if (!d || (!d.region_name && !d.facility_name && !d.institution_name)) return '—';
  if (isWizara) return [d.region_name, d.facility_name].filter(Boolean).join(' — ') || '—';
  if (isElimuJuu) return [d.region_name, d.institution_name || d.facility_name].filter(Boolean).join(' — ') || '—';
  const wilaya = d.district_name || 'Wilaya yoyote';
  return [d.region_name, wilaya].filter(Boolean).join(', ');
}

function fmtStation(st: any, isWizara: boolean, isElimuJuu = false): string {
  return fmtMahali(st, isWizara, isElimuJuu);
}

function fmtDests(dests: any[], isWizara: boolean, isElimuJuu = false): string {
  if (!dests?.length) return '—';
  return dests.slice(0, 2).map((d: any) => fmtMahali(d, isWizara, isElimuJuu)).join('; ') + (dests.length > 2 ? ` +${dests.length - 2}` : '');
}

type PayModal = { kind: 'changia'; name: string; userId: string; verb: string } | { kind: 'amepata' };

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
  const [subjectFilter, setSubjectFilter] = useState<'' | 'somo1' | 'masomo2'>('');
  const [board, setBoard] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [subjectNames, setSubjectNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<PayModal | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [sheetQuery, setSheetQuery] = useState('');
  const [sheetToast, setSheetToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const CARDS_PER_PAGE = 5;

  const { messages } = useLiveEvents([
    'match.found', 'user.registered', 'user.profile_updated',
    'user.changed', 'user.removed', 'contact.toggled',
  ]);
  const liveOnline = useLive((st) => st.onlineUserIds);
  const dv = useDataVersion();

  useEffect(() => {
    getRegions(true).then(setRegions).catch(() => {});
  }, [dv]);

  // Majina kamili ya masomo (code → jina) kwa waalimu wa sekondari
  useEffect(() => {
    if (user?.category !== 'education') return;
    getSubjects('Secondary').then((list) => {
      setSubjectNames(Object.fromEntries(list.map((x) => [x.code, x.name])));
    }).catch(() => {});
  }, [user?.category]);
  const subjLabel = (code: string) => subjectNames[code] || code;

  // Sub-location options (hospitali, chuo, or wilaya) when mkoa selected
  useEffect(() => {
    if (!regionSel) { setSubOpts([]); setSubSel(''); return; }
    const rid = Number(regionSel);
    if (isWizara) {
      const regionObj = regions.find(r => r.id === rid);
      const list = regionObj ? getWizaraHospitalsByRegion(regionObj.name) : [];
      setSubOpts(list.map(h => ({ value: h.code, label: h.name })));
    } else if (isElimuJuu) {
      const regionName = regions.find(r => r.id === rid)?.name || '';
      const full = user?.category === 'tcu' ? TCU_DATA : user?.category === 'nactvet' ? NACTVET_DATA : VETA_DATA;
      const list = getInstByMkoa(full, regionName);
      setSubOpts(list.map(i => ({ value: i.code, label: i.name })));
    } else {
      const list = getDistrictsByRegion(rid) as any[];
      setSubOpts(list.map(d => ({ value: String(d.id), label: d.name })));
    }
    setSubSel('');
  }, [regionSel, isWizara, isElimuJuu, user?.category, regions]);

  const loadBoard = useCallback(async (fresh = false) => {
    setLoading(true);
    try {
      const params: any = { scope: 'incoming' };
      if (regionSel) params.region_ids = regionSel;
      if (subSel) {
        if (isWizara || isElimuJuu) params.facility_id = subSel;
        else params.district_id = Number(subSel);
      }
      bustGetCache();
      const b = await getBoard(params, fresh);
      setBoard(b);
    } finally {
      setLoading(false);
    }
  }, [regionSel, subSel, isWizara, isElimuJuu]);

  useEffect(() => { loadBoard(true); }, [loadBoard]);

  useEffect(() => {
    getMe(true).then((me: any) => useAuth.getState().setUser(me)).catch(() => {});
    getMyProfile(true).then(setProfile).catch(() => {});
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

  useEffect(() => {
    document.body.style.overflow = sheetOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sheetOpen]);

  const mySubjects = useMemo(() => (user?.subjects || []) as string[], [user?.subjects]);
  const myRegionName = myStation.region_name || '';

  const niAfya = user?.category === 'health';
  const niUmma = ['watumishi_wa_umma','utawala','public_service'].includes(user?.category || '');
  const niKilimo = /kilimo|agric|livestock|mifugo/i.test(user?.category || '');
  const niElimuJuu = ['tcu','nactvet','veta'].includes(user?.category || '');
  // Ngazi hutokana na kada (cadre_code), sio masomo — mwalimu wa Sekondari asiye na masomo (wasifu hujakamilika) si Msingi.
  const myCadreCode = ((user as any)?.cadre_code || '').toUpperCase();
  const myCadreText = `${myCadreCode} ${(user as any)?.cadre_display || ''}`;
  const niLabTech = user?.category === 'education' && myCadreCode === 'LAB_TECH_SCHOOL';
  const niSekondariKada = myCadreCode === 'TEACHER_SECONDARY' || /sekondari|secondary/i.test(myCadreText);
  const niMsingiKada = myCadreCode === 'TEACHER_PRIMARY' || myCadreCode === 'TEACHER_SPECIAL' || /msingi|primary/i.test(myCadreText);
  const niSekondari = user?.category === 'education' && !niLabTech && (niSekondariKada || (!niMsingiKada && mySubjects.length > 0));
  const niMsingi = user?.category === 'education' && !niLabTech && !niSekondari;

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
                    cheo: profile?.cheo || (user as any)?.cheo || undefined,
                    education_level: profile?.education_level || (user as any)?.education_level || undefined,
                    years_of_service: profile?.years_of_service ?? (user as any)?.years_of_service ?? undefined,
                    malengo: dests.map(d => ({ region_name: d?.region_name, facility_id: d?.facility_id || undefined })),
                  }, { ...mtu, cheo: c.cheo })
                : mechi(mimi, mtu)
        : null;
      return { c, m };
    }).sort((a, b) => (b.m?.pct ?? -1) - (a.m?.pct ?? -1));
  }, [board, liveOnline, user, profile, myRegionName, mySubjects, myStation, dests, niAfya, niUmma, niKilimo, niElimuJuu]);

  const cadreOpts = useMemo(() => {
    const seen = new Set<string>();
    const opts: { code: string; label: string }[] = [];
    ((board?.candidates as any[]) || []).forEach((c: any) => {
      const code = isElimuJuu ? c.cheo : c.cadre_code;
      const label = isElimuJuu ? c.cheo : (c.cadre_display || c.cadre_code);
      if (code && !seen.has(code)) {
        seen.add(code);
        opts.push({ code, label });
      }
    });
    return opts.sort((a, b) => a.label.localeCompare(b.label));
  }, [board, isElimuJuu]);

  const sheetItems = useMemo(() => {
    if (sheetIdx === 0) return [
      { value: '', label: 'Mikoa yote', sub: '' },
      ...regions.map(r => ({ value: String(r.id), label: r.name, sub: '' })),
    ];
    if (sheetIdx === 1) return [
      { value: '', label: isWizara ? 'Hospitali zote' : isElimuJuu ? 'Chuo zote' : 'Wilaya zote', sub: '' },
      ...subOpts.map(o => ({ value: o.value, label: o.label, sub: '' })),
    ];
    return [
      { value: '', label: (niKilimo || niUmma) ? 'Kada zote' : 'Vyote', sub: '' },
      ...cadreOpts.map(o => ({ value: o.code, label: o.label, sub: o.code })),
    ];
  }, [sheetIdx, regions, subOpts, cadreOpts, isWizara]);

  const filteredRows = useMemo(() => {
    let r = cadreFilter ? rows.filter(({ c }) => (isElimuJuu ? c.cheo : c.cadre_code) === cadreFilter) : rows;
    if (niSekondari) {
      if (subjectFilter === 'somo1' && mySubjects[0])
        r = r.filter(({ c }) => (c.subjects || []).includes(mySubjects[0]));
      else if (subjectFilter === 'masomo2' && mySubjects[1])
        r = r.filter(({ c }) => (c.subjects || []).includes(mySubjects[1]));
    }
    return r;
  }, [rows, cadreFilter, niSekondari, subjectFilter, mySubjects, isElimuJuu]);

  // Reset to page 1 whenever filters change
  useEffect(() => { setCurrentPage(1); }, [filteredRows]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / CARDS_PER_PAGE));
  const pageRows = filteredRows.slice((currentPage - 1) * CARDS_PER_PAGE, currentPage * CARDS_PER_PAGE);

  const total = board?.total ?? rows.length;
  const requirePayment = !!(user as any)?.require_payment_for_contact;
  const contactEnabled = !!(user as any)?.contact_enabled;
  const hasPaid = !!(user as any)?.is_verified || isDefaultName(user?.full_name || '') || contactEnabled;

  function handleContact(cand: any, type: 'call' | 'sms' | 'wa') {
    if (requirePayment && !hasPaid) {
      const verbs: Record<string, string> = { call: 'umpigie', sms: 'umtumie SMS', wa: 'umwandikie WhatsApp' };
      setModal({ kind: 'changia', name: cand.full_name, userId: cand.user_id, verb: verbs[type] || 'umpigie' });
      return;
    }
    const phone = cand.phone_primary || '';
    logContact(cand.user_id, type === 'call' ? 'call' : type === 'sms' ? 'sms' : 'whatsapp').catch(() => {});
    if (type === 'call') window.location.href = `tel:${phone}`;
    else if (type === 'sms') window.location.href = `sms:${phone}`;
    else window.open(`https://wa.me/${phone.replace(/^0/, '255')}`, '_blank');
  }

  function openSheet(idx: number) {
    if (idx === 1 && !regionSel) return;
    setSheetIdx(idx);
    setSheetQuery('');
    setSheetOpen(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setSheetVisible(true)));
  }
  function closeSheet() {
    setSheetVisible(false);
    setTimeout(() => setSheetOpen(false), 260);
  }
  function pickSheetItem(value: string, label: string) {
    const isDeselect = value !== '' && value === currentSheetVal;
    const newVal = isDeselect ? '' : value;
    const display = isDeselect ? ['Mikoa yote', isWizara ? 'Hospitali zote' : 'Wilaya zote', (niKilimo || niUmma) ? 'Kada zote' : 'Vyote'][sheetIdx] : label;
    if (sheetIdx === 0) { setRegionSel(newVal); setSubSel(''); }
    else if (sheetIdx === 1) setSubSel(newVal);
    else setCadreFilter(newVal);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setSheetToast(display);
    toastTimer.current = setTimeout(() => { setSheetToast(null); closeSheet(); }, 900);
  }
  function clearFilters() { setRegionSel(''); setSubSel(''); setCadreFilter(''); setSubjectFilter(''); }

  const regionSelName = regions.find(r => String(r.id) === regionSel)?.name || 'Mikoa yote';
  const myKituo = isWizara || isElimuJuu
    ? myStation.facility_name || myStation.region_name || '—'
    : myStation.district_name || myStation.region_name || '—';
  const myMkoa = myStation.region_name || '—';
  const malipoHali = (user as any)?.is_verified ? 'amelipa' : 'haujalipa';
  const idaraYangu = isHealth && !isWizara
    ? 'Afya — TAMISEMI'
    : isElimuJuu
      ? `Elimu ya Juu — ${getIdara(user as any)}`
      : user?.category === 'education'
        ? `Elimu — ${getIdara(user as any)}`
        : (getIdara(user as any) || '—');
  const myFani = profile?.fani || (user as any)?.fani || '';
  const myCheo = profile?.cheo || (user as any)?.cheo || '';
  const myGrade = profile?.salary_grade || (user as any)?.salary_grade || '';
  const kadaYangu = fmtKada((user as any)?.cadre_display, user?.cadre_code);

  const subLabel2 = isWizara ? 'Hospitali wanakotoka' : isElimuJuu ? (user?.category === 'veta' ? 'Chuo cha VETA wanakotoka' : 'Chuo wanakotoka') : 'Wilaya wanakotoka';
  const subAll2 = isWizara ? 'Hospitali zote' : isElimuJuu ? 'Chuo zote' : 'Wilaya zote';
  const filterLabels = ['Mkoa wanakotoka', subLabel2, niSekondari ? 'Masomo' : (niKilimo || niUmma) ? 'Kada' : 'Cheo'];
  const filterDisplays = [
    regionSel ? (regions.find(r => String(r.id) === regionSel)?.name ?? 'Mikoa yote') : 'Mikoa yote',
    !regionSel ? 'Chagua mkoa kwanza' : subSel ? (subOpts.find(o => o.value === subSel)?.label ?? subAll2) : subAll2,
    cadreFilter ? (cadreOpts.find(o => o.code === cadreFilter)?.label ?? 'Vyote') : (niKilimo || niUmma) ? 'Kada zote' : 'Vyote',
  ];
  const filterDisabled = [false, !regionSel, false];
  const hasActiveFilter = !!regionSel || !!cadreFilter || (niSekondari && subjectFilter !== '');
  const currentSheetVal = sheetIdx === 0 ? regionSel : sheetIdx === 1 ? subSel : cadreFilter;
  const filteredSheetItems = sheetQuery.trim()
    ? sheetItems.filter(item =>
        item.label.toLowerCase().includes(sheetQuery.toLowerCase()) ||
        item.sub.toLowerCase().includes(sheetQuery.toLowerCase())
      )
    : sheetItems;
  const sheetPlaceholders = ['Tafuta mkoa', isWizara ? 'Tafuta hospitali' : isElimuJuu ? 'Tafuta chuo...' : 'Tafuta wilaya', (niKilimo || niUmma) ? 'Tafuta kada...' : 'Tafuta cheo au kifupi, mf. CO'];
  const sheetColNames = ['Mkoa', isWizara ? 'Hospitali' : isElimuJuu ? 'Chuo' : 'Wilaya', (niKilimo || niUmma) ? 'Kada' : 'Cheo'];

  function hl(text: string, query: string) {
    if (!query.trim()) return <>{text}</>;
    const idx = text.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return <>{text}</>;
    return (
      <>
        {text.slice(0, idx)}
        <span style={{ background: '#FEF9C3', borderRadius: 2 }}>{text.slice(idx, idx + query.length)}</span>
        {text.slice(idx + query.length)}
      </>
    );
  }

  return (
    <div className={s.wrap}>
      {/* Greeting */}
      <p className={s.greetSub}>Karibu,</p>
      <h1 className={s.greetName}>{user?.full_name || '—'}</h1>
      <p className={s.greetRole}>
        {user?.category === 'education'
          ? niLabTech ? 'Lab Technician — Shule' : `Mwalimu — ${getIdara(user as any)}`
          : isElimuJuu
            ? (myCheo ? [myCheo, myGrade].filter(Boolean).join(' · ') : kadaYangu)
            : kadaYangu}
      </p>

      {/* Summary strip */}
      <div style={{ marginBottom: 14 }}>
        <table className={s.sumTable}>
          <tbody>
            <tr>
              <td>Idara</td>
              <td>{idaraYangu}</td>
            </tr>
            {isElimuJuu && myFani && (
              <tr>
                <td>Fani</td>
                <td>{myFani}</td>
              </tr>
            )}
            {user?.category === 'education' && mySubjects.length > 0 && (
              <tr>
                <td>Masomo</td>
                <td>{mySubjects.map((c) => subjectNames[c] ? `${subjectNames[c]} (${c})` : c).join(', ')}</td>
              </tr>
            )}
            {!isElimuJuu && user?.category !== 'education' && (user?.cadre_code || (user as any)?.cadre_display) && (
              <tr>
                <td>Kada</td>
                <td>{kadaYangu}</td>
              </tr>
            )}
            <tr>
              <td>Mkoa</td>
              <td>{myMkoa}</td>
            </tr>
            <tr>
              <td>{isWizara ? 'Hospitali' : isElimuJuu ? (user?.category === 'veta' ? 'Chuo cha VETA' : 'Chuo') : 'Wilaya'}</td>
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
      <div className={s.hdrRow} style={{ marginBottom: 10, marginTop: 0 }}>
        <h2 className={s.hdrTitle}>Wanaotaka kuja kwako</h2>
        <span style={{ fontSize: 11, color: '#2f855a', fontWeight: 700, marginRight: 14 }}>● LIVE</span>
      </div>

      <div className={s.statBar} style={{ marginBottom: 14 }}>
        <div className={s.statItem}>
          <div className={s.statNum}>{loading ? '…' : total}</div>
          <div className={s.statLbl}>{isHealth ? 'Watu wa Afya' : niSekondari ? 'Walimu wa Sekondari' : niMsingi ? 'Walimu wa Msingi' : niLabTech ? 'Lab Technicians' : isElimuJuu ? (user?.category === 'nactvet' ? 'Wakufunzi' : user?.category === 'veta' ? 'Walimu wa VETA' : 'Wahadhiri') : niKilimo ? 'Watu wa Kilimo' : niUmma ? 'Watumishi wa Umma' : 'Watu'}</div>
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
      <div style={{ marginBottom: 14 }}>
        {[0, 1].map((idx) => (
          <div key={idx} style={{ marginTop: idx === 0 ? 0 : 14 }}>
            <div style={{ fontSize: 13, color: '#2d3748', marginBottom: 6 }}>{filterLabels[idx]}</div>
            <div
              role="button"
              tabIndex={filterDisabled[idx] ? -1 : 0}
              onClick={() => openSheet(idx)}
              style={{
                height: 38, border: '1px solid #cbd5e0', borderRadius: 4,
                display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px',
                fontSize: 13, cursor: filterDisabled[idx] ? 'default' : 'pointer',
                background: filterDisabled[idx] ? '#edf2f7' : '#fff',
                color: filterDisabled[idx] ? '#a0aec0' : '#1a202c',
                userSelect: 'none' as const,
              }}
            >
              <span style={{ flex: 1 }}>{filterDisplays[idx]}</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={filterDisabled[idx] ? '#a0aec0' : '#4a5568'} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </div>
          </div>
        ))}

        {/* 3rd filter: hidden for primary/labtech; Masomo segmented (secondary) or Cheo dropdown */}
        {!niMsingi && !niLabTech && <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 13, color: '#2d3748', marginBottom: 6 }}>{filterLabels[2]}</div>
          {niSekondari ? (
            <div style={{ display: 'flex', border: '1px solid #cbd5e0', borderRadius: 4, overflow: 'hidden' }}>
              {([
                { val: '' as const, lbl: 'Yote', sub: 'masomo yote' },
                { val: 'somo1' as const, lbl: 'Somo 1', sub: 'linafanana' },
                { val: 'masomo2' as const, lbl: 'Masomo 2', sub: 'yanafanana' },
              ] as { val: '' | 'somo1' | 'masomo2'; lbl: string; sub: string }[]).map((tab, i) => (
                <button
                  key={tab.val}
                  type="button"
                  onClick={() => setSubjectFilter(tab.val)}
                  style={{
                    flex: 1, padding: '7px 10px', border: 'none',
                    borderLeft: i > 0 ? '1px solid #cbd5e0' : 'none',
                    background: '#fff',
                    color: subjectFilter === tab.val ? '#0d4a8b' : '#2d3748',
                    fontSize: 12.5, fontWeight: subjectFilter === tab.val ? 700 : 400, cursor: 'pointer',
                    fontFamily: 'inherit', boxShadow: subjectFilter === tab.val ? 'inset 0 0 0 1.5px #0d4a8b' : 'none',
                    lineHeight: 1.3,
                  }}
                >
                  {tab.lbl}
                  <small style={{ display: 'block', fontSize: 10.5, color: '#718096', fontWeight: 400 }}>{tab.sub}</small>
                </button>
              ))}
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => openSheet(2)}
              style={{
                height: 38, border: '1px solid #cbd5e0', borderRadius: 4,
                display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px',
                fontSize: 13, cursor: 'pointer', background: '#fff', color: '#1a202c',
                userSelect: 'none' as const,
              }}
            >
              <span style={{ flex: 1 }}>{filterDisplays[2]}</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4a5568" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </div>
          )}
        </div>}

        {hasActiveFilter && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
            <span onClick={clearFilters} style={{ fontSize: 13, fontWeight: 700, color: '#c53030', cursor: 'pointer' }}>
              Ondoa vichujio
            </span>
          </div>
        )}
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
        pageRows.map(({ c, m }) => {
          const initials = getInitial(c.full_name);
          const pct = m?.pct ?? 0;
          const pctHigh = pct >= 90;
          const pctMed = pct >= 50 && pct < 90;
          const years = c.years_of_service ? String(c.years_of_service) : null;
          const regAt = c.created_at || c.registered_at;
          // created_at inaweza kuwa na sekunde ndogo 6 (microseconds) — punguza hadi 3
          const regIso = regAt ? String(regAt).replace(/(\.\d{3})\d+/, '$1') : '';
          const regMs = regIso ? new Date(regIso).getTime() : NaN;
          const cdests = (c.desired_destinations || []) as any[];
          const myDest = cdests.find((d: any) => d.region_name === myRegionName)
            || cdests[0];

          return (
            <MatchCardWrap key={c.user_id} active={m !== null && m.pct !== null} className={s.matchCard}>
              {/* Header */}
              <div className={s.matchHdr}>
                <div className={s.matchAvatar}>{initials}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className={s.matchName}>{c.full_name}</div>
                  <div className={s.matchSub}>
                    {c.category === 'education' ? (
                      <>
                        <span className={s.matchSubBlue}>Elimu</span>
                        <span style={{ color: '#4a5568' }}> • {idaraKadi(c)}</span>
                      </>
                    ) : (
                      <>
                        <span className={s.matchSubBlue}>{getIdara(c)}</span>
                        {['tcu', 'nactvet', 'veta'].includes(c.category || '')
                          ? (c.cheo || c.salary_grade) && <span style={{ color: '#4a5568' }}>{` • ${fmtCheo(c)}`}</span>
                          : (c.cadre_display || c.cadre_code) ? <span style={{ color: '#4a5568' }}>{` • ${fmtKada(c.cadre_display, c.cadre_code)}`}</span> : ''}
                      </>
                    )}
                  </div>
                </div>
                <div className={s.matchHdrRight}>
                  {c.has_match === 'amepata'
                    ? <span className={s.stGreen}>● Amepata</span>
                    : <span className={s.stRed}>● Hajapata</span>}
                </div>
              </div>

              {/* Safari: KUTOKA / ANATAKA / ANAKUJA + alama */}
              <div className={`${s.matchFlow}${m !== null && m.pct !== null ? ' ' + s.matchFlowWaka : ''}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className={s.matchFlowRow}>
                    <span className={`${s.flowDot} ${s.flowGrey}`} />
                    <div>
                      <span className={s.lb2}>KUTOKA</span>
                      <span className={s.flowText}>{fmtStation(c.current_station, isWizara, isElimuJuu)}</span>
                    </div>
                  </div>
                  <div style={{ borderLeft: '2px dotted #a0aec0', height: 18, margin: '2px 0 2px 5px' }} />
                  <div className={s.matchFlowRow}>
                    <span className={`${s.flowDot} ${s.flowBlue}`} />
                    <div>
                      <span className={s.lb2} style={{ color: '#0d4a8b' }}>ANATAKA</span>
                      <span className={s.flowText}>
                        {myDest
                          ? fmtMahali(myDest, isWizara, isElimuJuu)
                          : fmtDests(cdests, isWizara, isElimuJuu)}
                      </span>
                    </div>
                  </div>
                  {myDest && (
                    <>
                      <div style={{ borderLeft: '2px dotted #9ae6b4', height: 18, margin: '2px 0 2px 5px' }} />
                      <div className={s.matchFlowRow}>
                        <span className={`${s.flowDot} ${s.flowGreen}`} />
                        <div>
                          <span className={s.lb2} style={{ color: '#2f855a' }}>ANAKUJA</span>
                          <span className={s.flowText}>{myDest.region_name || myRegionName}</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {m !== null && m.pct !== null && <MatchScoreRing pct={pct} pctHigh={pctHigh} pctMed={pctMed} />}
              </div>

              {/* Masomo */}
              {(c.subjects || []).length > 0 && (
                <div className={s.subjectBox}>
                  <div className={s.lb2} style={{ marginBottom: 8 }}>MASOMO</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {(c.subjects as string[]).map((sub: string) => (
                      <div key={sub} className={mySubjects.includes(sub) ? s.subjectOn : s.subjectOff}>{subjLabel(sub)}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Miaka ya kazi + Amejisajili */}
              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <div className={s.factBox}>
                  <div className={s.lb2} style={{ marginBottom: 6 }}>MIAKA YA KAZI</div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    {['1','2','3'].map(y => (
                      <span key={y} className={`${s.yearChip}${years === y ? ' ' + s.yearChipOn : ''}`}>
                        {YEARS_LABELS[y]}
                      </span>
                    ))}
                  </div>
                </div>
                {Number.isFinite(regMs) && (
                  <div className={s.factBox}>
                    <div className={s.lb2} style={{ marginBottom: 4 }}>AMEJISAJILI</div>
                    <span style={{ fontWeight: 600, fontSize: 13.5, color: '#1a202c', display: 'block' }}>{timeAgo(regMs, 'sw')}</span>
                    <span style={{ fontSize: 12, color: '#0d4a8b' }}>{fmtRegDate(regIso)}</span>
                  </div>
                )}
              </div>

              {/* Jedwali dogo */}
              <table className={s.miniTable} style={{ marginTop: 10, marginBottom: 0 }}>
                <tbody>
                  <tr>
                    <td><span className={s.miniLbl}>Elimu</span><b>{fmtEdu(c.education_level)}</b></td>
                    {['tcu','nactvet','veta'].includes(c.category || '')
                      ? <td><span className={s.miniLbl}>Fani</span><b>{c.fani || '—'}</b></td>
                      : <td><span className={s.miniLbl}>Ngazi</span><b>{c.salary_grade || '—'}</b></td>
                    }
                  </tr>
                  <tr>
                    <td><span className={s.miniLbl}>Idara</span><b>{idaraKadi(c)}</b></td>
                    <td><span className={s.miniLbl}>Malipo</span>{c.has_paid ? <b style={{ color: '#2f855a' }}>Amelipa</b> : <b style={{ color: '#c53030' }}>Hajalipia</b>}</td>
                  </tr>
                </tbody>
              </table>

              {/* Vidhibiti */}
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button type="button" className={s.btn} style={{ flex: 1, height: 34, fontSize: 12, padding: '0 12px' }}
                  onClick={() => handleContact(c, 'call')}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7A2 2 0 0 1 22 16.9z"/></svg>
                  Piga
                </button>
                <button type="button" className={s.btn} style={{ flex: 1, height: 34, fontSize: 12, padding: '0 12px' }}
                  onClick={() => handleContact(c, 'sms')}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16v12H8l-4 4z"/></svg>
                  SMS
                </button>
                <button type="button" className={s.btn} style={{ flex: 1, height: 34, fontSize: 12, padding: '0 12px', borderColor: '#2f855a', color: '#2f855a' }}
                  onClick={() => handleContact(c, 'wa')}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 9.5c.5 2.5 2.5 4.5 5 5l1.2-1.2 2 .9-.5 1.6c-4 .3-8.3-4-8-8l1.6-.5.9 2z"/></svg>
                  WhatsApp
                </button>
              </div>
            </MatchCardWrap>
          );
        })
      )}

      {/* Pagination */}
      {filteredRows.length > CARDS_PER_PAGE && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '14px 0 4px', gap: 8 }}>
          <button
            onClick={() => { setCurrentPage(p => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            disabled={currentPage <= 1}
            style={{ height: 36, padding: '0 16px', border: '1.5px solid #B9C6E3', borderRadius: 4, background: '#fff', fontSize: 13.5, fontWeight: 700, color: currentPage <= 1 ? '#B9C6E3' : '#0d4a8b', cursor: currentPage <= 1 ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}
          >
            ← Iliyopita
          </button>
          <span style={{ fontSize: 13, color: '#718096', fontWeight: 500 }}>
            Ukurasa <b style={{ color: '#1a202c' }}>{currentPage}</b> / {totalPages}
          </span>
          <button
            onClick={() => { setCurrentPage(p => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            disabled={currentPage >= totalPages}
            style={{ height: 36, padding: '0 16px', border: '1.5px solid #B9C6E3', borderRadius: 4, background: currentPage >= totalPages ? '#fff' : '#0d4a8b', fontSize: 13.5, fontWeight: 700, color: currentPage >= totalPages ? '#B9C6E3' : '#fff', cursor: currentPage >= totalPages ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}
          >
            Inayofuata →
          </button>
        </div>
      )}

      {/* Bottom Sheet Filter */}
      {sheetOpen && (
        <>
          <div
            onClick={closeSheet}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(40,44,52,.45)', zIndex: 200,
              transition: 'opacity .25s', opacity: sheetVisible ? 1 : 0,
            }}
          />
          <div
            style={{
              position: 'fixed', left: 0, right: 0, bottom: 0, height: '86vh',
              background: '#fff', borderRadius: '4px 4px 0 0',
              display: 'flex', flexDirection: 'column',
              transform: sheetVisible ? 'translateY(0)' : 'translateY(100%)',
              transition: 'transform .25s ease',
              zIndex: 201,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 10px', borderBottom: '1px solid #D6DEEE', flexShrink: 0 }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700, color: '#1a202c' }}>{filterLabels[sheetIdx]}</div>
                <div style={{ fontSize: 12.5, color: '#718096', marginTop: 2 }}>
                  {sheetItems.length - 1} {sheetIdx === 0 ? 'mikoa' : sheetIdx === 1 ? (isWizara ? 'hospitali' : isElimuJuu ? 'vyuo' : 'wilaya') : 'vyeo'}
                </div>
              </div>
              <button onClick={closeSheet} style={{ height: 30, padding: '0 12px', border: '1px solid #B9C6E3', borderRadius: 4, fontSize: 13, fontWeight: 700, color: '#0d4a8b', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>Funga</button>
            </div>
            <div style={{ padding: '10px 16px', flexShrink: 0 }}>
              <div style={{ height: 40, border: '1px solid #B9C6E3', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#718096" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <circle cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4.2-4.2"/>
                </svg>
                <input
                  value={sheetQuery}
                  onChange={e => setSheetQuery(e.target.value)}
                  placeholder={sheetPlaceholders[sheetIdx]}
                  style={{ flex: 1, border: 0, outline: 0, fontSize: 14, fontFamily: 'inherit', color: '#1a202c' }}
                />
              </div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', overscrollBehavior: 'contain', padding: '0 16px 16px' }}>
              {filteredSheetItems.length === 0 ? (
                <div style={{ padding: '22px 12px', textAlign: 'center', color: '#718096', fontSize: 13.5 }}>
                  Hakuna kinacholingana na &quot;{sheetQuery}&quot;
                </div>
              ) : (
                <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', fontSize: 14 }}>
                  <colgroup><col style={{ width: 40 }} /><col /><col style={{ width: 106 }} /></colgroup>
                  <thead>
                    <tr>
                      <th style={{ position: 'sticky', top: 0, zIndex: 1, border: '1px solid #D6DEEE', padding: '10px 8px', background: '#F4F6F9', fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: '#1a202c' }}>Na.</th>
                      <th style={{ position: 'sticky', top: 0, zIndex: 1, border: '1px solid #D6DEEE', padding: '10px 8px 10px 12px', background: '#F4F6F9', fontSize: 12.5, fontWeight: 700, textAlign: 'left', color: '#1a202c' }}>{sheetColNames[sheetIdx]}</th>
                      <th style={{ position: 'sticky', top: 0, zIndex: 1, border: '1px solid #D6DEEE', background: '#F4F6F9' }} />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSheetItems.map((item, k) => {
                      const sel = item.value === currentSheetVal || (item.value === '' && !currentSheetVal);
                      return (
                        <tr key={item.value || '_all'}>
                          <td style={{ border: '1px solid #D6DEEE', verticalAlign: 'middle', textAlign: 'center', padding: '9px 0', fontWeight: sel ? 800 : 700, color: sel ? '#0d4a8b' : '#1a202c' }}>{k + 1}</td>
                          <td style={{ border: '1px solid #D6DEEE', verticalAlign: 'middle', padding: '9px 12px' }}>
                            <div style={{ fontSize: 14.5, fontWeight: sel ? 800 : 600, color: sel ? '#0d4a8b' : '#1a202c', lineHeight: 1.35 }}>{hl(item.label, sheetQuery)}</div>
                            {item.sub && <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1a202c', marginTop: 2 }}>{hl(item.sub, sheetQuery)}</div>}
                          </td>
                          <td style={{ border: '1px solid #D6DEEE', verticalAlign: 'middle', textAlign: 'center', padding: '7px 4px' }}>
                            <button
                              onClick={() => pickSheetItem(item.value, item.label)}
                              style={{ width: 96, height: 30, fontSize: 12, border: '1px solid #B9C6E3', borderRadius: 4, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#0d4a8b', fontWeight: sel ? 800 : 700, background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}
                            >
                              {sel ? 'Chaguliwa' : 'Chagua'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          {sheetToast !== null && (
            <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 202, pointerEvents: 'none' }}>
              <div style={{ width: 260, background: '#fff', borderRadius: 4, padding: '22px 18px 24px', textAlign: 'center', boxShadow: '0 6px 24px rgba(0,0,0,.2)', pointerEvents: 'auto' }}>
                <div style={{ width: 64, height: 64, margin: '0 auto', borderRadius: '50%', border: '4px solid #9CC3F0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#3B82C4" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12.5 4.5 4.5L19 7.5"/>
                  </svg>
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#4A4F57', marginTop: 12 }}>Imechaguliwa</div>
                <div style={{ fontSize: 14.5, color: '#6B7280', marginTop: 6 }}>{filterLabels[sheetIdx]}: {sheetToast}</div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {modal && (
        <div className={s.overlay} style={{ padding: 0 }} onClick={() => setModal(null)}>
          <div className={s.pop} style={{ padding: '24px 20px', boxShadow: '0 1px 4px rgba(0,0,0,.07)' }} onClick={e => e.stopPropagation()}>
            {modal.kind === 'changia' && (
              <>
                <div style={{ width: 78, height: 78, margin: '0 auto 12px', borderRadius: '50%', border: '3px solid #90b4e8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3b6fc0', fontWeight: 800, fontSize: 36, fontFamily: 'Georgia,serif', lineHeight: 1 }}>i</div>
                <p className={s.popTitle} style={{ fontSize: 19 }}>Changia upate namba</p>
                <p className={s.popBody} style={{ fontSize: 14, margin: '8px 0 18px' }}>
                  Ili {modal.verb} <strong>{modal.name}</strong> na wengine wote, changia TZS 2,500 kwa namba hii. Unachangia <strong>mara moja tu</strong>.
                </p>
                <div className={s.popBtns}>
                  <button type="button" className={`${s.popBtn} ${s.popBtnOut}`} style={{ height: 38 }} onClick={() => setModal(null)}>Ghairi</button>
                  <Link href="/changia" className={`${s.popBtn} ${s.popBtnBlue}`} style={{ height: 38 }} onClick={() => setModal(null)}>Changia</Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
