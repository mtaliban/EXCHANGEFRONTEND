'use client';

import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PublicLayout from '@/components/public/PublicLayout';
import s from './reg.module.css';
import {
  checkPhone,
  extractErrorMessage,
  getCadres,
  getDepartments,
  getFacilities,
  getFacilitiesByRegion,
  getRegions,
  getSubjects,
  register,
  type Cadre,
  type Department,
  type Destination,
  type District,
  type Facility,
  type Region,
  type Station,
} from '@/lib/api';
import { getDistrictsByRegion } from '@/lib/tzDistricts';
import { getWizaraHospitalsByRegion } from '@/lib/wizara-hospitals';
import { TCU as TCU_DATA, NACTVET as NACTVET_DATA, VETA as VETA_DATA, getInstByMkoa } from '@/data/institutions';
import { useAuth } from '@/lib/auth';

type Opt = { value: string; label: string; icon?: string; code?: string; aina?: string };

const YEARS: Opt[] = [
  { value: '1', label: 'Mwaka 1' },
  { value: '2', label: 'Miaka 2' },
  { value: '3', label: 'Miaka 3+' },
];

const SECTORS: Opt[] = [
  { value: 'wizara_afya', label: 'Wizara ya Afya', icon: 'medCross' },
  { value: 'tamisemi', label: 'TAMISEMI', icon: 'mapPin' },
];

const EDU_LEVELS: Opt[] = [
  { value: 'Primary', label: 'Msingi', icon: 'abc' },
  { value: 'Secondary', label: 'Sekondari', icon: 'notes' },
  { value: 'LabTech', label: 'Lab Technician', icon: 'lab' },
  { value: 'ElimuYaJuu', label: 'Elimu ya Juu', icon: 'graduation' },
];

const ELIMU_JUU_TYPES: Opt[] = [
  { value: 'tcu', label: 'TCU (Chuo Kikuu)', icon: 'graduation' },
  { value: 'nactvet', label: 'NACTVET (Ufundi)', icon: 'lab' },
  { value: 'veta', label: 'VETA (Ufundi Stadi)', icon: 'notes' },
];

/** Ikoni ya idara kulingana na code yake. */
const DEPT_ICONS: Record<string, string> = {
  health: 'afya',
  education: 'graduation',
  agriculture: 'leaf',
  livestock: 'leaf',
  public_service: 'idBadge',
  utumishi: 'idBadge',
  umma: 'idBadge',
  kilimo: 'leaf',
};

/** Namba ya simu: tarakimu 10 kuanzia 0, au +255/255 na tarakimu 9. */
/** Maneno madogo yanayobaki chini katikati ya jina la kada. */
const SMALL_WORDS = new Set(['ya', 'na', 'wa', 'za', 'la', 'kwa', 'cha', 'vya', 'au']);

/** "IDARA YA UTAWALA(VEO)" → "Idara ya Utawala" – kifupi kinaonekana kwenye beji. */
function prettyCadreName(name: string): string {
  const base = name.replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (!base || base !== base.toUpperCase()) return base || name;
  return base
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

// ── Elimu ya Juu: Institutions (filtered by mkoa at runtime) ──────────
function getInstOpts(cat: string, mkoa: string): Opt[] {
  const full = cat === 'tcu' ? TCU_DATA : cat === 'nactvet' ? NACTVET_DATA : VETA_DATA;
  const list = mkoa ? getInstByMkoa(full, mkoa) : full;
  return list.map((i) => ({ value: i.code, label: i.name }));
}
function getInstitutionLabel(code: string, cat: string): string {
  const full = cat === 'tcu' ? TCU_DATA : cat === 'nactvet' ? NACTVET_DATA : VETA_DATA;
  return full.find((i) => i.code === code)?.name || code;
}

// ── Elimu ya Juu: Education levels by category ──────────────────────
const TCU_ELIMU_OPTS: Opt[] = [
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
  { value: 'phd', label: 'Uzamivu (PhD)' },
];
const NACTVET_ELIMU_OPTS: Opt[] = [
  { value: 'diploma',  label: 'Stashahada (Diploma)' },
  { value: 'degree',   label: 'Shahada (Degree)' },
  { value: 'masters',  label: 'Uzamili (Masters)' },
  { value: 'phd',      label: 'Uzamivu (PhD)' },
];
const VETA_ELIMU_OPTS: Opt[] = [
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
  { value: 'phd', label: 'Uzamivu (PhD)' },
];
const LABTECH_ELIMU_OPTS: Opt[] = [
  { value: 'certificate', label: 'Cheti (Certificate)' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
];

// ── Salary grades by category ────────────────────────────────────────
const PUTS_GRADES: Opt[] = [1,2,3,4,5,6].map(n => ({ value: `PUTS ${n}`, label: `PUTS ${n}` }));
const PHTS_PTSS_GRADES: Opt[] = [
  { value: 'PHTS 1', label: 'PHTS 1' }, { value: 'PHTS 2', label: 'PHTS 2' }, { value: 'PHTS 3', label: 'PHTS 3' },
  { value: 'PTSS 1', label: 'PTSS 1' }, { value: 'PTSS 2', label: 'PTSS 2' },
];
const VTS_GRADES: Opt[] = [2,3,4,5,6,7,8].map(n => ({ value: `VTS ${n}`, label: `VTS ${n}` }));
const TGS_GRADES: Opt[] = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'].map(g => ({ value: `TGS ${g}`, label: `TGS ${g}` }));
const TGHS_GRADES: Opt[] = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'].map(g => ({ value: `TGHS ${g}`, label: `TGHS ${g}` }));
const GENERAL_ELIMU_OPTS: Opt[] = [
  { value: 'certificate', label: 'Cheti (Certificate)' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
];
const SEKONDARI_ELIMU_OPTS: Opt[] = [
  { value: 'certificate', label: 'Cheti (Certificate)' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
  { value: 'phd', label: 'Uzamivu (PhD)' },
];

// ── TGTS (Education teachers) ────────────────────────────────────────
const TGTS_GRADES: Opt[] = ['A','B','C','D','E','F','G','H'].map(g => ({ value: `TGTS ${g}`, label: `TGTS ${g}` }));
function sliceTGTSOpts(_level: string): Opt[] {
  return TGTS_GRADES;
}

// ── Health elimu opts (certificate → specialist) ─────────────────────
const HEALTH_ELIMU_OPTS: Opt[] = [
  { value: 'certificate', label: 'Cheti (Certificate)' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
  { value: 'phd', label: 'Uzamivu (PhD)' },
  { value: 'md', label: 'MD (Daktari)' },
  { value: 'specialist', label: 'Specialist' },
];

// ── Kilimo: elimu na ngazi ────────────────────────────────────────────
const KILIMO_HIGH_CADRES = new Set(['BVM', 'MHANDISI_KILIMO']);
const KILIMO_ELIMU_HIGH_OPTS: Opt[] = [
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
  { value: 'phd', label: 'Uzamivu (PhD)' },
];
const KILIMO_ELIMU_ALL_OPTS: Opt[] = [
  { value: 'certificate', label: 'Cheti (Certificate)' },
  { value: 'diploma', label: 'Stashahada (Diploma)' },
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
  { value: 'phd', label: 'Uzamivu (PhD)' },
];
function getKilimoElimuOpts(code: string): Opt[] {
  return KILIMO_HIGH_CADRES.has(code) ? KILIMO_ELIMU_HIGH_OPTS : KILIMO_ELIMU_ALL_OPTS;
}
function getKilimoTgsGrades(_level: string): Opt[] {
  return TGS_GRADES;
}

function getLabTechTgsGrades(_level: string): Opt[] {
  return TGS_GRADES;
}

function getUmmaTgsGrades(_cadreCode: string, _level: string): Opt[] {
  return TGS_GRADES;
}

function getDeptDesc(code: string, name: string): string {
  const t = `${code} ${name}`.toLowerCase();
  if (/health|afya/.test(t)) return 'Wizara ya Afya na TAMISEMI — madaktari, wauguzi, maabara';
  if (/educ|elimu/.test(t)) return 'Walimu wa Msingi, Sekondari, Lab Technician na Vyuo';
  if (/kilimo|agric|livestock|mifugo/i.test(t)) return 'Afisa Kilimo, Afisa Mifugo, Afisa Uvuvi, Afisa Ushirika';
  if (/public|umma|utumishi/i.test(t)) return 'VEO, WEO, MEO, HRO, AO, Mhasibu na wengine';
  return '';
}

// ── Cheo (title) by category ─────────────────────────────────────────
const TCU_CHEO_OPTS: Opt[] = [
  { value: 'Tutorial Assistant', label: 'Tutorial Assistant' },
  { value: 'Assistant Lecturer', label: 'Assistant Lecturer' },
  { value: 'Lecturer', label: 'Lecturer' },
  { value: 'Senior Lecturer', label: 'Senior Lecturer' },
  { value: 'Associate Professor', label: 'Associate Professor' },
  { value: 'Professor', label: 'Professor' },
];
const TCU_CHEO_NGAZI: { cheo: string; ngazi: string }[] = [
  { cheo: 'Tutorial Assistant',   ngazi: 'PUTS 1' },
  { cheo: 'Assistant Lecturer',   ngazi: 'PUTS 2' },
  { cheo: 'Lecturer',             ngazi: 'PUTS 3' },
  { cheo: 'Senior Lecturer',      ngazi: 'PUTS 4' },
  { cheo: 'Associate Professor',  ngazi: 'PUTS 5' },
  { cheo: 'Professor',            ngazi: 'PUTS 6' },
];
const NACTVET_CHEO_GROUPS: { label: string; items: { value: string; label: string; ngazi: string }[] }[] = [
  {
    label: 'Wahadhiri',
    items: [
      { value: 'Tutorial Assistant',     label: 'Tutorial Assistant',     ngazi: 'PHTS 1' },
      { value: 'Assistant Lecturer',     label: 'Assistant Lecturer',     ngazi: 'PHTS 2' },
      { value: 'Lecturer',               label: 'Lecturer',               ngazi: 'PHTS 3' },
      { value: 'Senior Lecturer',        label: 'Senior Lecturer',        ngazi: 'PHTS 4' },
      { value: 'Associate Professor',    label: 'Associate Professor',    ngazi: 'PHTS 5' },
      { value: 'Professor',              label: 'Professor',              ngazi: 'PHTS 6' },
    ],
  },
  {
    label: 'Tutor / Instructor',
    items: [
      { value: 'Assistant Tutor / Instructor II',  label: 'Assistant Tutor / Instructor II',  ngazi: 'PTSS 1' },
      { value: 'Assistant Tutor / Instructor I',   label: 'Assistant Tutor / Instructor I',   ngazi: 'PTSS 2' },
      { value: 'Tutor / Instructor II',            label: 'Tutor / Instructor II',            ngazi: 'PTSS 3' },
      { value: 'Tutor / Instructor I',             label: 'Tutor / Instructor I',             ngazi: 'PTSS 4' },
      { value: 'Senior Tutor / Instructor',        label: 'Senior Tutor / Instructor',        ngazi: 'PTSS 5' },
      { value: 'Principal Tutor / Instructor II',  label: 'Principal Tutor / Instructor II',  ngazi: 'PTSS 6' },
      { value: 'Principal Tutor / Instructor I',   label: 'Principal Tutor / Instructor I',   ngazi: 'PTSS 7' },
    ],
  },
  {
    label: 'Chuo cha Ualimu',
    items: [
      { value: 'Tutor II',       label: 'Tutor II',       ngazi: 'TGTS D' },
      { value: 'Tutor I',        label: 'Tutor I',        ngazi: 'TGTS E' },
      { value: 'Senior Tutor',   label: 'Senior Tutor',   ngazi: 'TGTS F' },
      { value: 'Principal Tutor',label: 'Principal Tutor',ngazi: 'TGTS G' },
    ],
  },
];

const NACTVET_CHEO_FLAT: { cheo: string; label: string; ngazi: string }[] = [
  ...NACTVET_CHEO_GROUPS[0].items.map((i) => ({ cheo: i.value, label: i.label, ngazi: i.ngazi })),
  ...NACTVET_CHEO_GROUPS[1].items.map((i) => ({ cheo: i.value, label: i.label, ngazi: i.ngazi })),
  ...NACTVET_CHEO_GROUPS[2].items.map((i) => ({ cheo: i.value, label: `${i.label} (Chuo cha Ualimu)`, ngazi: i.ngazi })),
];

function nactvetAutoNgazi(cheoVal: string): string {
  for (const g of NACTVET_CHEO_GROUPS) {
    const found = g.items.find((i) => i.value === cheoVal);
    if (found) return found.ngazi;
  }
  return '';
}

function nactvetNgaziOpts(cheoVal: string): Opt[] {
  for (const g of NACTVET_CHEO_GROUPS) {
    if (g.items.some((i) => i.value === cheoVal)) {
      return g.items.map((i) => ({ value: i.ngazi, label: i.ngazi }));
    }
  }
  return [];
}
const VETA_CHEO_FLAT: { cheo: string; ngazi: string }[] = [
  { cheo: 'Assistant Vocational Teacher II', ngazi: 'VTS 2' },
  { cheo: 'Assistant Vocational Teacher I',  ngazi: 'VTS 3' },
  { cheo: 'Vocational Teacher II',           ngazi: 'VTS 4' },
  { cheo: 'Vocational Teacher I',            ngazi: 'VTS 5' },
  { cheo: 'Senior Vocational Teacher',       ngazi: 'VTS 6' },
  { cheo: 'Principal Vocational Teacher II', ngazi: 'VTS 7' },
  { cheo: 'Principal Vocational Teacher I',  ngazi: 'VTS 8' },
];

function getElimuOpts(cat: string, labTech: boolean): Opt[] {
  if (labTech) return LABTECH_ELIMU_OPTS;
  if (cat === 'tcu') return TCU_ELIMU_OPTS;
  if (cat === 'nactvet') return NACTVET_ELIMU_OPTS;
  if (cat === 'veta') return VETA_ELIMU_OPTS;
  return LABTECH_ELIMU_OPTS;
}
function getGradeOpts(cat: string): Opt[] {
  if (cat === 'tcu') return PUTS_GRADES;
  if (cat === 'nactvet') return PHTS_PTSS_GRADES;
  if (cat === 'veta') return VTS_GRADES;
  return TGS_GRADES;
}
function getCheoOpts(cat: string): Opt[] {
  if (cat === 'tcu') return TCU_CHEO_OPTS;
  if (cat === 'nactvet') return NACTVET_CHEO_GROUPS.flatMap((g) => g.items);
  if (cat === 'veta') return VETA_CHEO_FLAT.map((r) => ({ value: r.cheo, label: r.cheo }));
  return [];
}

const PHONE_RE = /^(\+?255|0)\d{9}$/;
const clean = (v: string) => v.replace(/[\s-]/g, '');
const facId = (f: Facility) => String(f.id ?? f.code ?? '');

type CheckState = 'idle' | 'checking' | 'available' | 'taken';
const CHECK_DEBOUNCE_MS = 400;

type DestEntry = {
  regionId: number | '';
  anyDistrict: boolean;
  districtIds: number[];
  facilityIds: string[];
};

const emptyDest = (): DestEntry => ({ regionId: '', anyDistrict: false, districtIds: [], facilityIds: [] });

export default function RegisterContent() {
  const router = useRouter();
  const setAuth = useAuth((st) => st.setAuth);

  const [step, setStep] = useState(1);

  // Hatua 1
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [primaryCheck, setPrimaryCheck] = useState<CheckState>('idle');
  const [altCheck, setAltCheck] = useState<CheckState>('idle');
  const primaryReq = useRef(0);
  const altReq = useRef(0);

  // Hatua 2
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [category, setCategory] = useState('');
  const [sector, setSector] = useState('');
  const [educationLevel, setEducationLevel] = useState<'Primary' | 'Secondary' | 'LabTech' | 'ElimuYaJuu' | ''>('');
  const [elimuJuuType, setElimuJuuType] = useState<'tcu' | 'nactvet' | 'veta' | ''>('');

  // Hatua 3
  const [cadres, setCadres] = useState<Cadre[]>([]);
  /** Kada za Umma: zinaletwa ukurasa ukifunguka, si wakati wa kubonyeza idara. */
  const [ummaCadres, setUmmaCadres] = useState<Cadre[]>([]);
  const [loadingCadres, setLoadingCadres] = useState(false);
  const [cadreCode, setCadreCode] = useState('');
  const [subjects, setSubjects] = useState<{ code: string; name: string }[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  // Hatua 4
  const [regions, setRegions] = useState<Region[]>([]);
  const [curRegion, setCurRegion] = useState<number | ''>('');
  const [curDistrict, setCurDistrict] = useState<number | ''>('');
  const [curFacility, setCurFacility] = useState('');
  const [curDistricts, setCurDistricts] = useState<District[]>([]);
  const [curFacilities, setCurFacilities] = useState<Facility[]>([]);
  const [loadingFacilities, setLoadingFacilities] = useState(false);
  /** Shule/kituo/ofisi ni hiari: orodha imefungwa mpaka mtumiaji abonyeze. */
  const [curThirdOpen, setCurThirdOpen] = useState(false);

  // Hatua 5
  const [dests, setDests] = useState<DestEntry[]>([emptyDest()]);
  const [editIdx, setEditIdx] = useState<number | null>(null);
  /** Wilaya/shule za lengo zinafunguka; zikichaguliwa hujifunga kuwa kadi. */
  const [distOpen, setDistOpen] = useState(true);
  const [thirdOpen, setThirdOpen] = useState(false);
  const [destDistricts, setDestDistricts] = useState<Record<number, District[]>>({});
  const [destFacilities, setDestFacilities] = useState<Record<string, Facility[]>>({});
  const [years, setYears] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [deptError, setDeptError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Elimu ya Juu / Lab Tech
  const [fani, setFani] = useState('');
  const [educationLevelFull, setEducationLevelFull] = useState('');
  const [salaryGrade, setSalaryGrade] = useState('');
  const [cheo, setCheo] = useState('');
  const [institutionId, setInstitutionId] = useState('');

  // New UI state
  const [emptyErrs, setEmptyErrs] = useState(false);
  type RegModal = { kind: 'phoneInvalid' } | { kind: 'phoneTaken' } | { kind: 'kituoConfirm'; name: string } | { kind: 'lengoAdded'; name: string } | { kind: 'validasi'; msg: string };
  const [regModal, setRegModal] = useState<RegModal | null>(null);
  const [mkSearch, setMkSearch] = useState('');
  const [hospSearch, setHospSearch] = useState('');
  const [kadaSearch, setKadaSearch] = useState('');
  const [subjectSearch, setSubjectSearch] = useState('');
  const [newLengoRegion, setNewLengoRegion] = useState<number | ''>('');
  const [newLengoHospitals, setNewLengoHospitals] = useState<Facility[]>([]);
  const [newLengoHospSearch, setNewLengoHospSearch] = useState('');

  const isHealth = category === 'health';
  const isWizara = isHealth && sector === 'wizara_afya';
  const isEducation = category === 'education';
  /* Kilimo na Ufugaji haina hatua ya Kada. Code inaweza kuwa "kilimo",
   * "agriculture" n.k., kwa hiyo tunakagua code na jina pamoja. */
  const KILIMO_RE = /kilimo|agric|livestock|mifugo/i;
  const isKilimo = !!category && KILIMO_RE.test(`${category} ${departments.find((d) => d.code === category)?.name ?? ''}`);
  /* Watumishi wa Umma: kada inachaguliwa ndani ya Hatua 2, kwa hiyo hatua ni 4 tu. */
  const UMMA_RE = /public|umma|utumishi/i;
  const isUmma = !!category && UMMA_RE.test(`${category} ${departments.find((d) => d.code === category)?.name ?? ''}`);
  const isElimuJuuSelected = isEducation && educationLevel === 'ElimuYaJuu';
  const isTCU = isElimuJuuSelected && elimuJuuType === 'tcu';
  const isNACTVET = isElimuJuuSelected && elimuJuuType === 'nactvet';
  const isVETA = isElimuJuuSelected && elimuJuuType === 'veta';
  const isElimuJuu = isTCU || isNACTVET || isVETA;
  /** Aina halisi ya idara — kwa Elimu ya Juu inatumia elimuJuuType badala ya category */
  const effectiveCat = isElimuJuu ? elimuJuuType : category;
  const isLabTech = isEducation && educationLevel === 'LabTech';
  const isMsingi = isEducation && educationLevel === 'Primary';
  const isSekondari = isEducation && educationLevel === 'Secondary';

  /** Hatua zinazotumika kwa idara iliyochaguliwa. */
  const flow = useMemo(() => {
    if (isElimuJuu) return ['utambulisho', 'idara', 'fani', 'elimu', 'ngazi_cheo', 'kituo', 'lengo'];
    if (isLabTech)  return ['utambulisho', 'idara', 'elimu', 'ngazi', 'kituo', 'lengo'];
    if (isMsingi)   return ['utambulisho', 'idara', 'edu_elimu', 'edu_ngazi', 'kituo', 'lengo'];
    if (isSekondari) return ['utambulisho', 'idara', 'edu_elimu', 'edu_ngazi', 'kada', 'kituo', 'lengo'];
    if (isKilimo)   return ['utambulisho', 'idara', 'kada', 'kilimo_elimu', 'kilimo_ngazi', 'kituo', 'kilimo_lengo'];
    if (isHealth)   return ['utambulisho', 'idara', 'kada', 'afya_elimu', 'afya_ngazi', 'kituo', 'lengo'];
    if (isUmma)    return ['utambulisho', 'idara', 'kada', 'umma_elimu', 'umma_ngazi', 'kituo', 'lengo'];
    return ['utambulisho', 'idara', 'kada', 'elimu_ngazi', 'kituo', 'lengo'];
  }, [isElimuJuu, isLabTech, isMsingi, isSekondari, isKilimo, isHealth, isUmma]);
  const cur = flow[step - 1] ?? 'utambulisho';
  const last = step === flow.length;

  const STEP_TITLES: Record<string, string> = {
    utambulisho: 'Utambulisho Wako',
    idara: 'Idara Yako',
    kada: isEducation ? 'Masomo Yako' : 'Kada Yako',
    fani: 'Fani / Utaalamu Wako',
    elimu: 'Kiwango cha Elimu',
    ngazi_cheo: 'Cheo na Ngazi ya Mshahara',
    ngazi: 'Ngazi ya Mshahara',
    elimu_ngazi: 'Elimu na Ngazi ya Mshahara',
    edu_elimu: 'Elimu Yako',
    edu_ngazi: 'Ngazi ya Mshahara',
    afya_elimu: 'Elimu Yako',
    afya_ngazi: 'Ngazi ya Mshahara',
    umma_elimu: 'Elimu Yako',
    umma_ngazi: 'Ngazi ya Mshahara',
    kilimo_elimu: 'Elimu Yako',
    kilimo_ngazi: 'Ngazi ya Mshahara',
    kilimo_lengo: 'Unakotaka Kwenda',
    miaka: 'Miaka ya Kazi',
    kituo: 'Kituo Chako cha Sasa',
    lengo: 'Unakotaka Kwenda',
  };

  const STEP_LABELS = isElimuJuu
    ? ['Utambulisho', 'Idara', 'Fani', 'Elimu', 'Cheo', 'Kituo', 'Lengo']
    : isLabTech
      ? ['Utambulisho', 'Idara', 'Elimu', 'Ngazi', 'Kituo', 'Lengo']
      : isMsingi
        ? ['Utambulisho', 'Idara', 'Elimu', 'Ngazi', 'Kituo', 'Lengo']
        : isSekondari
          ? ['Utambulisho', 'Idara', 'Elimu', 'Ngazi', 'Masomo', 'Kituo', 'Lengo']
          : isKilimo
            ? ['Utambulisho', 'Idara', 'Kada', 'Elimu', 'Ngazi', 'Kituo', 'Lengo']
            : isHealth
              ? ['Utambulisho', 'Idara', 'Kada', 'Elimu', 'Ngazi', 'Kituo', 'Lengo']
              : isUmma
                ? ['Utambulisho', 'Idara', 'Kada', 'Elimu', 'Ngazi', 'Kituo', 'Lengo']
                : ['Utambulisho', 'Idara', 'Kada', 'Elimu/Ngazi', 'Kituo', 'Lengo'];

  const cadre = cadres.find((c) => c.code === cadreCode);
  const needsSubjects = isEducation
    ? isSekondari
    : !!cadre && (cadre.requires_subjects || cadre.level === 'Primary' || cadre.level === 'Secondary');
  const subjectLevel: 'Primary' | 'Secondary' | undefined = isEducation
    ? (educationLevel === 'Primary' || educationLevel === 'Secondary') ? educationLevel : undefined
    : cadre?.level === 'Primary'
      ? 'Primary'
      : cadre?.level === 'Secondary'
        ? 'Secondary'
        : undefined;

  // Vitendea kazi vya mahali
  const needDistrict = !isWizara;
  const showFacility = isWizara;
  const third = useMemo(() => {
    if (!showFacility) return null;
    if (isWizara) {
      return { chip: 'Hospitali ya Rufaa', icon: 'hospital', chagua: 'Chagua Hospitali ya Rufaa', yako: 'Hospitali Yako', tafuta: 'Tafuta hospitali...', lazima: true, neno: 'hospitali' };
    }
    if (isHealth) {
      return { chip: 'Kituo', icon: 'hospital', chagua: 'Chagua Kituo cha Afya', yako: 'Kituo Chako', tafuta: 'Tafuta kituo...', lazima: false, neno: 'kituo' };
    }
    return { chip: 'Shule', icon: 'school', chagua: 'Chagua Shule Yako', yako: 'Shule Yako', tafuta: 'Tafuta shule...', lazima: false, neno: 'shule' };
  }, [showFacility, isWizara, isHealth]);

  /* ── Idara + mikoa (mara moja) ── */
  useEffect(() => {
    getDepartments(true)
      .then((list) => setDepartments(list.filter((d) => d.status !== 'disabled')))
      .catch(() => setDeptError('Imeshindikana kupata orodha ya idara. Jaribu tena.'))
      .finally(() => setLoadingDepts(false));
    getRegions(true).then(setRegions).catch(() => {});
  }, []);

  /* ── Kada za Umma: huletwa mara moja ukurasa ukifunguka ── */
  const ummaDept = departments.find((d) => UMMA_RE.test(`${d.code} ${d.name}`));
  useEffect(() => {
    if (!ummaDept) return;
    let alive = true;
    getCadres(ummaDept.code, undefined, true)
      .then((list) => {
        if (!alive) return;
        // VEO → MEO → WEO kwanza, wengine kwa alfabeti
        const TOP = ['VEO', 'MEO', 'WEO'];
        const sorted = [
          ...TOP.map((c) => list.find((x) => x.code === c)).filter(Boolean) as typeof list,
          ...list.filter((x) => !TOP.includes(x.code)).sort((a, b) => a.display_name.localeCompare(b.display_name)),
        ];
        setUmmaCadres(sorted);
      })
      .catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ummaDept?.code]);

  /* ── Kada: hubadilika idara au sekta inapobadilika ── */
  useEffect(() => {
    if (!category) { setCadres([]); return; }
    setCadreCode('');
    setSelectedSubjects([]);
    /* Umma: kada ziko tayari – zinaonyeshwa papo hapo, bila spinner */
    if (isUmma) return;
    /* Elimu ya Juu: cheo kinatoka kwenye orodha iliyoandikwa, si API */
    if (isElimuJuuSelected) { setCadres([]); setLoadingCadres(false); return; }
    let alive = true;
    setLoadingCadres(true);
    getCadres(category, sector || undefined, true)
      .then((list) => { if (alive) setCadres(list); })
      .catch(() => { if (alive) setCadres([]); })
      .finally(() => { if (alive) setLoadingCadres(false); });
    return () => { alive = false; };
  }, [category, sector, isUmma, isElimuJuuSelected]);

  /* ── Umma: tawi linatumia kada zilizoletwa tayari ── */
  useEffect(() => {
    if (!isUmma) return;
    setLoadingCadres(false);
    setCadres(ummaCadres);
  }, [isUmma, ummaCadres]);

  /* ── Elimu: ngazi (Msingi/Sekondari) → kada inayolingana ── */
  useEffect(() => {
    if (!isEducation || !educationLevel || cadres.length === 0) return;
    const match = cadres.find((c) => c.level === educationLevel && c.code !== 'LAB_TECH_SCHOOL');
    if (match && match.code !== cadreCode) setCadreCode(match.code);
  }, [isEducation, educationLevel, cadres, cadreCode]);

  /* ── Masomo ya kada iliyochaguliwa ── */
  useEffect(() => {
    if (!needsSubjects) { setSubjects([]); return; }
    let alive = true;
    getSubjects(subjectLevel, true)
      .then((list) => { if (alive) setSubjects(list); })
      .catch(() => { if (alive) setSubjects([]); });
    return () => { alive = false; };
  }, [needsSubjects, subjectLevel]);

  /* ── Wilaya za kituo cha sasa ── */
  useEffect(() => {
    setCurDistrict('');
    setCurFacility('');
    if (!curRegion || isWizara) { setCurDistricts([]); return; }
    setCurDistricts(getDistrictsByRegion(Number(curRegion)) as District[]);
  }, [curRegion, isWizara]);

  /* ── Vituo vya kituo cha sasa ── */
  useEffect(() => {
    setCurFacility('');
    if (!showFacility) { setCurFacilities([]); return; }
    let alive = true;
    setLoadingFacilities(true);
    const done = () => { if (alive) setLoadingFacilities(false); };
    if (isWizara) {
      if (!curRegion) { setCurFacilities([]); done(); return; }
      const regionObj = regions.find((r) => r.id === Number(curRegion));
      const hospList = regionObj ? getWizaraHospitalsByRegion(regionObj.name) : [];
      const list = hospList.map((h) => ({ code: h.code, name: h.name, district: h.wilaya, district_id: null, type: h.type } as unknown as Facility));
      if (alive) setCurFacilities(list);
      done();
    } else {
      if (!curDistrict) { setCurFacilities([]); done(); return; }
      getFacilities(Number(curDistrict), category as 'health' | 'education', subjectLevel)
        .then((list) => { if (alive) setCurFacilities(list); })
        .catch(() => { if (alive) setCurFacilities([]); })
        .finally(done);
    }
    return () => { alive = false; };
  }, [curRegion, curDistrict, isWizara, showFacility, category, subjectLevel, regions]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Wilaya za mikoa ya lengo — static, bila API ── */
  useEffect(() => {
    const updates: Record<number, District[]> = {};
    dests.forEach((d) => {
      const rid = Number(d.regionId);
      if (!rid || destDistricts[rid]) return;
      updates[rid] = getDistrictsByRegion(rid) as District[];
    });
    if (Object.keys(updates).length > 0) {
      setDestDistricts((m) => ({ ...m, ...updates }));
    }
  }, [dests]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Vituo vya mikoa/wilaya za lengo ── */
  useEffect(() => {
    if (!showFacility) return;
    dests.forEach((d) => {
      const rid = Number(d.regionId);
      if (!rid) return;
      const key = isWizara || d.anyDistrict || d.districtIds.length !== 1
        ? `r:${rid}`
        : `d:${d.districtIds[0]}`;
      if (destFacilities[key]) return;
      if (isWizara) {
        const regionObj = regions.find((r) => r.id === rid);
        const hospList = regionObj ? getWizaraHospitalsByRegion(regionObj.name) : [];
        const list = hospList.map((h) => ({ code: h.code, name: h.name, district: h.wilaya, district_id: null, type: h.type } as unknown as Facility));
        setDestFacilities((m) => ({ ...m, [key]: list }));
      } else {
        const load = key.startsWith('r:')
          ? getFacilitiesByRegion(rid, category as 'health' | 'education')
          : getFacilities(Number(key.slice(2)), category as 'health' | 'education', subjectLevel);
        load
          .then((list) => setDestFacilities((m) => ({ ...m, [key]: list })))
          .catch(() => {});
      }
    });
  }, [dests, destFacilities, isWizara, showFacility, category, subjectLevel, regions]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Ukaguzi wa namba ya kwanza ── */
  useEffect(() => {
    const c = clean(phone);
    if (!PHONE_RE.test(c)) { primaryReq.current++; setPrimaryCheck('idle'); return; }
    const id = ++primaryReq.current;
    setPrimaryCheck('checking');
    const timer = setTimeout(() => {
      checkPhone(c)
        .then((r) => { if (id === primaryReq.current) setPrimaryCheck(r.available ? 'available' : 'taken'); })
        .catch(() => { if (id === primaryReq.current) setPrimaryCheck('idle'); });
    }, CHECK_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [phone]);

  /* ── Ukaguzi wa WhatsApp ── */
  useEffect(() => {
    const c = clean(whatsapp);
    if (!PHONE_RE.test(c)) { altReq.current++; setAltCheck('idle'); return; }
    const id = ++altReq.current;
    setAltCheck('checking');
    const timer = setTimeout(() => {
      checkPhone(c)
        .then((r) => { if (id === altReq.current) setAltCheck(r.available ? 'available' : 'taken'); })
        .catch(() => { if (id === altReq.current) setAltCheck('idle'); });
    }, CHECK_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [whatsapp]);

  /* ── Namba imetumiwa: onyesha modal mara moja ── */
  useEffect(() => {
    if (primaryCheck === 'taken') setRegModal({ kind: 'phoneTaken' });
  }, [primaryCheck]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Hospitali za mkoa unaongezwa kwenye lengo ── */
  useEffect(() => {
    if (!newLengoRegion || !isWizara) { setNewLengoHospitals([]); return; }
    const regionObj = regions.find((r) => r.id === Number(newLengoRegion));
    const hospList = regionObj ? getWizaraHospitalsByRegion(regionObj.name) : [];
    setNewLengoHospitals(hospList.map((h) => ({ code: h.code, name: h.name, district: h.wilaya, district_id: null } as unknown as Facility)));
  }, [newLengoRegion, isWizara, regions]);

  const nameMsg = (v: string) => {
    const c = v.trim();
    return c.length < 3 ? 'Andika jina lako kamili' : null;
  };
  const phoneMsg = (v: string, neno = 'namba ya simu') => {
    const c = clean(v);
    if (!c) return `Andika ${neno}`;
    return PHONE_RE.test(c) ? null : 'Namba si sahihi';
  };

  const nameError = nameMsg(fullName);
  const phoneError = phoneMsg(phone);
  const altError = phoneMsg(whatsapp, 'namba ya WhatsApp');

  /** Kosa la Hatua 2: idara, tawi au kada ya Umma. */
  const idaraErr = (): string | null => {
    if (!category) return 'Chagua idara yako';
    if (isHealth && !sector) return 'Chagua Wizara au TAMISEMI';
    if (isEducation && !educationLevel) return 'Chagua aina ya elimu';
    if (isElimuJuuSelected && !elimuJuuType) return 'Chagua aina ya chuo (TCU / NACTVET / VETA)';
    return null;
  };

  const deptOptions: Opt[] = useMemo(
    () =>
      departments
        .filter((d) => !['tcu', 'nactvet', 'veta'].includes(d.code))
        .map((d) => {
          const t = `${d.code} ${d.name}`.toLowerCase();
          const kilimo = KILIMO_RE.test(t);
          const icon = kilimo
            ? 'leaf'
            : /health|afya/.test(t)
              ? 'afya'
              : /educ|elimu/.test(t)
                ? 'graduation'
                : /public|umma|utumishi/.test(t)
                  ? 'idBadge'
                  : DEPT_ICONS[d.code] || 'building';
          return { value: d.code, label: kilimo ? 'Kilimo, Ufugaji na Uvuvi' : d.name, icon };
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [departments],
  );
  const regionOptions: Opt[] = useMemo(
    () => regions.map((r) => ({ value: String(r.id), label: r.name })),
    [regions],
  );

  // Kwa Elimu ya Juu: onyesha mikoa yenye vyuo tu (si mikoa yote 30)
  const elimuJuuRegionOptions: Opt[] = useMemo(() => {
    const full = effectiveCat === 'tcu' ? TCU_DATA : effectiveCat === 'nactvet' ? NACTVET_DATA : VETA_DATA;
    const mikoa = new Set(full.map((i) => i.mkoa.toLowerCase()));
    return regions
      .filter((r) => mikoa.has(r.name.toLowerCase()))
      .map((r) => ({ value: String(r.id), label: r.name }));
  }, [effectiveCat, regions]);
  const districtOptions: Opt[] = useMemo(
    () => curDistricts.map((d) => ({ value: String(d.id), label: d.name })),
    [curDistricts],
  );
  const cadreOptions: Opt[] = useMemo(
    () => cadres.map((c) => ({ value: c.code, label: prettyCadreName(c.display_name), code: c.code })),
    [cadres],
  );

  const regionName = (id: number | '') => regions.find((r) => r.id === Number(id))?.name || '';
  const deptName = deptOptions.find((d) => d.value === category)?.label || '';
  const groupLabel = isHealth ? 'Afya' : category === 'public_service' ? 'Umma' : deptName;

  const branchOf: Record<string, Opt[]> = {};
  if (isHealth) branchOf[category] = SECTORS;
  if (isEducation) branchOf[category] = EDU_LEVELS;
  const branchValue = isHealth ? sector || null : isEducation ? educationLevel || null : null;

  const thirdOptions = (list: Facility[]): Opt[] =>
    list.map((f) => ({
      value: facId(f),
      label: f.name,
      aina: isEducation ? undefined : f.type || f.type_category || f.level,
    }));

  const destComplete = (d: DestEntry) => {
    if (!d.regionId) return false;
    if (isElimuJuu || isWizara) return d.facilityIds.length > 0;
    return d.anyDistrict || d.districtIds.length > 0;
  };

  const canNext = useMemo(() => {
    switch (cur) {
      case 'utambulisho':
        return !nameError && !phoneError && !altError && primaryCheck !== 'taken' && altCheck !== 'taken';
      case 'idara':
        if (!category || (isHealth && !sector) || (isEducation && !educationLevel)) return false;
        if (isElimuJuuSelected && !elimuJuuType) return false;
        return true;
      case 'kada':
        if (isEducation) return selectedSubjects.length === 2;
        return cadres.length === 0 ? true : !!cadreCode;
      case 'fani':
        return fani.trim().length >= 2;
      case 'elimu':
        return !!educationLevelFull;
      case 'ngazi_cheo':
        return !!salaryGrade && !!cheo;
      case 'ngazi':
        return !!salaryGrade;
      case 'elimu_ngazi':
        return !!educationLevelFull && !!salaryGrade;
      case 'edu_elimu':
      case 'afya_elimu':
      case 'umma_elimu':
      case 'kilimo_elimu':
        return !!educationLevelFull;
      case 'edu_ngazi':
      case 'afya_ngazi':
      case 'umma_ngazi':
      case 'kilimo_ngazi':
        return !!salaryGrade;
      case 'kilimo_lengo': {
        const filled = dests.filter((d) => d.regionId);
        if (!filled.length || !filled.every((d) => d.districtIds.length > 0 || d.anyDistrict)) return false;
        if (last && !years) return false;
        return true;
      }
      case 'miaka':
        return true;
      case 'kituo':
        if (!curRegion) return false;
        if (isElimuJuu) {
          return !!institutionId;
        }
        return isWizara ? !!curFacility : !!curDistrict;
      case 'lengo':
        if (last && !years) return false;
        return dests.length > 0 && dests.every(destComplete);
      default:
        return false;
    }
  }, [
    cur, last, nameError, phoneError, altError, primaryCheck, altCheck, category, isHealth, sector,
    isEducation, educationLevel, isElimuJuuSelected, elimuJuuType, isUmma, selectedSubjects.length,
    cadres.length, cadreCode, curRegion, isWizara, curFacility, curDistrict, years, dests, fani,
    educationLevelFull, salaryGrade, cheo, isElimuJuu, institutionId, isKilimo, isMsingi, isSekondari,
  ]);

  function changeCategory(v: string) {
    if (v === category) return;
    setCategory(v);
    setSector('');
    setEducationLevel('');
    setElimuJuuType('');
    setSelectedSubjects([]);
    setCurRegion('');
    setCurDistrict('');
    setCurFacility('');
    setDests([emptyDest()]);
    setEditIdx(0);
    setYears(null);
    setFani('');
    setEducationLevelFull('');
    setSalaryGrade('');
    setCheo('');
    setInstitutionId('');
  }

  function onBranch(v: string) {
    if (isHealth) setSector(v);
    else {
      setEducationLevel(v as 'Primary' | 'Secondary' | 'LabTech' | 'ElimuYaJuu');
      setElimuJuuType('');
    }
  }

  function changeCadre(v: string) {
    if (v !== cadreCode) {
      setSelectedSubjects([]);
      setEducationLevelFull('');
      setSalaryGrade('');
    }
    setCadreCode(v);
  }

  function updateDest(i: number, patch: Partial<DestEntry>) {
    setDests((arr) => arr.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));
  }

  function toggleDestDistrict(i: number, id: number) {
    const d = dests[i];
    const on = !d.anyDistrict && d.districtIds.includes(id);
    const ids = d.anyDistrict ? [id] : on ? d.districtIds.filter((x) => x !== id) : [...d.districtIds, id];
    updateDest(i, { anyDistrict: false, districtIds: ids, facilityIds: [] });
  }

  function toggleDestFacility(i: number, v: string) {
    const d = dests[i];
    const single = !isWizara;
    const ids = single
      ? d.facilityIds[0] === v ? [] : [v]
      : d.facilityIds.includes(v)
        ? d.facilityIds.filter((x) => x !== v)
        : [...d.facilityIds, v];
    updateDest(i, { facilityIds: ids });
  }

  async function submit() {
    setSending(true);
    setError(null);
    try {
      const nameOfRegion = (id: number) => regions.find((r) => r.id === id)?.name || '';

      // ── Kituo cha sasa ──
      const curFac = curFacilities.find((x) => facId(x) === curFacility);
      const curDist = curDistricts.find((x) => x.id === Number(curDistrict));
      const current_station: Station = isElimuJuu ? {
        region_id: Number(curRegion),
        region_name: nameOfRegion(Number(curRegion)),
        district_id: null,
        district_name: null,
        facility_id: institutionId || null,
        facility_name: institutionId ? getInstitutionLabel(institutionId, effectiveCat) : null,
        facility_type: null,
      } as unknown as Station : {
        region_id: Number(curRegion),
        region_name: nameOfRegion(Number(curRegion)),
        district_id: isWizara ? curFac?.district_id ?? null : curDist?.id ?? null,
        district_name: isWizara ? curFac?.district ?? null : curDist?.name ?? null,
        facility_id: curFacility || null,
        facility_name: curFac?.name || null,
        facility_type: curFac?.type || curFac?.type_category || curFac?.level || null,
      } as unknown as Station;

      // ── Mikoa ya lengo ──
      const desired_destinations: Destination[] = [];
      for (const d of dests) {
        const rid = Number(d.regionId);
        if (!rid) continue;
        if (isElimuJuu) {
          const instId = d.facilityIds[0];
          if (!instId) continue;
          desired_destinations.push({
            region_id: rid,
            region_name: nameOfRegion(rid),
            district_id: null,
            district_name: null,
            facility_id: instId,
            facility_name: getInstitutionLabel(instId, effectiveCat),
            notes: null,
          });
          continue;
        }
        if (isWizara) {
          const list = destFacilities[`r:${rid}`] || [];
          for (const id of d.facilityIds) {
            const f = list.find((x) => facId(x) === id);
            if (!f) continue;
            desired_destinations.push({
              region_id: rid,
              region_name: nameOfRegion(rid),
              district_id: f.district_id ?? null,
              district_name: f.district ?? null,
              facility_id: facId(f),
              facility_name: f.name,
              notes: null,
            });
          }
        } else if (d.anyDistrict) {
          const f = (destFacilities[`r:${rid}`] || []).find((x) => facId(x) === d.facilityIds[0]);
          desired_destinations.push({
            region_id: rid,
            region_name: nameOfRegion(rid),
            district_id: f?.district_id ?? null,
            district_name: f?.district ?? null,
            facility_id: f ? facId(f) : null,
            facility_name: f?.name || null,
            notes: null,
          });
        } else {
          const list = destDistricts[rid] || [];
          for (const did of d.districtIds) {
            const dist = list.find((x) => x.id === did);
            if (!dist) continue;
            const f = (destFacilities[`d:${did}`] || []).find((x) => facId(x) === d.facilityIds[0]);
            desired_destinations.push({
              region_id: rid,
              region_name: nameOfRegion(rid),
              district_id: dist.id,
              district_name: dist.name,
              facility_id: f ? facId(f) : null,
              facility_name: f?.name || null,
              notes: null,
            });
          }
        }
      }

      const res = await register({
        full_name: fullName.trim(),
        phone_primary: clean(phone),
        phone_whatsapp: clean(whatsapp),
        phone_alt: clean(whatsapp) || undefined,
        category: isElimuJuu ? elimuJuuType : (isLabTech ? 'education' : category),
        employment_sector: isHealth ? (sector as 'wizara_afya' | 'tamisemi') : undefined,
        cadre_code: isLabTech ? 'LAB_TECH_SCHOOL' : isElimuJuu ? '' : cadreCode,
        subjects: selectedSubjects,
        current_station,
        desired_destinations,
        years_of_service: years ? Number(years) : null,
        education_level: educationLevelFull || undefined,
        salary_grade: salaryGrade || undefined,
        cheo: isElimuJuu ? cheo : undefined,
        fani: isElimuJuu ? fani : undefined,
        institution_name: isElimuJuu ? getInstitutionLabel(institutionId, effectiveCat) : undefined,
        has_match: 'hajapata',
      });

      if (res?.access_token) {
        setAuth(res.access_token, {
          user_id: res.user_id,
          full_name: res.full_name || fullName.trim(),
          phone_primary: res.phone_primary || clean(phone),
          category: res.category as any,
          cadre_code: res.cadre_code,
          is_admin: false,
          is_verified: res.is_verified ?? false,
        });
        // Suppress the has_match prompt on first entry — show only after login
        try { sessionStorage.setItem('kv_hmp_answered', '1'); } catch {}
        router.push('/dashboard');
      } else {
        router.push(`/login?phone=${encodeURIComponent(clean(phone))}`);
      }
    } catch (err: unknown) {
      setError(extractErrorMessage(err, 'Usajili umeshinduka. Jaribu tena.'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSending(false);
    }
  }

  const next = () => {
    setError(null);
    if (cur === 'utambulisho') {
      if (!fullName.trim() || !clean(phone)) { setEmptyErrs(true); return; }
      const c = clean(phone);
      if (!PHONE_RE.test(c)) { setRegModal({ kind: 'phoneInvalid' }); return; }
      if (primaryCheck === 'taken') { setRegModal({ kind: 'phoneTaken' }); return; }
    }
    if (!canNext) {
      let msg: string | null = null;
      switch (cur) {
        case 'idara':
          msg = !category ? 'Idara inahitajika' : isHealth && !sector ? 'Chagua Wizara au TAMISEMI' : isEducation && !educationLevel ? 'Aina ya elimu inahitajika' : isElimuJuuSelected && !elimuJuuType ? 'Aina ya chuo inahitajika' : 'Tafadhali kamilisha chaguo la idara';
          break;
        case 'kada':
          msg = isEducation ? 'Chagua masomo mawili' : 'Kada inahitajika';
          break;
        case 'fani':
          msg = 'Fani / utaalamu unahitajika';
          break;
        case 'elimu':
        case 'afya_elimu':
        case 'edu_elimu':
        case 'umma_elimu':
        case 'kilimo_elimu':
          msg = 'Kiwango cha elimu kinahitajika';
          break;
        case 'ngazi':
        case 'afya_ngazi':
        case 'edu_ngazi':
        case 'umma_ngazi':
        case 'kilimo_ngazi':
          msg = 'Ngazi ya mshahara inahitajika';
          break;
        case 'elimu_ngazi':
          msg = !educationLevelFull ? 'Kiwango cha elimu kinahitajika' : 'Ngazi ya mshahara inahitajika';
          break;
        case 'ngazi_cheo':
          msg = !cheo ? 'Cheo kinahitajika' : 'Ngazi ya mshahara inahitajika';
          break;
        case 'kituo':
          msg = !curRegion ? 'Mkoa unahitajika' : isWizara ? 'Hospitali inahitajika' : 'Wilaya inahitajika';
          break;
        case 'lengo':
        case 'kilimo_lengo':
          msg = dests.filter(d => d.regionId).length === 0 ? 'Chagua mkoa angalau mmoja' : 'Miaka ya kazi inahitajika';
          break;
        default:
          break;
      }
      if (msg) setRegModal({ kind: 'validasi', msg });
      return;
    }
    setEmptyErrs(false);
    if (!last) setStep(step + 1);
    else submit();
  };
  const back = () => {
    setError(null);
    setEmptyErrs(false);
    setMkSearch('');
    setHospSearch('');
    setKadaSearch('');
    setSubjectSearch('');
    setStep((n) => Math.max(1, n - 1));
  };

  /** Mkoa usio na wilaya/hospitali unaondolewa unapofunga mhariri. */
  function closeEditor() {
    setDests((arr) => {
      const kept = arr.filter(destComplete);
      return kept.length ? kept : [emptyDest()];
    });
    setEditIdx(null);
    setDistOpen(true);
    setThirdOpen(false);
  }

  /* ── Kuingia Lengo: fungua mhariri wa mkoa usiokamilika ── */
  useEffect(() => {
    if (cur !== 'lengo' || editIdx !== null) return;
    const i = dests.findIndex((d) => !destComplete(d));
    if (i >= 0) {
      setDistOpen(true);
      setThirdOpen(false);
      setEditIdx(i);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);

  const curFacFacility = curFacilities.find((f) => facId(f) === curFacility);

  /* ── Mkoa unaohaririwa kwenye Lengo (Hatua 5) ── */
  const ed = editIdx !== null ? dests[editIdx] : null;
  const edDistricts = ed ? destDistricts[Number(ed.regionId)] || [] : [];
  const edDistNames = ed ? edDistricts.filter((x) => ed.districtIds.includes(x.id)).map((x) => x.name) : [];
  const edFacKey = ed
    ? isWizara || ed.anyDistrict || ed.districtIds.length !== 1
      ? `r:${ed.regionId}`
      : `d:${ed.districtIds[0]}`
    : '';
  const edFacs = ed ? destFacilities[edFacKey] || [] : [];
  const edFacNames = ed ? edFacs.filter((f) => ed.facilityIds.includes(facId(f))).map((f) => f.name) : [];
  const edThirdTitle = isWizara ? 'Hospitali za lengo' : third?.chip === 'Shule' ? 'Shule za lengo' : 'Vituo vya lengo';

  return (
    <PublicLayout active="/register">
      <div className={s.wrap}>
        <div className={s.card}>

          {/* ── LEFT SIDEBAR (desktop) ── */}
          <aside className={s.sidebar}>
            <div className={s.sideLogoWrap}>
              <Image src="/images/LOGOL.png" alt="Kubadilishana Vituo" width={110} height={110} />
            </div>
            <p className={s.sideTitle}>Kubadilishana Vituo</p>
            <p className={s.sideSub}>Sajili akaunti yako</p>
            <nav className={s.vst}>
              {STEP_LABELS.map((lbl, idx) => {
                const n = idx + 1;
                const done = n < step;
                const on = n === step;
                return (
                  <div key={n} className={`${s.vstItem}${done ? ' ' + s.vstDone : ''}${on ? ' ' + s.vstOn : ''}`}>
                    <span className={s.vstNum}>
                      {done ? (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                      ) : n}
                    </span>
                    {lbl}
                  </div>
                );
              })}
            </nav>
          </aside>

          {/* ── RIGHT CONTENT ── */}
          <div className={s.content}>

            {/* Mobile page header */}
            <div className={s.mobileHdr}>
              {step > 1 ? (
                <button type="button" className={s.mobileRudi} onClick={back}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1E40AF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                  Rudi
                </button>
              ) : (
                <div style={{ height: 8 }} />
              )}
              <div className={s.mobileTitleArea} style={{ padding: '0 18px' }}>
                <p className={s.mobileTitleH1}>Fungua Akaunti</p>
                <p className={s.mobileTitleSub}>Jaza taarifa zako kwa usahihi.</p>
              </div>
            </div>

            {/* Mobile step boxes */}
            <div className={s.stp}>
              {STEP_LABELS.map((lbl, idx) => {
                const n = idx + 1;
                const on = n === step;
                return (
                  <Fragment key={n}>
                    {idx > 0 && <span className={s.stpLine} />}
                    <div className={`${s.stpItem}${on ? ' ' + s.stpOn : ''}`}>
                      <div className={s.stpNum}>{n}</div>
                      {lbl}
                    </div>
                  </Fragment>
                );
              })}
            </div>

            {/* Step header */}
            <div className={s.stepHdr}>
              <h2 className={s.stepTitle}>{STEP_TITLES[cur] ?? cur}</h2>
              <span className={s.stepCount}>Hatua {step} / {flow.length}</span>
            </div>

            {/* Error banner */}
            {error && (
              <div className={s.errBanner} role="alert">{error}</div>
            )}

            {/* ─────────── HATUA 1: UTAMBULISHO ─────────── */}
            {cur === 'utambulisho' && (
              <>
                {/* Full Name */}
                <label className={s.label}>
                  Jina Kamili <span className={s.req}>*</span>
                </label>
                <div className={`${s.inp}${emptyErrs && !fullName.trim() ? ' ' + s.inpErr : ''}`}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Mfano: Hamisi Selemani"
                    autoComplete="name"
                  />
                </div>
                {emptyErrs && !fullName.trim() && <p className={s.fieldMsg}>Andika jina lako kamili</p>}

                {/* Phone */}
                <label className={s.label} style={{marginTop: 14}}>
                  Namba ya Simu <span className={s.req}>*</span>
                </label>
                <div className={`${s.inp}${emptyErrs && !clean(phone) ? ' ' + s.inpErr : primaryCheck === 'taken' ? ' ' + s.inpErr : primaryCheck === 'available' && clean(phone) ? ' ' + s.inpOk : ''}`}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.87 9.91a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.78 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.91a16 16 0 0 0 6.29 6.29l1.17-1.17a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0712345678"
                    inputMode="tel"
                    autoComplete="tel"
                  />
                  {primaryCheck === 'checking' && <span className={s.spin} />}
                  {primaryCheck === 'available' && clean(phone) && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38a169" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  )}
                </div>
                {emptyErrs && !clean(phone) && <p className={s.fieldMsg}>Andika namba ya simu</p>}
                {primaryCheck === 'taken' && clean(phone) && <p className={s.fieldMsg}>Namba hii imetumiwa tayari</p>}

                {/* WhatsApp */}
                <label className={s.label} style={{marginTop: 14}}>
                  Namba ya WhatsApp <span style={{color:'#718096', fontWeight: 400}}>(hiari)</span>
                </label>
                <div className={s.inp}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                  <input
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="0623456789 (si lazima)"
                    inputMode="tel"
                    autoComplete="tel"
                  />
                  {altCheck === 'checking' && <span className={s.spin} />}
                  {altCheck === 'available' && clean(whatsapp) && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38a169" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  )}
                </div>
                {altCheck === 'taken' && clean(whatsapp) && <p className={s.fieldMsg}>Namba hii ya WhatsApp imetumiwa tayari</p>}
              </>
            )}

            {/* ─────────── HATUA: IDARA ─────────── */}
            {cur === 'idara' && (
              <>
                <p className={s.secHead}>Unafanya kazi katika idara gani?</p>

                {/* Department table */}
                <label className={s.label}>Chagua Idara <span className={s.req}>*</span></label>
                <div className={s.vtWrap}>
                  <div className={s.vtScroll}>
                    <table className={s.vt}>
                      <thead>
                        <tr>
                          <th className={s.vtNum}>Na.</th>
                          <th>Jina la Idara</th>
                          <th className={s.vtAct}>Chagua</th>
                        </tr>
                      </thead>
                      <tbody>
                        {deptOptions.map((opt, idx) => {
                          const sel = category === opt.value;
                          const dept = departments.find(d => d.code === opt.value);
                          const desc = dept ? getDeptDesc(dept.code, dept.name) : '';
                          return (
                            <tr key={opt.value} className={sel ? s.vtSel : ''}>
                              <td className={s.vtNum}>{idx + 1}</td>
                              <td>{opt.label}{desc && <small>{desc}</small>}</td>
                              <td className={s.vtAct}>
                                <button
                                  type="button"
                                  className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                  onClick={() => changeCategory(opt.value)}
                                >
                                  {sel ? 'Chaguliwa' : 'Chagua'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
                {emptyErrs && !category && <p className={s.fieldMsg}>Chagua idara yako</p>}

                {/* Sector (health) */}
                {isHealth && (
                  <>
                    <label className={s.label}>Mwajiri wako ni nani? <span className={s.req}>*</span></label>
                    <div className={s.vtWrap}>
                      <table className={s.vt}>
                        <thead>
                          <tr>
                            <th className={s.vtNum}>Na.</th>
                            <th>Sekta</th>
                            <th className={s.vtAct}>Chagua</th>
                          </tr>
                        </thead>
                        <tbody>
                          {SECTORS.map((opt, idx) => {
                            const sel = sector === opt.value;
                            return (
                              <tr key={opt.value} className={sel ? s.vtSel : ''}>
                                <td className={s.vtNum}>{idx + 1}</td>
                                <td>{opt.label}</td>
                                <td className={s.vtAct}>
                                  <button
                                    type="button"
                                    className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                    onClick={() => onBranch(opt.value)}
                                  >
                                    {sel ? 'Chaguliwa' : 'Chagua'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {emptyErrs && !sector && <p className={s.fieldMsg}>Chagua Wizara au TAMISEMI</p>}
                  </>
                )}

                {/* Education level */}
                {isEducation && (
                  <>
                    <label className={s.label}>Unafanya kazi wapi? <span className={s.req}>*</span></label>
                    <div className={s.vtWrap}>
                      <table className={s.vt}>
                        <thead>
                          <tr>
                            <th className={s.vtNum}>Na.</th>
                            <th>Ngazi</th>
                            <th className={s.vtAct}>Chagua</th>
                          </tr>
                        </thead>
                        <tbody>
                          {EDU_LEVELS.map((opt, idx) => {
                            const sel = educationLevel === opt.value;
                            return (
                              <tr key={opt.value} className={sel ? s.vtSel : ''}>
                                <td className={s.vtNum}>{idx + 1}</td>
                                <td>{opt.label}</td>
                                <td className={s.vtAct}>
                                  <button
                                    type="button"
                                    className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                    onClick={() => onBranch(opt.value)}
                                  >
                                    {sel ? 'Chaguliwa' : 'Chagua'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {emptyErrs && !educationLevel && <p className={s.fieldMsg}>Chagua aina ya elimu</p>}
                  </>
                )}

                {/* ElimuYaJuu type */}
                {isElimuJuuSelected && (
                  <>
                    <label className={s.label}>Aina ya Chuo <span className={s.req}>*</span></label>
                    <div className={s.vtWrap}>
                      <table className={s.vt}>
                        <thead>
                          <tr>
                            <th className={s.vtNum}>Na.</th>
                            <th>Aina</th>
                            <th className={s.vtAct}>Chagua</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ELIMU_JUU_TYPES.map((opt, idx) => {
                            const sel = elimuJuuType === opt.value;
                            return (
                              <tr key={opt.value} className={sel ? s.vtSel : ''}>
                                <td className={s.vtNum}>{idx + 1}</td>
                                <td>{opt.label}</td>
                                <td className={s.vtAct}>
                                  <button
                                    type="button"
                                    className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                    onClick={() => setElimuJuuType(elimuJuuType === opt.value ? '' : opt.value as 'tcu'|'nactvet'|'veta')}
                                  >
                                    {sel ? 'Chaguliwa' : 'Chagua'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {emptyErrs && !elimuJuuType && <p className={s.fieldMsg}>Chagua aina ya chuo</p>}
                  </>
                )}

                {/* Message: Kilimo/Umma — kada is on next step */}
                {(isKilimo || isUmma) && category && (
                  <p className={s.fieldNote}>Kada yako utaichagua kwenye hatua inayofuata.</p>
                )}
              </>
            )}

            {/* ─────────── HATUA: KADA ─────────── */}
            {cur === 'kada' && (
              <>
                {/* Summary strip */}
                <table className={s.sum}>
                  <tbody>
                    <tr>
                      <td className={s.sumK}>Idara</td>
                      <td className={s.sumV}>{deptName}</td>
                    </tr>
                    {isHealth && (
                      <tr>
                        <td className={s.sumK}>Mwajiri</td>
                        <td className={s.sumV}>{sector === 'wizara_afya' ? 'Wizara ya Afya' : 'TAMISEMI'}</td>
                      </tr>
                    )}
                    {isEducation && (
                      <tr>
                        <td className={s.sumK}>Ngazi</td>
                        <td className={s.sumV}>{EDU_LEVELS.find(e => e.value === educationLevel)?.label ?? educationLevel}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {isEducation && isSekondari ? (
                  /* Masomo ya Sekondari */
                  <>
                    <label className={s.label}>Masomo unayofundisha (chagua 2) <span className={s.req}>*</span></label>
                    {/* Selected subject slots */}
                    <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                      {[0, 1].map(slot => {
                        const subjCode = selectedSubjects[slot];
                        const subj = subjects.find(s => s.code === subjCode);
                        return (
                          <div key={slot} style={{ flex: 1, minWidth: 140, border: `1.5px solid ${subj ? '#0d4a8b' : '#cbd5e0'}`, borderRadius: 4, padding: '8px 10px', background: subj ? '#eef4fd' : '#f7f8fa', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.4px', color: '#718096' }}>SOMO LA {slot + 1}</span>
                            {subj ? (
                              <>
                                <span style={{ fontSize: 13, fontWeight: 600, color: '#0d4a8b', flex: 1, marginLeft: 6 }}>{subj.name}</span>
                                <button type="button" style={{ fontSize: 11, color: '#e53e3e', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}
                                  onClick={() => setSelectedSubjects(selectedSubjects.filter(x => x !== subjCode))}>
                                  Ondoa
                                </button>
                              </>
                            ) : (
                              <span style={{ fontSize: 12, color: '#a0aec0', flex: 1, marginLeft: 6 }}>Bado haujachagua</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {/* Search */}
                    <div className={s.searchBox}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                      <input placeholder="Tafuta somo, mf. MATH" value={subjectSearch} onChange={e => setSubjectSearch(e.target.value)} />
                    </div>
                    {/* Subjects table */}
                    <div className={s.vtWrap}>
                      <div className={s.vtScroll}>
                        <table className={s.vt}>
                          <thead>
                            <tr><th className={s.vtNum}>Na.</th><th>Somo</th><th className={s.vtAct}>Chagua</th></tr>
                          </thead>
                          <tbody>
                            {subjects
                              .filter(subj => !subjectSearch || subj.name.toLowerCase().includes(subjectSearch.toLowerCase()) || subj.code.toLowerCase().includes(subjectSearch.toLowerCase()))
                              .map((subj, idx) => {
                                const slotIdx = selectedSubjects.indexOf(subj.code);
                                const sel = slotIdx >= 0;
                                const full = selectedSubjects.length >= 2 && !sel;
                                return (
                                  <tr key={subj.code} className={sel ? s.vtSel : ''}>
                                    <td className={s.vtNum}>{idx + 1}</td>
                                    <td>{subj.name}<small>{subj.code}</small></td>
                                    <td className={s.vtAct}>
                                      <button type="button"
                                        className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                        disabled={full}
                                        onClick={() => {
                                          if (sel) setSelectedSubjects(selectedSubjects.filter(x => x !== subj.code));
                                          else if (selectedSubjects.length < 2) setSelectedSubjects([...selectedSubjects, subj.code]);
                                        }}>
                                        {sel ? `Somo la ${slotIdx + 1}` : 'Chagua'}
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                    {emptyErrs && selectedSubjects.length < 2 && <p className={s.fieldMsg}>Chagua masomo mawili</p>}
                  </>
                ) : (
                  /* Kada ya idara nyingine */
                  <>
                    <label className={s.label}>Kada yako ni ipi? <span className={s.req}>*</span></label>
                    {loadingCadres ? (
                      <div className={s.loadRow}><span className={s.spin} /> Inapakia kada...</div>
                    ) : cadres.length === 0 ? (
                      <p className={s.fieldNote}>Idara hii haijawekwa kada bado — unaweza kuendelea.</p>
                    ) : (
                      <>
                        <div className={s.searchBox}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                          <input placeholder="Tafuta kada au kifupi..." value={kadaSearch} onChange={e => setKadaSearch(e.target.value)} />
                        </div>
                      <div className={s.vtWrap}>
                        <div className={s.vtScroll}>
                          <table className={s.vt}>
                            <thead>
                              <tr>
                                <th className={s.vtNum}>Na.</th>
                                <th>Kada</th>
                                <th className={s.vtAct}>Chagua</th>
                              </tr>
                            </thead>
                            <tbody>
                              {cadres.filter(c =>
                                !kadaSearch ||
                                prettyCadreName(c.display_name).toLowerCase().includes(kadaSearch.toLowerCase()) ||
                                c.code.toLowerCase().includes(kadaSearch.toLowerCase())
                              ).map((c, idx) => {
                                const sel = cadreCode === c.code;
                                return (
                                  <tr key={c.code} className={sel ? s.vtSel : ''}>
                                    <td className={s.vtNum}>{idx + 1}</td>
                                    <td>{prettyCadreName(c.display_name)}<small>{c.code}</small></td>
                                    <td className={s.vtAct}>
                                      <button
                                        type="button"
                                        className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                        onClick={() => changeCadre(c.code)}
                                      >
                                        {sel ? 'Chaguliwa' : 'Chagua'}
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                      </>
                    )}
                    {emptyErrs && cadres.length > 0 && !cadreCode && <p className={s.fieldMsg}>Chagua kada yako</p>}
                  </>
                )}
              </>
            )}

            {/* ─────────── HATUA: FANI (ElimuJuu) ─────────── */}
            {cur === 'fani' && (
              <>
                <label className={s.label}>Fani / Utaalamu Wako <span className={s.req}>*</span></label>
                <div className={`${s.inp}${emptyErrs && fani.trim().length < 2 ? ' ' + s.inpErr : ''}`}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                  <input
                    value={fani}
                    onChange={(e) => setFani(e.target.value)}
                    placeholder="Mfano: Uhandisi wa Kompyuta, Madawa, Historia..."
                    autoComplete="off"
                  />
                </div>
                {emptyErrs && fani.trim().length < 2 && <p className={s.fieldMsg}>Andika fani yako</p>}
              </>
            )}

            {/* ─────────── HATUA: ELIMU (ElimuJuu / LabTech) ─────────── */}
            {cur === 'elimu' && (
              <>
                <label className={s.label}>Kiwango cha Elimu <span className={s.req}>*</span></label>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead>
                      <tr><th className={s.vtNum}>Na.</th><th>Kiwango</th><th className={s.vtAct}>Chagua</th></tr>
                    </thead>
                    <tbody>
                      {getElimuOpts(effectiveCat, isLabTech).map((opt, idx) => {
                        const sel = educationLevelFull === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => setEducationLevelFull(sel ? '' : opt.value)}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !educationLevelFull && <p className={s.fieldMsg}>Chagua kiwango cha elimu</p>}
              </>
            )}

            {/* ─────────── HATUA: NGAZI + CHEO (ElimuJuu) ─────────── */}
            {cur === 'ngazi_cheo' && (
              <>
                <label className={s.label}>Cheo Chako <span className={s.req}>*</span></label>
                {isNACTVET ? (
                  <>
                    <p className={s.fieldNote}>Ngazi ya mshahara inaonekana chini ya kila cheo.</p>
                    <div className={s.vtWrap}>
                      <table className={s.vt}>
                        <thead><tr><th className={s.vtNum}>Na.</th><th>Cheo</th><th className={s.vtAct}>Chagua</th></tr></thead>
                        <tbody>
                          {NACTVET_CHEO_FLAT.map((row, idx) => {
                            const sel = cheo === row.cheo;
                            return (
                              <tr key={row.cheo} className={sel ? s.vtSel : ''}>
                                <td className={s.vtNum}>{idx + 1}</td>
                                <td>{row.label}<small>{row.ngazi}</small></td>
                                <td className={s.vtAct}>
                                  <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                    onClick={() => {
                                      const nxt = sel ? '' : row.cheo;
                                      setCheo(nxt);
                                      setSalaryGrade(nxt ? row.ngazi : '');
                                    }}>
                                    {sel ? 'Chaguliwa' : 'Chagua'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : isTCU ? (
                  /* TCU: vt table — cheo + PUTS grade, click inaweka vyote viwili */
                  <>
                    <p className={s.fieldNote}>Ngazi ya mshahara inaonekana chini ya kila cheo.</p>
                    <div className={s.vtWrap}>
                      <table className={s.vt}>
                        <thead><tr><th className={s.vtNum}>Na.</th><th>Cheo</th><th className={s.vtAct}>Chagua</th></tr></thead>
                        <tbody>
                          {TCU_CHEO_NGAZI.map((row, idx) => {
                            const sel = cheo === row.cheo;
                            return (
                              <tr key={row.cheo} className={sel ? s.vtSel : ''}>
                                <td className={s.vtNum}>{idx + 1}</td>
                                <td>{row.cheo}<small>{row.ngazi}</small></td>
                                <td className={s.vtAct}>
                                  <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                    onClick={() => {
                                      const nxt = sel ? '' : row.cheo;
                                      setCheo(nxt);
                                      setSalaryGrade(nxt ? row.ngazi : '');
                                    }}>
                                    {sel ? 'Chaguliwa' : 'Chagua'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : isVETA ? (
                  <>
                    <p className={s.fieldNote}>Ngazi ya mshahara inaonekana chini ya kila cheo.</p>
                    <div className={s.vtWrap}>
                      <table className={s.vt}>
                        <thead><tr><th className={s.vtNum}>Na.</th><th>Cheo</th><th className={s.vtAct}>Chagua</th></tr></thead>
                        <tbody>
                          {VETA_CHEO_FLAT.map((row, idx) => {
                            const sel = cheo === row.cheo;
                            return (
                              <tr key={row.cheo} className={sel ? s.vtSel : ''}>
                                <td className={s.vtNum}>{idx + 1}</td>
                                <td>{row.cheo}<small>{row.ngazi}</small></td>
                                <td className={s.vtAct}>
                                  <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                    onClick={() => {
                                      const nxt = sel ? '' : row.cheo;
                                      setCheo(nxt);
                                      setSalaryGrade(nxt ? row.ngazi : '');
                                    }}>
                                    {sel ? 'Chaguliwa' : 'Chagua'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className={s.chipRow}>
                    {getCheoOpts(effectiveCat).map((opt) => {
                      const sel = cheo === opt.value;
                      return (
                        <button key={opt.value} type="button"
                          className={`${s.chip}${sel ? ' ' + s.chipOn : ''}`}
                          onClick={() => setCheo(sel ? '' : opt.value)}>
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {emptyErrs && !cheo && <p className={s.fieldMsg}>Chagua cheo chako</p>}

                {!isTCU && !isNACTVET && !isVETA && (
                  <>
                    <label className={s.label} style={{marginTop: 16}}>Ngazi ya Mshahara <span className={s.req}>*</span></label>
                    <div className={s.vtWrap}>
                      <table className={s.vt}>
                        <thead>
                          <tr><th className={s.vtNum}>Na.</th><th>Ngazi</th><th className={s.vtAct}>Chagua</th></tr>
                        </thead>
                        <tbody>
                          {getGradeOpts(effectiveCat).map((opt, idx) => {
                            const sel = salaryGrade === opt.value;
                            return (
                              <tr key={opt.value} className={sel ? s.vtSel : ''}>
                                <td className={s.vtNum}>{idx + 1}</td>
                                <td>{opt.label}</td>
                                <td className={s.vtAct}>
                                  <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                    onClick={() => setSalaryGrade(sel ? '' : opt.value)}>
                                    {sel ? 'Chaguliwa' : 'Chagua'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {emptyErrs && !salaryGrade && <p className={s.fieldMsg}>Chagua ngazi yako</p>}
                  </>
                )}
              </>
            )}

            {/* ─────────── HATUA: NGAZI (LabTech) ─────────── */}
            {cur === 'ngazi' && (
              <>
                <label className={s.label}>Ngazi ya Mshahara (TGS) <span className={s.req}>*</span></label>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead>
                      <tr><th className={s.vtNum}>Na.</th><th>Ngazi</th><th className={s.vtAct}>Chagua</th></tr>
                    </thead>
                    <tbody>
                      {getLabTechTgsGrades(educationLevelFull).map((opt, idx) => {
                        const sel = salaryGrade === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => setSalaryGrade(sel ? '' : opt.value)}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !salaryGrade && <p className={s.fieldMsg}>Chagua ngazi yako</p>}
              </>
            )}

            {/* ─────────── HATUA: ELIMU + NGAZI (jumla) ─────────── */}
            {cur === 'elimu_ngazi' && (
              <>
                <label className={s.label}>Kiwango cha Elimu <span className={s.req}>*</span></label>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead><tr><th className={s.vtNum}>Na.</th><th>Kiwango</th><th className={s.vtAct}>Chagua</th></tr></thead>
                    <tbody>
                      {GENERAL_ELIMU_OPTS.map((opt, idx) => {
                        const sel = educationLevelFull === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => { setEducationLevelFull(sel ? '' : opt.value); if (!sel) setSalaryGrade(''); }}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !educationLevelFull && <p className={s.fieldMsg}>Chagua kiwango cha elimu</p>}

                <label className={s.label} style={{marginTop: 16}}>Ngazi ya Mshahara <span className={s.req}>*</span></label>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead><tr><th className={s.vtNum}>Na.</th><th>Ngazi</th><th className={s.vtAct}>Chagua</th></tr></thead>
                    <tbody>
                      {(isHealth ? TGHS_GRADES : TGS_GRADES).map((opt, idx) => {
                        const sel = salaryGrade === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => setSalaryGrade(sel ? '' : opt.value)}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !salaryGrade && <p className={s.fieldMsg}>Chagua ngazi yako</p>}
              </>
            )}

            {/* edu_elimu */}
            {cur === 'edu_elimu' && (
              <>
                <table className={s.sum}><tbody>
                  <tr><td className={s.sumK}>Idara</td><td className={s.sumV}>{deptName}</td></tr>
                  <tr><td className={s.sumK}>Unafanya kazi</td><td className={s.sumV}>{EDU_LEVELS.find(e => e.value === educationLevel)?.label ?? educationLevel}</td></tr>
                </tbody></table>
                <label className={s.label}>Kiwango chako cha elimu <span className={s.req}>*</span></label>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead><tr><th className={s.vtNum}>Na.</th><th>Kiwango</th><th className={s.vtAct}>Chagua</th></tr></thead>
                    <tbody>
                      {(isSekondari ? SEKONDARI_ELIMU_OPTS : GENERAL_ELIMU_OPTS).map((opt, idx) => {
                        const sel = educationLevelFull === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => { setEducationLevelFull(sel ? '' : opt.value); if (!sel) setSalaryGrade(''); }}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !educationLevelFull && <p className={s.fieldMsg}>Chagua kiwango cha elimu</p>}
              </>
            )}

            {/* edu_ngazi */}
            {cur === 'edu_ngazi' && (
              <>
                <table className={s.sum}><tbody>
                  <tr><td className={s.sumK}>Idara</td><td className={s.sumV}>{deptName}</td></tr>
                  <tr><td className={s.sumK}>Unafanya kazi</td><td className={s.sumV}>{EDU_LEVELS.find(e => e.value === educationLevel)?.label ?? educationLevel}</td></tr>
                </tbody></table>
                <label className={s.label}>Ngazi yako ya mshahara <span className={s.req}>*</span></label>
                <p className={s.fieldNote}>Kama ilivyo kwenye barua yako ya ajira.</p>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead><tr><th className={s.vtNum}>Na.</th><th>Ngazi</th><th className={s.vtAct}>Chagua</th></tr></thead>
                    <tbody>
                      {sliceTGTSOpts(educationLevelFull).map((opt, idx) => {
                        const sel = salaryGrade === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => setSalaryGrade(sel ? '' : opt.value)}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !salaryGrade && <p className={s.fieldMsg}>Chagua ngazi yako</p>}
              </>
            )}

            {/* afya_elimu */}
            {cur === 'afya_elimu' && (
              <>
                <table className={s.sum}><tbody>
                  <tr><td className={s.sumK}>Idara</td><td className={s.sumV}>{deptName}</td></tr>
                  <tr><td className={s.sumK}>Mwajiri</td><td className={s.sumV}>{sector === 'wizara_afya' ? 'Wizara ya Afya' : 'TAMISEMI'}</td></tr>
                </tbody></table>
                <label className={s.label}>Kiwango chako cha elimu <span className={s.req}>*</span></label>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead><tr><th className={s.vtNum}>Na.</th><th>Kiwango</th><th className={s.vtAct}>Chagua</th></tr></thead>
                    <tbody>
                      {HEALTH_ELIMU_OPTS.map((opt, idx) => {
                        const sel = educationLevelFull === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => { setEducationLevelFull(sel ? '' : opt.value); if (!sel) setSalaryGrade(''); }}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !educationLevelFull && <p className={s.fieldMsg}>Chagua kiwango cha elimu</p>}
              </>
            )}

            {/* afya_ngazi */}
            {cur === 'afya_ngazi' && (
              <>
                <table className={s.sum}><tbody>
                  <tr><td className={s.sumK}>Idara</td><td className={s.sumV}>{deptName}</td></tr>
                  <tr><td className={s.sumK}>Mwajiri</td><td className={s.sumV}>{sector === 'wizara_afya' ? 'Wizara ya Afya' : 'TAMISEMI'}</td></tr>
                </tbody></table>
                <label className={s.label}>Ngazi yako ya mshahara <span className={s.req}>*</span></label>
                <p className={s.fieldNote}>Kama ilivyo kwenye barua yako ya ajira.</p>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead><tr><th className={s.vtNum}>Na.</th><th>Ngazi</th><th className={s.vtAct}>Chagua</th></tr></thead>
                    <tbody>
                      {TGHS_GRADES.map((opt, idx) => {
                        const sel = salaryGrade === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => setSalaryGrade(sel ? '' : opt.value)}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !salaryGrade && <p className={s.fieldMsg}>Chagua ngazi yako</p>}
              </>
            )}

            {/* umma_elimu */}
            {cur === 'umma_elimu' && (
              <>
                <table className={s.sum}><tbody>
                  <tr><td className={s.sumK}>Idara</td><td className={s.sumV}>{deptName}</td></tr>
                </tbody></table>
                <label className={s.label}>Kiwango chako cha elimu <span className={s.req}>*</span></label>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead><tr><th className={s.vtNum}>Na.</th><th>Kiwango</th><th className={s.vtAct}>Chagua</th></tr></thead>
                    <tbody>
                      {SEKONDARI_ELIMU_OPTS.map((opt, idx) => {
                        const sel = educationLevelFull === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => { setEducationLevelFull(sel ? '' : opt.value); if (!sel) setSalaryGrade(''); }}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !educationLevelFull && <p className={s.fieldMsg}>Chagua kiwango cha elimu</p>}
              </>
            )}

            {/* umma_ngazi */}
            {cur === 'umma_ngazi' && (
              <>
                <table className={s.sum}><tbody>
                  <tr><td className={s.sumK}>Idara</td><td className={s.sumV}>{deptName}</td></tr>
                </tbody></table>
                <label className={s.label}>Ngazi yako ya mshahara <span className={s.req}>*</span></label>
                <p className={s.fieldNote}>Kama ilivyo kwenye barua yako ya ajira.</p>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead><tr><th className={s.vtNum}>Na.</th><th>Ngazi</th><th className={s.vtAct}>Chagua</th></tr></thead>
                    <tbody>
                      {getUmmaTgsGrades(cadreCode, educationLevelFull).map((opt, idx) => {
                        const sel = salaryGrade === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => setSalaryGrade(sel ? '' : opt.value)}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !salaryGrade && <p className={s.fieldMsg}>Chagua ngazi yako</p>}
              </>
            )}

            {/* kilimo_elimu */}
            {cur === 'kilimo_elimu' && (
              <>
                <table className={s.sum}><tbody>
                  <tr><td className={s.sumK}>Idara</td><td className={s.sumV}>{deptName}</td></tr>
                </tbody></table>
                <label className={s.label}>Kiwango chako cha elimu <span className={s.req}>*</span></label>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead><tr><th className={s.vtNum}>Na.</th><th>Kiwango</th><th className={s.vtAct}>Chagua</th></tr></thead>
                    <tbody>
                      {getKilimoElimuOpts(cadreCode).map((opt, idx) => {
                        const sel = educationLevelFull === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => { setEducationLevelFull(sel ? '' : opt.value); if (!sel) setSalaryGrade(''); }}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !educationLevelFull && <p className={s.fieldMsg}>Chagua kiwango cha elimu</p>}
              </>
            )}

            {/* kilimo_ngazi */}
            {cur === 'kilimo_ngazi' && (
              <>
                <table className={s.sum}><tbody>
                  <tr><td className={s.sumK}>Idara</td><td className={s.sumV}>{deptName}</td></tr>
                </tbody></table>
                <label className={s.label}>Ngazi yako ya mshahara <span className={s.req}>*</span></label>
                <p className={s.fieldNote}>Kama ilivyo kwenye barua yako ya ajira.</p>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead><tr><th className={s.vtNum}>Na.</th><th>Ngazi</th><th className={s.vtAct}>Chagua</th></tr></thead>
                    <tbody>
                      {getKilimoTgsGrades(educationLevelFull).map((opt, idx) => {
                        const sel = salaryGrade === opt.value;
                        return (
                          <tr key={opt.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{opt.label}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => setSalaryGrade(sel ? '' : opt.value)}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !salaryGrade && <p className={s.fieldMsg}>Chagua ngazi yako</p>}
              </>
            )}

            {/* ─────────── HATUA: KITUO CHA SASA ─────────── */}
            {cur === 'kituo' && (
              <>
                {/* Summary */}
                <table className={s.sum}>
                  <tbody>
                    <tr>
                      <td className={s.sumK}>Idara</td>
                      <td className={s.sumV}>{deptName}</td>
                    </tr>
                    {cadreCode && (
                      <tr>
                        <td className={s.sumK}>Kada</td>
                        <td className={s.sumV}>{prettyCadreName(cadres.find(c => c.code === cadreCode)?.display_name ?? cadreCode)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* ElimuJuu path: mkoa → chuo */}
                {isElimuJuu ? (
                  <>
                    {/* Mkoa filter search + table */}
                    <label className={s.label}>Mkoa Wako <span className={s.req}>*</span></label>
                    {curRegion ? (
                      <table className={s.sum}>
                        <tbody>
                          <tr>
                            <td className={s.sumK}>Mkoa</td>
                            <td className={s.sumV}>{regions.find(r => r.id === Number(curRegion))?.name ?? ''}</td>
                            <td className={s.sumAct}><button type="button" className={s.badilisha} onClick={() => { setCurRegion(''); setInstitutionId(''); }}>Badilisha</button></td>
                          </tr>
                        </tbody>
                      </table>
                    ) : (
                      <>
                        <div className={s.searchBox}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                          <input placeholder="Tafuta mkoa..." value={mkSearch} onChange={e => setMkSearch(e.target.value)} />
                        </div>
                        <div className={s.vtWrap}>
                          <div className={s.vtScroll}>
                            <table className={s.vt}>
                              <thead><tr><th className={s.vtNum}>Na.</th><th>Mkoa</th><th className={s.vtAct}>Chagua</th></tr></thead>
                              <tbody>
                                {regionOptions.filter(r => r.label.toLowerCase().includes(mkSearch.toLowerCase())).map((r, idx) => (
                                  <tr key={r.value}>
                                    <td className={s.vtNum}>{idx + 1}</td>
                                    <td>{r.label}</td>
                                    <td className={s.vtAct}>
                                      <button type="button" className={s.cb} onClick={() => setCurRegion(Number(r.value))}>Chagua</button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </>
                    )}

                    {curRegion !== '' && (
                      <>
                        <label className={s.label}>
                          {isTCU ? 'Chuo Chako cha Sasa' : isNACTVET ? 'Chuo cha Ufundi Chako' : 'Kituo cha VETA Chako'}
                          <span className={s.req}> *</span>
                        </label>
                        {institutionId ? (
                          <table className={s.sum}>
                            <tbody>
                              <tr>
                                <td className={s.sumK}>Chuo</td>
                                <td className={s.sumV}>{getInstitutionLabel(institutionId, effectiveCat)}</td>
                                <td className={s.sumAct}><button type="button" className={s.badilisha} onClick={() => setInstitutionId('')}>Badilisha</button></td>
                              </tr>
                            </tbody>
                          </table>
                        ) : (
                          <div className={s.vtWrap}>
                            <div className={s.vtScroll}>
                              <table className={s.vt}>
                                <thead><tr><th className={s.vtNum}>Na.</th><th>Chuo</th><th className={s.vtAct}>Chagua</th></tr></thead>
                                <tbody>
                                  {getInstOpts(effectiveCat, regions.find(r => r.id === Number(curRegion))?.name ?? '').map((opt, idx) => (
                                    <tr key={opt.value}>
                                      <td className={s.vtNum}>{idx + 1}</td>
                                      <td>{opt.label}</td>
                                      <td className={s.vtAct}>
                                        <button type="button" className={s.cb} onClick={() => setInstitutionId(opt.value)}>Chagua</button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                        {emptyErrs && !institutionId && <p className={s.fieldMsg}>Chagua chuo chako</p>}
                      </>
                    )}
                    {emptyErrs && !curRegion && <p className={s.fieldMsg}>Chagua mkoa wako</p>}
                  </>
                ) : isWizara ? (
                  /* Wizara path: mkoa → hospitali table */
                  <>
                    <label className={s.label}>Mkoa Wako <span className={s.req}>*</span></label>
                    {curRegion ? (
                      <table className={s.sum}>
                        <tbody>
                          <tr>
                            <td className={s.sumK}>Mkoa</td>
                            <td className={s.sumV}>{regions.find(r => r.id === Number(curRegion))?.name ?? ''}</td>
                            <td className={s.sumAct}><button type="button" className={s.badilisha} onClick={() => { setCurRegion(''); setCurFacility(''); }}>Badilisha</button></td>
                          </tr>
                        </tbody>
                      </table>
                    ) : (
                      <>
                        <div className={s.searchBox}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                          <input placeholder="Tafuta mkoa..." value={mkSearch} onChange={e => setMkSearch(e.target.value)} />
                        </div>
                        <div className={s.vtWrap}>
                          <div className={s.vtScroll}>
                            <table className={s.vt}>
                              <thead><tr><th className={s.vtNum}>Na.</th><th>Mkoa</th><th className={s.vtAct}>Chagua</th></tr></thead>
                              <tbody>
                                {regionOptions.filter(r => r.label.toLowerCase().includes(mkSearch.toLowerCase())).map((r, idx) => (
                                  <tr key={r.value}>
                                    <td className={s.vtNum}>{idx + 1}</td>
                                    <td>{r.label}</td>
                                    <td className={s.vtAct}>
                                      <button type="button" className={s.cb} onClick={() => { setCurRegion(Number(r.value)); setMkSearch(''); }}>Chagua</button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </>
                    )}

                    {curRegion !== '' && (
                      <>
                        <label className={s.label}>Hospitali ya Rufaa <span className={s.req}>*</span></label>
                        {curFacility ? (
                          <table className={s.sum}>
                            <tbody>
                              <tr>
                                <td className={s.sumK}>Hospitali</td>
                                <td className={s.sumV}>{curFacilities.find(f => facId(f) === curFacility)?.name ?? curFacility}</td>
                                <td className={s.sumAct}><button type="button" className={s.badilisha} onClick={() => setCurFacility('')}>Badilisha</button></td>
                              </tr>
                            </tbody>
                          </table>
                        ) : (
                          <>
                            {loadingFacilities ? (
                              <div className={s.loadRow}><span className={s.spin} /> Inapakia hospitali...</div>
                            ) : (
                              <>
                                <div className={s.searchBox}>
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                                  <input placeholder="Tafuta hospitali..." value={hospSearch} onChange={e => setHospSearch(e.target.value)} />
                                </div>
                                <div className={s.vtWrap}>
                                  <div className={s.vtScroll}>
                                    <table className={s.vt}>
                                      <thead><tr><th className={s.vtNum}>Na.</th><th>Hospitali</th><th className={s.vtAct}>Chagua</th></tr></thead>
                                      <tbody>
                                        {curFacilities.filter(f => f.name.toLowerCase().includes(hospSearch.toLowerCase())).map((f, idx) => (
                                          <tr key={facId(f)}>
                                            <td className={s.vtNum}>{idx + 1}</td>
                                            <td>{f.name}<small>{f.district}</small></td>
                                            <td className={s.vtAct}>
                                              <button type="button" className={s.cb}
                                                onClick={() => { setCurFacility(facId(f)); setRegModal({ kind: 'kituoConfirm', name: f.name }); }}>
                                                Chagua
                                              </button>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              </>
                            )}
                          </>
                        )}
                        {emptyErrs && !curFacility && <p className={s.fieldMsg}>Chagua hospitali yako</p>}
                      </>
                    )}
                    {emptyErrs && !curRegion && <p className={s.fieldMsg}>Chagua mkoa wako</p>}
                  </>
                ) : (
                  /* TAMISEMI / Education / other: mkoa → wilaya */
                  <>
                    <label className={s.label}>Mkoa Wako <span className={s.req}>*</span></label>
                    {curRegion ? (
                      <table className={s.sum}>
                        <tbody>
                          <tr>
                            <td className={s.sumK}>Mkoa</td>
                            <td className={s.sumV}>{regions.find(r => r.id === Number(curRegion))?.name ?? ''}</td>
                            <td className={s.sumAct}><button type="button" className={s.badilisha} onClick={() => { setCurRegion(''); setCurDistrict(''); setCurFacility(''); }}>Badilisha</button></td>
                          </tr>
                        </tbody>
                      </table>
                    ) : (
                      <>
                        <div className={s.searchBox}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                          <input placeholder="Tafuta mkoa..." value={mkSearch} onChange={e => setMkSearch(e.target.value)} />
                        </div>
                        <div className={s.vtWrap}>
                          <div className={s.vtScroll}>
                            <table className={s.vt}>
                              <thead><tr><th className={s.vtNum}>Na.</th><th>Mkoa</th><th className={s.vtAct}>Chagua</th></tr></thead>
                              <tbody>
                                {regionOptions.filter(r => r.label.toLowerCase().includes(mkSearch.toLowerCase())).map((r, idx) => (
                                  <tr key={r.value}>
                                    <td className={s.vtNum}>{idx + 1}</td>
                                    <td>{r.label}</td>
                                    <td className={s.vtAct}>
                                      <button type="button" className={s.cb} onClick={() => { setCurRegion(Number(r.value)); setMkSearch(''); }}>Chagua</button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </>
                    )}
                    {emptyErrs && !curRegion && <p className={s.fieldMsg}>Chagua mkoa wako</p>}

                    {curRegion !== '' && (
                      <>
                        <label className={s.label}>Wilaya Yako <span className={s.req}>*</span></label>
                        {curDistrict ? (
                          <table className={s.sum}>
                            <tbody>
                              <tr>
                                <td className={s.sumK}>Wilaya</td>
                                <td className={s.sumV}>{curDistricts.find(d => d.id === Number(curDistrict))?.name ?? ''}</td>
                                <td className={s.sumAct}><button type="button" className={s.badilisha} onClick={() => { setCurDistrict(''); setCurFacility(''); }}>Badilisha</button></td>
                              </tr>
                            </tbody>
                          </table>
                        ) : (
                          <div className={s.vtWrap}>
                            <div className={s.vtScroll}>
                              <table className={s.vt}>
                                <thead><tr><th className={s.vtNum}>Na.</th><th>Wilaya</th><th className={s.vtAct}>Chagua</th></tr></thead>
                                <tbody>
                                  {curDistricts.map((d, idx) => (
                                    <tr key={d.id}>
                                      <td className={s.vtNum}>{idx + 1}</td>
                                      <td>{d.name}</td>
                                      <td className={s.vtAct}>
                                        <button type="button" className={s.cb} onClick={() => setCurDistrict(d.id)}>Chagua</button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                        {emptyErrs && !curDistrict && <p className={s.fieldMsg}>Chagua wilaya yako</p>}
                      </>
                    )}
                  </>
                )}
              </>
            )}

            {/* ─────────── HATUA: LENGO ─────────── */}
            {(cur === 'lengo' || cur === 'kilimo_lengo') && (
              <>
                {/* Existing destinations list */}
                {dests.filter(d => d.regionId).length > 0 && (
                  <div className={s.vtWrap} style={{ marginBottom: 10 }}>
                    <table className={s.vt}>
                      <colgroup>
                        <col style={{ width: 40 }} />
                        <col />
                        <col style={{ width: 76 }} />
                      </colgroup>
                      <thead>
                        <tr>
                          <th className={s.vtNum}>Na.</th>
                          <th style={{ paddingLeft: 12 }}>Unakotaka kwenda</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {dests.map((d, i) => {
                          if (!d.regionId) return null;
                          const rName = regions.find(r => r.id === Number(d.regionId))?.name ?? '';
                          const facs = destFacilities[
                            isWizara || d.anyDistrict || d.districtIds.length !== 1 ? `r:${d.regionId}` : `d:${d.districtIds[0]}`
                          ] || [];
                          const chosenFacs = facs.filter(f => d.facilityIds.includes(facId(f))).map(f => f.name);
                          const dists = (destDistricts[Number(d.regionId)] || [])
                            .filter(x => d.districtIds.includes(x.id)).map(x => x.name);
                          const sub = isWizara
                            ? chosenFacs.join(', ')
                            : d.anyDistrict ? 'Wilaya yoyote'
                            : dists.join(', ');
                          return (
                            <tr key={i}>
                              <td className={s.vtNum} style={{ fontWeight: 700 }}>{i + 1}</td>
                              <td style={{ padding: '10px 12px' }}>
                                <div style={{ fontWeight: 700 }}>{rName}</div>
                                {sub && <div style={{ fontSize: 12.5, color: '#55617F', marginTop: 2 }}>{sub}</div>}
                              </td>
                              <td style={{ textAlign: 'center', padding: '10px 4px' }}>
                                <button
                                  type="button"
                                  style={{ fontSize: 13, fontWeight: 700, color: '#D92D20', background: 'none', border: 'none', cursor: 'pointer' }}
                                  onClick={() => {
                                    const kept = dests.filter((_, idx) => idx !== i);
                                    setDests(kept.length ? kept : [emptyDest()]);
                                  }}
                                >
                                  Ondoa
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Add new destination */}
                {(dests.length < 5 || dests.some(d => !d.regionId)) && (
                  <div style={{marginBottom: 14}}>
                    {dests.filter(d => d.regionId).length === 0 && (
                      <p className={s.secHead}>Chagua mkoa wa kwanza</p>
                    )}

                    {/* Mkoa selection */}
                    {!newLengoRegion ? (
                      <>
                        <label className={s.label}>Mkoa</label>
                        <div className={s.searchBox}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                          <input placeholder="Tafuta mkoa..." value={mkSearch} onChange={e => setMkSearch(e.target.value)} />
                        </div>
                        <div className={s.vtWrap}>
                          <div className={s.vtScroll}>
                            <table className={s.vt}>
                              <thead><tr><th className={s.vtNum}>Na.</th><th>Mkoa</th><th className={s.vtAct}>Chagua</th></tr></thead>
                              <tbody>
                                {regionOptions
                                  .filter(r => !dests.some(d => String(d.regionId) === r.value))
                                  .filter(r => r.label.toLowerCase().includes(mkSearch.toLowerCase()))
                                  .map((r, idx) => (
                                  <tr key={r.value}>
                                    <td className={s.vtNum}>{idx + 1}</td>
                                    <td>{r.label}</td>
                                    <td className={s.vtAct}>
                                      <button type="button" className={s.cb}
                                        onClick={() => { setNewLengoRegion(Number(r.value)); setMkSearch(''); }}>
                                        Chagua
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <table className={s.sum}>
                          <tbody>
                            <tr>
                              <td className={s.sumK}>Mkoa</td>
                              <td className={s.sumV}>{regions.find(r => r.id === Number(newLengoRegion))?.name ?? ''}</td>
                              <td className={s.sumAct}><button type="button" className={s.badilisha} onClick={() => { setNewLengoRegion(''); setNewLengoHospSearch(''); }}>Badilisha</button></td>
                            </tr>
                          </tbody>
                        </table>

                        {/* Wizara: hospitali table */}
                        {isWizara && (
                          <>
                            <label className={s.label}>Chagua Hospitali za Lengo</label>
                            <div className={s.searchBox}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                              <input placeholder="Tafuta hospitali..." value={newLengoHospSearch} onChange={e => setNewLengoHospSearch(e.target.value)} />
                            </div>
                            <div className={s.vtWrap}>
                              <div className={s.vtScroll}>
                                <table className={s.vt}>
                                  <thead><tr><th className={s.vtNum}>Na.</th><th>Hospitali</th><th className={s.vtAct}>Chagua</th></tr></thead>
                                  <tbody>
                                    {newLengoHospitals
                                      .filter(f => f.name.toLowerCase().includes(newLengoHospSearch.toLowerCase()))
                                      .map((f, idx) => (
                                      <tr key={facId(f)}>
                                        <td className={s.vtNum}>{idx + 1}</td>
                                        <td>{f.name}<small>{(f as any).district}</small></td>
                                        <td className={s.vtAct}>
                                          <button type="button" className={s.cb}
                                            onClick={() => {
                                              const rid = Number(newLengoRegion);
                                              const existing = dests.find(d => Number(d.regionId) === rid);
                                              if (existing) {
                                                const id = facId(f);
                                                if (!existing.facilityIds.includes(id)) {
                                                  setDests(dests.map(d =>
                                                    Number(d.regionId) === rid
                                                      ? { ...d, facilityIds: [...d.facilityIds, id] }
                                                      : d
                                                  ));
                                                }
                                              } else {
                                                setDests([...dests.filter(d => d.regionId), { regionId: rid, anyDistrict: false, districtIds: [], facilityIds: [facId(f)] }]);
                                              }
                                              setRegModal({ kind: 'lengoAdded', name: f.name });
                                              setNewLengoRegion('');
                                              setNewLengoHospSearch('');
                                            }}>
                                            Chagua
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </>
                        )}

                        {/* Non-wizara: wilaya chips */}
                        {!isWizara && (
                          <>
                            <label className={s.label}>Halmashauri</label>
                            <div className={s.chipRow}>
                              {(destDistricts[Number(newLengoRegion)] || getDistrictsByRegion(Number(newLengoRegion)) as District[]).map((d) => (
                                <button key={d.id} type="button" className={s.chip}
                                  onClick={() => {
                                    const rid = Number(newLengoRegion);
                                    const existing = dests.findIndex(x => Number(x.regionId) === rid);
                                    if (existing >= 0) {
                                      setDests(dests.map((x, i) => i === existing
                                        ? { ...x, districtIds: [...x.districtIds, d.id], anyDistrict: false }
                                        : x
                                      ));
                                    } else {
                                      setDests([...dests.filter(x => x.regionId), { regionId: rid, anyDistrict: false, districtIds: [d.id], facilityIds: [] }]);
                                    }
                                    setRegModal({ kind: 'lengoAdded', name: d.name });
                                    setNewLengoRegion('');
                                  }}>
                                  {d.name}
                                </button>
                              ))}
                              <button type="button" className={s.chip}
                                onClick={() => {
                                  const rid = Number(newLengoRegion);
                                  setDests([...dests.filter(x => x.regionId), { regionId: rid, anyDistrict: true, districtIds: [], facilityIds: [] }]);
                                  setRegModal({ kind: 'lengoAdded', name: regions.find(r => r.id === rid)?.name ?? '' });
                                  setNewLengoRegion('');
                                }}>
                                Wilaya Yoyote
                              </button>
                            </div>
                          </>
                        )}
                      </>
                    )}

                    {dests.filter(d => d.regionId).length > 0 && !newLengoRegion && (
                      <button type="button" className={s.addMore}
                        onClick={() => setNewLengoRegion('')}>
                        + Ongeza Mkoa Mwingine
                      </button>
                    )}
                  </div>
                )}

                {emptyErrs && dests.filter(d => d.regionId).length === 0 && (
                  <p className={s.fieldMsg}>Chagua mkoa angalau mmoja</p>
                )}

                {/* Miaka ya kazi table */}
                <label className={s.label}>Umefanya kazi kwa miaka mingapi? <span className={s.req}>*</span></label>
                <div className={s.vtWrap}>
                  <table className={s.vt}>
                    <thead>
                      <tr><th className={s.vtNum}>Na.</th><th>Muda wa Kazi</th><th className={s.vtAct}>Chagua</th></tr>
                    </thead>
                    <tbody>
                      {YEARS.map((y, idx) => {
                        const lbl = y.value === '3' ? 'Miaka 3 au zaidi' : y.label;
                        const sel = years === y.value;
                        return (
                          <tr key={y.value} className={sel ? s.vtSel : ''}>
                            <td className={s.vtNum}>{idx + 1}</td>
                            <td>{lbl}</td>
                            <td className={s.vtAct}>
                              <button type="button" className={`${s.cb}${sel ? ' ' + s.cbOn : ''}`}
                                onClick={() => setYears(sel ? null : y.value)}>
                                {sel ? 'Chaguliwa' : 'Chagua'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {emptyErrs && !years && <p className={s.fieldMsg}>Chagua miaka ya kazi</p>}
              </>
            )}

            {/* ─────────── NAV ROW ─────────── */}
            <div className={s.navRow}>
              {step === 1 ? (
                <span className={s.haveAcc}>
                  Una akaunti?{' '}
                  <Link href="/login" className={s.haveAccLink}>Ingia</Link>
                </span>
              ) : (
                <button type="button" className={s.btnBack} onClick={back} disabled={sending}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                  Nyuma
                </button>
              )}

              {last ? (
                <button
                  type="button"
                  className={s.btnNextOut}
                  disabled={sending}
                  onClick={next}
                >
                  {sending ? (
                    <>
                      Inasajili
                      <span className={s.spinWrap}>
                        {[...Array(8)].map((_, i) => {
                          const angle = i * 45;
                          const r = 7;
                          const rad = (angle - 90) * Math.PI / 180;
                          const x = 8.5 + r * Math.cos(rad);
                          const y = 8.5 + r * Math.sin(rad);
                          return <span key={i} style={{ left: x, top: y, opacity: 0.25 + i * 0.107 }} />;
                        })}
                      </span>
                    </>
                  ) : 'Najisajili'}
                </button>
              ) : (
                <button
                  type="button"
                  className={`${s.btnNext}${!canNext ? ' ' + s.btnNextDis : ''}`}
                  disabled={sending}
                  onClick={next}
                >
                  {sending ? 'Inatuma...' : 'Endelea ›'}
                </button>
              )}
            </div>

          </div>{/* end .content */}
        </div>{/* end .card */}
      </div>{/* end .wrap */}

      {/* ─────────── MODALS ─────────── */}
      {regModal && (
        <div className={s.overlay} onClick={() => setRegModal(null)}>
          <div className={s.modal} onClick={e => e.stopPropagation()}>
            {regModal.kind === 'phoneInvalid' && (
              <>
                <div className={`${s.ck} ${s.ckRed}`}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </div>
                <p className={s.modTitle}>Namba Si Sahihi</p>
                <p className={s.modBody}>Namba ya simu uliyoandika si sahihi. Andika namba yenye tarakimu 10 (mfano: 0712345678).</p>
                <div className={s.modBtns}>
                  <button type="button" className={`${s.modBtn} ${s.modBtnBlue}`} onClick={() => setRegModal(null)}>Sawa, Nirekebishe</button>
                </div>
              </>
            )}
            {regModal.kind === 'phoneTaken' && (
              <>
                <div className={`${s.ck} ${s.ckBlue}`}>
                  <em className={s.ckLetter}>i</em>
                </div>
                <p className={s.modTitle}>Namba Imetumiwa</p>
                <p className={s.modBody}>Namba hii imetumiwa tayari na mtumiaji mwingine. Je, una akaunti? Jaribu kuingia.</p>
                <div className={s.modBtns}>
                  <Link href="/login" className={`${s.modBtn} ${s.modBtnBlue}`}>Ingia</Link>
                  <button type="button" className={`${s.modBtn} ${s.modBtnOut}`} onClick={() => setRegModal(null)}>Badilisha Namba</button>
                </div>
              </>
            )}
            {regModal.kind === 'kituoConfirm' && (
              <>
                <div className={`${s.ck} ${s.ckGreen}`}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#38a169" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <p className={s.modTitle}>Kituo Kimechaguliwa</p>
                <p className={s.modBody}><strong>{regModal.name}</strong> imechaguliwa kama kituo chako cha sasa.</p>
                <div className={s.modBtns}>
                  <button type="button" className={`${s.modBtn} ${s.modBtnBlue}`} onClick={() => setRegModal(null)}>Sawa</button>
                </div>
              </>
            )}
            {regModal.kind === 'lengoAdded' && (
              <>
                <div className={`${s.ck} ${s.ckGreen}`}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#38a169" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <p className={s.modTitle}>Lengo Limeongezwa</p>
                <p className={s.modBody}><strong>{regModal.name}</strong> imeongezwa kwenye orodha ya maeneo unayotaka kwenda.</p>
                <div className={s.modBtns}>
                  <button type="button" className={`${s.modBtn} ${s.modBtnBlue}`} onClick={() => setRegModal(null)}>Sawa</button>
                </div>
              </>
            )}
            {regModal.kind === 'validasi' && (
              <>
                <div className={`${s.ck} ${s.ckRed}`}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </div>
                <p className={s.modTitle}>{regModal.msg}</p>
                <p className={s.modBody}>Tafadhali kamilisha hatua hii kabla ya kuendelea.</p>
                <div className={s.modBtns}>
                  <button type="button" className={`${s.modBtn} ${s.modBtnBlue}`} onClick={() => setRegModal(null)}>Sawa</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
