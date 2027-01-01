"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import {
  getBoard, getRegions, getFacilities, getMe, getCadres, logContact, bustGetCache,
  isDefaultName, type Region, type District, type Facility, type Cadre,
} from "@/lib/api";
import { getWizaraHospitalsByRegion } from "@/lib/wizara-hospitals";
import { useLiveEvents } from "@/lib/useLiveEvents";
import { useLive } from "@/lib/liveSocket";
import { useDataVersion } from "@/lib/useDataVersion";
import { useI18n, useT } from "@/lib/i18n";
import { mechi, mechiAfya, mechiElimuJuu, mechiKilimo, mechiUmma, ngaziYa, type Mimi } from "@/lib/match";
import { deptFacilityIcon, deptFull, deptHasFacility, deptShort } from "@/lib/depts";
import { timeAgo } from "@/lib/timeAgo";
import { parseServerDate } from "@/lib/dates";
import AppIcon from "@/components/app/AppIcon";
import {
  InlineDropdown, Pager, SummaryCard, TeacherCard, TeacherRow, WelcomeCard, cx, type Opt,
} from "@/components/app/dashboard";
import s from "@/components/app/app.module.css";
import { EmptyMatch } from "@/components/app/EmptyMatch";
import { getDistrictsByRegion } from "@/lib/tzDistricts";
import { TCU as TCU_DATA, NACTVET as NACTVET_DATA, VETA as VETA_DATA } from "@/data/institutions";

const PAGE_SIZE = 5;

const CADRE_CODE_DISPLAY: Record<string, string> = {
  TEACHER_PRIMARY: 'Mwalimu wa Elimu ya Msingi',
  TEACHER_SECONDARY: 'Mwalimu wa Elimu ya Sekondari',
  LAB_TECH_SCHOOL: 'Lab Technician wa Shule',
};
const PAY_NUMBER = "0763 795 801";

const SUBJECT_FILTERS = [
  { value: "off", label: "Wote" },
  { value: "all", label: "Yote mawili" },
  { value: "any", label: "Somo moja" },
  { value: "none", label: "Wasio match" },
] as const;

const TCU_CHEO_OPTS: Opt[] = ['Tutorial Assistant','Assistant Lecturer','Lecturer','Senior Lecturer','Associate Professor','Professor'].map(v=>({value:v,label:v}));
const NACTVET_CHEO_OPTS: Opt[] = ['Instructor','Senior Instructor','Principal Instructor','Lecturer','Senior Lecturer'].map(v=>({value:v,label:v}));
const VETA_CHEO_OPTS: Opt[] = ['Instructor Grade II','Instructor Grade I','Senior Instructor','Principal Instructor'].map(v=>({value:v,label:v}));

function getCheoOpts(category: string): Opt[] {
  if (category === 'tcu') return TCU_CHEO_OPTS;
  if (category === 'nactvet') return NACTVET_CHEO_OPTS;
  if (category === 'veta') return VETA_CHEO_OPTS;
  return [];
}

export default function TeacherDashboard() {
  const t = useT();
  const lang = useI18n((st) => st.lang);
  const { user } = useAuth();
  const myStation = (user?.current_station || {}) as any;
  const dests = (user?.desired_destinations || []) as any[];
  const isAdmin = !!(user as any)?.is_admin;
  const isEdu = isAdmin ? true : user?.category === "education";
  const isElimuJuu = ['tcu', 'nactvet', 'veta'].includes(user?.category || '');
  const isLabTech = user?.cadre_code === 'LAB_TECH_SCHOOL';
  const isWizara = !isAdmin && user?.category === 'health' && (user as any)?.employment_sector === 'wizara_afya';

  const [regions, setRegions] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [regionSel, setRegionSel] = useState<string | null>(null);
  const [districtId, setDistrictId] = useState<string | null>(null);
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [subjectFilter, setSubjectFilter] = useState<"off" | "any" | "all" | "none">("off");
  const [cadreCode, setCadreCode] = useState<string | null>(null);
  const [cheoFilter, setCheoFilter] = useState<string | null>(null);
  const [institutionFilter, setInstitutionFilter] = useState<string | null>(null);
  const [cadres, setCadres] = useState<Cadre[]>([]);
  const [board, setBoard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [now, setNow] = useState(Date.now());

  const { messages, connected } = useLiveEvents([
    "match.found", "user.registered", "user.profile_updated", "user.changed", "user.removed", "contact.toggled",
  ]);
  const liveOnline = useLive((st) => st.onlineUserIds);
  const dv = useDataVersion();

  // Toast ya kadi (moja kwa wakati)
  const [cardToast, setCardToast] = useState<{ msg: string | null; uid: string; tick: number } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function showCardToast(msg: string, uid: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setCardToast(null);
    setTimeout(() => {
      setCardToast({ msg, uid, tick: 0 });
      toastTimer.current = setTimeout(() => setCardToast(null), 3500);
    }, 40);
  }
  // Notisi ya "Changia ... upate namba" — inabaki hadi mtumiaji aendelee
  function showPayNote(uid: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setCardToast((prev) => ({
      msg: null,
      uid,
      tick: (prev && prev.uid === uid ? prev.tick : 0) + 1,
    }));
  }

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // Mikoa (dropdown) — inajirefresh pale admin anabadilisha data
  useEffect(() => {
    getRegions(true).then(setRegions).catch(() => {});
  }, [dv]);

  // Kada (kwa Afya na idara zisizo na masomo) — kutoka DB
  useEffect(() => {
    getCadres(isAdmin ? undefined : (user?.category as any)).then(setCadres).catch(() => {});
  }, [isAdmin, user?.category]);

  // Wilaya za mkoa uliochaguliwa (TAMISEMI/Elimu)
  useEffect(() => {
    const rid = regionSel ? Number(regionSel) : NaN;
    if (!isWizara && !Number.isNaN(rid)) setDistricts(getDistrictsByRegion(rid) as any[]);
    else setDistricts([]);
  }, [regionSel, isWizara]);

  // Wizara ya Afya: hospitali zinatoka hard-coded

  // Vituo vya wilaya iliyochaguliwa
  useEffect(() => {
    const did = districtId ? Number(districtId) : NaN;
    if (!Number.isNaN(did)) {
      if (isAdmin) {
        Promise.all([
          getFacilities(did, "health").catch(() => [] as Facility[]),
          getFacilities(did, "education").catch(() => [] as Facility[]),
        ]).then(([h, e]) => setFacilities([...h, ...e])).catch(() => setFacilities([]));
      } else {
        getFacilities(did, (user?.category as any) || "health").then(setFacilities).catch(() => setFacilities([]));
      }
    } else {
      setFacilities([]);
    }
  }, [districtId, user?.category, isAdmin]);

  const loadBoard = useCallback(
    async (forceFresh = false) => {
      setLoading(true);
      try {
        const params: any = { scope: "incoming" };
        if (regionSel) params.region_ids = regionSel;
        if (districtId) params.district_id = Number(districtId);
        if (facilityId) params.facility_id = facilityId;
        if (subjectFilter !== "off") params.subject_filter = subjectFilter;
        // Lab aone Lab tu — tuma cadre_code yake mwenyewe kama kichujio cha msingi
        if (isLabTech && !cadreCode) params.cadre_code = 'LAB_TECH_SCHOOL';
        if (cadreCode) params.cadre_code = cadreCode;
        // Elimu ya Juu filters — TODO: backend support needed for cheo_filter and institution_filter
        if (isElimuJuu && cheoFilter) params.cheo_filter = cheoFilter;
        if (isElimuJuu && institutionFilter) params.institution_filter = institutionFilter;
        bustGetCache();
        const b = await getBoard(params, forceFresh);
        setBoard(b);
      } finally {
        setLoading(false);
      }
    },
    [regionSel, districtId, facilityId, subjectFilter, cadreCode, isElimuJuu, isLabTech, cheoFilter, institutionFilter]
  );

  useEffect(() => {
    loadBoard(true);
  }, [loadBoard]);

  // REFRESH user (malipo/mawasiliano) kila mtu anapoingia
  useEffect(() => {
    getMe(true).then((me: any) => useAuth.getState().setUser(me)).catch(() => {});
  }, []);

  // Live: mtu mpya/profile/contact → board ijirefresh yenyewe
  useEffect(() => {
    if (!messages.length) return;
    const latest = messages[messages.length - 1];
    if (
      latest.topic === "match.found" || latest.topic === "user.registered" ||
      latest.topic === "user.profile_updated" || latest.topic === "user.changed" ||
      latest.topic === "user.removed" || latest.topic === "contact.toggled"
    ) {
      bustGetCache();
      const id = setTimeout(() => loadBoard(true), 300);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, loadBoard]);

  // Kwa elimu juu: mikoa inayotoka kwa institution lists — si lazima iwe 26
  const instMikoaSet = useMemo<Set<string>>(() => {
    if (!isElimuJuu) return new Set();
    const list = user?.category === 'tcu' ? TCU_DATA : user?.category === 'nactvet' ? NACTVET_DATA : VETA_DATA;
    return new Set(list.map(i => i.mkoa.toLowerCase()));
  }, [isElimuJuu, user?.category]);

  const regionOpts: Opt[] = useMemo(() => {
    const all = regions.map((r) => ({ value: String(r.id), label: r.name }));
    if (!isElimuJuu) return all;
    return all.filter(r => instMikoaSet.has(r.label.toLowerCase()));
  }, [regions, isElimuJuu, instMikoaSet]);
  const districtOpts: Opt[] = useMemo(
    () => districts.map((d) => ({ value: String(d.id), label: d.name })),
    [districts]
  );
  const facilityOpts: Opt[] = useMemo(
    () => facilities.map((f: any) => ({ value: String(f.id ?? f.code), label: f.name })),
    [facilities]
  );
  const cadreOpts: Opt[] = useMemo(
    () => cadres.map((c) => ({ value: c.code, label: c.display_name, code: c.code })),
    [cadres]
  );

  const instOpts: Opt[] = useMemo(() => {
    if (!isElimuJuu || !regionSel) return [];
    const regionName = regions.find(r => String(r.id) === regionSel)?.name || '';
    const list = user?.category === 'tcu' ? TCU_DATA : user?.category === 'nactvet' ? NACTVET_DATA : VETA_DATA;
    return list
      .filter(i => i.mkoa.toLowerCase() === regionName.toLowerCase())
      .map(i => ({ value: i.code, label: i.name }));
  }, [isElimuJuu, regionSel, regions, user?.category]);

  const regionName = useMemo(() => {
    if (!regionSel) return "Mikoa yote";
    return regions.find((r) => String(r.id) === regionSel)?.name || "Mikoa yote";
  }, [regionSel, regions]);

  const mySubjects = useMemo(() => (user?.subjects || []) as string[], [user?.subjects]);
  const myRegionName = myStation.region_name || "";

  // Kadi: wanaolingana nawe wanakaa JUU (asilimia kubwa kwanza), wengine chini
  const rows = useMemo(() => {
    const list = [...((board?.candidates as any[]) || [])];
    list.forEach((c) => { c.online = liveOnline.has(c.user_id) || !!c.online; });

    const mimi: Mimi = {
      ngazi: ngaziYa(user?.cadre_display || user?.cadre_code, mySubjects),
      mkoa: myRegionName,
      wilaya: myStation.district_name || "",
      malengo: ((user?.desired_destinations || []) as any[]).map((d) => ({
        region_name: d?.region_name, district_name: d?.district_name,
      })),
      masomo: mySubjects,
      education_level: (user as any)?.education_level || undefined,
      years_of_service: (user as any)?.years_of_service ?? undefined,
    };

    const niAfya = user?.category === "health";
    const niUmma = user?.category === "watumishi_wa_umma" || user?.category === "utawala";
    const niKilimo = ["kilimo", "agriculture", "ufugaji", "uvuvi"].includes(user?.category || "");
    const niElimuJuu = ["tcu", "nactvet", "veta"].includes(user?.category || "");

    return list
      .map((c) => {
        const destinations = (c.desired_destinations?.length
          ? c.desired_destinations
          : c.matching_destination ? [c.matching_destination] : []) as any[];
        const mtu = {
          current_station: c.current_station,
          destinations,
          masomo: c.subjects || [],
          kada_code: c.cadre_code,
          education_level: c.education_level,
          years_of_service: c.years_of_service,
        };
        const m = mimi.mkoa && mimi.malengo.length
          ? niAfya
            ? mechiAfya({
                kadaCode: user?.cadre_code || "",
                mkoa: mimi.mkoa,
                wilaya: myStation.district_name || "",
                facilityId: myStation.facility_id || undefined,
                education_level: (user as any)?.education_level || undefined,
                years_of_service: (user as any)?.years_of_service ?? undefined,
                malengo: ((user?.desired_destinations || []) as any[]).map((d) => ({
                  region_name: d?.region_name,
                  district_name: d?.district_name,
                  facility_id: d?.facility_id || undefined,
                })),
              }, mtu)
            : niUmma
              ? mechiUmma({
                  mkoa: mimi.mkoa,
                  wilaya: myStation.district_name || "",
                  kadaCode: user?.cadre_code || "",
                  education_level: (user as any)?.education_level || undefined,
                  years_of_service: (user as any)?.years_of_service ?? undefined,
                  malengo: ((user?.desired_destinations || []) as any[]).map((d) => ({
                    region_name: d?.region_name,
                    district_name: d?.district_name,
                  })),
                }, mtu)
              : niKilimo
                ? mechiKilimo({
                    mkoa: mimi.mkoa,
                    wilaya: myStation.district_name || "",
                    education_level: (user as any)?.education_level || undefined,
                    years_of_service: (user as any)?.years_of_service ?? undefined,
                    malengo: ((user?.desired_destinations || []) as any[]).map((d) => ({
                      region_name: d?.region_name,
                      district_name: d?.district_name,
                    })),
                  }, mtu)
                : niElimuJuu
                  ? mechiElimuJuu({
                      mkoa: mimi.mkoa,
                      facilityId: myStation.facility_id || undefined,
                      cheo: (user as any)?.cheo || undefined,
                      education_level: (user as any)?.education_level || undefined,
                      years_of_service: (user as any)?.years_of_service ?? undefined,
                      malengo: ((user?.desired_destinations || []) as any[]).map((d) => ({
                        region_name: d?.region_name,
                        facility_id: d?.facility_id || undefined,
                      })),
                    }, { ...mtu, cheo: c.cheo })
                  : mechi(mimi, mtu)
          : null;
        return { c, m };
      })
      .sort((a, b) => (b.m?.pct ?? -1) - (a.m?.pct ?? -1));
  }, [board, liveOnline, user?.category, user?.cadre_display, user?.cadre_code, user?.desired_destinations, mySubjects, myRegionName, myStation.district_name]);

  const total = board?.total ?? rows.length;
  const noun = isLabTech ? "Lab Technician" : isEdu ? "walimu" : `watu wa ${deptShort(user?.category)}`;
  // Kilimo haina kituo — Mkoa na Wilaya tu
  const hasFacility = isAdmin || deptHasFacility(user?.category);
  const facilityIcon = deptFacilityIcon(user?.category);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [rows, safePage]
  );

  // Malipo / ruhusa ya kuwasiliana — sheria ile ile ya sasa ya mfumo
  const requirePayment = !!(user as any)?.require_payment_for_contact;
  const contactEnabled = !!(user as any)?.contact_enabled;
  const viewedPaid = !!(user as any)?.is_verified || isDefaultName(user?.full_name || "") || contactEnabled;
  const canContact = !requirePayment || viewedPaid;

  const resetFilters = () => {
    setRegionSel(null);
    setDistrictId(null);
    setFacilityId(null);
    setSubjectFilter("off");
    setCadreCode(null);
    setCheoFilter(null);
    setInstitutionFilter(null);
    setPage(1);
  };

  const deptName = deptFull(user?.category);

  // "Hakuna matokeo": nani, mkoa, wilaya/kituo na kada aliyochuja
  const nani = isEdu
    ? isLabTech
      ? "Lab Technician"
      : ngaziYa(user?.cadre_display || user?.cadre_code, mySubjects) === "sekondari"
        ? "Walimu wa sekondari"
        : "Walimu wa msingi"
    : `Watu wa ${deptShort(user?.category)}`;
  const mkoaChuja = regionSel ? regionOpts.find((r) => r.value === regionSel)?.label ?? null : null;
  const chiniChuja = facilityId
    ? facilityOpts.find((f) => f.value === facilityId)?.label ?? null
    : districtId
      ? districtOpts.find((d) => d.value === districtId)?.label ?? null
      : null;

  return (
    <div className={s.wrap}>
      <WelcomeCard
        jina={user?.full_name || ""}
        kada={isElimuJuu
          ? ((user as any)?.cheo || "")
          : (user?.cadre_display || CADRE_CODE_DISPLAY[user?.cadre_code || ''] || user?.cadre_code || "")}
        kadaCode={!isEdu && !isElimuJuu ? user?.cadre_code || "" : undefined}
        idara={deptName}
        wilaya={isElimuJuu ? "" : (myStation.district_name || "")}
        mkoa={myRegionName}
        chuo={isElimuJuu ? ((user as any)?.institution_name || myStation.facility_name || "") : undefined}
        facilityName={!isEdu && !isElimuJuu && user?.category === 'health' ? (myStation.facility_name || "") : undefined}
        amelipa={viewedPaid}
        namba={PAY_NUMBER}
      />

      <SummaryCard
        count={total}
        accent
        labelsBlue={user?.category === "health"}
        noun={noun}
        loading={loading && board === null}
        from={[regionName, districtOpts.find((d) => d.value === districtId)?.label].filter(Boolean).join(" · ")}
        to={myRegionName || "Mkoa wako"}
      />

      {/* ═══ Kuchuja ═══ */}
      <div className={s.card}>
        {
          <>
            <p className={s.label} style={{ marginTop: 0 }}>Mkoa wanakotoka</p>
            <InlineDropdown
              icon="map"
              value={regionSel}
              allLabel="Mikoa yote"
              options={regionOpts}
              layout="grid3"
              countLabel="Mikoa"
              onChange={(v) => { setRegionSel(v); setDistrictId(null); setFacilityId(null); setInstitutionFilter(null); setPage(1); }}
            />

            {!isElimuJuu && isWizara && (
              <>
                <p className={s.label}>Hospitali ya Rufaa</p>
                <InlineDropdown
                  icon={facilityIcon}
                  rowIcon={facilityIcon}
                  value={facilityId}
                  allLabel="Hospitali zote"
                  options={regionSel
                    ? getWizaraHospitalsByRegion(regions.find((r) => String(r.id) === regionSel)?.name || '').map((h) => ({ value: h.code, label: h.name }))
                    : []}
                  layout="scroll"
                  countLabel="Hospitali"
                  disabled={!regionSel}
                  disabledText="Chagua mkoa kwanza"
                  onChange={(v) => { setFacilityId(v); setPage(1); }}
                />
              </>
            )}

            {!isElimuJuu && !isWizara && (
              <>
                <p className={s.label}>Wilaya / Halmashauri</p>
                <InlineDropdown
                  icon="pin"
                  value={districtId}
                  allLabel="Wilaya zote"
                  options={districtOpts}
                  layout="grid2"
                  countLabel="Wilaya"
                  disabled={!regionSel}
                  disabledText="Chagua mkoa kwanza"
                  onChange={(v) => { setDistrictId(v); setFacilityId(null); setPage(1); }}
                />
              </>
            )}

            {!isElimuJuu && !isWizara && hasFacility && !isEdu && (
              <>
                <p className={s.label}>Kituo <em>(hiari)</em></p>
                <InlineDropdown
                  icon={facilityIcon}
                  rowIcon={facilityIcon}
                  value={facilityId}
                  allLabel="Vituo vyote"
                  options={facilityOpts}
                  layout="scroll"
                  countLabel="Vituo"
                  disabled={!districtId}
                  disabledText="Chagua wilaya kwanza"
                  onChange={(v) => { setFacilityId(v); setPage(1); }}
                />
              </>
            )}

            {isElimuJuu && (
              <>
                <p className={s.label}>Chuo wanakotoka <em>(hiari)</em></p>
                <InlineDropdown
                  icon="school"
                  value={institutionFilter}
                  allLabel="Vyuo vyote"
                  options={instOpts}
                  layout="scroll"
                  countLabel="Vyuo"
                  disabled={!regionSel}
                  disabledText="Chagua mkoa kwanza"
                  onChange={(v) => { setInstitutionFilter(v); setPage(1); }}
                />
              </>
            )}

            <div className={s.divider} />

            {isEdu && !isElimuJuu && !isLabTech && ngaziYa(user?.cadre_display || user?.cadre_code, mySubjects) === "sekondari" && (
              <>
                <p className={s.label}>Masomo</p>
                <div className={s.chips}>
                  {SUBJECT_FILTERS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      className={cx(s.chip, subjectFilter === f.value && s.chipOn)}
                      aria-pressed={subjectFilter === f.value}
                      onClick={() => { setSubjectFilter(f.value); setPage(1); }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {isElimuJuu && (
              <>
                <p className={s.label}>Cheo</p>
                <InlineDropdown
                  icon="kit"
                  value={cheoFilter}
                  allLabel="Vyeo vyote"
                  options={getCheoOpts(user?.category || '')}
                  layout="scroll"
                  countLabel="Vyeo"
                  onChange={(v) => { setCheoFilter(v); setPage(1); }}
                />
              </>
            )}

            {(!isEdu || isAdmin) && !isElimuJuu && (
              <>
                {isEdu && <div className={s.divider} />}
                <p className={s.label}>Cheo</p>
                <InlineDropdown
                  icon="kit"
                  value={cadreCode}
                  allLabel="Vyeo vyote"
                  options={cadreOpts}
                  layout="scroll"
                  countLabel="Vyeo"
                  onChange={(v) => { setCadreCode(v); setPage(1); }}
                />
              </>
            )}

            <div className={s.liveBar}>
              <span className={cx(s.liveChip, !connected && s.liveChipOff)}>
                <i />
                {connected ? "LIVE" : "Inaunganisha..."}
              </span>
              <span className={s.countPill}>
                <AppIcon name="idcard" size={13} sw={2} />
                {loading && board === null ? " Inapakia..." : ` ${total} ${noun}`}
              </span>
            </div>
            {(regionSel || districtId || facilityId || subjectFilter !== "off" || cadreCode || cheoFilter || institutionFilter) && (
              <div className={s.clearRow}>
                <button type="button" className={s.clearBtn} onClick={resetFilters}>
                  Ondoa vichujio
                </button>
              </div>
            )}
          </>
        }
      </div>

      {/* ═══ Matokeo ya wanaolingana ═══ */}
      {loading && rows.length === 0 ? (
        <div className={s.loading}>
          <span className={s.spin} /> Inapakia...
        </div>
      ) : pageItems.length === 0 ? (
        <EmptyMatch
          nani={nani}
          kada={cadreCode || null}
          mkoa={mkoaChuja}
          chini={chiniChuja}
          to={myRegionName || "Mkoa wako"}
        />
      ) : (
        <>
          {/* Desktop: jedwali (≥ 768px) */}
          <div className={s.tableView}>
            <div className={s.tableHead}>
              <div>NA.</div>
              <div>JINA</div>
              <div>KUTOKA · ANATAKA · ANAKUJA</div>
              <div>KADA / NGAZI</div>
              <div>LINGANA</div>
              <div>MALIPO</div>
              <div>WASILIANA</div>
            </div>
            {pageItems.map(({ c, m }, i) => {
              const buildCall = () => async () => {
                if (!canContact) { showPayNote(c.user_id); return; }
                try { await logContact(c.user_id, "call", "initiated"); } catch {}
                window.location.href = `tel:${c.phone_primary}`;
              };
              const buildSms = () => async () => {
                if (!canContact) { showPayNote(c.user_id); return; }
                try { await logContact(c.user_id, "sms", "initiated"); } catch {}
                const body = `Habari ${c.full_name}, mimi ni ${user?.full_name || ""}${myRegionName ? `, niko ${myRegionName}` : ""}. Naomba kujadili kubadilishana vituo.`;
                window.location.href = `sms:${c.phone_primary}?body=${encodeURIComponent(body)}`;
              };
              const buildWa = () => async () => {
                if (!canContact) { showPayNote(c.user_id); return; }
                try { await logContact(c.user_id, "whatsapp", "initiated"); } catch {}
                const digits = String(c.phone_alt || "").replace(/\D/g, "").replace(/^0/, "255");
                window.open(`https://wa.me/${digits}`, "_blank");
              };
              return (
                <TeacherRow
                  key={c.user_id}
                  num={(safePage - 1) * PAGE_SIZE + i + 1}
                  c={c}
                  myRegionName={myRegionName}
                  canContact={canContact}
                  onCall={buildCall()}
                  onSMS={buildSms()}
                  onWhatsApp={buildWa()}
                  match={m}
                />
              );
            })}
            {totalPages > 1 && (
              <Pager page={safePage} pages={totalPages} onPage={setPage} />
            )}
          </div>

          {/* Simu: kadi (< 768px) */}
          <div className={s.cardView}>
            {pageItems.map(({ c, m }) => {
              const createdTs = c.created_at ? (parseServerDate(c.created_at)?.getTime() ?? now) : now;
              const ago = timeAgo(createdTs, lang);
              const dateLabel = new Date(createdTs).toLocaleDateString("sw-TZ", {
                day: "numeric", month: "short", year: "numeric",
              });

              const call = async () => {
                if (!canContact) { showPayNote(c.user_id); return; }
                showCardToast(`Piga ${c.full_name}`, c.user_id);
                try { await logContact(c.user_id, "call", "initiated"); } catch {}
                window.location.href = `tel:${c.phone_primary}`;
              };
              const sms = async () => {
                if (!canContact) { showPayNote(c.user_id); return; }
                showCardToast(`SMS kwa ${c.full_name}`, c.user_id);
                try { await logContact(c.user_id, "sms", "initiated"); } catch {}
                const body = `Habari ${c.full_name}, mimi ni ${user?.full_name || ""}${myRegionName ? `, niko ${myRegionName}` : ""}. Naomba kujadili kubadilishana vituo.`;
                window.location.href = `sms:${c.phone_primary}?body=${encodeURIComponent(body)}`;
              };
              const wa = async () => {
                if (!canContact) { showPayNote(c.user_id); return; }
                showCardToast(`WhatsApp kwa ${c.full_name}`, c.user_id);
                try { await logContact(c.user_id, "whatsapp", "initiated"); } catch {}
                const digits = String(c.phone_alt || "").replace(/\D/g, "").replace(/^0/, "255");
                window.open(`https://wa.me/${digits}`, "_blank");
              };

              return (
                <TeacherCard
                  key={c.user_id}
                  c={c}
                  myRegionName={myRegionName}
                  mySubjects={mySubjects}
                  ago={ago}
                  dateLabel={dateLabel}
                  canContact={canContact}
                  onCall={call}
                  onSMS={sms}
                  onWhatsApp={wa}
                  toast={cardToast && cardToast.uid === c.user_id ? cardToast.msg : null}
                  payTick={cardToast && cardToast.uid === c.user_id ? cardToast.tick : 0}
                  match={m}
                  contactPrice={(user as any)?.contact_price || 2500}
                />
              );
            })}
            {totalPages > 1 && (
              <Pager page={safePage} pages={totalPages} onPage={setPage} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
