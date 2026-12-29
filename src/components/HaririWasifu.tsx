"use client";

// Hariri Wasifu — mtindo ule ule wa Wasifu (E): sehemu A, B, C.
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
import { InlineDropdown, cx, type Opt } from "@/components/app/dashboard";
import s from "@/components/app/app.module.css";
import { getDistrictsByRegion } from "@/lib/tzDistricts";
import { getWizaraHospitalsByRegion } from "@/lib/wizara-hospitals";

const ELIMU_JUU = ['tcu', 'nactvet', 'veta'];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={s.tb}>
      <div className={s.th}>{title}</div>
      <div className={s.eBody}>{children}</div>
    </div>
  );
}

const shortCadre = (name: string) => {
  if (/Msingi/i.test(name)) return "Msingi";
  if (/Sekondari/i.test(name)) return "Sekondari";
  if (/Pekee/i.test(name)) return "Pekee";
  return name.replace(/^Mwalimu wa /i, "");
};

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

  /* ── Pakia wasifu ── */
  useEffect(() => {
    getMyProfile(true) // bypass cache — thamani za hivi karibuni kila wakati
      .then((p: any) => {
        setProfile(p);
        setJina(p.full_name || "");
        setSimu(p.phone_primary || "");
        setSimu2(p.phone_alt || "");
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
  const gDistrictOpts: Opt[] = useMemo(() => gDistricts.map((d) => ({ value: String(d.id), label: d.name })), [gDistricts]);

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

  // Baada ya cadres kupakia, angalia kama cheo kilichopo ni "Kingine"
  useEffect(() => {
    if (!isElimuJuu || !cheo) return;
    const known = category === 'tcu' ? TCU_VYEO : cadres.map((c) => c.display_name);
    if (known.length > 0 && !known.includes(cheo)) setCheoOther(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cadres]);

  function toggleSubject(code: string) {
    setMasomo((m) => (m.includes(code) ? m.filter((x) => x !== code) : [...m, code]));
  }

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
    setGDistrict(null);
    setGInstitution(null);
    setGInstitutionCode(null);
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
        phone_primary: simu.trim() || undefined,
        phone_alt: simu2.trim() || null,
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
      <div className={s.wrap}>
        <div className={s.loading}><span className={s.spin} /> Inapakia...</div>
      </div>
    );
  }

  return (
    <div className={s.wrap}>
      <form onSubmit={save}>
        <h1 className={s.pTitleH} style={{ marginTop: 16 }}>Hariri Wasifu</h1>
        <p className={s.pageSub} style={{ marginTop: 4 }}>Badilisha taarifa zako, kisha bofya Hifadhi.</p>

        {error && (
          <div className={s.banner}>
            <AppIcon name="alert" size={14} sw={2} />
            <span>{error}</span>
          </div>
        )}

        <Section title="A. Utambulisho">
          <p className={s.eLabel}>Jina Kamili</p>
          <label className={s.input}>
            <input value={jina} onChange={(e) => setJina(e.target.value)} required />
          </label>

          <div className={s.eGrid}>
            <div>
              <p className={s.eLabel}>Namba ya Simu</p>
              <label className={s.input}>
                <AppIcon name="phone" size={14} />
                <input type="tel" inputMode="tel" value={simu} onChange={(e) => setSimu(e.target.value)} required />
              </label>
            </div>
            <div>
              <p className={s.eLabel}>Simu ya pili <em>(hiari)</em></p>
              <label className={s.input}>
                <AppIcon name="phone" size={14} />
                <input type="tel" inputMode="tel" value={simu2} onChange={(e) => setSimu2(e.target.value)} placeholder="07XX XXX XXX" />
              </label>
            </div>
          </div>

          <p className={s.eLabel}>Idara</p>
          <div className={s.eLocked}>{dept}</div>

          {!isElimuJuu && (
            <>
              <p className={s.eLabel}>Kada</p>
              {cadres.length > 0 && cadres.length <= 3 ? (
                <div className={s.eSeg}>
                  {cadres.map((c) => (
                    <button
                      type="button"
                      key={c.code}
                      className={cx(cadreCode === c.code && s.eSegOn)}
                      onClick={() => { setCadreCode(c.code); setMasomo([]); }}
                    >
                      {shortCadre(c.display_name)}
                    </button>
                  ))}
                </div>
              ) : (
                <InlineDropdown
                  icon="kit"
                  value={cadreCode || null}
                  allLabel="Chagua kada"
                  options={cadres.map((c) => ({ value: c.code, label: c.display_name }))}
                  layout="scroll"
                  countLabel="Kada"
                  onChange={(v) => { setCadreCode(v || ""); setMasomo([]); }}
                />
              )}
            </>
          )}

          {showSubjects && subjects.length > 0 && (
            <>
              <p className={s.eLabel}>Masomo <em>(chagua unayofundisha)</em></p>
              <div className={s.chips}>
                {subjects.map((sub) => (
                  <button
                    type="button"
                    key={sub.code}
                    className={cx(s.chip, masomo.includes(sub.code) && s.chipOn)}
                    onClick={() => toggleSubject(sub.code)}
                  >
                    {sub.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </Section>

        <Section title="B. Kituo cha Sasa">
          <p className={s.eLabel}>Mkoa</p>
          <InlineDropdown
            icon="map" value={regionId} allLabel="Chagua mkoa" options={regionOpts} layout="grid3" countLabel="Mikoa"
            onChange={(v) => { setRegionId(v); setDistrictId(null); setFacilityId(null); if (isElimuJuu) setInstitutionName(''); }}
          />
          {isWizara && (
            <>
              <p className={s.eLabel}>Hospitali ya Rufaa</p>
              <InlineDropdown
                icon="school" value={facilityId} allLabel="Chagua hospitali" countLabel="Hospitali"
                options={regionId ? getWizaraHospitalsByRegion(regions.find((r) => String(r.id) === regionId)?.name || '').map((h) => ({ value: h.code, label: h.name })) : []}
                layout="scroll"
                disabled={!regionId} disabledText="Chagua mkoa kwanza"
                onChange={setFacilityId}
              />
            </>
          )}
          {!isElimuJuu && !isWizara && (
            <>
              <p className={s.eLabel}>Wilaya / Halmashauri</p>
              <InlineDropdown
                icon="pin" value={districtId} allLabel="Chagua wilaya" options={districtOpts} layout="grid2" countLabel="Wilaya"
                disabled={!regionId} disabledText="Chagua mkoa kwanza"
                onChange={(v) => { setDistrictId(v); setFacilityId(null); }}
              />
            </>
          )}
          {!isElimuJuu && !isWizara && category !== 'education' && (
            <>
              <p className={s.eLabel}>Kituo / Shule</p>
              <InlineDropdown
                icon="school" value={facilityId} allLabel="Chagua kituo" options={facilityOpts} layout="scroll" countLabel="Vituo"
                disabled={!districtId} disabledText="Chagua wilaya kwanza"
                onChange={setFacilityId}
              />
            </>
          )}
          {isElimuJuu && (
            <>
              <p className={s.eLabel}>Jina la Chuo</p>
              <InlineDropdown
                icon="school"
                value={institutionName || null}
                allLabel="Chagua chuo"
                options={institutionOpts}
                layout="scroll"
                countLabel="Vyuo"
                disabled={!regionId}
                disabledText="Chagua mkoa kwanza"
                onChange={(v) => setInstitutionName(v || '')}
              />
            </>
          )}
        </Section>

        <Section title="C. Ninataka Kwenda">
          {malengo.map((g, i) => (
            <div className={s.eGoal} key={`${g.region_id}-${i}`}>
              <span className={s.eNum}>{i + 1}</span>
              <div className={s.w}>
                <b>{g.region_name}</b>
                {!isElimuJuu && !isWizara && g.district_name && <span>{g.district_name}</span>}
                {isWizara && g.facility_name && <span>{g.facility_name}</span>}
                {isElimuJuu && (g.facility_name || g.institution_name) && <span>{g.facility_name || g.institution_name}</span>}
                {isElimuJuu && !(g.facility_name || g.institution_name) && <span style={{ color: '#9ca3af' }}>Chuo chochote</span>}
              </div>
              <button
                type="button"
                className={s.btnOut}
                onClick={() => {
                  setGRegion(String(g.region_id));
                  if (isWizara) { setGFacilityId(g.facility_id || null); }
                  else { setGDistrict(g.district_id ? String(g.district_id) : null); }
                  setGInstitution(g.facility_name || g.institution_name || null);
                  setGInstitutionCode(g.facility_id || null);
                  setMalengo((x) => x.filter((_, j) => j !== i));
                }}
              >
                <AppIcon name="edit" size={13} /> Badilisha
              </button>
              <button
                type="button"
                className={s.eRemove}
                onClick={() => setMalengo((x) => x.filter((_, j) => j !== i))}
              >
                <AppIcon name="x" size={13} /> Ondoa
              </button>
            </div>
          ))}

          <div className={s.eAdd}>
            <p className={s.eAddTitle}>Ongeza eneo</p>
            <InlineDropdown
              icon="map" value={gRegion} allLabel="Chagua mkoa" options={regionOpts} layout="grid3" countLabel="Mikoa"
              onChange={(v) => { setGRegion(v); setGDistrict(null); setGFacilityId(null); setGInstitution(null); setGInstitutionCode(null); }}
            />
            <div style={{ height: 8 }} />
            {isWizara && (
              <InlineDropdown
                icon="school"
                value={gFacilityId}
                allLabel="Chagua hospitali"
                options={gRegion ? getWizaraHospitalsByRegion(regions.find((r) => String(r.id) === gRegion)?.name || '').map((h) => ({ value: h.code, label: h.name })) : []}
                layout="scroll"
                countLabel="Hospitali"
                disabled={!gRegion}
                disabledText="Chagua mkoa kwanza"
                onChange={setGFacilityId}
              />
            )}
            {!isElimuJuu && !isWizara && (
              <InlineDropdown
                icon="pin" value={gDistrict} allLabel="Wilaya yoyote" options={gDistrictOpts} layout="grid2" countLabel="Wilaya"
                disabled={!gRegion} disabledText="Chagua mkoa kwanza"
                onChange={setGDistrict}
              />
            )}
            {isElimuJuu && (
              <InlineDropdown
                icon="school"
                value={gInstitutionCode}
                allLabel="Chagua chuo (hiari)"
                options={gInstitutionOpts}
                layout="scroll"
                countLabel="Vyuo"
                disabled={!gRegion}
                disabledText="Chagua mkoa kwanza"
                onChange={(v) => {
                  setGInstitutionCode(v);
                  setGInstitution(v ? (gInstitutionOpts.find((o) => o.value === v)?.label || v) : null);
                }}
              />
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
              <button type="button" className={s.btnOut} disabled={!gRegion || (isWizara && !gFacilityId)} onClick={addGoal}>
                <AppIcon name="plus" size={14} sw={2} /> Ongeza
              </button>
            </div>
          </div>
        </Section>

        <Section title="D. Taarifa za Kitaaluma">
          <p className={s.eLabel}>Miaka ya Kazi</p>
          <div className={s.eSeg}>
            {([1, 2, 3] as const).map((y) => (
              <button
                type="button"
                key={y}
                className={cx(yearsOfService === y && s.eSegOn)}
                onClick={() => setYearsOfService(yearsOfService === y ? null : y)}
              >
                {y === 3 ? "3+" : String(y)}
              </button>
            ))}
          </div>

          <div className={s.eGrid}>
            <div>
              <p className={s.eLabel}>Daraja la Mshahara</p>
              {isElimuJuu ? (
                <label className={s.input}>
                  <select value={salaryGrade} onChange={(e) => setSalaryGrade(e.target.value)} style={{ background: "transparent", border: "none", outline: "none", flex: 1 }}>
                    <option value="">-- Chagua daraja --</option>
                    {(ELIMU_JUU_GRADES[category] || []).map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </label>
              ) : isFixedGrade ? (
                <div className={s.eLocked}>{salaryGrade || "—"}</div>
              ) : gradeOpts.length > 0 ? (
                <label className={s.input}>
                  <select value={salaryGrade} onChange={(e) => setSalaryGrade(e.target.value)} style={{ background: "transparent", border: "none", outline: "none", flex: 1 }}>
                    <option value="">-- Chagua ngazi --</option>
                    {gradeOpts.map((g) => (
                      <option key={g.code} value={g.code}>{g.label}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className={s.input}>
                  <input value={salaryGrade} onChange={(e) => setSalaryGrade(e.target.value)} placeholder="Mfano: TGS D" />
                </label>
              )}
            </div>
            <div>
              <p className={s.eLabel}>Kiwango cha Elimu</p>
              <label className={s.input}>
                <select value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)} style={{ background: "transparent", border: "none", outline: "none", flex: 1 }}>
                  <option value="">-- Chagua --</option>
                  {!isElimuJuu && <option value="certificate">Cheti (Certificate)</option>}
                  {!isElimuJuu && <option value="diploma">Stashahada (Diploma)</option>}
                  <option value="degree">Shahada (Degree)</option>
                  <option value="masters">Uzamili (Masters)</option>
                  <option value="phd">Uzamivu (PhD)</option>
                </select>
              </label>
            </div>
          </div>

          {isElimuJuu && (
            <>
              <p className={s.eLabel}>Cheo</p>
              <InlineDropdown
                icon="kit"
                value={cheoOther ? '__other__' : (cheo || null)}
                allLabel="Chagua cheo"
                options={[
                  ...(category === 'tcu'
                    ? TCU_VYEO.map((v) => ({ value: v, label: v }))
                    : cadres.map((c) => ({ value: c.display_name, label: c.display_name }))),
                  { value: '__other__', label: 'Kingine (andika)' },
                ]}
                layout="scroll"
                countLabel="Vyeo"
                onChange={(v) => {
                  if (v === '__other__') { setCheoOther(true); setCheo(''); }
                  else { setCheoOther(false); setCheo(v || ''); }
                }}
              />
              {cheoOther && (
                <label className={s.input} style={{ marginTop: 6 }}>
                  <input value={cheo} onChange={(e) => setCheo(e.target.value)} placeholder="Andika cheo chako" autoComplete="off" />
                </label>
              )}
            </>
          )}

          {isElimuJuu && (
            <div>
              <p className={s.eLabel}>Fani / Utaalamu <em>(hiari)</em></p>
              <label className={s.input}>
                <input value={fani} onChange={(e) => setFani(e.target.value)} placeholder="Mfano: Uhandisi wa Kompyuta" autoComplete="off" />
              </label>
            </div>
          )}

          <p className={s.eLabel}>Hali ya Kubadilishana {savingMatch && <em style={{ fontSize: 10, color: '#6b7280' }}>inaweka...</em>}</p>
          <div className={s.eSeg}>
            {[
              { v: "amepata" as const, l: "✓ Amepata" },
              { v: "hajapata" as const, l: "✗ Hajapata" },
            ].map(({ v, l }) => (
              <button type="button" key={v} className={cx(hasMatch === v && s.eSegOn)}
                disabled={savingMatch}
                onClick={() => autoSaveHasMatch(v)}>{l}</button>
            ))}
          </div>
        </Section>

        <div className={s.eFoot}>
          <button type="button" className={s.btnOut} onClick={() => router.push("/wasifu")}>
            Ghairi
          </button>
          <button type="submit" className={cx(s.pEdit, s.pSaveSolid)} disabled={saving}>
            {saving ? "Inahifadhi..." : "Hifadhi Mabadiliko"}
          </button>
        </div>
      </form>
    </div>
  );
}
