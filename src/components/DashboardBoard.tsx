'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth';
import {
  getBoard, getRegions, getFacilities, logContact, bustGetCache, getCadres, isDefaultName,
  getTrueMatches,
  type Region, type District, type Facility, type Cadre,
} from '@/lib/api';
import { useLiveEvents } from '@/lib/useLiveEvents';
import { useLive } from '@/lib/liveSocket';
import { useDataVersion } from '@/lib/useDataVersion';
import { useI18n, useT } from '@/lib/i18n';
import { boardEmptyMessage } from '@/lib/i18n_board';
import { getInitial } from '@/lib/initials';
import { timeAgo } from '@/lib/timeAgo';
import { parseServerDate } from '@/lib/dates';
import { playArrivalSound } from '@/lib/sound';
import Spinner from '@/components/Spinner';
import { getMe, getDepartments } from '@/lib/api';
import { getDistrictsByRegion } from '@/lib/tzDistricts';
import {
  Users, MapPin, Target, Phone, MessageSquare, Clock, Search,
  Zap, Filter, HandCoins, ArrowLeftRight,
} from 'lucide-react';

const FRESH_MS = 30 * 60 * 1000; // "Mpya" badge kwa waliotokea ndani ya NUSU SAA (30min)
const PAGE_SIZE = 5; // Wageni 5 wa kwanza pale juu — zilizobaki pagination (Next)

/* Helpers — kada + category labels */
const CADRE_LABELS: Record<string, string> = {
  'TEACHER_PRIMARY': 'Mwalimu wa Msingi', 'TEACHER_SECONDARY': 'Mwalimu wa Sekondari',
  'TEACHER_SPECIAL': 'Mwalimu wa Elimu ya Pekee',
  'MD': 'Daktari (MD)', 'CO': 'Afisa wa Afya (CO)', 'ACO': 'Msaidizi wa Afisa wa Afya',
  'CA': 'Msaidizi wa Kliniki', 'AMO': 'Msaidizi wa Daktari', 'NO': 'Afisa wa Ugojaji (NO)',
  'RN': 'Muuguzi Aliyesajiliwa (RN)', 'EN': 'Muuguzi Aliyeandikwa (EN)',
  'ANO': 'Msaidizi wa Ugojaji (ANO)', 'HA': 'Msaidizi wa Afya (HA)', 'MA': 'Msaidizi wa Matibabu (MA)',
  'LAB_TECH_1': 'Lab Technologist I', 'LAB_TECH_2': 'Lab Technologist II',
  'LAB_SCI_2': 'Lab Scientist II', 'LAB_ASST': 'Msaidizi wa Maabara',
  'LAB_TECH_SCHOOL': 'Lab Technician',
  'MALT': 'Medical Lab Technologist',
  'SR_LAB_ASST': 'Msaidizi Mkuu wa Maabara', 'PHARM_2': 'Dawa (Pharmacist II)',
  'MED_SPECIALIST': 'Daktari Bingwa', 'DENTAL_SPECIALIST': 'Daktari wa Meno (Bingwa)',
  'TCU': 'Mwalimu wa Elimu ya Juu (TCU)',
  'NACTVET': 'Mwalimu wa Elimu ya Juu (NACTVET)',
  'VETA': 'Mwalimu wa Elimu ya Juu (VETA)',
  'PUTS_1': 'Tutorial Assistant (TCU)', 'PUTS_2': 'Assistant Lecturer (TCU)',
  'PUTS_3': 'Lecturer (TCU)', 'PUTS_4': 'Senior Lecturer (TCU)',
  'PUTS_5': 'Associate Professor (TCU)', 'PUTS_6': 'Professor (TCU)',
  'VTS_2': 'Vocational Teacher II', 'VTS_3': 'Vocational Teacher III',
  'VTS_4': 'Senior Vocational Teacher I', 'VTS_5': 'Senior Vocational Teacher II',
  'VTS_6': 'Principal Vocational Teacher I', 'VTS_7': 'Principal Vocational Teacher II',
  'VTS_8': 'Chief Vocational Teacher',
  'PHTS_1': 'Higher Technical Teacher I', 'PHTS_2': 'Higher Technical Teacher II',
  'PHTS_3': 'Senior Higher Technical Teacher',
  'VEO': 'Village Executive Officer (VEO)', 'MEO': 'Mtaa Executive Officer (MEO)',
  'WEO': 'Ward Executive Officer (WEO)', 'HRO': 'Human Resources Officer',
  'AO': 'Administrative Officer', 'ACCOUNTS_OFF': 'Accountant / Finance Officer',
  'PROC_OFF': 'Procurement Officer', 'LEGAL_OFF': 'Legal Officer',
  'AFISA_KILIMO': 'Afisa Kilimo', 'AFISA_MIFUGO': 'Afisa Mifugo',
  'BVM': 'Bwana Mifugo (BVM)', 'AFISA_UVUVI': 'Afisa Uvuvi',
  'AFISA_USHIRIKA': 'Afisa Ushirika', 'MHANDISI_KILIMO': 'Mhandisi wa Kilimo',
  'AFISA_MAZINGIRA': 'Afisa Mazingira', 'MTAALAMU_MBEGU': 'Mtaalamu wa Mbegu',
};
const ELIMU_LABELS: Record<string, string> = {
  certificate: 'Cheti', diploma: 'Diploma', degree: 'Shahada',
  masters: 'Uzamili', phd: 'Uzamivu', primary: 'Msingi', secondary: 'Sekondari',
};
function cadreLabel(code: string): string { return CADRE_LABELS[code] || code || '—'; }
function categoryLabel(cat: string): string {
  if (cat === 'education')          return 'Elimu';
  if (cat === 'health')             return 'Afya';
  if (cat === 'kilimo')             return 'Kilimo';
  if (cat === 'watumishi_wa_umma')  return 'Watumishi wa Umma';
  if (cat === 'utawala')            return 'Watumishi wa Umma'; // legacy
  if (cat === 'tcu')                return 'TCU (Elimu ya Juu)';
  if (cat === 'nactvet')            return 'NACTVET';
  if (cat === 'veta')               return 'VETA';
  return cat || '—';
}

/* Majina ya idara (dynamic kutoka DB) — idara mpya ya admin (Mifugo, Kilimo...)
   inaonekana kwa JINA lake kwenye kadi, sio code ghafi. */
let DEPT_NAMES: Record<string, string> = {};
function deptName(cat: string): string {
  return DEPT_NAMES[cat] || categoryLabel(cat);
}

export default function DashboardBoard() {
  const t = useT();
  const lang = useI18n((s) => s.lang);
  const { user } = useAuth();
  const myStation = (user?.current_station || {}) as any;
  const dests = (user?.desired_destinations || []) as any[];
  const myCategory = user?.category;
  const isAdmin = !!(user as any)?.is_admin;
  // Kichujio cha masomo ni kwa ELIMU tu (walimu wana masomo). Idara nyingine
  // (Mifugo, Kilimo, Watumishi wa Umma...) hazina masomo — zamani zote
  // zisizo 'health' zilionyeshwa vichujio vya masomo na kuhisi kama walimu.
  // Admin anaona ZOTE (anaweza kuchuja kwa masomo ya walimu).
  const myCadreCode = (user as any)?.cadre_code || '';
  const isEdu = isAdmin ? true : (myCategory === 'education' && myCadreCode !== 'LAB_TECH_SCHOOL');

  // Mikoa anayotaka kwenda (k.m. Dar + Pwani) + mikoa aliyoifuata (k.m. Tanga)
  const destRegionIds = useMemo(
    () => Array.from(new Set(dests.map((d) => d.region_id).filter((x): x is number => typeof x === 'number'))),
    [dests]
  );
  const destRegionNames = useMemo(
    () => Array.from(new Set(dests.map((d) => d.region_name).filter(Boolean))),
    [dests]
  );
  const [regions, setRegions] = useState<Region[]>([]);

  // Mikoa anayojali = DESTINATIONS tu (mikoa anayotaka kwenda) — hii ndiyo
  // inayoamua ni watu gani wanaokuja mkoa wake (wanaotoka hiyo mikoa).
  // Mtu anaweza kubadilisha drop-down na kuona mikoa YOTE ya Tanzania.
  const watchedIds = useMemo(() => destRegionIds, [destRegionIds]);

  const watchedNames = useMemo(() => destRegionNames, [destRegionNames]);

  // Default: mkoa wa KWANZA anayotaka kwenda (destination) — mtu akiingia
  // anaona watu wanaokuja mkoa wake kutoka mkoa huo papo hapo. Akiwa na
  // destinations nyingi → '__all__' (zote). Anaweza kubadilisha drop-down.
  const [regionSel, setRegionSel] = useState<string>('__all__');
  const [districtId, setDistrictId] = useState<number | undefined>();
  const [facilityId, setFacilityId] = useState<string | undefined>();
  // Kichujio cha masomo: off (wote) / any (somo moja linalofanana) / all (yote
  // mawili yanafanana) / none (wasio na somo linalofanana) + search ya masomo.
  const [subjectFilter, setSubjectFilter] = useState<'off' | 'any' | 'all' | 'none'>('off');
  const [subjectQ, setSubjectQ] = useState('');
  const [cadreCode, setCadreCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const u = useAuth.getState().user as any;
    if (!u?.is_admin && u?.category === 'education') return u?.cadre_code || '';
    return '';
  });
  const [board, setBoard] = useState<any>(null);
  const [districts, setDistricts] = useState<District[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());
  const [page, setPage] = useState(1);
  const [lastArrivalKey, setLastArrivalKey] = useState<string | null>(null);
  const [cadres, setCadres] = useState<Cadre[]>([]);
  const [trueMatches, setTrueMatches] = useState<any[]>([]);
  const [showTrueMatches, setShowTrueMatches] = useState(true);

  // Load cadres dynamically based on category
  useEffect(() => {
    const cat = isAdmin ? undefined : myCategory;
    getCadres(cat).then(setCadres).catch(() => {});
  }, [isAdmin, myCategory]);

  // Majina ya idara (dynamic) — kadi za board zinaonyesha jina la idara
  // halisi (Mifugo, Kilimo...) badala ya code ghafi.
  useEffect(() => {
    getDepartments().then((list: any[]) => {
      DEPT_NAMES = Object.fromEntries((list || []).map((d) => [d.code, `${d.icon ? `${d.icon} ` : ''}${d.name}`]));
    }).catch(() => {});
  }, []);

  // REFRESH user data on mount — is_verified + contact_enabled lazima ziwe FRESH
  // ili canContact isome data halisi, sio stale ya auth store.
  useEffect(() => {
    getMe(true).then((me: any) => useAuth.getState().setUser(me)).catch(() => {});
  }, []);
  const [hasMatchFilter, setHasMatchFilter] = useState<'all' | 'amepata' | 'hajapata'>('all');
  const { messages, connected } = useLiveEvents(['match.found', 'user.registered', 'user.profile_updated', 'user.changed', 'user.removed', 'contact.toggled', 'user.match_status_set']);
  // ONLINE status LIVE: presence events (WS) zinabroadcast kwa wote — board
  // inatumia hii (sio `c.online` stale ya fetch) ili mtu akitoka/kuingia
  // aonekane PAPO HAPO bila refresh ya page.
  const liveOnline = useLive((s) => s.onlineUserIds);

  // GLOBAL TOAST — moja tu kwa wakati, inareplace kila click
  const [cardToast, setCardToast] = useState<{ msg: string; uid: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function showCardToast(msg: string, uid: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setCardToast(null); // futa kwanza ili "inatokea upya" kila click
    setTimeout(() => {
      setCardToast({ msg, uid });
      toastTimer.current = setTimeout(() => setCardToast(null), 3000);
    }, 50); // ndogo ili React iscreenshot state mpya
  }

  // Re-render "muda uliopita" kila sekunde 30
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // Mkoa mmoja halisi uliochaguliwa (kwa cascading wilaya/vituo)
  const singleRegion = useMemo(() => {
    if (regionSel === '__all__') return watchedIds.length === 1 ? watchedIds[0] : undefined;
    if (regionSel === '') return undefined;
    const n = Number(regionSel);
    return Number.isNaN(n) ? undefined : n;
  }, [regionSel, watchedIds]);

  const effectiveRegionIds = useMemo(() => {
    if (regionSel === '__all__') return []; // Wote — hakuna filter ya mkoa
    if (singleRegion !== undefined) return [singleRegion];
    return [];
  }, [regionSel, singleRegion]);

  const loadBoard = useCallback(async (forceFresh = false) => {
    setLoading(true);
    try {
      const params: any = { scope: 'incoming' };
      if (effectiveRegionIds.length) params.region_ids = effectiveRegionIds.join(',');
      if (districtId !== undefined) params.district_id = districtId;
      if (facilityId !== undefined) params.facility_id = facilityId;
      if (subjectFilter !== 'off') params.subject_filter = subjectFilter;
      if (subjectQ.trim()) params.subject_q = subjectQ.trim();
      if (cadreCode) params.cadre_code = cadreCode;
      bustGetCache(); // FUSHA frontend cache — data lazima iwe FRESH kila filter inapobadilika
      const b = await getBoard(params, forceFresh);
      setBoard(b);
    } finally {
      setLoading(false);
    }
  }, [effectiveRegionIds, districtId, facilityId, subjectFilter, subjectQ, cadreCode]);



  // Load regions kwa dropdown ya chanzo
  // REAL-TIME: admin akibadilisha mikoa (Data Management) → dropdown hii
  // inajirefresh PAPO HAPO bila refresh ya page (event-driven).
  // NOTE: bypassCache=True pale data change inapotokea — hii inahakikisha
  //   hata kama Redis cache imekuwa fresh, frontend inapata data mpya.
  const dv = useDataVersion();
  useEffect(() => {
    getRegions(true).then(setRegions).catch(() => {});
  }, [dv]);

  // Sync: default ni '__all__' — onyesha WATU WOTE wa mikoa yote wanaokuja
  useEffect(() => {
    if (regionSel === '') {
      setRegionSel('__all__');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionSel]);

  // Cascading: wilaya za mkoa mmoja uliochagua — district cache iko
  // localStorage (siku 24), kwa hivyo kurudi kwenye mkoa ule ule ni INSTANT.
  useEffect(() => {
    if (singleRegion !== undefined) {
      setDistricts(getDistrictsByRegion(singleRegion) as any[]);
    } else {
      setDistricts([]);
    }
    setDistrictId(undefined);
    setFacilities([]);
    setFacilityId(undefined);
  }, [singleRegion]);

  // Cascading: vituo vya wilaya iliyochaguliwa — facility cache iko
  // localStorage (siku 24), instatn pale unapoamua wilaya.
  // Admin anaona vituo vya category ZOTE (health + education).
  useEffect(() => {
    if (districtId !== undefined) {
      if (isAdmin) {
        // Admin: load vituo vyote (health + education)
        Promise.all([
          getFacilities(districtId, 'health').catch(() => []),
          getFacilities(districtId, 'education').catch(() => []),
        ]).then(([h, e]) => setFacilities([...h, ...e])).catch(() => setFacilities([]));
      } else {
        getFacilities(districtId, (myCategory as any) || 'health').then(setFacilities).catch(() => setFacilities([]));
      }
    } else {
      setFacilities([]);
    }
    setFacilityId(undefined);
  }, [districtId, myCategory, isAdmin]);

  useEffect(() => { loadBoard(true); }, [loadBoard]);  // ALWAYS force fresh — filter/cache hazipaswi kuzuia data mpya

  // MATCH ZA KWELI — load kwenye mount na kila WS event
  useEffect(() => {
    getTrueMatches(30).then((r: any) => setTrueMatches(r.matches || [])).catch(() => {});
  }, []);
  useEffect(() => {
    if (!messages.length) return;
    const latest = messages[messages.length - 1];
    if (latest.topic === 'match.found' || latest.topic === 'user.registered' || latest.topic === 'user.profile_updated') {
      getTrueMatches(30).then((r: any) => setTrueMatches(r.matches || [])).catch(() => {});
    }
  }, [messages.length]);

  // Auto-refresh on live events — FRESH data (bust cache) + sauti + kurudi page 1
  useEffect(() => {
    if (!messages.length) return;
    const latest = messages[messages.length - 1];
    if (latest.topic === 'match.found' || latest.topic === 'user.registered') {
      const key = `${latest.topic}:${latest.payload?.user_id || latest.payload?.candidate?.user_id || latest.at}`;
      if (key !== lastArrivalKey) {
        setLastArrivalKey(key);
        playArrivalSound(); // 📣 mtu mpya amefika — ipige sauti!
      }
      bustGetCache(); // FUSHA cache ya kale — board lazima ionyeshe data mpya SASA
      setPage(1);
      const tId = setTimeout(() => loadBoard(true), 400);
      return () => clearTimeout(tId);
    }
    // Profile ikibadilika (mkoa/masomo/kada ya mtumiaji) → board ijirefresh yenyewe
    // Admin akibadilisha/kusitisha/kufuta mtumiaji → boards zote zijirefresh PAPO
    // HAPO bila refresh ya page (event-driven kama WebSocket).
    if (latest.topic === 'user.match_status_set' || latest.topic === 'user.profile_updated' || latest.topic === 'user.changed' || latest.topic === 'user.removed') {
      bustGetCache();
      setPage(1);
      // Refresh me data (contact_enabled/is_verified) — real-time
      getMe(true).then((meData: any) => useAuth.getState().setUser(meData)).catch(() => {});
      // Debounce: bulk events (watu wengi wakifutwa/suspendwa wakati mmoja)
      // zisipige reload 10x — moja tu ya mwisho inatosha.
      const tId = setTimeout(() => loadBoard(true), 300);
      return () => clearTimeout(tId);
    }
    // Contact toggle: admin amemruhusu/amezuia mtu kupiga — badge ibadilike papo hapo
    if (latest.topic === 'contact.toggled') {
      getMe(true).then((meData: any) => useAuth.getState().setUser(meData)).catch(() => {});
      bustGetCache();
      const tId = setTimeout(() => loadBoard(true), 200);
      return () => clearTimeout(tId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, loadBoard]);

  const clearFilters = () => {
    setRegionSel('__all__');
    setDistrictId(undefined);
    setFacilityId(undefined);
    setSubjectFilter('off');
    setSubjectQ('');
    setCadreCode('');
    setHasMatchFilter('all');
  };

  const currentRegionName = useMemo(() => {
    if (singleRegion !== undefined) {
      const r = regions.find((x) => x.id === singleRegion);
      if (r) return r.name;
    }
    return null;
  }, [singleRegion, regions]);

  // Jina la mkoa uliochaguliwa (chanzo) — kwa maelezo ya header kisomi.
  // '__all__' = Mikoa Yote (hakuna filter); mkoa mmoja = jina lake.
  const activeSourceRegionName = useMemo(() => {
    if (regionSel === '__all__') return 'Mikoa Yote';
    if (singleRegion !== undefined) {
      const r = regions.find((x) => x.id === singleRegion);
      if (r) return r.name;
    }
    return 'Mikoa Yote';
  }, [regionSel, singleRegion, regions]);

  // Stats chips: facility → district → region (kiwango cha sasa)
  const chips = useMemo(() => {
    if (!board) return { list: [] as any[], color: 'blue' };
    if (facilityId) return { list: board.by_facility || [], color: 'red' };
    if (districtId) return { list: board.by_district || [], color: 'orange' };
    return { list: board.by_region || [], color: 'blue' };
  }, [board, facilityId, districtId]);

  const activeFilterLabel = facilityId
    ? chips.list.find((c: any) => c.facility_id === facilityId)?.facility_name
    : districtId
      ? chips.list.find((c: any) => c.district_id === districtId)?.district_name
      : currentRegionName
        ? currentRegionName
        : regionSel === '__all__' && watchedNames.length
          ? watchedNames.join(', ')
          : null;

  const hasFilter = regionSel !== '__all__' || districtId !== undefined || facilityId !== undefined;

  // Masomo yangu (kwa highlight ya masomo yanayolingana kwenye cards)
  const mySubjects = useMemo(() => (user?.subjects || []) as string[], [user?.subjects]);

  // Candidates: WAPYA (ndani ya dakika 30) juu kabisa, kisha wengine chini —
  // ndani ya kila kundi sorted newest first. Mtu akipita dakika 30 (au baada ya
  // kuonekana mara ya kwanza) anashuka chini — wapya wasiojulikana wabaki juu.
  // `online` ina-overriden na presence LIVE (WS) — siyo `c.online` stale ya fetch.
  const candidates = useMemo(() => {
    let list = [...((board?.candidates as any[]) || [])];
    list.forEach((c) => { c.online = liveOnline.has(c.user_id) || !!c.online; });
    if (hasMatchFilter !== 'all') list = list.filter((c) => c.has_match === hasMatchFilter);
    list.sort((a, b) => {
      const ta = a.created_at ? (parseServerDate(a.created_at)?.getTime() ?? 0) : 0;
      const tb = b.created_at ? (parseServerDate(b.created_at)?.getTime() ?? 0) : 0;
      const aFresh = ta && now - ta < FRESH_MS;
      const bFresh = tb && now - tb < FRESH_MS;
      if (aFresh !== bFresh) return aFresh ? -1 : 1; // wapya juu, wengine chini
      return tb - ta;
    });
    return list;
  }, [board, now, liveOnline]);

  // Pagination: data 10 za mwanzo (wageni) — zilizobaki kupitia pagination
  const totalPages = Math.max(1, Math.ceil(candidates.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => candidates.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [candidates, safePage]
  );

  // Walio online kwenye grid yako — wana rangi ya kijani (tofauti na notification)
  const onlineCount = candidates.filter((c) => c.online).length;

  // Hesabu ya WAPYA (ndani ya nusu saa) — inaoneshwa juu kwenye LIVE panel
  const freshCount = useMemo(() => {
    return candidates.filter((c) => {
      const ts = c.created_at ? (parseServerDate(c.created_at)?.getTime() ?? 0) : 0;
      return ts && now - ts < FRESH_MS;
    }).length;
  }, [candidates, now]);


  return (
    <div className="space-y-4">
      {/* ═══ LIVE — Wazi: Watu Wanakotoka [X] Wanaokuja [Y] ═══ */}
      <div className="rounded-xl bg-white dark:bg-brand-grey-900 border border-brand-grey-200 dark:border-brand-grey-600 px-3 py-2.5">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-brand-grey-300'} inline-block animate-pulse flex-shrink-0`} />
            <span className="font-bold text-[13px] text-brand-grey-900 dark:text-white">
              <span className="text-brand-blue">Wanaohamia</span>{' '}
              <span className="font-extrabold text-brand-grey-900 dark:text-white">{myStation.region_name || 'Mkoa Wako'}</span>{' '}
              <span className="text-brand-blue mx-1">—</span>{' '}
              <span className="text-brand-blue">wakitokea</span>{' '}
              <span className="font-extrabold text-brand-grey-900 dark:text-white">{activeSourceRegionName || 'Mikoa Yote'}</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 pl-3.5">
            <span className="inline-flex items-center gap-1 text-[12px] font-extrabold text-brand-blue bg-brand-blue-50 dark:bg-brand-blue-950 px-2.5 py-0.5 rounded-full">
              <Users size={12} /> {board?.total ?? 0}
            </span>
            {onlineCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> {onlineCount}
              </span>
            )}
            {freshCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue bg-brand-blue-50 dark:bg-brand-blue-950 px-2 py-0.5 rounded-full animate-[newPulse_1s_ease-in-out_infinite]">
                +{freshCount}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ═══ FILTER CASCADING: Chanzo Mkoa → Wilaya/Halmashauri → Kituo ═══ */}

      <div className="bg-white dark:bg-brand-grey-900 rounded-lg border border-brand-grey-200 dark:border-brand-grey-600 px-3 pt-2.5 pb-3 overflow-hidden">
          <label className="text-[11px] font-bold text-brand-grey-700 dark:text-brand-grey-300">{t('board.filter_source')}</label>
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-1.5 mt-1">
            <select className="input text-xs py-1.5 w-full sm:flex-1 sm:min-w-[140px]" value={regionSel}
              onChange={(e) => { setRegionSel(e.target.value); setDistrictId(undefined); setFacilityId(undefined); setPage(1); }}>
              {/* Mikoa Yote — default: ONYESHA WATU WOTE wanaokuja mkoa wako kutoka MIKOA YOTE */}
              <option value="__all__">{t('board.all_regions')}</option>
              {regions.map((r) => (
                <option key={r.id} value={String(r.id)}>{r.name}</option>
              ))}
            </select>

            <select className="input text-xs py-1.5 w-full sm:flex-1 sm:min-w-[140px]" value={districtId ?? ''}
              onChange={(e) => { setDistrictId(e.target.value ? Number(e.target.value) : undefined); setPage(1); }}
              disabled={singleRegion === undefined}
              title={t('board.filter_district_select')}>
              <option value="">{singleRegion !== undefined ? t('board.any_district') : t('board.choose_district')}</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            <select className="input text-xs py-1.5 w-full sm:flex-1 sm:min-w-[140px]" value={facilityId ?? ''}
              onChange={(e) => { setFacilityId(e.target.value || undefined); setPage(1); }}
              disabled={districtId === undefined}
              title={t('board.filter_facility_select')}>
              <option value="">{districtId !== undefined ? t('board.any_facility') : t('board.choose_facility')}</option>
              {facilities.map((f: any) => (
                <option key={f.id || f.code} value={String(f.id || f.code)}>
                  {f.name}{f.type ? ` (${f.type})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between mt-1.5 flex-wrap gap-1.5">
            <span className="text-[11px] font-medium text-brand-grey-600 dark:text-brand-grey-300">
              <span className="text-brand-grey-600 dark:text-brand-grey-300 font-medium">
                <MapPin size={12} className="inline" /> {activeFilterLabel || t('board.all_regions')}
              </span>
            </span>
            {hasFilter && (
              <button type="button" onClick={clearFilters} className="text-[11px] text-brand-red hover:underline">
                {t('board.clear_filter')}
              </button>
            )}
          </div>

          {/* Kichujio cha masomo — onyeshwa kwa walimu (elimu) */}
          {isEdu && (
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[11px] font-semibold text-brand-grey-600 dark:text-brand-grey-300 mr-1">{t('board.subjects')}:</span>
                {([['off', t('board.subj_off')], ['all', t('board.subj_all')], ['any', t('board.subj_any')], ['none', t('board.subj_none')]] as const).map(([val, label]) => (
                  <button
                    key={val} type="button"
                    onClick={() => { setSubjectFilter(val); setPage(1); }}
                    aria-pressed={subjectFilter === val}
                    className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold transition ${
                      subjectFilter === val
                        ? 'border-brand-blue bg-brand-blue text-white'
                        : 'border-brand-grey-300 text-brand-grey-600 hover:border-brand-blue dark:border-brand-grey-600 dark:text-brand-grey-300'
                    }`}
                  >{label}</button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 w-full">
                <span className="text-brand-grey-400 text-xs"><Search size={12} /></span>
                <input
                  className="input text-xs py-1"
                  placeholder={t('board.subj_search_ph')}
                  value={subjectQ}
                  onChange={(e) => { setSubjectQ(e.target.value); setPage(1); }}
                />
              </div>
            </div>
          )}
          {/* Kichujio cha kada — onyeshwa kwa wote (afya/elimu/.admin) — dynamic kutoka DB */}
          {(!isEdu || isAdmin) && (
            <div className="mt-2">
              <label className="text-[11px] font-semibold text-brand-grey-600 dark:text-brand-grey-300 mr-1">{t('board.cadre')}:</label>
              <select className="input text-xs py-1.5 mt-1 w-full sm:w-auto sm:min-w-[180px]" value={cadreCode}
                onChange={(e) => { setCadreCode(e.target.value); setPage(1); }}>
                <option value="">{t('board.cadre_all')}</option>
                {cadres.filter((c) => !isAdmin || c.category === 'health').map((c) => (
                  <option key={c.code} value={c.code}>{c.display_name}</option>
                ))}
              </select>
            </div>
          )}
          {/* Kichujio cha hali ya kupata mwenzi */}
          <div className="mt-2 flex items-center gap-1 flex-wrap">
            <span className="text-[11px] font-semibold text-brand-grey-600 dark:text-brand-grey-300 mr-1">Hali:</span>
            {([['all', 'Wote'], ['hajapata', '✗ Hawajapata'], ['amepata', '✓ Wamepata']] as const).map(([val, label]) => (
              <button key={val} type="button"
                onClick={() => { setHasMatchFilter(val); setPage(1); }}
                className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold transition ${
                  hasMatchFilter === val
                    ? 'border-brand-blue bg-brand-blue text-white'
                    : 'border-brand-grey-300 text-brand-grey-600 hover:border-brand-blue dark:border-brand-grey-600 dark:text-brand-grey-300'
                }`}>{label}</button>
            ))}
          </div>
      </div>



      {/* ═══ MATCH ZA KWELI — reciprocal matches tu ═══ */}
      {trueMatches.length > 0 && (
        <div className="rounded-xl border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 p-3">
          <button type="button" onClick={() => setShowTrueMatches(!showTrueMatches)}
            className="flex items-center gap-2 w-full text-left">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
            <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300 flex-1">
              Match za Kweli ({trueMatches.length})
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              {showTrueMatches ? 'Ficha' : 'Onyesha'}
            </span>
          </button>
          {showTrueMatches && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
              {trueMatches.map((m: any) => (
                <TrueMatchCard key={m.user_id} m={m} now={now} lang={lang} mySubjects={mySubjects} me={user as any} myRegionName={myStation.region_name || ''} isVerified={!!(user as any)?.is_verified} showCardToast={showCardToast} myToast={cardToast?.uid === m.user_id ? cardToast : null} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ GRID YA WANAOKUJA MKOA WAKO — 10 kwa ukurasa + pagination ═══ */}
      {loading && candidates.length === 0 ? (
        <div className="py-8"><Spinner label={t('action.loading')} /></div>
      ) : pageItems.length === 0 ? (
        <div className="card text-center py-10">
          <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-brand-grey-100 dark:bg-brand-grey-800 border border-brand-grey-200 dark:border-brand-grey-600 flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-6 h-6 text-brand-grey-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <p className="font-semibold text-brand-grey-700 dark:text-brand-grey-300">{boardEmptyMessage(myStation.region_name, lang).title}</p>
          <p className="text-xs text-brand-grey-400 mt-1">{boardEmptyMessage(myStation.region_name, lang).hint}</p>
        </div>
      ) : (
        <>
          {/* Grid ELASTIC: inajiweka yenyewe kwa kila kifaa — simu ndogo sana = 1-2 col,
              simu ya kawaida = 2 col, desktop = 3 col. Hakuna kujibana tena! */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
            {pageItems.map((c: any) => (
              <BoardCard key={c.user_id} c={c} now={now} lang={lang} mySubjects={mySubjects} me={user as any} myRegionName={myStation.region_name || ''} isVerified={!!(user as any)?.is_verified} showCardToast={showCardToast} myToast={cardToast?.uid === c.user_id ? cardToast : null} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-1">
              <button type="button" disabled={safePage <= 1}
                onClick={() => setPage(safePage - 1)}
                className="min-w-[44px] min-h-[44px] px-3 rounded-xl border border-brand-grey-200 text-sm font-semibold text-brand-grey-700 disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition active:scale-95">
                ← {t('board.prev')}
              </button>
              <span className="text-sm font-bold text-brand-grey-500 px-2">
                {safePage} / {totalPages}
              </span>
              <button type="button" disabled={safePage >= totalPages}
                onClick={() => setPage(safePage + 1)}
                className="min-w-[44px] min-h-[44px] px-3 rounded-xl border border-brand-grey-200 text-sm font-semibold text-brand-grey-700 disabled:opacity-40 hover:border-brand-blue hover:text-brand-blue transition active:scale-95">
                {t('board.next')} →
              </button>
            </div>
          )}
        </>
      )}

    </div>
  );
}

function BoardCard({ c, now, lang, mySubjects, me, myRegionName, isVerified, showCardToast, myToast }: { c: any; now: number; lang: 'sw' | 'en'; mySubjects: string[]; me?: any; myRegionName?: string; isVerified?: boolean; showCardToast: (msg: string, uid: string) => void; myToast: { msg: string } | null }) {
  const t = useT();
  const isMe = c.user_id === (me as any)?.user_id;
  const initial = getInitial(c.full_name);
  const from = c.current_station;
  // Onyesha destination inayokuja kwako — backend inatoa matching_destination
  const to = c.matching_destination || c.desired_destinations?.[0];
  const createdTs = c.created_at ? (parseServerDate(c.created_at)?.getTime() ?? now) : now;
  const ago = timeAgo(createdTs, lang);
  const fresh = now - createdTs < FRESH_MS;
  const isEdu = c.category !== 'health';
  const anySubjectMatch = (c.subjects || []).some((s: string) => mySubjects.includes(s));

  // CONTACT PERMISSION: canContact = True pale ambapo:
  //   - require_payment_for_contact = False (admin amezima kwa wote), AU
  //   - mimi (viewer) amelipa, AU
  //   - admin amemruhusu (contact_enabled)
  const requirePayment = !!(me as any)?.require_payment_for_contact;
  const contactEnabled = !!(me as any)?.contact_enabled;
  const canContact = !requirePayment || !!isVerified || contactEnabled;
  // Badge: onyesha kama mtu anaweza kupigwa — default name = PAID, admin aliye-permit = PAID
  const targetPaid = !!(c as any).is_verified || isDefaultName(c.full_name || '') || contactEnabled;

  const contactPrice = (me as any)?.contact_price || 2500;
  const fmtPrice = contactPrice.toLocaleString('sw-TZ');

  async function onCall() {
    if (!c.phone_primary) return;
    if (!canContact) {
      showCardToast(`Changia TZS ${fmtPrice} upate namba`, c.user_id);
      return;
    }
    showCardToast(`Piga ${c.full_name}`, c.user_id);
    try { await logContact(c.user_id, 'call', 'initiated'); } catch {}
    window.location.href = `tel:${c.phone_primary}`;
  }

  async function onSMS() {
    if (!c.phone_primary) return;
    if (!canContact) {
      showCardToast(`Changia TZS ${fmtPrice} upate namba`, c.user_id);
      return;
    }
    showCardToast(`SMS kwa ${c.full_name}`, c.user_id);
    try { await logContact(c.user_id, 'sms', 'initiated'); } catch {}
    window.location.href = `sms:${c.phone_primary}?body=${encodeURIComponent(introMsg)}`;
  }

  async function onWhatsApp() {
    if (!c.phone_alt) return;
    if (!canContact) {
      showCardToast(`Changia TZS ${fmtPrice} upate namba`, c.user_id);
      return;
    }
    showCardToast(`WhatsApp kwa ${c.full_name}`, c.user_id);
    try { await logContact(c.user_id, 'whatsapp', 'initiated'); } catch {}
    const digits = c.phone_alt.replace(/\D/g, '').replace(/^0/, '255');
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(introMsg)}`, '_blank');
  }

  // Ujumbe wa SMS/WhatsApp ulioandaliwa — taarifa za kutambulishana.
  const introMsg = useMemo(() => {
    const myName = me?.full_name || '';
    const myCadre = me?.cadre_display || me?.cadre_code || '';
    const myRegion = me?.current_station?.region_name || '';
    const theirSubjects = (c.subjects || []).join(', ');
    const role = c.category === 'education' ? t('label.category_education') : t('label.category_health');
    return `Habari ${c.full_name}, wewe ni ${role}${theirSubjects ? ` wa masomo ${theirSubjects}` : ''}. Mimi ni ${myName}${myCadre ? `, ${myCadre}` : ''}${myRegion ? `, niko ${myRegion}` : ''}. Naomba kujadili kubadilishana vituo.`;
  }, [c, me, t]);

  return (
    <div className={`rounded-2xl bg-white dark:bg-brand-grey-900 border border-brand-grey-200 dark:border-brand-grey-600 p-3.5 md:p-4 flex flex-col gap-2.5 hover:border-brand-blue dark:hover:border-brand-grey-500 transition group shadow-sm hover:shadow-lg ${
      fresh ? 'border-brand-blue ring-2 ring-brand-blue/20'
      : c.online ? 'border-green-300 dark:border-green-700/50'
      : ''}`}>
      <div className="flex items-center gap-2.5">
        <div className="relative flex-shrink-0">
          <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-brand-blue-50 dark:bg-brand-blue-900/40 border border-brand-blue-200 dark:border-brand-blue-800 flex items-center justify-center text-sm md:text-base font-bold text-brand-blue-700 dark:text-brand-blue-300">
            {initial}
          </div>
          {c.online && (
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border border-white dark:border-brand-grey-900" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-brand-grey-900 dark:text-white break-words min-w-0 leading-snug text-[13px]">{c.full_name}</span>
            {fresh && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-white bg-brand-blue px-2 py-0.5 rounded-full shadow-sm animate-[newPulse_1s_ease-in-out_infinite] ring-1 ring-brand-blue/30">
                 {t('board.new_badge')}
              </span>
            )}
            {c.online && <span className="text-[10px] font-bold text-green-600">● {t('board.live')}</span>}
            {/* Payment status — muhusika tu aone, wengine waone bila badge */}
            {isMe && (
              targetPaid ? (
                <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-white bg-emerald-500 dark:bg-emerald-600 px-1.5 py-0.5 rounded-full">
                  ✓ PAID
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-white bg-red-400 dark:bg-red-500 px-1.5 py-0.5 rounded-full">
                  ✗ HAJALIPIA
                </span>
              )
            )}
          </div>
          {/* NI NANI: idara + kada/cheo/ngazi */}
          <div className="flex items-center gap-1 flex-wrap mt-0.5">
            {['tcu','nactvet','veta'].includes(c.category || '') ? (
              <span className="text-[10px] font-semibold text-brand-blue-600 dark:text-brand-blue-400">
                Elimu · Elimu ya Juu · {c.category?.toUpperCase()}
              </span>
            ) : (
              <>
                <span className="text-[10px] font-semibold text-brand-blue-600 dark:text-brand-blue-400">
                  {deptName(c.category)}
                </span>
                <span className="text-[11px] font-medium text-brand-grey-600 dark:text-brand-grey-300 break-words min-w-0 leading-snug">
                  {c.cadre_display || c.cadre_code || c.cheo || c.salary_grade}
                </span>
                {!isEdu && c.cadre_code && (
                  <span className="text-[9px] font-bold text-white bg-emerald-500 dark:bg-emerald-600 px-1.5 py-0.5 rounded-full">
                    {c.cadre_code}
                  </span>
                )}
              </>
            )}
          </div>
          {/* Taasisi (chuo, hospitali ya elimu ya juu) */}
          {c.institution_name && (
            <div className="text-[11px] text-brand-grey-500 font-medium mt-0.5 truncate">
              🏛 {c.institution_name}
            </div>
          )}
          {/* Fani / Utaalamu */}
          {c.fani && (
            <div className="text-[10px] text-brand-grey-400 italic mt-0.5 truncate">
              {c.fani}
            </div>
          )}
        </div>
      </div>

      {/* ── Meta row: Ngazi · Elimu · Miaka · Hali · Idara/Cheo ── */}
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-brand-grey-500 dark:text-brand-grey-400 leading-snug">
        <span>Ngazi: <span className={c.salary_grade ? 'font-semibold text-brand-grey-800 dark:text-brand-grey-200' : 'text-brand-grey-400 dark:text-brand-grey-600'}>{c.salary_grade || '—'}</span></span>
        <span>Elimu: <span className={c.education_level ? 'font-semibold text-brand-grey-800 dark:text-brand-grey-200' : 'text-brand-grey-400 dark:text-brand-grey-600'}>{c.education_level ? (ELIMU_LABELS[c.education_level] ?? c.education_level) : '—'}</span></span>
        <span>Miaka: <span className={c.years_of_service ? 'font-semibold text-brand-grey-800 dark:text-brand-grey-200' : 'text-brand-grey-400 dark:text-brand-grey-600'}>{c.years_of_service ? (c.years_of_service >= 3 ? '3+' : String(c.years_of_service)) : '—'}</span></span>
        <span>Hali: {(c as any).has_match === 'amepata' ? (
          <span className="font-bold text-emerald-600 dark:text-emerald-400">✓ Amepata</span>
        ) : (
          <span className="font-bold text-amber-500 dark:text-amber-400">✗ Hajapata</span>
        )}</span>
        {c.category === 'health' && (
          <span>Idara: <span className={c.employment_sector ? 'font-semibold text-brand-grey-800 dark:text-brand-grey-200' : 'text-brand-grey-400 dark:text-brand-grey-600'}>{c.employment_sector === 'wizara_afya' ? 'Wizara' : c.employment_sector === 'tamisemi' ? 'TAMISEMI' : '—'}</span></span>
        )}
        {['tcu', 'nactvet', 'veta'].includes(c.category || '') && (
          <span>Cheo: <span className={c.cheo ? 'font-semibold text-brand-grey-800 dark:text-brand-grey-200' : 'text-brand-grey-400 dark:text-brand-grey-600'}>{c.cheo || '—'}</span></span>
        )}
      </div>

      {from && (() => {
        const isWizara = c.employment_sector === 'wizara_afya';
        const isTamisemi = c.employment_sector === 'tamisemi';
        const isElimuJuu = ['tcu', 'nactvet', 'veta'].includes(c.category || '');
        const facilityIcon = isEdu ? '🏫' : (isWizara || isTamisemi) ? '🏥' : '🏢';
        const fromChuo = from.facility_name || (isElimuJuu ? c.institution_name : null);
        const toChuo = to?.facility_name;
        return (
          <div className="text-[11px] bg-brand-blue-50 dark:bg-brand-grey-800 rounded-xl px-2.5 py-2 space-y-1.5 border border-brand-blue-100 dark:border-brand-grey-700">
            <div className="flex items-start gap-1 text-brand-grey-600 dark:text-brand-grey-300 font-medium">
              <MapPin size={11} className="mt-0.5 flex-shrink-0 text-brand-grey-400" />
              <span>{t('board.from')}: {(isWizara || isElimuJuu) && fromChuo
                ? <><b className="text-brand-grey-900 dark:text-white">{fromChuo}</b><span className="text-brand-grey-500">, {from.region_name}</span></>
                : <><b className="text-brand-grey-900 dark:text-white">{from.region_name}</b>{from.district_name && <span className="text-brand-grey-500">, {from.district_name}</span>}</>
              }</span>
            </div>
            {!isWizara && !isElimuJuu && from.facility_name && (
              <div className="flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                {facilityIcon} {from.facility_name}
              </div>
            )}
            {to && (
              <div className="flex items-start gap-1 font-semibold">
                <Target size={11} className="mt-0.5 flex-shrink-0 text-brand-blue" />
                <span className="text-brand-blue-700 dark:text-brand-blue-300">{t('board.wants_go')}: {(isWizara || isElimuJuu) && toChuo
                  ? <><b className="text-brand-grey-900 dark:text-white">{toChuo}</b><span className="text-brand-grey-500">, {to.region_name}</span></>
                  : <><b className="text-brand-grey-900 dark:text-white">{to.region_name}</b>{to.district_name && <span className="text-brand-grey-500">, {to.district_name}</span>}{(isEdu || isTamisemi) && toChuo && <span className="text-brand-grey-500 font-semibold"> — {toChuo}</span>}</>
                }</span>
              </div>
            )}
            {myRegionName && (
              <div className="flex items-center gap-1 pt-0.5 border-t border-brand-blue-100 dark:border-brand-grey-700 text-brand-blue font-bold">
                <span className="text-brand-blue">↓</span> Anakuja: <span className="text-brand-grey-900 dark:text-white">{myRegionName}</span>
              </div>
            )}
          </div>
        );
      })()}

      {/* Masomo — tu kwa wanaohitaji (Sekondari). Msingi/Special/Lab hawana masomo */}
      {c.subjects?.length > 0 && !['TEACHER_PRIMARY', 'TEACHER_SPECIAL', 'LAB_TECH_SCHOOL'].includes(c.cadre_code) && (
        <div className="flex flex-wrap items-center gap-1 text-[11px]">
          <span className="text-brand-grey-500 font-semibold w-full">{t('board.subjects')}:</span>
          {c.subjects.map((s: string) => {
            const matched = mySubjects.includes(s);
            return (
              <span key={s} title={matched ? t('board.subject_match') : undefined}
                className={`px-2 py-0.5 rounded-full font-bold border ${
                  matched
                    ? 'bg-brand-blue text-white border-brand-blue shadow-sm'
                    : 'bg-white text-brand-grey-700 border-brand-grey-300 dark:bg-brand-grey-800 dark:text-brand-grey-300 dark:border-brand-grey-600'
                }`}>
                {s}
              </span>
            );
          })}
          {anySubjectMatch && (
            <span className="px-1.5 py-0.5 rounded-full bg-brand-blue-50 text-brand-blue-700 border border-brand-blue/20 font-semibold">
              <Target size={10} className="inline mr-0.5" />{t('board.subjects_match')}
            </span>
          )}
        </div>
      )}



      {/* MUDA WA JUU (relative + tarehe kamili): wapya wana " MPYA + muda", wengine muda + tarehe */}
      {(() => {
        const d = new Date(createdTs);
        const fullDate = d.toLocaleDateString('sw-TZ', { day: 'numeric', month: 'long', year: 'numeric' });
        return (
          <div className={`text-[11px] font-medium ${fresh ? 'text-brand-blue font-bold' : 'text-brand-grey-400'}`}>
            {fresh ? (
              <span className="inline-flex items-center gap-1 animate-[newPulse_1s_ease-in-out_infinite]"><Zap size={11} className="text-brand-blue" /> {t('board.new_badge')} · {ago}</span>
            ) : (
              <span className="inline-flex items-center gap-1"><Clock size={11} /> {ago}</span>
            )}
            <span className="block text-[10px] text-brand-grey-400 dark:text-brand-grey-500 font-normal mt-0.5">{fullDate}</span>
          </div>
        );
      })()}

      {/* VIFUNGO VYA KUWASILIANA — buttons zote daima zipo, guide inaonyesha kwa wasio verified */}
      <div className="flex gap-1.5 mt-auto pt-1">
        <button onClick={onCall} disabled={!c.phone_primary} className="inline-flex items-center justify-center rounded-lg bg-white dark:bg-brand-grey-800 border border-brand-grey-300 dark:border-brand-grey-600 text-brand-grey-900 dark:text-white text-[10px] sm:text-xs px-1.5 sm:px-3 py-1.5 flex-1 disabled:opacity-40 min-w-0 font-semibold hover:bg-brand-grey-50 dark:hover:bg-brand-grey-700 transition"
          title={t('dash.call')}>
          <Phone size={12} /> <span className="hidden min-[360px]:inline">{t('dash.call')}</span>
        </button>
        <button onClick={onSMS} disabled={!c.phone_primary} className="inline-flex items-center justify-center rounded-lg bg-white dark:bg-brand-grey-800 border border-brand-grey-300 dark:border-brand-grey-600 text-brand-grey-900 dark:text-white text-[10px] sm:text-xs px-1.5 sm:px-3 py-1.5 flex-1 disabled:opacity-40 min-w-0 font-semibold hover:bg-brand-grey-50 dark:hover:bg-brand-grey-700 transition"
          title={t('board.sms_btn')}>
          <MessageSquare size={12} /> <span className="hidden min-[360px]:inline">{t('board.sms_btn')}</span>
        </button>

        {c.phone_alt && (
          <button onClick={onWhatsApp} className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#25D366] text-white text-[10px] sm:text-xs px-1.5 sm:px-3 py-1.5 flex-1 min-w-0 font-semibold hover:bg-[#1ebe5c] transition"
            title={t('board.wa_btn')}>
            <svg viewBox="0 0 24 24" className="w-3 h-3 flex-shrink-0" fill="white" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.1-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            <span className="hidden min-[360px]:inline">{t('board.wa_btn')}</span>
          </button>
        )}
      </div>

      {/* TOAST — ndani ya card, chini ya buttons — emoji + arrow */}
      {myToast && (
        <a href="/changia" className="flex items-center gap-2 rounded-lg bg-brand-blue-50 dark:bg-brand-blue-950/40 border border-brand-blue/20 px-3 py-2.5 text-[12px] font-semibold text-brand-blue-800 dark:text-brand-blue-200 animate-slide-in hover:bg-brand-blue-100 dark:hover:bg-brand-blue-900/60 transition">
          <span className="flex-1 min-w-0 truncate">{myToast.msg}</span>
          <span className="text-brand-blue font-bold text-sm flex-shrink-0 bg-brand-blue/10 rounded-md px-2 py-0.5">Changia →</span>
        </a>
      )}
    </div>
  );
}

/* ═══ TrueMatchCard — match za KWELI (reciprocal) ═══ */
function TrueMatchCard({ m, now, lang, mySubjects, me, myRegionName, isVerified, showCardToast, myToast }: { m: any; now: number; lang: 'sw' | 'en'; mySubjects: string[]; me?: any; myRegionName?: string; isVerified?: boolean; showCardToast: (msg: string, uid: string) => void; myToast: { msg: string } | null }) {
  const t = useT();
  const initial = getInitial(m.full_name);
  const from = m.current_station;
  const to = m.matching_destination;
  const isEdu = m.category !== 'health';
  const anySubjectMatch = (m.subjects || []).some((s: string) => mySubjects.includes(s));

  const requirePayment = !!(me as any)?.require_payment_for_contact;
  const contactEnabled = !!(me as any)?.contact_enabled;
  const canContact = !requirePayment || !!isVerified || contactEnabled;
  const targetPaid = !!(m as any).is_verified || isDefaultName(m.full_name || '') || contactEnabled;
  const contactPrice = (me as any)?.contact_price || 2500;
  const fmtPrice = contactPrice.toLocaleString('sw-TZ');

  const introMsg = `Habari ${m.full_name?.split(' ')[0] || ''}, nina furaha kukupata hapa. Nina hamu ya kubadilishana nafasi na wewe.`;

  async function onCall() {
    if (!m.phone_primary) return;
    if (!canContact) { showCardToast(`Changia TZS ${fmtPrice} upate namba`, m.user_id); return; }
    showCardToast(`Piga ${m.full_name}`, m.user_id);
    try { await logContact(m.user_id, 'call', 'initiated'); } catch {}
    window.location.href = `tel:${m.phone_primary}`;
  }

  async function onSMS() {
    if (!m.phone_primary) return;
    if (!canContact) { showCardToast(`Changia TZS ${fmtPrice} upate namba`, m.user_id); return; }
    showCardToast(`SMS kwa ${m.full_name}`, m.user_id);
    try { await logContact(m.user_id, 'sms', 'initiated'); } catch {}
    window.location.href = `sms:${m.phone_primary}?body=${encodeURIComponent(introMsg)}`;
  }

  const scorePercent = Math.round((m.score || 0) * 100);

  return (
    <div className="rounded-xl bg-white dark:bg-brand-grey-900 border-2 border-emerald-300 dark:border-emerald-700 p-3 flex flex-col gap-2.5 hover:border-emerald-400 dark:hover:border-emerald-600 transition shadow-sm hover:shadow-md relative overflow-hidden">
      {/* Score badge */}
      <div className="absolute top-2 right-2">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
          m.score >= 1.0 ? 'bg-emerald-500 text-white' :
          m.score >= 0.85 ? 'bg-emerald-400 text-white' :
          'bg-emerald-300 text-emerald-900'
        }`}>🎯 {scorePercent}%</span>
      </div>
      {/* Jina + Avatar */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
            {initial}
          </div>
          {m.online && <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-green-500 border border-white dark:border-brand-grey-900" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="text-sm font-bold text-brand-grey-900 dark:text-white truncate">{m.full_name}</span>
            {targetPaid && <span className="text-[8px] font-bold text-emerald-700 bg-emerald-100 px-1 py-0.5 rounded-full">✓ PAID</span>}
          </div>
          <div className="text-[11px] text-brand-grey-500">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">{deptName(m.category)}</span> · {cadreLabel(m.cadre_code)}
          </div>
        </div>
      </div>
      {/* Kutoka → Kuja */}
      <div className="bg-emerald-50 dark:bg-emerald-950/50 rounded-lg px-2.5 py-1.5 text-[11px] space-y-1">
        <div className="text-brand-grey-600 dark:text-brand-grey-300">
          <MapPin size={10} className="inline" /> Kutoka: <b>{from?.region_name || '—'}{from?.district_name ? `, ${from.district_name}` : ''}{from?.facility_name ? `, ${from.facility_name}` : ''}</b>
        </div>
        {to && (
          <div className="text-emerald-700 dark:text-emerald-400 font-bold">
            <ArrowLeftRight size={10} className="inline" /> Kuja: <b>{to.region_name || myRegionName}{to.district_name ? `, ${to.district_name}` : ''}{to.facility_name ? `, ${to.facility_name}` : ''}</b>
          </div>
        )}
      </div>
      {/* Miaka · Ngazi · Elimu · Hali */}
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-brand-grey-500 dark:text-brand-grey-400">
        {m.years_of_service && (
          <span>Miaka: <b>{m.years_of_service === 3 ? '3+' : String(m.years_of_service)}</b></span>
        )}
        {(m as any).salary_grade && (
          <span>Ngazi: <b>{(m as any).salary_grade}</b></span>
        )}
        {(m as any).education_level && (
          <span>Elimu: <b>{ELIMU_LABELS[(m as any).education_level] ?? (m as any).education_level}</b></span>
        )}
        <span>Hali: {(m as any).has_match === 'amepata' ? (
          <span className="font-bold text-emerald-600 dark:text-emerald-400">✓ Amepata</span>
        ) : (
          <span className="font-bold text-amber-500 dark:text-amber-400">✗ Hajapata</span>
        )}</span>
      </div>
      {/* Masomo */}
      {m.subjects?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {m.subjects.slice(0, 4).map((s: string) => (
            <span key={s} className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${anySubjectMatch && mySubjects.includes(s) ? 'bg-emerald-500 text-white' : 'bg-brand-blue-50 text-brand-blue-700 border border-brand-blue/10'}`}>{s}</span>
          ))}
          {m.subjects.length > 4 && <span className="text-brand-grey-400 text-[10px]">+{m.subjects.length - 4}</span>}
        </div>
      )}
      {/* Actions */}
      <div className="flex items-center gap-1.5 mt-auto pt-1">
        {m.phone_primary && (
          <button type="button" onClick={onCall}
            className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex-1 justify-center min-w-0 transition ${
              canContact ? 'bg-white dark:bg-brand-grey-800 border border-brand-grey-200 dark:border-brand-grey-600 text-brand-grey-900 dark:text-white hover:border-emerald-400' : 'bg-brand-grey-100 dark:bg-brand-grey-800 text-brand-grey-400 border border-brand-grey-200 dark:border-brand-grey-600'
            }`}>
            <Phone size={11} /> Piga
          </button>
        )}
        {m.phone_primary && (
          <button type="button" onClick={onSMS}
            className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex-1 justify-center min-w-0 transition ${
              canContact ? 'bg-white dark:bg-brand-grey-800 border border-brand-grey-200 dark:border-brand-grey-600 text-brand-grey-900 dark:text-white hover:border-emerald-400' : 'bg-brand-grey-100 dark:bg-brand-grey-800 text-brand-grey-400 border border-brand-grey-200 dark:border-brand-grey-600'
            }`}>
            <MessageSquare size={11} /> SMS
          </button>
        )}
        {m.phone_alt && canContact && (
          <a href={`https://wa.me/${(m.phone_alt || '').replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-white dark:bg-brand-grey-800 border border-brand-grey-200 dark:border-brand-grey-600 text-[11px] font-semibold text-brand-grey-900 dark:text-white hover:border-emerald-400 transition flex-1 justify-center min-w-0">
            WhatsApp
          </a>
        )}
      </div>
      {/* Score indicator bar */}
      <div className="w-full h-1 rounded-full bg-brand-grey-100 dark:bg-brand-grey-800 overflow-hidden">
        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${scorePercent}%` }} />
      </div>
    </div>
  );
}
