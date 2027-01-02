"use client";

// Hariri Wasifu — mtindo wa mockup (SIMU-2-MTUMIAJI-ELIMU-SEKONDARI, sehemu 15–17).
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import {
  getMyProfile, updateProfile, setMatchStatus, getRegions, getFacilities, getCadres, getSubjects,
  getSalaryGrades, getMe, bustGetCache, extractErrorMessage,
  type Region, type District, type Facility, type Cadre, type Subject, type SalaryGrade,
} from "@/lib/api";
import { TCU as TCU_DATA, NACTVET as NACTVET_DATA, VETA as VETA_DATA, getInstByMkoa } from "@/data/institutions";

const FIXED_GRADE_SCHEMES = new Set(["PUTS", "PHTS", "PTSS", "VTS"]);
const TCU_VYEO = ['Tutorial Assistant', 'Assistant Lecturer', 'Lecturer', 'Senior Lecturer', 'Associate Professor', 'Professor'];
const ELIMU_JUU_GRADES: Record<string, string[]> = {
  tcu: ['PUTS 1', 'PUTS 2', 'PUTS 3', 'PUTS 4', 'PUTS 5', 'PUTS 6'],
  nactvet: ['PHTS 1', 'PHTS 2', 'PHTS 3', 'PTSS 1', 'PTSS 2', 'TGTS A', 'TGTS B', 'TGTS C'],
  veta: ['VTS 2', 'VTS 3', 'VTS 4', 'VTS 5', 'VTS 6', 'VTS 7', 'VTS 8'],
};
import AppIcon from "@/components/app/AppIcon";
import { cx, type Opt } from "@/components/app/dashboard";
import w from "@/components/wasifu.module.css";
import { getDistrictsByRegion } from "@/lib/tzDistricts";
import { getWizaraHospitalsByRegion } from "@/lib/wizara-hospitals";

const ELIMU_JUU = ['tcu', 'nactvet', 'veta'];

/* "Clinical Officer (CO)" + code → "Clinical Officer · CO" (kama mockup) */
function fmtKada(display?: string, code?: string): string {
  const d = (display || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (d && code) return `${d} · ${code}`;
  return d || code || '';
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={w.card}>
      <div className={w.cardHead}>{title}</div>
      {children}
    </div>
  );
}

/** Dropdown ya Hariri Wasifu — bottom sheet kama mockup 16 (Funga, Tafuta, jedwali Na./chaguo/Chagua) */
function SheetSelect({
  title, colLabel, countLabel, value, allLabel, options, onChange, disabled, disabledText, clearLabel,
}: {
  title: string;
  colLabel: string;
  countLabel: string;
  icon?: string;
  value: string | null;
  allLabel: string;
  options: Opt[];
  onChange: (v: string | null) => void;
  disabled?: boolean;
  disabledText?: string;
  clearLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const current = options.find((o) => o.value === value);
  const allOpts = useMemo<Opt[]>(
    () => (clearLabel ? [{ value: "", label: clearLabel }, ...options] : options),
    [clearLabel, options]
  );
  const shown = useMemo(
    () => allOpts.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase())),
    [allOpts, q]
  );
  return (
    <>
      <button
        type="button"
        className={cx(w.inp, w.inpBtn)}
        disabled={disabled}
        onClick={() => { setQ(""); setOpen(true); }}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={w.inpTxt}>{disabled ? disabledText : current?.label ?? allLabel}</span>
      </button>
      {open && (
        <div className={`${w.ov} ${w.ovBottom}`} onClick={() => setOpen(false)}>
          <div className={w.sheet} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
            <div className={w.sheetHead}>
              <div>
                <div className={w.sheetTitle}>{title}</div>
                <div className={w.sheetSub}>{shown.length} {countLabel}</div>
              </div>
              <button type="button" className={`${w.btnGhost} ${w.btnSm}`} onClick={() => setOpen(false)}>Funga</button>
            </div>
            <label className={w.sheetSearch}>
              <AppIcon name="search" size={14} sw={2} />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tafuta" />
            </label>
            <div className={w.sheetList}>
              <table className={w.sheetTable}>
                <thead>
                  <tr>
                    <th style={{ width: 48 }}>Na.</th>
                    <th>{colLabel}</th>
                    <th style={{ width: 120 }} />
                  </tr>
                </thead>
                <tbody>
                  {shown.length === 0 ? (
                    <tr><td colSpan={3} style={{ textAlign: 'center', color: '#718096' }}>Hakuna {countLabel}</td></tr>
                  ) : shown.map((o, i) => {
                    const on = o.value === (value ?? "");
                    return (
                      <tr key={o.value || "__empty"} className={cx(on && w.sel)}>
                        <td className={w.num}>{i + 1}</td>
                        <td>{o.label}</td>
                        <td className={w.act}>
                          <button
                            type="button"
                            className={cx(w.pick, on && w.pickOn)}
                            onClick={() => { onChange(o.value || null); setOpen(false); }}
                          >
                            {on ? "Chaguliwa" : "Chagua"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Dropdown ya Masomo — bottom sheet ya mockup 16, chagua mengi */
function SheetMulti({
  title, colLabel, countLabel, value, allLabel, options, onChange, disabled, disabledText,
}: {
  title: string;
  colLabel: string;
  countLabel: string;
  value: string[];
  allLabel: string;
  options: Opt[];
  onChange: (v: string[]) => void;
  disabled?: boolean;
  disabledText?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const shown = useMemo(
    () => options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase())),
    [options, q]
  );
  const selected = options.filter((o) => value.includes(o.value)).map((o) => o.label);
  const toggle = (code: string) =>
    onChange(value.includes(code) ? value.filter((x) => x !== code) : [...value, code]);
  return (
    <>
      <button
        type="button"
        className={cx(w.inp, w.inpBtn)}
        disabled={disabled}
        onClick={() => { setQ(""); setOpen(true); }}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={w.inpTxt}>{disabled ? disabledText : selected.length ? selected.join(", ") : allLabel}</span>
      </button>
      {open && (
        <div className={`${w.ov} ${w.ovBottom}`} onClick={() => setOpen(false)}>
          <div className={w.sheet} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
            <div className={w.sheetHead}>
              <div>
                <div className={w.sheetTitle}>{title}</div>
                <div className={w.sheetSub}>{shown.length} {countLabel}</div>
              </div>
              <button type="button" className={`${w.btnGhost} ${w.btnSm}`} onClick={() => setOpen(false)}>Funga</button>
            </div>
            <label className={w.sheetSearch}>
              <AppIcon name="search" size={14} sw={2} />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tafuta" />
            </label>
            <div className={w.sheetList}>
              <table className={w.sheetTable}>
                <thead>
                  <tr>
                    <th style={{ width: 48 }}>Na.</th>
                    <th>{colLabel}</th>
                    <th style={{ width: 120 }} />
                  </tr>
                </thead>
                <tbody>
                  {shown.length === 0 ? (
                    <tr><td colSpan={3} style={{ textAlign: 'center', color: '#718096' }}>Hakuna {countLabel}</td></tr>
                  ) : shown.map((o, i) => {
                    const on = value.includes(o.value);
                    return (
                      <tr key={o.value} className={cx(on && w.sel)}>
                        <td className={w.num}>{i + 1}</td>
                        <td>{o.label}</td>
                        <td className={w.act}>
                          <button
                            type="button"
                            className={cx(w.pick, on && w.pickOn)}
                            onClick={() => toggle(o.value)}
                          >
                            {on ? "Chaguliwa" : "Chagua"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* Simu: 0754 602 005 (mockup 15) */
function fmtPhoneInput(v: string | undefined): string {
  if (!v) return "";
  let d = v.replace(/\D/g, "");
  if (d.startsWith("255") && d.length === 12) d = "0" + d.slice(3);
  if (d.length === 10) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  return v;
}

type Goal = { region_id: number; region_name: string; district_id: number | null; district_name: string | null; institution_name?: string | null; facility_id?: string | null; facility_name?: string | null };

export default function HaririWasifu() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [jina, setJina] = useState("");
  const [simu, setSimu] = useState("");
  const [simu2, setSimu2] = useState("");
  const [cadreCode, setCadreCode] = useState("");
  const [masomo, setMasomo] = useState<string[]>([]);
  const [regionId, setRegionId] = useState<string | null>(null);
  const [districtId, setDistrictId] = useState<string | null>(null);
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [malengo, setMalengo] = useState<Goal[]>([]);
  const [gRegion, setGRegion] = useState<string | null>(null);
  const [gDistrict, setGDistrict] = useState<string | null>(null);
  const [gInstitution, setGInstitution] = useState<string | null>(null);
  const [gInstitutionCode, setGInstitutionCode] = useState<string | null>(null);
  const [gFacilityId, setGFacilityId] = useState<string | null>(null);
  const [cheoOther, setCheoOther] = useState(false);

  // Sehemu D — taarifa za kitaaluma
  const [yearsOfService, setYearsOfService] = useState<number | null>(null);
  const [salaryGrade, setSalaryGrade] = useState("");
  const [cheo, setCheo] = useState("");
  const [fani, setFani] = useState("");
  const [institutionName, setInstitutionName] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [hasMatch, setHasMatch] = useState<"" | "amepata" | "hajapata">("");

  const [regions, setRegions] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [gDistricts, setGDistricts] = useState<District[]>([]);
  const [cadres, setCadres] = useState<Cadre[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [gradeOpts, setGradeOpts] = useState<SalaryGrade[]>([]);

  const [saving, setSaving] = useState(false);
  const [savingMatch, setSavingMatch] = useState(false);
  const [error, setError] = useState("");

  // UI
  const [addOpen, setAddOpen] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  const category = (profile?.category || "education") as string;
  const dept = category === "education" ? "Elimu" : category === "health" ? "Afya"
    : category === "tcu" ? "TCU" : category === "nactvet" ? "NACTVET"
    : category === "veta" ? "VETA"
    : (category === "watumishi_wa_umma" || category === "utawala") ? "Watumishi wa Umma"
    : category === "kilimo" ? "Kilimo" : category;

  const isElimuJuu = ELIMU_JUU.includes(category);
  const isWizara = category === 'health' && profile?.employment_sector === 'wizara_afya';
  const selectedCadre = cadres.find((c) => c.code === cadreCode);
  // Masomo yanaonekana ONLY kwa kada zenye requires_subjects=true (sio Msingi)
  const showSubjects = !!selectedCadre?.requires_subjects;
  const level = selectedCadre?.level as 'Primary' | 'Secondary' | undefined;

  const cadreLabel = selectedCadre?.display_name || profile?.cadre_display || "";
  const deptDetail = category === "education"
    ? (cadreCode === 'LAB_TECH_SCHOOL' || /lab/i.test(cadreLabel) ? "Lab Technician (Shule)"
      : level === 'Secondary' || /sekondari/i.test(cadreLabel) ? "Shule ya Sekondari"
      : level === 'Primary' || /msingi/i.test(cadreLabel) ? "Shule ya Msingi"
      : /pekee/i.test(cadreLabel) ? "Shule ya Pekee" : "")
    : "";
  const deptFull = category === 'health' && !isWizara
    ? 'Afya — TAMISEMI'
    : isElimuJuu
      ? `Elimu ya Juu — ${dept}`
      : deptDetail ? `${dept} — ${deptDetail}` : dept;
  const isTcu = category === 'tcu';

  /* ── Pakia wasifu ── */
  useEffect(() => {
    getMyProfile(true) // bypass cache — thamani za hivi karibuni kila wakati
      .then((p: any) => {
        setProfile(p);
        setJina(p.full_name || "");
        setSimu(fmtPhoneInput(p.phone_primary));
        setSimu2(fmtPhoneInput(p.phone_alt || ""));
        setCadreCode(p.cadre_code || "");
        setMasomo(p.subjects || []);
        const st = p.current_station || {};
        setRegionId(st.region_id ? String(st.region_id) : null);
        setDistrictId(st.district_id ? String(st.district_id) : null);
        setFacilityId(st.facility_id ? String(st.facility_id) : null);
        setMalengo(
          (p.desired_destinations || []).map((d: any) => ({
            region_id: d.region_id,
            region_name: d.region_name,
            district_id: d.district_id ?? null,
            district_name: d.district_name ?? null,
            institution_name: d.facility_name ?? null,
            facility_id: d.facility_id ?? null,
            facility_name: d.facility_name ?? null,
          }))
        );
        setYearsOfService(p.years_of_service ?? null);
        setSalaryGrade(p.salary_grade || "");
        setCheo(p.cheo || "");
        setFani(p.fani || "");
        setInstitutionName(p.institution_name || "");
        setEducationLevel(p.education_level || "");
        const hm = p.has_match;
        setHasMatch(hm === "amepata" || hm === "hajapata" ? hm : "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  /* ── Mikoa + kada ── */
  useEffect(() => {
    getRegions().then(setRegions).catch(() => {});
  }, []);

  useEffect(() => {
    if (!profile) return;
    getCadres(category).then(setCadres).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  /* ── Masomo kwa ngazi ya kada (requires_subjects tu) ── */
  useEffect(() => {
    if (!showSubjects || !level) { setSubjects([]); return; }
    getSubjects(level).then(setSubjects).catch(() => setSubjects([]));
  }, [showSubjects, level]);

  /* ── Ngazi za Mshahara: pakia kwa scheme ya kada iliyochaguliwa ── */
  const salaryScheme = (selectedCadre as any)?.salary_scheme as string | undefined;
  const isFixedGrade = !!salaryScheme && FIXED_GRADE_SCHEMES.has(salaryScheme);
  useEffect(() => {
    if (isFixedGrade) { setGradeOpts([]); return; }
    // Kama kada haina salary_scheme kwenye DB → tumia fallback ya category
    const scheme = salaryScheme || (
      profile?.category === 'education' ? 'TGTS' :
      profile?.category === 'health' ? 'TGHS' : 'TGS'
    );
    getSalaryGrades(scheme).then(setGradeOpts).catch(() => setGradeOpts([]));
  }, [salaryScheme, isFixedGrade, profile?.category]);

  /* ── Wilaya / vituo vya kituo cha sasa ── */
  useEffect(() => {
    if (!regionId) { setDistricts([]); return; }
    setDistricts(getDistrictsByRegion(Number(regionId)) as any[]);
  }, [regionId]);

  useEffect(() => {
    if (!districtId) { setFacilities([]); return; }
    getFacilities(Number(districtId), category as 'health' | 'education', level).then(setFacilities).catch(() => setFacilities([]));
  }, [districtId, category, level]);

  /* ── Wilaya za lengo jipya ── */
  useEffect(() => {
    if (!gRegion) { setGDistricts([]); return; }
    setGDistricts(getDistrictsByRegion(Number(gRegion)) as any[]);
  }, [gRegion]);

  const regionOpts: Opt[] = useMemo(() => regions.map((r) => ({ value: String(r.id), label: r.name })), [regions]);
  const districtOpts: Opt[] = useMemo(() => districts.map((d) => ({ value: String(d.id), label: d.name })), [districts]);
  const facilityOpts: Opt[] = useMemo(
    () => facilities.map((f: any) => ({ value: String(f.id ?? f.code), label: f.name })),
    [facilities]
  );
  const gDistrictOpts: Opt[] = useMemo(
    () => gDistricts.map((d) => ({ value: String(d.id), label: d.name })),
    [gDistricts]
  );

  const institutionOpts: Opt[] = useMemo(() => {
    if (!isElimuJuu) return [];
    const regionName = regions.find((r) => String(r.id) === regionId)?.name || '';
    const full = category === 'tcu' ? TCU_DATA : category === 'nactvet' ? NACTVET_DATA : VETA_DATA;
    const list = regionName ? getInstByMkoa(full, regionName) : full;
    return list.map((i) => ({ value: i.name, label: i.name }));
  }, [isElimuJuu, category, regionId, regions]);

  const gInstitutionOpts: Opt[] = useMemo(() => {
    if (!isElimuJuu || !gRegion) return [];
    const regionName = regions.find((r) => String(r.id) === gRegion)?.name || '';
    const full = category === 'tcu' ? TCU_DATA : category === 'nactvet' ? NACTVET_DATA : VETA_DATA;
    const inRegion = regionName ? getInstByMkoa(full, regionName) : full;
    return inRegion.map((i) => ({ value: i.code, label: i.name }));
  }, [isElimuJuu, gRegion, category, regions]);

  // Ngazi zote: orodha ya API + thamani ya sasa (isipotokea, isionyeshe "Chagua ngazi")
  const gradeList: Opt[] = useMemo(() => {
    let opts: Opt[] = isElimuJuu
      ? (ELIMU_JUU_GRADES[category] || []).map((g) => ({ value: g, label: g }))
      : gradeOpts.map((g) => ({ value: g.code, label: g.label }));
    if (salaryGrade && !opts.some((o) => o.value === salaryGrade)) {
      opts = [{ value: salaryGrade, label: salaryGrade }, ...opts];
    }
    return opts;
  }, [isElimuJuu, category, gradeOpts, salaryGrade]);

  const eduList = useMemo(() => [
    ...(!isElimuJuu ? [{ value: 'certificate', label: 'Cheti' }, { value: 'diploma', label: 'Stashahada' }] : []),
    { value: 'degree', label: 'Shahada' },
    { value: 'masters', label: 'Uzamili' },
    { value: 'phd', label: 'Uzamivu (PhD)' },
  ], [isElimuJuu]);
  const eduLabel = eduList.find((o) => o.value === educationLevel)?.label || "";

  // Baada ya cadres kupakia, angalia kama cheo kilichopo ni "Kingine"
  useEffect(() => {
    if (!isElimuJuu || !cheo) return;
    const known = category === 'tcu' ? TCU_VYEO : cadres.map((c) => c.display_name);
    if (known.length > 0 && !known.includes(cheo)) setCheoOther(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cadres]);

  function addGoal() {
    if (!gRegion) return;
    const r = regions.find((x) => String(x.id) === gRegion);
    if (!r) return;

    if (isWizara) {
      if (!gFacilityId) return;
      const hospList = getWizaraHospitalsByRegion(r.name);
      const hosp = hospList.find((h) => h.code === gFacilityId);
      setMalengo((g) => [...g, {
        region_id: r.id, region_name: r.name,
        district_id: null, district_name: hosp?.wilaya || null,
        institution_name: null,
        facility_id: gFacilityId,
        facility_name: hosp?.name || null,
      }]);
      setGRegion(null); setGFacilityId(null);
      setAddOpen(false);
      setAdded([r.name, hosp?.name].filter(Boolean).join(" — "));
      return;
    }

    const d = !isElimuJuu && gDistrict ? gDistricts.find((x) => String(x.id) === gDistrict) : null;
    const instCode = isElimuJuu ? (gInstitutionCode || null) : null;
    const instName = isElimuJuu ? (gInstitution || null) : null;
    setMalengo((g) => [
      ...g,
      {
        region_id: r.id, region_name: r.name,
        district_id: d?.id ?? null, district_name: d?.name ?? null,
        institution_name: instName,
        facility_id: instCode,
        facility_name: instName,
      },
    ]);
    setGRegion(null);
    setGDistrict('');
    setGInstitution(null);
    setGInstitutionCode(null);
    setAddOpen(false);
    setAdded([r.name, d?.name || instName].filter(Boolean).join(" — "));
  }

  async function autoSaveHasMatch(val: "amepata" | "hajapata") {
    setHasMatch(val);
    setSavingMatch(true);
    try {
      await setMatchStatus(val);
      bustGetCache();
      getMe(true).then((me: any) => useAuth.getState().setUser(me)).catch(() => {});
    } catch {}
    finally { setSavingMatch(false); }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!jina.trim()) { setError("Jina kamili linahitajika."); return; }

    setSaving(true);
    try {
      const region = regions.find((r) => String(r.id) === regionId);
      const district = districts.find((d) => String(d.id) === districtId);
      const facility = facilities.find((f: any) => String(f.id ?? f.code) === facilityId);

      let currentStation: any = undefined;
      if (isWizara && region) {
        const hospList = getWizaraHospitalsByRegion(region.name);
        const hosp = facilityId ? hospList.find((h) => h.code === facilityId) : null;
        currentStation = {
          region_id: region.id, region_name: region.name,
          district_id: null,
          district_name: hosp?.wilaya || null,
          facility_id: facilityId || null,
          facility_name: hosp?.name || null,
          facility_type: 'Hospitali ya Rufaa',
        };
      } else if (!isWizara && region && district) {
        currentStation = {
          region_id: region.id, region_name: region.name,
          district_id: district.id, district_name: district.name,
          facility_id: facility ? String((facility as any).id ?? (facility as any).code) : null,
          facility_name: (facility as any)?.name ?? null,
          facility_type: (facility as any)?.type ?? null,
        };
      }

      await updateProfile({
        full_name: jina.trim(),
        phone_primary: simu.replace(/\s/g, "").trim() || undefined,
        phone_alt: simu2.replace(/\s/g, "").trim() || null,
        cadre_code: cadreCode || undefined,
        subjects: showSubjects ? masomo : [],
        current_station: currentStation,
        desired_destinations: malengo.map((g) => ({
          region_id: g.region_id,
          region_name: g.region_name,
          district_id: (isElimuJuu || isWizara) ? null : g.district_id,
          district_name: (isElimuJuu) ? null : g.district_name,
          facility_id: (isElimuJuu || isWizara) ? (g.facility_id || null) : null,
          facility_name: (isElimuJuu || isWizara) ? (g.facility_name || g.institution_name || null) : null,
          notes: null,
        })),
        years_of_service: yearsOfService,
        salary_grade: salaryGrade.trim() || null,
        cheo: cheo.trim() || null,
        fani: fani.trim() || null,
        institution_name: institutionName.trim() || null,
        education_level: educationLevel || null,
      });

      bustGetCache();
      getMe(true).then((me: any) => useAuth.getState().setUser(me)).catch(() => {});
      router.push("/wasifu");
    } catch (err: any) {
      setError(extractErrorMessage(err, "Imeshindikana kuhifadhi. Jaribu tena."));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className={w.wrap}>
        <div className={w.loading}>Inapakia...</div>
      </div>
    );
  }

  return (
    <div className={w.wrap}>
      <form onSubmit={save}>
        <h2 className={w.title}>Hariri Wasifu</h2>
        <p className={w.sub}>Badilisha taarifa zako, kisha bonyeza Hifadhi.</p>

        {error && (
          <div className={w.error}>
            <AppIcon name="alert" size={14} sw={2} />
            <span>{error}</span>
          </div>
        )}

        <Section title="A. Utambulisho">
          <p className={w.fieldLabel}>Jina Kamili <span className={w.req}>*</span></p>
          <label className={w.inp}>
            <input value={jina} onChange={(e) => setJina(e.target.value)} required />
          </label>

          <p className={w.fieldLabel}>Namba ya Simu <span className={w.req}>*</span></p>
          <label className={w.inp}>
            <input type="tel" inputMode="tel" value={simu} onChange={(e) => setSimu(e.target.value)} required />
          </label>

          <p className={w.fieldLabel}>Namba ya WhatsApp <em>(hiari)</em></p>
          <label className={w.inp}>
            <input type="tel" inputMode="tel" value={simu2} onChange={(e) => setSimu2(e.target.value)} placeholder="07XX XXX XXX" />
          </label>

          <p className={w.fieldLabel}>Idara <span className={w.req}>*</span></p>
          <div className={cx(w.inp, w.ds)}>{deptFull}</div>
          <p className={w.hint}>Idara haiwezi kubadilishwa.</p>

          {isElimuJuu && (
            <>
              <p className={w.fieldLabel}>Fani <span className={w.req}>*</span></p>
              <label className={w.inp}>
                <input value={fani} onChange={(e) => setFani(e.target.value)} placeholder="Mfano: Uhandisi wa Kompyuta" autoComplete="off" required />
              </label>
            </>
          )}

          {category !== 'education' && !isElimuJuu && (
            <>
              <p className={w.fieldLabel}>Kada <span className={w.req}>*</span></p>
              <SheetSelect
                icon="kit" title="Kada" colLabel="Kada" countLabel="kada"
                value={cadreCode || null} allLabel="Chagua kada"
                options={cadres.map((c) => ({ value: c.code, label: fmtKada(c.display_name, c.code) }))}
                onChange={(v) => setCadreCode(v || '')}
              />
            </>
          )}

          {showSubjects && subjects.length > 0 && (
            <>
              <p className={w.fieldLabel}>Masomo <span className={w.req}>*</span></p>
              <SheetMulti
                title="Masomo" colLabel="Somo" countLabel="masomo"
                value={masomo}
                allLabel="Chagua masomo"
                options={subjects.map((sub) => ({ value: sub.code, label: `${sub.name} (${sub.code})` }))}
                onChange={setMasomo}
              />
            </>
          )}
        </Section>

        <Section title="B. Kituo cha Sasa">
          <p className={w.fieldLabel}>Mkoa <span className={w.req}>*</span></p>
          <SheetSelect
            icon="map" title="Mkoa" colLabel="Mkoa" countLabel="mikoa"
            value={regionId} allLabel="Chagua mkoa" options={regionOpts}
            onChange={(v) => { setRegionId(v); setDistrictId(null); setFacilityId(null); if (isElimuJuu) setInstitutionName(''); }}
          />
          {isWizara && (
            <>
              <p className={w.fieldLabel}>Hospitali ya Rufaa</p>
              <SheetSelect
                icon="school" title="Hospitali ya Rufaa" colLabel="Hospitali" countLabel="hospitali"
                value={facilityId} allLabel="Chagua hospitali"
                options={regionId ? getWizaraHospitalsByRegion(regions.find((r) => String(r.id) === regionId)?.name || '').map((h) => ({ value: h.code, label: h.name })) : []}
                disabled={!regionId} disabledText="Chagua mkoa kwanza"
                onChange={setFacilityId}
              />
            </>
          )}
          {!isElimuJuu && !isWizara && (
            <>
              <p className={w.fieldLabel}>Wilaya <span className={w.req}>*</span></p>
              <SheetSelect
                icon="pin" title="Wilaya" colLabel="Wilaya" countLabel="wilaya"
                value={districtId} allLabel="Chagua wilaya" options={districtOpts}
                disabled={!regionId} disabledText="Chagua mkoa kwanza"
                onChange={(v) => { setDistrictId(v); setFacilityId(null); }}
              />
            </>
          )}
          {!isElimuJuu && !isWizara && category !== 'education' && category !== 'health' && (
            <>
              <p className={w.fieldLabel}>Kituo / Shule</p>
              <SheetSelect
                icon="school" title="Kituo / Shule" colLabel="Kituo" countLabel="vituo"
                value={facilityId} allLabel="Chagua kituo" options={facilityOpts}
                disabled={!districtId} disabledText="Chagua wilaya kwanza"
                onChange={setFacilityId}
              />
            </>
          )}
          {isElimuJuu && (
            <>
              <p className={w.fieldLabel}>Chuo <span className={w.req}>*</span></p>
              <SheetSelect
                icon="school" title="Chuo" colLabel="Chuo" countLabel="vyuo"
                value={institutionName || null}
                allLabel="Chagua chuo"
                clearLabel="Hakuna"
                options={institutionOpts}
                disabled={!regionId}
                disabledText="Chagua mkoa kwanza"
                onChange={(v) => setInstitutionName(v || '')}
              />
            </>
          )}
        </Section>

        <Section title="C. Unakotaka Kwenda">
          <table className={w.goalTable}>
            <thead>
              <tr>
                <th style={{ width: 48 }}>Na.</th>
                <th>Unakotaka kwenda</th>
                <th style={{ width: 100 }} />
              </tr>
            </thead>
            <tbody>
              {malengo.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ textAlign: 'center', color: '#718096' }}>Bado hujaongeza mkoa</td>
                </tr>
              ) : malengo.map((g, i) => (
                <tr key={`${g.region_id}-${i}`}>
                  <td className={w.num}>{i + 1}</td>
                  <td>
                    <b>{g.region_name}</b>
                    {(g.facility_name || g.district_name || (!isWizara && !isElimuJuu)) && (
                      <small>{g.facility_name || g.district_name || 'Wilaya yoyote'}</small>
                    )}
                  </td>
                  <td className={w.act}>
                    <button
                      type="button"
                      className={w.remove}
                      onClick={() => setMalengo((x) => x.filter((_, j) => j !== i))}
                    >
                      Ondoa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!addOpen ? (
            <button type="button" className={w.addBar} onClick={() => setAddOpen(true)}>
              + Ongeza mkoa mwingine
            </button>
          ) : (
            <div className={w.addPanel}>
              <p className={w.fieldLabel}>Mkoa <span className={w.req}>*</span></p>
              <SheetSelect
                icon="map" title="Mkoa" colLabel="Mkoa" countLabel="mikoa"
                value={gRegion} allLabel="Chagua mkoa" options={regionOpts}
                onChange={(v) => { setGRegion(v); setGDistrict(''); setGFacilityId(null); setGInstitution(null); setGInstitutionCode(null); }}
              />
              {isWizara && (
                <>
                  <p className={w.fieldLabel}>Hospitali ya Rufaa</p>
                  <SheetSelect
                    icon="school" title="Hospitali ya Rufaa" colLabel="Hospitali" countLabel="hospitali"
                    value={gFacilityId}
                    allLabel="Chagua hospitali"
                    options={gRegion ? getWizaraHospitalsByRegion(regions.find((r) => String(r.id) === gRegion)?.name || '').map((h) => ({ value: h.code, label: h.name })) : []}
                    disabled={!gRegion}
                    disabledText="Chagua mkoa kwanza"
                    onChange={setGFacilityId}
                  />
                </>
              )}
              {!isElimuJuu && !isWizara && (
                <>
                  <p className={w.fieldLabel}>Wilaya</p>
                  <SheetSelect
                    icon="pin" title="Wilaya" colLabel="Wilaya" countLabel="wilaya"
                    value={gDistrict || null} allLabel="Wilaya yote" clearLabel="Wilaya yote" options={gDistrictOpts}
                    disabled={!gRegion} disabledText="Chagua mkoa kwanza"
                    onChange={setGDistrict}
                  />
                </>
              )}
              {isElimuJuu && (
                <>
                  <p className={w.fieldLabel}>Chuo <em>(hiari)</em></p>
                  <SheetSelect
                    icon="school" title="Chuo" colLabel="Chuo" countLabel="vyuo"
                    value={gInstitutionCode}
                    allLabel="Chagua chuo (hiari)"
                    clearLabel="Hakuna"
                    options={gInstitutionOpts}
                    disabled={!gRegion}
                    disabledText="Chagua mkoa kwanza"
                    onChange={(v) => {
                      setGInstitutionCode(v);
                      setGInstitution(v ? (gInstitutionOpts.find((o) => o.value === v)?.label || v) : null);
                    }}
                  />
                </>
              )}
              <div className={w.addRow}>
                <button type="button" className={w.addBar} style={{ width: 'auto', marginTop: 0, padding: '9px 16px' }} disabled={!gRegion || (isWizara && !gFacilityId)} onClick={addGoal}>
                  + Ongeza
                </button>
              </div>
            </div>
          )}
        </Section>

        <Section title="D. Taaluma">
          <p className={w.fieldLabel}>Kiwango cha elimu <span className={w.req}>*</span></p>
          <SheetSelect
            icon="kit" title="Kiwango cha elimu" colLabel="Kiwango" countLabel="viwango"
            value={educationLevel || null}
            allLabel="Chagua kiwango"
            options={eduList}
            onChange={(v) => setEducationLevel(v || '')}
          />

          {(!isTcu || cheoOther) && (
            <>
              <p className={w.fieldLabel}>Ngazi ya mshahara <span className={w.req}>*</span></p>
              {isElimuJuu && isFixedGrade ? (
                <div className={cx(w.inp, w.ds)}>{salaryGrade || "—"}</div>
              ) : (
                <SheetSelect
                  icon="kit" title="Ngazi ya mshahara" colLabel="Ngazi" countLabel="ngazi"
                  value={salaryGrade || null}
                  allLabel="Chagua ngazi"
                  options={gradeList}
                  onChange={(v) => setSalaryGrade(v || '')}
                />
              )}
            </>
          )}

          <p className={w.fieldLabel}>Miaka ya kazi <span className={w.req}>*</span></p>
          <div className={w.seg}>
            {([1, 2, 3] as const).map((y) => (
              <button
                type="button"
                key={y}
                className={cx(yearsOfService === y && w.segOn)}
                onClick={() => setYearsOfService(yearsOfService === y ? null : y)}
              >
                {y === 1 ? "Mwaka 1" : y === 2 ? "Miaka 2" : "Miaka 3+"}
              </button>
            ))}
          </div>

          {isElimuJuu && (
            <>
              <p className={w.fieldLabel}>Cheo <span className={w.req}>*</span></p>
              <SheetSelect
                icon="kit" title="Cheo" colLabel="Cheo" countLabel="vyeo"
                value={cheoOther ? '__other__' : (cheo || null)}
                allLabel="Chagua cheo"
                options={[
                  ...(isTcu
                    ? TCU_VYEO.map((v, i) => ({ value: v, label: v === cheo && salaryGrade ? `${v} · ${salaryGrade}` : `${v} · PUTS ${i + 1}` }))
                    : cadres.map((c) => ({ value: c.display_name, label: c.display_name }))),
                  { value: '__other__', label: 'Kingine (andika)' },
                ]}
                onChange={(v) => {
                  if (v === '__other__') { setCheoOther(true); setCheo(''); }
                  else {
                    setCheoOther(false);
                    setCheo(v || '');
                    const idx = isTcu ? TCU_VYEO.indexOf(v || '') : -1;
                    if (idx >= 0) setSalaryGrade(`PUTS ${idx + 1}`);
                  }
                }}
              />
              {cheoOther && (
                <label className={w.inp} style={{ marginTop: 6 }}>
                  <input value={cheo} onChange={(e) => setCheo(e.target.value)} placeholder="Andika cheo chako" autoComplete="off" />
                </label>
              )}
            </>
          )}

          <p className={w.fieldLabel}>Hali <span className={w.req}>*</span>{savingMatch && <em style={{ fontSize: 10 }}> inaweka...</em>}</p>
          <div className={w.seg}>
            {[
              { v: "hajapata" as const, l: "Hajapata" },
              { v: "amepata" as const, l: "Amepata" },
            ].map(({ v, l }) => (
              <button type="button" key={v} className={cx(hasMatch === v && w.segOn)}
                disabled={savingMatch}
                onClick={() => autoSaveHasMatch(v)}>{l}</button>
            ))}
          </div>
        </Section>

        <div className={w.foot}>
          <button type="button" className={w.btnGhost} onClick={() => router.push("/wasifu")}>
            Ghairi
          </button>
          <button type="submit" className={cx(w.btnGhost, w.btnSolid)} disabled={saving}>
            {saving ? "Inahifadhi..." : "Hifadhi"}
          </button>
        </div>
      </form>

      {/* Modal ya Imeongezwa (mockup 17) */}
      {added !== null && (
        <div className={`${w.ov} ${w.ovCenter}`} onClick={() => setAdded(null)}>
          <div className={w.modal} onClick={(e) => e.stopPropagation()}>
            <div className={w.modalCk}>
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3b6fc0"
                strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12l5 5 9-10" />
              </svg>
            </div>
            <div className={w.modalTitle}>Imeongezwa</div>
            <div className={w.modalBody}>{added}</div>
            <button type="button" className={`${w.btnGhost} ${w.btnSolid} ${w.modalBtn}`} onClick={() => setAdded(null)}>Sawa</button>
          </div>
        </div>
      )}
    </div>
  );
}
