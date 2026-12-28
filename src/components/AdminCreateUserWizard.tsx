'use client';
/**
 * AdminCreateUserWizard — Wizard ya kuongeza mtumiaji kwa admin.
 * Inafuata EXACTLY flow ya registration (RegisterContent.tsx).
 * Tofauti: hakuna password field (default 'kubadilishana'), namba zinakaguliwa.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import s from '@/components/register/register.module.css';
import {
  Chosen, IdaraList, KadaPicker, Label, MasomoPicker,
  PhoneField, RegionGrid, SquareChips, ThirdList, YearsBand, cx,
  type HaliNamba, type Opt,
} from '@/components/register/ui';
import {
  adminCreateUser, adminUsers, checkPhone, getCadres, getDepartments, getFacilities,
  getFacilitiesByRegion, getRegions, getSubjects, extractErrorMessage,
  type Cadre, type Department, type District, type Facility, type Region,
} from '@/lib/api';
import { getDistrictsByRegion } from '@/lib/tzDistricts';
import { TCU as TCU_INST, NACTVET as NACTVET_INST, VETA as VETA_INST, getInstByMkoa } from '@/data/institutions';
import { Loader2, X } from 'lucide-react';

// ── Shared constants (same as RegisterContent) ───────────────────────────────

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
const GENERAL_ELIMU_OPTS: Opt[] = [
  { value: 'certificate', label: 'Cheti (Certificate)' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
];
const HEALTH_ELIMU_OPTS: Opt[] = [
  { value: 'certificate', label: 'Cheti (Certificate)' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'degree', label: 'Shahada (Degree)' },
  { value: 'masters', label: 'Uzamili (Masters)' },
  { value: 'phd', label: 'Uzamivu (PhD)' },
  { value: 'md', label: 'MD (Daktari)' },
  { value: 'specialist', label: 'Specialist' },
];
const TGHS_GRADES: Opt[] = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'].map(g=>({value:`TGHS ${g}`,label:`TGHS ${g}`}));
const TGTS_GRADES: Opt[] = ['A','B','C','D','E','F','G','H'].map(g=>({value:`TGTS ${g}`,label:`TGTS ${g}`}));
const TGS_GRADES: Opt[] = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'].map(g=>({value:`TGS ${g}`,label:`TGS ${g}`}));
const PUTS_GRADES: Opt[] = [1,2,3,4,5,6].map(n=>({value:`PUTS ${n}`,label:`PUTS ${n}`}));
const PHTS_PTSS_GRADES: Opt[] = [{value:'PHTS 1',label:'PHTS 1'},{value:'PHTS 2',label:'PHTS 2'},{value:'PHTS 3',label:'PHTS 3'},{value:'PTSS 1',label:'PTSS 1'},{value:'PTSS 2',label:'PTSS 2'}];
const VTS_GRADES: Opt[] = [2,3,4,5,6,7,8].map(n=>({value:`VTS ${n}`,label:`VTS ${n}`}));
const TCU_ELIMU_OPTS: Opt[] = [{value:'degree',label:'Shahada (Degree)'},{value:'masters',label:'Uzamili (Masters)'},{value:'phd',label:'Uzamivu (PhD)'}];
const NACTVET_ELIMU_OPTS: Opt[] = [{value:'diploma',label:'Diploma'},{value:'degree',label:'Shahada (Degree)'},{value:'masters',label:'Uzamili (Masters)'}];
const VETA_ELIMU_OPTS: Opt[] = [{value:'certificate',label:'Cheti (Certificate)'},{value:'diploma',label:'Diploma'},{value:'degree',label:'Shahada (Degree)'}];
const LABTECH_ELIMU_OPTS: Opt[] = [{value:'certificate',label:'Cheti (Certificate)'},{value:'diploma',label:'Diploma'},{value:'degree',label:'Shahada (Degree)'}];
const KILIMO_HIGH_CADRES = new Set(['BVM','MHANDISI_KILIMO']);
const KILIMO_ELIMU_HIGH_OPTS: Opt[] = [{value:'degree',label:'Shahada (Degree)'},{value:'masters',label:'Uzamili (Masters)'},{value:'phd',label:'Uzamivu (PhD)'}];
const KILIMO_ELIMU_ALL_OPTS: Opt[] = [{value:'certificate',label:'Cheti (Certificate)'},{value:'diploma',label:'Diploma'},{value:'degree',label:'Shahada (Degree)'},{value:'masters',label:'Uzamili (Masters)'},{value:'phd',label:'Uzamivu (PhD)'}];
const TCU_CHEO_OPTS: Opt[] = ['Tutorial Assistant','Assistant Lecturer','Lecturer','Senior Lecturer','Associate Professor','Professor'].map(v=>({value:v,label:v}));
const NACTVET_CHEO_OPTS: Opt[] = ['Instructor','Senior Instructor','Principal Instructor','Lecturer','Senior Lecturer'].map(v=>({value:v,label:v}));
const VETA_CHEO_OPTS: Opt[] = ['Instructor Grade II','Instructor Grade I','Senior Instructor','Principal Instructor'].map(v=>({value:v,label:v}));
const TCU_INSTITUTIONS: Opt[] = [{value:'UDSM',label:'Chuo Kikuu cha Dar es Salaam (UDSM)'},{value:'UDOM',label:'Chuo Kikuu cha Dodoma (UDOM)'},{value:'SUA',label:'Chuo Kikuu cha Kilimo Sokoine (SUA)'},{value:'ARDHI',label:'Chuo Kikuu cha Ardhi'},{value:'MUHAS',label:'Chuo Kikuu cha Muhimbili (MUHAS)'},{value:'OUT',label:'Chuo Kikuu Huria (OUT)'},{value:'MZUMBE',label:'Chuo Kikuu cha Mzumbe'},{value:'NM_AIST',label:'NM-AIST'},{value:'MOCU',label:'Chuo Kikuu cha Ushirika Moshi (MoCU)'},{value:'IFM',label:'Taasisi ya Fedha (IFM)'},{value:'CBE',label:'Chuo cha Biashara (CBE)'},{value:'TIA',label:'Taasisi ya Uhasibu (TIA)'},{value:'DIT',label:'DIT'},{value:'DUCE',label:'DUCE'}];
const NACTVET_INSTITUTIONS: Opt[] = [{value:'DTC',label:'Dar es Salaam Technical College'},{value:'ATC',label:'Arusha Technical College'},{value:'MBEYA_TC',label:'Mbeya Technical College'},{value:'DODOMA_TC',label:'Dodoma Technical College'},{value:'MOSHI_TC',label:'Moshi Technical College'},{value:'TANGA_TC',label:'Tanga Technical College'},{value:'MOROGORO_TC',label:'Morogoro Technical College'},{value:'MWANZA_TC',label:'Mwanza Technical College'}];
const VETA_INSTITUTIONS: Opt[] = [{value:'VETA_DSM',label:'VETA Dar es Salaam'},{value:'VETA_ARUSHA',label:'VETA Arusha'},{value:'VETA_KILIMANJARO',label:'VETA Kilimanjaro'},{value:'VETA_MWANZA',label:'VETA Mwanza'},{value:'VETA_MBEYA',label:'VETA Mbeya'},{value:'VETA_DODOMA',label:'VETA Dodoma'},{value:'VETA_MOROGORO',label:'VETA Morogoro'},{value:'VETA_TANGA',label:'VETA Tanga'}];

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
function getInstitutionsByMkoa(cat: string, mkoa: string): Opt[] {
  const list = cat === 'tcu' ? TCU_INST : cat === 'nactvet' ? NACTVET_INST : cat === 'veta' ? VETA_INST : [];
  if (!mkoa) return [];
  return getInstByMkoa(list, mkoa).map(i => ({ value: i.code, label: i.name }));
}
const KILIMO_RE = /kilimo|agric|livestock|mifugo/i;
const UMMA_RE = /public|umma|utumishi/i;
const ELIMU_JUU_CATS = new Set(['tcu','nactvet','veta']);
const SMALL_WORDS = new Set(['ya','na','wa','za','la','kwa','cha','vya','au']);
function prettyCadreName(name: string): string {
  const base = name.replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (!base || base !== base.toUpperCase()) return base || name;
  return base.toLowerCase().split(/\s+/).map((w,i) => i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
}
const facId = (f: Facility) => String(f.id ?? f.code ?? '');

// ── Types ────────────────────────────────────────────────────────────────────

type DestEntry = { regionId: number|''; districtId: number|''; institution_code?: string; institution_name?: string; };

export default function AdminCreateUserWizard({ onClose, onCreated }: { onClose: () => void; onCreated: (u: any) => void }) {
  // ── HATUA 1: Utambulisho ─────────────────────────────────────────────────
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const password = 'kubadilishana';

  // ── Ukaguzi wa namba (debounce, kama RegisterContent) ────────────────────
  type CheckState = 'idle' | 'checking' | 'available' | 'taken';
  const PHONE_RE = /^(\+?255|0)\d{9}$/;
  const cleanPhone = (v: string) => v.replace(/[\s-]/g, '');
  const CHECK_MS = 400;
  const [primaryCheck, setPrimaryCheck] = useState<CheckState>('idle');
  const [altCheck, setAltCheck] = useState<CheckState>('idle');
  const primaryReq = useRef(0);
  const altReq = useRef(0);

  // ── HATUA 2: Idara ───────────────────────────────────────────────────────
  const [departments, setDepartments] = useState<Department[]>([]);
  const [category, setCategory] = useState('');
  const [sector, setSector] = useState('');
  const [educationLevel, setEducationLevel] = useState<'Primary'|'Secondary'|'LabTech'|'ElimuYaJuu'|''>('');
  const [elimuJuuType, setElimuJuuType] = useState<'tcu'|'nactvet'|'veta'|''>('');

  // ── HATUA 3: Kada ────────────────────────────────────────────────────────
  const [cadres, setCadres] = useState<Cadre[]>([]);
  const [ummaCadres, setUmmaCadres] = useState<Cadre[]>([]);
  const [loadingCadres, setLoadingCadres] = useState(false);
  const [cadreCode, setCadreCode] = useState('');
  const [subjects, setSubjects] = useState<{code:string;name:string}[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  // ── Maarifa ya kitaalamu ──────────────────────────────────────────────────
  const [fani, setFani] = useState('');
  const [educationLevelFull, setEduLevelFull] = useState('');
  const [salaryGrade, setSalaryGrade] = useState('');
  const [cheo, setCheo] = useState('');
  const [institutionId, setInstitutionId] = useState(''); // institution CODE (e.g. "UDSM")
  const [institutionNameFull, setInstitutionNameFull] = useState(''); // institution full name

  // ── HATUA: Kituo ─────────────────────────────────────────────────────────
  const [regions, setRegions] = useState<Region[]>([]);
  const [curRegion, setCurRegion] = useState<number|''>('');
  const [curDistrict, setCurDistrict] = useState<number|''>('');
  const [curFacility, setCurFacility] = useState('');
  const [curDistricts, setCurDistricts] = useState<District[]>([]);
  const [curFacilities, setCurFacilities] = useState<Facility[]>([]);
  const [loadingFacilities, setLoadingFacilities] = useState(false);

  // ── HATUA: Lengo ─────────────────────────────────────────────────────────
  const [dests, setDests] = useState<DestEntry[]>([{regionId:'',districtId:''}]);
  const [destDistricts, setDestDistricts] = useState<Record<number,District[]>>({});
  const [years, setYears] = useState<string|null>(null);

  // ── Meta ──────────────────────────────────────────────────────────────────
  const [step, setStep] = useState(1);
  const [attempted, setAttempted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string|null>(null);
  const [loadingDepts, setLoadingDepts] = useState(true);

  // ── Computed flags ────────────────────────────────────────────────────────
  const deptName = (departments.find(d=>d.code===category)?.name) || '';
  const isHealth = category === 'health';
  const isWizara = isHealth && sector === 'wizara_afya';
  const isEducation = category === 'education';
  const isKilimo = !!category && KILIMO_RE.test(`${category} ${deptName}`);
  const isUmma = !!category && UMMA_RE.test(`${category} ${deptName}`);
  const skipKada = isUmma;
  const isElimuJuuSelected = isEducation && educationLevel === 'ElimuYaJuu';
  const isTCU = isElimuJuuSelected && elimuJuuType === 'tcu';
  const isNACTVET = isElimuJuuSelected && elimuJuuType === 'nactvet';
  const isVETA = isElimuJuuSelected && elimuJuuType === 'veta';
  const isElimuJuu = isTCU || isNACTVET || isVETA;
  const effectiveCat = isElimuJuu ? elimuJuuType : category;
  const isLabTech = isEducation && educationLevel === 'LabTech';
  const isMsingi = isEducation && educationLevel === 'Primary';
  const isSekondari = isEducation && educationLevel === 'Secondary';
  const needDistrict = !isWizara && !isElimuJuu;

  // ── Flow (same as RegisterContent) ───────────────────────────────────────
  const flow = useMemo(()=>{
    if (isElimuJuu) return ['utambulisho','idara','fani','elimu','ngazi_cheo','kituo','lengo'];
    if (isLabTech)  return ['utambulisho','idara','elimu','ngazi','kituo','lengo'];
    if (isMsingi)   return ['utambulisho','idara','edu_elimu','edu_ngazi','kituo','lengo'];
    if (isSekondari)return ['utambulisho','idara','edu_elimu','edu_ngazi','kada','kituo','lengo'];
    if (isKilimo)   return ['utambulisho','idara','kada','kilimo_elimu','kilimo_ngazi','kituo','kilimo_lengo'];
    if (isHealth)   return ['utambulisho','idara','kada','afya_elimu','afya_ngazi','kituo','lengo'];
    if (skipKada)   return ['utambulisho','idara','umma_elimu','umma_ngazi','kituo','lengo'];
    return ['utambulisho','idara','kada','elimu_ngazi','kituo','lengo'];
  },[isElimuJuu,isLabTech,isMsingi,isSekondari,isKilimo,isHealth,skipKada]);

  const cur = flow[step-1];
  const last = step === flow.length;

  const deptOptions: Opt[] = useMemo(()=>departments.map(d=>({value:d.code,label:KILIMO_RE.test(`${d.code} ${d.name}`)?'Kilimo, Ufugaji na Uvuvi':d.name,icon:d.icon||''})),[departments]);
  const cadreOptions: Opt[] = useMemo(()=>cadres.map(c=>({value:c.code,label:prettyCadreName(c.display_name),code:c.code})),[cadres]);
  const regionOptions: Opt[] = useMemo(()=>regions.map(r=>({value:String(r.id),label:r.name})),[regions]);
  const regionName = (id: number|'') => regions.find(r=>r.id===Number(id))?.name||'';
  const branchOf: Record<string,Opt[]> = {};
  if (isHealth) branchOf[category]=SECTORS;
  if (isEducation) branchOf[category]=EDU_LEVELS;
  const branchValue = isHealth ? sector||null : isEducation ? educationLevel||null : null;

  // ── Effects ───────────────────────────────────────────────────────────────
  useEffect(()=>{ getDepartments(true).then(d=>{setDepartments(d.filter(x=>x.status!=='disabled'));setLoadingDepts(false);}).catch(()=>setLoadingDepts(false)); },[]);
  useEffect(()=>{ getRegions(true).then(setRegions).catch(()=>{}); },[]);

  // ── Ukaguzi wa namba ya simu (debounce 400ms) ─────────────────────────────
  useEffect(()=>{
    const c=cleanPhone(phone);
    if(!PHONE_RE.test(c)){primaryReq.current++;setPrimaryCheck('idle');return;}
    const id=++primaryReq.current; setPrimaryCheck('checking');
    const t=setTimeout(()=>{
      checkPhone(c).then(r=>{if(id===primaryReq.current)setPrimaryCheck(r.available?'available':'taken');})
        .catch(()=>{if(id===primaryReq.current)setPrimaryCheck('idle');});
    },CHECK_MS);
    return()=>clearTimeout(t);
  },[phone]); // eslint-disable-line
  useEffect(()=>{
    const c=cleanPhone(whatsapp);
    if(!PHONE_RE.test(c)){altReq.current++;setAltCheck('idle');return;}
    const id=++altReq.current; setAltCheck('checking');
    const t=setTimeout(()=>{
      checkPhone(c).then(r=>{if(id===altReq.current)setAltCheck(r.available?'available':'taken');})
        .catch(()=>{if(id===altReq.current)setAltCheck('idle');});
    },CHECK_MS);
    return()=>clearTimeout(t);
  },[whatsapp]); // eslint-disable-line
  useEffect(()=>{
    if (!category) { setCadres([]); return; }
    setCadreCode(''); setSelectedSubjects([]);
    if (isUmma) return;
    if (isElimuJuuSelected) { setCadres([]); setLoadingCadres(false); return; }
    let alive = true;
    setLoadingCadres(true);
    getCadres(category, sector || undefined, true)
      .then(list => { if (alive) setCadres(list); })
      .catch(() => { if (alive) setCadres([]); })
      .finally(() => { if (alive) setLoadingCadres(false); });
    return () => { alive = false; };
  },[category, sector, isUmma, isElimuJuuSelected]); // eslint-disable-line
  useEffect(()=>{
    if (!isUmma || !category) return;
    getCadres(category, undefined, true).then(setUmmaCadres).catch(()=>{});
  },[isUmma, category]); // eslint-disable-line
  useEffect(()=>{
    if (!isUmma) return;
    setLoadingCadres(false);
    setCadres(ummaCadres);
    // Ikiwa mtumiaji hakuchagua kadre — auto-select ya kwanza
    if (ummaCadres.length>0 && !cadreCode) setCadreCode(ummaCadres[0].code);
  },[isUmma, ummaCadres]); // eslint-disable-line
  useEffect(()=>{
    if (isSekondari) {
      getSubjects('Secondary').then(s=>setSubjects(s)).catch(()=>{});
    }
  },[isSekondari]);
  useEffect(()=>{
    // Auto-select kwa Sekondari na Msingi (hawana KadaPicker inayoonekana)
    if ((!isSekondari && !isMsingi) || cadres.length===0) return;
    const c = cadres.find(c=>c.level===educationLevel && c.code!=='LAB_TECH_SCHOOL');
    if (c) setCadreCode(c.code);
  },[isSekondari, isMsingi, educationLevel, cadres]); // eslint-disable-line
  useEffect(()=>{
    if (curRegion) setCurDistricts(getDistrictsByRegion(Number(curRegion)) as District[]);
    else setCurDistricts([]);
  },[curRegion]);
  useEffect(()=>{
    if (!curRegion) return;
    setLoadingFacilities(true);
    if (isWizara) {
      getFacilitiesByRegion(Number(curRegion),'health').then(f=>{setCurFacilities(f);setLoadingFacilities(false);}).catch(()=>setLoadingFacilities(false));
    } else if (curDistrict) {
      getFacilities(Number(curDistrict),category as any).then(f=>{setCurFacilities(f);setLoadingFacilities(false);}).catch(()=>setLoadingFacilities(false));
    } else {
      setCurFacilities([]);setLoadingFacilities(false);
    }
  },[curRegion,curDistrict,isWizara,category]); // eslint-disable-line

  // ── Dest districts ────────────────────────────────────────────────────────
  function pickDestRegion(i: number, regionId: number|'') {
    const copy = [...dests]; copy[i]={regionId, districtId:'', institution_code:'', institution_name:''};
    setDests(copy);
    if (regionId) setDestDistricts(d=>({...d,[Number(regionId)]:getDistrictsByRegion(Number(regionId)) as District[]}));
  }
  function pickDestDistrict(i: number, districtId: number|'') {
    const copy=[...dests]; copy[i]={...copy[i],districtId}; setDests(copy);
  }
  function pickDestInstitution(i: number, code: string, name: string) {
    const copy=[...dests]; copy[i]={...copy[i], institution_code: code, institution_name: name}; setDests(copy);
  }

  const phoneErr = (v: string) => { const c=cleanPhone(v); if(!c) return 'Andika namba'; return PHONE_RE.test(c)?null:'Namba si sahihi'; };
  const haliOf = (v: string, check: CheckState): HaliNamba => {
    const c=cleanPhone(v); if(!c) return null;
    if(!PHONE_RE.test(c)) return 'si_sahihi';
    return check==='taken'?'imetumika':check==='available'?'huru':null;
  };

  // ── canNext ───────────────────────────────────────────────────────────────
  const canNext = useMemo(()=>{
    switch(cur){
      case 'utambulisho': return fullName.trim().length>=2 && !phoneErr(phone) && !phoneErr(whatsapp) && primaryCheck!=='taken' && altCheck!=='taken' && primaryCheck!=='checking' && altCheck!=='checking';
      case 'idara':
        if (!category) return false;
        if (isHealth && !sector) return false;
        if (isElimuJuuSelected && !elimuJuuType) return false;
        if (isEducation && !educationLevel) return false;
        return true;
      case 'kada': return !loadingCadres && !!cadreCode && (!isSekondari || selectedSubjects.length>=2);
      case 'fani': return fani.trim().length>=2;
      case 'elimu': return !!educationLevelFull;
      case 'ngazi_cheo': return !!cheo && !!salaryGrade;
      case 'ngazi': return !!salaryGrade;
      case 'edu_elimu': return !!educationLevelFull;
      case 'edu_ngazi': return !!salaryGrade;
      case 'afya_elimu': return !!educationLevelFull;
      case 'afya_ngazi': return !!salaryGrade;
      case 'kilimo_elimu': return !!educationLevelFull;
      case 'kilimo_ngazi': return !!salaryGrade;
      case 'umma_elimu': return !!educationLevelFull;
      case 'umma_ngazi': return !!salaryGrade;
      case 'elimu_ngazi': return !!educationLevelFull && !!salaryGrade;
      case 'kituo':
        if (!curRegion) return false;
        if (isElimuJuu) return !!institutionId;
        if (needDistrict && !curDistrict) return false;
        if (isWizara && !curFacility) return false;
        return true;
      case 'lengo': {
        if (last && !years) return false;
        return dests.some(d=>d.regionId!=='');
      }
      case 'kilimo_lengo': {
        if (!dests.some(d=>d.regionId!=='')) return false;
        if (last && !years) return false;
        return true;
      }
      default: return true;
    }
  },[cur,last,fullName,phone,whatsapp,primaryCheck,altCheck,category,isHealth,sector,isElimuJuuSelected,elimuJuuType,isEducation,educationLevel,loadingCadres,cadreCode,isSekondari,selectedSubjects.length,fani,educationLevelFull,cheo,salaryGrade,curRegion,isElimuJuu,institutionId,needDistrict,curDistrict,isWizara,curFacility,dests,years]);

  // ── Category change ───────────────────────────────────────────────────────
  function changeCategory(v: string) {
    setCategory(v); setSector(''); setEducationLevel(''); setElimuJuuType('');
    setCadreCode(''); setSelectedSubjects([]); setSalaryGrade(''); setEduLevelFull(''); setCheo('');
  }
  function onBranch(v: string) {
    if (isHealth) { setSector(v); }
    if (isEducation) {
      setEducationLevel(v as any);
      if (v !== 'ElimuYaJuu') setElimuJuuType('');
      setCadreCode(''); setSelectedSubjects([]);
    }
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  async function doSubmit() {
    setSending(true); setError(null);
    try {
      const region = regions.find(r=>r.id===Number(curRegion));
      const district = curDistricts.find(d=>d.id===Number(curDistrict));
      const facility = curFacilities.find(f=>facId(f)===curFacility);
      const station = region ? {
        region_id: region.id, region_name: region.name,
        district_id: isElimuJuu ? null : (district?.id??null),
        district_name: isElimuJuu ? null : (district?.name??null),
        facility_id: isElimuJuu ? (institutionId || null) : (facility ? facId(facility) : null),
        facility_name: isElimuJuu ? (institutionNameFull || null) : (facility?.name??null),
      } : null;
      const desired_destinations = dests.filter(d=>d.regionId!=='').map(d=>{
        const r=regions.find(x=>x.id===Number(d.regionId));
        if (isElimuJuu) {
          return {
            region_id: Number(d.regionId), region_name: r?.name??'',
            district_id: null, district_name: null,
            facility_id: d.institution_code || null,
            facility_name: d.institution_name || null,
          };
        }
        const dd=(destDistricts[Number(d.regionId)]||[]).find(x=>x.id===Number(d.districtId));
        return { region_id:Number(d.regionId), region_name:r?.name??'', district_id:dd?.id??null, district_name:dd?.name??null };
      });
      const finalCadre = isLabTech ? 'LAB_TECH_SCHOOL' : isElimuJuu ? elimuJuuType.toUpperCase() : (cadreCode || (isUmma ? ummaCadres[0]?.code : '')) || '';
      await adminCreateUser({
        full_name: fullName.trim(),
        phone_primary: phone.replace(/\s/g,''),
        phone_alt: whatsapp.replace(/\s/g,'') || undefined,
        password,
        category: effectiveCat || category,
        cadre_code: finalCadre || undefined,
        subjects: selectedSubjects,
        employment_sector: (isHealth && sector) ? sector as any : undefined,
        salary_grade: salaryGrade||undefined,
        education_level: educationLevelFull||undefined,
        fani: fani||undefined,
        institution_name: institutionId ? (institutionNameFull || getInstitutionsByMkoa(effectiveCat, regionName(curRegion)).find(i=>i.value===institutionId)?.label || institutionId) : undefined,
        cheo: cheo||undefined,
        years_of_service: years ? parseInt(years) : undefined,
        current_station: station,
        desired_destinations: desired_destinations.length ? desired_destinations : undefined,
        is_admin: false, is_verified: false, status: 'active',
      } as any);
      let createdUser: any = null;
      try {
        const list = await adminUsers({q:phone.replace(/\s/g,''),limit:5});
        createdUser = list.users?.find((u:any)=>u.phone_primary.endsWith(phone.replace(/\s/g,'').slice(-9)));
      } catch {}
      onCreated({
        ...(createdUser||{}),
        _id: createdUser?._id||'new-'+Date.now(),
        full_name: fullName, phone_primary: phone, category: effectiveCat||category,
        cadre_code: finalCadre, subjects: selectedSubjects,
        is_admin: false, status: 'active', current_station: station,
      });
    } catch(e:any) {
      setError(extractErrorMessage(e,'Imeshindwa kuunda mtumiaji'));
      setSending(false);
    }
  }

  function next() {
    if (!canNext) { setAttempted(true); return; }
    setAttempted(false);
    if (last) doSubmit(); else setStep(s=>s+1);
  }

  const STEP_NAMES = ['Kwanza','Pili','Tatu','Nne','Tano','Sita','Saba','Nane'];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={s.page}
        style={{minHeight:'unset',flex:'none',borderRadius:16,boxShadow:'0 20px 60px rgba(0,0,0,.22)',margin:'0 auto',width:'100%',maxWidth:480,maxHeight:'calc(100vh - 32px)',overflow:'hidden',display:'flex',flexDirection:'column'}}
        onClick={e=>e.stopPropagation()}
      >

        {/* Header — fixed (haisogei) */}
        <div className="flex items-center justify-between mb-2" style={{flexShrink:0}}>
          <span className={s.stepLabel}>Hatua ya {STEP_NAMES[step-1] ?? step} kati ya {flow.length}</span>
          <button onClick={onClose} className="text-brand-grey-400 hover:text-brand-grey-700 p-1 rounded-lg"><X size={18}/></button>
        </div>
        <div className={s.track} style={{flexShrink:0}}>
          {flow.map((_,i)=><div key={i} className={`${s.seg} ${i<step?s.done:''}`}/>)}
        </div>

        {error && <div className="mt-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl p-3" style={{flexShrink:0}}>{error}</div>}

        {/* Content — scrollable */}
        <div className="mt-4 space-y-1" style={{flex:1,overflowY:'auto',minHeight:0}}>

          {/* ── UTAMBULISHO ── */}
          {cur==='utambulisho' && (<>
            <Label icon="userCircle">Jina Kamili</Label>
            <input className={s.input} value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Mfano: Kieffer Madyedye" autoComplete="name"/>
            {attempted && fullName.trim().length<2 && <p className={s.err}>Jina linahitajika</p>}

            <Label icon="phone" err={attempted ? phoneErr(phone) : null}>Namba ya Simu</Label>
            <PhoneField value={phone} onChange={setPhone} placeholder="0712345678" hali={haliOf(phone,primaryCheck)} checking={primaryCheck==='checking'}/>
            {primaryCheck==='taken' && <p className={s.err}>Namba hii tayari imetumika</p>}

            <Label icon="waLogo" err={attempted ? phoneErr(whatsapp) : null}>Namba ya WhatsApp</Label>
            <PhoneField value={whatsapp} onChange={setWhatsapp} placeholder="0623456789" hali={haliOf(whatsapp,altCheck)} checking={altCheck==='checking'}/>
            {altCheck==='taken' && <p className={s.err}>Namba hii tayari imetumika</p>}
            <p className={s.hint} style={{marginTop:8}}>Nywila ya awali: <b>kubadilishana</b> — mtumiaji atabadilisha baadaye.</p>
          </>)}

          {/* ── IDARA ── */}
          {cur==='idara' && (<>
            <p className={s.hint}>Unafanya kazi katika idara gani?</p>
            <Label icon="layers" err={attempted && !category ? 'Chagua idara' : null}>Chagua Idara</Label>
            {loadingDepts && <div className={s.loadRow}><span className={s.spin}/> Inapakia idara...</div>}
            <IdaraList
              title="Idara"
              options={deptOptions}
              value={category||null}
              onChange={changeCategory}
              branchOf={branchOf}
              branchValue={branchValue}
              onBranch={onBranch}
              kada={isUmma ? { options:ummaCadres.map(c=>({value:c.code,label:prettyCadreName(c.display_name),code:c.code})), value:cadreCode||null, onChange:setCadreCode } : undefined}
            />
            {isElimuJuuSelected && (<>
              <Label icon="graduation" err={attempted && !elimuJuuType ? 'Chagua aina ya chuo' : null}>Aina ya Chuo</Label>
              <SquareChips options={ELIMU_JUU_TYPES} value={elimuJuuType?[elimuJuuType]:[]} onToggle={v=>setElimuJuuType(elimuJuuType===v?'':v as any)}/>
            </>)}
            {attempted && !category && <p className={s.err}>Chagua idara yako</p>}
            {attempted && isHealth && !sector && <p className={s.err}>Chagua sekta ya afya</p>}
            {attempted && isEducation && !educationLevel && <p className={s.err}>Chagua aina ya elimu</p>}
          </>)}

          {/* ── MASOMO (Elimu — Sekondari/LabTech) ── */}
          {cur==='kada' && isEducation && (<>
            <Label icon="tag" note="chagua 2" err={attempted && selectedSubjects.length<2 ? (selectedSubjects.length===0?'Chagua masomo 2':'Chagua somo la pili') : null}>
              Masomo unayofundisha
            </Label>
            <MasomoPicker options={subjects.map(x=>({value:x.code,label:x.name}))} value={selectedSubjects} onChange={setSelectedSubjects} max={2}/>
          </>)}

          {/* ── KADA (Afya / Kilimo / Umma) ── */}
          {cur==='kada' && !isEducation && (<>
            <Label icon="idBadge" note="chagua moja" err={attempted && !loadingCadres && cadres.length>0 && !cadreCode ? 'Chagua kada yako' : null}>
              Kada yako
            </Label>
            {loadingCadres
              ? <p className={s.hint}>Inapakia kada…</p>
              : <KadaPicker
                  group={isHealth ? 'Afya' : deptName}
                  options={cadreOptions.filter(c=>c.value!=='LAB_TECH_SCHOOL')}
                  value={cadreCode||null}
                  onChange={v=>{setCadreCode(v);}}
                  mfano={isHealth ? 'ANO' : 'VEO'}
                />
            }
          </>)}

          {/* ── FANI (Elimu ya Juu) ── */}
          {cur==='fani' && (<>
            <p className={s.hint}>{isTCU?'Unafundisha fani gani chuoni?':isNACTVET?'Unafundisha fani gani kwenye chuo cha ufundi?':'Unafundisha fani gani kwenye kituo cha VETA?'}</p>
            <Label icon="tag" err={attempted && fani.trim().length<2 ? 'Andika fani yako' : null}>Fani / Kazi unayoifanya</Label>
            <input className={s.input} value={fani} onChange={e=>setFani(e.target.value)} placeholder="Mfano: Uhandisi wa Kompyuta, Madawa..."/>
          </>)}

          {/* ── ELIMU (ElimuJuu / LabTech) ── */}
          {cur==='elimu' && (<>
            <p className={s.hint}>Chagua kiwango chako cha elimu.</p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>Kiwango cha Elimu</Label>
            <SquareChips options={getElimuOpts(effectiveCat,isLabTech)} value={educationLevelFull?[educationLevelFull]:[]} onToggle={v=>setEduLevelFull(educationLevelFull===v?'':v)}/>
          </>)}

          {/* ── NGAZI_CHEO (ElimuJuu) ── */}
          {cur==='ngazi_cheo' && (<>
            <Label icon="idBadge" err={attempted && !cheo ? 'Chagua cheo chako' : null}>Cheo chako</Label>
            <SquareChips options={getCheoOpts(effectiveCat)} value={cheo?[cheo]:[]} onToggle={v=>setCheo(cheo===v?'':v)}/>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>
              Ngazi ya Mshahara {isTCU?'(PUTS)':isNACTVET?'(PHTS/PTSS)':'(VTS)'}
            </Label>
            <SquareChips options={getGradeOpts(effectiveCat)} value={salaryGrade?[salaryGrade]:[]} onToggle={v=>setSalaryGrade(salaryGrade===v?'':v)}/>
          </>)}

          {/* ── NGAZI (LabTech) ── */}
          {cur==='ngazi' && (<>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>Ngazi ya Mshahara (TGS)</Label>
            <SquareChips options={TGS_GRADES} value={salaryGrade?[salaryGrade]:[]} onToggle={v=>setSalaryGrade(salaryGrade===v?'':v)}/>
          </>)}

          {/* ── EDU_ELIMU (Msingi/Sekondari) ── */}
          {cur==='edu_elimu' && (<>
            <p className={s.hint}>Chagua sifa yako ya masomo.</p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>Kiwango cha Elimu</Label>
            <SquareChips options={GENERAL_ELIMU_OPTS} value={educationLevelFull?[educationLevelFull]:[]} onToggle={v=>{const p=educationLevelFull;setEduLevelFull(educationLevelFull===v?'':v);if(p!==v)setSalaryGrade('');}}/>
          </>)}

          {/* ── EDU_NGAZI (Msingi/Sekondari — TGTS) ── */}
          {cur==='edu_ngazi' && (<>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>Ngazi ya Mshahara (TGTS)</Label>
            <SquareChips options={TGTS_GRADES} value={salaryGrade?[salaryGrade]:[]} onToggle={v=>setSalaryGrade(salaryGrade===v?'':v)}/>
          </>)}

          {/* ── AFYA_ELIMU ── */}
          {cur==='afya_elimu' && (<>
            <p className={s.hint}>Chagua kiwango chako cha elimu.</p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>Kiwango cha Elimu</Label>
            <SquareChips options={HEALTH_ELIMU_OPTS} value={educationLevelFull?[educationLevelFull]:[]} onToggle={v=>{const p=educationLevelFull;setEduLevelFull(educationLevelFull===v?'':v);if(p!==v)setSalaryGrade('');}}/>
          </>)}

          {/* ── AFYA_NGAZI ── */}
          {cur==='afya_ngazi' && (<>
            <p className={s.hint}>Chagua ngazi yako ya mshahara (TGHS).</p>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>Ngazi ya Mshahara (TGHS)</Label>
            <SquareChips options={TGHS_GRADES} value={salaryGrade?[salaryGrade]:[]} onToggle={v=>setSalaryGrade(salaryGrade===v?'':v)}/>
          </>)}

          {/* ── KILIMO_ELIMU ── */}
          {cur==='kilimo_elimu' && (<>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>Kiwango cha Elimu</Label>
            <SquareChips options={KILIMO_HIGH_CADRES.has(cadreCode)?KILIMO_ELIMU_HIGH_OPTS:KILIMO_ELIMU_ALL_OPTS} value={educationLevelFull?[educationLevelFull]:[]} onToggle={v=>{const p=educationLevelFull;setEduLevelFull(educationLevelFull===v?'':v);if(p!==v)setSalaryGrade('');}}/>
          </>)}

          {/* ── KILIMO_NGAZI ── */}
          {cur==='kilimo_ngazi' && (<>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>Ngazi ya Mshahara (TGS)</Label>
            <SquareChips options={TGS_GRADES} value={salaryGrade?[salaryGrade]:[]} onToggle={v=>setSalaryGrade(salaryGrade===v?'':v)}/>
          </>)}

          {/* ── UMMA_ELIMU ── */}
          {cur==='umma_elimu' && (<>
            <p className={s.hint}>Chagua kiwango chako cha elimu.</p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>Kiwango cha Elimu</Label>
            <SquareChips options={GENERAL_ELIMU_OPTS} value={educationLevelFull?[educationLevelFull]:[]} onToggle={v=>{const p=educationLevelFull;setEduLevelFull(educationLevelFull===v?'':v);if(p!==v)setSalaryGrade('');}}/>
          </>)}

          {/* ── UMMA_NGAZI ── */}
          {cur==='umma_ngazi' && (<>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>Ngazi ya Mshahara (TGS)</Label>
            <SquareChips options={TGS_GRADES} value={salaryGrade?[salaryGrade]:[]} onToggle={v=>setSalaryGrade(salaryGrade===v?'':v)}/>
          </>)}

          {/* ── ELIMU_NGAZI (default) ── */}
          {cur==='elimu_ngazi' && (<>
            <p className={s.hint}>Jaza kiwango chako cha elimu na ngazi ya mshahara.</p>
            <Label icon="graduation" err={attempted && !educationLevelFull ? 'Chagua kiwango cha elimu' : null}>Kiwango cha Elimu</Label>
            <SquareChips options={GENERAL_ELIMU_OPTS} value={educationLevelFull?[educationLevelFull]:[]} onToggle={v=>setEduLevelFull(educationLevelFull===v?'':v)}/>
            <Label icon="tag" err={attempted && !salaryGrade ? 'Chagua ngazi yako' : null}>Ngazi ya Mshahara {isHealth?'(TGHS)':'(TGS)'}</Label>
            <SquareChips options={isHealth?TGHS_GRADES:TGS_GRADES} value={salaryGrade?[salaryGrade]:[]} onToggle={v=>setSalaryGrade(salaryGrade===v?'':v)}/>
          </>)}

          {/* ── MIAKA ── */}
          {cur==='miaka' && (<>
            <p className={s.hint}>Umefanya kazi katika sekta hii kwa miaka mingapi?</p>
            <Label icon="calendar">Miaka ya Kazi <span className="text-brand-grey-400 font-normal">(hiari)</span></Label>
            <YearsBand options={YEARS} value={years} onChange={setYears}/>
          </>)}

          {/* ── KITUO ── */}
          {cur==='kituo' && (<>
            <p className={s.hint}>Unafanya kazi wapi kwa sasa?</p>
            {isElimuJuu ? (<>
              <Label icon="mapFold" err={attempted && !curRegion ? 'Chagua mkoa wako' : null}>Mkoa Wako</Label>
              {!curRegion
                ? <RegionGrid options={regionOptions} value={null} onPick={v=>setCurRegion(Number(v))}/>
                : <Chosen icon="mapFold" text={regionName(curRegion)} onChange={()=>{setCurRegion('');setInstitutionId('');setInstitutionNameFull('');}}/>
              }
              {curRegion!=='' && (<>
                <Label icon="graduation" err={attempted && !institutionId ? 'Chagua chuo chako' : null}>
                  {isTCU?'Chuo Chako cha Sasa':isNACTVET?'Chuo cha Ufundi Chako':'Kituo cha VETA Chako'}
                </Label>
                {institutionId
                  ? <Chosen icon="graduation" text={institutionNameFull || getInstitutionsByMkoa(effectiveCat, regionName(curRegion)).find(i=>i.value===institutionId)?.label || institutionId} onChange={()=>{setInstitutionId('');setInstitutionNameFull('');}}/>
                  : <ThirdList
                      head={`VYUO · ${regionName(curRegion)}`}
                      options={getInstitutionsByMkoa(effectiveCat, regionName(curRegion))}
                      value={[]}
                      onToggle={v=>{
                        const name = getInstitutionsByMkoa(effectiveCat, regionName(curRegion)).find(i=>i.value===v)?.label || v;
                        setInstitutionId(v);
                        setInstitutionNameFull(name);
                      }}
                      placeholder="Tafuta chuo..."
                      loading={false}
                    />
                }
              </>)}
            </>) : (<>
              <Label icon="mapFold" err={attempted && !curRegion ? 'Chagua mkoa wako' : null}>Mkoa Wako</Label>
              {!curRegion
                ? <RegionGrid options={regionOptions} value={null} onPick={v=>setCurRegion(Number(v))}/>
                : <Chosen icon="mapFold" text={regionName(curRegion)} onChange={()=>{setCurRegion('');setCurDistrict('');setCurFacility('');}}/>
              }
              {needDistrict && curRegion!=='' && (<>
                <Label icon="mapPin" err={attempted && curDistrict==='' ? 'Chagua wilaya yako' : null}>Wilaya</Label>
                {curDistrict===''
                  ? <SquareChips options={curDistricts.map(d=>({value:String(d.id),label:d.name}))} value={[]} onToggle={v=>setCurDistrict(Number(v))}/>
                  : <Chosen icon="mapPin" text={curDistricts.find(d=>d.id===Number(curDistrict))?.name||''} onChange={()=>{setCurDistrict('');setCurFacility('');}}/>
                }
              </>)}
              {isWizara && curRegion!=='' && (<>
                <Label icon="hospital" err={attempted && !curFacility ? 'Chagua hospitali yako' : null}>Hospitali ya Rufaa</Label>
                {curFacility
                  ? <Chosen icon="hospital" text={curFacilities.find(f=>facId(f)===curFacility)?.name||'Imechaguliwa'} onChange={()=>setCurFacility('')}/>
                  : <ThirdList head={`HOSPITALI · ${regionName(curRegion)}`} options={curFacilities.map(f=>({value:facId(f),label:f.name}))} value={[]} onToggle={v=>setCurFacility(v)} placeholder="Tafuta hospitali..." loading={loadingFacilities}/>
                }
              </>)}
            </>)}
          </>)}

          {/* ── LENGO / KILIMO_LENGO ── */}
          {(cur==='lengo'||cur==='kilimo_lengo') && (<>
            <p className={s.hint}>Chagua mkoa (au mikoa) unayotaka kuhamia.</p>
            {dests.map((d,i)=>(
              <div key={i} className={s.target}>
                <div className={s.targetHead}>
                  <span className={s.num}>{i+1}</span>
                  <b>Lengo la {['kwanza','pili','tatu','nne','tano'][i]??i+1}</b>
                  {dests.length>1 && (
                    <button type="button" className={s.tgDel} onClick={()=>setDests(dests.filter((_,j)=>j!==i))}>
                      <span>✕</span>
                    </button>
                  )}
                </div>
                <Label icon="mapFold" err={attempted && !d.regionId ? 'Chagua mkoa' : null}>Mkoa</Label>
                {!d.regionId
                  ? <RegionGrid options={regionOptions} value={null} hidden={dests.filter((_,j)=>j!==i&&!!dests[j].regionId).map(dx=>String(dx.regionId))} onPick={v=>pickDestRegion(i,Number(v))}/>
                  : <Chosen icon="mapFold" text={regionName(d.regionId)} onChange={()=>pickDestRegion(i,'')}/>
                }
                {d.regionId!=='' && !isElimuJuu && (<>
                  <Label icon="mapPin">Wilaya <span className="text-brand-grey-400 font-normal">(hiari)</span></Label>
                  {d.districtId
                    ? <Chosen icon="mapPin" text={(destDistricts[Number(d.regionId)]||[]).find(x=>x.id===Number(d.districtId))?.name||''} onChange={()=>pickDestDistrict(i,'')}/>
                    : <SquareChips options={(destDistricts[Number(d.regionId)]||[]).map(x=>({value:String(x.id),label:x.name}))} value={[]} onToggle={v=>pickDestDistrict(i,Number(v))}/>
                  }
                </>)}
                {d.regionId!=='' && isElimuJuu && (<>
                  <Label icon="graduation">Chuo <span className="text-brand-grey-400 font-normal">(hiari)</span></Label>
                  {d.institution_code
                    ? <Chosen icon="graduation" text={d.institution_name||d.institution_code} onChange={()=>pickDestInstitution(i,'','')}/>
                    : <ThirdList
                        head={`VYUO · ${regionName(d.regionId)}`}
                        options={getInstitutionsByMkoa(effectiveCat, regionName(d.regionId))}
                        value={[]}
                        onToggle={v=>{
                          const name = getInstitutionsByMkoa(effectiveCat, regionName(d.regionId)).find(x=>x.value===v)?.label||v;
                          pickDestInstitution(i, v, name);
                        }}
                        placeholder="Tafuta chuo..."
                        loading={false}
                      />
                  }
                </>)}
              </div>
            ))}
            {dests.length<5 && dests.some(d=>d.regionId!=='') && (
              <button type="button" className={s.add} onClick={()=>setDests([...dests,{regionId:'',districtId:''}])}>
                + Ongeza Mkoa Mwingine
              </button>
            )}
            {last && (
              <Label icon="calendar" err={attempted && !years ? 'Chagua miaka ya kazi' : null}>
                Umefanya kazi kwa miaka mingapi?
              </Label>
            )}
            {last && <YearsBand options={YEARS} value={years} onChange={setYears}/>}
          </>)}

        </div>{/* /scrollable content */}

        {/* Navigation — fixed chini (haisogei) */}
        <div className={s.actions} style={{flexShrink:0}}>
          {step>1
            ? <button type="button" className={s.btnOutline} onClick={()=>{setAttempted(false);setStep(s=>s-1);}}><span>←</span> Nyuma</button>
            : <button type="button" className={s.btnOutline} onClick={onClose}>Funga</button>
          }
          <button type="button" className={cx(s.btn, last && s.btnFinal, !canNext && s.btnOff)} onClick={next} disabled={sending}>
            {sending ? <><Loader2 size={16} className="inline animate-spin mr-1"/>Inaunda...</> : last ? 'Najisajili' : 'Endelea →'}
          </button>
        </div>

      </div>
    </div>
  );
}
