'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icon from '@/components/register/Icon';
import s from '@/components/register/register.module.css';
import {
  Chosen, IdaraList, KadaPicker, Kosa, Label, ListHead, MasomoPicker, PhoneField, Progress, RegionGrid, SquareChips,
  Stepper, Summary, ThirdList, YearsBand, cx, type HaliNamba, type Opt,
} from '@/components/register/ui';
import {
  checkPhone,
  extractErrorMessage,
  getCadres,
  getDepartments,
  getDistricts,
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
import { useAuth } from '@/lib/auth';

const STEP_NAMES = ['Kwanza', 'Pili', 'Tatu', 'Nne', 'Tano', 'Sita', 'Saba', 'Nane'];
const ORD = ['kwanza', 'pili', 'tatu', 'nne', 'tano', 'sita', 'saba', 'nane'];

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

// ── Elimu ya Juu: Institutions ──────────────────────────────────────
const TCU_INSTITUTIONS: Opt[] = [
  { value: 'UDSM', label: 'Chuo Kikuu cha Dar es Salaam (UDSM)' },
  { value: 'UDOM', label: 'Chuo Kikuu cha Dodoma (UDOM)' },
  { value: 'SUA', label: 'Chuo Kikuu cha Kilimo Sokoine (SUA)' },
  { value: 'ARDHI', label: 'Chuo Kikuu cha Ardhi' },
  { value: 'MUHAS', label: 'Chuo Kikuu cha Muhimbili (MUHAS)' },
  { value: 'OUT', label: 'Chuo Kikuu Huria (OUT)' },
  { value: 'MZUMBE', label: 'Chuo Kikuu cha Mzumbe' },
  { value: 'NM_AIST', label: 'NM-AIST' },
  { value: 'MOCU', label: 'Chuo Kikuu cha Ushirika Moshi (MoCU)' },
  { value: 'IFM', label: 'Taasisi ya Fedha (IFM)' },
  { value: 'CBE', label: 'Chuo cha Biashara (CBE)' },
  { value: 'ISW', label: 'Taasisi ya Kazi ya Jamii (ISW)' },
  { value: 'TIA', label: 'Taasisi ya Uhasibu (TIA)' },
  { value: 'DUCE', label: 'DUCE' },
  { value: 'MUCE', label: 'MUCE' },
  { value: 'SUZA', label: 'Chuo Kikuu cha Zanzibar (SUZA)' },
  { value: 'DIT', label: 'DIT' },
];
const NACTVET_INSTITUTIONS: Opt[] = [
  { value: 'DTC', label: 'Dar es Salaam Technical College (DTC)' },
  { value: 'ATC', label: 'Arusha Technical College (ATC)' },
  { value: 'MBEYA_TC', label: 'Mbeya Technical College' },
  { value: 'DODOMA_TC', label: 'Dodoma Technical College' },
  { value: 'MOSHI_TC', label: 'Moshi Technical College' },
  { value: 'TANGA_TC', label: 'Tanga Technical College' },
  { value: 'MOROGORO_TC', label: 'Morogoro Technical College' },
  { value: 'MWANZA_TC', label: 'Mwanza Technical College' },
  { value: 'TABORA_TC', label: 'Tabora Technical College' },
  { value: 'SONGEA_TC', label: 'Songea Technical College' },
  { value: 'LINDI_TC', label: 'Lindi Technical College' },
  { value: 'MTWARA_TC', label: 'Mtwara Technical College' },
  { value: 'KIGOMA_TC', label: 'Kigoma Technical College' },
  { value: 'SHINYANGA_TC', label: 'Shinyanga Technical College' },
  { value: 'SINGIDA_TC', label: 'Singida Technical College' },
  { value: 'IRINGA_TC', label: 'Iringa Technical College' },
];
const VETA_INSTITUTIONS: Opt[] = [
  { value: 'VETA_DSM', label: 'VETA Dar es Salaam' },
  { value: 'VETA_ARUSHA', label: 'VETA Arusha' },
  { value: 'VETA_KILIMANJARO', label: 'VETA Kilimanjaro' },
  { value: 'VETA_MWANZA', label: 'VETA Mwanza' },
  { value: 'VETA_MBEYA', label: 'VETA Mbeya' },
  { value: 'VETA_DODOMA', label: 'VETA Dodoma' },
  { value: 'VETA_MOROGORO', label: 'VETA Morogoro' },
  { value: 'VETA_TANGA', label: 'VETA Tanga' },
  { value: 'VETA_TABORA', label: 'VETA Tabora' },
  { value: 'VETA_KIGOMA', label: 'VETA Kigoma' },
  { value: 'VETA_LINDI', label: 'VETA Lindi' },
  { value: 'VETA_MTWARA', label: 'VETA Mtwara' },
  { value: 'VETA_RUVUMA', label: 'VETA Ruvuma' },
  { value: 'VETA_SHINYANGA', label: 'VETA Shinyanga' },
  { value: 'VETA_SINGIDA', label: 'VETA Singida' },
  { value: 'VETA_IRINGA', label: 'VETA Iringa' },
  { value: 'VETA_KAGERA', label: 'VETA Kagera' },
  { value: 'VETA_MARA', label: 'VETA Mara' },
  { value: 'VETA_RUKWA', label: 'VETA Rukwa' },
  { value: 'VETA_PWANI', label: 'VETA Pwani' },
  { value: 'VETA_ZANZIBAR', label: 'VETA Zanzibar' },
];

// ── Elimu ya Juu: Education levels by category ──────────────────────
const TCU_ELIMU_OPTS: Opt[] = [
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
  { value: 'phd', label: 'Uzamivu (PhD)' },
];
const NACTVET_ELIMU_OPTS: Opt[] = [
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
];
const VETA_ELIMU_OPTS: Opt[] = [
  { value: 'certificate', label: 'Cheti (Certificate)' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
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
const TGHS_GRADES: Opt[] = ['A','B','C','D','E','F','G','H','I','J'].map(g => ({ value: `TGHS ${g}`, label: `TGHS ${g}` }));
const GENERAL_ELIMU_OPTS: Opt[] = [
  { value: 'certificate', label: 'Cheti (Certificate)' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
];

// ── TGTS (Education teachers) ────────────────────────────────────────
const TGTS_GRADES: Opt[] = ['A','B','C','D','E','F','G','H'].map(g => ({ value: `TGTS ${g}`, label: `TGTS ${g}` }));
function sliceTGTSOpts(level: string): Opt[] {
  if (level === 'certificate') return TGTS_GRADES.slice(0, 7); // A–G
  if (level === 'diploma')     return TGTS_GRADES.slice(2, 8); // C–H
  if (level === 'degree')      return TGTS_GRADES.slice(3, 8); // D–H
  if (level === 'masters' || level === 'phd') return TGTS_GRADES.slice(4, 8); // E–H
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
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
  { value: 'phd', label: 'Uzamivu (PhD)' },
];
function getKilimoElimuOpts(code: string): Opt[] {
  return KILIMO_HIGH_CADRES.has(code) ? KILIMO_ELIMU_HIGH_OPTS : KILIMO_ELIMU_ALL_OPTS;
}
// Ranges per design: cert→B, diploma→C-D, degree→D-G, masters→E-H, phd→F-H
function getKilimoTgsGrades(level: string): Opt[] {
  if (level === 'certificate') return TGS_GRADES.slice(1, 2);  // B
  if (level === 'diploma')     return TGS_GRADES.slice(2, 4);  // C–D
  if (level === 'degree')      return TGS_GRADES.slice(3, 7);  // D–G
  if (level === 'masters')     return TGS_GRADES.slice(4, 8);  // E–H
  if (level === 'phd')         return TGS_GRADES.slice(5, 8);  // F–H
  return TGS_GRADES.slice(1, 8); // B–H fallback
}

// ── LabTech TGS (filtered per education level) ────────────────────────
function getLabTechTgsGrades(level: string): Opt[] {
  if (level === 'certificate') return TGS_GRADES.slice(1, 3);  // B–C
  if (level === 'diploma')     return TGS_GRADES.slice(2, 4);  // C–D
  if (level === 'degree')      return TGS_GRADES.slice(3, 6);  // D–F
  if (level === 'masters' || level === 'phd') return TGS_GRADES.slice(5, 7); // F–G
  return TGS_GRADES.slice(1, 7); // B–G fallback
}

// ── Watumishi wa Umma TGS (filtered per cadre + education level) ──────
function getUmmaTgsGrades(cadreCode: string, level: string): Opt[] {
  if (cadreCode === 'VEO' || cadreCode === 'MEO') {
    if (level === 'certificate') return TGS_GRADES.slice(1, 2);  // B
    if (level === 'diploma')     return TGS_GRADES.slice(2, 5);  // C–E
    if (level === 'degree')      return TGS_GRADES.slice(3, 6);  // D–F
    if (level === 'masters' || level === 'phd') return TGS_GRADES.slice(4, 7); // E–G
  }
  if (cadreCode === 'WEO') {
    if (level === 'diploma')     return TGS_GRADES.slice(2, 4);  // C–D
    if (level === 'degree')      return TGS_GRADES.slice(3, 6);  // D–F
    if (level === 'masters' || level === 'phd') return TGS_GRADES.slice(4, 7); // E–G
  }
  if (cadreCode === 'HRO' || cadreCode === 'AO') {
    if (['degree', 'masters', 'phd'].includes(level)) return TGS_GRADES.slice(3, 7); // D–G
  }
  if (level === 'certificate') return TGS_GRADES.slice(1, 3);  // B–C
  if (level === 'diploma')     return TGS_GRADES.slice(2, 5);  // C–E
  if (level === 'degree')      return TGS_GRADES.slice(3, 7);  // D–G
  if (level === 'masters' || level === 'phd') return TGS_GRADES.slice(4, 8); // E–H
  return TGS_GRADES.slice(1, 8); // B–H fallback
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
const NACTVET_CHEO_OPTS: Opt[] = [
  { value: 'Instructor', label: 'Instructor' },
  { value: 'Senior Instructor', label: 'Senior Instructor' },
  { value: 'Principal Instructor', label: 'Principal Instructor' },
  { value: 'Lecturer', label: 'Lecturer' },
  { value: 'Senior Lecturer', label: 'Senior Lecturer' },
];
const VETA_CHEO_OPTS: Opt[] = [
  { value: 'Instructor Grade II', label: 'Instructor Grade II' },
  { value: 'Instructor Grade I', label: 'Instructor Grade I' },
  { value: 'Senior Instructor', label: 'Senior Instructor' },
  { value: 'Principal Instructor', label: 'Principal Instructor' },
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
  if (cat === 'nactvet') return NACTVET_CHEO_OPTS;
  if (cat === 'veta') return VETA_CHEO_OPTS;
  return [];
}
function getInstitutions(cat: string): Opt[] {
  if (cat === 'tcu') return TCU_INSTITUTIONS;
  if (cat === 'nactvet') return NACTVET_INSTITUTIONS;
  if (cat === 'veta') return VETA_INSTITUTIONS;
  return [];
}
function getInstitutionLabel(id: string, cat: string): string {
  return getInstitutions(cat).find(i => i.value === id)?.label || id;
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
  const skipKada = isUmma;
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
    if (isKilimo)   return ['utambulisho', 'idara', 'kada', 'kilimo_elimu', 'kilimo_ngazi', 'kituo', 'kilimo_lengo', 'miaka'];
    if (isHealth)   return ['utambulisho', 'idara', 'kada', 'afya_elimu', 'afya_ngazi', 'kituo', 'lengo', 'miaka'];
    if (skipKada)   return ['utambulisho', 'idara', 'umma_elimu', 'umma_ngazi', 'miaka', 'kituo', 'lengo'];
    return ['utambulisho', 'idara', 'kada', 'elimu_ngazi', 'kituo', 'lengo'];
  }, [isElimuJuu, isLabTech, isMsingi, isSekondari, isKilimo, isHealth, skipKada]);
  const cur = flow[step - 1] ?? 'utambulisho';
  const last = step === flow.length;

  const STEP_TITLES: Record<string, string> = {
    utambulisho: 'Utambulisho Wako',
    idara: 'Idara Yako',
    kada: isEducation ? 'Masomo Yako' : 'Kada Yako',
    fani: 'Fani / Utaalamu Wako',
    elimu: 'Kiwango cha Elimu',
    ngazi_cheo: 'Cheo na Ngazi ya Mshahara',
    ngazi: 'Ngazi ya Mshahara (TGS)',
    elimu_ngazi: 'Elimu na Ngazi ya Mshahara',
    edu_elimu: 'Kiwango cha Elimu',
    edu_ngazi: 'Ngazi ya Mshahara (TGTS)',
    afya_elimu: 'Kiwango cha Elimu',
    afya_ngazi: 'Ngazi ya Mshahara (TGHS)',
    umma_elimu: 'Kiwango cha Elimu',
    umma_ngazi: 'Ngazi ya Mshahara (TGS)',
    kilimo_elimu: 'Kiwango cha Elimu',
    kilimo_ngazi: 'Ngazi ya Mshahara (TGS)',
    kilimo_lengo: 'Unakotaka Kwenda',
    miaka: 'Miaka ya Kazi',
    kituo: 'Kituo Chako cha Sasa',
    lengo: 'Unakotaka Kwenda',
  };

  const STEP_LABELS = isElimuJuu
    ? ['Utambulisho', 'Idara', 'Fani', 'Elimu', 'Ngazi', 'Kituo', 'Lengo']
    : isLabTech
      ? ['Utambulisho', 'Idara', 'Elimu', 'Ngazi', 'Kituo', 'Lengo']
      : isMsingi
        ? ['Utambulisho', 'Idara', 'Elimu', 'Ngazi', 'Kituo', 'Lengo']
        : isSekondari
          ? ['Utambulisho', 'Idara', 'Elimu', 'Ngazi', 'Masomo', 'Kituo', 'Lengo']
          : isKilimo
            ? ['Utambulisho', 'Idara', 'Kada', 'Elimu', 'Ngazi', 'Kituo', 'Lengo', 'Miaka']
            : isHealth
              ? ['Utambulisho', 'Idara', 'Kada', 'Elimu', 'Ngazi', 'Kituo', 'Lengo', 'Miaka']
              : skipKada
                ? ['Utambulisho', 'Idara', 'Elimu', 'Ngazi', 'Miaka', 'Kituo', 'Lengo']
                : ['Utambulisho', 'Idara', 'Kada', 'Elimu/Ngazi', 'Kituo', 'Lengo'];

  const cadre = cadres.find((c) => c.code === cadreCode);
  const needsSubjects = isEducation
    ? !!educationLevel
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
  const showFacility = isHealth || isEducation;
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
      .then((list) => { if (alive) setUmmaCadres(list); })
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
    const match = cadres.find((c) => c.level === educationLevel);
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
    let alive = true;
    getDistricts(Number(curRegion))
      .then((list) => { if (alive) setCurDistricts(list); })
      .catch(() => { if (alive) setCurDistricts([]); });
    return () => { alive = false; };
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
      getFacilitiesByRegion(Number(curRegion), 'health', undefined, 'wizara_afya')
        .then((list) => { if (alive) setCurFacilities(list); })
        .catch(() => { if (alive) setCurFacilities([]); })
        .finally(done);
    } else {
      if (!curDistrict) { setCurFacilities([]); done(); return; }
      getFacilities(Number(curDistrict), category as 'health' | 'education', subjectLevel)
        .then((list) => { if (alive) setCurFacilities(list); })
        .catch(() => { if (alive) setCurFacilities([]); })
        .finally(done);
    }
    return () => { alive = false; };
  }, [curRegion, curDistrict, isWizara, showFacility, category, subjectLevel]);

  /* ── Wilaya za mikoa ya lengo ── */
  useEffect(() => {
    dests.forEach((d) => {
      const rid = Number(d.regionId);
      if (!rid || destDistricts[rid]) return;
      getDistricts(rid)
        .then((list) => setDestDistricts((m) => ({ ...m, [rid]: list })))
        .catch(() => {});
    });
  }, [dests, destDistricts]);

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
      const load = isWizara
        ? getFacilitiesByRegion(rid, 'health', undefined, 'wizara_afya')
        : key.startsWith('r:')
          ? getFacilitiesByRegion(rid, category as 'health' | 'education')
          : getFacilities(Number(key.slice(2)), category as 'health' | 'education', subjectLevel);
      load
        .then((list) => setDestFacilities((m) => ({ ...m, [key]: list })))
        .catch(() => {});
    });
  }, [dests, destFacilities, isWizara, showFacility, category, subjectLevel]);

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
    if (isUmma && cadres.length > 0 && !cadreCode) return 'Chagua kada yako';
    return null;
  };

  /** Hali ya namba: tupu → hakuna; si sahihi → "si_sahihi"; vinginevyo hali ya server. */
  const haliOf = (v: string, check: CheckState): HaliNamba => {
    const c = clean(v);
    if (!c) return null;
    if (!PHONE_RE.test(c)) return 'si_sahihi';
    return check === 'taken' ? 'imetumika' : check === 'available' ? 'huru' : null;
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
          return { value: d.code, label: kilimo ? 'Kilimo na Ufugaji' : d.name, icon };
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [departments],
  );
  const regionOptions: Opt[] = useMemo(
    () => regions.map((r) => ({ value: String(r.id), label: r.name })),
    [regions],
  );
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
        if (isUmma) return cadres.length === 0 ? true : !!cadreCode;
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
        return filled.length > 0 && filled.every((d) => d.districtIds.length > 0);
      }
      case 'miaka':
        return true;
      case 'kituo':
        if (!curRegion) return false;
        if (isElimuJuu) return !!institutionId;
        return isWizara ? !!curFacility : !!curDistrict;
      case 'lengo':
        if (!years) return false;
        return dests.length > 0 && dests.every(destComplete);
      default:
        return false;
    }
  }, [
    cur, nameError, phoneError, altError, primaryCheck, altCheck, category, isHealth, sector,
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
        cadre_code: isLabTech ? 'LAB_TECH_SCHOOL' : cadreCode,
        subjects: selectedSubjects,
        current_station,
        desired_destinations,
        years_of_service: years ? Number(years) : null,
        education_level: educationLevelFull || undefined,
        salary_grade: salaryGrade || undefined,
        cheo: isElimuJuu ? cheo : undefined,
        fani: isElimuJuu ? fani : undefined,
        institution_name: isElimuJuu ? getInstitutionLabel(institutionId, effectiveCat) : undefined,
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
    if (!canNext) {
      /* Endelea haiendi: onyesha makosa, kisha shuka hadi la kwanza */
      setAttempted(true);
      requestAnimationFrame(() =>
        document.querySelector('[data-kosa]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      );
      return;
    }
    setAttempted(false);
    if (!last) setStep(step + 1);
    else submit();
  };
  const back = () => {
    setError(null);
    setAttempted(false);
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
    <div className={s.page}>
      {step === 1 && (
        <Link href="/login" className={s.back}>
          <Icon name="chevronLeft" size={16} strokeWidth={2.6} /> Rudi
        </Link>
      )}

      <div className={s.content}>
        <h1 className={s.title}>
          Jaza <span>Taarifa Zako</span>
        </h1>
        <p className={s.subtitle}>Jaza taarifa chache tu ili ujisajili.</p>

        <Stepper steps={STEP_LABELS} current={step} />

        <div className={s.stepHead}>
          <b>Hatua ya {STEP_NAMES[step - 1]}:</b>
          <h2>{STEP_TITLES[cur]}</h2>
        </div>

        {error && (
          <div className={s.banner} role="alert">
            <Icon name="alert" size={16} strokeWidth={2} />
            <span>{error}</span>
          </div>
        )}

        {/* ─────────── HATUA: UTAMBULISHO ─────────── */}
        {cur === 'utambulisho' && (
          <>
            <Label icon="userCircle">Jina Kamili</Label>
            <input
              className={s.input}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Mfano: Kieffer Madyedye"
              autoComplete="name"
            />
            {attempted && nameError && <Kosa>{nameError}</Kosa>}

            <Label icon="phone">Namba ya Simu</Label>
            <PhoneField
              value={phone}
              onChange={setPhone}
              placeholder="0712345678"
              hali={haliOf(phone, primaryCheck)}
              checking={!phoneError && primaryCheck === 'checking'}
            />
            {attempted && !clean(phone) && <Kosa>{phoneError}</Kosa>}

            <Label icon="waLogo">Namba ya WhatsApp</Label>
            <PhoneField
              value={whatsapp}
              onChange={setWhatsapp}
              placeholder="0623456789"
              hali={haliOf(whatsapp, altCheck)}
              checking={!altError && altCheck === 'checking'}
            />
            {attempted && !clean(whatsapp) && <Kosa>{altError}</Kosa>}
          </>
        )}

        {/* ─────────── HATUA: IDARA ─────────── */}
        {cur === 'idara' && (
          <>
            <p className={s.hint}>Unafanya kazi katika idara gani?</p>
            {deptError && !loadingDepts && (
              <div className={s.banner} role="alert">
                <Icon name="alert" size={16} strokeWidth={2} />
                <span>{deptError}</span>
              </div>
            )}
            <Label icon="layers" err={attempted ? idaraErr() : null}>Chagua Idara</Label>
            {loadingDepts ? (
              <div className={s.loadRow}><span className={s.spin} /> Inapakia idara...</div>
            ) : (
              <IdaraList
                title="Idara"
                options={deptOptions}
                value={category || null}
                onChange={changeCategory}
                branchOf={branchOf}
                branchValue={branchValue}
                onBranch={onBranch}
                kada={isUmma ? { options: cadreOptions, value: cadreCode || null, onChange: changeCadre } : undefined}
              />
            )}

            {/* Elimu ya Juu: chagua TCU / NACTVET / VETA */}
            {isElimuJuuSelected && (
              <>
                <Label
                  icon="graduation"
                  err={attempted && !elimuJuuType ? 'Chagua aina ya chuo' : null}
                >
                  Aina ya Chuo
                </Label>
                <SquareChips
                  options={ELIMU_JUU_TYPES}
                  value={elimuJuuType ? [elimuJuuType] : []}
                  onToggle={(v) => setElimuJuuType(elimuJuuType === v ? '' : v as 'tcu' | 'nactvet' | 'veta')}
                />
              </>
            )}

            {/* Umma: idara haina kada bado */}
            {isUmma && !loadingCadres && cadres.length === 0 && (
              <p className={s.noteBlue}>
                Idara hii haijawekwa kada bado — unaweza kuendelea; utapatanishwa na wenzako wote wa idara hii.
              </p>
            )}
          </>
        )}

        {/* ─────────── HATUA: MASOMO (Elimu) ─────────── */}
        {cur === 'kada' && isEducation && (
          <>
            <Summary
              rows={[
                { k: 'Idara', icon: 'graduation', v: 'Elimu' },
                {
                  k: 'Ngazi',
                  icon: educationLevel === 'Primary' ? 'abc' : 'notes',
                  v: educationLevel === 'Primary' ? 'Mwalimu wa Msingi' : 'Mwalimu wa Sekondari',
                },
              ]}
            />
            <Label
              icon="tag"
              note="chagua 2"
              err={
                attempted && selectedSubjects.length < 2
                  ? selectedSubjects.length === 0
                    ? 'Chagua masomo 2'
                    : 'Chagua somo la pili'
                  : null
              }
            >
              Masomo unayofundisha
            </Label>
            <MasomoPicker
              options={subjects.map((x) => ({ value: x.code, label: x.name }))}
              value={selectedSubjects}
              onChange={setSelectedSubjects}
              max={2}
            />
          </>
        )}

        {/* ─────────── HATUA: KADA (Afya / Umma) ─────────── */}
        {cur === 'kada' && !isEducation && (
          <>
            <Summary
              rows={
                isHealth
                  ? [
                      { k: 'Idara', icon: 'afya', v: 'Afya' },
                      {
                        k: 'Wizara',
                        icon: sector === 'wizara_afya' ? 'medCross' : 'mapPin',
                        v: sector === 'wizara_afya' ? 'Wizara ya Afya' : 'TAMISEMI',
                      },
                    ]
                  : [{ k: 'Idara', icon: 'idBadge', v: deptName }]
              }
            />
            <Label
              icon="idBadge"
              note="chagua moja"
              err={attempted && cadres.length > 0 && !cadreCode ? 'Chagua kada yako' : null}
            >
              Kada yako
            </Label>
            {loadingCadres ? (
              <div className={s.loadRow}><span className={s.spin} /> Inapakia kada...</div>
            ) : cadres.length === 0 ? (
              <p className={s.noteBlue}>
                Idara hii haijawekwa kada bado — unaweza kuendelea; utapatanishwa na wenzako wote wa idara hii.
              </p>
            ) : (
              <KadaPicker
                group={groupLabel}
                options={cadreOptions}
                value={cadreCode || null}
                onChange={changeCadre}
                mfano={isHealth ? 'ANO' : 'VEO'}
              />
            )}
          </>
        )}

        {/* ─────────── HATUA: FANI (Elimu ya Juu) ─────────── */}
        {cur === 'fani' && (
          <>
            <p className={s.hint}>
              {isTCU ? 'Unafundisha au kufanyia kazi fani gani chuoni?' :
               isNACTVET ? 'Unafundisha fani gani kwenye chuo cha ufundi?' :
               'Unafundisha fani gani kwenye kituo cha VETA?'}
            </p>
            <Label icon="tag" err={attempted && fani.trim().length < 2 ? 'Andika fani yako' : null}>
              Fani / Kazi unayoifanya
            </Label>
            <input
              className={s.input}
              value={fani}
              onChange={(e) => setFani(e.target.value)}
              placeholder="Mfano: Uhandisi wa Kompyuta, Madawa, Historia..."
              autoComplete="off"
            />
          </>
        )}

        {/* ─────────── HATUA: ELIMU (Elimu ya Juu / Lab Tech) ─────────── */}
        {cur === 'elimu' && (
          <>
            <p className={s.hint}>Chagua kiwango chako cha elimu.</p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>
              Kiwango cha Elimu
            </Label>
            <SquareChips
              options={getElimuOpts(effectiveCat, isLabTech)}
              value={educationLevelFull ? [educationLevelFull] : []}
              onToggle={(v) => setEducationLevelFull(educationLevelFull === v ? '' : v)}
            />
          </>
        )}

        {/* ─────────── HATUA: NGAZI + CHEO (Elimu ya Juu) ─────────── */}
        {cur === 'ngazi_cheo' && (
          <>
            <Label icon="idBadge" err={attempted && !cheo ? 'Chagua cheo chako' : null}>
              Cheo chako
            </Label>
            <SquareChips
              options={getCheoOpts(effectiveCat)}
              value={cheo ? [cheo] : []}
              onToggle={(v) => setCheo(cheo === v ? '' : v)}
            />
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>
              Ngazi ya Mshahara {isTCU ? '(PUTS)' : isNACTVET ? '(PHTS/PTSS)' : '(VTS)'}
            </Label>
            <SquareChips
              options={getGradeOpts(effectiveCat)}
              value={salaryGrade ? [salaryGrade] : []}
              onToggle={(v) => setSalaryGrade(salaryGrade === v ? '' : v)}
            />
          </>
        )}

        {/* ─────────── HATUA: NGAZI (Lab Technician) ─────────── */}
        {cur === 'ngazi' && (
          <>
            <p className={s.hint}>Ngazi inategemea elimu yako: {educationLevelFull || '—'}.</p>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>
              Ngazi ya Mshahara (TGS)
            </Label>
            <SquareChips
              options={getLabTechTgsGrades(educationLevelFull)}
              value={salaryGrade ? [salaryGrade] : []}
              onToggle={(v) => setSalaryGrade(salaryGrade === v ? '' : v)}
            />
          </>
        )}

        {/* ─────────── HATUA: ELIMU + NGAZI (Afya / Utawala / Kilimo) ─────────── */}
        {cur === 'elimu_ngazi' && (
          <>
            <p className={s.hint}>Jaza kiwango chako cha elimu na ngazi ya mshahara.</p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>
              Kiwango cha Elimu
            </Label>
            <SquareChips
              options={GENERAL_ELIMU_OPTS}
              value={educationLevelFull ? [educationLevelFull] : []}
              onToggle={(v) => setEducationLevelFull(educationLevelFull === v ? '' : v)}
            />
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>
              Ngazi ya Mshahara {isHealth ? '(TGHS)' : '(TGS)'}
            </Label>
            <SquareChips
              options={isHealth ? TGHS_GRADES : TGS_GRADES}
              value={salaryGrade ? [salaryGrade] : []}
              onToggle={(v) => setSalaryGrade(salaryGrade === v ? '' : v)}
            />
          </>
        )}

        {/* ─────────── HATUA: KILIMO ELIMU ─────────── */}
        {cur === 'kilimo_elimu' && (
          <>
            <p className={s.hint}>
              {KILIMO_HIGH_CADRES.has(cadreCode)
                ? 'BVM na Mhandisi wa Kilimo wanahitaji angalau Shahada.'
                : 'Chagua kiwango chako cha elimu.'}
            </p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>
              Kiwango cha Elimu
            </Label>
            <SquareChips
              options={getKilimoElimuOpts(cadreCode)}
              value={educationLevelFull ? [educationLevelFull] : []}
              onToggle={(v) => {
                const prev = educationLevelFull;
                setEducationLevelFull(educationLevelFull === v ? '' : v);
                if (prev !== v) setSalaryGrade('');
              }}
            />
          </>
        )}

        {/* ─────────── HATUA: KILIMO NGAZI ─────────── */}
        {cur === 'kilimo_ngazi' && (
          <>
            <p className={s.hint}>Ngazi inategemea elimu yako: {educationLevelFull || '—'}.</p>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>
              Ngazi ya Mshahara (TGS)
            </Label>
            <SquareChips
              options={getKilimoTgsGrades(educationLevelFull)}
              value={salaryGrade ? [salaryGrade] : []}
              onToggle={(v) => setSalaryGrade(salaryGrade === v ? '' : v)}
            />
          </>
        )}

        {/* ─────────── HATUA: EDU ELIMU (Msingi / Sekondari) ─────────── */}
        {cur === 'edu_elimu' && (
          <>
            <p className={s.hint}>Chagua sifa yako ya masomo (kiwango cha elimu ulichopata).</p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>
              Kiwango cha Elimu
            </Label>
            <SquareChips
              options={GENERAL_ELIMU_OPTS}
              value={educationLevelFull ? [educationLevelFull] : []}
              onToggle={(v) => {
                const prev = educationLevelFull;
                setEducationLevelFull(educationLevelFull === v ? '' : v);
                if (prev !== v) setSalaryGrade('');
              }}
            />
          </>
        )}

        {/* ─────────── HATUA: EDU NGAZI (Msingi / Sekondari — TGTS) ─────────── */}
        {cur === 'edu_ngazi' && (
          <>
            <p className={s.hint}>Ngazi yako inategemea elimu yako: {educationLevelFull || '—'}.</p>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>
              Ngazi ya Mshahara (TGTS)
            </Label>
            <SquareChips
              options={sliceTGTSOpts(educationLevelFull)}
              value={salaryGrade ? [salaryGrade] : []}
              onToggle={(v) => setSalaryGrade(salaryGrade === v ? '' : v)}
            />
          </>
        )}

        {/* ─────────── HATUA: AFYA ELIMU ─────────── */}
        {cur === 'afya_elimu' && (
          <>
            <p className={s.hint}>Chagua kiwango chako cha elimu.</p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>
              Kiwango cha Elimu
            </Label>
            <SquareChips
              options={HEALTH_ELIMU_OPTS}
              value={educationLevelFull ? [educationLevelFull] : []}
              onToggle={(v) => {
                const prev = educationLevelFull;
                setEducationLevelFull(educationLevelFull === v ? '' : v);
                if (prev !== v) setSalaryGrade('');
              }}
            />
          </>
        )}

        {/* ─────────── HATUA: AFYA NGAZI ─────────── */}
        {cur === 'afya_ngazi' && (
          <>
            <p className={s.hint}>Chagua ngazi yako ya mshahara (TGHS).</p>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>
              Ngazi ya Mshahara (TGHS)
            </Label>
            <SquareChips
              options={TGHS_GRADES}
              value={salaryGrade ? [salaryGrade] : []}
              onToggle={(v) => setSalaryGrade(salaryGrade === v ? '' : v)}
            />
          </>
        )}

        {/* ─────────── HATUA: UMMA ELIMU (Watumishi wa Umma) ─────────── */}
        {cur === 'umma_elimu' && (
          <>
            <p className={s.hint}>Chagua kiwango chako cha elimu.</p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>
              Kiwango cha Elimu
            </Label>
            <SquareChips
              options={GENERAL_ELIMU_OPTS}
              value={educationLevelFull ? [educationLevelFull] : []}
              onToggle={(v) => {
                const prev = educationLevelFull;
                setEducationLevelFull(educationLevelFull === v ? '' : v);
                if (prev !== v) setSalaryGrade('');
              }}
            />
          </>
        )}

        {/* ─────────── HATUA: UMMA NGAZI (Watumishi wa Umma — TGS) ─────────── */}
        {cur === 'umma_ngazi' && (
          <>
            <p className={s.hint}>Ngazi inategemea cheo na elimu yako.</p>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>
              Ngazi ya Mshahara (TGS)
            </Label>
            <SquareChips
              options={getUmmaTgsGrades(cadreCode, educationLevelFull)}
              value={salaryGrade ? [salaryGrade] : []}
              onToggle={(v) => setSalaryGrade(salaryGrade === v ? '' : v)}
            />
          </>
        )}

        {/* ─────────── HATUA: KILIMO LENGO ─────────── */}
        {cur === 'kilimo_lengo' && (
          <>
            <p className={s.hint}>Chagua hadi mikoa 3 unayotaka kuhamia (Mkoa + Halmashauri).</p>
            {dests.map((d, i) => (
              <div key={i} className={s.target}>
                <div className={s.targetHead}>
                  <span className={s.num}>{i + 1}</span>
                  <b>Lengo la {ORD[i] ?? i + 1}</b>
                  {dests.length > 1 && (
                    <button
                      type="button"
                      className={s.tgDel}
                      aria-label="Futa lengo"
                      onClick={() => {
                        const kept = dests.filter((_, idx) => idx !== i);
                        setDests(kept.length ? kept : [emptyDest()]);
                      }}
                    >
                      <Icon name="xSquare" size={16} strokeWidth={2} />
                    </button>
                  )}
                </div>
                <Label icon="mapFold" err={attempted && !d.regionId ? 'Chagua mkoa' : null}>Mkoa</Label>
                {!d.regionId ? (
                  <RegionGrid
                    options={regionOptions}
                    value={null}
                    hidden={dests.filter((_, idx) => idx !== i && !!dests[idx].regionId).map((dx) => String(dx.regionId))}
                    onPick={(v) => updateDest(i, { regionId: Number(v), districtIds: [], anyDistrict: false, facilityIds: [] })}
                  />
                ) : (
                  <Chosen
                    icon="mapFold"
                    text={regionName(d.regionId)}
                    onChange={() => updateDest(i, { regionId: '', districtIds: [], anyDistrict: false, facilityIds: [] })}
                  />
                )}
                {d.regionId !== '' && (
                  <>
                    <Label icon="mapPin" err={attempted && d.districtIds.length === 0 ? 'Chagua halmashauri' : null}>
                      Halmashauri
                    </Label>
                    {d.districtIds.length > 0 ? (
                      <Chosen
                        icon="mapPin"
                        text={(destDistricts[Number(d.regionId)] || []).find((x) => x.id === d.districtIds[0])?.name || ''}
                        onChange={() => updateDest(i, { districtIds: [], anyDistrict: false })}
                      />
                    ) : (destDistricts[Number(d.regionId)] || []).length === 0 ? (
                      <div className={s.loadRow}><span className={s.spin} /> Inapakia halmashauri...</div>
                    ) : (
                      <SquareChips
                        options={(destDistricts[Number(d.regionId)] || []).map((x) => ({ value: String(x.id), label: x.name }))}
                        value={[]}
                        onToggle={(v) => updateDest(i, { districtIds: [Number(v)], anyDistrict: false })}
                      />
                    )}
                  </>
                )}
              </div>
            ))}
            {dests.length < 3 && dests.some((d) => d.regionId && d.districtIds.length > 0) && (
              <button type="button" className={s.add} onClick={() => setDests([...dests, emptyDest()])}>
                + Ongeza Mkoa Mwingine
              </button>
            )}
          </>
        )}

        {/* ─────────── HATUA: MIAKA YA KAZI ─────────── */}
        {cur === 'miaka' && (
          <>
            <p className={s.hint}>Umefanya kazi katika sekta hii kwa miaka mingapi?</p>
            <Label icon="calendar">
              Miaka ya Kazi <span className="text-brand-grey-400 font-normal">(hiari)</span>
            </Label>
            <YearsBand options={YEARS} value={years} onChange={setYears} />
          </>
        )}

        {/* ─────────── HATUA: KITUO CHA SASA ─────────── */}
        {cur === 'kituo' && (
          <>
            <p className={s.hint}>Unafanya kazi wapi kwa sasa?</p>

            {isElimuJuu ? (
              <>
                <Label icon="mapFold" err={attempted && !curRegion ? 'Chagua mkoa wako' : null}>Mkoa Wako</Label>
                {!curRegion ? (
                  <RegionGrid options={regionOptions} value={null} onPick={(v) => { setCurRegion(Number(v)); }} />
                ) : (
                  <Chosen icon="mapFold" text={regionName(curRegion)} onChange={() => { setCurRegion(''); setInstitutionId(''); }} />
                )}
                {curRegion !== '' && (
                  <>
                    <Label icon="graduation" err={attempted && !institutionId ? 'Chagua chuo chako' : null}>
                      {isTCU ? 'Chuo Chako cha Sasa' : isNACTVET ? 'Chuo cha Ufundi Chako' : 'Kituo cha VETA Chako'}
                    </Label>
                    {institutionId ? (
                      <Chosen icon="graduation" text={getInstitutionLabel(institutionId, effectiveCat)} onChange={() => setInstitutionId('')} />
                    ) : (
                      <SquareChips
                        options={getInstitutions(effectiveCat)}
                        value={[]}
                        onToggle={(v) => setInstitutionId(v)}
                      />
                    )}
                  </>
                )}
              </>
            ) : (
              <>
            <Progress
              items={[
                { l: 'Mkoa', i: 'mapFold' },
                ...(needDistrict ? [{ l: 'Wilaya', i: 'mapPin' }] : []),
                ...(third ? [{ l: third.chip, i: third.icon }] : []),
              ]}
              at={!curRegion ? 0 : needDistrict && !curDistrict ? 1 : third ? 2 : 1}
            />

            <Label icon="mapFold" err={attempted && !curRegion ? 'Chagua mkoa wako' : null}>Mkoa Wako</Label>
            {!curRegion ? (
              <RegionGrid
                options={regionOptions}
                value={null}
                onPick={(v) => { setCurRegion(Number(v)); }}
              />
            ) : (
              <Chosen
                icon="mapFold"
                text={regionName(curRegion)}
                onChange={() => { setCurRegion(''); setCurDistrict(''); setCurFacility(''); setCurThirdOpen(false); }}
              />
            )}

            {needDistrict && curRegion !== '' && (
              <>
                <Label
                  icon="mapPin"
                  err={attempted && curDistrict === '' ? 'Chagua wilaya yako' : null}
                >
                  Wilaya
                </Label>
                {curDistrict === '' ? (
                  <SquareChips
                    options={districtOptions}
                    value={[]}
                    onToggle={(v) => { setCurDistrict(Number(v)); setCurThirdOpen(false); }}
                  />
                ) : (
                  <Chosen
                    icon="mapPin"
                    text={curDistricts.find((d) => d.id === Number(curDistrict))?.name || ''}
                    onChange={() => { setCurDistrict(''); setCurFacility(''); setCurThirdOpen(false); }}
                  />
                )}
              </>
            )}

            {third && curRegion !== '' && (isWizara || curDistrict !== '') && (
              <>
                <Label
                  icon={third.icon}
                  note={third.lazima ? undefined : 'hiari'}
                  err={third.lazima && attempted && !curFacility ? 'Chagua hospitali yako' : null}
                >
                  {curFacility ? third.yako : third.chagua}
                </Label>
                {curFacility ? (
                  <Chosen
                    icon={third.icon}
                    text={curFacFacility?.name || 'Imechaguliwa'}
                    onChange={() => setCurFacility('')}
                  />
                ) : third.lazima || curThirdOpen ? (
                  <ThirdList
                    head={`${third.chip === 'Shule' ? 'SHULE' : third.chip === 'Kituo' ? 'VITUO' : 'HOSPITALI'} · ${
                      isWizara ? regionName(curRegion) : curDistricts.find((d) => d.id === Number(curDistrict))?.name || ''
                    }`}
                    options={thirdOptions(curFacilities)}
                    value={[]}
                    onToggle={(v) => setCurFacility(v)}
                    placeholder={third.tafuta}
                    skipLabel={third.lazima ? undefined : `Ruka – sitaki kuchagua ${third.neno}`}
                    loading={loadingFacilities}
                    onClose={third.lazima ? undefined : () => setCurThirdOpen(false)}
                  />
                ) : (
                  <button type="button" className={s.addOpt} onClick={() => setCurThirdOpen(true)}>
                    + Chagua {third.chip === 'Shule' ? 'shule' : 'kituo'} (hiari)
                  </button>
                )}
              </>
            )}
              </>
            )}
          </>
        )}

        {/* ─────────── HATUA: LENGO ─────────── */}
        {cur === 'lengo' && (
          <>
            <p className={s.hint}>Chagua mkoa (au mikoa) unayotaka kuhamia.</p>

            {isElimuJuu ? (
              <>
                <p className={s.hint}>Chagua chuo unachotaka kuhamia.</p>
                {dests.map((d, i) => (
                  <div key={i} className={s.target}>
                    <div className={s.targetHead}>
                      <span className={s.num}>{i + 1}</span>
                      <b>Chuo cha {ORD[i] ?? i + 1}</b>
                    </div>
                    <Label icon="mapFold" err={attempted && !d.regionId ? 'Chagua mkoa' : null}>Mkoa</Label>
                    {!d.regionId ? (
                      <RegionGrid
                        options={regionOptions}
                        value={null}
                        hidden={dests.filter((_, idx) => idx !== i && !!dests[idx].regionId).map(dx => String(dx.regionId))}
                        onPick={(v) => updateDest(i, { regionId: Number(v), facilityIds: [], anyDistrict: false, districtIds: [] })}
                      />
                    ) : (
                      <Chosen icon="mapFold" text={regionName(d.regionId)} onChange={() => updateDest(i, { regionId: '', facilityIds: [], anyDistrict: false, districtIds: [] })} />
                    )}
                    {d.regionId !== '' && (
                      <>
                        <Label icon="graduation" err={attempted && d.facilityIds.length === 0 ? 'Chagua chuo' : null}>
                          {isTCU ? 'Chuo unachotaka kwenda' : isNACTVET ? 'Chuo cha Ufundi' : 'Kituo cha VETA'}
                        </Label>
                        {d.facilityIds[0] ? (
                          <Chosen icon="graduation" text={getInstitutionLabel(d.facilityIds[0], effectiveCat)} onChange={() => updateDest(i, { facilityIds: [] })} />
                        ) : (
                          <SquareChips
                            options={getInstitutions(effectiveCat)}
                            value={[]}
                            onToggle={(v) => updateDest(i, { facilityIds: [v] })}
                          />
                        )}
                      </>
                    )}
                  </div>
                ))}
                {dests.length < 5 && dests.every(destComplete) && (
                  <button type="button" className={s.add} onClick={() => setDests([...dests, emptyDest()])}>
                    + Ongeza Chuo Kingine
                  </button>
                )}
                <Label icon="calendar" err={attempted && !years ? 'Chagua miaka ya kazi' : null}>
                  Umefanya kazi kwa miaka mingapi?
                </Label>
                <YearsBand options={YEARS} value={years} onChange={setYears} />
              </>
            ) : (
              <>
            {editIdx !== null && dests[editIdx] ? (
              <div className={s.target}>
                <div className={s.targetHead}>
                  <span className={s.num}>{editIdx + 1}</span>
                  <b>Mkoa wa {ORD[editIdx] ?? editIdx + 1}</b>
                </div>

                <Progress
                  items={[
                    { l: 'Mkoa', i: 'mapFold' },
                    ...(needDistrict ? [{ l: 'Wilaya', i: 'mapPin' }] : []),
                    ...(third ? [{ l: third.chip === 'Hospitali ya Rufaa' ? 'Hospitali' : third.chip, i: third.icon }] : []),
                  ]}
                  at={!dests[editIdx].regionId ? 0 : dests[editIdx].facilityIds.length > 0 && third ? 2 : 1}
                />

                <Label icon="mapFold" err={attempted && !dests[editIdx].regionId ? 'Chagua mkoa unaotaka kwenda' : null}>
                  Mkoa
                </Label>
                {!dests[editIdx].regionId ? (
                  <RegionGrid
                    options={regionOptions}
                    value={null}
                    hidden={dests.filter((_, i) => i !== editIdx).map((d) => String(d.regionId))}
                    onPick={(v) => {
                      /* Mkoa peke yake unatosha: wilaya inakuwa "Wilaya yoyote" na inajifunga */
                      updateDest(editIdx, {
                        regionId: Number(v),
                        districtIds: [],
                        anyDistrict: !isWizara,
                        facilityIds: [],
                      });
                      /* Wilaya zinafunguka wazi, "Wilaya yoyote" ikiwa imewaka tayari */
                      setDistOpen(true);
                      setThirdOpen(false);
                      setCurThirdOpen(false);
                    }}
                  />
                ) : (
                  <Chosen
                    icon="mapFold"
                    text={regionName(dests[editIdx].regionId)}
                    onChange={() => {
                      updateDest(editIdx, { regionId: '', districtIds: [], anyDistrict: false, facilityIds: [] });
                      setDistOpen(true);
                      setThirdOpen(false);
                      setCurThirdOpen(false);
                    }}
                  />
                )}

                {needDistrict && dests[editIdx].regionId !== '' && (
                  <>
                    <Label
                      icon="mapPin"
                      note="moja au zaidi"
                      err={
                        attempted && !dests[editIdx].anyDistrict && dests[editIdx].districtIds.length === 0
                          ? 'Chagua wilaya ya mkoa huu'
                          : null
                      }
                    >
                      Wilaya za lengo
                    </Label>
                    {(dests[editIdx].anyDistrict || dests[editIdx].districtIds.length > 0) && !distOpen ? (
                      <Chosen
                        icon="mapPin"
                        text={dests[editIdx].anyDistrict ? 'Wilaya yoyote' : edDistNames.join(', ')}
                        onChange={() => setDistOpen(true)}
                      />
                    ) : (
                      <>
                        <ListHead k={`WILAYA · ${regionName(dests[editIdx].regionId)}`} n={edDistricts.length} />
                        <SquareChips
                          options={edDistricts.map((d) => ({ value: String(d.id), label: d.name }))}
                          value={dests[editIdx].anyDistrict ? [] : dests[editIdx].districtIds.map(String)}
                          onToggle={(v) => {
                            /* Wilaya nyingi: orodha inabaki wazi hadi atakapoenda ngazi ya tatu */
                            toggleDestDistrict(editIdx, Number(v));
                            setThirdOpen(false);
                          }}
                          anyLabel="Wilaya yoyote"
                          anyOn={dests[editIdx].anyDistrict}
                          onAny={() => {
                            if (dests[editIdx].anyDistrict) return;
                            updateDest(editIdx, { anyDistrict: true, districtIds: [], facilityIds: [] });
                          }}
                        />
                      </>
                    )}
                  </>
                )}

                {third && dests[editIdx].regionId !== '' && (isWizara || dests[editIdx].districtIds.length > 0) && (
                  <>
                    {/* Kichwa kinaonekana orodha ikiwa wazi au kitu kimechaguliwa; kitufe cha + hakina kichwa */}
                    {(isWizara || thirdOpen || dests[editIdx].facilityIds.length > 0) && (
                      <Label
                        icon={third.icon}
                        note={isWizara ? 'moja au zaidi' : 'hiari'}
                        err={
                          isWizara && attempted && dests[editIdx].facilityIds.length === 0
                            ? 'Chagua hospitali ya mkoa huu'
                            : null
                        }
                      >
                        {edThirdTitle}
                      </Label>
                    )}
                    {dests[editIdx].facilityIds.length > 0 && !thirdOpen ? (
                      <Chosen icon={third.icon} text={edFacNames.join(', ')} onChange={() => setThirdOpen(true)} />
                    ) : isWizara || thirdOpen ? (
                      <ThirdList
                        head={`${isWizara ? 'HOSPITALI' : third.chip === 'Shule' ? 'SHULE' : 'VITUO'} · ${
                          isWizara ? regionName(dests[editIdx].regionId) : edDistNames.join(', ')
                        }`}
                        options={thirdOptions(edFacs)}
                        value={dests[editIdx].facilityIds}
                        onToggle={(v) => {
                          toggleDestFacility(editIdx, v);
                          setThirdOpen(false);
                        }}
                        placeholder={third.tafuta}
                        multi={isWizara}
                        onClose={isWizara ? undefined : () => setThirdOpen(false)}
                      />
                    ) : (
                      <button
                        type="button"
                        className={s.addOpt}
                        onClick={() => {
                          /* Kuingia shule za lengo: wilaya zilizochaguliwa zinafungwa kuwa kadi */
                          setDistOpen(false);
                          setThirdOpen(true);
                        }}
                      >
                        + Chagua {third.chip === 'Shule' ? 'shule' : 'vituo'} za lengo (hiari)
                      </button>
                    )}
                  </>
                )}
              </div>
            ) : null}

            {editIdx === null && (
              <div className={s.tg}>
                {dests.map((d, i) => {
                  /* Mstari unaonekana tu pale mkoa umechaguliwa kweli */
                  if (!d.regionId) return null;
                  const facs = destFacilities[
                    isWizara || d.anyDistrict || d.districtIds.length !== 1 ? `r:${d.regionId}` : `d:${d.districtIds[0]}`
                  ] || [];
                  const chosenFacs = facs.filter((f) => d.facilityIds.includes(facId(f))).map((f) => f.name);
                  const dists = (destDistricts[Number(d.regionId)] || [])
                    .filter((x) => d.districtIds.includes(x.id))
                    .map((x) => x.name);
                  const sub = isWizara
                    ? chosenFacs.length > 2
                      ? `${chosenFacs.slice(0, 1).join(', ')} +${chosenFacs.length - 1}`
                      : chosenFacs.join(', ')
                    : d.anyDistrict
                      ? 'Wilaya yoyote'
                      : dists.length > 2
                        ? `${dists.slice(0, 2).join(', ')} +${dists.length - 2}`
                        : dists.join(', ');
                  return (
                    <div key={i} className={s.tgCard}>
                      <span className={s.tgNum}>{i + 1}</span>
                      <span className={s.tgIc}><Icon name="mapFold" size={16} strokeWidth={1.9} /></span>
                      <div className={s.tgBody}>
                        <p className={s.tgName}>{regionName(d.regionId)}</p>
                        <p className={s.tgSub}>{sub || '—'}</p>
                      </div>
                      <button
                        type="button"
                        className={s.tgEdit}
                        onClick={() => {
                          /* Wilaya zikiwa tayari kuchaguliwa zinafungwa kuwa kadi */
                          setDistOpen(d.districtIds.length === 0 && !d.anyDistrict);
                          setThirdOpen(true);
                          setEditIdx(i);
                        }}
                      >
                        Badilisha
                      </button>
                      <button
                        type="button"
                        className={s.tgDel}
                        aria-label="Futa mkoa"
                        onClick={() => {
                          const kept = dests.filter((_, idx) => idx !== i);
                          if (kept.length === 0) {
                            /* Amefuta wote: anaanza upya na gridi ya mikoa wazi */
                            setDests([emptyDest()]);
                            setEditIdx(0);
                            setDistOpen(true);
                            setThirdOpen(false);
                            return;
                          }
                          /* Wa pili anapanda kuwa wa kwanza */
                          setDests(kept);
                          setEditIdx((e) => (e === null ? null : e > i ? e - 1 : e));
                        }}
                      >
                        <Icon name="xSquare" size={16} strokeWidth={2} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {dests.length < 5 && (editIdx === null || dests[editIdx].regionId !== '') && (
              <button
                type="button"
                className={s.add}
                onClick={() => {
                  const current = editIdx !== null ? dests[editIdx] : null;
                  const kept = dests.filter((d, i) => i !== editIdx && destComplete(d));
                  const carried = current && current.regionId !== '' ? [current] : [];
                  const nextArr = [...kept, ...carried, emptyDest()];
                  setDests(nextArr);
                  setEditIdx(nextArr.length - 1);
                  setDistOpen(true);
                  setThirdOpen(false);
                }}
              >
                + Ongeza Mkoa Mwingine
              </button>
            )}

            <Label icon="calendar" err={attempted && !years ? 'Chagua miaka ya kazi' : null}>
              Umefanya kazi kwa miaka mingapi?
            </Label>
            <YearsBand
              options={YEARS}
              value={years}
              onChange={(v) => {
                setYears(v);
                /* Akichagua miaka kabla ya kumaliza mkoa: hakuna kinachofungwa */
                if (editIdx !== null && dests[editIdx] && destComplete(dests[editIdx])) closeEditor();
              }}
            />
              </>
            )}
          </>
        )}

        <div className={s.actions}>
          {step === 1 ? (
            <p className={s.haveAcc}>
              Una akaunti tayari? <Link href="/login">Ingia hapa</Link>
            </p>
          ) : (
            <button type="button" className={s.btnOutline} onClick={back} disabled={sending}>
              <Icon name="chevronLeft" size={14} strokeWidth={2.6} /> Rudi
            </button>
          )}

          <button
            type="button"
            className={cx(s.btn, last && s.btnFinal, !canNext && s.btnOff)}
            disabled={sending}
            onClick={next}
          >
            {!last ? (
              <>
                Endelea <Icon name="chevronRight" size={14} strokeWidth={2.6} />
              </>
            ) : (
              <>{sending ? 'Inatuma...' : 'Najisajili'}</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
